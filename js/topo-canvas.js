/**
 * Animated Topography Background (WebGL Contour Shader + 2D Marching Squares fallback)
 * Matches the organic drifting contour lines from the reference portfolio while staying
 * off-thread-friendly and pausing automatically when scrolled offscreen.
 */
(function () {
  'use strict';

  class SpringValue {
    constructor(initial, stiffness = 110, damping = 20) {
      this.value = initial;
      this.target = initial;
      this.velocity = 0;
      this.stiffness = stiffness;
      this.damping = damping;
    }

    jump(val) {
      this.value = val;
      this.target = val;
      this.velocity = 0;
    }

    set(val) {
      this.target = val;
    }

    step(dt) {
      const clampDt = Math.min(dt, 0.05);
      const force = -this.stiffness * (this.value - this.target);
      const dampingForce = -this.damping * this.velocity;
      this.velocity += (force + dampingForce) * clampDt;
      this.value += this.velocity * clampDt;
      return Math.abs(this.value - this.target) > 0.001 || Math.abs(this.velocity) > 0.001;
    }
  }

  function hexToRgbNorm(colorStr) {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    const ctx = c.getContext('2d');
    if (!ctx) return [0.45, 0.45, 0.45];
    ctx.fillStyle = colorStr || '#64748b';
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0] / 255, d[1] / 255, d[2] / 255];
  }

  function createWebGLRenderer(canvas) {
    const gl = canvas.getContext('webgl', {
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      antialias: false
    });
    if (!gl || !gl.getExtension('OES_standard_derivatives')) return null;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };

    const vs = compile(gl.VERTEX_SHADER, `
      attribute vec2 position;
      void main() {
        gl_Position = vec4(position, 0.0, 1.0);
      }
    `);

    const fs = compile(gl.FRAGMENT_SHADER, `
      #extension GL_OES_standard_derivatives : enable
      precision highp float;
      uniform vec2 size;
      uniform float dpr;
      uniform float feature;
      uniform float z;
      uniform float step;
      uniform float range;
      uniform float lift;
      uniform float hillRadius;
      uniform vec2 hill;
      uniform vec4 ripples[4];
      uniform float reach;
      uniform float rippleWidth;
      uniform vec3 color;
      uniform float lineOpacity;

      vec3 mod289v(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      float mod289f(float x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      float perm(float x) { return mod289f(((x * 34.0) + 10.0) * x); }

      float grad(float hash, float x, float y, float z) {
        float h = floor(fract(hash * (1.0 / 16.0)) * 16.0);
        float u = h < 8.0 ? x : y;
        float v = h < 4.0 ? y : (h == 12.0 || h == 14.0 ? x : z);
        float s1 = fract(h * 0.5) < 0.25 ? u : -u;
        float s2 = fract(floor(h * 0.5) * 0.5) < 0.25 ? v : -v;
        return s1 + s2;
      }

      float noise(vec3 p) {
        vec3 cell = mod289v(floor(p));
        vec3 f = fract(p);
        vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        float A = perm(cell.x) + cell.y;
        float AA = perm(A) + cell.z;
        float AB = perm(A + 1.0) + cell.z;
        float B = perm(cell.x + 1.0) + cell.y;
        float BA = perm(B) + cell.z;
        float BB = perm(B + 1.0) + cell.z;
        return mix(
          mix(
            mix(grad(perm(AA), f.x, f.y, f.z), grad(perm(BA), f.x - 1.0, f.y, f.z), u.x),
            mix(grad(perm(AB), f.x, f.y - 1.0, f.z), grad(perm(BB), f.x - 1.0, f.y - 1.0, f.z), u.x),
            u.y
          ),
          mix(
            mix(grad(perm(AA + 1.0), f.x, f.y, f.z - 1.0), grad(perm(BA + 1.0), f.x - 1.0, f.y, f.z - 1.0), u.x),
            mix(grad(perm(AB + 1.0), f.x, f.y - 1.0, f.z - 1.0), grad(perm(BB + 1.0), f.x - 1.0, f.y - 1.0, f.z - 1.0), u.x),
            u.y
          ),
          u.z
        );
      }

      void main() {
        vec2 point = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / dpr;
        vec2 n = point / feature;
        float value = noise(vec3(n, z)) * 1.1 + noise(vec3(n * 2.1, z * 1.7)) * 0.45;
        if (lift > 0.0) {
          value += lift * exp(-length(point - hill) / hillRadius);
        }
        for (int i = 0; i < 4; i++) {
          vec4 rp = ripples[i];
          if (rp.w > 0.5) {
            float d = length(point - rp.xy) - rp.z * reach;
            value += 0.9 * (1.0 - rp.z) * cos(d / rippleWidth * 1.8) * exp(-(d * d) / (2.0 * rippleWidth * rippleWidth));
          }
        }
        float level = (value + range) / step;
        float nearest = floor(level + 0.5);
        float slope = length(vec2(dFdx(level), dFdy(level)));
        float pixels = abs(level - nearest) / max(slope, 1e-6);
        bool major = mod(nearest, 5.0) == 0.0;
        float width = max(1.0, (major ? 1.5 : 1.0) * dpr);
        float alpha = slope > 1e-6 ? clamp(width * 0.5 + 0.5 - pixels, 0.0, 1.0) * (major ? 0.85 : 0.4) * lineOpacity : 0.0;
        gl_FragColor = vec4(color * alpha, alpha);
      }
    `);

    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const locPos = gl.getAttribLocation(prog, 'position');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    const u = (name) => gl.getUniformLocation(prog, name);
    const loc = {
      size: u('size'),
      dpr: u('dpr'),
      feature: u('feature'),
      z: u('z'),
      step: u('step'),
      range: u('range'),
      lift: u('lift'),
      hillRadius: u('hillRadius'),
      hill: u('hill'),
      ripples: u('ripples'),
      reach: u('reach'),
      rippleWidth: u('rippleWidth'),
      color: u('color'),
      lineOpacity: u('lineOpacity')
    };

    gl.uniform1f(loc.range, 1.0);
    gl.uniform1f(loc.hillRadius, 90.0);
    gl.uniform1f(loc.rippleWidth, 60.0);

    return function draw(state) {
      const w = Math.max(1, Math.round(state.width * state.dpr));
      const h = Math.max(1, Math.round(state.height * state.dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(loc.size, w, h);
      gl.uniform1f(loc.dpr, state.dpr);
      gl.uniform1f(loc.feature, state.feature);
      gl.uniform1f(loc.z, state.z);
      gl.uniform1f(loc.step, state.step);
      gl.uniform1f(loc.lift, state.lift);
      gl.uniform2f(loc.hill, state.hill[0], state.hill[1]);
      gl.uniform4fv(loc.ripples, state.ripples);
      gl.uniform1f(loc.reach, state.reach);
      gl.uniform3f(loc.color, state.color[0], state.color[1], state.color[2]);
      gl.uniform1f(loc.lineOpacity, state.lineOpacity);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  // Fallback 2D smooth sine-wave contour lines if WebGL is disabled
  function createFallback2DRenderer(canvas, colorStr) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    return function draw(state) {
      const w = state.width;
      const h = state.height;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = colorStr;
      const lines = Math.max(8, state.levels);
      for (let i = 0; i < lines; i++) {
        ctx.beginPath();
        ctx.globalAlpha = (i % 5 === 0 ? 0.65 : 0.3) * state.lineOpacity;
        ctx.lineWidth = i % 5 === 0 ? 1.4 : 0.9;
        const baseY = (h / lines) * (i + 0.5);
        for (let x = 0; x <= w; x += 28) {
          const t = state.z * 8.0;
          const wave = Math.sin(x * 0.005 + t + i * 0.45) * 26 + Math.cos(x * 0.009 - t * 0.7 + i * 0.8) * 16;
          if (x === 0) ctx.moveTo(x, baseY + wave);
          else ctx.lineTo(x, baseY + wave);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
  }

  function initTopoContainer(el) {
    const canvas = el.querySelector('canvas');
    if (!canvas) return null;

    const lineColor = el.dataset.lineColor || '#64748b';
    const lineOpacity = parseFloat(el.dataset.lineOpacity || '0.38');
    const levels = parseInt(el.dataset.levels || '12', 10);
    const speed = parseFloat(el.dataset.speed || '0.45');
    const peak = parseFloat(el.dataset.peak || '0.85');
    const interactive = el.dataset.interactive === 'true';

    const glDraw = createWebGLRenderer(canvas);
    const fallbackDraw = !glDraw ? createFallback2DRenderer(canvas, lineColor) : null;
    const draw = glDraw || fallbackDraw;
    if (!draw) return null;

    const colorNorm = hexToRgbNorm(lineColor);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ripplesArr = new Float32Array(16);
    const activeRipples = [];

    const hillX = new SpringValue(0, 120, 22);
    const hillY = new SpringValue(0, 120, 22);
    const liftSpring = new SpringValue(0, 80, 20);

    let width = 0;
    let height = 0;
    let isVisible = false;
    let isPaused = el.dataset.paused === 'true';
    let isScrolling = false;
    let scrollTimer = 0;
    let zClock = Math.random() * 1000;
    let accumMs = 0;
    let lastTime = performance.now();
    let rafId = 0;

    function measure() {
      const rect = el.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      if (liftSpring.value === 0) {
        hillX.jump(width * 0.5);
        hillY.jump(height * 0.5);
      }
    }

    function renderFrame() {
      if (!width || !height) return;
      ripplesArr.fill(0);
      const now = performance.now();
      for (let i = activeRipples.length - 1; i >= 0; i--) {
        const r = activeRipples[i];
        const p = (now - r.start) / 2200;
        if (p >= 1) {
          activeRipples.splice(i, 1);
          continue;
        }
        const idx = i * 4;
        if (idx + 3 < 16) {
          ripplesArr[idx] = r.x;
          ripplesArr[idx + 1] = r.y;
          ripplesArr[idx + 2] = p;
          ripplesArr[idx + 3] = 1;
        }
      }

      draw({
        width,
        height,
        dpr: 0.85 * Math.min(window.devicePixelRatio || 1, 1),
        feature: 280,
        z: 0.00005 * zClock * speed,
        step: 1.9 / Math.max(2, Math.round(levels)),
        levels,
        lift: liftSpring.value * peak * 1.5,
        hill: [hillX.value, hillY.value],
        ripples: ripplesArr,
        reach: 0.8 * Math.hypot(width, height),
        color: colorNorm,
        lineOpacity
      });
    }

    function tick(now) {
      rafId = 0;
      if (!isVisible || isPaused || document.visibilityState === 'hidden') return;

      const dtMs = now - lastTime;
      lastTime = now;
      const dtSec = dtMs / 1000;

      const movingHill = hillX.step(dtSec) | hillY.step(dtSec) | liftSpring.step(dtSec);
      const hasInteractive = liftSpring.value > 0.02 || activeRipples.length > 0 || movingHill;

      if (!(isScrolling && !hasInteractive)) {
        accumMs += dtMs;
        const frameBudget = hasInteractive ? 16 : 45;
        if (accumMs >= frameBudget) {
          zClock += Math.min(accumMs, 64);
          accumMs = 0;
          renderFrame();
        }
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function ensureLoop() {
      if (!rafId && isVisible && !isPaused && !reducedMotion && document.visibilityState !== 'hidden') {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    if (interactive && !reducedMotion) {
      window.addEventListener('pointermove', (e) => {
        if (!isVisible || e.pointerType === 'touch') return;
        const rect = el.getBoundingClientRect();
        if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
          hillX.set(e.clientX - rect.left);
          hillY.set(e.clientY - rect.top);
          liftSpring.set(1);
        } else {
          liftSpring.set(0);
        }
      }, { passive: true });

      window.addEventListener('pointerdown', (e) => {
        if (!isVisible) return;
        const rect = el.getBoundingClientRect();
        if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;
        const lx = e.clientX - rect.left;
        const ly = e.clientY - rect.top;
        hillX.set(lx);
        hillY.set(ly);
        activeRipples.push({ x: lx, y: ly, start: performance.now() });
        if (activeRipples.length > 4) activeRipples.shift();
      }, { passive: true });
    }

    window.addEventListener('scroll', () => {
      isScrolling = true;
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        isScrolling = false;
      }, 140);
    }, { passive: true });

    const ro = new ResizeObserver(() => {
      measure();
      renderFrame();
    });
    ro.observe(el);

    const io = new IntersectionObserver((entries) => {
      isVisible = entries.some((entry) => entry.isIntersecting);
      if (isVisible) {
        measure();
        renderFrame();
        ensureLoop();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }, { rootMargin: '120px' });
    io.observe(el);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') ensureLoop();
    });

    measure();
    renderFrame();

    return {
      setPaused(nextPaused) {
        if (isPaused === nextPaused) return;
        isPaused = nextPaused;
        el.dataset.paused = String(nextPaused);
        if (isPaused && rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        } else if (!isPaused) {
          ensureLoop();
        }
      }
    };
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.__topoInstances = {};
    document.querySelectorAll('[data-topo-bg]').forEach((el) => {
      const inst = initTopoContainer(el);
      if (inst && el.id) {
        window.__topoInstances[el.id] = inst;
      }
    });
  });
})();
