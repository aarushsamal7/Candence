import { AppSettings } from '../types';

export const FONT_STACKS: Record<AppSettings['fontFamily'], string> = {
  arial: 'Arial, "Helvetica Neue", Helvetica, sans-serif',
  'dm-sans': '"DM Sans", system-ui, sans-serif',
  'plus-jakarta': '"Plus Jakarta Sans", system-ui, sans-serif',
  fraunces: '"Fraunces", Georgia, serif',
  'jetbrains-mono': '"JetBrains Mono", ui-monospace, monospace',
};

export function resolveBodyFontStack(fontFamily: AppSettings['fontFamily']): string {
  return FONT_STACKS[fontFamily] ?? FONT_STACKS.arial;
}

export function resolveDisplayFontStack(fontFamily: AppSettings['fontFamily']): string {
  if (fontFamily === 'arial') return FONT_STACKS.arial;
  if (fontFamily === 'fraunces') return FONT_STACKS.fraunces;
  if (fontFamily === 'jetbrains-mono') return FONT_STACKS['jetbrains-mono'];
  return '"Plus Jakarta Sans", Arial, system-ui, sans-serif';
}

export function resolveNumberFontStack(
  fontFamily: AppSettings['fontFamily'],
  numberFontFamily: AppSettings['numberFontFamily'] | undefined
): string {
  if (!numberFontFamily) return FONT_STACKS.arial;
  if (numberFontFamily === 'match') {
    return resolveBodyFontStack(fontFamily);
  }
  return FONT_STACKS[numberFontFamily] ?? FONT_STACKS.arial;
}
