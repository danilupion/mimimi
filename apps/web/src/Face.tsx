import { useState } from 'preact/hooks';

import type { Gif } from './gifs';

/**
 * One of the GIFs, whole: many have words in them. Their shapes differ, so `framed` puts any of them in a frame that is
 * always the same, over a blur of itself. If it can't be had, nothing: the page is fine without it.
 */
export const Face = ({ gif, framed = false }: { gif: Gif; framed?: boolean }) => {
  const [lost, setLost] = useState(false);
  return lost ? null : (
    <div
      class={framed ? 'face framed' : 'face'}
      style={{ '--ratio': gif.width / gif.height }}
      aria-hidden="true"
    >
      {framed && <img class="blur" src={gif.src} alt="" decoding="async" />}
      <img
        class="whole"
        src={gif.src}
        width={gif.width}
        height={gif.height}
        alt=""
        decoding="async"
        onError={() => setLost(true)}
      />
    </div>
  );
};
