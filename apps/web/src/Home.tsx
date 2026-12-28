import { type Language, LANGUAGES } from '@mimimi/domain/languages';
import { countSwapped, isSpeakable, lengthOf, MAX_TEXT, normalizeText } from '@mimimi/domain/text';
import { useContext, useEffect, useState } from 'preact/hooks';

import { api, ApiError, type Voice } from './api';
import { Example } from './Example';
import { Face } from './Face';
import { anyGif } from './gifs';
import { Mimimi } from './Mimimi';
import { navigate } from './navigate';
import {
  CLASSICS,
  errorIn,
  LANGUAGE_NAMES,
  placeholderIn,
  SiteLanguage,
  useStrings,
} from './strings';

/** A row of choices, one picked: radio buttons underneath, so arrow keys and screen readers work. */
const Choice = <T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T | undefined;
  onChange: (value: T) => void;
}) => (
  <fieldset class="choice">
    <legend>{legend}</legend>
    {options.map((option) => (
      <label key={option.value}>
        <input
          type="radio"
          name={legend}
          value={option.value}
          checked={option.value === value}
          onChange={() => onChange(option.value)}
        />
        <span>{option.label}</span>
      </label>
    ))}
  </fieldset>
);

export const Home = ({ onBeat }: { onBeat: (beat: number) => void }) => {
  const strings = useStrings();
  const siteLanguage = useContext(SiteLanguage);
  const [text, setText] = useState('');
  // The site's, until another is picked.
  const [pickedLanguage, setLanguage] = useState<Language>();
  const language = pickedLanguage ?? siteLanguage;
  const [voices, setVoices] = useState<Voice[]>([]);
  // One pick per language, so that going back and forth keeps it.
  const [picked, setPicked] = useState<Partial<Record<Language, string>>>({});
  const [gif] = useState(anyGif);
  const [creating, setCreating] = useState(false);
  /** Its code. */
  const [error, setError] = useState<string>();

  useEffect(() => {
    document.title = 'Mimimi';
    // Without the list, the server still picks the language's default voice.
    api.voices().then(setVoices, () => undefined);
  }, []);

  const speakers = voices.filter((voice) => voice.language === language);
  const voice = picked[language] ?? speakers[0]?.id;
  const clean = normalizeText(text);
  const left = MAX_TEXT - lengthOf(clean);

  const create = async (said = clean): Promise<void> => {
    if (creating) {
      return;
    }
    if (!isSpeakable(said)) {
      setError('nothingToSay');
      return;
    }
    setCreating(true);
    setError(undefined);
    try {
      const { id } = await api.create(said, language, voice);
      navigate(`/m/${id}`);
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.code : 'offline');
      setCreating(false);
    }
  };

  return (
    <div class="page home">
      <form
        class="words"
        onSubmit={(event) => {
          event.preventDefault();
          void create();
        }}
      >
        <div class="said">
          <label for="text">{strings.label}</label>
          <textarea
            id="text"
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- the one thing to do here
            autoFocus
            rows={1}
            lang={language}
            placeholder={placeholderIn(language)}
            value={text}
            onInput={(event) => {
              setText(event.currentTarget.value);
              onBeat(countSwapped(event.currentTarget.value));
              setError(undefined);
            }}
            onKeyDown={(event) => {
              // One line is all there is: Enter says it.
              if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
                event.preventDefault();
                void create();
              }
            }}
          />
          {left <= 40 && (
            <output for="text" class={left < 0 ? 'left over' : 'left'}>
              {strings.left(left)}
            </output>
          )}
        </div>

        {clean === '' ? <Example phrases={CLASSICS[language]} /> : <Mimimi text={clean} />}

        <div class="choices">
          <Choice
            legend={strings.language}
            options={LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
            value={language}
            onChange={setLanguage}
          />
          {speakers.length > 1 && (
            <Choice
              legend={strings.voice}
              options={speakers.map(({ id, name }) => ({ value: id, label: name }))}
              value={voice}
              onChange={(id) => setPicked({ ...picked, [language]: id })}
            />
          )}
        </div>

        <button type="submit" class="primary" disabled={left < 0} aria-busy={creating}>
          {creating ? strings.creating : strings.create}
        </button>
        <p role="alert" class="error">
          {error && errorIn(strings, error)}
        </p>

        <section class="classics">
          <h2>{strings.classics}</h2>
          {CLASSICS[language].map((classic) => (
            <button
              key={classic}
              type="button"
              lang={language}
              disabled={creating}
              onClick={() => void create(classic)}
            >
              {classic}
            </button>
          ))}
        </section>
      </form>
      <Face gif={gif} />
    </div>
  );
};
