import { toMimimi } from '@mimimi/domain/text';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

import { api, ApiError, audioUrl, type Creation } from './api';
import { Face } from './Face';
import { gifOf } from './gifs';
import { Mimimi } from './Mimimi';
import { navigate } from './navigate';
import { errorIn, useStrings } from './strings';

/** One creation: its face, its words, its sound, and ways to send it. */
export const Listen = ({
  id,
  onBeat,
}: {
  id: string;
  onBeat: (beat: number | undefined) => void;
}) => {
  const strings = useStrings();
  const [creation, setCreation] = useState<Creation>();
  /** Its code. */
  const [error, setError] = useState<string>();
  // Only the player's own events say whether it's playing: a frame that comes after the end must not.
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    let gone = false;
    api.creation(id).then(
      (loaded) => {
        if (!gone) {
          setCreation(loaded);
          document.title = `${toMimimi(loaded.text)} · Mimimi`;
        }
      },
      (failure: unknown) => {
        if (!gone) {
          const missing = failure instanceof ApiError && failure.status === 404;
          setError(missing ? 'notFound' : 'offline');
        }
      },
    );
    return () => {
      gone = true;
    };
  }, [id]);

  // Just made: it speaks at once. A browser that wants a tap first refuses, and the button is right there. Before the
  // button can be tapped (a layout effect), or that tap could stop what this has just started.
  useLayoutEffect(() => {
    if (creation) {
      audio.current?.play().catch(() => undefined);
    }
  }, [creation]);

  // `timeupdate` comes four times a second, too few for the letters to jump in time.
  useEffect(() => {
    if (!playing) {
      return undefined;
    }
    let frame = requestAnimationFrame(function follow() {
      const { currentTime = 0, duration = 0 } = audio.current ?? {};
      setProgress(duration > 0 ? currentTime / duration : 0);
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  if (!creation) {
    return (
      <div class="words">
        <p class="status" role="status">
          {error ? errorIn(strings, error) : strings.loading}
        </p>
        {error && <Another />}
      </div>
    );
  }

  const toggle = (): void => {
    const player = audio.current;
    if (!player) {
      return;
    }
    if (playing) {
      player.pause();
      return;
    }
    setError(undefined);
    player.play().catch((failure: unknown) => {
      // Stopped before it started: not a failure.
      if (!(failure instanceof DOMException && failure.name === 'AbortError')) {
        setError('audio');
      }
    });
  };

  const url = `${location.origin}/m/${id}`;
  const copy = async (): Promise<void> => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2_000);
  };
  const share = async (): Promise<void> => {
    // Closing the share sheet rejects too: nothing to say about it.
    await navigator
      .share({ title: 'Mimimi', text: toMimimi(creation.text), url })
      .catch(() => undefined);
  };

  return (
    <article class="page listen">
      <div class="words">
        <div lang={creation.language}>
          <Mimimi text={creation.text} progress={playing ? progress : undefined} onBeat={onBeat} />
        </div>
        {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- the text above is what it says */}
        <audio
          ref={audio}
          src={audioUrl(id)}
          preload="auto"
          onPlay={() => {
            setProgress(0);
            setPlaying(true);
          }}
          onPause={(event) => {
            // Stopped, not paused: the next time it starts over.
            event.currentTarget.currentTime = 0;
            setPlaying(false);
          }}
          // Browsers send `pause` at the end too, but not all always have.
          onEnded={() => setPlaying(false)}
        />
        <button type="button" class="primary play" onClick={toggle}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {playing ? <path d="M6 6h12v12H6z" /> : <path d="M7 4.5v15l13-7.5z" />}
          </svg>
          {playing ? strings.pause : strings.play}
        </button>
        <p role="alert" class="error">
          {error && errorIn(strings, error)}
        </p>
        <div class="actions">
          {'share' in navigator && (
            <button type="button" onClick={() => void share()}>
              {strings.share}
            </button>
          )}
          <button type="button" onClick={() => void copy()}>
            <span aria-live="polite">{copied ? strings.copied : strings.copy}</span>
          </button>
          <a href={audioUrl(id)} download={`mimimi-${id}.mp3`}>
            {strings.download}
          </a>
        </div>
        <details>
          <summary>{strings.original}</summary>
          <p lang={creation.language}>{creation.text}</p>
        </details>
        <Another />
      </div>
      <Face gif={gifOf(id)} />
    </article>
  );
};

const Another = () => (
  <a
    class="another"
    href="/"
    onClick={(event) => {
      event.preventDefault();
      navigate('/');
    }}
  >
    {useStrings().another}
  </a>
);
