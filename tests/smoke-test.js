'use strict';
const fs   = require('fs');
const vm   = require('vm');
const path = require('path');
const root = path.resolve(__dirname, '..');

// Each file needs its own scope that shares state via 'this' (global)
// Use a plain object as global and inject into each script via globalThis trick
const shared = { console, performance };
// data.js uses `const ALGORITHMS` which is block-scoped – we need to expose it differently
// Easiest: eval each file in shared scope via Function constructor approach

function loadFile(relPath) {
  const code = fs.readFileSync(path.join(root, relPath), 'utf8');
  // Wrap so 'const' becomes accessible in shared scope
  const wrapped = `(function(){ ${code} })();`;
  vm.runInNewContext(wrapped, shared, { filename: relPath });
}

// Build sandbox with a proper global
const ctx = vm.createContext(Object.assign(shared, {
  window: shared,
  global: shared,
  module: { exports: {} },
}));

function loadInCtx(relPath) {
  const code = fs.readFileSync(path.join(root, relPath), 'utf8');
  vm.runInContext(code, ctx, { filename: relPath });
}

loadInCtx('js/core/parser.js');
loadInCtx('js/cube/cube-state.js');
loadInCtx('js/data/data.js');
// data-patch.js modifies ALGORITHMS in-place via the global 'ALGORITHMS' variable
loadInCtx('js/data/data-patch.js');

// data.js declares `const ALGORITHMS` and exports via module.exports
// Retrieve it from either window or module.exports
const ALGORITHMS = ctx.module.exports && ctx.module.exports.ALGORITHMS
  ? ctx.module.exports.ALGORITHMS
  : ctx.ALGORITHMS;

const CubeState      = ctx.CubeState;
const parseAlgorithm = ctx.parseAlgorithm;

let failed = 0, warned = 0;

// ── Identity tests ─────────────────────────────────────────
console.log('\n── Identity Tests ──');
const identities = [
  'R R R R','U U U U','F F F F','L L L L','D D D D','B B B B',
  'M M M M','x x x x','y y y y','z z z z',
  "R R'","U U'","F F'","R2 R2","r r r r","M M'",
  "R U R' U'  R U R' U'  R U R' U'  R U R' U'  R U R' U'  R U R' U'",
];
let idPass = 0;
for (const alg of identities) {
  try {
    const cs = new CubeState().applyMoves(alg);
    if (!cs.isSolved()) { console.error(`  FAIL: ${alg}`); failed++; }
    else idPass++;
  } catch(e) { console.error(`  ERROR: ${alg} — ${e.message}`); failed++; }
}
console.log(`  ${idPass} passed`);

// ── Algorithm solve tests ──────────────────────────────────
console.log('\n── Algorithm Solve Tests ──');

// Get ALGORITHMS array - try multiple approaches
let algsArray = ALGORITHMS;
if (!Array.isArray(algsArray)) {
  // Try reading from ctx directly
  algsArray = vm.runInContext('typeof ALGORITHMS !== "undefined" ? ALGORITHMS : null', ctx);
}
if (!Array.isArray(algsArray)) { console.error('  ALGORITHMS not found, skipping'); }
else {
  console.log(`  Found ${algsArray.length} algorithms`);
  const ids = new Set();
  let solvePass = 0, solveFail = 0;
  for (const a of algsArray) {
    if (ids.has(a.id)) console.error(`  [DUPLICATE] ${a.id}`);
    ids.add(a.id);
    const parsed = parseAlgorithm(a.alg);
    if (!parsed.length) { console.error(`  [EMPTY] ${a.id}`); solveFail++; continue; }
    const smoke = CubeState.smokeTestAlgorithm(a.alg);
    if (!smoke.ok) { console.error(`  [FAIL] ${a.id} "${a.name}"`); solveFail++; }
    else solvePass++;
  }
  console.log(`  ${solvePass} solve OK, ${solveFail} failures`);
  failed += solveFail;

  let caseWarn = 0;
  for (const a of algsArray) {
    try {
      const cs = CubeState.generateCaseState(a.alg);
      const r  = CubeState.inspectTrainerCase(cs, a.category);
      if (!r.ok) caseWarn++;
    } catch(e) { caseWarn++; }
  }
  console.log(`  ${caseWarn} case warnings`);
  warned += caseWarn;

  const counts = algsArray.reduce((m,a) => { m[a.category]=(m[a.category]||0)+1; return m; }, {});
  console.log(`  F2L=${counts.F2L||0} OLL=${counts.OLL||0} PLL=${counts.PLL||0}`);
}

// ── Parser tests ─────────────────────────────────────────
console.log('\n── Parser Tests ──');
const cases = [
  ["R U R' U'", 4], ["(R U R' U')3", 12], ["R2", 1],
  ["x y z", 3], ["[R, U]", 4], ["[R: U]", 3], ["", 0],
];
let pPass = 0;
for (const [alg, expected] of cases) {
  const r = parseAlgorithm(alg);
  if (r.length !== expected) { console.error(`  FAIL: "${alg}" → ${r.length}, want ${expected}`); failed++; }
  else pPass++;
}
console.log(`  ${pPass} passed`);

console.log(`\n── Result: ${failed} failures, ${warned} warnings ──`);
if (failed > 0) { console.error('❌ FAILED'); process.exit(1); }
else { console.log('✅ PASSED' + (warned ? ' (with warnings)' : '')); process.exit(0); }
