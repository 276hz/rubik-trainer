/**
 * CUBE3D.JS – Production-quality Rubik's Cube Canvas Renderer
 * - Real cubie geometry with gap rendering
 * - Interruption-safe animation with guaranteed state sync
 * - Unified pointer/touch/mouse events
 * - DPR-aware, resize-safe, tab-visibility-aware
 * - 60fps target with idle-stop optimization
 */
'use strict';

class Cube3D {
  constructor(canvasId, stateRef) {
    this.canvas   = document.getElementById(canvasId);
    this.ctx      = this.canvas ? this.canvas.getContext('2d', { alpha: false }) : null;
    this.stateRef = stateRef;

    // Animation state
    this.rafId      = null;
    this._stopped   = false;
    this.animating  = false;
    this.currentAnim = null;
    this._animResolve = null;

    // Camera
    this.rotX  = 26;
    this.rotY  = -38;
    this.zoom  = 1;
    this._targetRotX = 26;
    this._targetRotY = -38;

    // Drag state
    this.isDragging   = false;
    this.lastX = 0; this.lastY = 0;
    this.velX  = 0; this.velY  = 0;
    this.touchStartAt = 0;
    this.lastTapAt    = 0;
    this.pinchStart   = 0;
    this.pinchZoom    = 1;
    this.autoSpin     = false;
    this.longPressTimer = null;

    // Geometry constants
    this.CUBIE        = 1;
    this.GAP          = 0.072;
    this.STICKER_INSET = 0.112;
    this.BODY_INSET   = 0.020;

    // Display
    this.currentMoveLabel = '';
    this.highlightedFace  = null;
    this.prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    // Dirty flag – only re-draw when needed
    this._dirty = true;
    this._lastRot = { x: NaN, y: NaN };

    // Geometry cache – rebuilt only on resize
    this._bodyCache   = null;
    this._stickerMeta = null;

    if (this.canvas && this.ctx) this._setup();
  }

  _setup() {
    this._resize();
    this._bindPointer();
    this._scheduleRender();

    if ('ResizeObserver' in window && this.canvas.parentElement) {
      this._ro = new ResizeObserver(() => this._onResize());
      this._ro.observe(this.canvas.parentElement);
    } else {
      window.addEventListener('resize', () => this._onResize(), { passive: true });
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) { this._dirty = true; this._scheduleRender(); }
    });
  }

  _onResize() {
    this._resize();
    this._bodyCache   = null;
    this._stickerMeta = null;
    this._dirty = true;
  }

  _resize() {
    const parent = this.canvas.parentElement || this.canvas;
    const w = Math.max(200, parent.clientWidth  || 300);
    const h = Math.max(200, parent.clientHeight || w);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.canvas.width  = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width  = w + 'px';
    this.canvas.style.height = h + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.W = w;
    this.H = h;
    this.cubeSize = Math.min(w, h) * 0.72;
  }

  // ── Unified pointer events ────────────────────────────────
  _bindPointer() {
    const el = this.canvas;
    const pt = e => {
      const t = e.touches && e.touches[0];
      return { x: t ? t.clientX : e.clientX, y: t ? t.clientY : e.clientY };
    };
    const dist = e => {
      if (!e.touches || e.touches.length < 2) return 0;
      const a = e.touches[0], b = e.touches[1];
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };

    const onDown = (e) => {
      const p = pt(e);
      if (e.touches && e.touches.length >= 2) {
        this.pinchStart = dist(e);
        this.pinchZoom  = this.zoom;
        this.isDragging = false;
        clearTimeout(this.longPressTimer);
        return;
      }
      this.isDragging = true;
      this.lastX = p.x; this.lastY = p.y;
      this.velX  = 0;   this.velY  = 0;
      this.touchStartAt = Date.now();
      clearTimeout(this.longPressTimer);
      this.longPressTimer = setTimeout(() => {
        if (this.isDragging) this.autoSpin = !this.autoSpin;
      }, 650);
    };

    const onMove = (e) => {
      if (e.touches && e.touches.length >= 2) {
        const d = dist(e);
        if (this.pinchStart && d) {
          this.zoom = Math.max(0.65, Math.min(1.7, this.pinchZoom * d / this.pinchStart));
          this._dirty = true;
        }
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (!this.isDragging) return;
      const p = pt(e);
      const dx = p.x - this.lastX;
      const dy = p.y - this.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 4) clearTimeout(this.longPressTimer);
      this.velX = dx; this.velY = dy;
      this.rotY += dx * 0.50;
      this.rotX += dy * 0.40;
      this.rotX = Math.max(-75, Math.min(85, this.rotX));
      this.lastX = p.x; this.lastY = p.y;
      this._dirty = true;
      if (e.cancelable) e.preventDefault();
    };

    const onUp = () => {
      clearTimeout(this.longPressTimer);
      const now = Date.now();
      // Double-tap to reset
      if (now - this.touchStartAt < 220 && now - this.lastTapAt < 320) {
        this.rotX = 26; this.rotY = -38; this.zoom = 1; this.autoSpin = false;
        this.velX = 0;  this.velY = 0;
        this._dirty = true;
      }
      if (now - this.touchStartAt < 220) this.lastTapAt = now;
      this.isDragging = false;
      this.pinchStart = 0;
    };

    // Use pointer events if available, fall back to mouse+touch
    if (window.PointerEvent) {
      el.addEventListener('pointerdown',  onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup',   onUp);
      el.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    } else {
      el.addEventListener('mousedown', onDown);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup',   onUp);
      el.addEventListener('touchstart', onDown, { passive: false });
      el.addEventListener('touchmove',  onMove, { passive: false });
      el.addEventListener('touchend',   onUp,   { passive: true });
      el.addEventListener('touchcancel',onUp,   { passive: true });
    }

    // Mouse wheel zoom
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom = Math.max(0.65, Math.min(1.7, this.zoom - e.deltaY * 0.001));
      this._dirty = true;
    }, { passive: false });
  }

  // ── Render loop ───────────────────────────────────────────
  _scheduleRender() {
    if (this._stopped || this.rafId) return;
    this.rafId = requestAnimationFrame(t => { this.rafId = null; this._tick(t); });
  }

  _tick(t) {
    if (this._stopped) return;

    // Auto-spin / inertia
    if (this.autoSpin && !this.isDragging) {
      this.rotY += 0.18;
      this._dirty = true;
    }
    if (!this.isDragging && !this.autoSpin && (Math.abs(this.velX) > 0.08 || Math.abs(this.velY) > 0.08)) {
      this.rotY += this.velX * 0.30;
      this.rotX += this.velY * 0.24;
      this.rotX = Math.max(-75, Math.min(85, this.rotX));
      this.velX *= 0.88;
      this.velY *= 0.88;
      this._dirty = true;
    }

    // Animation drives dirty
    if (this.currentAnim) this._dirty = true;

    if (this._dirty || this.currentAnim) {
      this._drawFrame();
      this._dirty = false;
    }

    // Keep looping if animating, spinning, or decelerating
    const needsLoop = this.currentAnim || this.autoSpin ||
      Math.abs(this.velX) > 0.05 || Math.abs(this.velY) > 0.05 || this.isDragging;

    if (needsLoop) {
      this.rafId = requestAnimationFrame(t => { this.rafId = null; this._tick(t); });
    }
  }

  // ── Drawing ───────────────────────────────────────────────
  _drawFrame() {
    const ctx = this.ctx;
    // Solid background for better performance (alpha: false context)
    ctx.fillStyle = '#080f1c';
    ctx.fillRect(0, 0, this.W, this.H);

    this._drawGroundShadow();
    this._drawCube();
    if (this.currentMoveLabel) this._drawMoveLabel();
  }

  _drawGroundShadow() {
    const ctx = this.ctx;
    const cx  = this.W / 2;
    const cy  = this.H * 0.63;
    const r   = Math.min(this.W, this.H) * 0.24;
    const g   = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    g.addColorStop(0, 'rgba(0,0,0,0.38)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.6, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  _rotatePoint(p, axis, angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const {x, y, z} = p;
    if (axis === 'x') return { x, y: y*c - z*s, z: y*s + z*c };
    if (axis === 'y') return { x: x*c + z*s, y, z: -x*s + z*c };
    return { x: x*c - y*s, y: x*s + y*c, z };
  }

  _cameraPoint(p) {
    const rx = this.rotX * Math.PI / 180;
    const ry = this.rotY * Math.PI / 180;
    let q = this._rotatePoint(p, 'y', ry);
    return this._rotatePoint(q, 'x', rx);
  }

  _projectPoint(p) {
    const q = this._cameraPoint(p);
    const fov   = 6.4;
    const scale = (this.cubeSize * this.zoom) / (fov - q.z * 0.12);
    return {
      sx: this.W / 2 + q.x * scale,
      sy: this.H / 2 - q.y * scale,
      z:  q.z,
      cam: q,
    };
  }

  _facelet(face, row, col) {
    const s = this.stateRef && this.stateRef.state;
    return (s && s[face] && s[face][row * 3 + col]) || 'X';
  }

  _stickersFromState() {
    const stickers = [];
    const a      = this.CUBIE / 2;
    const inset  = this.STICKER_INSET;
    const step   = this.CUBIE + this.GAP;
    const pos    = i => (i - 1) * step;
    const su = a - inset;

    const add = (face, row, col, cubie, normal, uAxis, vAxis, colorKey) => {
      const center = { x: pos(cubie.x), y: pos(cubie.y), z: pos(cubie.z) };
      const base = {
        x: center.x + normal.x * (a + 0.005),
        y: center.y + normal.y * (a + 0.005),
        z: center.z + normal.z * (a + 0.005),
      };
      const mk = (du, dv) => ({
        x: base.x + uAxis.x*du + vAxis.x*dv,
        y: base.y + uAxis.y*du + vAxis.y*dv,
        z: base.z + uAxis.z*du + vAxis.z*dv,
      });
      stickers.push({
        face, row, col, cubie,
        normal: { ...normal },
        pts: [mk(-su,-su), mk(su,-su), mk(su,su), mk(-su,su)],
        colorKey,
      });
    };

    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      add('U',r,c, {x:c-1, y:1,   z:r-1}, {x:0, y:1, z:0},  {x:1,y:0,z:0}, {x:0,y:0,z:1},  this._facelet('U',r,c));
      add('D',r,c, {x:c-1, y:-1,  z:1-r}, {x:0, y:-1,z:0},  {x:1,y:0,z:0}, {x:0,y:0,z:-1}, this._facelet('D',r,c));
      add('F',r,c, {x:c-1, y:1-r, z:1},   {x:0, y:0, z:1},  {x:1,y:0,z:0}, {x:0,y:-1,z:0}, this._facelet('F',r,c));
      add('B',r,c, {x:1-c, y:1-r, z:-1},  {x:0, y:0, z:-1}, {x:-1,y:0,z:0},{x:0,y:-1,z:0}, this._facelet('B',r,c));
      add('R',r,c, {x:1,   y:1-r, z:c-1}, {x:1, y:0, z:0},  {x:0,y:0,z:1}, {x:0,y:-1,z:0}, this._facelet('R',r,c));
      add('L',r,c, {x:-1,  y:1-r, z:1-c}, {x:-1,y:0, z:0},  {x:0,y:0,z:-1},{x:0,y:-1,z:0}, this._facelet('L',r,c));
    }
    return stickers;
  }

  _cubieBodiesFromState() {
    const bodies = [];
    const a    = this.CUBIE / 2;
    const step = this.CUBIE + this.GAP;
    const pos  = i => (i - 1) * step;
    const BODY_FACES = [
      { name:'px', n:{x:1,y:0,z:0},  u:{x:0,y:0,z:1},  v:{x:0,y:-1,z:0} },
      { name:'nx', n:{x:-1,y:0,z:0}, u:{x:0,y:0,z:-1}, v:{x:0,y:-1,z:0} },
      { name:'py', n:{x:0,y:1,z:0},  u:{x:1,y:0,z:0},  v:{x:0,y:0,z:1}  },
      { name:'ny', n:{x:0,y:-1,z:0}, u:{x:1,y:0,z:0},  v:{x:0,y:0,z:-1} },
      { name:'pz', n:{x:0,y:0,z:1},  u:{x:1,y:0,z:0},  v:{x:0,y:-1,z:0} },
      { name:'nz', n:{x:0,y:0,z:-1}, u:{x:-1,y:0,z:0}, v:{x:0,y:-1,z:0} },
    ];
    const animSpec = this.currentAnim && this.currentAnim.spec;

    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      if (x === 0 && y === 0 && z === 0) continue;
      const cubie = {x, y, z};
      const inTurning = animSpec && animSpec.layers.includes(cubie[animSpec.axis]);
      const center = { x: pos(cubie.x), y: pos(cubie.y), z: pos(cubie.z) };

      for (const bf of BODY_FACES) {
        const outer = (bf.n.x && bf.n.x === x) || (bf.n.y && bf.n.y === y) || (bf.n.z && bf.n.z === z);
        if (!outer && !inTurning) continue;
        const n = bf.n;
        const base = {
          x: center.x + n.x*(a + this.BODY_INSET),
          y: center.y + n.y*(a + this.BODY_INSET),
          z: center.z + n.z*(a + this.BODY_INSET)
        };
        const mk = (du, dv) => ({
          x: base.x + bf.u.x*du + bf.v.x*dv,
          y: base.y + bf.u.y*du + bf.v.y*dv,
          z: base.z + bf.u.z*du + bf.v.z*dv,
        });
        bodies.push({ kind:'body', cubie, normal:{...n}, pts:[mk(-a,-a), mk(a,-a), mk(a,a), mk(-a,a)] });
      }
    }
    return bodies;
  }

  _cubieInAnimatedLayer(cubie, spec) {
    return spec && spec.layers.includes(cubie[spec.axis]);
  }

  _transformPoly(pts, normal, cubie) {
    if (!this.currentAnim) return { pts, normal };
    const { spec, progress } = this.currentAnim;
    if (!this._cubieInAnimatedLayer(cubie, spec)) return { pts, normal };
    const angle = spec.angle * progress;
    return {
      pts:    pts.map(p => this._rotatePoint(p, spec.axis, angle)),
      normal: this._rotatePoint(normal, spec.axis, angle),
    };
  }

  _visible(pts2d) {
    const ax = pts2d[1].sx - pts2d[0].sx, ay = pts2d[1].sy - pts2d[0].sy;
    const bx = pts2d[2].sx - pts2d[0].sx, by = pts2d[2].sy - pts2d[0].sy;
    return (ax * by - ay * bx) < -0.2;
  }

  _drawCube() {
    const bodies   = this._cubieBodiesFromState();
    const stickers = this._stickersFromState();
    const polys    = [];

    for (const st of bodies) {
      const {pts: tpts, normal: tnormal} = this._transformPoly(st.pts, st.normal, st.cubie);
      const pts2d = tpts.map(p => this._projectPoint(p));
      if (!this._visible(pts2d)) continue;
      const camNormal = this._cameraPoint(tnormal);
      const depth = pts2d.reduce((n, p) => n + p.z, 0) / 4;
      const light = Math.max(0.28, Math.min(0.86, 0.44 + camNormal.y*0.18 + camNormal.z*0.10));
      polys.push({ ...st, pts2d, depth, light, kind:'body' });
    }

    for (const st of stickers) {
      const {pts: tpts, normal: tnormal} = this._transformPoly(st.pts, st.normal, st.cubie);
      const pts2d = tpts.map(p => this._projectPoint(p));
      if (!this._visible(pts2d)) continue;
      const camNormal = this._cameraPoint(tnormal);
      const depth = pts2d.reduce((n, p) => n + p.z, 0) / 4;
      const light = Math.max(0.40, Math.min(1.22, 0.68 + camNormal.y*0.26 + camNormal.z*0.20 + camNormal.x*-0.10));
      polys.push({ ...st, pts2d, depth, light });
    }

    polys.sort((a, b) => a.depth - b.depth);

    // Two-pass: body outlines then sticker fills
    for (const p of polys) {
      if (p.kind === 'body') this._drawBodyFace(p);
      else this._drawStickerOutline(p);
    }
    for (const p of polys) {
      if (p.kind !== 'body') this._drawStickerFill(p);
    }
  }

  _shadeColor(colorKey, k) {
    const hex = CubeState.COLORS[colorKey] || CubeState.COLORS[String(colorKey).toUpperCase()] || colorKey || '#111827';
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return '#111827';
    const n = parseInt(m[1], 16);
    const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * k)));
    const g = Math.max(0, Math.min(255, Math.round(((n >>  8) & 255) * k)));
    const b = Math.max(0, Math.min(255, Math.round((n         & 255) * k)));
    return `rgb(${r},${g},${b})`;
  }

  _drawBodyFace(poly) {
    const ctx = this.ctx;
    const pts = poly.pts2d;
    ctx.beginPath();
    ctx.moveTo(pts[0].sx, pts[0].sy);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
    ctx.closePath();
    ctx.fillStyle = this._shadeColor('#111827', poly.light * 0.95);
    ctx.fill();
    ctx.lineJoin  = 'round';
    ctx.lineWidth = Math.max(1.0, this.cubeSize * 0.0032);
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.stroke();
  }

  _drawStickerOutline(poly) {
    const ctx = this.ctx;
    const pts = poly.pts2d;
    ctx.beginPath();
    ctx.moveTo(pts[0].sx, pts[0].sy);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
    ctx.closePath();
    ctx.lineJoin  = 'round';
    ctx.lineWidth = Math.max(4, this.cubeSize * 0.009);
    ctx.strokeStyle = '#030810';
    ctx.stroke();
  }

  _drawStickerFill(poly) {
    const ctx = this.ctx;
    const pts = poly.pts2d;

    ctx.beginPath();
    ctx.moveTo(pts[0].sx, pts[0].sy);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
    ctx.closePath();

    // Base color with lighting
    ctx.fillStyle = this._shadeColor(poly.colorKey, poly.light);
    ctx.fill();

    // Subtle gloss gradient
    const gx0 = pts[0].sx, gy0 = pts[0].sy;
    const gx1 = pts[2].sx, gy1 = pts[2].sy;
    if (Math.abs(gx1 - gx0) + Math.abs(gy1 - gy0) > 2) {
      const grad = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
      grad.addColorStop(0,    'rgba(255,255,255,0.16)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.02)');
      grad.addColorStop(1,    'rgba(0,0,0,0.14)');
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Highlight border
    if (this.highlightedFace && poly.face === this.highlightedFace) {
      ctx.save();
      ctx.shadowColor = '#00f5c3';
      ctx.shadowBlur  = 12;
      ctx.strokeStyle = 'rgba(0,245,195,0.95)';
      ctx.lineJoin    = 'round';
      ctx.lineWidth   = Math.max(1.8, this.cubeSize * 0.004);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.lineJoin    = 'round';
      ctx.lineWidth   = Math.max(0.8, this.cubeSize * 0.0022);
      ctx.strokeStyle = 'rgba(0,0,0,0.52)';
      ctx.stroke();
    }
  }

  _drawMoveLabel() {
    const ctx = this.ctx;
    ctx.save();
    ctx.font      = `800 20px 'Azeret Mono', ui-monospace, monospace`;
    ctx.textAlign     = 'center';
    ctx.textBaseline  = 'bottom';
    ctx.shadowColor   = '#00f5c3';
    ctx.shadowBlur    = 18;
    ctx.fillStyle     = '#00f5c3';
    ctx.fillText(this.currentMoveLabel, this.W / 2, this.H - 14);
    ctx.restore();
  }

  // ── Animation ──────────────────────────────────────────────
  _ease(t) {
    // Smooth cubic in-out
    return t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
  }

  _moveSpec(move) {
    if (!move || typeof normalizeMove !== 'function') return null;
    const m = normalizeMove(move);
    if (!m) return null;
    const f     = m[0];
    const prime = m.includes("'");
    const dbl   = m.includes('2');
    const cw    = !prime;
    const q     = Math.PI / 2;
    const dir   = cw ? 1 : -1;
    const spec  = { move: m, axis: 'x', layers: [], angle: 0, turns: dbl ? 2 : 1 };
    const set   = (axis, layers, sign) => {
      spec.axis   = axis;
      spec.layers = layers;
      spec.angle  = sign * dir * q * spec.turns;
    };
    switch (f) {
      case 'R': set('x', [1],     -1); break;
      case 'L': set('x', [-1],     1); break;
      case 'M': set('x', [0],      1); break;
      case 'r': set('x', [1,0],   -1); break;
      case 'l': set('x', [-1,0],   1); break;
      case 'U': set('y', [1],     -1); break;
      case 'D': set('y', [-1],     1); break;
      case 'E': set('y', [0],      1); break;
      case 'u': set('y', [1,0],   -1); break;
      case 'd': set('y', [-1,0],   1); break;
      case 'F': set('z', [1],     -1); break;
      case 'B': set('z', [-1],     1); break;
      case 'S': set('z', [0],     -1); break;
      case 'f': set('z', [1,0],   -1); break;
      case 'b': set('z', [-1,0],   1); break;
      case 'x': set('x', [-1,0,1],-1); break;
      case 'y': set('y', [-1,0,1],-1); break;
      case 'z': set('z', [-1,0,1],-1); break;
      default: return null;
    }
    return spec;
  }

  _animateSingleMove(move, duration) {
    const spec = this._moveSpec(move);
    if (!spec || this.prefersReducedMotion || duration <= 0) {
      this.stateRef.applyMove(move);
      this._dirty = true;
      return Promise.resolve();
    }

    return new Promise(resolve => {
      const start = performance.now();
      this._animResolve = resolve;

      const tick = (now) => {
        // Check if externally cancelled
        if (!this.animating) {
          this.currentAnim = null;
          this.stateRef.applyMove(move); // ensure state commits
          this._dirty = true;
          resolve();
          return;
        }

        const raw = Math.min(1, (now - start) / duration);
        this.currentAnim = { spec, progress: this._ease(raw) };
        this._dirty = true;

        if (raw < 1) {
          requestAnimationFrame(tick);
        } else {
          this.currentAnim = null;
          this.stateRef.applyMove(move);
          this._dirty = true;
          resolve();
        }
      };

      requestAnimationFrame(tick);
      this._scheduleRender();
    });
  }

  setHighlight(face)    { this.highlightedFace  = face || null; this._dirty = true; }
  setMoveLabel(label)   { this.currentMoveLabel = label || '';  this._dirty = true; }

  stop() {
    this.animating    = false;
    this.currentAnim  = null;
    this.currentMoveLabel = '';
    this.highlightedFace  = null;
    this._dirty = true;
    this._scheduleRender();
  }

  destroy() {
    this._stopped = true;
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
    if (this._ro)   this._ro.disconnect();
  }

  async animateMoves(moves, {
    speed      = 1,
    onMoveStart = () => {},
    onMoveEnd   = () => {},
    onComplete  = () => {},
  } = {}) {
    this.animating = true;
    const baseDuration = this.prefersReducedMotion ? 0
      : Math.max(50, Math.min(580, Math.round(330 / Math.max(0.25, speed))));

    for (let i = 0; i < moves.length; i++) {
      if (!this.animating) break;
      const move = moves[i];
      onMoveStart(move, i);

      const face = move[0];
      const h    = ['x','y','z'].includes(face) ? null : face.toUpperCase();
      this.setHighlight(h);
      this.setMoveLabel(move);

      // Double moves take ~1.5× the time (not 2×) for a natural feel
      const dur = move.includes('2') ? Math.round(baseDuration * 1.4) : baseDuration;

      await this._animateSingleMove(move, dur);
      onMoveEnd(move, i);
    }

    this.currentAnim  = null;
    this.setMoveLabel('');
    this.setHighlight(null);
    this.animating = false;
    this._dirty = true;
    onComplete();
  }
}

if (typeof module !== 'undefined') module.exports = { Cube3D };
