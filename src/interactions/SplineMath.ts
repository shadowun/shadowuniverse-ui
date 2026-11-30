// src/interactions/SplineMath.ts
import { clampNumber } from './PointerMath.ts';

export const CURVE_INTERPOLATION = {
    STEP: 0,
    LINEAR: 1,
    SMOOTH: 2
} as const;

export type CurveInterpolationMode = typeof CURVE_INTERPOLATION[keyof typeof CURVE_INTERPOLATION];

export interface Point2D {
    x: number;
    y: number;
}

const catmullPointScratch: Point2D = { x: 0.0, y: 0.0 };

export function evaluateCurveSegment(
    startValue: number,
    endValue: number,
    t01: number,
    mode: number = CURVE_INTERPOLATION.LINEAR
): number {
    if (mode === CURVE_INTERPOLATION.STEP) return startValue;
    const clampedT = clampNumber(t01, 0.0, 1.0);
    const shapedT = mode === CURVE_INTERPOLATION.SMOOTH
        ? clampedT * clampedT * (3.0 - 2.0 * clampedT)
        : clampedT;
    return startValue + (endValue - startValue) * shapedT;
}

export function normalizedToTrackPercentY(
    normalized0to1: number,
    verticalPaddingPercent: number = 22.0
): number {
    const usablePercent = 100.0 - (verticalPaddingPercent * 2.0);
    const clamped = clampNumber(normalized0to1, 0.0, 1.0);
    return verticalPaddingPercent + ((1.0 - clamped) * usablePercent);
}

export function clientYToTrackNormalized(
    clientY: number,
    rectangle: DOMRectReadOnly,
    verticalPaddingPercent: number = 22.0
): number {
    const usablePercent = Math.max(1.0, 100.0 - (verticalPaddingPercent * 2.0));
    const rawPercent = ((clientY - rectangle.top) / Math.max(1.0, rectangle.height)) * 100.0;
    const normalized = 1.0 - ((rawPercent - verticalPaddingPercent) / usablePercent);
    return clampNumber(normalized, 0.0, 1.0);
}

export interface KeyframeSvgPathOptions {
    readonly positions: ArrayLike<number>;
    readonly values: ArrayLike<number>;
    readonly curves: ArrayLike<number>;
    readonly baseOffset?: number;
    readonly count: number;
    readonly minimumValue: number;
    readonly valueSpan: number;
    readonly positionOffset?: number;
    readonly projectPositionTo01: (position: number) => number;
    readonly viewBoxWidth?: number;
    readonly verticalPaddingPercent?: number;
}

/**
 * Builds an SVG `<path d="...">` string directly from flat SoA keyframe buffers
 * (`STEP`, `LINEAR`, and cubic-Bezier `SMOOTH` segments) with zero array allocations.
 */
export function buildKeyframeSvgPath(options: KeyframeSvgPathOptions): string {
    const {
        positions,
        values,
        curves,
        count,
        minimumValue,
        projectPositionTo01
    } = options;
    if (count <= 0) return '';

    const base = options.baseOffset ?? 0;
    const positionOffset = options.positionOffset ?? 0;
    const safeSpan = Math.abs(options.valueSpan) > 1e-6 ? options.valueSpan : 1.0;
    const viewWidth = options.viewBoxWidth ?? 1000.0;
    const padPercent = options.verticalPaddingPercent ?? 22.0;

    let pathData = '';
    let previousX = 0.0;
    let previousY = 0.0;

    for (let index = 0; index < count; index++) {
        const slot = base + index;
        const x = projectPositionTo01(positions[slot] + positionOffset) * viewWidth;
        const normalizedY = (values[slot] - minimumValue) / safeSpan;
        const y = normalizedToTrackPercentY(normalizedY, padPercent);

        if (index === 0) {
            if (x > 0.0) {
                pathData += `M 0 ${y.toFixed(1)} L ${x.toFixed(1)} ${y.toFixed(1)}`;
            } else {
                pathData += `M ${x.toFixed(1)} ${y.toFixed(1)}`;
            }
        } else {
            const previousCurve = curves[slot - 1];
            if (previousCurve === CURVE_INTERPOLATION.STEP) {
                pathData += ` L ${x.toFixed(1)} ${previousY.toFixed(1)} L ${x.toFixed(1)} ${y.toFixed(1)}`;
            } else if (previousCurve === CURVE_INTERPOLATION.SMOOTH) {
                const midX = (previousX + x) * 0.5;
                pathData += ` C ${midX.toFixed(1)} ${previousY.toFixed(1)}, ${midX.toFixed(1)} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
            } else {
                pathData += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
            }
        }

        if (index === count - 1 && x < viewWidth) {
            pathData += ` L ${viewWidth} ${y.toFixed(1)}`;
        }

        previousX = x;
        previousY = y;
    }

    return pathData;
}

export function computeCatmullRomWeights(
    alpha: number,
    target: Float32Array | number[],
    offset: number = 0
): void {
    const a2 = alpha * alpha;
    const a3 = a2 * alpha;
    target[offset + 0] = 0.5 * (-alpha + 2.0 * a2 - a3);
    target[offset + 1] = 0.5 * (2.0 - 5.0 * a2 + 3.0 * a3);
    target[offset + 2] = 0.5 * (alpha + 4.0 * a2 - 3.0 * a3);
    target[offset + 3] = 0.5 * (-a2 + a3);
}

function readClampedLatticeRow(
    points: ArrayLike<number>,
    baseOffset: number,
    columns: number,
    rows: number,
    clampedColumn: number,
    rowIndex: number,
    axis: 0 | 1
): number {
    if (rowIndex < 0) {
        const p0 = points[baseOffset + (0 * columns + clampedColumn) * 2 + axis];
        const nextRow = Math.min(rows - 1, 1);
        const p1 = points[baseOffset + (nextRow * columns + clampedColumn) * 2 + axis];
        return 2.0 * p0 - p1;
    }
    if (rowIndex >= rows) {
        const lastRow = rows - 1;
        const previousRow = Math.max(0, rows - 2);
        const pn1 = points[baseOffset + (lastRow * columns + clampedColumn) * 2 + axis];
        const pn2 = points[baseOffset + (previousRow * columns + clampedColumn) * 2 + axis];
        return 2.0 * pn1 - pn2;
    }
    return points[baseOffset + (rowIndex * columns + clampedColumn) * 2 + axis];
}

function readExtrapolatedLatticeCoord(
    points: ArrayLike<number>,
    baseOffset: number,
    columns: number,
    rows: number,
    columnIndex: number,
    rowIndex: number,
    axis: 0 | 1
): number {
    if (columnIndex < 0) {
        const p0 = readClampedLatticeRow(points, baseOffset, columns, rows, 0, rowIndex, axis);
        const p1 = readClampedLatticeRow(points, baseOffset, columns, rows, Math.min(columns - 1, 1), rowIndex, axis);
        return 2.0 * p0 - p1;
    }
    if (columnIndex >= columns) {
        const pn1 = readClampedLatticeRow(points, baseOffset, columns, rows, columns - 1, rowIndex, axis);
        const pn2 = readClampedLatticeRow(points, baseOffset, columns, rows, Math.max(0, columns - 2), rowIndex, axis);
        return 2.0 * pn1 - pn2;
    }
    return readClampedLatticeRow(points, baseOffset, columns, rows, columnIndex, rowIndex, axis);
}

/**
 * Evaluates a 2D Catmull-Rom control lattice at normalized `(u, v)` (`u` in `[0..1]` left-to-right,
 * `v` in `[0..1]` bottom-to-top, row 0 = top) with zero heap allocations.
 */
export function evaluateCatmullRomPatch2D(
    points: ArrayLike<number>,
    baseOffset: number,
    columns: number,
    rows: number,
    u: number,
    v: number,
    target: Point2D = catmullPointScratch
): Point2D {
    const safeColumns = Math.max(2, columns | 0);
    const safeRows = Math.max(2, rows | 0);

    const s = clampNumber(u, 0.0, 1.0) * (safeColumns - 1);
    const t = (1.0 - clampNumber(v, 0.0, 1.0)) * (safeRows - 1);

    const segX = Math.min(safeColumns - 2, Math.max(0, Math.floor(s)));
    const segY = Math.min(safeRows - 2, Math.max(0, Math.floor(t)));
    const ax = s - segX;
    const ay = t - segY;

    const wx0 = 0.5 * (-ax + 2.0 * ax * ax - ax * ax * ax);
    const wx1 = 0.5 * (2.0 - 5.0 * ax * ax + 3.0 * ax * ax * ax);
    const wx2 = 0.5 * (ax + 4.0 * ax * ax - 3.0 * ax * ax * ax);
    const wx3 = 0.5 * (-ax * ax + ax * ax * ax);

    const wy0 = 0.5 * (-ay + 2.0 * ay * ay - ay * ay * ay);
    const wy1 = 0.5 * (2.0 - 5.0 * ay * ay + 3.0 * ay * ay * ay);
    const wy2 = 0.5 * (ay + 4.0 * ay * ay - 3.0 * ay * ay * ay);
    const wy3 = 0.5 * (-ay * ay + ay * ay * ay);

    let sumX = 0.0;
    let sumY = 0.0;

    for (let ry = -1; ry <= 2; ry++) {
        const wy = ry === -1 ? wy0 : (ry === 0 ? wy1 : (ry === 1 ? wy2 : wy3));
        const iy = segY + ry;
        let rowX = 0.0;
        let rowY = 0.0;
        for (let rx = -1; rx <= 2; rx++) {
            const wx = rx === -1 ? wx0 : (rx === 0 ? wx1 : (rx === 1 ? wx2 : wx3));
            const ix = segX + rx;
            rowX += wx * readExtrapolatedLatticeCoord(points, baseOffset, safeColumns, safeRows, ix, iy, 0);
            rowY += wx * readExtrapolatedLatticeCoord(points, baseOffset, safeColumns, safeRows, ix, iy, 1);
        }
        sumX += wy * rowX;
        sumY += wy * rowY;
    }

    target.x = sumX;
    target.y = sumY;
    return target;
}