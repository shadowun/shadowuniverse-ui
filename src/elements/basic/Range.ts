// src/elements/basic/Range.ts
import type { BoundedValueControl, ColorValue, ControlTaper, LiveValueDisplay, ValueControl } from '../../contracts.ts';
import { cancelFrameWrite, scheduleFrameWrite } from '../../interactions/FrameScheduler.ts';
import { attachPointerDrag } from '../../interactions/PointerDrag.ts';
import { clampNumber } from '../../math/FastMath.ts';
import { quantizeToStep } from '../../math/StepMath.ts';
import {
    LINEAR_TAPER,
    taperedNormalizedToValue,
    valueToTaperedNormalized
} from '../../math/TaperMath.ts';
import { setElementColor } from './ColorSwatch.ts';

let rangeSequence = 0;
const TAPER_RESOLUTION_STEP = '0.0005';

export interface RangeOptions {
    id?: string;
    name?: string;
    minimum: number;
    maximum: number;
    step?: number;
    value: number;
    taper?: ControlTaper;
    disabled?: boolean;
    fill?: boolean;
    color?: ColorValue;
    title?: string;
    ariaLabel?: string;
    className?: string;
    onInput?: (value: number) => void;
    onChange?: (value: number) => void;
}

export interface RangeHandle extends BoundedValueControl<HTMLInputElement> {
    setTaper(taper?: ControlTaper): void;
    setFillPercentages(startPercentage: number, endPercentage: number): void;
}

export function createRange(options: RangeOptions): RangeHandle {
    let currentMinimum = options.minimum;
    let currentMaximum = options.maximum;
    let currentStep = options.step ?? 1;
    let currentTaper: ControlTaper = options.taper ?? LINEAR_TAPER;
    let lastAriaValue = '';
    let lastFillStartTenths = -1;
    let lastFillEndTenths = -1;

    const inputElement = document.createElement('input');
    inputElement.type = 'range';
    inputElement.id = options.id || `ui-range-${++rangeSequence}`;
    inputElement.name = options.name || inputElement.id;

    const classes = ['ui-range'];
    if (options.fill) classes.push('ui-fill');
    if (options.className) classes.push(options.className);
    inputElement.className = classes.join(' ');
    inputElement.disabled = Boolean(options.disabled);

    if (options.color) setElementColor(inputElement, options.color);
    if (options.title) inputElement.title = options.title;
    if (options.ariaLabel) inputElement.setAttribute('aria-label', options.ariaLabel);

    const isNonLinear = (): boolean => currentTaper.kind !== 'linear';

    const configureInputAttributes = (): void => {
        if (isNonLinear()) {
            inputElement.min = '0';
            inputElement.max = '1';
            inputElement.step = TAPER_RESOLUTION_STEP;
        } else {
            inputElement.min = currentMinimum.toString();
            inputElement.max = currentMaximum.toString();
            inputElement.step = currentStep.toString();
        }
        inputElement.setAttribute('aria-valuemin', currentMinimum.toString());
        inputElement.setAttribute('aria-valuemax', currentMaximum.toString());
    };

    const writeDomainValueToInput = (domainValue: number): number => {
        const clamped = clampNumber(domainValue, currentMinimum, currentMaximum);
        const nextInputString = isNonLinear()
            ? valueToTaperedNormalized(clamped, currentMinimum, currentMaximum, currentTaper).toFixed(4)
            : clamped.toString();
        if (inputElement.value !== nextInputString) {
            inputElement.value = nextInputString;
        }
        const ariaString = clamped.toString();
        if (ariaString !== lastAriaValue) {
            lastAriaValue = ariaString;
            inputElement.setAttribute('aria-valuenow', ariaString);
        }
        return clamped;
    };

    const writeFillTenths = (startPercentage: number, endPercentage: number): void => {
        const startTenths = Math.round(startPercentage * 10);
        const endTenths = Math.round(endPercentage * 10);
        if (startTenths !== lastFillStartTenths) {
            lastFillStartTenths = startTenths;
            inputElement.style.setProperty('--fill-start', `${(startTenths * 0.1).toFixed(1)}%`);
        }
        if (endTenths !== lastFillEndTenths) {
            lastFillEndTenths = endTenths;
            inputElement.style.setProperty('--fill-end', `${(endTenths * 0.1).toFixed(1)}%`);
        }
    };

    const readDomainValue = (): number => {
        const rawNumber = inputElement.valueAsNumber;
        if (Number.isNaN(rawNumber)) return currentMinimum;
        if (!isNonLinear()) return rawNumber;

        const mapped = taperedNormalizedToValue(
            rawNumber,
            currentMinimum,
            currentMaximum,
            currentTaper
        );
        return options.step !== undefined
            ? quantizeToStep(mapped, currentMinimum, currentMaximum, currentStep)
            : mapped;
    };

    const applyFill = (domainValue: number): void => {
        const span = currentMaximum - currentMinimum;
        if (span <= 0) return;
        const clampedPercentage = valueToTaperedNormalized(
            domainValue,
            currentMinimum,
            currentMaximum,
            currentTaper
        ) * 100;

        if (currentMinimum < 0 && currentMaximum > 0) {
            const zeroPercentage = valueToTaperedNormalized(
                0,
                currentMinimum,
                currentMaximum,
                currentTaper
            ) * 100;
            writeFillTenths(
                Math.min(zeroPercentage, clampedPercentage),
                Math.max(zeroPercentage, clampedPercentage)
            );
        } else {
            writeFillTenths(0, clampedPercentage);
        }
    };

    configureInputAttributes();
    const initialClamped = writeDomainValueToInput(options.value);
    applyFill(initialClamped);

    const handleInput = (): void => {
        if (Number.isNaN(inputElement.valueAsNumber)) return;
        const domainValue = readDomainValue();
        inputElement.setAttribute('aria-valuenow', domainValue.toString());
        applyFill(domainValue);
        options.onInput?.(domainValue);
    };

    const handleChange = (): void => {
        if (!Number.isNaN(inputElement.valueAsNumber)) {
            options.onChange?.(readDomainValue());
        }
    };

    inputElement.addEventListener('input', handleInput);
    if (options.onChange) inputElement.addEventListener('change', handleChange);

    return {
        element: inputElement,
        getValue: readDomainValue,
        setValue: (value: number): void => {
            const clamped = writeDomainValueToInput(value);
            applyFill(clamped);
        },
        getBounds: (): { readonly minimum: number; readonly maximum: number } => ({
            minimum: currentMinimum,
            maximum: currentMaximum
        }),
        setBounds: (minimum: number, maximum: number): void => {
            const previousValue = readDomainValue();
            currentMinimum = minimum;
            currentMaximum = maximum;
            configureInputAttributes();
            const clamped = writeDomainValueToInput(previousValue);
            applyFill(clamped);
        },
        setTaper: (taper?: ControlTaper): void => {
            const previousValue = readDomainValue();
            currentTaper = taper ?? LINEAR_TAPER;
            configureInputAttributes();
            const clamped = writeDomainValueToInput(previousValue);
            applyFill(clamped);
        },
        setFillPercentages: (startPercentage: number, endPercentage: number): void => {
            writeFillTenths(startPercentage, endPercentage);
        },
        setDisabled: (disabled: boolean): void => {
            inputElement.disabled = disabled;
        },
        dispose: (): void => {
            inputElement.removeEventListener('input', handleInput);
            inputElement.removeEventListener('change', handleChange);
        }
    };
}

export interface DualRangeValue {
    readonly start: number;
    readonly end: number;
}

export interface DualRangeOptions {
    start?: number;
    end?: number;
    minimumSpan?: number;
    disabled?: boolean;
    color?: ColorValue;
    title?: string;
    ariaLabel?: string;
    onChange?: (value: DualRangeValue) => void;
    className?: string;
}

export interface DualRangeHandle
    extends ValueControl<DualRangeValue, HTMLDivElement>, LiveValueDisplay { }

export function createDualRange(
    options: DualRangeOptions = {}
): DualRangeHandle {
    const color = options.color ?? 'info';
    const minimumSpan = clampNumber(options.minimumSpan ?? 0.02, 0.005, 0.5);

    let currentStart = clampNumber(options.start ?? 0.0, 0.0, 1.0 - minimumSpan);
    let currentEnd = clampNumber(options.end ?? 1.0, currentStart + minimumSpan, 1.0);
    let isDisabled = Boolean(options.disabled);

    const trackElement = document.createElement('div');
    trackElement.className = options.className
        ? `ui-dual-range ${options.className}`
        : 'ui-dual-range';
    trackElement.title = options.title ?? 'Drag handles to trim, drag bar to pan, double-click to reset';
    if (options.ariaLabel) trackElement.setAttribute('aria-label', options.ariaLabel);
    setElementColor(trackElement, color);

    const fillElement = document.createElement('div');
    fillElement.className = 'ui-dual-range-fill';

    const startHandleElement = document.createElement('div');
    startHandleElement.className = 'ui-dual-range-handle ui-dual-range-handle--start';

    const endHandleElement = document.createElement('div');
    endHandleElement.className = 'ui-dual-range-handle ui-dual-range-handle--end';

    const liveOverlayElement = document.createElement('div');
    liveOverlayElement.className = 'ui-live-overlay ui-live-overlay--flush';
    liveOverlayElement.setAttribute('aria-hidden', 'true');

    const liveMarkerElement = document.createElement('div');
    liveMarkerElement.className = 'ui-live-marker';
    liveOverlayElement.appendChild(liveMarkerElement);

    fillElement.append(startHandleElement, endHandleElement);
    trackElement.append(fillElement, liveOverlayElement);

    let liveNormalizedValue: number | null = null;
    let lastLiveQuantized = -2;

    const flushLiveMarker = (): void => {
        if (liveNormalizedValue === null) {
            liveOverlayElement.classList.remove('is-active');
            return;
        }
        liveOverlayElement.classList.add('is-active');
        liveMarkerElement.style.transform = `translate3d(${(liveNormalizedValue * 100).toFixed(2)}%, 0, 0)`;
    };

    const setLiveNormalized = (normalized0to1: number | null): void => {
        if (normalized0to1 === null || !Number.isFinite(normalized0to1)) {
            if (liveNormalizedValue === null) return;
            liveNormalizedValue = null;
            lastLiveQuantized = -2;
            scheduleFrameWrite(flushLiveMarker);
            return;
        }
        const clamped = clampNumber(normalized0to1, 0.0, 1.0);
        const quantized = Math.round(clamped * 400);
        if (quantized === lastLiveQuantized) return;
        lastLiveQuantized = quantized;
        liveNormalizedValue = clamped;
        scheduleFrameWrite(flushLiveMarker);
    };

    const renderVisualWindow = (): void => {
        fillElement.style.left = `${(currentStart * 100).toFixed(2)}%`;
        fillElement.style.width = `${((currentEnd - currentStart) * 100).toFixed(2)}%`;
    };

    const commitWindow = (nextStart: number, nextEnd: number, shouldEmit: boolean): void => {
        const clampedStart = clampNumber(nextStart, 0.0, 1.0 - minimumSpan);
        const clampedEnd = clampNumber(nextEnd, clampedStart + minimumSpan, 1.0);

        if (Math.abs(clampedStart - currentStart) < 1e-5 && Math.abs(clampedEnd - currentEnd) < 1e-5) {
            if (!shouldEmit) renderVisualWindow();
            return;
        }

        currentStart = clampedStart;
        currentEnd = clampedEnd;
        renderVisualWindow();
        if (shouldEmit) {
            options.onChange?.({ start: currentStart, end: currentEnd });
        }
    };

    let activeTrackBounds: DOMRect | null = null;
    let dragOriginX = 0;
    let originStart = 0;
    let originEnd = 1;

    const detachStartHandle = attachPointerDrag(startHandleElement, {
        filter: (): boolean => !isDisabled,
        onStart: (event: PointerEvent): void => {
            activeTrackBounds = trackElement.getBoundingClientRect();
            dragOriginX = event.clientX;
            originStart = currentStart;
            originEnd = currentEnd;
            startHandleElement.classList.add('is-dragging');
        },
        onMove: (event: PointerEvent): void => {
            if (!activeTrackBounds || activeTrackBounds.width <= 0) return;
            const deltaNormalized = (event.clientX - dragOriginX) / activeTrackBounds.width;
            commitWindow(clampNumber(originStart + deltaNormalized, 0.0, originEnd - minimumSpan), originEnd, true);
        },
        onEnd: (): void => {
            activeTrackBounds = null;
            startHandleElement.classList.remove('is-dragging');
        }
    });

    const detachEndHandle = attachPointerDrag(endHandleElement, {
        filter: (): boolean => !isDisabled,
        onStart: (event: PointerEvent): void => {
            activeTrackBounds = trackElement.getBoundingClientRect();
            dragOriginX = event.clientX;
            originStart = currentStart;
            originEnd = currentEnd;
            endHandleElement.classList.add('is-dragging');
        },
        onMove: (event: PointerEvent): void => {
            if (!activeTrackBounds || activeTrackBounds.width <= 0) return;
            const deltaNormalized = (event.clientX - dragOriginX) / activeTrackBounds.width;
            commitWindow(originStart, clampNumber(originEnd + deltaNormalized, originStart + minimumSpan, 1.0), true);
        },
        onEnd: (): void => {
            activeTrackBounds = null;
            endHandleElement.classList.remove('is-dragging');
        }
    });

    const detachWindowPan = attachPointerDrag(fillElement, {
        filter: (event: PointerEvent): boolean =>
            !isDisabled && !(event.target instanceof Element && event.target.closest('.ui-dual-range-handle')),
        onStart: (event: PointerEvent): void => {
            activeTrackBounds = trackElement.getBoundingClientRect();
            dragOriginX = event.clientX;
            originStart = currentStart;
            originEnd = currentEnd;
            fillElement.classList.add('is-dragging');
        },
        onMove: (event: PointerEvent): void => {
            if (!activeTrackBounds || activeTrackBounds.width <= 0) return;
            const deltaNormalized = (event.clientX - dragOriginX) / activeTrackBounds.width;
            const span = originEnd - originStart;
            const nextStart = clampNumber(originStart + deltaNormalized, 0.0, 1.0 - span);
            commitWindow(nextStart, nextStart + span, true);
        },
        onEnd: (): void => {
            activeTrackBounds = null;
            fillElement.classList.remove('is-dragging');
        }
    });

    const handleDoubleClick = (event: MouseEvent): void => {
        if (isDisabled) return;
        event.preventDefault();
        event.stopPropagation();
        commitWindow(0.0, 1.0, true);
    };

    trackElement.addEventListener('dblclick', handleDoubleClick);
    renderVisualWindow();

    return {
        element: trackElement,
        getValue: (): DualRangeValue => ({ start: currentStart, end: currentEnd }),
        setValue: (value: DualRangeValue): void => {
            commitWindow(value.start, value.end, false);
        },
        setLiveNormalized,
        setDisabled: (disabled: boolean): void => {
            isDisabled = disabled;
            trackElement.classList.toggle('is-disabled', disabled);
        },
        dispose: (): void => {
            cancelFrameWrite(flushLiveMarker);
            detachStartHandle();
            detachEndHandle();
            detachWindowPan();
            trackElement.removeEventListener('dblclick', handleDoubleClick);
            trackElement.remove();
        }
    };
}