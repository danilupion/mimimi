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
  moreClassics: 'Otros',
  left: (count: number) => `Quedan ${count} letras`,
  errors: {
    notFound: 'Aquí no hay nada que repetir.',
    rateLimited: 'Demasiados seguidos. Espera un minuto y prueba otra vez.',
    busy: 'Hay cola para hablar. Prueba en unos segundos.',
    nothingToSay: 'Ahí no hay nada que decir: escribe alguna palabra.',
    tooLong: 'Eso es muy largo de decir. Prueba con menos cifras o algo más corto.',
    full: 'Ya no cabe ninguno más por ahora. Los que están hechos siguen funcionando.',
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
  moreClassics: 'More',
  left: (count: number) => `${count} letters left`,
  errors: {
    notFound: 'There is nothing here to repeat.',
    rateLimited: 'Too many in a row. Wait a minute and try again.',
    busy: 'There is a queue to speak. Try again in a few seconds.',
    nothingToSay: 'There is nothing to say there: type a word or two.',
    tooLong: 'That takes too long to say. Try fewer digits, or something shorter.',
    full: 'There is no room for more right now. The ones already made still work.',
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

/** Shown one after another in big type until something is typed: each has to fit in one line of a phone. */
export const EXAMPLES: Record<Language, readonly string[]> = {
  es: ['¡Recoge tu cuarto!', 'Porque lo digo yo', 'Te lo dije', 'Tenemos que hablar'],
  en: ['Clean your room!', 'Because I said so', 'I told you so', 'We need to talk'],
};

export interface Classic {
  who: string;
  said: string;
}

/** What everyone has been told, and by whom. They're shown four at a time, in this order: each four, a bit of all. */
export const CLASSICS: Record<Language, readonly Classic[]> = {
  es: [
    { who: 'Tu madre', said: 'Como vaya yo y lo encuentre…' },
    { who: 'Tu ex', said: 'No eres tú, soy yo' },
    { who: 'Tu jefa', said: 'Aquí somos como una familia' },
    { who: 'Tu cuñado', said: 'Eso te lo hago yo por la mitad' },

    { who: 'Tu padre', said: 'Cuando seas padre, comerás huevos' },
    { who: 'Tu pareja', said: 'No me pasa nada' },
    { who: 'Tu profe', said: 'El timbre es para mí, no para vosotros' },
    { who: 'Tu suegra', said: 'Yo no digo nada, pero…' },

    { who: 'Tu madre', said: '¿Y si tus amigos se tiran por un puente?' },
    { who: 'Tu casero', said: 'Eso ya estaba así' },
    { who: 'Tu hermana', said: '¡Se lo voy a decir a mamá!' },
    { who: 'Tu jefe', said: 'Esto es para ayer' },

    { who: 'Tu padre', said: '¡Esto no es un hotel!' },
    { who: 'Tu abuela', said: 'Come más, que estás en los huesos' },
    { who: 'Tu pareja', said: 'Haz lo que quieras' },
    { who: 'Tu cuñado', said: 'Te lo digo yo, que de esto sé' },
  ],
  en: [
    { who: 'Your mother', said: "I'm not angry, I'm just disappointed" },
    { who: 'Your ex', said: "It's not you, it's me" },
    { who: 'Your boss', said: "We're like a family here" },
    { who: 'Your landlord', said: 'It was like that when you moved in' },

    { who: 'Your father', said: "Money doesn't grow on trees" },
    { who: 'Your partner', said: "I'm fine" },
    { who: 'Your teacher', said: "The bell doesn't dismiss you, I do" },
    { who: 'Your client', said: 'Can you make the logo bigger?' },

    { who: 'Your mother', said: 'If your friends jumped off a bridge, would you?' },
    { who: 'Your sister', said: "I'm telling on you!" },
    { who: 'Your boss', said: 'I need this by yesterday' },
    { who: 'Your friend', said: 'I told you so' },

    { who: 'Your father', said: 'Not under my roof!' },
    { who: 'Your grandma', said: "You're all skin and bones, eat something" },
    { who: 'Your partner', said: 'Do whatever you want' },
    { who: 'Your uncle', said: 'When I was your age…' },
  ],
};

/** An example of what comes out, in the language being typed. */
export const placeholderIn = (language: Language): string =>
  toMimimi(STRINGS[language].placeholder);
