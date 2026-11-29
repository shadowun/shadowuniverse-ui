// src/elements/controls/SevenSegmentDisplay.ts
import type { ColorValue, ValueControl } from '../../contracts.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';
import { createSvgNode } from '../basic/Svg.ts';

// 7-segment bitmask: bit0=top, bit1=top-right, bit2=bottom-right, bit3=bottom, bit4=bottom-left, bit5=top-left, bit6=middle
const DIGIT_MASKS = new Uint8Array([
    0b0111111, // 0
    0b0000110, // 1
    0b1011011, // 2
    0b1001111, // 3
    0b1100110, // 4
    0b1101101, // 5
    0b1111101, // 6
    0b0000111, // 7
    0b1111111, // 8
    0b1101111  // 9
]);

const MINUS_SIGN_MASK = 0b1000000;

const SEGMENT_POLYGON_POINTS: readonly string[] = [
    '4.2,2 17.8,2 15.6,5.2 6.4,5.2',
    '18.6,2.8 20,4.2 20,17.6 18.2,18.6 16.6,16.8 16.6,5.8',
    '18.2,19.4 20,20.4 20,33.8 18.6,35.2 16.6,32.2 16.6,21.2',
    '6.4,32.8 15.6,32.8 17.8,36 4.2,36',
    '3.8,19.4 5.4,21.2 5.4,32.2 3.4,35.2 2,33.8 2,20.4',
    '3.4,2.8 5.4,5.8 5.4,16.8 3.8,18.6 2,17.6 2,4.2',
    '4.6,19 6.4,17.3 15.6,17.3 17.4,19 15.6,20.7 6.4,20.7'
];

export type SegmentSeparator = 'colon' | 'dot' | 'none';

export interface SevenSegmentGroupSpec {
    digits: number;
    unit?: string;
    dimmed?: boolean;
    padZero?: boolean;
}

export interface SevenSegmentDisplayOptions {
    groups: readonly SevenSegmentGroupSpec[];
    values?: readonly number[];
    separator?: SegmentSeparator;
    unit?: string;
    headerLeft?: string;
    headerRight?: string;
    color?: ColorValue;
    className?: string;
}

export interface SevenSegmentDisplayHandle
    extends ValueControl<readonly number[], HTMLDivElement> {
    setGroupValue(groupIndex: number, value: number): void;
    setHeaderText(leftText?: string, rightText?: string): void;
    setDimmedSeparators(dimmed: boolean): void;
    setColor(color?: ColorValue | null): void;
}

interface DigitCell {
    svgElement: SVGSVGElement;
    applyMask: (mask: number) => void;
}

function createDigitCell(isDimmed: boolean): DigitCell {
    const polygons: SVGPolygonElement[] = [];
    for (let segmentIndex = 0; segmentIndex < 7; segmentIndex++) {
        polygons.push(
            createSvgNode({
                tag: 'polygon',
                className: 'ui-seven-segment-bar',
                attributes: { points: SEGMENT_POLYGON_POINTS[segmentIndex] }
            })
        );
    }

    const svgElement = createSvgNode({
        tag: 'svg',
        className: isDimmed ? 'ui-seven-segment-digit is-dimmed' : 'ui-seven-segment-digit',
        attributes: { viewBox: '0 0 22 38', 'aria-hidden': 'true' },
        children: polygons
    });

    let lastMask = -1;
    const applyMask = (mask: number): void => {
        if (mask === lastMask) return;
        lastMask = mask;
        for (let segmentIndex = 0; segmentIndex < 7; segmentIndex++) {
            polygons[segmentIndex].classList.toggle('is-lit', ((mask >> segmentIndex) & 1) !== 0);
        }
    };

    applyMask(DIGIT_MASKS[0]);
    return { svgElement, applyMask };
}

function createSeparatorNode(separator: SegmentSeparator): HTMLDivElement {
    const separatorElement = document.createElement('div');
    separatorElement.className = `ui-seven-segment-separator ui-seven-segment-separator--${separator}`;
    separatorElement.setAttribute('aria-hidden', 'true');

    if (separator === 'colon') {
        const topDot = document.createElement('span');
        topDot.className = 'ui-seven-segment-dot';
        const bottomDot = document.createElement('span');
        bottomDot.className = 'ui-seven-segment-dot';
        separatorElement.append(topDot, bottomDot);
    } else if (separator === 'dot') {
        const decimalDot = document.createElement('span');
        decimalDot.className = 'ui-seven-segment-dot';
        separatorElement.appendChild(decimalDot);
    }
    return separatorElement;
}

export function createSevenSegmentDisplay(
    options: SevenSegmentDisplayOptions
): SevenSegmentDisplayHandle {
    const separator = options.separator ?? 'colon';
    const containerElement = document.createElement('div');
    containerElement.className = options.className
        ? `ui-seven-segment ${options.className}`
        : 'ui-seven-segment';
    setElementColor(containerElement, options.color ?? 'accent');

    let leftHeaderNode: Text | null = null;
    let rightHeaderNode: Text | null = null;

    if (options.headerLeft !== undefined || options.headerRight !== undefined) {
        const metaRow = document.createElement('div');
        metaRow.className = 'ui-seven-segment-meta';

        const leftSpan = document.createElement('span');
        leftHeaderNode = document.createTextNode(options.headerLeft ?? '');
        leftSpan.appendChild(leftHeaderNode);

        const rightSpan = document.createElement('span');
        rightSpan.className = 'ui-seven-segment-meta-accent';
        rightHeaderNode = document.createTextNode(options.headerRight ?? '');
        rightSpan.appendChild(rightHeaderNode);

        metaRow.append(leftSpan, rightSpan);
        containerElement.appendChild(metaRow);
    }

    const isCompactInline = separator === 'dot' || separator === 'none' || Boolean(options.unit);
    const gridElement = document.createElement('div');
    gridElement.className = isCompactInline
        ? 'ui-seven-segment-grid ui-seven-segment-grid--inline'
        : 'ui-seven-segment-grid';

    const currentValues: number[] = new Array(options.groups.length).fill(0);
    const groupUpdaters: ((value: number) => void)[] = [];

    for (let groupIndex = 0; groupIndex < options.groups.length; groupIndex++) {
        if (groupIndex > 0 && separator !== 'none') {
            gridElement.appendChild(createSeparatorNode(separator));
        }

        const spec = options.groups[groupIndex];
        const digitCount = Math.max(1, Math.min(8, spec.digits));
        const shouldPadZero = spec.padZero ?? true;

        const groupCellElement = document.createElement('div');
        groupCellElement.className = 'ui-seven-segment-group';

        const digitsRow = document.createElement('div');
        digitsRow.className = 'ui-seven-segment-digits';

        const digitCells: DigitCell[] = [];
        for (let digitIndex = 0; digitIndex < digitCount; digitIndex++) {
            const cell = createDigitCell(Boolean(spec.dimmed));
            digitCells.push(cell);
            digitsRow.appendChild(cell.svgElement);
        }
        groupCellElement.appendChild(digitsRow);

        if (spec.unit) {
            const unitElement = document.createElement('span');
            unitElement.className = 'ui-seven-segment-unit';
            unitElement.textContent = spec.unit;
            groupCellElement.appendChild(unitElement);
        }

        gridElement.appendChild(groupCellElement);

        let previousRenderedValue = Number.NaN;
        const updateGroupDigits = (rawValue: number): void => {
            const integerValue = Math.trunc(rawValue);
            if (integerValue === previousRenderedValue) return;
            previousRenderedValue = integerValue;
            currentValues[groupIndex] = integerValue;

            const isNegative = integerValue < 0;
            let remaining = Math.abs(integerValue);

            for (let position = digitCount - 1; position >= 0; position--) {
                if (remaining === 0 && position < digitCount - 1 && !shouldPadZero) {
                    if (isNegative && position === 0) {
                        digitCells[position].applyMask(MINUS_SIGN_MASK);
                    } else {
                        digitCells[position].applyMask(0);
                    }
                } else if (isNegative && position === 0) {
                    digitCells[position].applyMask(MINUS_SIGN_MASK);
                } else {
                    const digit = remaining % 10;
                    remaining = Math.floor(remaining / 10);
                    digitCells[position].applyMask(DIGIT_MASKS[digit]);
                }
            }
        };

        groupUpdaters.push(updateGroupDigits);
        updateGroupDigits(options.values?.[groupIndex] ?? 0);
    }

    if (options.unit) {
        const inlineUnitElement = document.createElement('span');
        inlineUnitElement.className = 'ui-seven-segment-inline-unit';
        inlineUnitElement.textContent = options.unit;
        gridElement.appendChild(inlineUnitElement);
    }

    containerElement.appendChild(gridElement);

    return {
        element: containerElement,
        getValue: (): readonly number[] => currentValues.slice(),
        setValue: (values: readonly number[]): void => {
            const limit = Math.min(values.length, groupUpdaters.length);
            for (let index = 0; index < limit; index++) {
                groupUpdaters[index](values[index]);
            }
        },
        setGroupValue: (groupIndex: number, value: number): void => {
            groupUpdaters[groupIndex]?.(value);
        },
        setHeaderText: (leftText?: string, rightText?: string): void => {
            if (leftText !== undefined && leftHeaderNode && leftHeaderNode.nodeValue !== leftText) {
                leftHeaderNode.nodeValue = leftText;
            }
            if (rightText !== undefined && rightHeaderNode && rightHeaderNode.nodeValue !== rightText) {
                rightHeaderNode.nodeValue = rightText;
            }
        },
        setDimmedSeparators: (dimmed: boolean): void => {
            containerElement.classList.toggle('is-paused', dimmed);
        },
        setColor: (color?: ColorValue | null): void => {
            setElementColor(containerElement, color);
        },
        setDisabled: (disabled: boolean): void => {
            containerElement.classList.toggle('is-disabled', disabled);
        },
        dispose: (): void => {
            containerElement.remove();
        }
    };
}