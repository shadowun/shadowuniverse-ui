// src/modulation/ModulatorSelector.ts
import type { ElementHandle } from '../contracts.ts';
import { createCycleButton, type CycleState } from '../elements/controls/CycleButton.ts';

export interface ModulatorState {
    readonly clock: number;
    readonly wave: number;
    readonly audioBand: number;
}

export const DEFAULT_CLOCK_STATES: readonly CycleState<number>[] = [
    { value: 0, label: 'OFF' },
    { value: 1, label: 'Hz' },
    { value: 2, label: 'BPM' },
    { value: 3, label: 'TC' }
];

export const DEFAULT_WAVE_STATES: readonly CycleState<number>[] = [
    { value: 0, label: '', icon: 'wave-linear' },
    { value: 1, label: '', icon: 'wave-saw' },
    { value: 2, label: '', icon: 'wave-tri' },
    { value: 3, label: '', icon: 'wave-sine' }
];

export const DEFAULT_AUDIO_STATES: readonly CycleState<number>[] = [
    { value: 0, label: 'NONE' },
    { value: 2, label: 'SUB' },
    { value: 8, label: 'LOW' },
    { value: 16, label: 'MID' },
    { value: 28, label: 'HI' }
];

function formatAudioBandReadout(band: number, isFineWheel: boolean): { label: string; segmentIndex: number } {
    if (band === 0) return { label: 'NONE', segmentIndex: 0 };
    if (band <= 4) return { label: isFineWheel ? `SUB ${band}` : 'SUB', segmentIndex: 1 };
    if (band <= 12) return { label: isFineWheel ? `LOW ${band}` : 'LOW', segmentIndex: 2 };
    if (band <= 24) return { label: isFineWheel ? `MID ${band}` : 'MID', segmentIndex: 3 };
    return { label: isFineWheel ? `HI ${band}` : 'HI', segmentIndex: 4 };
}

export interface ModulatorSelectorOptions {
    clock: number;
    wave: number;
    audioBand: number;
    cyclic?: boolean;
    clockStates?: readonly CycleState<number>[];
    waveStates?: readonly CycleState<number>[];
    audioStates?: readonly CycleState<number>[];
    offClockValue?: number;
    linearWaveValue?: number;
    maximumAudioBand?: number;
    onChange?: (state: ModulatorState) => void;
}

export function createModulatorSelector(
    options: ModulatorSelectorOptions
): ElementHandle<HTMLDivElement> {
    const clockStates = options.clockStates ?? DEFAULT_CLOCK_STATES;
    const allWaveStates = options.waveStates ?? DEFAULT_WAVE_STATES;
    const audioStates = options.audioStates ?? DEFAULT_AUDIO_STATES;
    const offClockValue = options.offClockValue ?? 0;
    const linearWaveValue = options.linearWaveValue ?? 0;
    const maximumAudioBand = options.maximumAudioBand ?? 32;

    const availableWaves = options.cyclic
        ? allWaveStates
        : allWaveStates.filter((state) => state.value !== linearWaveValue);

    const containerElement = document.createElement('div');
    containerElement.className = 'ui-flex-row ui-gap-2xs';

    let activeClock = clockStates.some((item) => item.value === options.clock) ? options.clock : offClockValue;
    let activeWave = availableWaves.some((item) => item.value === options.wave)
        ? options.wave
        : (availableWaves[0]?.value ?? 0);
    let activeAudioBand = Math.max(0, Math.min(maximumAudioBand, options.audioBand));
    let isFineAudioMode = false;

    const updateVisualsAndEmit = (shouldEmit: boolean): void => {
        waveCycle.element.classList.toggle('ui-hidden', activeClock === offClockValue);
        const audioMeta = formatAudioBandReadout(activeAudioBand, isFineAudioMode);
        audioCycle.setDisplayOverride(audioMeta.label, audioMeta.segmentIndex, activeAudioBand > 0);
        if (shouldEmit) {
            options.onChange?.({ clock: activeClock, wave: activeWave, audioBand: activeAudioBand });
        }
    };

    const clockCycle = createCycleButton<number>({
        states: clockStates,
        value: activeClock,
        size: 'sm',
        color: 'accent',
        title: 'Cycle Clock Source',
        onChange: (nextClock: number): void => {
            activeClock = nextClock;
            if (activeClock === offClockValue && availableWaves.length > 0) {
                activeWave = availableWaves[0].value;
                waveCycle.setValue(activeWave);
            }
            updateVisualsAndEmit(true);
        }
    });

    const waveCycle = createCycleButton<number>({
        states: availableWaves,
        value: activeWave,
        size: 'sm',
        color: 'accent',
        title: 'Cycle Waveform Shape',
        onChange: (nextWave: number): void => {
            activeWave = nextWave;
            updateVisualsAndEmit(true);
        }
    });

    const audioCycle = createCycleButton<number>({
        states: audioStates,
        value: 0,
        size: 'sm',
        color: 'cyan',
        reserveLongestLabel: 'LOW 32',
        title: 'Click to cycle Audio Band (Scroll wheel for fine band)',
        onChange: (nextBand: number): void => {
            isFineAudioMode = false;
            activeAudioBand = nextBand;
            updateVisualsAndEmit(true);
        }
    });

    const handleAudioWheel = (event: WheelEvent): void => {
        event.preventDefault();
        event.stopPropagation();
        isFineAudioMode = true;
        const direction = event.deltaY > 0 ? -1 : 1;
        activeAudioBand = Math.max(0, Math.min(maximumAudioBand, activeAudioBand + direction));
        updateVisualsAndEmit(true);
    };

    audioCycle.element.addEventListener('wheel', handleAudioWheel, { passive: false });
    updateVisualsAndEmit(false);

    containerElement.append(clockCycle.element, waveCycle.element, audioCycle.element);

    return {
        element: containerElement,
        dispose: (): void => {
            audioCycle.element.removeEventListener('wheel', handleAudioWheel);
            clockCycle.dispose();
            waveCycle.dispose();
            audioCycle.dispose();
            containerElement.remove();
        }
    };
}