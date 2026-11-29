// src/elements/basic/Range.ts
import type { BoundedValueControl, ColorValue, ValueControl } from '../../contracts.ts';
import { attachPointerDrag } from '../../interactions/PointerDrag.ts';
import { setElementColor } from './ColorSwatch.ts';

let rangeSequence = 0;

export interface RangeOptions {
    id?: string;
    name?: string;
    minimum: number;
    maximum: number;
    step?: number;
    value: number;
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
    setFillPercentages(startPercentage: number, endPercentage: number): void;
}

export function createRange(options: RangeOptions): RangeHandle {
    let currentMinimum = options.minimum;
    let currentMaximum = options.maximum;

    const inputElement = document.createElement('input');
    inputElement.type = 'range';
    inputElement.id = options.id || `ui-range-${++rangeSequence}`;
    inputElement.name = options.name || inputElement.id;

    const classes = ['ui-range'];
    if (options.fill) classes.push('ui-fill');
    if (options.className) classes.push(options.className);
    inputElement.className = classes.join(' ');

    inputElement.min = currentMinimum.toString();
    inputElement.max = currentMaximum.toString();
    inputElement.step = (options.step ?? 1).toString();
    inputElement.value = options.value.toString();
    inputElement.disabled = Boolean(options.disabled);

    if (options.color) setElementColor(inputElement, options.color);
    if (options.title) inputElement.title = options.title;
    if (options.ariaLabel) inputElement.setAttribute('aria-label', options.ariaLabel);

    const readNumericValue = (): number => {
        const value = inputElement.valueAsNumber;
        return Number.isNaN(value) ? currentMinimum : value;
    };

    const applyFill = (value: number): void => {
        const span = currentMaximum - currentMinimum;
        if (span <= 0) return;
        const rawPercentage = ((value - currentMinimum) / span) * 100;
        const clampedPercentage = rawPercentage < 0 ? 0 : (rawPercentage > 100 ? 100 : rawPercentage);

        if (currentMinimum < 0 && currentMaximum > 0) {
            const zeroPercentage = ((0 - currentMinimum) / span) * 100;
            inputElement.style.setProperty('--fill-start', `${Math.min(zeroPercentage, clampedPercentage).toFixed(1)}%`);
            inputElement.style.setProperty('--fill-end', `${Math.max(zeroPercentage, clampedPercentage).toFixed(1)}%`);
        } else {
            inputElement.style.setProperty('--fill-start', '0%');
            inputElement.style.setProperty('--fill-end', `${clampedPercentage.toFixed(1)}%`);
        }
    };

    applyFill(options.value);

    const handleInput = (): void => {
        const value = inputElement.valueAsNumber;
        if (Number.isNaN(value)) return;
        applyFill(value);
        options.onInput?.(value);
    };

    const handleChange = (): void => {
        const value = inputElement.valueAsNumber;
        if (!Number.isNaN(value)) options.onChange?.(value);
    };

    inputElement.addEventListener('input', handleInput);
    if (options.onChange) inputElement.addEventListener('change', handleChange);

    return {
        element: inputElement,
        getValue: readNumericValue,
        setValue: (value: number): void => {
            const clamped = value < currentMinimum ? currentMinimum : (value > currentMaximum ? currentMaximum : value);
            inputElement.value = clamped.toString();
            applyFill(clamped);
        },
        getBounds: () => ({ minimum: currentMinimum, maximum: currentMaximum }),
        setBounds: (minimum: number, maximum: number): void => {
            currentMinimum = minimum;
            currentMaximum = maximum;
            inputElement.min = currentMinimum.toString();
            inputElement.max = currentMaximum.toString();
            applyFill(readNumericValue());
        },
        setFillPercentages: (startPercentage: number, endPercentage: number): void => {
            inputElement.style.setProperty('--fill-start', `${startPercentage.toFixed(1)}%`);
            inputElement.style.setProperty('--fill-end', `${endPercentage.toFixed(1)}%`);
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

export function createDualRange(
    options: DualRangeOptions = {}
): ValueControl<DualRangeValue, HTMLDivElement> {
    const color = options.color ?? 'info';
    const minimumSpan = Math.max(0.005, Math.min(0.5, options.minimumSpan ?? 0.02));

    let currentStart = Math.max(0.0, Math.min(1.0 - minimumSpan, options.start ?? 0.0));
    let currentEnd = Math.max(currentStart + minimumSpan, Math.min(1.0, options.end ?? 1.0));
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

    fillElement.append(startHandleElement, endHandleElement);
    trackElement.appendChild(fillElement);

    const renderVisualWindow = (): void => {
        fillElement.style.left = `${(currentStart * 100).toFixed(2)}%`;
        fillElement.style.width = `${((currentEnd - currentStart) * 100).toFixed(2)}%`;
    };

    const commitWindow = (nextStart: number, nextEnd: number, shouldEmit: boolean): void => {
        const clampedStart = Math.max(0.0, Math.min(1.0 - minimumSpan, nextStart));
        const clampedEnd = Math.max(clampedStart + minimumSpan, Math.min(1.0, nextEnd));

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
            commitWindow(Math.max(0.0, Math.min(originEnd - minimumSpan, originStart + deltaNormalized)), originEnd, true);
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
            commitWindow(originStart, Math.max(originStart + minimumSpan, Math.min(1.0, originEnd + deltaNormalized)), true);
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
            const nextStart = Math.max(0.0, Math.min(1.0 - span, originStart + deltaNormalized));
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
        setDisabled: (disabled: boolean): void => {
            isDisabled = disabled;
            trackElement.classList.toggle('is-disabled', disabled);
        },
        dispose: (): void => {
            detachStartHandle();
            detachEndHandle();
            detachWindowPan();
            trackElement.removeEventListener('dblclick', handleDoubleClick);
            trackElement.remove();
        }
    };
}