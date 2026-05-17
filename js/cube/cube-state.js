/**
 * CUBE-STATE.JS – Mathematically correct Rubik's Cube state engine
 * Single source of truth. Renderer only visualizes this state.
 */
'use strict';

class CubeState {
  static FACES = ['U','D','F','B','R','L'];
  static COLORS = {
    U:'#facc15', D:'#f8fafc', F:'#ef4444',
    B:'#f97316', R:'#2563eb', L:'#22c55e', X:'#111827'
  };

  constructor(state) {
    this.state = state ? CubeState.cloneState(state) : CubeState.solvedState();
  }
  static cloneState(s) {
    const n = {};
    for (const f of CubeState.FACES) n[f] = [...(s[f] || Array(9).fill('X'))];
    return n;
  }
  static solvedState() {
    const s = {};
    for (const f of CubeState.FACES) s[f] = Array(9).fill(f);
    return s;
  }
  clone() { return new CubeState(this.state); }
  reset() { this.state = CubeState.solvedState(); return this; }
  isSolved() { return CubeState.FACES.every(f => this.state[f].every(v => v === f)); }
  toFacelets(order = 'URFDLB') {
    return order.split('').map(f => (this.state[f] || []).join('')).join('');
  }
  equals(other) {
    const s = other && other.state ? other.state : other;
    return CubeState.FACES.every(f => this.state[f].join('') === (s[f] || []).join(''));
  }
  applyMoves(moves) {
    const arr = typeof moves === 'string' ? parseAlgorithm(moves) : (moves || []);
    for (const m of arr) this.applyMove(m);
    return this;
  }
  applyMove(moveStr) {
    const m = typeof normalizeMove === 'function' ? normalizeMove(moveStr) : String(moveStr || '').trim();
    if (!m) return this;
    const spec = this._moveSpec(m[0], !m.includes("'"));
    if (!spec) return this;
    const times = m.includes('2') ? 2 : 1;
    for (let i = 0; i < times; i++) {
      for (const layer of spec.layers) this._turnLayer(spec.axis, layer, spec.quarterTurns);
    }
    return this;
  }
  _moveSpec(face, cw) {
    const d = cw ? 1 : -1;
    const spec = (axis, layers, sign) => ({ axis, layers, quarterTurns: sign * d });
    switch (face) {
      case 'R': return spec('x', [ 1],     -1);
      case 'L': return spec('x', [-1],      1);
      case 'M': return spec('x', [ 0],      1);
      case 'r': return spec('x', [ 1, 0], -1);
      case 'l': return spec('x', [-1, 0],  1);
      case 'x': return spec('x', [-1, 0, 1], -1);
      case 'U': return spec('y', [ 1],     -1);
      case 'D': return spec('y', [-1],      1);
      case 'E': return spec('y', [ 0],      1);
      case 'u': return spec('y', [ 1, 0], -1);
      case 'd': return spec('y', [-1, 0],  1);
      case 'y': return spec('y', [-1, 0, 1], -1);
      case 'F': return spec('z', [ 1],     -1);
      case 'B': return spec('z', [-1],      1);
      case 'S': return spec('z', [ 0],     -1);
      case 'f': return spec('z', [ 1, 0], -1);
      case 'b': return spec('z', [-1, 0],  1);
      case 'z': return spec('z', [-1, 0, 1], -1);
      default:  return null;
    }
  }
  static _faceletToSticker(face, idx, color) {
    const row = Math.floor(idx / 3), col = idx % 3;
    switch (face) {
      case 'U': return { pos:{x:col-1,  y: 1,      z:row-1},   normal:{x:0,  y:1,  z:0},  color };
      case 'D': return { pos:{x:col-1,  y:-1,      z:1-row},   normal:{x:0,  y:-1, z:0},  color };
      case 'F': return { pos:{x:col-1,  y:1-row,   z:1},       normal:{x:0,  y:0,  z:1},  color };
      case 'B': return { pos:{x:1-col,  y:1-row,   z:-1},      normal:{x:0,  y:0,  z:-1}, color };
      case 'R': return { pos:{x:1,      y:1-row,   z:col-1},   normal:{x:1,  y:0,  z:0},  color };
      case 'L': return { pos:{x:-1,     y:1-row,   z:1-col},   normal:{x:-1, y:0,  z:0},  color };
      default:  return null;
    }
  }
  static _stickerToFacelet(st) {
    const p = st.pos, n = st.normal;
    if (n.y ===  1) return ['U', (p.z+1)*3+(p.x+1)];
    if (n.y === -1) return ['D', (1-p.z)*3+(p.x+1)];
    if (n.z ===  1) return ['F', (1-p.y)*3+(p.x+1)];
    if (n.z === -1) return ['B', (1-p.y)*3+(1-p.x)];
    if (n.x ===  1) return ['R', (1-p.y)*3+(p.z+1)];
    if (n.x === -1) return ['L', (1-p.y)*3+(1-p.z)];
    return null;
  }
  static _rotCoord(v, axis, q) {
    q = ((q % 4) + 4) % 4;
    let {x, y, z} = v;
    for (let i = 0; i < q; i++) {
      if      (axis === 'x') { [y, z] = [-z,  y]; }
      else if (axis === 'y') { [x, z] = [ z, -x]; }
      else                   { [x, y] = [-y,  x]; }
    }
    return {x, y, z};
  }
  _allStickers() {
    const stickers = [];
    for (const f of CubeState.FACES) {
      for (let i = 0; i < 9; i++) {
        stickers.push(CubeState._faceletToSticker(f, i, this.state[f][i]));
      }
    }
    return stickers;
  }
  _turnLayer(axis, layer, quarterTurns) {
    const next = {};
    for (const f of CubeState.FACES) next[f] = Array(9).fill('X');
    for (const st of this._allStickers()) {
      if (st.pos[axis] === layer) {
        st.pos    = CubeState._rotCoord(st.pos,    axis, quarterTurns);
        st.normal = CubeState._rotCoord(st.normal, axis, quarterTurns);
      }
      const out = CubeState._stickerToFacelet(st);
      if (out) next[out[0]][out[1]] = st.color;
    }
    this.state = next;
  }
  countColor(color) {
    return CubeState.FACES.reduce((n, f) => n + this.state[f].filter(v => v === color).length, 0);
  }
  faceUniform(face) { return this.state[face].every(v => v === face); }
  isFirstTwoLayersSolved() {
    if (!this.faceUniform('D')) return false;
    for (const f of ['F','R','B','L']) {
      for (const i of [3,4,5,6,7,8]) { if (this.state[f][i] !== f) return false; }
    }
    return true;
  }
  isLastLayerOriented() { return this.faceUniform('U'); }
  getStageReport() {
    return {
      solved: this.isSolved(),
      f2lSolved: this.isFirstTwoLayersSolved(),
      ollSolved: this.isLastLayerOriented(),
      yellowTopCount: this.state.U.filter(v => v === 'U').length,
      colorCounts: Object.fromEntries(CubeState.FACES.map(f => [f, this.countColor(f)]))
    };
  }
  validatePhysical() {
    const warnings = [];
    const counts = this.getStageReport().colorCounts;
    for (const f of CubeState.FACES) {
      if (counts[f] !== 9) warnings.push(`Color ${f} has ${counts[f]} stickers, expected 9`);
    }
    return { ok: warnings.length === 0, warnings, counts };
  }
  static _normalFace(n) {
    if (n.y ===  1) return 'U'; if (n.y === -1) return 'D';
    if (n.z ===  1) return 'F'; if (n.z === -1) return 'B';
    if (n.x ===  1) return 'R'; if (n.x === -1) return 'L';
    return null;
  }
  static worldifyAlgorithm(algStr) {
    const moves = typeof algStr === 'string' ? parseAlgorithm(algStr) : (algStr || []);
    const ori = {
      U:{x:0,y:1,z:0}, D:{x:0,y:-1,z:0}, F:{x:0,y:0,z:1},
      B:{x:0,y:0,z:-1}, R:{x:1,y:0,z:0}, L:{x:-1,y:0,z:0},
    };
    const out = [];
    for (const m of moves) {
      const f = m[0], suffix = m.slice(1);
      if (['x','y','z'].includes(f)) {
        const tmp = new CubeState();
        const spec = tmp._moveSpec(f, !m.includes("'"));
        const turns = (m.includes('2') ? 2 : 1) * (spec ? spec.quarterTurns : 0);
        for (const k of Object.keys(ori)) ori[k] = CubeState._rotCoord(ori[k], spec.axis, turns);
        continue;
      }
      if ('RLUDFB'.includes(f)) {
        const wf = CubeState._normalFace(ori[f]); if (wf) out.push(wf + suffix); continue;
      }
      if ('rludfb'.includes(f)) {
        const wf = CubeState._normalFace(ori[f.toUpperCase()]); if (wf) out.push(wf.toLowerCase() + suffix); continue;
      }
      out.push(m);
    }
    return out;
  }
  static generateCaseState(algStr) {
    const cs = new CubeState();
    const fixed = CubeState.worldifyAlgorithm(algStr);
    cs.applyMoves(invertMoves(fixed));
    return cs;
  }
  static rebuildFromHistory(startState, moves, upToIndex) {
    const cs = startState.clone();
    const limit = Math.min(upToIndex, moves.length);
    for (let i = 0; i < limit; i++) cs.applyMove(moves[i]);
    return cs;
  }
  static inspectTrainerCase(caseState, category) {
    const cs = caseState instanceof CubeState ? caseState : new CubeState(caseState && caseState.state ? caseState.state : caseState);
    const rep = cs.getStageReport();
    const phys = cs.validatePhysical();
    const warnings = [...phys.warnings];
    if (category === 'OLL') {
      if (!rep.f2lSolved) warnings.push('OLL case should have F2L solved');
      if (rep.yellowTopCount === 9) warnings.push('OLL case appears already solved');
    }
    if (category === 'PLL') {
      if (!rep.f2lSolved) warnings.push('PLL case should have F2L solved');
      if (!rep.ollSolved) warnings.push('PLL case should have OLL solved');
    }
    if (category === 'F2L') {
      if (!phys.ok) warnings.push('F2L case has invalid sticker counts');
    }
    return { ok: warnings.length === 0, warnings, ...rep, physicalOk: phys.ok };
  }
  static smokeTestAlgorithm(algStr) {
    const fixed = CubeState.worldifyAlgorithm(algStr);
    const start = CubeState.generateCaseState(algStr);
    const end   = start.clone().applyMoves(fixed);
    return { ok: end.isSolved(), fixedMoves: fixed, startReport: start.getStageReport(), endFacelets: end.toFacelets() };
  }
  static verifyIdentities() {
    const cases = ['R R R R','U U U U','F F F F','L L L L','D D D D','B B B B',
                   'M M M M','x x x x','y y y y',"R R'","R2 R2","U U'"];
    const failures = [];
    for (const alg of cases) {
      if (!new CubeState().applyMoves(alg).isSolved()) failures.push(alg);
    }
    return { ok: failures.length === 0, failures };
  }
}

if (typeof window !== 'undefined') window.CubeState = CubeState;
if (typeof module !== 'undefined') module.exports = { CubeState };
