// src/math/FastMath.ts

export const PHI = 1.61803398875;
export const PHI_INVERSE = 0.61803398875;
export const PHI_SQRT = 1.27201964951;
export const EPSILON = 1e-6;

export const FNV1A_OFFSET_BASIS = 2166136261;
export const FNV1A_PRIME = 16777619;

export function clampNumber(value: number, minimum: number, maximum: number): number {
    return value < minimum ? minimum : (value > maximum ? maximum : value);
}

export function lerpNumber(start: number, end: number, alpha: number): number {
    return start + (end - start) * alpha;
}

export function inverseLerpNumber(start: number, end: number, value: number): number {
    const span = end - start;
    if (Math.abs(span) <= EPSILON) return 0.0;
    return clampNumber((value - start) / span, 0.0, 1.0);
}

export function remapNumber(
    value: number,
    inMinimum: number,
    inMaximum: number,
    outMinimum: number,
    outMaximum: number
): number {
    return lerpNumber(outMinimum, outMaximum, inverseLerpNumber(inMinimum, inMaximum, value));
}

export function snapToIncrement(value: number, increment: number): number {
    if (increment <= 0 || !Number.isFinite(increment)) return value;
    return Math.round(value / increment) * increment;
}

export function approximatelyEqual(
    first: number,
    second: number,
    epsilon: number = EPSILON
): boolean {
    return Math.abs(first - second) <= epsilon;
}

/**
 * Mirrors CSS `round(calc(baseUnit * pow(var(--ui-phi), power)), 1px)` in JavaScript.
 */
export function goldenStep(baseUnit: number, power: number): number {
    return Math.round(baseUnit * Math.pow(PHI, power));
}

export function fnv1aHashInt(hash: number, integerValue: number): number {
    return Math.imul(hash ^ (integerValue | 0), FNV1A_PRIME) >>> 0;
}

export function fnv1aHashFloat(
    hash: number,
    floatValue: number,
    precisionScale: number = 10000
): number {
    const quantized = Number.isFinite(floatValue) ? Math.round(floatValue * precisionScale) : 0;
    return Math.imul(hash ^ quantized, FNV1A_PRIME) >>> 0;
}