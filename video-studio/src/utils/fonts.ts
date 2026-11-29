import { loadFont as loadDevanagari } from '@remotion/google-fonts/NotoSansDevanagari';
import { loadFont as loadCinzel } from '@remotion/google-fonts/Cinzel';
import { loadFont as loadMontserrat } from '@remotion/google-fonts/Montserrat';
import { loadFont as loadBebasNeue } from '@remotion/google-fonts/BebasNeue';

const devanagari = loadDevanagari('normal', {
  weights: ['400', '600', '700', '800'],
  subsets: ['devanagari', 'latin'],
});

const cinzel = loadCinzel('normal', {
  weights: ['600', '700', '800'],
  subsets: ['latin'],
});

const montserrat = loadMontserrat('normal', {
  weights: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
});

const bebas = loadBebasNeue('normal', {
  weights: ['400'],
  subsets: ['latin'],
});

export interface StudioFonts {
  devanagari: string;
  display: string;
  sans: string;
  condensed: string;
}

const STUDIO_FONTS: StudioFonts = {
  devanagari: devanagari.fontFamily,
  display: cinzel.fontFamily,
  sans: montserrat.fontFamily,
  condensed: bebas.fontFamily,
};

export function useStudioFonts(): StudioFonts {
  return STUDIO_FONTS;
}
