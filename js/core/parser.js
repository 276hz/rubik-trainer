/**
 * ============================================================
 *  PARSER.JS – Professional Rubik notation parser
 *  Supports: face moves, wide moves, slices, rotations, NISS-like notes,
 *  simple repetition groups: (R U R' U')2, commutators [A, B].
 * ============================================================
 */
'use strict';

const VALID_FACES = new Set(['R','L','U','D','F','B','M','E','S','x','y','z','r','l','u','d','f','b']);
const FACE_META = {
  R:{type:'layer',color:'#3b82f6'}, L:{type:'layer',color:'#22c55e'}, U:{type:'layer',color:'#facc15'}, D:{type:'layer',color:'#f8fafc'}, F:{type:'layer',color:'#ef4444'}, B:{type:'layer',color:'#f97316'},
  M:{type:'slice',color:'#a78bfa'}, E:{type:'slice',color:'#a78bfa'}, S:{type:'slice',color:'#a78bfa'},
  r:{type:'wide',color:'#60a5fa'}, l:{type:'wide',color:'#4ade80'}, u:{type:'wide',color:'#fde047'}, d:{type:'wide',color:'#cbd5e1'}, f:{type:'wide',color:'#f87171'}, b:{type:'wide',color:'#fb923c'},
  x:{type:'rotation',color:'#94a3b8'}, y:{type:'rotation',color:'#94a3b8'}, z:{type:'rotation',color:'#94a3b8'},
};

function _cleanNotation(input) {
  return String(input || '')
    .replace(/[’‘`´ʼ]/g, "'")
    .replace(/\/\/.*$/gm, ' ')
    .replace(/#.*$/gm, ' ')
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\b([RLUDFBrludfb])w\b/g, (_, f) => f.toLowerCase())
    .replace(/\b([RLUDFBrludfb])W\b/g, (_, f) => f.toLowerCase())
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeMove(move) {
  if (!move) return null;
  let s = _cleanNotation(move).replace(/\s+/g, '');
  s = s.replace(/^([RLUDFBrludfb])w/i, (_, f) => f.toLowerCase());
  const m = s.match(/^([RLUDFBMSExyzrludfb])(2)?(')?$/);
  if (!m || !VALID_FACES.has(m[1])) return null;
  return m[1] + (m[2] ? '2' : '') + (m[3] && !m[2] ? "'" : '');
}

function invertMove(move) {
  const m = normalizeMove(move);
  if (!m) return null;
  if (m.includes('2')) return m[0] + '2';
  return m.includes("'") ? m[0] : m[0] + "'";
}

function invertMoves(moves) {
  return (moves || []).map(invertMove).reverse().filter(Boolean);
}

function invertAlgorithm(algStr) {
  return invertMoves(parseAlgorithm(algStr)).join(' ');
}

function _parseFlat(str) {
  const out = [];
  const s = _cleanNotation(str);
  let i = 0;
  const readNumber = () => {
    let j = i, n = '';
    while (/\d/.test(s[j] || '')) n += s[j++];
    if (!n) return 1;
    i = j;
    return Math.max(1, Math.min(12, parseInt(n, 10) || 1));
  };
  const parseUntil = (endChar) => {
    const arr = [];
    while (i < s.length) {
      const ch = s[i];
      if (endChar && ch === endChar) { i++; break; }
      if (/\s|,|;/.test(ch)) { i++; continue; }
      if (ch === '(') {
        i++;
        const group = parseUntil(')');
        const prime = s[i] === "'"; if (prime) i++;
        const rep = readNumber();
        const seq = prime ? invertMoves(group) : group;
        for (let k = 0; k < rep; k++) arr.push(...seq);
        continue;
      }
      if (ch === '[') {
        i++;
        let depth = 1, raw = '';
        while (i < s.length && depth > 0) {
          if (s[i] === '[') depth++;
          else if (s[i] === ']') { depth--; if (!depth) { i++; break; } }
          if (depth) raw += s[i++];
        }
        const comma = raw.indexOf(',');
        const colon = raw.indexOf(':');
        if (comma > -1) {
          const A = parseAlgorithm(raw.slice(0, comma));
          const B = parseAlgorithm(raw.slice(comma + 1));
          arr.push(...A, ...B, ...invertMoves(A), ...invertMoves(B));
        } else if (colon > -1) {
          const A = parseAlgorithm(raw.slice(0, colon));
          const B = parseAlgorithm(raw.slice(colon + 1));
          arr.push(...A, ...B, ...invertMoves(A));
        } else {
          arr.push(...parseAlgorithm(raw));
        }
        continue;
      }
      const token = s.slice(i).match(/^([RLUDFBMSExyzrludfb](?:w|W)?)(2)?(')?/);
      if (token) {
        i += token[0].length;
        const n = normalizeMove(token[0]);
        if (n) arr.push(n);
        continue;
      }
      i++;
    }
    return arr;
  };
  out.push(...parseUntil(null));
  return out;
}

function parseAlgorithm(algStr) {
  if (!algStr || typeof algStr !== 'string') return [];
  return _parseFlat(algStr).map(normalizeMove).filter(Boolean);
}

function simplifyMoves(moves) {
  const axisKey = f => ({ r:'R', l:'L', u:'U', d:'D', f:'F', b:'B' }[f] || f);
  const amount = m => m.includes('2') ? 2 : (m.includes("'") ? 3 : 1);
  const make = (f, a) => a === 0 ? null : f + (a === 2 ? '2' : a === 3 ? "'" : '');
  const stack = [];
  for (const raw of (typeof moves === 'string' ? parseAlgorithm(moves) : moves || [])) {
    const m = normalizeMove(raw); if (!m) continue;
    const prev = stack[stack.length - 1];
    if (prev && prev[0] === m[0] && axisKey(prev[0]) === axisKey(m[0])) {
      const next = (amount(prev) + amount(m)) % 4;
      stack.pop();
      const nm = make(m[0], next); if (nm) stack.push(nm);
    } else stack.push(m);
  }
  return stack;
}

function getMoveMetadata(move) {
  const m = normalizeMove(move);
  if (!m) return { type:'unknown', color:'#64748b', face:'', isPrime:false, isDouble:false };
  const face = m[0];
  const meta = FACE_META[face] || {};
  return { face, isRotation:['x','y','z'].includes(face), isSlice:['M','E','S'].includes(face), isWide:['r','l','u','d','f','b'].includes(face), isPrime:m.includes("'"), isDouble:m.includes('2'), color:meta.color || '#64748b', type:meta.type || 'layer' };
}

function validateAlgorithm(algStr) {
  const moves = parseAlgorithm(algStr);
  const warnings = [];
  if (!algStr || !String(algStr).trim()) return { valid:false, warnings:['Empty algorithm'], moves:[] };
  if (!moves.length) return { valid:false, warnings:['No valid moves found'], moves:[] };
  const simplified = simplifyMoves(moves);
  if (simplified.length < moves.length) warnings.push(`Can be simplified from ${moves.length} to ${simplified.length} moves`);
  for (let i=0;i<moves.length-1;i++) {
    if (moves[i][0] === moves[i+1][0]) warnings.push(`Consecutive ${moves[i][0]} moves near ${i+1}`);
  }
  return { valid:true, warnings, moves, simplified };
}

if (typeof window !== 'undefined') Object.assign(window, { parseAlgorithm, normalizeMove, invertMove, invertMoves, invertAlgorithm, simplifyMoves, getMoveMetadata, validateAlgorithm, FACE_META });
if (typeof module !== 'undefined') module.exports = { parseAlgorithm, normalizeMove, invertMove, invertMoves, invertAlgorithm, simplifyMoves, getMoveMetadata, validateAlgorithm, FACE_META };
