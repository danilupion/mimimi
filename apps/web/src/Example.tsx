import { useEffect, useState } from 'preact/hooks';

import { Mimimi } from './Mimimi';

const STEP_MS = 110;
/** Steps each phrase stays, and those it spends saying itself. */
const STAYS = 32;
const SAYS = 14;

/** What comes out, before anything is typed: some phrases, one after another. Still for who prefers less motion. */
export const Example = ({ phrases }: { phrases: readonly string[] }) => {
  const [step, setStep] = useState<number>();
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    const timer = setInterval(() => setStep((current = 0) => current + 1), STEP_MS);
    return () => clearInterval(timer);
  }, []);
  const phrase = phrases[Math.floor((step ?? 0) / STAYS) % phrases.length] ?? '';
  const said = step === undefined ? 1 : (step % STAYS) / SAYS;
  return (
    <div class="example" aria-hidden="true">
      <Mimimi text={phrase} progress={said < 1 ? said : undefined} />
    </div>
  );
};
