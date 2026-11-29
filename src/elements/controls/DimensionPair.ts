// src/elements/controls/DimensionPair.ts
import type { ColorValue, ValueControl } from '../../contracts.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';
import { createSelect, setSelectValue } from '../basic/Select.ts';
import { createNumberStepper } from './NumberStepper.ts';

export interface DimensionValue {
    readonly mode: number;
    readonly width: number;
    readonly height: number;
}

export interface DimensionPairOptions {
    label: string;
    width: number;
    height: number;
    mode?: number;
    modes?: Record<string, number>;
    automaticModeValue?: number;
    defaultWidth?: number;
    defaultHeight?: number;
    disabled?: boolean;
    color?: ColorValue;
    className?: string;
    onChange?: (value: DimensionValue) => void;
}

export function createDimensionPair(
    options: DimensionPairOptions
): ValueControl<DimensionValue, HTMLDivElement> {
    const automaticMode = options.automaticModeValue ?? 0;
    const defaultWidth = options.defaultWidth ?? 1920;
    const defaultHeight = options.defaultHeight ?? 1080;

    let currentMode = options.mode !== undefined
        ? options.mode
        : ((options.width > 0 || options.height > 0) ? 1 : automaticMode);
    let currentWidth = options.width > 0 ? options.width : defaultWidth;
    let currentHeight = options.height > 0 ? options.height : defaultHeight;

    const containerElement = document.createElement('div');
    containerElement.className = options.className
        ? `ui-dimension-pair ${options.className}`
        : 'ui-dimension-pair';
    if (options.color) setElementColor(containerElement, options.color);

    let modeSelectElement: HTMLSelectElement | null = null;

    if (options.modes) {
        const modeField = document.createElement('div');
        modeField.className = 'ui-field';

        modeSelectElement = createSelect({
            options: options.modes,
            value: currentMode,
            disabled: options.disabled,
            color: options.color,
            onChange: (valueString: string): void => {
                currentMode = parseInt(valueString, 10);
                pairWrapper.classList.toggle('ui-hidden', currentMode === automaticMode);

                if (currentMode === automaticMode) {
                    options.onChange?.({ mode: currentMode, width: 0, height: 0 });
                } else {
                    if (currentWidth <= 0) currentWidth = defaultWidth;
                    if (currentHeight <= 0) currentHeight = defaultHeight;
                    widthStepper.setValue(currentWidth);
                    heightStepper.setValue(currentHeight);
                    options.onChange?.({ mode: currentMode, width: currentWidth, height: currentHeight });
                }
            }
        });

        const modeLabel = document.createElement('label');
        modeLabel.className = 'ui-field-label';
        modeLabel.htmlFor = modeSelectElement.id;
        modeLabel.textContent = options.label.toUpperCase();

        modeField.append(modeLabel, modeSelectElement);
        containerElement.appendChild(modeField);
    }

    const pairWrapper = document.createElement('div');
    pairWrapper.className = 'ui-field';
    if (options.modes && currentMode === automaticMode) {
        pairWrapper.classList.add('ui-hidden');
    }

    const pairLabel = document.createElement('span');
    pairLabel.className = 'ui-field-label';
    pairLabel.textContent = options.modes ? 'DIMENSIONS (PX)' : options.label.toUpperCase();

    const pairRow = document.createElement('div');
    pairRow.className = 'ui-dimension-row';

    const widthStepper = createNumberStepper({
        value: currentWidth,
        minimum: 0,
        maximum: 65535,
        step: 1,
        placeholder: String(defaultWidth),
        textAlign: 'center',
        disabled: options.disabled,
        color: options.color,
        ariaLabel: 'Width',
        onChange: (nextWidth: number): void => {
            currentWidth = nextWidth;
            options.onChange?.({ mode: currentMode, width: currentWidth, height: currentHeight });
        }
    });

    const separatorElement = document.createElement('span');
    separatorElement.className = 'ui-dimension-separator';
    separatorElement.textContent = '\u00D7';

    const heightStepper = createNumberStepper({
        value: currentHeight,
        minimum: 0,
        maximum: 65535,
        step: 1,
        placeholder: String(defaultHeight),
        textAlign: 'center',
        disabled: options.disabled,
        color: options.color,
        ariaLabel: 'Height',
        onChange: (nextHeight: number): void => {
            currentHeight = nextHeight;
            options.onChange?.({ mode: currentMode, width: currentWidth, height: currentHeight });
        }
    });

    pairRow.append(widthStepper.element, separatorElement, heightStepper.element);
    pairWrapper.append(pairLabel, pairRow);
    containerElement.appendChild(pairWrapper);

    return {
        element: containerElement,
        getValue: (): DimensionValue => ({
            mode: currentMode,
            width: options.modes && currentMode === automaticMode ? 0 : currentWidth,
            height: options.modes && currentMode === automaticMode ? 0 : currentHeight
        }),
        setValue: (next: DimensionValue): void => {
            currentMode = next.mode;
            if (modeSelectElement) {
                setSelectValue(modeSelectElement, currentMode);
                pairWrapper.classList.toggle('ui-hidden', currentMode === automaticMode);
            }
            if (next.width > 0) currentWidth = next.width;
            if (next.height > 0) currentHeight = next.height;
            widthStepper.setValue(currentWidth);
            heightStepper.setValue(currentHeight);
        },
        setDisabled: (disabled: boolean): void => {
            if (modeSelectElement) modeSelectElement.disabled = disabled;
            widthStepper.setDisabled(disabled);
            heightStepper.setDisabled(disabled);
        },
        dispose: (): void => {
            widthStepper.dispose();
            heightStepper.dispose();
            containerElement.remove();
        }
    };
}