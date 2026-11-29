// src/elements/controls/CycleButton.ts
import type { ColorValue, ControlSize, ValueControl } from '../../contracts.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';
import { createIcon, type IconName } from '../basic/Icon.ts';

export interface CycleState<TValue extends string | number> {
    value: TValue;
    label: string;
    icon?: IconName;
    color?: ColorValue;
}

export interface CycleButtonOptions<TValue extends string | number> {
    states: readonly CycleState<TValue>[];
    value: TValue;
    size?: ControlSize;
    color?: ColorValue;
    reserveLongestLabel?: string;
    disabled?: boolean;
    title?: string;
    ariaLabel?: string;
    className?: string;
    onChange?: (nextValue: TValue, index: number) => void;
}

export interface CycleButtonHandle<TValue extends string | number>
    extends ValueControl<TValue, HTMLButtonElement> {
    stepNext(): void;
    setDisplayOverride(label: string, activeSegmentIndex: number, isHighlighted?: boolean): void;
}

export function createCycleButton<TValue extends string | number>(
    options: CycleButtonOptions<TValue>
): CycleButtonHandle<TValue> {
    const size = options.size ?? 'md';
    const buttonElement = document.createElement('button');
    buttonElement.type = 'button';
    buttonElement.disabled = Boolean(options.disabled);

    const classes = ['ui-cycle-button', `ui-cycle-button--${size}`];
    if (options.className) classes.push(options.className);
    buttonElement.className = classes.join(' ');

    if (options.title) buttonElement.title = options.title;
    if (options.ariaLabel) {
        buttonElement.setAttribute('aria-label', options.ariaLabel);
    } else if (options.title) {
        buttonElement.setAttribute('aria-label', options.title);
    }

    const iconSize: ControlSize = size === 'sm' ? 'sm' : 'md';

    for (let index = 0; index < options.states.length; index++) {
        const sizerElement = document.createElement('span');
        sizerElement.className = 'ui-cycle-sizer';
        sizerElement.setAttribute('aria-hidden', 'true');
        const stateItem = options.states[index];
        if (stateItem.icon) {
            sizerElement.appendChild(createIcon({ name: stateItem.icon, size: iconSize }));
        }
        if (stateItem.label) {
            sizerElement.appendChild(document.createTextNode(stateItem.label));
        }
        buttonElement.appendChild(sizerElement);
    }

    if (options.reserveLongestLabel) {
        const extraSizerElement = document.createElement('span');
        extraSizerElement.className = 'ui-cycle-sizer';
        extraSizerElement.setAttribute('aria-hidden', 'true');
        extraSizerElement.textContent = options.reserveLongestLabel;
        buttonElement.appendChild(extraSizerElement);
    }

    const labelContainer = document.createElement('span');
    labelContainer.className = 'ui-cycle-label';
    let currentIconElement: SVGSVGElement | null = null;
    let currentIconName: IconName | undefined;
    const labelTextNode = document.createTextNode('');
    labelContainer.appendChild(labelTextNode);
    buttonElement.appendChild(labelContainer);

    const segmentsTrack = document.createElement('span');
    segmentsTrack.className = 'ui-cycle-segments';
    segmentsTrack.setAttribute('aria-hidden', 'true');
    const segmentElements: HTMLSpanElement[] = [];

    for (let index = 0; index < options.states.length; index++) {
        const segmentElement = document.createElement('span');
        segmentElement.className = 'ui-cycle-segment';
        segmentElements.push(segmentElement);
        segmentsTrack.appendChild(segmentElement);
    }
    buttonElement.appendChild(segmentsTrack);

    let currentIndex = Math.max(
        0,
        options.states.findIndex((item) => item.value === options.value)
    );

    const renderStateAtIndex = (targetIndex: number): void => {
        if (options.states.length === 0) return;
        currentIndex = ((targetIndex % options.states.length) + options.states.length) % options.states.length;
        const activeState = options.states[currentIndex];
        const resolvedColor = activeState.color ?? options.color;

        setElementColor(buttonElement, resolvedColor);
        buttonElement.classList.toggle('is-active', currentIndex > 0 || Boolean(activeState.color));

        if (activeState.icon !== currentIconName) {
            currentIconName = activeState.icon;
            currentIconElement?.remove();
            currentIconElement = activeState.icon
                ? createIcon({ name: activeState.icon, size: iconSize })
                : null;
            if (currentIconElement) {
                labelContainer.insertBefore(currentIconElement, labelTextNode);
            }
        }
        labelTextNode.nodeValue = activeState.label;

        for (let index = 0; index < segmentElements.length; index++) {
            segmentElements[index].classList.toggle('is-active', index === currentIndex);
        }
    };

    const stepNext = (): void => {
        if (buttonElement.disabled || options.states.length === 0) return;
        const nextIndex = (currentIndex + 1) % options.states.length;
        renderStateAtIndex(nextIndex);
        options.onChange?.(options.states[nextIndex].value, nextIndex);
    };

    const handleClick = (event: MouseEvent): void => {
        event.stopPropagation();
        stepNext();
    };

    buttonElement.addEventListener('click', handleClick);
    renderStateAtIndex(currentIndex);

    return {
        element: buttonElement,
        getValue: (): TValue => options.states[currentIndex].value,
        setValue: (value: TValue): void => {
            const matchedIndex = options.states.findIndex((item) => item.value === value);
            if (matchedIndex >= 0) renderStateAtIndex(matchedIndex);
        },
        stepNext,
        setDisplayOverride: (
            label: string,
            activeSegmentIndex: number,
            isHighlighted: boolean = activeSegmentIndex > 0
        ): void => {
            if (currentIconElement) {
                currentIconElement.remove();
                currentIconElement = null;
                currentIconName = undefined;
            }
            labelTextNode.nodeValue = label;
            buttonElement.classList.toggle('is-active', isHighlighted);
            for (let index = 0; index < segmentElements.length; index++) {
                segmentElements[index].classList.toggle('is-active', index === activeSegmentIndex);
            }
        },
        setDisabled: (disabled: boolean): void => {
            buttonElement.disabled = disabled;
        },
        dispose: (): void => {
            buttonElement.removeEventListener('click', handleClick);
            buttonElement.remove();
        }
    };
}