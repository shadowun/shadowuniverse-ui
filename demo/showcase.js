// demo/showcase.js
import {
    VERSION,
    registerAllComponents,
    // Tier 1: Basic Elements
    createColorSwatch,
    attachInlineRename,
    createButton,
    setButtonContent,
    createCheckbox,
    createNumberInput,
    createTextInput,
    createSelect,
    createRange,
    createDualRange,
    createKnob,
    createBadge,
    createKeyValueRow,
    createKeyValueList,
    createDivider,
    createHint,
    createSvgNode,
    createSvgLabel,
    createSvgPolyline,
    // Tier 2: Controls
    createCycleButton,
    createNumberStepper,
    createSlider,
    createSwitch,
    createTabGroup,
    createSegmentedSelect,
    createDimensionPair,
    createMeter,
    createStepIndicator,
    createSevenSegmentDisplay,
    // Tier 3: Containers
    createActionRow,
    createCluster,
    createSectionHeader,
    createField,
    createPanel,
    setPanelEmptyState,
    // Tier 4: Composites
    createMenuPopover,
    createAlert,
    createModal,
    confirmModal,
    promptModal,
    createTransportBar,
    createFilePicker,
    // Modulation
    createModulatorSelector,
    createModulationDrawer,
    // Interactions
    createThemeController,
    attachPointerDrag,
    attachMarqueeSelection,
    attachViewportZoomPan,
    rectanglesIntersect
} from '../dist/index.js';

registerAllComponents();

const globalToolbar = document.getElementById('global-toolbar');
const alertsSlot = document.getElementById('alerts-slot');
const tokensPanelContent = document.getElementById('tokens-panel-content');
const grid = document.getElementById('showcase-grid');

const spawnAlert = (message, severity = 'info') => {
    const alertHandle = createAlert({
        message,
        severity,
        onDismiss: () => alertHandle.dispose()
    });
    alertsSlot.appendChild(alertHandle.element);
};

// --- Global Theme / Density / Contrast Switchers ---
const themeController = createThemeController({ persist: true });
const initialThemeState = themeController.getState();

globalToolbar.append(
    createTabGroup({
        value: initialThemeState.theme,
        size: 'sm',
        tabs: [
            { id: 'dark', label: 'DARK' },
            { id: 'light', label: 'LIGHT' },
            { id: 'system', label: 'AUTO' }
        ],
        onChange: (theme) => themeController.setTheme(theme)
    }).element,
    createTabGroup({
        value: initialThemeState.density,
        size: 'sm',
        tabs: [
            { id: 'compact', label: 'COMPACT' },
            { id: 'comfortable', label: 'COMFORTABLE' },
            { id: 'touch', label: 'TOUCH' }
        ],
        onChange: (density) => themeController.setDensity(density)
    }).element,
    createSwitch({
        label: 'High Contrast',
        checked: initialThemeState.contrast === 'high',
        variant: 'pill',
        onChange: (enabled) => themeController.setContrast(enabled ? 'high' : 'normal')
    }).element,
    createButton({
        label: 'RESET COOKIE BANNER',
        size: 'sm',
        icon: 'reset',
        onClick: () => {
            localStorage.removeItem('cookie_consent');
            if (!document.querySelector('ui-cookie-banner')) {
                document.body.appendChild(document.createElement('ui-cookie-banner'));
            }
        }
    })
);

// =====================================================================
// PANEL 02: COLOR, CONTEXT & SURFACE SPECIMENS
// =====================================================================
const createTokenGrid = (items) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'specimen-grid';
    for (const item of items) {
        const chip = document.createElement('div');
        chip.className = 'specimen-chip';
        chip.title = item.token;

        const swatch = document.createElement('span');
        swatch.className = 'specimen-chip-swatch';
        swatch.style.background = `var(${item.token})`;

        const name = document.createElement('span');
        name.className = 'specimen-chip-name';
        name.textContent = item.label;

        chip.append(swatch, name);
        wrapper.appendChild(chip);
    }
    return wrapper;
};

tokensPanelContent.append(
    createSectionHeader({ label: 'Chromatic Palette' }).element,
    createTokenGrid([
        { label: 'amber', token: '--ui-palette-amber' },
        { label: 'cyan', token: '--ui-palette-cyan' },
        { label: 'magenta', token: '--ui-palette-magenta' },
        { label: 'blue', token: '--ui-palette-blue' },
        { label: 'purple', token: '--ui-palette-purple' },
        { label: 'green', token: '--ui-palette-green' },
        { label: 'red', token: '--ui-palette-red' },
        { label: 'indigo', token: '--ui-palette-indigo' }
    ]),
    createSectionHeader({ label: 'Context Colors' }).element,
    createTokenGrid([
        { label: 'primary', token: '--ui-color-primary' },
        { label: 'accent', token: '--ui-color-accent' },
        { label: 'positive', token: '--ui-color-positive' },
        { label: 'warning', token: '--ui-color-warning' },
        { label: 'danger', token: '--ui-color-danger' },
        { label: 'info', token: '--ui-color-info' }
    ]),
    createSectionHeader({ label: 'Surface Elevation' }).element,
    createTokenGrid([
        { label: 'base', token: '--ui-surface-base' },
        { label: 'stage', token: '--ui-surface-stage' },
        { label: 'recess', token: '--ui-surface-recess' },
        { label: 'frame', token: '--ui-surface-frame' },
        { label: 'panel', token: '--ui-surface-panel' },
        { label: 'control', token: '--ui-surface-control' }
    ]),
    createSectionHeader({ label: 'Text Hierarchy' }).element,
    createKeyValueList([
        createKeyValueRow({ key: 'EMPHASIS', value: 'Primary headings & active labels', valueColor: 'var(--ui-text-emphasis)', boldValue: true }).element,
        createKeyValueRow({ key: 'PRIMARY', value: 'Standard UI & prose copy', valueColor: 'var(--ui-text-primary)' }).element,
        createKeyValueRow({ key: 'MUTED', value: 'Field labels, hints & metadata', valueColor: 'var(--ui-text-muted)' }).element,
        createKeyValueRow({ key: 'SUBTLE', value: 'Inactive & placeholder text', valueColor: 'var(--ui-text-subtle)' }).element
    ])
);

// =====================================================================
// PANEL 04: TIER 1 BASIC ELEMENTS
// =====================================================================
const elementsPanel = createPanel({
    title: '04 · TIER 1 BASIC ELEMENTS',
    color: 'indigo'
});
attachInlineRename(
    elementsPanel.titleElement,
    () => elementsPanel.titleElement.textContent ?? '',
    (nextTitle) => { if (nextTitle.trim()) elementsPanel.titleElement.textContent = nextTitle.trim(); }
);

const paletteColors = ['amber', 'cyan', 'magenta', 'blue', 'purple', 'green', 'red', 'indigo'];
const swatchRow = createCluster(
    paletteColors.map((color) => createColorSwatch({ color, shape: 'square', title: color })),
    { gap: 'xs', wrap: true }
);

const badgeRow = createCluster([
    createBadge({ text: 'SUBTLE', variant: 'subtle', color: 'cyan' }).element,
    createBadge({ text: 'SOLID', variant: 'solid', color: 'accent' }).element,
    createBadge({ text: 'DASHED', variant: 'dashed' }).element,
    createBadge({ text: 'ONLINE', variant: 'status', color: 'positive' }).element,
    createBadge({ text: 'FAULT', variant: 'status', color: 'danger' }).element
], { gap: 'sm', wrap: true });

const iconNames = ['select', 'hand', 'draw', 'mask', 'grid', 'lock', 'unlock', 'plus', 'trash', 'copy', 'play', 'pause', 'save', 'reset', 'gear', 'timeline', 'wave-sine'];
const iconStrip = createCluster(
    iconNames.map((name) => createButton({ icon: name, size: 'sm', variant: 'ghost', title: name })),
    { gap: '2xs', wrap: true }
);

const momentaryButton = createButton({
    label: 'HOLD MOMENTARY',
    icon: 'play',
    size: 'sm',
    variant: 'accent',
    onPressStart: () => setButtonContent(momentaryButton, 'HOLDING ACTIVE!', 'pause'),
    onPressEnd: () => setButtonContent(momentaryButton, 'HOLD MOMENTARY', 'play')
});

const rawTextInput = createTextInput({ value: 'Editable text element', placeholder: 'Enter text...' });
const rawNumberInput = createNumberInput({ value: 128, minimum: 0, maximum: 512, step: 1 });
const rawCheckbox = createCheckbox({ checked: true, color: 'positive', ariaLabel: 'Standalone checkbox' });
const rawSelect = createSelect({
    options: { 'Additive Blend': 'add', 'Multiply Blend': 'mul', 'Screen Blend': 'scr' },
    value: 'scr',
    color: 'indigo'
});
const rawBipolarRange = createRange({ minimum: -100, maximum: 100, step: 1, value: -35, color: 'magenta', ariaLabel: 'Bipolar range' });
const rawDualRange = createDualRange({ start: 0.15, end: 0.75, color: 'info', ariaLabel: 'Dual-handle range' });

const kvRow = createKeyValueRow({ key: 'BIPOLAR RANGE', value: '-35', valueColor: 'magenta', boldValue: true });
rawBipolarRange.element.addEventListener('input', () => {
    kvRow.setValue(String(rawBipolarRange.getValue()));
});

elementsPanel.contentElement.append(
    createSectionHeader({ label: 'Palette Swatches & Badges', tooltip: 'Double-click panel title above to test inline rename!' }).element,
    swatchRow,
    badgeRow,
    createDivider(),
    createSectionHeader({ label: 'Built-In Vector Icons' }).element,
    iconStrip,
    momentaryButton,
    createDivider(),
    createField({ label: 'Text & Number Inputs', control: createCluster([rawTextInput, rawNumberInput, rawCheckbox], { gap: 'xs' }) }),
    createField({ label: 'Native Select Element', htmlFor: rawSelect.id, control: rawSelect }),
    createField({
        label: 'Dual-Handle Range Element',
        control: rawDualRange.element,
        hint: 'Drag handles to trim, drag bar to pan, double-click to reset.'
    }),
    createField({
        label: 'Bipolar Center-Origin Range Element',
        control: rawBipolarRange.element,
        hint: 'Center-origin fill automatically activates when minimum < 0 < maximum.'
    }),
    createKeyValueList([
        kvRow.element,
        createKeyValueRow({ key: 'ENGINE VERSION', value: VERSION, valueColor: 'positive', boldValue: true }).element
    ])
);
grid.appendChild(elementsPanel.element);

// =====================================================================
// PANEL 05: TIER 2 INTERACTIVE CONTROLS
// =====================================================================
const controlsPanel = createPanel({
    title: '05 · TIER 2 CONTROLS',
    color: 'cyan'
});

const cycleControl = createCycleButton({
    value: '1/16',
    color: 'positive',
    states: [
        { value: 'off', label: 'SNAP OFF' },
        { value: '1/8', label: 'SNAP 1/8', color: 'positive' },
        { value: '1/16', label: 'SNAP 1/16', color: 'positive' },
        { value: '1/32', label: 'SNAP 1/32', color: 'accent' }
    ]
});

const stepperControl = createNumberStepper({
    value: 120.0,
    minimum: 20,
    maximum: 300,
    step: 0.5,
    color: 'accent',
    ariaLabel: 'Tempo BPM'
});

const inlineSwitch = createSwitch({ label: 'Bypass Filter', checked: false, defaultChecked: false, color: 'cyan' });
const pillSwitch = createSwitch({ label: 'Sync Lock', checked: true, variant: 'pill', color: 'positive' });

const inlineSegmented = createSegmentedSelect({
    label: 'Waveform (<= 5 Inline Tabs)',
    color: 'cyan',
    value: 2,
    defaultValue: 0,
    items: [
        { label: 'SINE', value: 0 },
        { label: 'TRI', value: 1 },
        { label: 'SAW', value: 2 },
        { label: 'SQR', value: 3 }
    ]
});

const dropdownSegmented = createSegmentedSelect({
    label: 'Shader Preset (> 5 Auto-Dropdown)',
    color: 'purple',
    value: 3,
    items: [
        { label: '01 · Plasma Grid', value: 1 },
        { label: '02 · Voronoi Cell', value: 2 },
        { label: '03 · Reaction Diffusion', value: 3 },
        { label: '04 · Raymarched SDF', value: 4 },
        { label: '05 · Feedback Tunnel', value: 5 },
        { label: '06 · CRT Scanlines', value: 6 }
    ]
});

const logCutoffSlider = createSlider({
    label: 'Filter Cutoff (Log Hz Taper)',
    minimum: 20,
    maximum: 20000,
    step: 1,
    value: 1000,
    defaultValue: 1000,
    taper: { kind: 'logarithmic' },
    color: 'cyan'
});

const decibelFaderSlider = createSlider({
    label: 'Channel Gain (-60dB Audio Taper)',
    minimum: 0,
    maximum: 1,
    step: 0.01,
    value: 0.75,
    defaultValue: 0.75,
    taper: { kind: 'decibel', minimumDecibels: 60 },
    color: 'positive'
});

const resolutionPair = createDimensionPair({
    label: 'Output Resolution Mode',
    width: 1920,
    height: 1080,
    mode: 1,
    color: 'positive',
    modes: {
        'Automatic (Match Stage)': 0,
        'Fixed Pixel Target': 1,
        'LED Matrix': 2
    }
});

controlsPanel.contentElement.append(
    createField({ label: 'CycleButton + Hold-Repeat NumberStepper', control: createCluster([cycleControl.element, stepperControl.element], { gap: 'sm' }) }),
    inlineSwitch.element,
    pillSwitch.element,
    inlineSegmented.element,
    dropdownSegmented.element,
    logCutoffSlider.element,
    decibelFaderSlider.element,
    resolutionPair.element
);
grid.appendChild(controlsPanel.element);

// =====================================================================
// PANEL 06: SEVEN-SEGMENT DISPLAYS, METERS & MODULATION
// =====================================================================
const telemetryPanel = createPanel({
    title: '06 · 7-SEGMENT, METERS & MODULATION',
    color: 'amber'
});

const timecodeDisplay = createSevenSegmentDisplay({
    headerLeft: 'SMPTE 60 FPS',
    headerRight: 'BAR 1.1',
    color: 'amber',
    groups: [
        { digits: 2, unit: 'HRS' },
        { digits: 2, unit: 'MIN' },
        { digits: 2, unit: 'SEC' },
        { digits: 2, unit: 'FRM', dimmed: true }
    ]
});

const frequencyDisplay = createSevenSegmentDisplay({
    headerLeft: 'OSCILLATOR A',
    headerRight: 'LOCKED',
    unit: 'KHZ',
    separator: 'dot',
    color: 'cyan',
    groups: [
        { digits: 3, padZero: false },
        { digits: 2, dimmed: true }
    ],
    values: [440, 0]
});

const beatSteps = createStepIndicator({ count: 4, value: 0, color: 'amber' });
const fullMeter = createMeter({ label: 'Master Bus Peak', color: 'positive', value: 0.65 });
const miniMeter = createMeter({ label: 'SUB', size: 'sm', color: 'cyan', value: 0.4 });

let modulatedSlider = null;
const modulationDrawer = createModulationDrawer({
    parameterMinimum: 20,
    parameterMaximum: 999,
    parameterStep: 1,
    cyclic: true,
    initialValue: 440,
    initialModulator: { clock: 2, wave: 3, audioBand: 8 },
    initialMinimumBound: 120,
    initialMaximumBound: 880,
    onSliderConfigChange: (value, minimum, maximum) => {
        modulatedSlider?.setBounds(minimum, maximum);
        modulatedSlider?.setValue(value);
    },
    onValueChange: () => { },
    onModulatorChange: () => { },
    onBoundsChange: (minimum, maximum) => {
        drawerMinBound = minimum;
        drawerMaxBound = maximum;
    }
});

const modulatorSelector = createModulatorSelector({
    clock: 2,
    wave: 3,
    audioBand: 8,
    cyclic: true,
    onChange: (state) => modulationDrawer.applyModulatorState(state)
});

modulatedSlider = createSlider({
    label: 'Carrier Freq',
    minimum: modulationDrawer.initialSliderMinimum,
    maximum: modulationDrawer.initialSliderMaximum,
    step: 0.25,
    value: modulationDrawer.initialSliderValue,
    defaultValue: 440,
    color: 'amber',
    headerPrefixNode: modulatorSelector.element,
    footerNode: modulationDrawer.element,
    onChange: (value) => modulationDrawer.applySliderValue(value)
});

let isLiveAnimationEnabled = true;
let drawerMinBound = 120;
let drawerMaxBound = 880;

const formatHueColor = (hue0to1) => {
    const wrapped = ((hue0to1 % 1) + 1) % 1;
    return `hsl(${Math.round(wrapped * 360)} 95% 55%)`;
};

const liveAnimSwitch = createSwitch({
    label: 'Animate Live Modulation Rings & Lines',
    checked: true,
    color: 'amber',
    onChange: (enabled) => {
        isLiveAnimationEnabled = enabled;
        if (!enabled) {
            hueKnob.setLiveValue(null);
            hueKnob.setLiveColor(formatHueColor(hueKnob.getValue()));
            hueSlider.setLiveValue(null);
            hueSlider.setLiveColor(formatHueColor(hueSlider.getValue()));
            cutoffKnob.setLiveValue(null);
            panKnob.setLiveValue(null);
            driveKnob.setLiveValue(null);
            mixKnob.setLiveValue(null);
            logCutoffSlider.setLiveValue(null);
            decibelFaderSlider.setLiveValue(null);
            modulationDrawer.setLiveNormalized(null);
        }
    }
});

const hueKnob = createKnob({
    label: 'Hue',
    minimum: 0,
    maximum: 1,
    step: 0.01,
    value: 0.55,
    defaultValue: 0.55,
    appearance: 'hue',
    onChange: (value) => {
        if (!isLiveAnimationEnabled) hueKnob.setLiveColor(formatHueColor(value));
    }
});
hueKnob.setLiveColor(formatHueColor(hueKnob.getValue()));

const cutoffKnob = createKnob({
    label: 'Cutoff',
    minimum: 20,
    maximum: 20000,
    step: 1,
    value: 1200,
    defaultValue: 1200,
    taper: { kind: 'logarithmic' },
    color: 'cyan'
});

const panKnob = createKnob({
    label: 'Pan',
    minimum: -100,
    maximum: 100,
    step: 1,
    value: 0,
    defaultValue: 0,
    liveArcOrigin: 'base',
    color: 'magenta'
});

const driveKnob = createKnob({
    label: 'Drive',
    minimum: 0,
    maximum: 100,
    step: 0.5,
    value: 35,
    defaultValue: 35,
    taper: { kind: 'exponential', exponent: 2 },
    color: 'amber'
});

const mixKnob = createKnob({
    label: 'Mix',
    minimum: 0,
    maximum: 1,
    step: 0.01,
    value: 0.5,
    defaultValue: 0.5,
    liveArcOrigin: 'base',
    color: 'green'
});

const hueSlider = createSlider({
    label: 'Chroma Key Hue',
    minimum: 0,
    maximum: 1,
    step: 0.01,
    value: 0.33,
    defaultValue: 0.33,
    appearance: 'hue',
    onChange: (value) => {
        if (!isLiveAnimationEnabled) hueSlider.setLiveColor(formatHueColor(value));
    }
});
hueSlider.setLiveColor(formatHueColor(hueSlider.getValue()));

const knobBank = document.createElement('div');
knobBank.className = 'ui-knob-grid';
knobBank.append(hueKnob.element, cutoffKnob.element, panKnob.element, driveKnob.element, mixKnob.element);

telemetryPanel.contentElement.append(
    timecodeDisplay.element,
    frequencyDisplay.element,
    createCluster([beatSteps.element, miniMeter.element], { gap: 'sm', wrap: true }),
    fullMeter.element,
    createDivider(),
    liveAnimSwitch.element,
    knobBank,
    hueSlider.element,
    createDivider(),
    modulatedSlider.element
);
grid.appendChild(telemetryPanel.element);

// =====================================================================
// PANEL 07: TIER 4 COMPOSITES
// =====================================================================
const menuPopover = createMenuPopover([
    {
        label: 'Open Prompt Modal',
        icon: 'draw',
        onSelect: async () => {
            const result = await promptModal({
                title: 'RENAME CLIP',
                label: 'Clip Title',
                defaultValue: 'SYNTH_LOOP_01.MP4'
            });
            if (result) transportDeck.setHeaderMetadata(result, 'LOOP', 'info');
        }
    },
    {
        label: 'Open Confirm Modal',
        icon: 'trash',
        variant: 'danger',
        onSelect: async () => {
            const confirmed = await confirmModal({
                title: 'CLEAR DECK?',
                message: 'Unload active media source from the transport deck?',
                subText: 'Press Escape or click outside to cancel.'
            });
            spawnAlert(confirmed ? 'Deck cleared.' : 'Cancelled clear.', confirmed ? 'warning' : 'info');
        }
    },
    {
        label: 'Open Blocking Callout Modal',
        icon: 'gear',
        variant: 'accent',
        onSelect: () => {
            const modalHandle = createModal({
                title: 'ENGINE DIAGNOSTICS',
                titleVariant: 'danger',
                mode: 'blocking',
                leadText: 'Hardware WebGPU adapter fallback detected.',
                calloutTitle: 'Troubleshooting Steps:',
                calloutLines: [
                    'Verify hardware acceleration is enabled in browser settings.',
                    'Check discrete GPU assignment on dual-GPU laptops.'
                ],
                subText: 'Tab focus is trapped inside this modal until dismissed.',
                onCancel: () => modalHandle.dispose(),
                actions: [
                    { label: 'DISMISS', variant: 'primary', onClick: () => modalHandle.dispose() }
                ]
            });
        }
    }
]);

const compositesPanel = createPanel({
    title: '07 · TIER 4 COMPOSITES',
    color: 'blue',
    headerActions: [menuPopover.element]
});

let isDeckPlaying = true;
const transportDeck = createTransportBar({
    title: 'SYNTH_LOOP_01.MP4',
    badgeText: 'LOOP',
    color: 'info',
    size: 'sm',
    layout: 'stacked',
    showTimeRow: true,
    playing: true,
    maximumPosition: 1000,
    onTogglePlay: () => {
        isDeckPlaying = !isDeckPlaying;
        transportDeck.setPlaying(isDeckPlaying);
    },
    onCueTrigger: () => transportDeck.setPosition(150, '00:00:02:30'),
    onScrub: (position) => transportDeck.setPosition(position),
    speedStates: [
        { value: '0.5', label: '0.5x' },
        { value: '1.0', label: '1.0x' },
        { value: '2.0', label: '2.0x' }
    ],
    initialSpeed: '1.0',
    onSpeedChange: () => { },
    modeStates: [
        { value: 'loop', label: 'LOOP', color: 'info' },
        { value: 'once', label: 'ONCE' }
    ],
    initialMode: 'loop',
    onModeChange: (mode) => transportDeck.setHeaderMetadata('SYNTH_LOOP_01.MP4', mode.toUpperCase(), 'info')
});
transportDeck.setDurationText('00:00:16:40');
transportDeck.setTrimWindow(0.15, 0.85);

const filePicker = createFilePicker({
    label: 'Media File Picker (Drag & Drop Supported)',
    color: 'info',
    detailNode: transportDeck.element,
    onFilePicked: (file) => {
        transportDeck.setHeaderMetadata(file.name, 'LOADED', 'positive');
        spawnAlert(`Loaded file: ${file.name}`, 'positive');
    },
    onRequestFolder: () => {
        filePicker.setDropdownOptions({
            'Select bank clip...': '',
            '01_intro_loop.mp4': 'clip1',
            '02_stinger_alpha.webm': 'clip2'
        }, 2);
        spawnAlert('Attached virtual media bank (2 clips).', 'info');
    },
    onOptionSelected: (key) => spawnAlert(`Selected bank item: ${key}`, 'positive')
});
filePicker.setDetailVisible(true);

const emptyDemoPanel = createPanel({ title: 'EMPTY SLOT' });
setPanelEmptyState(emptyDemoPanel, {
    title: 'EMPTY MODULE SLOT',
    actionLabel: 'ASSIGN MODULE',
    onAction: () => spawnAlert('Assign module clicked!', 'positive'),
    onRemove: () => spawnAlert('Remove slot clicked!', 'warning')
});

compositesPanel.contentElement.append(
    filePicker.element,
    createActionRow([
        { label: 'INFO ALERT', size: 'sm', color: 'info', onClick: () => spawnAlert('System telemetry nominal.', 'info') },
        { label: 'WARN ALERT', size: 'sm', color: 'warning', onClick: () => spawnAlert('Frame budget exceeded 16.6ms.', 'warning') },
        { label: 'FAULT ALERT', size: 'sm', variant: 'danger', onClick: () => spawnAlert('Art-Net socket unreachable.', 'fault') }
    ]),
    emptyDemoPanel.element
);
grid.appendChild(compositesPanel.element);

// =====================================================================
// PANEL 08: HEADLESS INTERACTIONS & SVG STAGE
// =====================================================================
const interactionsPanel = createPanel({
    title: '08 · INTERACTIONS & SVG STAGE',
    color: 'green'
});

const stageWrapper = document.createElement('div');
stageWrapper.className = 'interaction-stage';

const svgStage = createSvgNode({
    tag: 'svg',
    className: 'stage-canvas',
    attributes: { viewBox: '0 0 320 200' }
});

const viewportGroup = createSvgNode({ tag: 'g' });
const gridPolyline = createSvgPolyline('20,20 300,20 300,180 20,180 20,20', 'rgba(255,255,255,0.18)', '4 4');
const stageHintLabel = createSvgLabel(160, 16, 'DRAG NODES · EMPTY-DRAG MARQUEE · WHEEL ZOOM · ALT+DRAG PAN', 'rgba(255,255,255,0.55)', 'middle');

const nodePositions = [
    { x: 80, y: 70 },
    { x: 160, y: 120 },
    { x: 240, y: 80 }
];
const selectedNodes = new Set();

const connectorLine = createSvgPolyline('', 'var(--ui-palette-green)', undefined, 2);
viewportGroup.append(gridPolyline, stageHintLabel, connectorLine);

const circleNodes = nodePositions.map((position, index) => {
    const circle = createSvgNode({
        tag: 'circle',
        attributes: {
            cx: position.x,
            cy: position.y,
            r: 9,
            fill: 'var(--ui-surface-frame)',
            stroke: 'var(--ui-palette-green)',
            'stroke-width': 2,
            'data-node': '1'
        }
    });
    circle.style.cursor = 'grab';

    let originX = 0;
    let originY = 0;
    let startClientX = 0;
    let startClientY = 0;

    attachPointerDrag(circle, {
        onStart: (event) => {
            originX = position.x;
            originY = position.y;
            startClientX = event.clientX;
            startClientY = event.clientY;
            selectedNodes.clear();
            selectedNodes.add(index);
            renderStage();
        },
        onMove: (event) => {
            const scale = svgStage.getBoundingClientRect().width / 320 * viewportState.viewZoom;
            position.x = Math.round(originX + (event.clientX - startClientX) / Math.max(0.2, scale));
            position.y = Math.round(originY + (event.clientY - startClientY) / Math.max(0.2, scale));
            renderStage();
        }
    });

    viewportGroup.appendChild(circle);
    return circle;
});

svgStage.appendChild(viewportGroup);
stageWrapper.appendChild(svgStage);

const viewportState = {
    viewZoom: 1,
    viewPanX: 0,
    viewPanY: 0,
    resetViewport() {
        this.viewZoom = 1;
        this.viewPanX = 0;
        this.viewPanY = 0;
    }
};

const renderStage = () => {
    viewportGroup.setAttribute(
        'transform',
        `translate(${160 + viewportState.viewPanX}, ${100 + viewportState.viewPanY}) scale(${viewportState.viewZoom}) translate(-160, -100)`
    );
    connectorLine.setAttribute('points', nodePositions.map((point) => `${point.x},${point.y}`).join(' '));
    circleNodes.forEach((circle, index) => {
        circle.setAttribute('cx', String(nodePositions[index].x));
        circle.setAttribute('cy', String(nodePositions[index].y));
        circle.setAttribute('fill', selectedNodes.has(index) ? 'var(--ui-palette-green)' : 'var(--ui-surface-frame)');
    });
};

attachViewportZoomPan(svgStage, viewportState, {
    minimumZoom: 0.5,
    maximumZoom: 6,
    onViewportChanged: renderStage
});

attachMarqueeSelection(stageWrapper, {
    ignoreSelector: '[data-node]',
    color: 'green',
    onSelectionChange: (marqueeRect) => {
        selectedNodes.clear();
        circleNodes.forEach((circle, index) => {
            if (rectanglesIntersect(marqueeRect, circle.getBoundingClientRect())) {
                selectedNodes.add(index);
            }
        });
        renderStage();
    },
    onClearSelection: () => {
        selectedNodes.clear();
        renderStage();
    }
});

renderStage();
interactionsPanel.contentElement.append(
    stageWrapper,
    createHint({ text: 'Wheel to zoom around cursor · Middle-click or Alt+Drag to pan · Drag empty canvas to marquee-select.' })
);
grid.appendChild(interactionsPanel.element);

// --- Live 60fps Demo Loop ---
let frame = 0;
const tick = () => {
    frame++;
    timecodeDisplay.setValue([
        0,
        Math.floor(frame / 3600) % 60,
        Math.floor(frame / 60) % 60,
        frame % 60
    ]);
    const bar = Math.floor(frame / 120) + 1;
    const beat = (Math.floor(frame / 30) % 4) + 1;
    timecodeDisplay.setHeaderText(undefined, `BAR ${bar}.${beat}`);
    beatSteps.setValue(beat - 1);

    const oscillatorFrequency = 440 + Math.sin(frame * 0.03) * 22;
    frequencyDisplay.setValue([Math.trunc(oscillatorFrequency), Math.round((oscillatorFrequency % 1) * 100)]);

    fullMeter.setValue(0.5 + 0.45 * Math.sin(frame * 0.07));
    miniMeter.setValue(0.5 + 0.45 * Math.cos(frame * 0.11));

    if (isDeckPlaying && !transportDeck.isScrubbing()) {
        const position = 150 + (frame % 700);
        transportDeck.setPosition(position, `00:00:${String(Math.floor(position / 60)).padStart(2, '0')}:${String(position % 60).padStart(2, '0')}`);
    }
    if (isLiveAnimationEnabled) {
        const lfoSine = 0.5 + 0.5 * Math.sin(frame * 0.045);
        const lfoFast = Math.sin(frame * 0.08);
        const audioPulse = Math.pow(0.5 + 0.5 * Math.sin(frame * 0.11), 3);

        // Knobs: outer live ring + pip orbiting around live modulated values
        cutoffKnob.setLiveValue(cutoffKnob.getValue() * Math.pow(3.5, lfoFast));
        panKnob.setLiveValue(panKnob.getValue() + lfoFast * 55);
        driveKnob.setLiveValue(driveKnob.getValue() + audioPulse * 48);
        mixKnob.setLiveValue(mixKnob.getValue() + (lfoSine - 0.5) * 0.7);

        // Live Hue Knob & Slider (spectrum + live color core / swatch)
        const liveKnobHue = (hueKnob.getValue() + frame * 0.0025) % 1;
        hueKnob.setLiveValue(liveKnobHue);
        hueKnob.setLiveColor(formatHueColor(liveKnobHue));

        const liveSliderHue = (((hueSlider.getValue() + lfoFast * 0.28) % 1) + 1) % 1;
        hueSlider.setLiveValue(liveSliderHue);
        hueSlider.setLiveColor(formatHueColor(liveSliderHue));

        // Sliders: vertical live marker + excursion bar
        logCutoffSlider.setLiveValue(logCutoffSlider.getValue() * Math.pow(3.0, lfoFast));
        decibelFaderSlider.setLiveValue(Math.min(1, decibelFaderSlider.getValue() * (0.45 + 0.75 * audioPulse)));

        // ModulationDrawer RANGE window: live bounce directly between lower/upper bounds
        const modulatedFreq = drawerMinBound + lfoSine * (drawerMaxBound - drawerMinBound);
        modulationDrawer.setLiveNormalized((modulatedFreq - 20) / (999 - 20));
    }
    requestAnimationFrame(tick);
};
requestAnimationFrame(tick);