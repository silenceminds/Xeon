/**
 * Xeon Performance Agent
 * Measures DOM node count, style/canvas/script counts, and render timing hints.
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

function getNavigationTimingHint() {
  if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') {
    return null;
  }
  try {
    const navEntries = performance.getEntriesByType('navigation');
    if (navEntries && navEntries.length > 0) {
      const nav = navEntries[0];
      return {
        domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd || 0),
        loadCompleteMs: Math.round(nav.loadEventEnd || 0)
      };
    }
  } catch {
    return null;
  }
  return null;
}

function computePerfScore(stats, issues) {
  let score = 100;
  for (const issue of issues) {
    if (issue.severity === 'high') score -= 18;
    else if (issue.severity === 'medium') score -= 10;
    else score -= 4;
  }
  if (stats.domNodes > 3000) score -= 10;
  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * Creates a Xeon Performance Agent instance.
 *
 * @param {object} [options]
 */
export function createPerfAgent(options = {}) {
  const defaultRoot = options.root || null;
  const maxDomNodesWarn = Number.isFinite(options.maxDomNodesWarn) ? options.maxDomNodesWarn : 1500;
  const maxDomNodesCritical = Number.isFinite(options.maxDomNodesCritical) ? options.maxDomNodesCritical : 3000;
  const maxScriptsWarn = Number.isFinite(options.maxScriptsWarn) ? options.maxScriptsWarn : 20;

  let lastReport = {
    name: 'performance',
    score: 100,
    issues: [],
    stats: {
      domNodes: 0,
      styleTags: 0,
      inlineStyleNodes: 0,
      canvasCount: 0,
      scriptCount: 0,
      auditDurationMs: 0,
      navigation: null
    },
    lastRunAt: null
  };

  function runAudit(root = defaultRoot) {
    const startMs = typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();

    const docRoot = root || (typeof document !== 'undefined' ? document : null);
    const issues = [];
    const stats = {
      domNodes: 0,
      styleTags: 0,
      inlineStyleNodes: 0,
      canvasCount: 0,
      scriptCount: 0,
      auditDurationMs: 0,
      navigation: getNavigationTimingHint()
    };

    if (docRoot) {
      stats.domNodes = queryAll(docRoot, '*').length;
      stats.styleTags = queryAll(docRoot, 'style').length;
      stats.inlineStyleNodes = queryAll(docRoot, '[style]').length;
      stats.canvasCount = queryAll(docRoot, 'canvas').length;
      stats.scriptCount = queryAll(docRoot, 'script').length;

      if (stats.domNodes > maxDomNodesCritical) {
        issues.push({
          id: 'dom-size-critical',
          severity: 'high',
          category: 'dom-performance',
          message: `Large DOM detected (${stats.domNodes} nodes > ${maxDomNodesCritical}). Consider virtualization.`
        });
      } else if (stats.domNodes > maxDomNodesWarn) {
        issues.push({
          id: 'dom-size-warn',
          severity: 'medium',
          category: 'dom-performance',
          message: `Elevated DOM node count (${stats.domNodes} nodes > ${maxDomNodesWarn}).`
        });
      }

      if (stats.scriptCount > maxScriptsWarn) {
        issues.push({
          id: 'script-count-warn',
          severity: 'low',
          category: 'bundles',
          message: `High <script> tag count (${stats.scriptCount}). Consider bundling or deferring scripts.`
        });
      }

      if (stats.canvasCount > 4) {
        issues.push({
          id: 'canvas-count-warn',
          severity: 'medium',
          category: 'rendering',
          message: `Multiple <canvas> surfaces (${stats.canvasCount}) may increase GPU memory usage.`
        });
      }
    }

    const endMs = typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
    stats.auditDurationMs = Number((endMs - startMs).toFixed(2));

    const score = computePerfScore(stats, issues);
    lastReport = {
      name: 'performance',
      score,
      issues,
      stats,
      lastRunAt: new Date().toISOString()
    };
    return lastReport;
  }

  function getReport() {
    return {
      ...lastReport,
      issues: [...lastReport.issues],
      stats: { ...lastReport.stats }
    };
  }

  return {
    name: 'performance',
    runAudit,
    getReport
  };
}
