// src/elements/composites/TransportBar.ts
import type { ColorValue, ControlSize, ElementHandle } from '../../contracts.ts';
import { startPointerDragSession } from '../../interactions/PointerDrag.ts';
import { createButton, setButtonContent } from '../basic/Button.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';
import { createKeyValueRow, type KeyValueRowHandle } from '../basic/KeyValue.ts';
import { createRange } from '../basic/Range.ts';
import { createCycleButton, type CycleButtonHandle, type CycleState } from '../controls/CycleButton.ts';

export interface TransportBarOptions<TMode extends string | number = number> {
    color?: ColorValue;
    size?: ControlSize;
    layout?: 'stacked' | 'inline';
    title?: string;
    badgeText?: string;
    showTimeRow?: boolean;
    maximumPosition?: number;
    scrubberTitle?: string;
    playing?: boolean;
    fillPlayButton?: boolean;
    onCueTrigger?: () => void;
    modeStates?: readonly CycleState<TMode>[];
    initialMode?: TMode;
    modeTitle?: string;
    onModeChange?: (mode: TMode) => void;
    speedStates?: readonly CycleState<string>[];
    initialSpeed?: string;
    speedTitle?: string;
    onSpeedChange?: (speedValue: string) => void;
    trailingNodes?: readonly HTMLElement[];
    onTogglePlay: () => void;
    onScrub: (position: number, normalized0to1: number) => void;
    onRewind?: () => void;
}

export interface TransportBarHandle<TMode extends string | number = number>
    extends ElementHandle<HTMLDivElement> {
    readonly playButton: HTMLButtonElement;
    readonly cueButton: HTMLButtonElement | null;
    readonly modeControl: CycleButtonHandle<TMode> | null;
    readonly speedControl: CycleButtonHandle<string> | null;
    isScrubbing(): boolean;
    setPlaying(playing: boolean): void;
    setPlayDisabled(disabled: boolean): void;
    setDisabled(disabled: boolean): void;
    setPosition(position: number, currentTimeText?: string): void;
    setMaximumPosition(maximum: number): void;
    setDurationText(text: string): void;
    setHeaderMetadata(title: string, badgeText: string, badgeColor?: ColorValue): void;
    setTrimWindow(startNormalized: number, endNormalized: number): void;
}

export function createTransportBar<TMode extends string | number = number>(
    options: TransportBarOptions<TMode>
): TransportBarHandle<TMode> {
    const color = options.color ?? 'accent';
    const size = options.size ?? 'md';
    const layout = options.layout ?? 'stacked';

    const containerElement = document.createElement('div');
    containerElement.className = layout === 'inline'
        ? 'ui-toolbar-row'
        : 'ui-transport-deck ui-flex-col ui-gap-xs';
    setElementColor(containerElement, color);

    let maximumPosition = Math.max(1, options.maximumPosition ?? 1000);
    let lastQuantizedPercent = -1;
    let isScrubbingActive = false;
    let cancelScrubSession: (() => void) | null = null;
    let isCurrentlyPlaying = options.playing ?? true;
    let trimStartPercentage = 0.0;
    let trimEndPercentage = 100.0;

    let headerRowHandle: KeyValueRowHandle | null = null;
    if (layout === 'stacked' && (options.title !== undefined || options.modeStates !== undefined || options.badgeText !== undefined)) {
        headerRowHandle = createKeyValueRow({
            key: options.title ?? '',
            value: options.badgeText ?? '',
            valueColor: color,
            boldValue: true
        });
        containerElement.appendChild(headerRowHandle.element);
    }

    let currentTimeNode: Text | null = null;
    let durationSpan: HTMLSpanElement | null = null;
    if (layout === 'stacked' && options.showTimeRow) {
        const timeRow = document.createElement('div');
        timeRow.className = 'ui-slider-header';

        const currentSpan = document.createElement('span');
        currentSpan.className = 'ui-kv-value';
        currentTimeNode = document.createTextNode('00:00:00:00');
        currentSpan.appendChild(currentTimeNode);

        durationSpan = document.createElement('span');
        durationSpan.className = 'ui-kv-value ui-text--muted';
        durationSpan.textContent = '--:--:--:--';

        timeRow.append(currentSpan, durationSpan);
        containerElement.appendChild(timeRow);
    }

    const scrubberRange = createRange({
        minimum: 0,
        maximum: maximumPosition,
        step: 1,
        value: 0,
        fill: true,
        color,
        title: options.scrubberTitle,
        ariaLabel: options.scrubberTitle ?? 'Transport scrubber',
        onInput: (position: number): void => {
            if (scrubberRange.element.disabled) return;
            renderScrubberPosition(position, true);
            const normalized = maximumPosition > 0 ? Math.max(0, Math.min(1, position / maximumPosition)) : 0;
            options.onScrub(position, normalized);
        }
    });

    const renderScrubberPosition = (position: number, forceUpdate: boolean = false): void => {
        const clamped = position < 0 ? 0 : (position > maximumPosition ? maximumPosition : position);
        const rawPercentage = maximumPosition > 0 ? (clamped / maximumPosition) * 100.0 : 0.0;
        const quantized = Math.round(rawPercentage * 5);
        if (!forceUpdate && quantized === lastQuantizedPercent) return;
        lastQuantizedPercent = quantized;
        scrubberRange.element.valueAsNumber = clamped;
        const fillEnd = Math.max(trimStartPercentage, Math.min(trimEndPercentage, rawPercentage));
        scrubberRange.setFillPercentages(trimStartPercentage, fillEnd);
    };

    scrubberRange.element.addEventListener('pointerdown', (event: PointerEvent): void => {
        if (scrubberRange.element.disabled) return;
        isScrubbingActive = true;
        cancelScrubSession?.();
        cancelScrubSession = startPointerDragSession({
            target: scrubberRange.element,
            pointerId: event.pointerId,
            onMove: (): void => { },
            onEnd: (): void => {
                isScrubbingActive = false;
                cancelScrubSession = null;
            }
        });
    });

    scrubberRange.element.addEventListener('dblclick', (): void => {
        if (scrubberRange.element.disabled) return;
        const resetPosition = Math.round((trimStartPercentage / 100.0) * maximumPosition);
        renderScrubberPosition(resetPosition, true);
        if (options.onRewind) options.onRewind();
        else options.onScrub(resetPosition, trimStartPercentage / 100.0);
    });

    const playButton = createButton({
        label: isCurrentlyPlaying ? 'PAUSE' : 'PLAY',
        icon: isCurrentlyPlaying ? 'pause' : 'play',
        size,
        color,
        fill: options.fillPlayButton,
        onPressStart: options.onTogglePlay
    });

    const cueButton = options.onCueTrigger
        ? createButton({
            label: 'CUE',
            size,
            color,
            title: 'Retrigger from start point',
            onPressStart: options.onCueTrigger
        })
        : null;

    const speedControl = (options.speedStates && options.speedStates.length > 0 && options.onSpeedChange)
        ? createCycleButton<string>({
            states: options.speedStates,
            value: options.initialSpeed ?? options.speedStates[0].value,
            size,
            color,
            title: options.speedTitle,
            onChange: (nextSpeed: string): void => options.onSpeedChange!(nextSpeed)
        })
        : null;

    const modeControl = (options.modeStates && options.modeStates.length > 0 && options.onModeChange)
        ? createCycleButton<TMode>({
            states: options.modeStates,
            value: options.initialMode !== undefined ? options.initialMode : options.modeStates[0].value,
            size,
            color,
            title: options.modeTitle,
            onChange: (nextMode: TMode): void => options.onModeChange!(nextMode)
        })
        : null;

    if (layout === 'inline') {
        containerElement.appendChild(playButton);
        if (cueButton) containerElement.appendChild(cueButton);
        containerElement.appendChild(scrubberRange.element);
        if (speedControl) containerElement.appendChild(speedControl.element);
        if (modeControl) containerElement.appendChild(modeControl.element);
        if (options.trailingNodes) containerElement.append(...options.trailingNodes);
    } else {
        const controlsRow = document.createElement('div');
        controlsRow.className = 'ui-flex-row ui-flex-wrap ui-gap-xs';
        controlsRow.appendChild(playButton);
        if (cueButton) controlsRow.appendChild(cueButton);
        if (speedControl) controlsRow.appendChild(speedControl.element);
        if (modeControl) controlsRow.appendChild(modeControl.element);
        if (options.trailingNodes) controlsRow.append(...options.trailingNodes);
        containerElement.append(scrubberRange.element, controlsRow);
    }

    renderScrubberPosition(0, true);

    return {
        element: containerElement,
        playButton,
        cueButton,
        modeControl,
        speedControl,
        isScrubbing: (): boolean => isScrubbingActive,
        setPlaying: (playing: boolean): void => {
            if (isCurrentlyPlaying === playing) return;
            isCurrentlyPlaying = playing;
            setButtonContent(playButton, playing ? 'PAUSE' : 'PLAY', playing ? 'pause' : 'play');
        },
        setPlayDisabled: (disabled: boolean): void => {
            playButton.disabled = disabled;
        },
        setDisabled: (disabled: boolean): void => {
            playButton.disabled = disabled;
            if (cueButton) cueButton.disabled = disabled;
            scrubberRange.setDisabled(disabled);
        },
        setPosition: (position: number, currentTimeText?: string): void => {
            if (currentTimeText !== undefined && currentTimeNode && currentTimeNode.nodeValue !== currentTimeText) {
                currentTimeNode.nodeValue = currentTimeText;
            }
            if (!isScrubbingActive) renderScrubberPosition(position, false);
        },
        setMaximumPosition: (maximum: number): void => {
            const safeMaximum = Math.max(1, maximum);
            if (safeMaximum === maximumPosition) return;
            maximumPosition = safeMaximum;
            scrubberRange.setBounds(0, maximumPosition);
            renderScrubberPosition(scrubberRange.getValue(), true);
        },
        setDurationText: (text: string): void => {
            if (durationSpan && durationSpan.textContent !== text) durationSpan.textContent = text;
        },
        setHeaderMetadata: (title: string, badgeText: string, badgeColor?: ColorValue): void => {
            if (!headerRowHandle) return;
            headerRowHandle.setKey(title);
            headerRowHandle.setValue(badgeText, badgeColor);
        },
        setTrimWindow: (startNormalized: number, endNormalized: number): void => {
            const clampedStart = Math.max(0.0, Math.min(0.98, startNormalized));
            const clampedEnd = Math.max(clampedStart + 0.02, Math.min(1.0, endNormalized));
            trimStartPercentage = clampedStart * 100.0;
            trimEndPercentage = clampedEnd * 100.0;
            renderScrubberPosition(scrubberRange.getValue(), true);
        },
        dispose: (): void => {
            cancelScrubSession?.();
            cancelScrubSession = null;
            isScrubbingActive = false;
            scrubberRange.dispose();
            modeControl?.dispose();
            speedControl?.dispose();
            containerElement.remove();
        }
    };
}