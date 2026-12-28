import type { Language } from '@mimimi/domain/languages';

import { useEffect, useState } from 'preact/hooks';

import { Choir } from './Choir';
import { Home } from './Home';
import { Listen } from './Listen';
import { navigate, usePath } from './navigate';
import {
  initialLanguage,
  LANGUAGE_NAMES,
  rememberLanguage,
  SiteLanguage,
  useStrings,
} from './strings';

/** Two pages: / (write one) and /m/<id> (hear it). */
export const App = () => {
  const path = usePath();
  const id = /^\/m\/(\w+)$/u.exec(path)?.[1];
  const [language, setLanguage] = useState<Language>(initialLanguage);
  // The i being typed or said, for the choir.
  const [beat, setBeat] = useState<number>();

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <SiteLanguage.Provider value={language}>
      <Header
        other={language === 'es' ? 'en' : 'es'}
        onSwitch={(other) => {
          setLanguage(other);
          rememberLanguage(other);
        }}
      />
      <main>{id ? <Listen key={id} id={id} onBeat={setBeat} /> : <Home onBeat={setBeat} />}</main>
      <Choir beat={beat} singing={id !== undefined && beat !== undefined} />
    </SiteLanguage.Provider>
  );
};

const Header = ({
  other,
  onSwitch,
}: {
  other: Language;
  onSwitch: (language: Language) => void;
}) => {
  const strings = useStrings();
  return (
    <header>
      <a
        href="/"
        aria-label={strings.home}
        onClick={(event) => {
          event.preventDefault();
          navigate('/');
        }}
      >
        m<i>i</i>m<i>i</i>m<i>i</i>
      </a>
      {/* In the language it leads to, for whoever can't read this one. */}
      <button type="button" lang={other} onClick={() => onSwitch(other)}>
        {LANGUAGE_NAMES[other]}
      </button>
    </header>
  );
};
