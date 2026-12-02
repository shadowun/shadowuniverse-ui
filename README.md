# @shadowuniverse/ui

Zero-dependency UI engine, CSS token architecture, headless pointer/viewport utilities, and native Web Components for web applications, marketing shells, and 60fps real-time tools.

Built purely on standard web technologies (**TypeScript**, **CSS `@layer` + Custom Properties**, and **Custom Elements**) for framework independence, predictable performance, and zero external runtime dependencies.

---

## Installation

```bash
npm install git+https://github.com/shadowun/shadowuniverse-ui.git#main
```

---

## Quick Start

### 1. Import Styles

Import the layered stylesheet once at your application entry point (or import `@shadowuniverse/ui/tokens` if you only want the `--ui-*` token variables):

```ts
import '@shadowuniverse/ui/css';
```

### 2. Imperative Engine Controls (`@shadowuniverse/ui/elements`)

Every interactive control returns a typed `ElementHandle` or `ValueControl<TValue>` (`element`, `getValue()`, `setValue()`, `setDisabled()`, `dispose()`):

```ts
import { createPanel, createSlider, createSegmentedSelect } from '@shadowuniverse/ui/elements';

const panel = createPanel({ title: 'OSCILLATOR', color: 'cyan' });

const frequencySlider = createSlider({
    label: 'Frequency',
    minimum: 20,
    maximum: 2000,
    step: 1,
    value: 440,
    defaultValue: 440,
    color: 'cyan',
    onChange: (frequency) => console.log('Frequency:', frequency)
});

const waveformSelect = createSegmentedSelect({
    label: 'Waveform',
    color: 'amber',
    value: 'saw',
    items: [
        { label: 'SINE', value: 'sine' },
        { label: 'TRI', value: 'tri' },
        { label: 'SAW', value: 'saw' },
        { label: 'SQR', value: 'sqr' }
    ]
});

panel.contentElement.append(frequencySlider.element, waveformSelect.element);
document.body.appendChild(panel.element);
```

### 3. Declarative Web Components

Custom Elements have **zero import side-effects** and never self-register until explicitly called:

```ts
import { registerAllComponents } from '@shadowuniverse/ui';

registerAllComponents();
```

```html
<ui-clock format="utc"></ui-clock>

<ui-action-row layout="cluster">
    <ui-button variant="primary" size="lg">Launch</ui-button>
    <ui-button variant="ghost" size="md">Documentation</ui-button>
</ui-action-row>

<ui-embed ratio="golden">
    <canvas id="stage"></canvas>
</ui-embed>

<ui-cookie-banner></ui-cookie-banner>
<ui-navigation-bar active-tab="wtf"></ui-navigation-bar>
```

---

## Subpath Exports

| Import Path | Contents |
| :--- | :--- |
| `@shadowuniverse/ui` | Full barrel + `registerAllComponents()` + bundled CSS |
| `@shadowuniverse/ui/contracts` | Core TypeScript interfaces (`ElementHandle`, `ValueControl`, `BoundedValueControl`, `LiveValueDisplay`, `PaletteColor`, `ContextColor`) |
| `@shadowuniverse/ui/elements` | All Tier 1–4 element factories & Web Component classes |
| `@shadowuniverse/ui/interactions` | Headless pointer drag, marquee selection, 2D zoom/pan, frame throttles, Escape stack |
| @shadowuniverse/ui/math | Zero-GC fast math, φ steps, step quantization, perceptual tapers, Catmull-Rom & keyframe splines |
| `@shadowuniverse/ui/modulation` | Composable LFO / beat-division / range modulation controls |
| `@shadowuniverse/ui/css` | Full `@layer`-scoped stylesheet (`dist/index.css`) |
| `@shadowuniverse/ui/tokens` | Standalone `--ui-*` token variables (`dist/css/tokens.css`) |

---

## Architecture

1. **Tier 1 — Basic (`src/elements/basic/`)**: Stateless elements (`Button`, `Icon`, `Text`, `Input`, `Select`, `Checkbox`, `Range`, `Badge`, `ColorSwatch`, `KeyValue`, `Divider`, `Hint`, `Svg`, `Clock`, `Embed`).
2. **Tier 2 — Controls (`src/elements/controls/`)**: Stateful interactive widgets implementing `ValueControl<TValue>` (`Slider`, `Knob`, `NumberStepper`, `CycleButton`, `Switch`, `TabGroup`, `SegmentedSelect`, `DimensionPair`, `Meter`, `StepIndicator`, `SevenSegmentDisplay`).
3. **Tier 3 — Containers (`src/elements/containers/`)**: Structural layout and framing (`Panel`, `Field`, `ActionRow`, `Cluster`, `SectionHeader`) plus page layout classes (`.ui-page`, `.ui-container`, `.ui-page-header`, `.ui-stack`, `.ui-grid`, `.ui-split`).
4. **Tier 4 — Composites (`src/elements/composites/`)**: Multi-control assemblies and shell Web Components (`Modal`, `Alert`, `MenuPopover`, `TransportBar`, `FilePicker`, `CookieBanner`, `NavigationBar`).

---

## Layout, Typography & Golden Ratio (`φ`)

* **Page & Grid Primitives:** Use `.ui-page` and `.ui-container` (`--sm`, `--md`, default `--lg`) for page framing, `.ui-grid` for responsive card/panel grids, and `.ui-split` (with optional `.ui-split--reverse`) for a responsive **61.8% / 38.2%** golden-ratio column split.
* **Rich Content & Headings:** Headings `h1`–`h6` scale via √φ half-steps (`--ui-font-size-xl` through `--ui-font-size-4xl`), and `.ui-content` provides readable `65ch` measure and `1.618` golden line-height for documentation and editorial pages.
* **Aspect Ratios:** `<ui-embed>` supports `16-9`, `21-9`, `4-3`, `1-1`, and `golden` (`φ : 1`).

---

## Themes, Density & Accessibility

Configure theme, density, and contrast globally on `<html>` (or scope density to individual containers), or manage persistence and cross-window `storage` sync via `createThemeController` from `@shadowuniverse/ui/interactions`:

* **Theme:** `data-theme="dark"` (default) | `data-theme="light"` *(or `mode: 'system'` via `createThemeController`)*
* **Density:** `data-density="comfortable"` (default) | `data-density="compact"` | `data-density="touch"` *(automatically upgrades hit targets on `@media (pointer: coarse)` touch devices)*
* **Contrast:** `data-contrast="normal"` | `data-contrast="high"` *(also honors `@media (prefers-contrast: more)` and `@media (prefers-reduced-motion: reduce)`)*
* **Host Domain Colors:** Register app-specific semantic color tokens via `registerColorAliases` (`@shadowuniverse/ui/elements`) so `color` / `setElementColor` map directly onto `--ui-*` tokens.

## Development

```bash
npm run dev      # Launch local sandbox (index.html)
npm run watch    # Incremental esbuild watcher
npm run build    # Production bundle + TypeScript declarations
```

## License

Copyright (c) 2026 Shadow Universe LLC. All Rights Reserved. See [LICENSE.md](./LICENSE.md).