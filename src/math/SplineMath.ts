// src/math/SplineMath.ts
import { clampNumber } from './FastMath.ts';

export const CURVE_INTERPOLATION = {
    STEP: 0,
    LINEAR: 1,
    SMOOTH: 2,
    BEZIER: 3
} as const;

export type CurveInterpolationMode = typeof CURVE_INTERPOLATION[keyof typeof CURVE_INTERPOLATION];

export interface Point2D {
    x: number;
    y: number;
}

const catmullPointScratch: Point2D = { x: 0.0, y: 0.0 };

/**
 * Evaluates a monotonic-X 1D cubic Bezier curve `P0=(0,0), P1=(x1,y1), P2=(x2,y2), P3=(1,1)`
 * at normalized horizontal progress `t01` in `[0..1]`.
 * Clamping `x1` and `x2` to `[0..1]` guarantees a strict single-valued function of time,
 * while `y1` and `y2` may extend outside `[0..1]` for spring/overshoot curves.
 */
export function evaluateCubicBezier1D(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    t01: number
): number {
    if (t01 <= 0.0) return 0.0;
    if (t01 >= 1.0) return 1.0;

    const cx1 = clampNumber(x1, 0.0, 1.0);
    const cx2 = clampNumber(x2, 0.0, 1.0);

    if (Math.abs(cx1 - y1) <= 1e-5 && Math.abs(cx2 - y2) <= 1e-5) {
        return t01;
    }

    let low = 0.0;
    let high = 1.0;
    let parameterU = t01;

    // 5 Newton-Raphson iterations with bracketed bisection fallback (~1e-6 precision, zero allocations)
    for (let iteration = 0; iteration < 5; iteration++) {
        const invU = 1.0 - parameterU;
        const bezierX =
            3.0 * invU * invU * parameterU * cx1 +
            3.0 * invU * parameterU * parameterU * cx2 +
            parameterU * parameterU * parameterU;
        const residual = bezierX - t01;
        if (Math.abs(residual) <= 1e-6) break;

        if (residual < 0.0) low = parameterU;
        else high = parameterU;

        const derivativeX =
            3.0 * invU * invU * cx1 +
            6.0 * invU * parameterU * (cx2 - cx1) +
            3.0 * parameterU * parameterU * (1.0 - cx2);

        if (derivativeX > 1e-5) {
            const candidate = parameterU - residual / derivativeX;
            parameterU = (candidate > low && candidate < high)
                ? candidate
                : (low + high) * 0.5;
        } else {
            parameterU = (low + high) * 0.5;
        }
    }

    const invFinal = 1.0 - parameterU;
    return (
        3.0 * invFinal * invFinal * parameterU * y1 +
        3.0 * invFinal * parameterU * parameterU * y2 +
        parameterU * parameterU * parameterU
    );
}

export function evaluateCurveSegment(
    startValue: number,
    endValue: number,
    t01: number,
    mode: number = CURVE_INTERPOLATION.LINEAR,
    x1: number = 0.42,
    y1: number = 0.0,
    x2: number = 0.58,
    y2: number = 1.0
): number {
    if (mode === CURVE_INTERPOLATION.STEP) return startValue;
    const clampedT = clampNumber(t01, 0.0, 1.0);
    let shapedT = clampedT;
    if (mode === CURVE_INTERPOLATION.SMOOTH) {
        shapedT = clampedT * clampedT * (3.0 - 2.0 * clampedT);
    } else if (mode === CURVE_INTERPOLATION.BEZIER) {
        shapedT = evaluateCubicBezier1D(x1, y1, x2, y2, clampedT);
    }
    return startValue + (endValue - startValue) * shapedT;
}

/**
 * Unclamped track-Y projection so Bezier overshoot handles/curves (`< 0` or `> 1`)
 * map accurately into the `22%` top/bottom padding bands without clipping at `[0..1]`.
 */
export function normalizedToTrackPercentYUnclamped(
    normalizedValue: number,
    verticalPaddingPercent: number = 22.0
): number {
    const usablePercent = 100.0 - (verticalPaddingPercent * 2.0);
    return verticalPaddingPercent + ((1.0 - normalizedValue) * usablePercent);
}

export function normalizedToTrackPercentY(
    normalized0to1: number,
    verticalPaddingPercent: number = 22.0
): number {
    return normalizedToTrackPercentYUnclamped(clampNumber(normalized0to1, 0.0, 1.0), verticalPaddingPercent);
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
    readonly curveControls?: ArrayLike<number>;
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
 * (`STEP`, `LINEAR`, `SMOOTH`, and custom `BEZIER` segments) with zero array allocations.
 */
export function buildKeyframeSvgPath(options: KeyframeSvgPathOptions): string {
    const {
        positions,
        values,
        curves,
        curveControls,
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
            const previousSlot = slot - 1;
            const previousCurve = curves[previousSlot];
            if (previousCurve === CURVE_INTERPOLATION.STEP) {
                pathData += ` L ${x.toFixed(1)} ${previousY.toFixed(1)} L ${x.toFixed(1)} ${y.toFixed(1)}`;
            } else if (previousCurve === CURVE_INTERPOLATION.SMOOTH) {
                const midX = (previousX + x) * 0.5;
                pathData += ` C ${midX.toFixed(1)} ${previousY.toFixed(1)}, ${midX.toFixed(1)} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
            } else if (previousCurve === CURVE_INTERPOLATION.BEZIER && curveControls) {
                const ctrlBase = previousSlot * 4;
                const cx1 = previousX + clampNumber(curveControls[ctrlBase], 0.0, 1.0) * (x - previousX);
                const cy1 = previousY + curveControls[ctrlBase + 1] * (y - previousY);
                const cx2 = previousX + clampNumber(curveControls[ctrlBase + 2], 0.0, 1.0) * (x - previousX);
                const cy2 = previousY + curveControls[ctrlBase + 3] * (y - previousY);
                pathData += ` C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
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