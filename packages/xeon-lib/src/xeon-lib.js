/**
 * @xeon/lib — Pure Vanilla JavaScript Utility Library for Xeon
 *
 * Zero external dependencies. Zero React. Zero TypeScript.
 *
 * Exports:
 *   format     — currency, compactNumber, date, relativeTime, slugify, truncate
 *   validation — isEmail, isUrl, isEmpty, minLength, maxLength, passwordStrength
 *   storage    — safe JSON get, set, remove, clear (in-memory fallback)
 *   color      — hexToRgb, rgbToHex, luminance, contrastRatio, pickTextColor, lighten, darken
 *   security   — escapeHtml, sanitizeUrl, safeLinkProps, randomToken
 *   arch       — createExtrudedPolygon, createSpiralRamp, createGeodesicDome, createColumnGrid, createArchSpan
 *   default    — object containing all namespaces
 *   globalThis.XeonLib
 */

// ── Format Utilities ─────────────────────────────────────────────────────

function currency(value, options = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value ?? '');
  const { currencyCode = 'USD', locale = 'en-US', minimumFractionDigits, maximumFractionDigits } =
    typeof options === 'string' ? { currencyCode: options } : options;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      ...(minimumFractionDigits !== undefined ? { minimumFractionDigits } : {}),
      ...(maximumFractionDigits !== undefined ? { maximumFractionDigits } : {}),
    }).format(num);
  } catch {
    return `${currencyCode} ${num.toFixed(2)}`;
  }
}

function compactNumber(value, locale = 'en-US') {
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value ?? '');
  try {
    return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(num);
  } catch {
    const abs = Math.abs(num);
    if (abs >= 1e9) return `${(num / 1e9).toFixed(1).replace(/\.0$/, '')}B`;
    if (abs >= 1e6) return `${(num / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
    if (abs >= 1e3) return `${(num / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
    return String(num);
  }
}

function toDate(value) {
  if (value instanceof Date) return value;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function date(value, options = { year: 'numeric', month: 'short', day: 'numeric' }, locale = 'en-US') {
  const d = toDate(value);
  if (!d) return '';
  try {
    return new Intl.DateTimeFormat(locale, options).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

function relativeTime(value, now = Date.now()) {
  const d = toDate(value);
  if (!d) return '';
  const base = now instanceof Date ? now.getTime() : Number(now);
  const diffSec = Math.round((d.getTime() - base) / 1000);
  const absSec = Math.abs(diffSec);

  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
    ['second', 1],
  ];

  for (const [unit, secs] of units) {
    if (absSec >= secs || unit === 'second') {
      const val = Math.round(diffSec / secs);
      if (typeof Intl !== 'undefined' && Intl.RelativeTimeFormat) {
        return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(val, unit);
      }
      const n = Math.abs(val);
      const label = `${n} ${unit}${n === 1 ? '' : 's'}`;
      return val < 0 ? `${label} ago` : val > 0 ? `in ${label}` : 'now';
    }
  }
  return 'now';
}

function slugify(input) {
  return String(input ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function truncate(input, maxLength = 100, suffix = '…') {
  const str = String(input ?? '');
  if (maxLength <= 0) return '';
  if (str.length <= maxLength) return str;
  const cut = Math.max(0, maxLength - suffix.length);
  return str.slice(0, cut).trimEnd() + suffix;
}

export const format = {
  currency,
  compactNumber,
  date,
  relativeTime,
  slugify,
  truncate,
};

// ── Validation Utilities ─────────────────────────────────────────────────

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isEmail(value) {
  if (typeof value !== 'string') return false;
  return EMAIL_RE.test(value.trim());
}

function isUrl(value, { allowRelative = false, protocols = ['http:', 'https:'] } = {}) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (allowRelative && /^(\/|\.\/|\.\.\/)/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return protocols.includes(parsed.protocol.toLowerCase());
  } catch {
    return false;
  }
}

function isEmpty(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (value instanceof Map || value instanceof Set) return value.size === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

function minLength(value, min) {
  if (value === null || value === undefined) return false;
  return String(value).length >= min;
}

function maxLength(value, max) {
  if (value === null || value === undefined) return true;
  return String(value).length <= max;
}

function passwordStrength(password) {
  const str = String(password ?? '');
  const feedback = [];
  let score = 0;

  if (str.length >= 8) score += 1;
  else feedback.push('Use at least 8 characters');
  if (str.length >= 12) score += 1;

  if (/[a-z]/.test(str) && /[A-Z]/.test(str)) score += 1;
  else feedback.push('Mix uppercase and lowercase letters');

  if (/\d/.test(str)) score += 1;
  else feedback.push('Add at least one number');

  if (/[^A-Za-z0-9]/.test(str)) score += 1;
  else feedback.push('Add at least one symbol');

  const normalized = Math.min(4, Math.max(0, score - (str.length < 8 ? 1 : 0)));
  const labels = ['very-weak', 'weak', 'fair', 'strong', 'very-strong'];
  return {
    score: normalized,
    label: labels[normalized],
    valid: normalized >= 2 && str.length >= 8,
    feedback,
  };
}

export const validation = {
  isEmail,
  isUrl,
  isEmpty,
  minLength,
  maxLength,
  passwordStrength,
};

// ── Storage Utilities (with safe in-memory fallback) ─────────────────────

const memoryStore = new Map();

function getBackend() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      const testKey = '__xeon_lib_probe__';
      globalThis.localStorage.setItem(testKey, '1');
      globalThis.localStorage.removeItem(testKey);
      return globalThis.localStorage;
    }
  } catch {
    // localStorage blocked or unavailable (private mode, SSR, Node.js)
  }
  return null;
}

function storageGet(key, fallback = null) {
  const backend = getBackend();
  const raw = backend ? backend.getItem(key) : memoryStore.has(key) ? memoryStore.get(key) : null;
  if (raw === null || raw === undefined) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

function storageSet(key, value) {
  const serialized = JSON.stringify(value);
  const backend = getBackend();
  try {
    if (backend) {
      backend.setItem(key, serialized);
    } else {
      memoryStore.set(key, serialized);
    }
    return true;
  } catch {
    memoryStore.set(key, serialized);
    return false;
  }
}

function storageRemove(key) {
  const backend = getBackend();
  try {
    if (backend) backend.removeItem(key);
  } catch {
    // Ignore backend removal failures
  }
  memoryStore.delete(key);
}

function storageClear() {
  const backend = getBackend();
  try {
    if (backend) backend.clear();
  } catch {
    // Ignore backend clear failures
  }
  memoryStore.clear();
}

export const storage = {
  get: storageGet,
  set: storageSet,
  remove: storageRemove,
  clear: storageClear,
};

// ── Color Utilities ──────────────────────────────────────────────────────

function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(Number(n) || 0)));
}

function hexToRgb(hex) {
  if (typeof hex !== 'string') return { r: 0, g: 0, b: 0 };
  const cleaned = hex.trim().replace(/^#/, '');
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    if ([r, g, b].some(Number.isNaN)) return { r: 0, g: 0, b: 0 };
    return { r, g, b };
  }
  if (cleaned.length === 6 || cleaned.length === 8) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    if ([r, g, b].some(Number.isNaN)) return { r: 0, g: 0, b: 0 };
    return { r, g, b };
  }
  return { r: 0, g: 0, b: 0 };
}

function rgbToHex(r, g, b) {
  if (typeof r === 'object' && r !== null) {
    ({ r, g, b } = r);
  }
  const toHex = (v) => clampByte(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function channelLuminance(c) {
  const s = clampByte(c) / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function luminance(input) {
  const { r, g, b } = typeof input === 'string' ? hexToRgb(input) : input || { r: 0, g: 0, b: 0 };
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

function contrastRatio(colorA, colorB) {
  const l1 = luminance(colorA);
  const l2 = luminance(colorB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function pickTextColor(bgColor, light = '#ffffff', dark = '#0f172a') {
  const cLight = contrastRatio(bgColor, light);
  const cDark = contrastRatio(bgColor, dark);
  return cLight >= cDark ? light : dark;
}

function mixHex(hex, targetHex, amount = 0.2) {
  const t = Math.max(0, Math.min(1, Number(amount) || 0));
  const a = hexToRgb(hex);
  const b = hexToRgb(targetHex);
  return rgbToHex(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t
  );
}

function lighten(hex, amount = 0.2) {
  return mixHex(hex, '#ffffff', amount);
}

function darken(hex, amount = 0.2) {
  return mixHex(hex, '#000000', amount);
}

export const color = {
  hexToRgb,
  rgbToHex,
  luminance,
  contrastRatio,
  pickTextColor,
  lighten,
  darken,
};

// ── Security Utilities ───────────────────────────────────────────────────

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
};

function escapeHtml(input) {
  return String(input ?? '').replace(/[&<>"'`]/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

function sanitizeUrl(input, fallback = '#') {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  if (!trimmed) return fallback;
  // Strip control characters and whitespace tricks before checking protocol
  const normalized = trimmed.replace(/[\u0000-\u001f\u007f\s]+/g, '').toLowerCase();
  if (normalized.startsWith('#') || normalized.startsWith('/') || normalized.startsWith('./') || normalized.startsWith('../')) {
    return trimmed;
  }
  if (/^(https?|mailto|tel):/.test(normalized)) {
    return trimmed;
  }
  return fallback;
}

function safeLinkProps(href, { external = true } = {}) {
  const safeHref = sanitizeUrl(href, '#');
  const isExternal = external && /^https?:\/\//i.test(safeHref);
  return isExternal
    ? { href: safeHref, target: '_blank', rel: 'noopener noreferrer' }
    : { href: safeHref };
}

function randomToken(bytes = 16) {
  const size = Math.max(1, Math.min(256, Math.floor(Number(bytes) || 16)));
  if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    const arr = new Uint8Array(size);
    globalThis.crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let out = '';
  for (let i = 0; i < size; i++) {
    out += Math.floor(Math.random() * 256).toString(16).padStart(2, '0');
  }
  return out;
}

export const security = {
  escapeHtml,
  sanitizeUrl,
  safeLinkProps,
  randomToken,
};

// ── 3D Architecture Geometry Generators (Scene3D-compatible) ─────────────
// Returns { vertices: [ [x, y, z], ... ], faces: [ { idx: [...], color }, ... ], color }

function pushBox(vertices, faces, cx, cy, cz, w, h, d, col) {
  const hw = w / 2, hh = h / 2, hd = d / 2;
  const base = vertices.length;
  vertices.push(
    [cx - hw, cy - hh, cz - hd],
    [cx + hw, cy - hh, cz - hd],
    [cx + hw, cy + hh, cz - hd],
    [cx - hw, cy + hh, cz - hd],
    [cx - hw, cy - hh, cz + hd],
    [cx + hw, cy - hh, cz + hd],
    [cx + hw, cy + hh, cz + hd],
    [cx - hw, cy + hh, cz + hd]
  );
  const quadIdx = [
    [0, 3, 2, 1],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [2, 3, 7, 6],
    [0, 4, 7, 3],
    [1, 2, 6, 5],
  ];
  for (const idx of quadIdx) {
    faces.push({ idx: idx.map((i) => i + base), color: col });
  }
}

function createExtrudedPolygon({
  sides = 6,
  radius = 1,
  height = 1.4,
  color: col = '#6366f1',
  center = [0, 0, 0],
} = {}) {
  const n = Math.max(3, Math.floor(sides));
  const [cx, cy, cz] = center;
  const hh = height / 2;
  const vertices = [];
  const faces = [];

  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    vertices.push([cx + Math.cos(a) * radius, cy - hh, cz + Math.sin(a) * radius]);
  }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    vertices.push([cx + Math.cos(a) * radius, cy + hh, cz + Math.sin(a) * radius]);
  }

  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    faces.push({ idx: [i, next, n + next, n + i], color: col });
  }
  const bottom = [];
  const top = [];
  for (let i = 0; i < n; i++) {
    bottom.push(n - 1 - i);
    top.push(n + i);
  }
  faces.push({ idx: bottom, color: darken(col, 0.12) });
  faces.push({ idx: top, color: lighten(col, 0.12) });

  return { vertices, faces, color: col };
}

function createSpiralRamp({
  turns = 2,
  stepsPerTurn = 16,
  innerRadius = 0.45,
  outerRadius = 1.15,
  height = 2.0,
  thickness = 0.08,
  color: col = '#06b6d4',
} = {}) {
  const totalSteps = Math.max(6, Math.floor(turns * stepsPerTurn));
  const vertices = [];
  const faces = [];
  const yStart = -height / 2;

  for (let i = 0; i <= totalSteps; i++) {
    const t = i / totalSteps;
    const angle = t * turns * Math.PI * 2;
    const y = yStart + t * height;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    // 4 vertices per cross-section: inner-top, outer-top, outer-bot, inner-bot
    vertices.push(
      [ca * innerRadius, y + thickness / 2, sa * innerRadius],
      [ca * outerRadius, y + thickness / 2, sa * outerRadius],
      [ca * outerRadius, y - thickness / 2, sa * outerRadius],
      [ca * innerRadius, y - thickness / 2, sa * innerRadius]
    );
  }

  for (let i = 0; i < totalSteps; i++) {
    const b0 = i * 4;
    const b1 = (i + 1) * 4;
    faces.push({ idx: [b0 + 0, b0 + 1, b1 + 1, b1 + 0], color: lighten(col, 0.08) }); // top
    faces.push({ idx: [b0 + 3, b1 + 3, b1 + 2, b0 + 2], color: darken(col, 0.15) });  // bottom
    faces.push({ idx: [b0 + 1, b0 + 2, b1 + 2, b1 + 1], color: col });                 // outer rim
    faces.push({ idx: [b0 + 0, b1 + 0, b1 + 3, b0 + 3], color: darken(col, 0.08) });  // inner rim
  }

  return { vertices, faces, color: col };
}

function createGeodesicDome({
  radius = 1.2,
  rings = 5,
  segments = 14,
  color: col = '#8b5cf6',
} = {}) {
  const rCount = Math.max(2, Math.floor(rings));
  const sCount = Math.max(6, Math.floor(segments));
  const vertices = [];
  const faces = [];
  const yOffset = -radius * 0.35;

  for (let r = 0; r < rCount; r++) {
    const phi = (r / rCount) * (Math.PI / 2);
    const ringR = Math.cos(phi) * radius;
    const y = Math.sin(phi) * radius + yOffset;
    const twist = (r % 2) * (Math.PI / sCount);
    for (let s = 0; s < sCount; s++) {
      const theta = (s / sCount) * Math.PI * 2 + twist;
      vertices.push([Math.cos(theta) * ringR, y, Math.sin(theta) * ringR]);
    }
  }
  const apexIndex = vertices.length;
  vertices.push([0, radius + yOffset, 0]);

  for (let r = 0; r < rCount - 1; r++) {
    const rowA = r * sCount;
    const rowB = (r + 1) * sCount;
    const bandColor = r % 2 === 0 ? col : lighten(col, 0.14);
    for (let s = 0; s < sCount; s++) {
      const next = (s + 1) % sCount;
      faces.push({ idx: [rowA + s, rowA + next, rowB + s], color: bandColor });
      faces.push({ idx: [rowA + next, rowB + next, rowB + s], color: darken(bandColor, 0.08) });
    }
  }

  const topRow = (rCount - 1) * sCount;
  for (let s = 0; s < sCount; s++) {
    const next = (s + 1) % sCount;
    faces.push({ idx: [topRow + s, topRow + next, apexIndex], color: lighten(col, 0.2) });
  }

  return { vertices, faces, color: col };
}

function createColumnGrid({
  rows = 3,
  cols = 3,
  spacing = 0.72,
  columnWidth = 0.14,
  columnHeight = 1.35,
  withBase = true,
  withRoof = true,
  color: col = '#cbd5e1',
} = {}) {
  const rN = Math.max(1, Math.floor(rows));
  const cN = Math.max(1, Math.floor(cols));
  const vertices = [];
  const faces = [];

  const totalW = (cN - 1) * spacing;
  const totalD = (rN - 1) * spacing;
  const startX = -totalW / 2;
  const startZ = -totalD / 2;

  for (let r = 0; r < rN; r++) {
    for (let c = 0; c < cN; c++) {
      const x = startX + c * spacing;
      const z = startZ + r * spacing;
      pushBox(vertices, faces, x, 0, z, columnWidth, columnHeight, columnWidth, col);
    }
  }

  const slabW = totalW + columnWidth + 0.45;
  const slabD = totalD + columnWidth + 0.45;
  if (withBase) {
    pushBox(vertices, faces, 0, -columnHeight / 2 - 0.09, 0, slabW, 0.18, slabD, darken(col, 0.18));
  }
  if (withRoof) {
    pushBox(vertices, faces, 0, columnHeight / 2 + 0.08, 0, slabW, 0.16, slabD, lighten(col, 0.08));
  }

  return { vertices, faces, color: col };
}

function createArchSpan({
  span = 2.4,
  height = 1.45,
  depth = 0.65,
  thickness = 0.24,
  segments = 14,
  color: col = '#6366f1',
} = {}) {
  const segs = Math.max(6, Math.floor(segments));
  const halfSpan = span / 2;
  const innerR = Math.max(0.2, halfSpan - thickness);
  const outerR = halfSpan;
  const pierH = Math.max(0.1, height - halfSpan * 0.65);
  const yBase = -height / 2;
  const ySpring = yBase + pierH;
  const hd = depth / 2;

  const vertices = [];
  const faces = [];

  // Left and right piers
  const pierX = innerR + thickness / 2;
  pushBox(vertices, faces, -pierX, yBase + pierH / 2, 0, thickness, pierH, depth, darken(col, 0.1));
  pushBox(vertices, faces, pierX, yBase + pierH / 2, 0, thickness, pierH, depth, darken(col, 0.1));

  // Arch voussoirs along elliptical curve
  const baseIdx = vertices.length;
  const ryScale = (height - pierH) / Math.max(0.1, outerR);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const angle = Math.PI * (1 - t); // left (PI) to right (0)
    const ix = Math.cos(angle) * innerR;
    const iy = ySpring + Math.sin(angle) * innerR * ryScale;
    const ox = Math.cos(angle) * outerR;
    const oy = ySpring + Math.sin(angle) * outerR * ryScale;
    vertices.push(
      [ix, iy, -hd],
      [ox, oy, -hd],
      [ox, oy, hd],
      [ix, iy, hd]
    );
  }

  for (let i = 0; i < segs; i++) {
    const b0 = baseIdx + i * 4;
    const b1 = baseIdx + (i + 1) * 4;
    const shade = i % 2 === 0 ? col : lighten(col, 0.1);
    faces.push({ idx: [b0 + 0, b0 + 1, b1 + 1, b1 + 0], color: shade });                 // back
    faces.push({ idx: [b0 + 3, b1 + 3, b1 + 2, b0 + 2], color: shade });                 // front
    faces.push({ idx: [b0 + 1, b0 + 2, b1 + 2, b1 + 1], color: lighten(col, 0.16) });    // outer extrados
    faces.push({ idx: [b0 + 0, b1 + 0, b1 + 3, b0 + 3], color: darken(col, 0.16) });     // inner intrados
  }

  return { vertices, faces, color: col };
}

export const arch = {
  createExtrudedPolygon,
  createSpiralRamp,
  createGeodesicDome,
  createColumnGrid,
  createArchSpan,
};

// ── Default Export & Global Registration ─────────────────────────────────

const XeonLib = {
  format,
  validation,
  storage,
  color,
  security,
  arch,
};

if (typeof globalThis !== 'undefined') {
  globalThis.XeonLib = XeonLib;
}

export default XeonLib;
