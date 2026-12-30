/**
 * @xeon/ui — Pure Vanilla JS Interactive 3D Engine & Architecture Models
 *
 * Zero external dependencies — HTML5 Canvas 2D software rasterizer with:
 * - Perspective projection & 3D rotation matrices
 * - Directional + ambient + Blinn-Phong specular shading
 * - Painter's depth sorting
 * - HiDPI (devicePixelRatio) scaling
 * - Drag-to-orbit, wheel/button zoom, auto-rotation
 * - Materials: solid, glass, liquid-glass, metallic, wireframe
 * - Primitives & 7 complex architectural presets + arbitrary custom meshes
 */

import { h } from '@xeon/runtime';
import { classes, mergeStyle } from './_utils.js';

// ── Color Utilities ──────────────────────────────────────────────────────

function parseHexColor(color) {
  if (!color || typeof color !== 'string') return [99, 102, 241];
  const s = color.trim();
  const named = {
    cyan: [6, 182, 212], blue: [59, 130, 246], indigo: [99, 102, 241],
    violet: [139, 92, 246], purple: [168, 85, 247], magenta: [232, 121, 249],
    pink: [236, 72, 153], coral: [249, 115, 22], amber: [245, 158, 11],
    gold: [234, 179, 8], emerald: [16, 185, 129], teal: [20, 184, 166],
    silver: [203, 213, 225], white: [248, 250, 252], slate: [100, 116, 139],
    crystal: [147, 197, 253], ice: [186, 230, 253],
  };
  if (named[s.toLowerCase()]) return named[s.toLowerCase()];
  const m3 = s.match(/^#([0-9a-f]{3})$/i);
  if (m3) {
    const [r, g, b] = m3[1].split('');
    return [parseInt(r + r, 16), parseInt(g + g, 16), parseInt(b + b, 16)];
  }
  const m6 = s.match(/^#([0-9a-f]{6})$/i);
  if (m6) {
    return [
      parseInt(m6[1].slice(0, 2), 16),
      parseInt(m6[1].slice(2, 4), 16),
      parseInt(m6[1].slice(4, 6), 16),
    ];
  }
  const rgb = s.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return [99, 102, 241];
}

function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

// ── 3D Vector Math ───────────────────────────────────────────────────────

function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function norm3(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function rotatePoint(p, rx, ry) {
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const x1 = p[0] * cy + p[2] * sy;
  const z1 = -p[0] * sy + p[2] * cy;
  const y1 = p[1];
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const y2 = y1 * cx - z1 * sx;
  const z2 = y1 * sx + z1 * cx;
  return [x1, y2, z2];
}

// ── Mesh Builder Helper ──────────────────────────────────────────────────

function createMesh() {
  const vertices = [];
  const faces = [];
  return {
    vertices,
    faces,
    addBox(cx, cy, cz, w, h, d, color) {
      const hw = w / 2, hh = h / 2, hd = d / 2;
      const base = vertices.length;
      const pts = [
        [cx - hw, cy - hh, cz - hd], [cx + hw, cy - hh, cz - hd],
        [cx + hw, cy + hh, cz - hd], [cx - hw, cy + hh, cz - hd],
        [cx - hw, cy - hh, cz + hd], [cx + hw, cy - hh, cz + hd],
        [cx + hw, cy + hh, cz + hd], [cx - hw, cy + hh, cz + hd],
      ];
      pts.forEach((p) => vertices.push(p));
      const f = [
        [0, 3, 2, 1], [4, 5, 6, 7],
        [0, 1, 5, 4], [2, 3, 7, 6],
        [0, 4, 7, 3], [1, 2, 6, 5],
      ];
      f.forEach((idx) => faces.push({ idx: idx.map((i) => i + base), color }));
    },
    addCylinder(cx, cy, cz, rTop, rBot, h, segs = 12, color) {
      const hh = h / 2;
      const base = vertices.length;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        vertices.push([cx + ca * rBot, cy - hh, cz + sa * rBot]);
      }
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        vertices.push([cx + ca * rTop, cy + hh, cz + sa * rTop]);
      }
      for (let i = 0; i < segs; i++) {
        const n = (i + 1) % segs;
        faces.push({ idx: [base + i, base + n, base + segs + n, base + segs + i], color });
      }
      if (rBot > 0.001) {
        faces.push({ idx: Array.from({ length: segs }, (_, i) => base + segs - 1 - i), color });
      }
      if (rTop > 0.001) {
        faces.push({ idx: Array.from({ length: segs }, (_, i) => base + segs + i), color });
      }
    },
    addPyramid(cx, cy, cz, r, h, sides = 4, color, rotOffset = Math.PI / 4) {
      const base = vertices.length;
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 + rotOffset;
        vertices.push([cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r]);
      }
      const apex = vertices.length;
      vertices.push([cx, cy + h, cz]);
      for (let i = 0; i < sides; i++) {
        const n = (i + 1) % sides;
        faces.push({ idx: [base + i, base + n, apex], color });
      }
      faces.push({ idx: Array.from({ length: sides }, (_, i) => base + sides - 1 - i), color });
    },
    addSphere(cx, cy, cz, r, rings = 8, segs = 14, color, half = false) {
      const base = vertices.length;
      const maxLat = half ? Math.PI / 2 : Math.PI;
      for (let ri = 0; ri <= rings; ri++) {
        const phi = half ? (ri / rings) * maxLat : (ri / rings) * Math.PI;
        const y = cy + Math.cos(phi) * r;
        const rr = Math.sin(phi) * r;
        for (let si = 0; si < segs; si++) {
          const theta = (si / segs) * Math.PI * 2;
          vertices.push([cx + Math.cos(theta) * rr, y, cz + Math.sin(theta) * rr]);
        }
      }
      for (let ri = 0; ri < rings; ri++) {
        for (let si = 0; si < segs; si++) {
          const sn = (si + 1) % segs;
          const a = base + ri * segs + si;
          const b = base + ri * segs + sn;
          const c = base + (ri + 1) * segs + sn;
          const d = base + (ri + 1) * segs + si;
          faces.push({ idx: [a, b, c, d], color });
        }
      }
    },
    addTorus(cx, cy, cz, R, r, majSegs = 20, minSegs = 8, color, tiltX = 0, tiltZ = 0) {
      const base = vertices.length;
      const cxT = Math.cos(tiltX), sxT = Math.sin(tiltX);
      const czT = Math.cos(tiltZ), szT = Math.sin(tiltZ);
      for (let i = 0; i < majSegs; i++) {
        const u = (i / majSegs) * Math.PI * 2;
        const cu = Math.cos(u), su = Math.sin(u);
        for (let j = 0; j < minSegs; j++) {
          const v = (j / minSegs) * Math.PI * 2;
          const cv = Math.cos(v), sv = Math.sin(v);
          let x = (R + r * cv) * cu;
          let y = r * sv;
          let z = (R + r * cv) * su;
          const y1 = y * cxT - z * sxT;
          const z1 = y * sxT + z * cxT;
          const x2 = x * czT - y1 * szT;
          const y2 = x * szT + y1 * czT;
          vertices.push([cx + x2, cy + y2, cz + z1]);
        }
      }
      for (let i = 0; i < majSegs; i++) {
        const inxt = (i + 1) % majSegs;
        for (let j = 0; j < minSegs; j++) {
          const jnxt = (j + 1) % minSegs;
          const a = base + i * minSegs + j;
          const b = base + inxt * minSegs + j;
          const c = base + inxt * minSegs + jnxt;
          const d = base + i * minSegs + jnxt;
          faces.push({ idx: [a, b, c, d], color });
        }
      }
    },
    addArchRib(cx, cy, cz, radius, thickness, depth, segs = 12, color) {
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI;
        const a1 = ((i + 1) / segs) * Math.PI;
        const rIn = radius - thickness / 2;
        const rOut = radius + thickness / 2;
        const hz = depth / 2;
        const base = vertices.length;
        const pts = [
          [cx + Math.cos(a0) * rIn, cy + Math.sin(a0) * rIn, cz - hz],
          [cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn, cz - hz],
          [cx + Math.cos(a1) * rOut, cy + Math.sin(a1) * rOut, cz - hz],
          [cx + Math.cos(a0) * rOut, cy + Math.sin(a0) * rOut, cz - hz],
          [cx + Math.cos(a0) * rIn, cy + Math.sin(a0) * rIn, cz + hz],
          [cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn, cz + hz],
          [cx + Math.cos(a1) * rOut, cy + Math.sin(a1) * rOut, cz + hz],
          [cx + Math.cos(a0) * rOut, cy + Math.sin(a0) * rOut, cz + hz],
        ];
        pts.forEach((p) => vertices.push(p));
        [
          [0, 1, 2, 3], [4, 7, 6, 5],
          [0, 4, 5, 1], [2, 6, 7, 3],
          [0, 3, 7, 4], [1, 5, 6, 2],
        ].forEach((idx) => faces.push({ idx: idx.map((k) => k + base), color }));
      }
    },
  };
}

// ── Parametric Presets & Complex Architecture ────────────────────────────

function buildPresetMesh(preset, opts = {}) {
  const m = createMesh();
  const baseColor = opts.color || '#6366f1';
  const tiers = Math.max(2, Math.min(7, Number(opts.tiers) || 4));
  const cols = Math.max(4, Math.min(16, Number(opts.columns) || 8));

  switch (String(preset || 'pavilion').toLowerCase()) {
    // Primitives
    case 'box':
    case 'cube':
      m.addBox(0, 0, 0, 1.5, 1.5, 1.5, baseColor);
      break;
    case 'cylinder':
      m.addCylinder(0, 0, 0, 0.75, 0.75, 1.8, 18, baseColor);
      break;
    case 'cone':
      m.addCylinder(0, 0, 0, 0.01, 0.95, 1.9, 18, baseColor);
      break;
    case 'pyramid':
      m.addPyramid(0, -0.85, 0, 1.2, 1.8, 4, baseColor);
      break;
    case 'prism':
      m.addCylinder(0, 0, 0, 0.85, 0.85, 1.7, 6, baseColor);
      break;
    case 'sphere':
      m.addSphere(0, 0, 0, 1.05, 10, 16, baseColor, false);
      break;
    case 'dome':
      m.addCylinder(0, -0.35, 0, 1.15, 1.22, 0.25, 18, '#94a3b8');
      m.addSphere(0, -0.22, 0, 1.08, 8, 18, baseColor, true);
      break;
    case 'torus':
      m.addTorus(0, 0, 0, 0.88, 0.3, 24, 10, baseColor, 0.4, 0.2);
      break;

    // 1. Classical Domed Pavilion
    case 'pavilion': {
      m.addCylinder(0, -0.95, 0, 1.65, 1.75, 0.14, 16, '#cbd5e1');
      m.addCylinder(0, -0.82, 0, 1.5, 1.58, 0.12, 16, '#94a3b8');
      for (let i = 0; i < cols; i++) {
        const a = (i / cols) * Math.PI * 2;
        m.addCylinder(Math.cos(a) * 1.18, -0.15, Math.sin(a) * 1.18, 0.08, 0.1, 1.22, 8, '#e2e8f0');
      }
      m.addCylinder(0, 0.52, 0, 1.32, 1.32, 0.16, 16, '#cbd5e1');
      m.addCylinder(0, 0.68, 0, 1.05, 1.12, 0.18, 16, baseColor);
      m.addSphere(0, 0.72, 0, 0.98, 7, 16, baseColor, true);
      m.addCylinder(0, 1.85, 0, 0.02, 0.08, 0.36, 8, '#f59e0b');
      break;
    }

    // 2. Tiered Glass Skyscraper
    case 'skyscraper': {
      m.addBox(0, -1.05, 0, 1.8, 0.22, 1.4, '#64748b');
      m.addBox(0, -0.65, 0, 1.15, 0.6, 0.95, baseColor);
      m.addBox(0, 0.05, 0, 0.85, 0.85, 0.75, '#38bdf8');
      m.addBox(0, 0.72, 0, 0.56, 0.55, 0.52, baseColor);
      m.addBox(0, 1.12, 0, 0.32, 0.3, 0.32, '#a78bfa');
      m.addCylinder(0, 1.58, 0, 0.015, 0.045, 0.68, 6, '#e2e8f0');
      // Skybridge wings
      m.addBox(-0.62, -0.35, 0, 0.32, 0.85, 0.42, '#0ea5e9');
      m.addBox(0.62, -0.35, 0, 0.32, 0.85, 0.42, '#0ea5e9');
      break;
    }

    // 3. Grand Roman Triumphal Arch
    case 'arch': {
      m.addBox(0, -1.05, 0, 2.3, 0.16, 0.9, '#94a3b8');
      m.addBox(-0.78, -0.25, 0, 0.56, 1.45, 0.68, '#cbd5e1');
      m.addBox(0.78, -0.25, 0, 0.56, 1.45, 0.68, '#cbd5e1');
      m.addArchRib(0, 0.25, 0, 0.72, 0.34, 0.66, 14, baseColor);
      m.addBox(0, 0.92, 0, 2.25, 0.22, 0.84, '#e2e8f0');
      m.addBox(0, 1.12, 0, 1.9, 0.22, 0.66, baseColor);
      // Keystone
      m.addBox(0, 0.98, 0.34, 0.22, 0.32, 0.16, '#f59e0b');
      break;
    }

    // 4. Suspension Arch Bridge
    case 'bridge': {
      m.addBox(0, -0.15, 0, 2.8, 0.12, 0.52, '#cbd5e1');
      m.addBox(-1.15, -0.45, 0, 0.24, 1.3, 0.58, '#64748b');
      m.addBox(1.15, -0.45, 0, 0.24, 1.3, 0.58, '#64748b');
      m.addArchRib(0, -0.15, 0.22, 1.08, 0.1, 0.08, 14, baseColor);
      m.addArchRib(0, -0.15, -0.22, 1.08, 0.1, 0.08, 14, baseColor);
      // Vertical hanger cables
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.26;
        const archY = Math.sqrt(Math.max(0, 1.08 * 1.08 - x * x));
        if (archY > 0.12) {
          m.addBox(x, -0.15 + archY / 2, 0.22, 0.025, archY, 0.025, '#e2e8f0');
          m.addBox(x, -0.15 + archY / 2, -0.22, 0.025, archY, 0.025, '#e2e8f0');
        }
      }
      // Twin upper pylons
      m.addBox(-1.15, 0.35, 0, 0.18, 0.72, 0.42, baseColor);
      m.addBox(1.15, 0.35, 0, 0.18, 0.72, 0.42, baseColor);
      break;
    }

    // 5. Geodesic Crystal Cluster + Orbiting Rings
    case 'crystal': {
      m.addPyramid(0, -0.1, 0, 0.52, 1.35, 6, baseColor, 0);
      m.addPyramid(0, -0.1, 0, 0.52, -1.05, 6, '#38bdf8', 0);
      m.addPyramid(-0.62, -0.25, 0.28, 0.28, 0.92, 5, '#a78bfa', 0.3);
      m.addPyramid(0.65, -0.35, -0.22, 0.26, 0.78, 5, '#22d3ee', 0.5);
      m.addTorus(0, 0.1, 0, 1.18, 0.04, 24, 6, '#e879f9', 0.45, 0.35);
      m.addTorus(0, 0.1, 0, 1.36, 0.03, 24, 6, '#38bdf8', -0.55, 0.65);
      break;
    }

    // 6. Multi-tiered Stepped Temple / Pagoda
    case 'temple': {
      let y = -1.0;
      for (let t = 0; t < tiers; t++) {
        const s = 1.65 - t * 0.28;
        const hTier = 0.32;
        m.addBox(0, y + hTier / 2, 0, s, hTier, s, t % 2 === 0 ? '#cbd5e1' : '#e2e8f0');
        m.addPyramid(0, y + hTier, 0, (s * 0.86), 0.26, 4, baseColor);
        y += hTier + 0.18;
      }
      m.addCylinder(0, y + 0.22, 0, 0.02, 0.06, 0.48, 6, '#f59e0b');
      break;
    }

    // 7. Futuristic Spiral Helix Tower
    case 'spiral': {
      const floors = 14;
      for (let i = 0; i < floors; i++) {
        const t = i / (floors - 1);
        const y = -1.0 + t * 2.1;
        const angle = t * Math.PI * 2.2;
        const rad = 0.95 - t * 0.45;
        const x = Math.cos(angle) * rad * 0.35;
        const z = Math.sin(angle) * rad * 0.35;
        m.addCylinder(x, y, z, rad * 0.72, rad * 0.72, 0.09, 6, i % 2 === 0 ? baseColor : '#38bdf8');
        m.addCylinder(
          Math.cos(angle) * rad * 0.7,
          y + 0.08,
          Math.sin(angle) * rad * 0.7,
          0.04, 0.04, 0.22, 5, '#e2e8f0'
        );
      }
      m.addCylinder(0, 0.05, 0, 0.12, 0.18, 2.35, 8, '#64748b');
      break;
    }

    default:
      m.addBox(0, 0, 0, 1.3, 1.3, 1.3, baseColor);
  }

  return m;
}

function normalizeCustomModel(model, defaultColor) {
  const verts = Array.isArray(model.vertices) ? model.vertices : [];
  const rawFaces = Array.isArray(model.faces) ? model.faces : [];
  const col = model.color || defaultColor || '#6366f1';
  const faces = rawFaces.map((f) => {
    if (Array.isArray(f)) return { idx: f, color: col };
    return { idx: f.idx || f.indices || [], color: f.color || col };
  });
  return { vertices: verts, faces };
}

// ── Canvas Renderer ──────────────────────────────────────────────────────

function mountScene3D(canvas, config) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const mesh = config.model
    ? normalizeCustomModel(config.model, config.color)
    : buildPresetMesh(config.preset, {
        color: config.color,
        tiers: config.tiers,
        columns: config.columns,
      });

  let rotX = -0.35;
  let rotY = 0.65;
  let zoom = Number(config.zoom) || 1.0;
  let autoRotate = config.autoRotate !== false;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let rafId = null;

  const lightDir = norm3([0.55, 0.78, 0.62]);
  const viewDir = [0, 0, 1];
  const halfVec = norm3([lightDir[0] + viewDir[0], lightDir[1] + viewDir[1], lightDir[2] + viewDir[2]]);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(120, Math.round(rect.width || config.width || 480));
    const h = Math.max(120, Math.round(rect.height || config.height || 340));
    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  function project(pt, w, h) {
    const fov = Math.min(w, h) * 0.92 * zoom;
    const dist = 4.6;
    const z = pt[2] + dist;
    const scale = fov / Math.max(0.4, z);
    return [w / 2 + pt[0] * scale, h / 2 - pt[1] * scale, z];
  }

  function drawGrid(w, h) {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    const y = -1.15;
    for (let i = -3; i <= 3; i++) {
      const a = project(rotatePoint([i * 0.55, y, -1.65], rotX, rotY), w, h);
      const b = project(rotatePoint([i * 0.55, y, 1.65], rotX, rotY), w, h);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();

      const c = project(rotatePoint([-1.65, y, i * 0.55], rotX, rotY), w, h);
      const d = project(rotatePoint([1.65, y, i * 0.55], rotX, rotY), w, h);
      ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.stroke();
    }
    ctx.restore();
  }

  function drawAxes(w, h) {
    const origin = project(rotatePoint([0, 0, 0], rotX, rotY), w, h);
    const axes = [
      { pt: [1.5, 0, 0], color: '#ef4444' },
      { pt: [0, 1.5, 0], color: '#22c55e' },
      { pt: [0, 0, 1.5], color: '#3b82f6' },
    ];
    ctx.save();
    ctx.lineWidth = 1.5;
    axes.forEach((ax) => {
      const end = project(rotatePoint(ax.pt, rotX, rotY), w, h);
      ctx.strokeStyle = ax.color;
      ctx.beginPath();
      ctx.moveTo(origin[0], origin[1]);
      ctx.lineTo(end[0], end[1]);
      ctx.stroke();
    });
    ctx.restore();
  }

  function renderFrame() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(120, Math.round(rect.width || config.width || 480));
    const h = Math.max(120, Math.round(rect.height || config.height || 340));

    if (canvas.width === 0 || canvas.height === 0) resize();

    ctx.clearRect(0, 0, w, h);

    if (config.background) {
      ctx.fillStyle = config.background;
      ctx.fillRect(0, 0, w, h);
    }

    if (config.showGrid !== false) drawGrid(w, h);
    if (config.showAxes) drawAxes(w, h);

    const rotated = mesh.vertices.map((v) => rotatePoint(v, rotX, rotY));
    const projected = rotated.map((v) => project(v, w, h));

    const drawList = [];
    const material = String(config.material || 'liquid-glass').toLowerCase();

    for (const face of mesh.faces) {
      if (!face.idx || face.idx.length < 3) continue;
      const p0 = rotated[face.idx[0]];
      const p1 = rotated[face.idx[1]];
      const p2 = rotated[face.idx[2]];
      if (!p0 || !p1 || !p2) continue;
      const normal = norm3(cross3(sub3(p1, p0), sub3(p2, p0)));
      const avgZ = face.idx.reduce((acc, idx) => acc + rotated[idx][2], 0) / face.idx.length;
      drawList.push({ face, normal, avgZ });
    }

    // Painter's sort (back to front)
    drawList.sort((a, b) => b.avgZ - a.avgZ);

    for (const item of drawList) {
      const { face, normal } = item;
      const pts = face.idx.map((idx) => projected[idx]);
      const baseRgb = parseHexColor(face.color || config.color);

      const nDotL = Math.max(0, dot3(normal, lightDir));
      const specBase = Math.max(0, dot3(normal, halfVec));
      const spec = Math.pow(specBase, material === 'metallic' ? 28 : 14);
      const fresnel = Math.pow(1 - Math.abs(dot3(normal, viewDir)), 2.2);

      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();

      if (material === 'wireframe') {
        ctx.strokeStyle = `rgba(${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]}, 0.9)`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        continue;
      }

      if (material === 'glass') {
        const shade = 0.55 + 0.45 * nDotL;
        const r = clampByte(baseRgb[0] * shade + spec * 180);
        const g = clampByte(baseRgb[1] * shade + spec * 200);
        const b = clampByte(baseRgb[2] * shade + spec * 240);
        const alpha = 0.24 + fresnel * 0.28;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.28 + fresnel * 0.45).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (material === 'liquid-glass') {
        const shade = 0.48 + 0.52 * nDotL;
        const r = clampByte(baseRgb[0] * shade + fresnel * 70 + spec * 210);
        const g = clampByte(baseRgb[1] * shade + fresnel * 140 + spec * 230);
        const b = clampByte(baseRgb[2] * shade + fresnel * 190 + spec * 255);
        const alpha = 0.3 + fresnel * 0.35 + spec * 0.2;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(0.88, alpha).toFixed(2)})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(186, 230, 253, ${(0.35 + fresnel * 0.55).toFixed(2)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      } else if (material === 'metallic') {
        const shade = 0.25 + 0.75 * nDotL;
        const r = clampByte(baseRgb[0] * shade + spec * 240);
        const g = clampByte(baseRgb[1] * shade + spec * 245);
        const b = clampByte(baseRgb[2] * shade + spec * 255);
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 0.75;
        ctx.stroke();
      } else {
        // Solid
        const shade = 0.38 + 0.62 * nDotL;
        const r = clampByte(baseRgb[0] * shade + spec * 90);
        const g = clampByte(baseRgb[1] * shade + spec * 95);
        const b = clampByte(baseRgb[2] * shade + spec * 110);
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }
    }
  }

  function loop() {
    if (!canvas.isConnected) {
      rafId = null;
      return;
    }
    if (autoRotate && !dragging) {
      rotY += Number(config.speed) || 0.008;
    }
    renderFrame();
    rafId = requestAnimationFrame(loop);
  }

  // Pointer orbit controls
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    rotY += dx * 0.008;
    rotX = Math.max(-1.4, Math.min(1.4, rotX + dy * 0.008));
    lastX = e.clientX;
    lastY = e.clientY;
  });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoom = Math.max(0.45, Math.min(2.6, zoom - e.deltaY * 0.001));
  }, { passive: false });

  resize();
  renderFrame();
  if (typeof requestAnimationFrame !== 'undefined') {
    setTimeout(() => {
      if (canvas.isConnected) {
        resize();
        loop();
      }
    }, 0);
  }

  return {
    zoomIn: () => { zoom = Math.min(2.6, zoom + 0.18); renderFrame(); },
    zoomOut: () => { zoom = Math.max(0.45, zoom - 0.18); renderFrame(); },
    reset: () => { rotX = -0.35; rotY = 0.65; zoom = Number(config.zoom) || 1.0; renderFrame(); },
    toggleRotate: () => { autoRotate = !autoRotate; return autoRotate; },
    stop: () => { if (rafId) cancelAnimationFrame(rafId); },
  };
}

// ── Exported Components ──────────────────────────────────────────────────

/**
 * Scene3D — Interactive pure-JS 3D canvas viewer
 * Props: width, height, preset, model, material, color, autoRotate, showGrid, showAxes, zoom, speed, background, label, showControls, class, className, style
 */
function Scene3D(props) {
  const p = props || {};
  const {
    width = 480,
    height = 340,
    preset = 'pavilion',
    model,
    material = 'liquid-glass',
    color = '#6366f1',
    autoRotate = true,
    showGrid = true,
    showAxes = false,
    zoom = 1.0,
    speed = 0.008,
    background,
    label,
    showControls = true,
    tiers,
    columns,
    style,
  } = p;

  const ariaText = label || `Interactive 3D ${preset} model (${material})`;
  const canvas = h('canvas', {
    className: 'scene3d-canvas',
    style: { width: '100%', height: typeof height === 'number' ? `${height}px` : height, display: 'block', cursor: 'grab' },
  });

  const controller = typeof document !== 'undefined'
    ? mountScene3D(canvas, { width, height, preset, model, material, color, autoRotate, showGrid, showAxes, zoom, speed, background, tiers, columns })
    : null;

  const controls = showControls && controller
    ? h('div', { className: 'scene3d-hud' },
        h('button', { type: 'button', className: 'scene3d-btn', 'aria-label': 'Zoom in', onclick: () => controller.zoomIn() }, '+'),
        h('button', { type: 'button', className: 'scene3d-btn', 'aria-label': 'Zoom out', onclick: () => controller.zoomOut() }, '−'),
        h('button', { type: 'button', className: 'scene3d-btn', 'aria-label': 'Reset view', onclick: () => controller.reset() }, '↺'),
        h('button', {
          type: 'button',
          className: 'scene3d-btn',
          'aria-label': 'Toggle rotation',
          onclick: (e) => {
            const on = controller.toggleRotate();
            if (e && e.currentTarget) e.currentTarget.textContent = on ? '❚❚' : '▶';
          },
        }, autoRotate ? '❚❚' : '▶')
      )
    : null;

  const wrapperStyle = { maxWidth: typeof width === 'number' ? `${width}px` : width };

  return h('div', {
    role: 'img',
    'aria-label': ariaText,
    className: classes('xeon-scene3d liquid-glass', p),
    style: mergeStyle(wrapperStyle, style),
  },
    canvas,
    label ? h('div', { className: 'scene3d-label' }, label) : null,
    controls
  );
}

/**
 * ArchStructure — Convenience component for complex architectural 3D structures
 * Props: type (pavilion|skyscraper|arch|bridge|crystal|temple|spiral), material, color, tiers, columns, autoRotate, height, width, label, class, className, style
 */
function ArchStructure(props) {
  const p = props || {};
  const { type = 'pavilion', ...rest } = p;
  return Scene3D({ preset: type, label: rest.label || `${type[0].toUpperCase()}${type.slice(1)}`, ...rest });
}

export { Scene3D, ArchStructure };
export default { Scene3D, ArchStructure };
