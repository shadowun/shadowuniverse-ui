// src/elements/controls/SegmentedSelect.ts
import type { ColorValue, ValueControl } from '../../contracts.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';
import { createSelect, setSelectValue } from '../basic/Select.ts';
import { createTabGroup, type TabGroupHandle } from './TabGroup.ts';
import { hasCommandModifier, isFineStepModifier } from '../../interactions/Modifiers.ts'

export interface SegmentedSelectItem<TValue extends number | string = number> {
    label: string;
    value: TValue;
}

export interface SegmentedSelectOptions<TValue extends number | string = number> {
    label: string;
    items: readonly SegmentedSelectItem<TValue>[];
    value: TValue;
    defaultValue?: TValue;
    maximumInlineSegments?: number;
    disabled?: boolean;
    color?: ColorValue;
    className?: string;
    onChange?: (value: TValue) => void;
}

export interface SegmentedSelectHandle<TValue extends number | string = number>
    extends ValueControl<TValue, HTMLDivElement> {
    stepNext(): void;
    reset(): void;
}

export function createSegmentedSelect<TValue extends number | string = number>(
    options: SegmentedSelectOptions<TValue>
): SegmentedSelectHandle<TValue> {
    const containerElement = document.createElement('div');
    containerElement.className = options.className ? `ui-field ${options.className}` : 'ui-field';
    if (options.color) setElementColor(containerElement, options.color);

    const items = options.items;
    const defaultValue = options.defaultValue ?? items[0]?.value;
    const maximumInline = options.maximumInlineSegments ?? 5;

    const findIndexForValue = (candidate: TValue): number => {
        const exactIndex = items.findIndex((item) => item.value === candidate);
        if (exactIndex >= 0) return exactIndex;

        if (typeof candidate === 'number') {
            let bestIndex = 0;
            let bestDistance = Infinity;
            for (let index = 0; index < items.length; index++) {
                const itemValue = Number(items[index].value);
                const distance = Math.abs(itemValue - candidate);
                if (distance < bestDistance) {
                    bestDistance = distance;
                    bestIndex = index;
                }
            }
            return bestIndex;
        }
        return 0;
    };

    let currentIndex = findIndexForValue(options.value);
    let isDisabled = Boolean(options.disabled);

    const headerRow = document.createElement('div');
    headerRow.className = 'ui-slider-header';

    const labelElement = document.createElement('span');
    labelElement.className = 'ui-field-label ui-slider-reset-label';
    labelElement.textContent = options.label.toUpperCase();
    labelElement.title = 'Double-click to reset to default';
    headerRow.appendChild(labelElement);

    let tabGroupHandle: TabGroupHandle<string> | null = null;
    let selectElement: HTMLSelectElement | null = null;

    const applyVisualIndex = (index: number): void => {
        const targetItem = items[index];
        if (!targetItem) return;
        if (tabGroupHandle) {
            tabGroupHandle.setValue(String(index));
        } else if (selectElement) {
            setSelectValue(selectElement, String(index));
        }
    };

    if (items.length > 0 && items.length <= maximumInline) {
        tabGroupHandle = createTabGroup({
            value: String(currentIndex),
            size: 'sm',
            disabled: isDisabled,
            tabs: items.map((item, index) => ({
                id: String(index),
                label: item.label,
                color: options.color
            })),
            onChange: (indexString: string): void => {
                const nextIndex = parseInt(indexString, 10);
                if (Number.isNaN(nextIndex) || nextIndex === currentIndex || !items[nextIndex]) return;
                currentIndex = nextIndex;
                options.onChange?.(items[currentIndex].value);
            }
        });
    } else {
        selectElement = createSelect({
            options: items.map((item, index) => ({ label: item.label, value: String(index) })),
            value: String(currentIndex),
            disabled: isDisabled,
            color: options.color,
            ariaLabel: options.label,
            onChange: (indexString: string): void => {
                const nextIndex = parseInt(indexString, 10);
                if (Number.isNaN(nextIndex) || nextIndex === currentIndex || !items[nextIndex]) return;
                currentIndex = nextIndex;
                options.onChange?.(items[currentIndex].value);
            }
        });
    }

    const commitIndex = (targetIndex: number, shouldEmit: boolean): void => {
        if (items.length === 0) return;
        const wrappedIndex = ((targetIndex % items.length) + items.length) % items.length;
        if (wrappedIndex === currentIndex) {
            applyVisualIndex(wrappedIndex);
            return;
        }
        currentIndex = wrappedIndex;
        applyVisualIndex(currentIndex);
        if (shouldEmit) options.onChange?.(items[currentIndex].value);
    };

    const stepNext = (): void => {
        if (isDisabled || items.length === 0) return;
        commitIndex(currentIndex + 1, true);
    };

    const reset = (): void => {
        if (isDisabled || defaultValue === undefined) return;
        commitIndex(findIndexForValue(defaultValue), true);
    };

    const handleDoubleClick = (event: MouseEvent): void => {
        event.preventDefault();
        reset();
    };

    const handleWheel = (event: WheelEvent): void => {
        if (isDisabled) return;
        if (!isFineStepModifier(event) && !hasCommandModifier(event)) return;
        event.preventDefault();
        commitIndex(currentIndex + (event.deltaY > 0 ? 1 : -1), true);
    };

    labelElement.addEventListener('dblclick', handleDoubleClick);
    containerElement.addEventListener('wheel', handleWheel, { passive: false });

    const controlElement = tabGroupHandle ? tabGroupHandle.element : selectElement!;
    containerElement.append(headerRow, controlElement);

    return {
        element: containerElement,
        getValue: (): TValue => items[currentIndex]?.value ?? options.value,
        setValue: (value: TValue): void => {
            commitIndex(findIndexForValue(value), false);
        },
        stepNext,
        reset,
        setDisabled: (disabled: boolean): void => {
            isDisabled = disabled;
            if (tabGroupHandle) tabGroupHandle.setDisabled(disabled);
            if (selectElement) selectElement.disabled = disabled;
        },
        dispose: (): void => {
            labelElement.removeEventListener('dblclick', handleDoubleClick);
            containerElement.removeEventListener('wheel', handleWheel);
            tabGroupHandle?.dispose();
            containerElement.remove();
        }
    };
}