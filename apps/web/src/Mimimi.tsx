import { mimimiParts } from '@mimimi/domain/text';
import { useEffect, useMemo } from 'preact/hooks';

/** Longer texts in smaller type: a phone's screen should fit most of them whole. */
const sizeOf = (text: string): 'l' | 'm' | 's' =>
  text.length <= 40 ? 'l' : text.length <= 120 ? 'm' : 's';

/**
 * The written mimimi, its swapped letters standing out. While it's being said, `progress` (0 to 1) makes them jump
 * one after another, and `onBeat` gets which one (none when it stops).
 */
export const Mimimi = ({
  text,
  progress,
  onBeat,
}: {
  text: string;
  progress?: number | undefined;
  onBeat?: (beat: number | undefined) => void;
}) => {
  const { parts, total } = useMemo(() => {
    let swapped = 0;
    const numbered = mimimiParts(text).map((part) => ({
      text: part.text,
      // Which of the swapped letters it is.
      order: part.swapped ? swapped++ : undefined,
    }));
    return { parts: numbered, total: swapped };
  }, [text]);
  const jumping =
    progress === undefined ? undefined : Math.min(total - 1, Math.floor(progress * total));
  useEffect(() => onBeat?.(jumping), [jumping, onBeat]);
  return (
    <p class="mimimi" data-size={sizeOf(text)}>
      {/* Read out as one text, not in pieces. */}
      <span class="visually-hidden">{parts.map((part) => part.text).join('')}</span>
      <span aria-hidden="true">
        {parts.map(({ text: letters, order }) =>
          order === undefined ? (
            letters
          ) : (
            <i key={order} class={order === jumping ? 'jumping' : undefined}>
              {letters}
            </i>
          ),
        )}
      </span>
    </p>
  );
};
