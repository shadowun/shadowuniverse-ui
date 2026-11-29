// src/elements/composites/CookieBanner.ts
import { createActionRow } from '../containers/ActionRow.ts';

const DEFAULT_CONSENT_KEY = 'ui_cookie_consent';

export class UiCookieBanner extends HTMLElement {
    connectedCallback(): void {
        const storageKey = this.getAttribute('storage-key') || DEFAULT_CONSENT_KEY;
        try {
            if (localStorage.getItem(storageKey)) return;
        } catch {
            // Proceed if storage is restricted
        }

        const messageText = this.getAttribute('message') ||
            'We use essential functional cookies to keep our ecosystem secure and operational.';

        const bannerElement = document.createElement('div');
        bannerElement.className = 'ui-cookie-banner';
        bannerElement.setAttribute('role', 'region');
        bannerElement.setAttribute('aria-label', 'Cookie consent banner');

        const paragraphElement = document.createElement('p');
        paragraphElement.textContent = messageText;

        const actionsRow = createActionRow({
            layout: 'cluster',
            actions: [
                {
                    label: 'ACCEPT',
                    size: 'sm',
                    variant: 'primary',
                    color: 'positive',
                    onClick: (): void => this.recordConsent(storageKey, 'accepted')
                },
                {
                    label: 'DECLINE',
                    size: 'sm',
                    variant: 'ghost',
                    onClick: (): void => this.recordConsent(storageKey, 'declined')
                }
            ]
        });

        bannerElement.append(paragraphElement, actionsRow);
        this.innerHTML = '';
        this.appendChild(bannerElement);
    }

    private recordConsent(storageKey: string, decision: string): void {
        try {
            localStorage.setItem(storageKey, decision);
        } catch {
            // Ignore storage write failure
        }
        this.remove();
    }
}

export function registerUiCookieBanner(): void {
    if (!customElements.get('ui-cookie-banner')) {
        customElements.define('ui-cookie-banner', UiCookieBanner);
    }
}