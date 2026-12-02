// src/modulation/ModulationDrawer.ts
import type { ElementHandle, LiveValueDisplay } from '../contracts.ts';
import { createButton } from '../elements/basic/Button.ts';
import { createDualRange, type DualRangeValue } from '../elements/basic/Range.ts';
import { createTabGroup } from '../elements/controls/TabGroup.ts';
import { clampNumber } from '../math/FastMath.ts';
import { formatStepValue, quantizeToStep } from '../math/StepMath.ts';
import type { ModulatorState } from './ModulatorSelector.ts';

export interface BeatDivision {
    id: string;
    label: string;
    multiplier: number;
}

export const DEFAULT_BEAT_DIVISIONS: readonly BeatDivision[] = [
    { id: '0.25', label: '4B', multiplier: 0.25 },
    { id: '0.5', label: '2B', multiplier: 0.5 },
    { id: '1', label: '1B', multiplier: 1.0 },
    { id: '2', label: '1/2', multiplier: 2.0 },
    { id: '4', label: '1/4', multiplier: 4.0 },
    { id: '8', label: '1/8', multiplier: 8.0 },
    { id: '16', label: '1/16', multiplier: 16.0 }
];

export interface ModulationDrawerOptions {
    parameterMinimum: number;
    parameterMaximum: number;
    parameterStep: number;
    cyclic: boolean;
    initialValue: number;
    initialModulator: ModulatorState;
    initialMinimumBound: number;
    initialMaximumBound: number;
    offClockValue?: number;
    bpmClockValue?: number;
    linearWaveValue?: number;
    maximumSpeed?: number;
    divisions?: readonly BeatDivision[];
    onSliderConfigChange: (
        value: number,
        minimum: number,
        maximum: number,
        isSpeedMode: boolean
    ) => void;
    onValueChange: (value: number) => void;
    onModulatorChange: (state: ModulatorState) => void;
    onBoundsChange: (minimum: number, maximum: number) => void;
}

export interface ModulationDrawerHandle extends ElementHandle<HTMLDivElement>, LiveValueDisplay {
    readonly initialSliderValue: number;
    readonly initialSliderMinimum: number;
    readonly initialSliderMaximum: number;
    applyModulatorState(state: ModulatorState): void;
    applySliderValue(value: number): void;
}

export function createModulationDrawer(options: ModulationDrawerOptions): ModulationDrawerHandle {
    const offClockValue = options.offClockValue ?? 0;
    const bpmClockValue = options.bpmClockValue ?? 2;
    const linearWaveValue = options.linearWaveValue ?? 0;
    const maximumSpeed = options.maximumSpeed ?? 16.0;
    const divisions = options.divisions ?? DEFAULT_BEAT_DIVISIONS;

    const { parameterMinimum, parameterMaximum, parameterStep, cyclic, initialValue, initialModulator } = options;
    const fullSpan = Math.max(1e-6, parameterMaximum - parameterMinimum);

    let isInverted = options.initialMinimumBound > options.initialMaximumBound;
    let lowerBound = clampNumber(
        Math.min(options.initialMinimumBound, options.initialMaximumBound),
        parameterMinimum,
        parameterMaximum
    );
    let upperBound = clampNumber(
        Math.max(options.initialMinimumBound, options.initialMaximumBound),
        lowerBound,
        parameterMaximum
    );

    let currentClock = initialModulator.clock;
    let currentWave = initialModulator.wave;
    let currentAudioBand = initialModulator.audioBand;

    const speedMinimum = cyclic ? -maximumSpeed : 0.0;
    const speedMaximum = maximumSpeed;

    let cachedStaticValue = currentClock === offClockValue
        ? initialValue
        : clampNumber((lowerBound + upperBound) * 0.5, parameterMinimum, parameterMaximum);
    let cachedSpeedValue = currentClock !== offClockValue
        ? clampNumber(initialValue, speedMinimum, speedMaximum)
        : 1.0;

    const formatBound = (value: number): string => formatStepValue(value, parameterStep);

    const findMatchingBeatTab = (speedValue: number): string | null => {
        const absoluteSpeed = Math.abs(speedValue);
        for (let index = 0; index < divisions.length; index++) {
            if (Math.abs(absoluteSpeed - divisions[index].multiplier) < 0.005) {
                return divisions[index].id;
            }
        }
        return null;
    };

    const emitEffectiveBounds = (): void => {
        options.onBoundsChange(
            isInverted ? upperBound : lowerBound,
            isInverted ? lowerBound : upperBound
        );
    };

    const drawerElement = document.createElement('div');
    drawerElement.className = 'ui-modulation-drawer ui-hidden';

    const beatTabs = createTabGroup({
        value: findMatchingBeatTab(cachedSpeedValue),
        size: 'sm',
        className: 'ui-hidden',
        tabs: divisions.map((division) => ({
            id: division.id,
            label: division.label,
            color: 'accent'
        })),
        onChange: (tabId: string): void => {
            const multiplier = parseFloat(tabId);
            if (Number.isNaN(multiplier)) return;
            const sign = (cyclic && cachedSpeedValue < 0) ? -1.0 : 1.0;
            cachedSpeedValue = multiplier * sign;
            options.onSliderConfigChange(cachedSpeedValue, speedMinimum, speedMaximum, true);
            options.onValueChange(cachedSpeedValue);
            beatTabs.setValue(tabId);
        }
    });

    const envelopeSection = document.createElement('div');
    envelopeSection.className = 'ui-flex-col ui-gap-xs ui-hidden';

    const envelopeHeader = document.createElement('div');
    envelopeHeader.className = 'ui-modulation-bounds-row';

    const rangeLabel = document.createElement('span');
    rangeLabel.className = 'ui-field-label ui-slider-reset-label';
    rangeLabel.textContent = 'RANGE';
    rangeLabel.title = 'Double-click to reset modulation bounds';

    const rangeReadout = document.createElement('span');
    rangeReadout.className = 'ui-modulation-readout';
    const readoutTextNode = document.createTextNode('');
    rangeReadout.appendChild(readoutTextNode);

    const updateReadoutText = (): void => {
        const startBound = isInverted ? upperBound : lowerBound;
        const endBound = isInverted ? lowerBound : upperBound;
        const arrow = isInverted ? '\u2190' : '\u2192';
        readoutTextNode.nodeValue = `${formatBound(startBound)} ${arrow} ${formatBound(endBound)}`;
    };

    const invertButton = createButton({
        label: 'INV',
        size: 'sm',
        color: 'accent',
        title: 'Invert modulation direction',
        className: isInverted ? 'is-active' : '',
        onClick: (): void => {
            isInverted = !isInverted;
            invertButton.classList.toggle('is-active', isInverted);
            updateReadoutText();
            emitEffectiveBounds();
        }
    });

    const initialStartNormalized = clampNumber((lowerBound - parameterMinimum) / fullSpan, 0.0, 0.98);
    const initialEndNormalized = clampNumber((upperBound - parameterMinimum) / fullSpan, initialStartNormalized + 0.02, 1.0);

    const rangeWindow = createDualRange({
        color: 'accent',
        start: initialStartNormalized,
        end: initialEndNormalized,
        minimumSpan: 0.01,
        onChange: (nextWindow: DualRangeValue): void => {
            lowerBound = quantizeToStep(
                parameterMinimum + nextWindow.start * fullSpan,
                parameterMinimum,
                parameterMaximum,
                parameterStep
            );
            upperBound = quantizeToStep(
                parameterMinimum + nextWindow.end * fullSpan,
                parameterMinimum,
                parameterMaximum,
                parameterStep
            );
            if (upperBound < lowerBound) upperBound = lowerBound;
            updateReadoutText();
            emitEffectiveBounds();
        }
    });

    rangeLabel.addEventListener('dblclick', (): void => {
        lowerBound = parameterMinimum;
        upperBound = parameterMaximum;
        isInverted = false;
        invertButton.classList.remove('is-active');
        rangeWindow.setValue({ start: 0.0, end: 1.0 });
        updateReadoutText();
        emitEffectiveBounds();
    });

    updateReadoutText();
    envelopeHeader.append(rangeLabel, rangeReadout, invertButton);
    envelopeSection.append(envelopeHeader, rangeWindow.element);
    drawerElement.append(beatTabs.element, envelopeSection);

    const applyState = (nextState: ModulatorState, isInitialMount: boolean): void => {
        const wasClockActive = currentClock !== offClockValue;
        const isClockActive = nextState.clock !== offClockValue;

        currentClock = nextState.clock;
        currentWave = nextState.wave;
        currentAudioBand = nextState.audioBand;

        const showBeatTabs = currentClock === bpmClockValue;
        const showEnvelope = (isClockActive && currentWave !== linearWaveValue) || currentAudioBand > 0;

        beatTabs.element.classList.toggle('ui-hidden', !showBeatTabs);
        envelopeSection.classList.toggle('ui-hidden', !showEnvelope);
        drawerElement.classList.toggle('ui-hidden', !showBeatTabs && !showEnvelope);

        if (!isInitialMount) {
            options.onModulatorChange(nextState);
            if (!wasClockActive && isClockActive) {
                cachedSpeedValue = clampNumber(cachedSpeedValue, speedMinimum, speedMaximum);
                options.onSliderConfigChange(cachedSpeedValue, speedMinimum, speedMaximum, true);
                options.onValueChange(cachedSpeedValue);
            } else if (wasClockActive && !isClockActive) {
                cachedStaticValue = clampNumber(cachedStaticValue, parameterMinimum, parameterMaximum);
                options.onSliderConfigChange(cachedStaticValue, parameterMinimum, parameterMaximum, false);
                options.onValueChange(cachedStaticValue);
            }
        }

        if (showBeatTabs) {
            beatTabs.setValue(findMatchingBeatTab(cachedSpeedValue));
        }
    };

    applyState(initialModulator, true);

    return {
        element: drawerElement,
        initialSliderValue: currentClock !== offClockValue ? cachedSpeedValue : initialValue,
        initialSliderMinimum: currentClock !== offClockValue ? speedMinimum : parameterMinimum,
        initialSliderMaximum: currentClock !== offClockValue ? speedMaximum : parameterMaximum,
        applyModulatorState: (state: ModulatorState): void => applyState(state, false),
        applySliderValue: (nextValue: number): void => {
            if (currentClock !== offClockValue) {
                cachedSpeedValue = nextValue;
                if (currentClock === bpmClockValue) {
                    beatTabs.setValue(findMatchingBeatTab(nextValue));
                }
            } else {
                cachedStaticValue = nextValue;
            }
            options.onValueChange(nextValue);
        },
        setLiveNormalized: (normalized0to1: number | null): void => {
            rangeWindow.setLiveNormalized(normalized0to1);
        },
        dispose: (): void => {
            beatTabs.dispose();
            rangeWindow.dispose();
            drawerElement.remove();
        }
    };
}