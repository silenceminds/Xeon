/**
 * @xeon/zoo — Canonical .xeon Page Templates
 *
 * Every template uses valid canonical Xeon syntax:
 *   import { ... } from "@xeon/ui";
 *   component Name() { ... }
 *   quoted-brace props for dynamic values and event handlers.
 */

export const ZOO_TEMPLATES = [
  {
    id: 'saas-liquid',
    name: 'Liquid Glass SaaS Landing Page',
    category: 'Marketing',
    palette: 'aurora',
    theme: 'dark',
    animation: 'float',
    preset3d: 'crystal',
    description: 'Modern SaaS landing page with floating liquid glass nav, hero 3D crystal prism, pricing tiers, and interactive signup modal.',
    code: `import { Container, Stack, Grid, Flex, Section, Heading, Paragraph, Text, Badge, Button, LiquidGlass, GlassCard, GlassNav, GlassButton, PalettePicker, Scene3D, Modal, Input } from "@xeon/ui";

component SaasLiquidPage() {
    let [palette, setPalette] = useState("aurora");
    let [signupOpen, setSignupOpen] = useState(false);
    let [email, setEmail] = useState("");

    return <Container class="xeon-page xeon-theme-dark xeon-anim-float">
        <GlassNav sticky="true" floating="true">
            <Flex justify="between" align="center" gap="md">
                <Heading size="lg" weight="bold">Aether Cloud</Heading>
                <Flex gap="sm" align="center">
                    <PalettePicker active="{palette}" onChange="{(p) => setPalette(p)}" />
                    <GlassButton variant="primary" size="sm" action="{() => setSignupOpen(true)}">Get Started</GlassButton>
                </Flex>
            </Flex>
        </GlassNav>

        <Section padding="xl">
            <Grid columns="2" gap="lg">
                <Stack gap="md">
                    <Badge variant="info">v0.2 Liquid Glass</Badge>
                    <Heading size="3xl" weight="bold">Ship faster with declarative glass UI</Heading>
                    <Paragraph>Build crisp, reactive web apps with zero framework bloat, built-in Fresnel glassmorphism, and interactive 3D architecture models.</Paragraph>
                    <Flex gap="sm">
                        <GlassButton variant="primary" action="{() => setSignupOpen(true)}">Start Free Trial</GlassButton>
                        <GlassButton variant="default" action="{() => setPalette('emerald')}">Try Emerald Palette</GlassButton>
                    </Flex>
                </Stack>
                <LiquidGlass elevation="lg" radius="24" padding="1rem">
                    <Scene3D preset="crystal" material="liquid-glass" color="#6366f1" height="340" autoRotate="true" label="Aether Core" />
                </LiquidGlass>
            </Grid>
        </Section>

        <Section padding="lg">
            <Grid columns="3" gap="md">
                <GlassCard padding="1.5rem" glow="true">
                    <Stack gap="sm">
                        <Badge variant="success">Starter</Badge>
                        <Heading size="xl">$0 / mo</Heading>
                        <Text>Unlimited local builds and 8 Zoo templates.</Text>
                    </Stack>
                </GlassCard>
                <GlassCard padding="1.5rem" glow="true">
                    <Stack gap="sm">
                        <Badge variant="info">Pro</Badge>
                        <Heading size="xl">$29 / mo</Heading>
                        <Text>Team workspaces, 3D exports, and custom palettes.</Text>
                    </Stack>
                </GlassCard>
                <GlassCard padding="1.5rem">
                    <Stack gap="sm">
                        <Badge variant="warning">Enterprise</Badge>
                        <Heading size="xl">Custom</Heading>
                        <Text>Dedicated runtime support and private registries.</Text>
                    </Stack>
                </GlassCard>
            </Grid>
        </Section>

        <Modal open="{signupOpen}" onClose="{() => setSignupOpen(false)}" title="Create your workspace">
            <Stack gap="md">
                <Input type="email" placeholder="you@company.com" value="{email}" onInput="{(e) => setEmail(e.target.value)}" />
                <Button variant="primary" action="{() => setSignupOpen(false)}">Launch Workspace</Button>
            </Stack>
        </Modal>
    </Container>;
}`,
  },
  {
    id: 'portfolio-glass',
    name: 'Creative Designer Portfolio',
    category: 'Portfolio',
    palette: 'sunset',
    theme: 'dark',
    animation: 'fade-up',
    preset3d: 'pavilion',
    description: 'Editorial portfolio with frosted project cards, interactive category filter, bio header, and a 3D pavilion centerpiece.',
    code: `import { Container, Stack, Grid, Flex, Section, Heading, Paragraph, Text, Caption, Badge, Avatar, GlassNav, GlassCard, GlassButton, Tabs, ArchStructure } from "@xeon/ui";

component PortfolioGlassPage() {
    let [filter, setFilter] = useState("all");

    return <Container class="xeon-page xeon-theme-dark xeon-anim-fade-up">
        <GlassNav sticky="true" floating="true">
            <Flex justify="between" align="center">
                <Flex gap="sm" align="center">
                    <Avatar name="Maya Lin" size="sm" />
                    <Heading size="md" weight="bold">Maya Lin Studio</Heading>
                </Flex>
                <GlassButton variant="default" size="sm" action="{() => setFilter('all')}">Selected Works</GlassButton>
            </Flex>
        </GlassNav>

        <Section padding="xl">
            <Grid columns="2" gap="lg">
                <Stack gap="md">
                    <Badge variant="warning">Spatial & Product Design</Badge>
                    <Heading size="3xl" weight="bold">Designing tactile interfaces for modern glass screens.</Heading>
                    <Paragraph>Independent designer exploring motion systems, daylight-balanced palettes, and pure-web 3D architecture.</Paragraph>
                    <Flex gap="sm">
                        <GlassButton variant="primary" action="{() => setFilter('spatial')}">Spatial UI</GlassButton>
                        <GlassButton variant="default" action="{() => setFilter('brand')}">Brand Systems</GlassButton>
                    </Flex>
                </Stack>
                <ArchStructure type="pavilion" material="liquid-glass" color="#f97316" height="320" autoRotate="true" label="Glass Pavilion Study" />
            </Grid>
        </Section>

        <Section padding="lg">
            <Stack gap="md">
                <Caption>Active filter: {filter}</Caption>
                <Grid columns="3" gap="md">
                    <GlassCard padding="1.25rem" interactive="true">
                        <Stack gap="xs">
                            <Badge variant="info">Spatial</Badge>
                            <Heading size="lg">Solstice OS</Heading>
                            <Text>Translucent windowing and ambient focus controls.</Text>
                        </Stack>
                    </GlassCard>
                    <GlassCard padding="1.25rem" interactive="true">
                        <Stack gap="xs">
                            <Badge variant="success">Product</Badge>
                            <Heading size="lg">Meridian Atlas</Heading>
                            <Text>Real-time terrain viewer built with vanilla JS.</Text>
                        </Stack>
                    </GlassCard>
                    <GlassCard padding="1.25rem" interactive="true">
                        <Stack gap="xs">
                            <Badge variant="warning">Brand</Badge>
                            <Heading size="lg">Kora Acoustics</Heading>
                            <Text>Editorial storefront and acoustic room visualizer.</Text>
                        </Stack>
                    </GlassCard>
                </Grid>
            </Stack>
        </Section>
    </Container>;
}`,
  },
  {
    id: 'analytics-dash',
    name: 'Executive Analytics Dashboard',
    category: 'Dashboard',
    palette: 'obsidian',
    theme: 'dark',
    animation: 'slide',
    preset3d: 'skyscraper',
    description: 'Clean executive dashboard with KPI cards, progress meters, revenue table, status alerts, and interactive timeframe toggle.',
    code: `import { Container, Stack, Grid, Flex, Section, Heading, Text, Caption, Badge, Button, Card, GlassCard, Alert, Progress, Table, Divider } from "@xeon/ui";

component AnalyticsDashboardPage() {
    let [range, setRange] = useState("30d");

    return <Container class="xeon-page xeon-theme-dark xeon-anim-slide">
        <Section padding="lg">
            <Flex justify="between" align="center" gap="md">
                <Stack gap="xs">
                    <Heading size="2xl" weight="bold">Executive Overview</Heading>
                    <Caption>Showing live telemetry for {range}</Caption>
                </Stack>
                <Flex gap="xs">
                    <Button variant="secondary" size="sm" action="{() => setRange('7d')}">7D</Button>
                    <Button variant="primary" size="sm" action="{() => setRange('30d')}">30D</Button>
                    <Button variant="secondary" size="sm" action="{() => setRange('90d')}">90D</Button>
                </Flex>
            </Flex>
        </Section>

        <Section padding="md">
            <Alert variant="info">All regional pipelines are healthy. Next automated digest runs in 4 hours.</Alert>
        </Section>

        <Section padding="md">
            <Grid columns="4" gap="md">
                <GlassCard padding="1.25rem">
                    <Stack gap="xs">
                        <Caption>Monthly Recurring</Caption>
                        <Heading size="xl">$148.2K</Heading>
                        <Badge variant="success">+14.2%</Badge>
                    </Stack>
                </GlassCard>
                <GlassCard padding="1.25rem">
                    <Stack gap="xs">
                        <Caption>Active Teams</Caption>
                        <Heading size="xl">2,840</Heading>
                        <Badge variant="success">+8.7%</Badge>
                    </Stack>
                </GlassCard>
                <GlassCard padding="1.25rem">
                    <Stack gap="xs">
                        <Caption>Net Retention</Caption>
                        <Heading size="xl">121%</Heading>
                        <Badge variant="info">Target 115%</Badge>
                    </Stack>
                </GlassCard>
                <GlassCard padding="1.25rem">
                    <Stack gap="xs">
                        <Caption>Median Latency</Caption>
                        <Heading size="xl">38 ms</Heading>
                        <Badge variant="success">SLA Met</Badge>
                    </Stack>
                </GlassCard>
            </Grid>
        </Section>

        <Section padding="md">
            <Grid columns="2" gap="md">
                <Card variant="elevated" padding="lg">
                    <Stack gap="sm">
                        <Heading size="md">Quarterly Goal Progress</Heading>
                        <Divider />
                        <Text>Enterprise Expansion</Text>
                        <Progress value="78" max="100" />
                        <Text>Self-Serve Activation</Text>
                        <Progress value="64" max="100" />
                        <Text>APAC Rollout</Text>
                        <Progress value="52" max="100" />
                    </Stack>
                </Card>
                <Card variant="elevated" padding="lg">
                    <Stack gap="sm">
                        <Heading size="md">Top Regions</Heading>
                        <Table headers="Region,Revenue,Growth" rows="North America,$82.4K,+16%|Europe,$41.1K,+12%|Asia-Pacific,$24.7K,+19%" />
                    </Stack>
                </Card>
            </Grid>
        </Section>
    </Container>;
}`,
  },
  {
    id: 'arch-3d-studio',
    name: '3D Architecture Showcase',
    category: '3D & Spatial',
    palette: 'crystal',
    theme: 'dark',
    animation: 'float',
    preset3d: 'bridge',
    description: 'Interactive architectural studio viewer switching between pavilion, bridge, skyscraper, temple, arch, and spiral structures.',
    code: `import { Container, Stack, Grid, Flex, Section, Heading, Paragraph, Text, Badge, LiquidGlass, GlassCard, GlassButton, Scene3D, ArchStructure } from "@xeon/ui";

component Arch3DStudioPage() {
    let [structure, setStructure] = useState("bridge");
    let [material, setMaterial] = useState("liquid-glass");

    return <Container class="xeon-page xeon-theme-dark xeon-anim-float">
        <Section padding="lg">
            <Flex justify="between" align="center" gap="md">
                <Stack gap="xs">
                    <Badge variant="info">Pure JS 3D Engine</Badge>
                    <Heading size="2xl" weight="bold">Xeon Architecture Studio</Heading>
                    <Paragraph>Drag to orbit, scroll to zoom, and switch presets or materials in real time.</Paragraph>
                </Stack>
                <Flex gap="xs">
                    <GlassButton variant="default" size="sm" action="{() => setMaterial('liquid-glass')}">Liquid Glass</GlassButton>
                    <GlassButton variant="default" size="sm" action="{() => setMaterial('metallic')}">Metallic</GlassButton>
                    <GlassButton variant="default" size="sm" action="{() => setMaterial('wireframe')}">Wireframe</GlassButton>
                </Flex>
            </Flex>
        </Section>

        <Section padding="md">
            <Grid columns="3" gap="md">
                <LiquidGlass elevation="lg" radius="20" padding="1rem">
                    <ArchStructure type="{structure}" material="{material}" color="#38bdf8" height="380" width="640" autoRotate="true" showGrid="true" showAxes="true" label="{structure}" />
                </LiquidGlass>
                <GlassCard padding="1.25rem">
                    <Stack gap="sm">
                        <Heading size="md">Presets</Heading>
                        <GlassButton variant="default" size="sm" action="{() => setStructure('pavilion')}">Glass Pavilion</GlassButton>
                        <GlassButton variant="default" size="sm" action="{() => setStructure('bridge')}">Suspension Bridge</GlassButton>
                        <GlassButton variant="default" size="sm" action="{() => setStructure('skyscraper')}">Tower Spire</GlassButton>
                        <GlassButton variant="default" size="sm" action="{() => setStructure('arch')}">Triumphal Arch</GlassButton>
                        <GlassButton variant="default" size="sm" action="{() => setStructure('spiral')}">Spiral Helix</GlassButton>
                        <GlassButton variant="default" size="sm" action="{() => setStructure('temple')}">Colonnade Temple</GlassButton>
                    </Stack>
                </GlassCard>
                <GlassCard padding="1.25rem">
                    <Stack gap="sm">
                        <Heading size="md">Specimen Notes</Heading>
                        <Text>Active preset: {structure}</Text>
                        <Text>Shader mode: {material}</Text>
                        <Text>Rendered via HTML5 Canvas 2D software rasterizer with Blinn-Phong specular highlights and painter depth sorting.</Text>
                    </Stack>
                </GlassCard>
            </Grid>
        </Section>
    </Container>;
}`,
  },
  {
    id: 'ai-agent-console',
    name: 'Autonomous AI Agents Console',
    category: 'AI & DevTools',
    palette: 'cyber',
    theme: 'dark',
    animation: 'pulse',
    preset3d: 'spiral',
    description: 'Command center for monitoring autonomous agents, active tool runs, queue throughput, and human-in-the-loop approvals.',
    code: `import { Container, Stack, Grid, Flex, Section, Heading, Text, Caption, Badge, Button, GlassCard, GlassPanel, Alert, Progress, Switch, Textarea } from "@xeon/ui";

component AiAgentConsolePage() {
    let [autoApprove, setAutoApprove] = useState(false);
    let [prompt, setPrompt] = useState("Audit the checkout bundle and open a verification report.");

    return <Container class="xeon-page xeon-theme-dark xeon-anim-pulse">
        <Section padding="lg">
            <Flex justify="between" align="center" gap="md">
                <Stack gap="xs">
                    <Badge variant="success">3 Agents Online</Badge>
                    <Heading size="2xl" weight="bold">Autonomous Agent Console</Heading>
                    <Caption>Orchestrate planning, coding, and verification workers in parallel.</Caption>
                </Stack>
                <Flex gap="sm" align="center">
                    <Text>Auto-approve safe tools</Text>
                    <Switch checked="{autoApprove}" onChange="{(v) => setAutoApprove(v)}" />
                </Flex>
            </Flex>
        </Section>

        <Section padding="md">
            <Grid columns="3" gap="md">
                <GlassCard padding="1.25rem" glow="true">
                    <Stack gap="xs">
                        <Badge variant="info">Planner</Badge>
                        <Heading size="lg">atlas-01</Heading>
                        <Text>Decomposing workspace tasks into verified milestones.</Text>
                        <Progress value="82" max="100" />
                    </Stack>
                </GlassCard>
                <GlassCard padding="1.25rem" glow="true">
                    <Stack gap="xs">
                        <Badge variant="success">Builder</Badge>
                        <Heading size="lg">forge-02</Heading>
                        <Text>Editing ES modules and checking syntax integrity.</Text>
                        <Progress value="65" max="100" />
                    </Stack>
                </GlassCard>
                <GlassCard padding="1.25rem">
                    <Stack gap="xs">
                        <Badge variant="warning">Verifier</Badge>
                        <Heading size="lg">prism-03</Heading>
                        <Text>Running smoke tests and color contrast assertions.</Text>
                        <Progress value="40" max="100" />
                    </Stack>
                </GlassCard>
            </Grid>
        </Section>

        <Section padding="md">
            <GlassPanel padding="lg">
                <Stack gap="md">
                    <Heading size="md">Dispatch Task</Heading>
                    <Alert variant="info">Auto-approve mode is currently {autoApprove ? "enabled" : "disabled"}.</Alert>
                    <Textarea rows="3" value="{prompt}" onInput="{(e) => setPrompt(e.target.value)}" />
                    <Flex gap="sm">
                        <Button variant="primary" action="{() => setAutoApprove(true)}">Queue Run</Button>
                        <Button variant="secondary" action="{() => setPrompt('')}">Clear Prompt</Button>
                    </Flex>
                </Stack>
            </GlassPanel>
        </Section>
    </Container>;
}`,
  },
  {
    id: 'product-drop',
    name: 'E-Commerce Liquid Glass Product Drop',
    category: 'E-Commerce',
    palette: 'emerald',
    theme: 'light',
    animation: 'fade-up',
    preset3d: 'crystal',
    description: 'High-contrast product launch storefront with live bag counter, edition selector, glass product showcase, and spec grid.',
    code: `import { Container, Stack, Grid, Flex, Section, Heading, Paragraph, Text, Caption, Badge, GlassNav, GlassCard, GlassButton, LiquidGlass, Scene3D, Divider } from "@xeon/ui";

component ProductDropPage() {
    let [qty, setQty] = useState(1);
    let [edition, setEdition] = useState("Emerald Glass");
    let [inBag, setInBag] = useState(0);

    return <Container class="xeon-page xeon-theme-light xeon-anim-fade-up">
        <GlassNav sticky="true" floating="true">
            <Flex justify="between" align="center">
                <Heading size="lg" weight="bold">KINETIC LABS</Heading>
                <Badge variant="success">Bag ({inBag})</Badge>
            </Flex>
        </GlassNav>

        <Section padding="xl">
            <Grid columns="2" gap="lg">
                <LiquidGlass elevation="lg" radius="24" padding="1.25rem">
                    <Scene3D preset="crystal" material="liquid-glass" color="#10b981" height="360" autoRotate="true" label="{edition}" />
                </LiquidGlass>
                <Stack gap="md">
                    <Badge variant="warning">Limited Release</Badge>
                    <Heading size="3xl" weight="bold">Prism One Desk Beacon</Heading>
                    <Heading size="xl">$240</Heading>
                    <Paragraph>Precision-milled aluminum base topped with an optical glass prism engineered to diffuse ambient focus lighting.</Paragraph>
                    <Divider />
                    <Caption>Edition: {edition}</Caption>
                    <Flex gap="xs">
                        <GlassButton variant="default" size="sm" action="{() => setEdition('Emerald Glass')}">Emerald Glass</GlassButton>
                        <GlassButton variant="default" size="sm" action="{() => setEdition('Aurora Frost')}">Aurora Frost</GlassButton>
                        <GlassButton variant="default" size="sm" action="{() => setEdition('Obsidian Smoke')}">Obsidian Smoke</GlassButton>
                    </Flex>
                    <Flex gap="sm" align="center">
                        <GlassButton variant="default" size="sm" action="{() => setQty(qty > 1 ? qty - 1 : 1)}">-</GlassButton>
                        <Text weight="bold">{qty}</Text>
                        <GlassButton variant="default" size="sm" action="{() => setQty(qty + 1)}">+</GlassButton>
                        <GlassButton variant="primary" action="{() => setInBag(inBag + qty)}">Add to Bag</GlassButton>
                    </Flex>
                </Stack>
            </Grid>
        </Section>

        <Section padding="md">
            <Grid columns="3" gap="md">
                <GlassCard padding="1.25rem"><Text weight="bold">Optical Borosilicate</Text></GlassCard>
                <GlassCard padding="1.25rem"><Text weight="bold">USB-C Power Delivery</Text></GlassCard>
                <GlassCard padding="1.25rem"><Text weight="bold">5-Year Hardware Warranty</Text></GlassCard>
            </Grid>
        </Section>
    </Container>;
}`,
  },
  {
    id: 'docs-portal',
    name: 'Developer Documentation Portal',
    category: 'Documentation',
    palette: 'aurora',
    theme: 'light',
    animation: 'fade-up',
    preset3d: 'temple',
    description: 'Two-column developer docs portal with search input, breadcrumb navigation, sidebar links, callouts, and interactive accordion FAQ.',
    code: `import { Container, Stack, Grid, Flex, Section, Heading, Paragraph, Text, Badge, Input, Card, Alert, Breadcrumb, Divider, Accordion, Button } from "@xeon/ui";

component DocsPortalPage() {
    let [query, setQuery] = useState("");
    let [activePage, setActivePage] = useState("Quick Start");

    return <Container class="xeon-page xeon-theme-light xeon-anim-fade-up">
        <Section padding="md">
            <Flex justify="between" align="center" gap="md">
                <Heading size="xl" weight="bold">Xeon Docs</Heading>
                <Input placeholder="Search components, hooks, palettes..." value="{query}" onInput="{(e) => setQuery(e.target.value)}" />
            </Flex>
        </Section>

        <Divider />

        <Section padding="lg">
            <Grid columns="3" gap="lg">
                <Card variant="outlined" padding="md">
                    <Stack gap="xs">
                        <Badge variant="info">Guide</Badge>
                        <Button variant="secondary" size="sm" action="{() => setActivePage('Quick Start')}">Quick Start</Button>
                        <Button variant="secondary" size="sm" action="{() => setActivePage('Components')}">Components</Button>
                        <Button variant="secondary" size="sm" action="{() => setActivePage('Liquid Glass')}">Liquid Glass</Button>
                        <Button variant="secondary" size="sm" action="{() => setActivePage('3D Engine')}">3D Engine</Button>
                    </Stack>
                </Card>

                <Stack gap="md">
                    <Breadcrumb items="Docs,Guide,{activePage}" />
                    <Heading size="2xl" weight="bold">{activePage}</Heading>
                    <Alert variant="info">Xeon runs directly as pure ES modules with zero build tooling required for previewing.</Alert>
                    <Paragraph>Import components directly from @xeon/ui and compose reactive screens using component declarations and useState hooks.</Paragraph>
                    <Accordion title="How do I pass dynamic handlers?">
                        <Text>Wrap expressions in quoted braces, for example: action="&#123;() =&gt; setCount(count + 1)&#125;".</Text>
                    </Accordion>
                    <Accordion title="Where do custom 3D models come from?">
                        <Text>Use the arch generators from @xeon/lib and pass the returned mesh object to Scene3D via the model prop.</Text>
                    </Accordion>
                </Stack>

                <Card variant="elevated" padding="md">
                    <Stack gap="xs">
                        <Heading size="sm">On this page</Heading>
                        <Text>Overview</Text>
                        <Text>Installing @xeon/lib</Text>
                        <Text>Using Zoo templates</Text>
                        <Text>Search query: {query}</Text>
                    </Stack>
                </Card>
            </Grid>
        </Section>
    </Container>;
}`,
  },
  {
    id: 'minimal-blog',
    name: 'Clean Minimal Studio Blog',
    category: 'Editorial',
    palette: 'obsidian',
    theme: 'light',
    animation: 'fade-up',
    preset3d: 'arch',
    description: 'Calm editorial blog layout with author attribution, long-form reading column, divider rules, and clap counter.',
    code: `import { Container, Stack, Flex, Section, Heading, Paragraph, Text, Caption, Badge, Avatar, Divider, Button, Card } from "@xeon/ui";

component MinimalBlogPage() {
    let [claps, setClaps] = useState(42);

    return <Container class="xeon-page xeon-theme-light xeon-anim-fade-up">
        <Section padding="xl">
            <Stack gap="md">
                <Badge variant="info">Journal</Badge>
                <Heading size="3xl" weight="bold">Why we built a zero-dependency UI language in plain JavaScript</Heading>
                <Flex gap="sm" align="center">
                    <Avatar name="Elena Vance" size="sm" />
                    <Stack gap="xs">
                        <Text weight="bold">Elena Vance</Text>
                        <Caption>Published December 2026 · 6 min read</Caption>
                    </Stack>
                </Flex>
                <Divider />
                <Paragraph>Modern frontends often ship megabytes of framework machinery just to toggle a modal or style a frosted card. Xeon explores a quieter path: clean component syntax that compiles straight to readable ES modules.</Paragraph>
                <Paragraph>By pairing a tiny reactive runtime with CSS custom properties and a software 3D rasterizer, pages stay fast, inspectable, and portable across browsers and static hosts.</Paragraph>
                <Card variant="outlined" padding="md">
                    <Flex justify="between" align="center">
                        <Text>Found this essay useful? Give it a clap.</Text>
                        <Button variant="primary" size="sm" action="{() => setClaps(claps + 1)}">Clap ({claps})</Button>
                    </Flex>
                </Card>
            </Stack>
        </Section>
    </Container>;
}`,
  },
];

export default ZOO_TEMPLATES;
