// src/elements/composites/CookieBanner.ts
import { createActionRow } from '../containers/ActionRow.ts';
import { UI_EVENTS } from '../../contracts.ts';

const DEFAULT_CONSENT_KEY = 'cookie_consent';

type ConsentDecision = 'granted' | 'denied';

interface WindowWithGtag extends Window {
    gtag?: (...args: unknown[]) => void;
}

export class UiCookieBanner extends HTMLElement {
    connectedCallback(): void {
        const storageKey = this.getAttribute('storage-key') || DEFAULT_CONSENT_KEY;
        try {
            if (localStorage.getItem(storageKey)) return;
        } catch {
            // Proceed if storage is restricted
        }

        const messageText = this.getAttribute('message') ||
            'We use cookies to analyze site traffic and keep our ecosystem secure and operational.';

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
                    onClick: (): void => this.recordConsent(storageKey, 'granted')
                },
                {
                    label: 'DECLINE',
                    size: 'sm',
                    variant: 'ghost',
                    onClick: (): void => this.recordConsent(storageKey, 'denied')
                }
            ]
        });

        bannerElement.append(paragraphElement, actionsRow);
        this.replaceChildren(bannerElement);
    }

    private recordConsent(storageKey: string, decision: ConsentDecision): void {
        try {
            localStorage.setItem(storageKey, decision);
        } catch {
            // Ignore storage write failure
        }

        if (!this.hasAttribute('disable-gtag')) {
            const globalWindow = window as WindowWithGtag;
            if (typeof globalWindow.gtag === 'function') {
                globalWindow.gtag('consent', 'update', {
                    ad_storage: decision,
                    ad_user_data: decision,
                    ad_personalization: decision,
                    analytics_storage: decision
                });
            }
        }

        this.dispatchEvent(
            new CustomEvent(UI_EVENTS.CONSENT_CHANGE, {
                detail: { decision, storageKey },
                bubbles: true
            })
        );

        this.remove();
    }
}

export function registerUiCookieBanner(): void {
    if (!customElements.get('ui-cookie-banner')) {
        customElements.define('ui-cookie-banner', UiCookieBanner);
    }
}