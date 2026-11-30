// src/index.ts
export const VERSION: string = __VERSION__;

import './css/style.css';
import { registerUiButton } from './elements/basic/Button.ts';
import { registerUiClock } from './elements/basic/Clock.ts';
import { registerUiEmbed } from './elements/basic/Embed.ts';
import { registerUiActionRow } from './elements/containers/ActionRow.ts';
import { registerUiCookieBanner } from './elements/composites/CookieBanner.ts';
import { registerUiNavigationBar } from './elements/composites/NavigationBar.ts';

export function registerAllComponents(): void {
    registerUiButton();
    registerUiClock();
    registerUiEmbed();
    registerUiActionRow();
    registerUiCookieBanner();
    registerUiNavigationBar();
}

export * from './contracts.ts';
export * from './math/index.ts';
export * from './elements/index.ts';
export * from './interactions/index.ts';
export * from './modulation/index.ts';