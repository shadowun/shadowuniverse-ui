# Shadow Universe UI Engine (`@shadowuniverse/ui`) — Development Rules

`@shadowuniverse/ui` is a zero-dependency UI engine built for web applications, marketing shells, and 60fps real-time tools. Adhere strictly to these rules.

## 1. Zero Dependency & Host-Agnostic Mandate
- NEVER introduce external runtime packages (React, Vue, Lit, Lodash).
- NEVER introduce host-application concepts (MIDI/OSC hardware-learn, WASM buffers, app-specific domain enums) into this repository. External systems connect to controls outside the library via `ValueControl<TValue>`.

## 2. Unified `ui-` Namespace
- **CSS Custom Properties:** `--ui-*` in `src/css/variables.css` (`--brand-*` reserved strictly for ecosystem brand marks).
- **CSS Classes:** `.ui-*` organized under `@layer ui.tokens, ui.reset, ui.basic, ui.controls, ui.containers, ui.composites, ui.utilities;`.
- **Custom Elements:** `<ui-*>` with explicit `registerUi*()` functions (zero import side-effects).

## 3. Identifier & Naming Discipline
- **No Abbreviated Identifiers:** Never use `el`, `btn`, `lbl`, `sel`, `val`, `idx`, `cfg`, `opts`, `evt`, `e`, or `cb`. Write full words (`element`, `button`, `label`, `select`, `value`, `index`, `config`, `options`, `event`, `callback`).
- **Banned Ambiguous Verbs:** Never use `bind` or `sync`. Use `attach` (DOM behaviors/listeners), `connect` (signal wiring), `register` (registries/Custom Elements), and `getValue` / `setValue` (state).
- **Suffix-Free Module Names:** The folder defines the tier (`basic/`, `controls/`, `containers/`, `composites/`). Name files `Button.ts`, `Slider.ts`, `Panel.ts`, `Modal.ts` — never `ButtonElement.ts` or `SliderControl.ts`.

## 4. Uniform Handle Contracts
- **Tier 1 (`elements/basic/`):** Stateless leaf elements (`createButton`, `createIcon`, `createSelect`, `createBadge`).
- **Tier 2 (`elements/controls/`):** Interactive widgets implementing `ValueControl<TValue>` (`element`, `getValue()`, `setValue()`, `setDisabled()`, `dispose()`).
- **Tier 3 (`elements/containers/`):** Pure structural frames (`Panel`, `Field`, `ActionRow`, `Cluster`, `SectionHeader`) using child element slots—never inline style props.
- **Tier 4 (`elements/composites/`):** Multi-control assemblies and declarative shell Web Components (`Modal`, `Alert`, `MenuPopover`, `TransportBar`, `CookieBanner`, `NavigationBar`).

## 5. Elemental CSS & Built-In Accessibility
- **No Magic Numbers or Inline Style Props:** Never pass raw `padding`, `fontSize`, or `margin` strings through TypeScript options. Use tokenized `size` (`sm | md | lg`), `variant`, and CSS tokens.
- **Density & Touch:** Support `comfortable` (default), `compact`, and `touch` densities plus automatic `@media (pointer: coarse)` hit-target expansion (`--ui-hit-padding`).
- **Accessibility:** Every interactive widget must support `:focus-visible`, keyboard operation, reduced motion, and high-contrast themes out of the box.

## 6. TypeScript Strictness
- Explicit return types on every function and method.
- Zero `any`. Declare all class fields explicitly at the top of the class.