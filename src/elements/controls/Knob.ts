// src/elements/controls/Knob.ts
import type {
    BoundedValueControl,
    ColorValue,
    ControlSize,
    ControlTaper,
    LiveColorDisplay,
    LiveValueDisplay
} from '../../contracts.ts';
import { cancelFrameWrite, scheduleFrameWrite } from '../../interactions/FrameScheduler.ts';
import {
    isCoarseStepModifier,
    isFineStepModifier,
    resolveStepMultiplier
} from '../../interactions/Modifiers.ts';
import { attachPointerDrag } from '../../interactions/PointerDrag.ts';
import { clampNumber } from '../../math/FastMath.ts';
import { formatStepValue, quantizeToStep } from '../../math/StepMath.ts';
import {
    LINEAR_TAPER,
    taperedNormalizedToValue,
    valueToTaperedNormalized
} from '../../math/TaperMath.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';
import { createNumberInput } from '../basic/Input.ts';
import { createSvgNode } from '../basic/Svg.ts';

// 270° rotary arcs centered at (32, 32): start = 135° (7:30), end = 45° (4:30)
const INNER_ARC_PATH = 'M 16.090 47.910 A 22.5 22.5 0 1 1 47.910 47.910';
const OUTER_ARC_PATH = 'M 12.201 51.799 A 28 28 0 1 1 51.799 51.799';
const START_ANGLE_DEG = -135.0;
const SWEEP_ANGLE_DEG = 270.0;
const DEFAULT_DRAG_RANGE_PX = 140.0;

export interface KnobOptions {
    label: string;
    minimum: number;
    maximum: number;
    step: number;
    value: number;
    defaultValue?: number;
    taper?: ControlTaper;
    size?: ControlSize;
    unit?: string;
    showValueInput?: boolean;
    liveArcOrigin?: 'origin' | 'base';
    dragDistancePx?: number;
    disabled?: boolean;
    color?: ColorValue;
    appearance?: 'default' | 'hue';
    title?: string;
    headerNode?: HTMLElement;
    footerNode?: HTMLElement;
    className?: string;
    formatValue?: (value: number) => string;
    onChange?: (value: number) => void;
    onReset?: () => void;
}

export interface KnobHandle
    extends BoundedValueControl<HTMLDivElement>, LiveValueDisplay, LiveColorDisplay {
    readonly dialElement: HTMLDivElement;
    readonly numberInput: HTMLInputElement | null;
    setTaper(taper?: ControlTaper): void;
    setLiveValue(value: number | null): void;
    reset(): void;
}

function applyArcSegment(
    pathElement: SVGPathElement,
    startNormalized: number,
    endNormalized: number
): void {
    const startPercent = Math.min(startNormalized, endNormalized) * 100.0;
    const endPercent = Math.max(startNormalized, endNormalized) * 100.0;
    const spanPercent = endPercent - startPercent;

    if (spanPercent <= 0.15) {
        pathElement.style.opacity = '0';
        return;
    }

    pathElement.style.opacity = '1';
    pathElement.setAttribute('stroke-dasharray', `${spanPercent.toFixed(2)} 102`);
    pathElement.setAttribute('stroke-dashoffset', `${(-startPercent).toFixed(2)}`);
}

export function createKnob(options: KnobOptions): KnobHandle {
    const size = options.size ?? 'md';
    const appearance = options.appearance ?? 'default';
    const liveArcOrigin = options.liveArcOrigin ?? 'origin';
    const dragDistancePx = Math.max(40, options.dragDistancePx ?? DEFAULT_DRAG_RANGE_PX);
    const defaultResetValue = options.defaultValue ?? options.value;

    let currentMinimum = options.minimum;
    let currentMaximum = options.maximum;
    let currentTaper: ControlTaper = options.taper ?? LINEAR_TAPER;
    let currentValue = clampNumber(options.value, currentMinimum, currentMaximum);
    let isDisabled = Boolean(options.disabled);

    let liveNormalizedValue: number | null = null;
    let liveColorCss: string | null = null;
    let lastLiveQuantized = -2;
    let lastBaseQuantized = -2;
    let lastAriaValue = '';

    const containerElement = document.createElement('div');
    const classes = ['ui-knob', `ui-knob--${size}`];
    if (appearance === 'hue') classes.push('ui-knob--hue');
    if (isDisabled) classes.push('is-disabled');
    if (options.className) classes.push(options.className);
    containerElement.className = classes.join(' ');
    if (options.color) setElementColor(containerElement, options.color);
    containerElement.title = options.title ?? 'Drag up/down to adjust (Shift: fine, Double-click: reset)';

    const labelElement = document.createElement('span');
    labelElement.className = 'ui-field-label ui-slider-reset-label ui-knob-label';
    labelElement.textContent = options.label.toUpperCase();

    const dialElement = document.createElement('div');
    dialElement.className = 'ui-knob-dial';
    dialElement.tabIndex = isDisabled ? -1 : 0;
    dialElement.setAttribute('role', 'slider');
    dialElement.setAttribute('aria-label', options.label);

    if (appearance === 'hue') {
        const spectrumElement = document.createElement('div');
        spectrumElement.className = 'ui-knob-spectrum';
        spectrumElement.setAttribute('aria-hidden', 'true');
        dialElement.appendChild(spectrumElement);
    }

    const outerTrackPath = createSvgNode({
        tag: 'path',
        className: 'ui-knob-live-track',
        attributes: { d: OUTER_ARC_PATH, pathLength: 100 }
    });

    const outerLiveArcPath = createSvgNode({
        tag: 'path',
        className: 'ui-knob-live-arc',
        attributes: { d: OUTER_ARC_PATH, pathLength: 100 }
    });

    const livePipGroup = createSvgNode({
        tag: 'g',
        className: 'ui-knob-live-pip',
        children: [
            createSvgNode({
                tag: 'circle',
                className: 'ui-knob-live-dot',
                attributes: { cx: 32, cy: 4, r: 2.3 }
            })
        ]
    });

    const innerOutlinePath = createSvgNode({
        tag: 'path',
        className: 'ui-knob-track-outline',
        attributes: { d: INNER_ARC_PATH, pathLength: 100 }
    });

    const innerTrackPath = createSvgNode({
        tag: 'path',
        className: 'ui-knob-track',
        attributes: { d: INNER_ARC_PATH, pathLength: 100 }
    });

    const zeroTickGroup = createSvgNode({
        tag: 'g',
        className: 'ui-knob-pointer ui-hidden',
        children: [
            createSvgNode({
                tag: 'line',
                className: 'ui-knob-zero-tick',
                attributes: { x1: 32, y1: 6.5, x2: 32, y2: 11.5 }
            })
        ]
    });

    const innerValueArcPath = createSvgNode({
        tag: 'path',
        className: 'ui-knob-value-arc',
        attributes: { d: INNER_ARC_PATH, pathLength: 100 }
    });

    const capCircle = createSvgNode({
        tag: 'circle',
        className: 'ui-knob-cap',
        attributes: { cx: 32, cy: 32, r: 16.5 }
    });

    const colorWellCircle = createSvgNode({
        tag: 'circle',
        className: 'ui-knob-color-well',
        attributes: { cx: 32, cy: 32, r: 6.2 }
    });

    const colorCoreCircle = createSvgNode({
        tag: 'circle',
        className: 'ui-knob-color-core',
        attributes: { cx: 32, cy: 32, r: 5.2 }
    });

    const pointerGroup = createSvgNode({
        tag: 'g',
        className: 'ui-knob-pointer',
        children: [
            createSvgNode({
                tag: 'line',
                className: 'ui-knob-notch',
                attributes: { x1: 32, y1: 17.5, x2: 32, y2: 24.0 }
            })
        ]
    });

    const svgElement = createSvgNode({
        tag: 'svg',
        className: 'ui-knob-svg',
        attributes: { viewBox: '0 0 64 64', 'aria-hidden': 'true' },
        children: [
            outerTrackPath,
            outerLiveArcPath,
            innerOutlinePath,
            innerTrackPath,
            zeroTickGroup,
            innerValueArcPath,
            capCircle,
            colorWellCircle,
            colorCoreCircle,
            pointerGroup,
            livePipGroup
        ]
    });
    dialElement.appendChild(svgElement);

    const formatReadout = (value: number): string => {
        if (options.formatValue) return options.formatValue(value);
        const formatted = formatStepValue(value, options.step);
        return options.unit ? `${formatted}${options.unit}` : formatted;
    };

    const useEditableInput = (options.showValueInput ?? true) && !options.formatValue && !options.unit;
    let numberInput: HTMLInputElement | null = null;
    let readoutSpan: HTMLSpanElement | null = null;
    let lastFormattedReadout = formatReadout(currentValue);

    if (useEditableInput) {
        numberInput = createNumberInput({
            value: currentValue,
            minimum: currentMinimum,
            maximum: currentMaximum,
            step: options.step,
            size: 'sm',
            disabled: isDisabled,
            color: options.color,
            ariaLabel: `${options.label} numeric value`,
            className: 'ui-knob-value-input',
            onChange: (parsedValue: number): void => {
                commitValue(parsedValue, true);
            }
        });
        numberInput.value = lastFormattedReadout;
    } else {
        readoutSpan = document.createElement('span');
        readoutSpan.className = 'ui-knob-readout';
        readoutSpan.textContent = lastFormattedReadout;
    }

    const getOriginNormalized = (): number => {
        if (currentMinimum < 0 && currentMaximum > 0) {
            return valueToTaperedNormalized(0, currentMinimum, currentMaximum, currentTaper);
        }
        return 0.0;
    };

    const getBaseNormalized = (): number =>
        valueToTaperedNormalized(currentValue, currentMinimum, currentMaximum, currentTaper);

    const updateZeroTickAndBoundsAria = (): void => {
        dialElement.setAttribute('aria-valuemin', currentMinimum.toString());
        dialElement.setAttribute('aria-valuemax', currentMaximum.toString());
        const isBipolar = currentMinimum < 0 && currentMaximum > 0;
        zeroTickGroup.classList.toggle('ui-hidden', !isBipolar);
        if (isBipolar) {
            const zeroAngle = START_ANGLE_DEG + getOriginNormalized() * SWEEP_ANGLE_DEG;
            zeroTickGroup.style.transform = `rotate(${zeroAngle.toFixed(1)}deg)`;
        }
    };

    const flushLiveVisual = (): void => {
        if (liveNormalizedValue === null) {
            containerElement.classList.remove('has-live-value');
            outerLiveArcPath.style.opacity = '0';
            return;
        }
        containerElement.classList.add('has-live-value');
        const arcStart = liveArcOrigin === 'base' ? getBaseNormalized() : getOriginNormalized();
        applyArcSegment(outerLiveArcPath, arcStart, liveNormalizedValue);
        const liveAngle = START_ANGLE_DEG + liveNormalizedValue * SWEEP_ANGLE_DEG;
        livePipGroup.style.transform = `rotate(${liveAngle.toFixed(1)}deg)`;
    };

    const flushLiveColor = (): void => {
        if (liveColorCss === null) {
            containerElement.classList.remove('has-live-color');
            containerElement.style.removeProperty('--ui-live-color');
            return;
        }
        containerElement.classList.add('has-live-color');
        containerElement.style.setProperty('--ui-live-color', liveColorCss);
    };

    const flushBaseVisual = (): void => {
        const baseNormalized = getBaseNormalized();
        const originNormalized = getOriginNormalized();
        applyArcSegment(innerValueArcPath, originNormalized, baseNormalized);

        const pointerAngle = START_ANGLE_DEG + baseNormalized * SWEEP_ANGLE_DEG;
        pointerGroup.style.transform = `rotate(${pointerAngle.toFixed(1)}deg)`;

        const ariaString = currentValue.toString();
        if (ariaString !== lastAriaValue) {
            lastAriaValue = ariaString;
            dialElement.setAttribute('aria-valuenow', ariaString);
            dialElement.setAttribute('aria-valuetext', formatReadout(currentValue));
        }

        const formatted = formatReadout(currentValue);
        if (formatted !== lastFormattedReadout) {
            lastFormattedReadout = formatted;
            if (numberInput && document.activeElement !== numberInput) {
                numberInput.value = formatted;
            } else if (readoutSpan) {
                readoutSpan.textContent = formatted;
            }
        }

        if (liveNormalizedValue !== null && liveArcOrigin === 'base') {
            flushLiveVisual();
        }
    };

    const commitValue = (rawValue: number, shouldEmit: boolean): void => {
        const clamped = clampNumber(rawValue, currentMinimum, currentMaximum);
        const formatted = formatReadout(clamped);
        if (numberInput && document.activeElement === numberInput && shouldEmit) {
            numberInput.value = formatted;
            lastFormattedReadout = formatted;
        }
        if (clamped === currentValue && lastBaseQuantized !== -2) return;
        currentValue = clamped;
        const quantized = Math.round(getBaseNormalized() * 400);
        if (quantized !== lastBaseQuantized || formatted !== lastFormattedReadout) {
            lastBaseQuantized = quantized;
            scheduleFrameWrite(flushBaseVisual);
        }
        if (shouldEmit) options.onChange?.(clamped);
    };

    const stepByDirection = (direction: 1 | -1, multiplier: number): void => {
        if (currentTaper.kind !== 'linear') {
            const nextNormalized = clampNumber(
                getBaseNormalized() + 0.01 * multiplier * direction,
                0.0,
                1.0
            );
            const mapped = taperedNormalizedToValue(
                nextNormalized,
                currentMinimum,
                currentMaximum,
                currentTaper
            );
            commitValue(quantizeToStep(mapped, currentMinimum, currentMaximum, options.step), true);
            return;
        }
        const effectiveStep = options.step * multiplier;
        commitValue(
            quantizeToStep(currentValue + effectiveStep * direction, currentMinimum, currentMaximum, effectiveStep),
            true
        );
    };

    const reset = (): void => {
        if (isDisabled) return;
        if (options.onReset) {
            options.onReset();
        } else {
            commitValue(defaultResetValue, true);
        }
    };

    let dragLastY = 0;
    let dragNormalizedAccumulator = 0;

    const detachDrag = attachPointerDrag(dialElement, {
        filter: (): boolean => !isDisabled,
        onStart: (event: PointerEvent): void => {
            dragLastY = event.clientY;
            dragNormalizedAccumulator = getBaseNormalized();
            containerElement.classList.add('is-dragging');
            dialElement.focus();
        },
        onMove: (event: PointerEvent): void => {
            const deltaY = dragLastY - event.clientY;
            dragLastY = event.clientY;
            const scale = isFineStepModifier(event) ? 0.2 : (isCoarseStepModifier(event) ? 2.0 : 1.0);
            dragNormalizedAccumulator = clampNumber(
                dragNormalizedAccumulator + (deltaY / dragDistancePx) * scale,
                0.0,
                1.0
            );
            const mapped = taperedNormalizedToValue(
                dragNormalizedAccumulator,
                currentMinimum,
                currentMaximum,
                currentTaper
            );
            const stepSize = isFineStepModifier(event) ? options.step * 0.1 : options.step;
            commitValue(quantizeToStep(mapped, currentMinimum, currentMaximum, stepSize), true);
        },
        onEnd: (): void => {
            containerElement.classList.remove('is-dragging');
        }
    });

    const handleDoubleClick = (event: MouseEvent): void => {
        const target = event.target;
        if (target instanceof HTMLElement && (target === numberInput || target.closest('button'))) return;
        event.preventDefault();
        reset();
    };

    const handleWheel = (event: WheelEvent): void => {
        if (isDisabled) return;
        const isFocused = document.activeElement === dialElement || document.activeElement === numberInput;
        const hasStepModifier = isFineStepModifier(event) || isCoarseStepModifier(event);
        if (!hasStepModifier && !isFocused) return;
        event.preventDefault();
        stepByDirection(event.deltaY > 0 ? -1 : 1, resolveStepMultiplier(event));
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
        if (isDisabled) return;
        if (event.key === 'ArrowUp' || event.key === 'ArrowRight') {
            event.preventDefault();
            stepByDirection(1, resolveStepMultiplier(event));
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') {
            event.preventDefault();
            stepByDirection(-1, resolveStepMultiplier(event));
        } else if (event.key === 'PageUp') {
            event.preventDefault();
            stepByDirection(1, 10);
        } else if (event.key === 'PageDown') {
            event.preventDefault();
            stepByDirection(-1, 10);
        } else if (event.key === 'Home') {
            event.preventDefault();
            commitValue(currentMinimum, true);
        } else if (event.key === 'End') {
            event.preventDefault();
            commitValue(currentMaximum, true);
        }
    };

    const setLiveNormalized = (normalized0to1: number | null): void => {
        if (normalized0to1 === null || !Number.isFinite(normalized0to1)) {
            if (liveNormalizedValue === null) return;
            liveNormalizedValue = null;
            lastLiveQuantized = -2;
            scheduleFrameWrite(flushLiveVisual);
            return;
        }
        const clamped = clampNumber(normalized0to1, 0.0, 1.0);
        const quantized = Math.round(clamped * 400);
        if (quantized === lastLiveQuantized) return;
        lastLiveQuantized = quantized;
        liveNormalizedValue = clamped;
        scheduleFrameWrite(flushLiveVisual);
    };

    const setLiveColor = (cssColor: string | null): void => {
        const normalized = cssColor && cssColor.trim().length > 0 ? cssColor.trim() : null;
        if (normalized === liveColorCss) return;
        liveColorCss = normalized;
        scheduleFrameWrite(flushLiveColor);
    };

    containerElement.addEventListener('dblclick', handleDoubleClick);
    containerElement.addEventListener('wheel', handleWheel, { passive: false });
    dialElement.addEventListener('keydown', handleKeyDown);

    if (options.headerNode) containerElement.appendChild(options.headerNode);
    containerElement.append(labelElement, dialElement);
    if (numberInput) containerElement.appendChild(numberInput);
    else if (readoutSpan) containerElement.appendChild(readoutSpan);
    if (options.footerNode) containerElement.appendChild(options.footerNode);

    updateZeroTickAndBoundsAria();
    lastBaseQuantized = Math.round(getBaseNormalized() * 400);
    flushBaseVisual();

    return {
        element: containerElement,
        dialElement,
        numberInput,
        getValue: (): number => currentValue,
        setValue: (value: number): void => {
            commitValue(value, false);
        },
        getBounds: (): { readonly minimum: number; readonly maximum: number } => ({
            minimum: currentMinimum,
            maximum: currentMaximum
        }),
        setBounds: (minimum: number, maximum: number): void => {
            currentMinimum = minimum;
            currentMaximum = maximum;
            if (numberInput) {
                numberInput.min = minimum.toString();
                numberInput.max = maximum.toString();
            }
            updateZeroTickAndBoundsAria();
            currentValue = clampNumber(currentValue, currentMinimum, currentMaximum);
            lastBaseQuantized = -2;
            scheduleFrameWrite(flushBaseVisual);
        },
        setTaper: (taper?: ControlTaper): void => {
            currentTaper = taper ?? LINEAR_TAPER;
            updateZeroTickAndBoundsAria();
            lastBaseQuantized = -2;
            scheduleFrameWrite(flushBaseVisual);
        },
        setLiveNormalized,
        setLiveValue: (value: number | null): void => {
            if (value === null || !Number.isFinite(value)) {
                setLiveNormalized(null);
                return;
            }
            setLiveNormalized(valueToTaperedNormalized(value, currentMinimum, currentMaximum, currentTaper));
        },
        setLiveColor,
        reset,
        setDisabled: (disabled: boolean): void => {
            isDisabled = disabled;
            containerElement.classList.toggle('is-disabled', disabled);
            dialElement.tabIndex = disabled ? -1 : 0;
            if (numberInput) numberInput.disabled = disabled;
        },
        dispose: (): void => {
            detachDrag();
            cancelFrameWrite(flushBaseVisual);
            cancelFrameWrite(flushLiveVisual);
            cancelFrameWrite(flushLiveColor);
            containerElement.removeEventListener('dblclick', handleDoubleClick);
            containerElement.removeEventListener('wheel', handleWheel);
            dialElement.removeEventListener('keydown', handleKeyDown);
            containerElement.remove();
        }
    };
}