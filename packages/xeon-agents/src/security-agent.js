/**
 * Xeon Security Agent
 * Enforces frontend security patterns automatically—even when the developer forgets.
 * Pure vanilla JS ES module, zero external dependencies, browser- and Node-safe.
 */

const DANGEROUS_PROTOCOL_RE = /^(?:javascript|vbscript):/i;
const DANGEROUS_DATA_RE = /^data:(?:text\/html|text\/javascript|application\/xhtml\+xml|image\/svg\+xml)/i;
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F\s]+/g;

const SECRET_PATTERNS = [
  { id: 'openai-like-key', label: 'Possible API secret key (sk-...)', regex: /\bsk-[A-Za-z0-9_-]{16,}\b/g },
  { id: 'google-api-key', label: 'Possible Google API key (AIza...)', regex: /\bAIza[0-9A-Za-z\-_]{20,}\b/g },
  { id: 'github-pat', label: 'Possible GitHub token (ghp_...)', regex: /\bghp_[0-9A-Za-z]{20,}\b/g },
  { id: 'github-fine-pat', label: 'Possible GitHub fine-grained token', regex: /\bgithub_pat_[0-9A-Za-z_]{20,}\b/g },
  { id: 'aws-access-key', label: 'Possible AWS Access Key ID', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { id: 'private-key', label: 'Exposed private key block', regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g }
];

const URL_ATTRIBUTES = ['href', 'src', 'action', 'formaction', 'xlink:href'];

/**
 * Sanitizes a URL string by blocking dangerous executable protocols.
 * Blocks `javascript:`, `vbscript:`, `data:text/html`, `data:text/javascript`,
 * `data:application/xhtml+xml`, and `data:image/svg+xml`.
 *
 * @param {string} url
 * @param {string} [fallback='#']
 * @returns {string}
 */
export function sanitizeUrl(url, fallback = '#') {
  if (url === null || url === undefined) return '';
  if (typeof url !== 'string') return fallback;

  const trimmed = url.trim();
  if (!trimmed) return '';

  // Remove ASCII control characters and whitespace before scheme inspection
  // to defeat obfuscations like "java\tscript:alert(1)".
  const normalized = trimmed.replace(CONTROL_CHAR_RE, '');

  if (DANGEROUS_PROTOCOL_RE.test(normalized) || DANGEROUS_DATA_RE.test(normalized)) {
    return fallback;
  }

  return trimmed;
}

/**
 * Escapes HTML special characters to prevent XSS when interpolating text.
 *
 * @param {unknown} str
 * @returns {string}
 */
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Builds a recommended Content-Security-Policy string for frontend apps.
 *
 * @param {object} [options]
 * @returns {string}
 */
export function getRecommendedCSP(options = {}) {
  const directives = [
    `default-src ${options.defaultSrc || "'self'"}`,
    `script-src ${options.scriptSrc || "'self'"}`,
    `style-src ${options.styleSrc || "'self' 'unsafe-inline'"}`,
    `img-src ${options.imgSrc || "'self' data: https:"}`,
    `font-src ${options.fontSrc || "'self' data: https:"}`,
    `connect-src ${options.connectSrc || "'self' https:"}`,
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'"
  ];

  if (options.upgradeInsecureRequests !== false) {
    directives.push('upgrade-insecure-requests');
  }
  if (options.reportUri) {
    directives.push(`report-uri ${options.reportUri}`);
  }

  return directives.join('; ');
}

function redactSecret(value) {
  if (typeof value !== 'string' || value.length < 8) return '***';
  return `${value.slice(0, 4)}...${value.slice(-2)}`;
}

function isLocalHostname(hostname) {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    hostname === '::1'
  );
}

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

function removeAttr(el, name) {
  if (el && typeof el.removeAttribute === 'function') {
    el.removeAttribute(name);
    return true;
  }
  return false;
}

function getAttributesList(el) {
  if (!el || !el.attributes) return [];
  return Array.from(el.attributes);
}

function getElementTag(el) {
  return el && el.tagName ? String(el.tagName).toLowerCase() : 'node';
}

function isDangerousRawUrl(val) {
  if (typeof val !== 'string' || !val.trim()) return false;
  const normalized = val.trim().replace(CONTROL_CHAR_RE, '');
  return DANGEROUS_PROTOCOL_RE.test(normalized) || DANGEROUS_DATA_RE.test(normalized);
}

function detectSecretsInText(text) {
  const findings = [];
  if (typeof text !== 'string' || !text) return findings;

  for (const pattern of SECRET_PATTERNS) {
    pattern.regex.lastIndex = 0;
    let match;
    while ((match = pattern.regex.exec(text)) !== null) {
      findings.push({
        id: pattern.id,
        severity: 'critical',
        category: 'secret-exposure',
        message: `${pattern.label} detected in rendered text (${redactSecret(match[0])}).`
      });
      if (findings.length >= 25) return findings;
    }
  }
  return findings;
}

function computeSecurityGrade(score) {
  if (score >= 95) return 'A+';
  if (score >= 85) return 'A';
  if (score >= 70) return 'B';
  return 'C';
}

function computeSecurityScore(issues, hasCSP) {
  let score = 100;
  for (const issue of issues) {
    if (issue.severity === 'critical') score -= 25;
    else if (issue.severity === 'high') score -= 12;
    else if (issue.severity === 'medium') score -= 6;
    else score -= 3;
  }
  if (!hasCSP) score -= 5;
  return Math.max(0, Math.min(100, Math.round(score)));
}

function scanAndHarden(root, { mutate = true, cspOptions = {}, allowInlineHandlers = false, locationOverride = null } = {}) {
  const docRoot = root || (typeof document !== 'undefined' ? document : null);
  const cspRecommended = getRecommendedCSP(cspOptions);
  const issues = [];
  const fixes = [];
  const stats = {
    blankLinksChecked: 0,
    blankLinksFixed: 0,
    dangerousUrlsFound: 0,
    dangerousUrlsFixed: 0,
    inlineHandlersFound: 0,
    inlineHandlersRemoved: 0,
    passwordInputsChecked: 0,
    passwordInputsFixed: 0,
    secretsFound: 0,
    hasCSP: false
  };

  if (!docRoot) {
    return {
      applied: 0,
      issues,
      fixes,
      stats,
      score: 95,
      grade: 'A+',
      cspRecommended
    };
  }

  // 1. Check CSP meta tag presence
  const cspMeta = queryAll(docRoot, 'meta[http-equiv="Content-Security-Policy"], meta[http-equiv="content-security-policy"]');
  stats.hasCSP = cspMeta.length > 0;
  if (!stats.hasCSP) {
    issues.push({
      id: 'missing-csp',
      severity: 'low',
      category: 'csp',
      message: 'No Content-Security-Policy <meta> tag found. Recommended policy available via getRecommendedCSP().',
      recommendation: cspRecommended
    });
  }

  // 2. Enforce rel="noopener noreferrer" on target="_blank" links
  const blankLinks = queryAll(docRoot, 'a[target="_blank"]');
  stats.blankLinksChecked = blankLinks.length;
  for (const link of blankLinks) {
    const existingRel = (getAttr(link, 'rel') || '').trim();
    const tokens = existingRel ? existingRel.split(/\s+/).filter(Boolean) : [];
    const lowerTokens = new Set(tokens.map((t) => t.toLowerCase()));
    const needsNoopener = !lowerTokens.has('noopener');
    const needsNoreferrer = !lowerTokens.has('noreferrer');

    if (needsNoopener || needsNoreferrer) {
      if (mutate) {
        if (needsNoopener) tokens.push('noopener');
        if (needsNoreferrer) tokens.push('noreferrer');
        setAttr(link, 'rel', tokens.join(' '));
        stats.blankLinksFixed++;
        fixes.push({
          type: 'tabnabbing-protection',
          message: 'Added rel="noopener noreferrer" to target="_blank" link.'
        });
      } else {
        issues.push({
          id: 'unsafe-blank-link',
          severity: 'medium',
          category: 'link-safety',
          message: 'Link with target="_blank" is missing rel="noopener noreferrer".'
        });
      }
    }
  }

  // 3. Scan/strip dangerous URL attributes and inline on* event handlers
  const allNodes = queryAll(docRoot, '*');
  for (const el of allNodes) {
    const tag = getElementTag(el);

    for (const attrName of URL_ATTRIBUTES) {
      const rawVal = getAttr(el, attrName);
      if (rawVal !== null && isDangerousRawUrl(rawVal)) {
        stats.dangerousUrlsFound++;
        if (mutate) {
          if (attrName === 'href') {
            setAttr(el, attrName, '#');
          } else {
            removeAttr(el, attrName);
          }
          stats.dangerousUrlsFixed++;
          fixes.push({
            type: 'dangerous-url-stripped',
            message: `Neutralized dangerous ${attrName} attribute on <${tag}>.`
          });
        } else {
          issues.push({
            id: 'dangerous-url',
            severity: 'high',
            category: 'xss',
            message: `Dangerous URL scheme in ${attrName} on <${tag}>.`
          });
        }
      }
    }

    if (!allowInlineHandlers) {
      const attrs = getAttributesList(el);
      for (const attr of attrs) {
        const name = attr && attr.name ? String(attr.name) : '';
        if (/^on[a-z]+$/i.test(name)) {
          stats.inlineHandlersFound++;
          if (mutate) {
            removeAttr(el, name);
            stats.inlineHandlersRemoved++;
            fixes.push({
              type: 'inline-handler-removed',
              message: `Removed inline event attribute "${name}" from <${tag}>.`
            });
          } else {
            issues.push({
              id: 'inline-handler',
              severity: 'high',
              category: 'xss',
              message: `Inline event handler attribute "${name}" found on <${tag}>.`
            });
          }
        }
      }
    }
  }

  // 4. Password input hardening & non-HTTPS check
  const loc = locationOverride || (typeof location !== 'undefined' ? location : null);
  const isInsecureHttp =
    loc &&
    loc.protocol === 'http:' &&
    loc.hostname &&
    !isLocalHostname(String(loc.hostname).toLowerCase());

  const passwordInputs = queryAll(docRoot, 'input[type="password"]');
  stats.passwordInputsChecked = passwordInputs.length;
  for (const input of passwordInputs) {
    const autocomplete = getAttr(input, 'autocomplete');
    if (!autocomplete || !autocomplete.trim()) {
      if (mutate) {
        setAttr(input, 'autocomplete', 'off');
        stats.passwordInputsFixed++;
        fixes.push({
          type: 'password-autocomplete',
          message: 'Added autocomplete="off" to password input.'
        });
      } else {
        issues.push({
          id: 'password-missing-autocomplete',
          severity: 'low',
          category: 'credentials',
          message: 'Password input is missing an explicit autocomplete attribute.'
        });
      }
    }

    if (isInsecureHttp) {
      issues.push({
        id: 'password-over-http',
        severity: 'critical',
        category: 'transport',
        message: 'Password input detected on an insecure HTTP origin. Serve over HTTPS.'
      });
    }
  }

  // 5. Exposed secret pattern scan in visible/document text
  const textTarget =
    docRoot.body && typeof docRoot.body.textContent === 'string'
      ? docRoot.body.textContent
      : typeof docRoot.textContent === 'string'
        ? docRoot.textContent
        : '';

  const secretFindings = detectSecretsInText(textTarget);
  stats.secretsFound = secretFindings.length;
  issues.push(...secretFindings);

  const score = computeSecurityScore(issues, stats.hasCSP);
  const grade = computeSecurityGrade(score);

  return {
    applied: fixes.length,
    issues,
    fixes,
    stats,
    score,
    grade,
    cspRecommended
  };
}

/**
 * Automatically hardens a DOM root in place.
 *
 * @param {Document|Element} [root]
 * @param {object} [options]
 * @returns {object} Hardening summary
 */
export function hardenDocument(root, options = {}) {
  return scanAndHarden(root, { ...options, mutate: true });
}

/**
 * Creates a Xeon Security Agent instance.
 *
 * @param {object} [options]
 */
export function createSecurityAgent(options = {}) {
  const defaultRoot = options.root || null;
  const cspOptions = options.csp || {};
  const allowInlineHandlers = Boolean(options.allowInlineHandlers);

  let lastReport = {
    name: 'security',
    score: 100,
    grade: 'A+',
    issues: [],
    fixes: [],
    stats: {
      blankLinksChecked: 0,
      blankLinksFixed: 0,
      dangerousUrlsFound: 0,
      dangerousUrlsFixed: 0,
      inlineHandlersFound: 0,
      inlineHandlersRemoved: 0,
      passwordInputsChecked: 0,
      passwordInputsFixed: 0,
      secretsFound: 0,
      hasCSP: false
    },
    cspRecommended: getRecommendedCSP(cspOptions),
    lastRunAt: null
  };

  function runAudit(root = defaultRoot) {
    const result = scanAndHarden(root, {
      mutate: false,
      cspOptions,
      allowInlineHandlers,
      locationOverride: options.location || null
    });
    lastReport = {
      name: 'security',
      score: result.score,
      grade: result.grade,
      issues: result.issues,
      fixes: lastReport.fixes,
      stats: result.stats,
      cspRecommended: result.cspRecommended,
      lastRunAt: new Date().toISOString()
    };
    return lastReport;
  }

  function autoHarden(root = defaultRoot) {
    const result = scanAndHarden(root, {
      mutate: true,
      cspOptions,
      allowInlineHandlers,
      locationOverride: options.location || null
    });
    lastReport = {
      name: 'security',
      score: result.score,
      grade: result.grade,
      issues: result.issues,
      fixes: result.fixes,
      stats: result.stats,
      cspRecommended: result.cspRecommended,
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
    name: 'security',
    runAudit,
    autoHarden,
    getReport,
    getRecommendedCSP: (custom) => getRecommendedCSP({ ...cspOptions, ...custom })
  };
}
