/**
 * @xeon/ui — Barrel export (50 vanilla JS components + runtime helpers)
 *
 * Re-exports every component category and the Xeon runtime helpers.
 * Import these in .xeon files:
 *   import { Container, Text, Button, Card, Badge } from "@xeon/ui";
 */

// Layout (8)
export { Container, Stack, Grid, Flex, Section, Divider, Spacer, Box } from './components/layout.js';

// Typography (5)
export { Text, Heading, Paragraph, Label, Caption } from './components/typography.js';

// Forms (8)
export { Input, Button, Checkbox, Switch, Select, Textarea, Radio, Form } from './components/forms.js';

// Display (9)
export { Card, Badge, Avatar, Image, List, Table, Skeleton, Accordion, Carousel } from './components/display.js';

// Overlays (6)
export { Modal, Dialog, Tooltip, Toast, Popover, Drawer } from './components/overlays.js';

// Navigation (7)
export { Navbar, Sidebar, Tabs, Breadcrumb, Pagination, Link, Menu } from './components/navigation.js';

// Feedback & Visual Effects (7)
export { Alert, Progress, Spinner, GlassPanel, GradientBackground, BlurBackdrop, Glow } from './components/feedback.js';

// Real Glassmorphism, Liquid Glass & 16 Intelligent Palettes (5 + catalog/helpers)
export {
  LiquidGlass, GlassCard, GlassNav, GlassButton, PalettePicker,
  PALETTE_CATALOG, computeContrastRatio, getIntelligenceReport,
} from './components/glass.js';

// Interactive 3D & Architecture Engine (2)
export { Scene3D, ArchStructure } from './components/scene3d.js';

// Motion & 114 Animations Library (2 + catalog)
export { Motion, AnimationGallery, ANIMATION_CATALOG } from './components/motion.js';

// Runtime helpers
export { h, useState, render, text } from '@xeon/runtime';
