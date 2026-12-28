import type { Language } from '@mimimi/domain/languages';

import { useState } from 'preact/hooks';

import { Dot } from './Choir';
import { CLASSICS, useStrings } from './strings';

/** How many are shown at a time. */
const HAND = 4;

/** What everyone has been told, and by whom: a few, other ones each time, and more at a tap. */
export const Classics = ({
  language,
  disabled,
  onPick,
}: {
  language: Language;
  disabled: boolean;
  onPick: (said: string) => void;
}) => {
  const strings = useStrings();
  const classics = CLASSICS[language];
  const hands = Math.ceil(classics.length / HAND);
  const [hand, setHand] = useState(() => Math.floor(Math.random() * hands));
  const first = (hand % hands) * HAND;
  return (
    <section class="classics">
      <h2>{strings.classics}</h2>
      <button type="button" class="more" onClick={() => setHand(hand + 1)}>
        {strings.moreClassics}
      </button>
      <ul>
        {classics.slice(first, first + HAND).map(({ who, said }, index) => (
          <li key={said}>
            <button type="button" lang={language} disabled={disabled} onClick={() => onPick(said)}>
              <span class="who">
                <Dot index={first + index} />
                {who}
              </span>
              <span class="what">{said}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
