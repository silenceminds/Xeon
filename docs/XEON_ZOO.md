# @xeon/zoo

Curated collection of 8 ready-to-use `.xeon` page templates plus a custom page code generator. Pure vanilla JavaScript ES modules with zero external dependencies.

## Templates

1. `saas-liquid` — Liquid Glass SaaS Landing Page
2. `portfolio-glass` — Creative Designer Portfolio
3. `analytics-dash` — Executive Analytics Dashboard
4. `arch-3d-studio` — 3D Architecture Showcase
5. `ai-agent-console` — Autonomous AI Agents Console
6. `product-drop` — E-Commerce Liquid Glass Product Drop
7. `docs-portal` — Developer Documentation Portal
8. `minimal-blog` — Clean Minimal Studio Blog

## Usage

```js
import { getTemplates, getTemplateById, generateCustomPageCode, ZOO_TEMPLATES } from '@xeon/zoo';

const all = getTemplates(); // 8 templates
const saas = getTemplateById('saas-liquid');
const custom = generateCustomPageCode({
  title: 'Xeon Liquid Lab',
  subtitle: 'Pure vanilla JS frontends with 3D architecture.',
  palette: 'aurora',
  theme: 'dark',
  animation: 'float',
  preset3d: 'crystal',
  material3d: 'liquid-glass',
  includeAgents: true,
  includeFooter: true,
});
```

Open `packages/xeon-zoo/index.html` through any static server to browse all templates and inspect generated `.xeon` source code.
