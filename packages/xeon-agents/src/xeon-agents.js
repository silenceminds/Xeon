/**
 * Xeon Agents Orchestrator
 * Combines security, monitor, design, and performance agents into one autonomous suite.
 * Pure vanilla JS ES module, zero external dependencies, browser- and Node-safe.
 */

import {
  createSecurityAgent,
  sanitizeUrl,
  escapeHtml,
  hardenDocument,
  getRecommendedCSP
} from './security-agent.js';
import { createMonitorAgent } from './monitor-agent.js';
import { createDesignAgent } from './design-agent.js';
import { createPerfAgent } from './perf-agent.js';

function computeCompositeHealthScore(reports) {
  const weighted =
    reports.security.score * 0.35 +
    reports.monitor.score * 0.25 +
    reports.design.score * 0.25 +
    reports.performance.score * 0.15;
  return Math.max(0, Math.min(100, Math.round(weighted)));
}

/**
 * Creates the full Xeon Agents suite.
 *
 * @param {object} [options]
 * @param {boolean} [options.autoProtect=true] Automatically harden security & apply safe design defaults on init.
 * @param {boolean} [options.autoStartMonitor=true] Automatically start runtime error monitoring.
 * @param {Document|Element} [options.root] Optional DOM root for auditing (defaults to global `document`).
 */
export function createXeonAgents(options = {}) {
  const autoProtectEnabled = options.autoProtect !== false;
  const autoStartMonitor = options.autoStartMonitor !== false;
  const root = options.root || null;

  const security = createSecurityAgent({ root, ...(options.security || {}) });
  const monitor = createMonitorAgent({ root, ...(options.monitor || {}) });
  const design = createDesignAgent({ root, ...(options.design || {}) });
  const performance = createPerfAgent({ root, ...(options.performance || {}) });

  let lastSummary = null;

  function buildSummary(reports) {
    const healthScore = computeCompositeHealthScore(reports);
    const issuesFound =
      reports.security.issues.length +
      reports.monitor.issues.length +
      reports.design.issues.length +
      reports.performance.issues.length;
    const issuesFixed =
      (reports.security.fixes ? reports.security.fixes.length : 0) +
      (reports.monitor.fixes ? reports.monitor.fixes.length : 0) +
      (reports.design.fixes ? reports.design.fixes.length : 0);

    lastSummary = {
      healthScore,
      securityGrade: reports.security.grade,
      issuesFound,
      issuesFixed,
      agents: {
        security: { score: reports.security.score, grade: reports.security.grade, issues: reports.security.issues.length, fixes: (reports.security.fixes || []).length },
        monitor: { score: reports.monitor.score, running: Boolean(reports.monitor.running), errors: (reports.monitor.errors || []).length, issues: reports.monitor.issues.length },
        design: { score: reports.design.score, issues: reports.design.issues.length, fixes: (reports.design.fixes || []).length },
        performance: { score: reports.performance.score, issues: reports.performance.issues.length, domNodes: reports.performance.stats.domNodes }
      },
      recommendedCSP: reports.security.cspRecommended,
      reports,
      timestamp: new Date().toISOString()
    };

    return lastSummary;
  }

  function runAllAudits(targetRoot = root) {
    const reports = {
      security: security.runAudit(targetRoot),
      monitor: monitor.runAudit(targetRoot),
      design: design.runAudit(targetRoot),
      performance: performance.runAudit(targetRoot)
    };
    return buildSummary(reports);
  }

  function autoProtect(targetRoot = root) {
    const secReport = security.autoHarden(targetRoot);
    const desReport = design.autoFix(targetRoot);
    const monReport = monitor.runAudit(targetRoot);
    const perfReport = performance.runAudit(targetRoot);

    return buildSummary({
      security: secReport,
      monitor: monReport,
      design: desReport,
      performance: perfReport
    });
  }

  function getReport() {
    if (!lastSummary) {
      return runAllAudits(root);
    }
    return lastSummary;
  }

  function start() {
    monitor.start();
    return true;
  }

  function stop() {
    monitor.stop();
    return true;
  }

  if (autoStartMonitor) {
    monitor.start();
  }

  if (autoProtectEnabled) {
    autoProtect(root);
  } else {
    runAllAudits(root);
  }

  return {
    security,
    monitor,
    design,
    performance,
    runAllAudits,
    autoProtect,
    getReport,
    getStatus: getReport,
    start,
    stop
  };
}

/**
 * Convenience initializer that creates the suite and registers it on `globalThis.XeonAgents`.
 *
 * @param {object} [options]
 */
export function initXeonAgents(options = {}) {
  const instance = createXeonAgents(options);
  if (typeof globalThis !== 'undefined') {
    globalThis.XeonAgents = {
      ...XeonAgentsAPI,
      instance
    };
  }
  return instance;
}

const XeonAgentsAPI = {
  createXeonAgents,
  initXeonAgents,
  createSecurityAgent,
  createMonitorAgent,
  createDesignAgent,
  createPerfAgent,
  sanitizeUrl,
  escapeHtml,
  hardenDocument,
  getRecommendedCSP
};

if (typeof globalThis !== 'undefined') {
  globalThis.XeonAgents = XeonAgentsAPI;
}

export {
  createSecurityAgent,
  createMonitorAgent,
  createDesignAgent,
  createPerfAgent,
  sanitizeUrl,
  escapeHtml,
  hardenDocument,
  getRecommendedCSP
};
