import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadJetBrainsMono } from '@remotion/google-fonts/JetBrainsMono';

// loadFont() registers the family + loads the webfont in both the Vite capture app
// and the Remotion render bundle (it manages delayRender internally), so importing
// this module anywhere on the render path is enough to guarantee fonts are present
// before paint. Swap these for your own brand fonts when adapting the template.
const { fontFamily: DISPLAY_FONT } = loadInter('normal', {
  weights: ['300', '400', '500', '600', '700'],
  subsets: ['latin'],
});
const { fontFamily: MONO_FONT } = loadJetBrainsMono('normal', {
  weights: ['400', '500'],
  subsets: ['latin'],
});

export const FONT_STACKS = {
  display: `${DISPLAY_FONT}, -apple-system, BlinkMacSystemFont, system-ui, sans-serif`,
  sans: `${DISPLAY_FONT}, -apple-system, BlinkMacSystemFont, system-ui, sans-serif`,
  mono: `${MONO_FONT}, ui-monospace, "SF Mono", SFMono-Regular, Menlo, Monaco, Consolas, monospace`,
};

export const fontCss = `
  :root {
    --reel-font-display: ${FONT_STACKS.display};
    --reel-font-sans: ${FONT_STACKS.sans};
    --reel-font-mono: ${FONT_STACKS.mono};
  }
`;
