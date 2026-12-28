import { memo } from 'preact/compat';

/** Where each one's pupils look. */
const LOOKS = [
  [0, -3],
  [2, 0],
  [-2, -2],
  [0, 2],
  [3, -2],
] as const;

const HEIGHTS = [8, 10.5, 6.5, 9, 12, 7, 10, 8.5, 11, 6, 9.5, 7.5, 11.5, 8, 10, 6.5, 9, 11, 7, 9.5];

/** Enough for a very wide screen; a narrower one shows those in the middle. */
const SINGERS = 40;

/** Mocking, unimpressed, tongue out, sulking. */
const Mouth = ({ kind }: { kind: number }) => {
  switch (kind) {
    case 0:
      return <path class="line" d="M-8 9q4 -5 8 0t8 0" />;
    case 1:
      return <path class="line" d="M-8 10h16" />;
    case 2:
      return (
        <>
          <path class="tongue" d="M0 9.5h8v4a4 4 0 0 1-8 0z" />
          <path class="line" d="M-9 8h18" />
        </>
      );
    default:
      return <path class="line" d="M-8 11q8 -7 16 0" />;
  }
};

/** An i's dot, with a face. */
const Head = ({ index }: { index: number }) => {
  const [x, y] = LOOKS[index % LOOKS.length] ?? [0, 0];
  return (
    <g class="head">
      <ellipse class="red" rx="29" ry="23" />
      {[-9, 9].map((eye) => (
        <g key={eye}>
          <circle class="white" cx={eye} cy="-4" r="6.5" />
          <circle class="ink" cx={eye + x} cy={y - 4} r="3" />
        </g>
      ))}
      {index % 3 === 1 && <path class="line" d="M-15 -9h12M3 -9h12" />}
      <g class="shut">
        <Mouth kind={index % 4} />
      </g>
      {/* The mouth that says i: wide, all teeth. */}
      <g class="singing">
        <rect class="ink" x="-13" y="4" width="26" height="11" rx="5.5" />
        <rect class="white" x="-10" y="6" width="20" height="4" rx="2" />
      </g>
    </g>
  );
};

/** One of the choir's faces, without the rest of the i. */
export const Dot = ({ index }: { index: number }) => (
  <svg class="drawn dot" viewBox="-30 -24 60 48" aria-hidden="true">
    <Head index={index} />
  </svg>
);

const Singer = ({ index, up }: { index: number; up: boolean }) => (
  <svg
    class={up ? 'drawn singer up' : 'drawn singer'}
    style={{
      '--height': HEIGHTS[index % HEIGHTS.length],
      // So that they don't all move at once.
      '--delay': `${-((index * 1.37) % 5)}s`,
    }}
    viewBox="-32 -30 64 230"
    preserveAspectRatio="xMidYMin slice"
  >
    <rect class="red" x="-24" y="33" width="48" height="240" />
    <Head index={index} />
  </svg>
);

/**
 * A crowd of i's along the bottom of the page. At each new `beat` a third of them jump, in turns; while something is
 * being said they all sing along.
 */
export const Choir = memo(({ beat, singing }: { beat: number | undefined; singing: boolean }) => (
  <div class={singing ? 'choir aloud' : 'choir'} aria-hidden="true">
    {Array.from({ length: SINGERS }, (_, index) => (
      <Singer key={index} index={index} up={beat !== undefined && index % 3 === beat % 3} />
    ))}
  </div>
));
