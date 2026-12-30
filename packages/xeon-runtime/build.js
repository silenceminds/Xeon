// Simple build script — bundles the ES module for browsers without ES module support
// In modern browsers, src/xeon-runtime.js works directly via <script type="module">
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, 'src/xeon-runtime.js'), 'utf8');

fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });

// ESM build (copy as-is)
fs.writeFileSync(path.join(__dirname, 'dist/xeon-runtime.esm.js'), src);

// Strip ESM export statements cleanly for UMD/CJS build
const body = src
  .replace(/^\s*export\s+\{[^}]*\};\s*$/gm, '')
  .replace(/^\s*export\s+default\s+[^;]+;\s*$/gm, '');

// UMD/IIFE build for older browsers and CommonJS environments
const umd = `(function(global, factory) {
  typeof exports === 'object' && typeof module !== 'undefined'
    ? module.exports = factory()
    : typeof define === 'function' && define.amd
      ? define(factory)
      : (global.XeonRuntime = factory());
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
${body}
  return XeonRuntime;
});
`;

fs.writeFileSync(path.join(__dirname, 'dist/xeon-runtime.js'), umd);

// TypeScript declarations (optional, for IDE support only — not required by Xeon)
const dts = `declare module '@xeon/runtime' {
  export function h(tag: string | Function | null, props?: object | null, ...children: any[]): Node;
  export function useState<T = any>(initialValue: T | (() => T)): [T, (next: T | ((prev: T) => T)) => void];
  export function useEffect(fn: () => void | (() => void), deps?: any[]): void;
  export function render(vdom: any, container: Node): void;
  export function text(value: any): Text;
  export function component(renderFn: Function): Function;
  export class Signal<T = any> {
    constructor(value: T);
    get(): T;
    set(value: T): void;
    subscribe(fn: () => void): () => void;
  }
  export default { h, useState, useEffect, render, text, component, Signal };
}
`;

fs.writeFileSync(path.join(__dirname, 'dist/xeon-runtime.d.ts'), dts);

console.log('✅ @xeon/runtime built → dist/');
