// src/brandBuild.ts — the brand (#363) as the build writes it: index.html's
// %BRAND_*% placeholders and the PWA manifest. vite.config.ts uses both; they live
// here, free of Node, so tests/brand.test.ts can check them without a build.

import { BRAND, type Brand } from './brand';

const HTML_VALUES = (brand: Brand): Record<string, string> => ({
  BRAND_NAME: brand.name,
  BRAND_BACKGROUND: brand.colors.background,
});

/** index.html with the brand's values in place of its %BRAND_*% placeholders. */
export function brandIndexHtml(html: string, brand: Brand = BRAND): string {
  const values = HTML_VALUES(brand);
  const escape = (v: string): string => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  return html.replace(/%(BRAND_[A-Z_]+)%/g, (whole, key: string) => {
    const v = values[key];
    if (v === undefined) throw new Error(`index.html: no brand value for ${whole}`);
    return escape(v);
  });
}

/**
 * index.html that opens the house game at the bare address (the GitHub Pages site, OPEN_HOUSE=1).
 * It runs before the game loads. An address that already has a hash, such as a lab's, is left alone.
 * `replace` adds no step of history, so Back never lands on the bare address.
 */
export function openHouseHtml(html: string): string {
  return html.replace('<head>', `<head>\n    <script>if (location.hash.length < 2) location.replace('#house');</script>`);
}

/** The PWA manifest vite-plugin-pwa writes to manifest.webmanifest: names and colours from the brand. */
export const PWA_MANIFEST = {
  name: BRAND.name,
  short_name: BRAND.shortName,
  display: 'standalone' as const,
  orientation: 'landscape' as const, // a phone plays in landscape; portrait is the rotate card
  theme_color: BRAND.colors.app,
  background_color: BRAND.colors.app,
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    {
      src: 'icons/icon-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any maskable',
    },
  ],
};
