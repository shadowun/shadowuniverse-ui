// src/math/StepMath.ts
import { clampNumber } from './FastMath.ts';

export function computeStepPrecision(step: number, maximumDecimals: number = 4): number {
    if (!Number.isFinite(step) || step <= 0 || Number.isInteger(step)) return 0;
    const text = step.toString().toLowerCase();
    const exponentialIndex = text.indexOf('e-');
    if (exponentialIndex >= 0) {
        const exponentPart = parseInt(text.slice(exponentialIndex + 2), 10) || 0;
        const decimalIndex = text.indexOf('.');
        const mantissaDecimals = decimalIndex >= 0 ? (exponentialIndex - decimalIndex - 1) : 0;
        return Math.min(maximumDecimals, exponentPart + mantissaDecimals);
    }
    const decimalIndex = text.indexOf('.');
    return decimalIndex >= 0 ? Math.min(maximumDecimals, text.length - decimalIndex - 1) : 0;
}

export function quantizeToStep(
    value: number,
    minimum: number,
    maximum: number,
    step: number
): number {
    if (!Number.isFinite(value)) return Number.isFinite(minimum) ? minimum : 0;

    let clamped = value;
    if (Number.isFinite(minimum) && clamped < minimum) clamped = minimum;
    if (Number.isFinite(maximum) && clamped > maximum) clamped = maximum;

    if (!Number.isFinite(step) || step <= 0) return clamped;

    const anchor = Number.isFinite(minimum) ? minimum : 0;
    let snapped = anchor + Math.round((clamped - anchor) / step) * step;
    if (Number.isFinite(minimum) && snapped < minimum) snapped = minimum;
    if (Number.isFinite(maximum) && snapped > maximum) snapped = maximum;

    const decimals = computeStepPrecision(step, 6);
    return decimals > 0 ? parseFloat(snapped.toFixed(decimals)) : Math.round(snapped);
}

export function formatStepValue(value: number, step: number): string {
    const safeValue = Number.isFinite(value) ? value : 0;
    const decimals = computeStepPrecision(step, 4);
    return decimals > 0 ? safeValue.toFixed(decimals) : Math.round(safeValue).toString();
}