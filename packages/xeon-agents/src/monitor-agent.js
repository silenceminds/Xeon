/**
 * Xeon Monitor Agent
 * Watches runtime errors, broken images, missing alt attributes, duplicate IDs,
 * and horizontal overflow with safe, non-destructive remediation.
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

function computeMonitorScore(issues, errors) {
  let score = 100;
  score -= Math.min(40, errors.length * 10);
  for (const issue of issues) {
    if (issue.severity === 'high') score -= 12;
    else if (issue.severity === 'medium') score -= 6;
    else score -= 3;
  }
  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * Creates a Xeon Monitor Agent instance.
 *
 * @param {object} [options]
 */
export function createMonitorAgent(options = {}) {
  const defaultRoot = options.root || null;
  const maxErrors = Number.isFinite(options.maxErrors) ? options.maxErrors : 50;
  const autoRemediate = options.autoRemediate !== false;

  const errors = [];
  let running = false;
  let errorListener = null;
  let rejectionListener = null;

  let lastReport = {
    name: 'monitor',
    running: false,
    score: 100,
    errors: [],
    issues: [],
    fixes: [],
    stats: {
      imagesChecked: 0,
      brokenImages: 0,
      missingAlt: 0,
      duplicateIds: 0,
      hasHorizontalOverflow: false,
      runtimeErrors: 0
    },
    lastRunAt: null
  };

  function recordError(err, source = 'manual') {
    const message =
      err instanceof Error
        ? err.message
        : typeof err === 'string'
          ? err
          : err && typeof err.message === 'string'
            ? err.message
            : String(err);

    const entry = {
      source,
      message,
      stack: err instanceof Error && err.stack ? String(err.stack) : null,
      timestamp: new Date().toISOString()
    };

    errors.push(entry);
    if (errors.length > maxErrors) {
      errors.splice(0, errors.length - maxErrors);
    }

    lastReport.errors = [...errors];
    lastReport.stats.runtimeErrors = errors.length;
    lastReport.score = computeMonitorScore(lastReport.issues, errors);
    return entry;
  }

  function start() {
    if (running) return true;
    running = true;
    lastReport.running = true;

    const host = typeof window !== 'undefined' ? window : null;
    if (host && typeof host.addEventListener === 'function') {
      errorListener = (event) => {
        const msg = event && (event.message || (event.error && event.error.message)) || 'Unknown window error';
        recordError(event && event.error ? event.error : msg, 'window.error');
      };
      rejectionListener = (event) => {
        const reason = event ? event.reason : 'Unhandled promise rejection';
        recordError(reason, 'unhandledrejection');
      };

      host.addEventListener('error', errorListener);
      host.addEventListener('unhandledrejection', rejectionListener);
    }

    return true;
  }

  function stop() {
    if (!running) return false;
    running = false;
    lastReport.running = false;

    const host = typeof window !== 'undefined' ? window : null;
    if (host && typeof host.removeEventListener === 'function') {
      if (errorListener) host.removeEventListener('error', errorListener);
      if (rejectionListener) host.removeEventListener('unhandledrejection', rejectionListener);
    }
    errorListener = null;
    rejectionListener = null;
    return true;
  }

  function runAudit(root = defaultRoot) {
    const docRoot = root || (typeof document !== 'undefined' ? document : null);
    const issues = [];
    const fixes = [];
    const stats = {
      imagesChecked: 0,
      brokenImages: 0,
      missingAlt: 0,
      duplicateIds: 0,
      hasHorizontalOverflow: false,
      runtimeErrors: errors.length
    };

    if (docRoot) {
      // 1. Check images (broken + missing alt)
      const images = queryAll(docRoot, 'img');
      stats.imagesChecked = images.length;
      for (const img of images) {
        const complete = typeof img.complete === 'boolean' ? img.complete : true;
        const naturalWidth = typeof img.naturalWidth === 'number' ? img.naturalWidth : 1;
        if (!complete || naturalWidth === 0) {
          stats.brokenImages++;
          issues.push({
            id: 'broken-image',
            severity: 'high',
            category: 'media',
            message: `Broken or unloaded image detected (${getAttr(img, 'src') || 'no src'}).`
          });
          if (autoRemediate && setAttr(img, 'data-xeon-media-status', 'broken')) {
            fixes.push({
              type: 'broken-image-flagged',
              message: 'Flagged broken image with data-xeon-media-status="broken".'
            });
          }
        }

        const alt = getAttr(img, 'alt');
        if (alt === null) {
          stats.missingAlt++;
          issues.push({
            id: 'img-missing-alt',
            severity: 'medium',
            category: 'accessibility',
            message: `Image is missing alt attribute (${getAttr(img, 'src') || 'no src'}).`
          });
          if (autoRemediate && !getAttr(img, 'aria-label')) {
            const fallbackLabel = getAttr(img, 'title') || 'Image';
            if (setAttr(img, 'aria-label', fallbackLabel)) {
              fixes.push({
                type: 'img-fallback-aria-label',
                message: `Added fallback aria-label="${fallbackLabel}" to image missing alt.`
              });
            }
          }
        }
      }

      // 2. Check duplicate element IDs
      const idNodes = queryAll(docRoot, '[id]');
      const seenIds = new Map();
      for (const el of idNodes) {
        const id = getAttr(el, 'id');
        if (!id) continue;
        seenIds.set(id, (seenIds.get(id) || 0) + 1);
      }
      for (const [id, count] of seenIds.entries()) {
        if (count > 1) {
          stats.duplicateIds++;
          issues.push({
            id: 'duplicate-id',
            severity: 'medium',
            category: 'dom-health',
            message: `Duplicate DOM id="${id}" found ${count} times.`
          });
        }
      }

      // 3. Check horizontal overflow
      const docEl = docRoot.documentElement || docRoot;
      if (
        docEl &&
        typeof docEl.scrollWidth === 'number' &&
        typeof docEl.clientWidth === 'number' &&
        docEl.clientWidth > 0 &&
        docEl.scrollWidth > docEl.clientWidth
      ) {
        stats.hasHorizontalOverflow = true;
        issues.push({
          id: 'horizontal-overflow',
          severity: 'medium',
          category: 'responsive',
          message: `Horizontal overflow detected (scrollWidth ${docEl.scrollWidth}px > clientWidth ${docEl.clientWidth}px).`
        });
      }
    }

    const score = computeMonitorScore(issues, errors);

    lastReport = {
      name: 'monitor',
      running,
      score,
      errors: [...errors],
      issues,
      fixes,
      stats,
      lastRunAt: new Date().toISOString()
    };
    return lastReport;
  }

  function getReport() {
    return {
      ...lastReport,
      errors: [...lastReport.errors],
      issues: [...lastReport.issues],
      fixes: [...lastReport.fixes],
      stats: { ...lastReport.stats }
    };
  }

  return {
    name: 'monitor',
    start,
    stop,
    runAudit,
    getReport,
    recordError
  };
}
