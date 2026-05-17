/**
 * APP.JS – Application bootstrap & global utilities (v8)
 * Supplementary to trainer.js. Handles:
 *   - Mobile viewport quirks
 *   - Visibility/pause
 *   - PWA install prompt
 *   - Global error handling
 *   - Console diagnostics
 */
'use strict';

// ── Console welcome ──────────────────────────────────────────
(function() {
  const s = 'background:linear-gradient(135deg,#060c17,#0f1c30);color:#00f5c3;font-size:13px;font-weight:bold;padding:7px 14px;border-radius:5px;';
  console.log('%c RubikPRO v8 — Speedcuber Trainer ', s);
  console.log('%c Commands: validateRubikData() | rubikAudit() | __trainer ', 'color:#b06cff;font-size:11px');
})();

// ── Dynamic viewport height fix (iOS Safari) ─────────────────
// Updates --dvh on resize/orientation change, fallback for older iOS
(function() {
  function setVH() {
    const vh = window.innerHeight * 0.01;
    document.documentElement.style.setProperty('--vh', vh + 'px');
  }
  setVH();
  window.addEventListener('resize',            setVH, { passive: true });
  window.addEventListener('orientationchange', setVH, { passive: true });
})();

// ── Prevent double-tap zoom on mobile (iOS) ──────────────────
// Only prevent on non-interactive elements that could cause layout jumps
let _lastTouchEnd = 0;
document.addEventListener('touchend', e => {
  const now = Date.now();
  if (now - _lastTouchEnd <= 280) {
    // Allow double-tap on canvas (cube reset) but prevent page zoom
    if (e.target.tagName !== 'CANVAS') {
      e.preventDefault();
    }
  }
  _lastTouchEnd = now;
}, { passive: false });

// ── Prevent pinch zoom on the page (but allow on canvas) ─────
document.addEventListener('touchmove', e => {
  if (e.touches.length > 1 && e.target.tagName !== 'CANVAS') {
    e.preventDefault();
  }
}, { passive: false });

// ── Handle visibility change ──────────────────────────────────
document.addEventListener('visibilitychange', () => {
  if (document.hidden && window.__trainer) {
    if (window.__trainer.isPlaying) window.__trainer.pause();
    if (window.__trainer.timerInterval) {
      // Don't stop timer, just note the tab was hidden
    }
  }
});

// ── Handle page unload – save progress ───────────────────────
window.addEventListener('beforeunload', () => {
  if (window.__trainer) window.__trainer.saveProgress();
});

// ── PWA install prompt ───────────────────────────────────────
let _deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  _deferredPrompt = e;
});

// ── Global error handler ─────────────────────────────────────
window.addEventListener('unhandledrejection', e => {
  console.warn('[RubikPRO] Unhandled promise rejection:', e.reason);
  e.preventDefault();
});

window.addEventListener('error', e => {
  // Only log, never crash the trainer
  console.error('[RubikPRO] JS error:', e.message, e.filename, e.lineno);
});

// ── Full audit (console command) ─────────────────────────────
window.rubikAudit = function() {
  const algs = window.ALGORITHMS || [];
  const rows = algs.map(a => {
    let smoke, report;
    try {
      smoke  = CubeState.smokeTestAlgorithm(a.alg);
      const s = CubeState.generateCaseState(a.alg);
      report = CubeState.inspectTrainerCase(s, a.category);
    } catch(e) {
      smoke  = { ok: false };
      report = { ok: false, warnings: [String(e)] };
    }
    return {
      id:       a.id,
      category: a.category,
      name:     a.name,
      moves:    parseAlgorithm(a.alg).length,
      solves:   smoke.ok,
      caseOk:   report.ok,
      warnings: (report.warnings || []).join(' | ')
    };
  });
  console.table(rows);
  const fails = rows.filter(r => !r.solves).length;
  const warns = rows.filter(r => !r.caseOk).length;
  console.log(`Total: ${rows.length} | Solve failures: ${fails} | Case warnings: ${warns}`);
  return rows;
};

// ── Service worker registration ──────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then(reg => {
      // Check for updates on navigation
      reg.addEventListener('updatefound', () => {
        console.log('[RubikPRO] SW update found');
      });
    }).catch(err => {
      console.warn('[RubikPRO] SW registration failed:', err);
    });
  });
}
