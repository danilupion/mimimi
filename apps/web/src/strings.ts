import { isLanguage, type Language, preferredLanguage } from '@mimimi/domain/languages';
import { toMimimi } from '@mimimi/domain/text';
import { createContext } from 'preact';
import { useContext } from 'preact/hooks';

const es = {
  label: 'Lo que te han dicho',
  placeholder: 'Escribe aquí lo que te han dicho',
  language: 'Idioma de la frase',
  voice: 'Voz',
  create: 'Dímelo en mimimi',
  creating: 'Mimimizando…',
  play: 'Escuchar',
  pause: 'Parar',
  share: 'Compartir',
  copy: 'Copiar enlace',
  copied: 'Enlace copiado',
  download: 'Descargar MP3',
  original: 'Lo que dijo',
  another: 'Hacer otro',
  home: 'Mimimi, inicio',
  loading: 'Cargando…',
  classics: 'O escucha un clásico',
  left: (count: number) => `Quedan ${count} letras`,
  errors: {
    notFound: 'Aquí no hay nada que repetir.',
    rateLimited: 'Demasiados seguidos. Espera un minuto y prueba otra vez.',
    busy: 'Hay cola para hablar. Prueba en unos segundos.',
    nothingToSay: 'Ahí no hay nada que decir: escribe alguna palabra.',
    unexpected: 'Algo ha fallado al decirlo. Prueba otra vez.',
    offline: 'No hay conexión. Comprueba tu red y prueba otra vez.',
    audio: 'No se puede reproducir ahora. Prueba otra vez.',
  } as Record<string, string>,
};

const en: typeof es = {
  label: 'What they said to you',
  placeholder: 'Type what they said to you here',
  language: 'Language of the phrase',
  voice: 'Voice',
  create: 'Say it in mimimi',
  creating: 'Mimimi-ing…',
  play: 'Listen',
  pause: 'Stop',
  share: 'Share',
  copy: 'Copy link',
  copied: 'Link copied',
  download: 'Download MP3',
  original: 'What they said',
  another: 'Make another',
  home: 'Mimimi, home',
  loading: 'Loading…',
  classics: 'Or listen to a classic',
  left: (count: number) => `${count} letters left`,
  errors: {
    notFound: 'There is nothing here to repeat.',
    rateLimited: 'Too many in a row. Wait a minute and try again.',
    busy: 'There is a queue to speak. Try again in a few seconds.',
    nothingToSay: 'There is nothing to say there: type a word or two.',
    unexpected: 'Something went wrong while saying it. Try again.',
    offline: "You're offline. Check your connection and try again.",
    audio: "It can't be played right now. Try again.",
  },
};

const STRINGS: Record<Language, typeof es> = { es, en };

/** Each in itself. */
export const LANGUAGE_NAMES: Record<Language, string> = { es: 'Español', en: 'English' };

const KEY = 'language';

/** The language chosen here before, or else the first of the browser's that there is, or else English. */
export const initialLanguage = (): Language => {
  let chosen: null | string = null;
  try {
    chosen = localStorage.getItem(KEY);
  } catch {
    // Storage is blocked: then nothing was chosen.
  }
  return isLanguage(chosen) ? chosen : (preferredLanguage(navigator.languages) ?? 'en');
};

export const rememberLanguage = (language: Language): void => {
  try {
    localStorage.setItem(KEY, language);
  } catch {
    // Storage is blocked: it lasts as long as the page.
  }
};

/** The language the site is in. What people type has its own. */
export const SiteLanguage = createContext<Language>('en');

export const useStrings = (): typeof es => STRINGS[useContext(SiteLanguage)];

export const errorIn = (strings: typeof es, code: string): string =>
  strings.errors[code] ?? strings.errors.unexpected ?? code;

/** What everyone has been told. Short: each has to fit in one line of a phone, in big type. */
export const CLASSICS: Record<Language, readonly string[]> = {
  es: ['¡Recoge tu cuarto!', 'Porque lo digo yo', 'Te lo dije', 'Tenemos que hablar'],
  en: ['Clean your room!', 'Because I said so', 'I told you so', 'We need to talk'],
};

/** An example of what comes out, in the language being typed. */
export const placeholderIn = (language: Language): string =>
  toMimimi(STRINGS[language].placeholder);
