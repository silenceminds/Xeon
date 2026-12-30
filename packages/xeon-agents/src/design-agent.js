/**
 * Xeon Design & Accessibility Agent
 * Verifies accessible names, reduced-motion awareness, active theme/palette attributes,
 * and Liquid Glass / contrast readiness, with safe automatic default fixes.
 * Pure vanilla JS ES module, zero external dependencies, browser- and Node-safe.
 */

function queryAll(root, selector) {
  if (!root || typeof root.querySelectorAll !== 'function') return [];
  try {
    return Array.from(root.querySelectorAll(selector));
  } catch {
    return [];
  }
}

function getAttr(el, name) {
  if (!el || typeof el.getAttribute !== 'function') return null;
  return el.getAttribute(name);
}

function setAttr(el, name, value) {
  if (el && typeof el.setAttribute === 'function') {
    el.setAttribute(name, value);
    return true;
  }
  return false;
}

function getDocElement(root) {
  if (!root) return null;
  return root.documentElement || root;
}

function hasAccessibleName(el) {
  if (!el) return true;
  const ariaLabel = getAttr(el, 'aria-label');
  if (ariaLabel && ariaLabel.trim()) return true;
  const ariaLabelledBy = getAttr(el, 'aria-labelledby');
  if (ariaLabelledBy && ariaLabelledBy.trim()) return true;
  const title = getAttr(el, 'title');
  if (title && title.trim()) return true;
  const text = typeof el.textContent === 'string' ? el.textContent.trim() : '';
  return text.length > 0;
}

function detectReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null;
  }
  try {
    return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch {
    return null;
  }
}

function computeDesignScore(issues) {
  let score = 100;
  for (const issue of issues) {
    if (issue.severity === 'high') score -= 12;
    else if (issue.severity === 'medium') score -= 6;
    else score -= 3;
  }
  return Math.max(0, Math.min(100, Math.round(score)));
}

function runDesignScan(root, { mutate = false, defaultTheme = 'dark', defaultPalette = 'xeon-violet' } = {}) {
  const docRoot = root || (typeof document !== 'undefined' ? document : null);
  const issues = [];
  const fixes = [];
  const stats = {
    buttonsChecked: 0,
    unlabeledButtons: 0,
    inputsChecked: 0,
    unlabeledInputs: 0,
    imagesChecked: 0,
    missingAlt: 0,
    prefersReducedMotion: detectReducedMotion(),
    hasDataTheme: false,
    hasDataPalette: false,
    glassElements: 0
  };

  if (!docRoot) {
    return { score: 100, issues, fixes, stats };
  }

  const docEl = getDocElement(docRoot);

  // 1. data-theme & data-palette presence
  const activeTheme = docEl ? getAttr(docEl, 'data-theme') : null;
  const activePalette = docEl ? getAttr(docEl, 'data-palette') : null;
  stats.hasDataTheme = Boolean(activeTheme && activeTheme.trim());
  stats.hasDataPalette = Boolean(activePalette && activePalette.trim());

  if (!stats.hasDataTheme) {
    if (mutate && docEl && setAttr(docEl, 'data-theme', defaultTheme)) {
      stats.hasDataTheme = true;
      fixes.push({
        type: 'default-theme-applied',
        message: `Set missing data-theme="${defaultTheme}" on document root.`
      });
    } else {
      issues.push({
        id: 'missing-data-theme',
        severity: 'low',
        category: 'theming',
        message: 'Document root is missing a data-theme attribute.'
      });
    }
  }

  if (!stats.hasDataPalette) {
    if (mutate && docEl && setAttr(docEl, 'data-palette', defaultPalette)) {
      stats.hasDataPalette = true;
      fixes.push({
        type: 'default-palette-applied',
        message: `Set missing data-palette="${defaultPalette}" on document root.`
      });
    } else {
      issues.push({
        id: 'missing-data-palette',
        severity: 'low',
        category: 'theming',
        message: 'Document root is missing a data-palette attribute.'
      });
    }
  }

  // 2. Buttons without accessible name
  const buttons = queryAll(docRoot, 'button');
  stats.buttonsChecked = buttons.length;
  for (const btn of buttons) {
    if (!hasAccessibleName(btn)) {
      stats.unlabeledButtons++;
      if (mutate) {
        const fallback = getAttr(btn, 'name') || getAttr(btn, 'id') || 'Button';
        setAttr(btn, 'aria-label', fallback);
        fixes.push({
          type: 'button-aria-label-fallback',
          message: `Added fallback aria-label="${fallback}" to unlabeled <button>.`
        });
      } else {
        issues.push({
          id: 'button-missing-label',
          severity: 'high',
          category: 'accessibility',
          message: 'Button element is missing text content and aria-label.'
        });
      }
    }
  }

  // 3. Inputs without associated label / aria-label
  const labels = queryAll(docRoot, 'label[for]');
  const labelForSet = new Set(labels.map((l) => getAttr(l, 'for')).filter(Boolean));

  const inputs = queryAll(docRoot, 'input, select, textarea');
  stats.inputsChecked = inputs.length;
  for (const input of inputs) {
    const inputType = (getAttr(input, 'type') || '').toLowerCase();
    if (inputType === 'hidden' || inputType === 'submit' || inputType === 'button') continue;

    const id = getAttr(input, 'id');
    const hasForLabel = Boolean(id && labelForSet.has(id));
    const hasAria =
      Boolean((getAttr(input, 'aria-label') || '').trim()) ||
      Boolean((getAttr(input, 'aria-labelledby') || '').trim()) ||
      Boolean((getAttr(input, 'title') || '').trim());

    if (!hasForLabel && !hasAria) {
      stats.unlabeledInputs++;
      if (mutate) {
        const placeholder = getAttr(input, 'placeholder') || getAttr(input, 'name') || 'Input field';
        setAttr(input, 'aria-label', placeholder);
        fixes.push({
          type: 'input-aria-label-fallback',
          message: `Added fallback aria-label="${placeholder}" to unlabeled form control.`
        });
      } else {
        issues.push({
          id: 'input-missing-label',
          severity: 'high',
          category: 'accessibility',
          message: `Form control (${inputType || 'field'}) is missing a label or aria-label.`
        });
      }
    }
  }

  // 4. Images without alt attribute
  const images = queryAll(docRoot, 'img');
  stats.imagesChecked = images.length;
  for (const img of images) {
    if (getAttr(img, 'alt') === null) {
      stats.missingAlt++;
      issues.push({
        id: 'img-missing-alt',
        severity: 'medium',
        category: 'accessibility',
        message: `Image is missing alt attribute (${getAttr(img, 'src') || 'no src'}).`
      });
    }
  }

  // 5. Non-semantic clickable elements
  const clickable = queryAll(docRoot, '[data-clickable]');
  for (const el of clickable) {
    const role = getAttr(el, 'role');
    if (!role) {
      if (mutate) {
        setAttr(el, 'role', 'button');
        if (getAttr(el, 'tabindex') === null) {
          setAttr(el, 'tabindex', '0');
        }
        fixes.push({
          type: 'role-button-fallback',
          message: 'Added role="button" and tabindex="0" fallback to [data-clickable] element.'
        });
      } else {
        issues.push({
          id: 'missing-button-role',
          severity: 'medium',
          category: 'accessibility',
          message: 'Interactive [data-clickable] element is missing role="button".'
        });
      }
    }
  }

  // 6. Liquid Glass / contrast readiness hint
  const glassNodes = queryAll(docRoot, '[data-glass], .glass, .liquid-glass');
  stats.glassElements = glassNodes.length;
  if (stats.glassElements > 0 && !stats.hasDataTheme) {
    issues.push({
      id: 'glass-contrast-context',
      severity: 'low',
      category: 'contrast',
      message: 'Liquid Glass surfaces detected without explicit data-theme contrast context.'
    });
  }

  const score = computeDesignScore(issues);
  return { score, issues, fixes, stats };
}

/**
 * Creates a Xeon Design & Accessibility Agent instance.
 *
 * @param {object} [options]
 */
export function createDesignAgent(options = {}) {
  const defaultRoot = options.root || null;
  const defaultTheme = options.defaultTheme || 'dark';
  const defaultPalette = options.defaultPalette || 'xeon-violet';

  let lastReport = {
    name: 'design',
    score: 100,
    issues: [],
    fixes: [],
    stats: {
      buttonsChecked: 0,
      unlabeledButtons: 0,
      inputsChecked: 0,
      unlabeledInputs: 0,
      imagesChecked: 0,
      missingAlt: 0,
      prefersReducedMotion: detectReducedMotion(),
      hasDataTheme: false,
      hasDataPalette: false,
      glassElements: 0
    },
    lastRunAt: null
  };

  function runAudit(root = defaultRoot) {
    const res = runDesignScan(root, { mutate: false, defaultTheme, defaultPalette });
    lastReport = {
      name: 'design',
      score: res.score,
      issues: res.issues,
      fixes: lastReport.fixes,
      stats: res.stats,
      lastRunAt: new Date().toISOString()
    };
    return lastReport;
  }

  function autoFix(root = defaultRoot) {
    const res = runDesignScan(root, { mutate: true, defaultTheme, defaultPalette });
    lastReport = {
      name: 'design',
      score: res.score,
      issues: res.issues,
      fixes: res.fixes,
      stats: res.stats,
      lastRunAt: new Date().toISOString()
    };
    return lastReport;
  }

  function getReport() {
    return {
      ...lastReport,
      issues: [...lastReport.issues],
      fixes: [...lastReport.fixes],
      stats: { ...lastReport.stats }
    };
  }

  return {
    name: 'design',
    runAudit,
    autoFix,
    getReport
  };
}
