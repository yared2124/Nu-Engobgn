import { AA_LARGE_OR_UI, AA_TEXT, contrastRatio } from './contrast';
import { darkColors, lightColors, type ColorTokens } from './colors';

type Pair = [string, string, number];

function pairs(c: ColorTokens): Pair[] {
  const list: Pair[] = [
    [c.text, c.background, AA_TEXT],
    [c.text, c.surface, AA_TEXT],
    [c.text, c.surfaceRaised, AA_TEXT],
    [c.textMuted, c.background, AA_TEXT],
    [c.textMuted, c.surface, AA_TEXT],
    [c.textOnPrimary, c.primary, AA_TEXT],
    [c.textOnPrimary, c.primaryPressed, AA_TEXT],
    [c.primaryOnSoft, c.primarySoft, AA_TEXT],
    [c.link, c.surface, AA_TEXT],
    [c.accentText, c.surface, AA_TEXT],
    [c.accentText, c.accentSoft, AA_TEXT],
    [c.highlightText, c.highlight, AA_TEXT],
    [c.heroText, c.heroBg, AA_TEXT],
    [c.heroTextMuted, c.heroBg, AA_TEXT],
    [c.heroText, c.heroSurface, AA_TEXT],
    [c.dangerText, c.surface, AA_TEXT],
    [c.dangerText, c.dangerSoft, AA_TEXT],
    [c.accent, c.surface, AA_LARGE_OR_UI], // icons and large text only
    [c.border, c.surface, 1.2],
    [c.focusRing, c.surface, AA_LARGE_OR_UI],
  ];
  for (const s of Object.values(c.status)) list.push([s.fg, s.bg, AA_TEXT]);
  return list;
}

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
])('%s palette meets WCAG 2.1 AA (DS-02)', (_name, colors) => {
  it.each(pairs(colors))('%s on %s >= %d:1', (fg, bg, min) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(min);
  });
});
