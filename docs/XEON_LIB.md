# @xeon/lib

Pure vanilla JavaScript utility library for Xeon applications — zero external dependencies, zero React, zero TypeScript.

## Usage

```js
import XeonLib, { format, validation, storage, color, security, arch } from '@xeon/lib';

// Formatting
format.currency(1299.5);           // "$1,299.50"
format.compactNumber(48200);       // "48.2K"
format.date(Date.now());
format.relativeTime(Date.now() - 3600_000); // "1 hour ago"
format.slugify('Liquid Glass UI!'); // "liquid-glass-ui"
format.truncate('Hello Xeon world', 10);

// Validation
validation.isEmail('dev@xeon.lang');
validation.isUrl('https://xeon.lang');
validation.isEmpty('');
validation.minLength('xeon', 3);
validation.maxLength('xeon', 10);
validation.passwordStrength('Str0ng!Pass');

// Safe JSON storage (in-memory fallback when localStorage is unavailable)
storage.set('prefs', { theme: 'dark' });
storage.get('prefs', { theme: 'light' });
storage.remove('prefs');
storage.clear();

// Color & WCAG contrast
color.hexToRgb('#6366f1');
color.rgbToHex(99, 102, 241);
color.luminance('#0f172a');
color.contrastRatio('#ffffff', '#0f172a');
color.pickTextColor('#0f172a');    // "#ffffff"
color.lighten('#6366f1', 0.2);
color.darken('#6366f1', 0.2);

// Security
security.escapeHtml('<script>alert(1)</script>');
security.sanitizeUrl('javascript:alert(1)'); // "#"
security.safeLinkProps('https://xeon.lang');
security.randomToken(16);

// 3D Architecture Geometry Generators (ready for <Scene3D model="{...}" />)
const archModel = arch.createArchSpan({ span: 2.6, height: 1.5, color: '#6366f1' });
const domeModel = arch.createGeodesicDome({ radius: 1.2, rings: 5, segments: 14 });
const rampModel = arch.createSpiralRamp({ turns: 2, height: 2.0 });
const gridModel = arch.createColumnGrid({ rows: 3, cols: 3 });
const polyModel = arch.createExtrudedPolygon({ sides: 6, radius: 1, height: 1.4 });
```

Also exposed as `globalThis.XeonLib` when imported.
