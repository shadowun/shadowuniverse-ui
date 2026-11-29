// src/elements/composites/Alert.ts
import type { ContextColor, ElementHandle } from '../../contracts.ts';
import { createButton } from '../basic/Button.ts';
import { createColorSwatch, setElementColor } from '../basic/ColorSwatch.ts';
import { createText } from '../basic/Text.ts';

export type AlertSeverity = 'fault' | 'danger' | 'warning' | 'info' | 'positive';

const SEVERITY_CONTEXT_COLOR: Record<AlertSeverity, ContextColor> = {
    fault: 'danger',
    danger: 'danger',
    warning: 'warning',
    info: 'info',
    positive: 'positive'
};

export interface AlertOptions {
    message: string;
    severity?: AlertSeverity;
    onDismiss?: () => void;
    className?: string;
}

export function createAlert(options: AlertOptions): ElementHandle<HTMLDivElement> {
    const severity = options.severity ?? 'info';
    const isFault = severity === 'fault' || severity === 'danger';
    const color = SEVERITY_CONTEXT_COLOR[severity];

    const alertElement = document.createElement('div');
    const classes = ['ui-alert'];
    if (isFault) classes.push('ui-alert--fault');
    if (options.className) classes.push(options.className);
    alertElement.className = classes.join(' ');

    alertElement.setAttribute('role', isFault ? 'alert' : 'status');
    alertElement.setAttribute('aria-live', isFault ? 'assertive' : 'polite');
    setElementColor(alertElement, color);

    const dotElement = createColorSwatch({ shape: 'dot' });
    const messageElement = createText({
        text: options.message,
        size: 'xs',
        bold: true,
        className: 'ui-flex-1'
    });

    alertElement.append(dotElement, messageElement);

    if (options.onDismiss) {
        const dismissButton = createButton({
            icon: 'close',
            size: 'sm',
            variant: isFault ? 'danger' : 'ghost',
            ariaLabel: 'Dismiss notification',
            onClick: options.onDismiss
        });
        alertElement.appendChild(dismissButton);
    }

    return {
        element: alertElement,
        dispose: (): void => {
            alertElement.remove();
        }
    };
}