# @xeon/agents

Zero-dependency vanilla JavaScript ES module suite providing autonomous frontend agents for:

- **Security (`security-agent.js`)** — Automatic hardening even when developers forget.
- **Monitor (`monitor-agent.js`)** — Runtime errors, broken images, missing `alt`, duplicate IDs, and horizontal overflow.
- **Design & Accessibility (`design-agent.js`)** — Accessible names, `prefers-reduced-motion`, `data-theme`/`data-palette` defaults, and Liquid Glass/contrast checks.
- **Performance (`perf-agent.js`)** — DOM size, `<style>`/`<canvas>`/`<script>` counts, and render timing hints.

## Quick Start

```js
import { createXeonAgents, sanitizeUrl, escapeHtml } from '@xeon/agents';

// Automatically protects DOM, starts monitoring, and runs full audits
const agents = createXeonAgents({ autoProtect: true });

console.log(agents.getReport());
// {
//   healthScore: 98,
//   securityGrade: 'A+',
//   issuesFound: 1,
//   issuesFixed: 3,
//   agents: { security, monitor, design, performance },
//   recommendedCSP: "default-src 'self'; ..."
// }
```

## Security Helpers

- `sanitizeUrl(url)` — Blocks `javascript:`, `vbscript:`, `data:text/html`, `data:text/javascript`, `data:application/xhtml+xml`, and `data:image/svg+xml` (including whitespace/control-char obfuscations).
- `escapeHtml(str)` — Escapes `&`, `<`, `>`, `"`, `'`.
- `hardenDocument(root)` — Automatically:
  - Adds `rel="noopener noreferrer"` on `a[target="_blank"]`.
  - Neutralizes dangerous URL attributes (`href`, `src`, `action`, `formaction`, `xlink:href`).
  - Removes inline `on*` string event handlers from untrusted DOM nodes.
  - Adds missing `autocomplete="off"` on password inputs and flags password inputs over non-HTTPS origins.
  - Scans visible text for exposed secret patterns (`sk-...`, `AIza...`, `ghp_...`, `github_pat_...`, `AKIA...`, private keys) and reports redacted warnings.
  - Recommends a strict Content-Security-Policy header/meta policy via `getRecommendedCSP()`.

## Global Access

Importing `@xeon/agents` attaches the API to `globalThis.XeonAgents`. Call `initXeonAgents(options)` to also bind a live `globalThis.XeonAgents.instance`.
