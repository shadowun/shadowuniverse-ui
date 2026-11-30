// src/math/TaperMath.ts
import type { ControlTaper } from '../contracts.ts';
import { clampNumber, EPSILON } from './FastMath.ts';

export const LINEAR_TAPER: ControlTaper = { kind: 'linear' };

export function valueToTaperedNormalized(
    value: number,
    minimum: number,
    maximum: number,
    taper: ControlTaper = LINEAR_TAPER
): number {
    const span = maximum - minimum;
    if (span <= EPSILON || !Number.isFinite(value)) return 0.0;
    const clampedValue = clampNumber(value, minimum, maximum);

    switch (taper.kind) {
        case 'linear':
            return (clampedValue - minimum) / span;

        case 'exponential': {
            const safeExponent = taper.exponent > 0 && Number.isFinite(taper.exponent)
                ? taper.exponent
                : 1.0;

            if (taper.bipolar && minimum < 0 && maximum > 0) {
                const zeroNormalized = (0.0 - minimum) / span;
                if (clampedValue >= 0.0) {
                    const positiveRatio = clampedValue / maximum;
                    const shaped = Math.pow(positiveRatio, 1.0 / safeExponent);
                    return clampNumber(zeroNormalized + shaped * (1.0 - zeroNormalized), 0.0, 1.0);
                }
                const negativeRatio = clampedValue / minimum;
                const shaped = Math.pow(negativeRatio, 1.0 / safeExponent);
                return clampNumber(zeroNormalized * (1.0 - shaped), 0.0, 1.0);
            }

            const linearRatio = (clampedValue - minimum) / span;
            return clampNumber(Math.pow(linearRatio, 1.0 / safeExponent), 0.0, 1.0);
        }

        case 'logarithmic': {
            const safeMinimum = Math.max(taper.minimumPositive ?? 1e-4, minimum);
            const safeMaximum = Math.max(safeMinimum * 1.0001, maximum);
            const logRatio = Math.log(safeMaximum / safeMinimum);
            if (logRatio <= EPSILON) return 0.0;
            const bounded = clampNumber(clampedValue, safeMinimum, safeMaximum);
            return clampNumber(Math.log(bounded / safeMinimum) / logRatio, 0.0, 1.0);
        }

        case 'decibel': {
            const decibelFloor = Math.max(6.0, Math.abs(taper.minimumDecibels ?? 60.0));
            const floorGain = Math.pow(10.0, -decibelFloor / 20.0);
            const normalizedGain = (clampedValue - minimum) / span;
            if (normalizedGain <= 0.0) return 0.0;
            if (normalizedGain >= 1.0) return 1.0;
            const scaled = floorGain + normalizedGain * (1.0 - floorGain);
            return clampNumber(1.0 - (Math.log(scaled) / Math.log(floorGain)), 0.0, 1.0);
        }
    }
}

export function taperedNormalizedToValue(
    normalized0to1: number,
    minimum: number,
    maximum: number,
    taper: ControlTaper = LINEAR_TAPER
): number {
    const span = maximum - minimum;
    if (span <= EPSILON || !Number.isFinite(normalized0to1)) return minimum;
    const clampedNormalized = clampNumber(normalized0to1, 0.0, 1.0);

    switch (taper.kind) {
        case 'linear':
            return minimum + clampedNormalized * span;

        case 'exponential': {
            const safeExponent = taper.exponent > 0 && Number.isFinite(taper.exponent)
                ? taper.exponent
                : 1.0;

            if (taper.bipolar && minimum < 0 && maximum > 0) {
                const zeroNormalized = (0.0 - minimum) / span;
                if (clampedNormalized >= zeroNormalized) {
                    const denom = Math.max(EPSILON, 1.0 - zeroNormalized);
                    const shaped = (clampedNormalized - zeroNormalized) / denom;
                    return clampNumber(Math.pow(shaped, safeExponent) * maximum, 0.0, maximum);
                }
                const shaped = 1.0 - (clampedNormalized / Math.max(EPSILON, zeroNormalized));
                return clampNumber(Math.pow(shaped, safeExponent) * minimum, minimum, 0.0);
            }

            return minimum + Math.pow(clampedNormalized, safeExponent) * span;
        }

        case 'logarithmic': {
            const safeMinimum = Math.max(taper.minimumPositive ?? 1e-4, minimum);
            const safeMaximum = Math.max(safeMinimum * 1.0001, maximum);
            const mapped = safeMinimum * Math.pow(safeMaximum / safeMinimum, clampedNormalized);
            return clampNumber(mapped, minimum, maximum);
        }

        case 'decibel': {
            if (clampedNormalized <= 0.0) return minimum;
            if (clampedNormalized >= 1.0) return maximum;
            const decibelFloor = Math.max(6.0, Math.abs(taper.minimumDecibels ?? 60.0));
            const floorGain = Math.pow(10.0, -decibelFloor / 20.0);
            const normalizedGain = (Math.pow(floorGain, 1.0 - clampedNormalized) - floorGain) / (1.0 - floorGain);
            return clampNumber(minimum + normalizedGain * span, minimum, maximum);
        }
    }
}