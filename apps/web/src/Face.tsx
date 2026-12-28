import { useState } from 'preact/hooks';

import type { Gif } from './gifs';

/** One of the GIFs, whole: many have words in them. If it can't be had, nothing: the page is fine without it. */
export const Face = ({ gif }: { gif: Gif }) => {
  const [lost, setLost] = useState(false);
  return lost ? null : (
    <img
      class="face"
      src={gif.src}
      width={gif.width}
      height={gif.height}
      style={{ '--ratio': gif.width / gif.height }}
      alt=""
      decoding="async"
      onError={() => setLost(true)}
    />
  );
};
