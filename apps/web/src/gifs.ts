export interface Gif {
  src: string;
  width: number;
  height: number;
}

const gif = (id: string, width: number, height: number): Gif => ({
  src: `https://gifcept.com/${id}.gif`,
  width,
  height,
});

// The faces that go with it, on gifcept. With their sizes, so that nothing moves when one arrives.
const FIRST = gif('7mcIHhU8N', 220, 164);
const GIFS: readonly Gif[] = [
  FIRST,
  gif('bn2Wubk82', 400, 224),
  gif('s1kkAIB2E', 220, 220),
  gif('PTnVCKW6P', 480, 480),
  gif('mWoU7mFLU', 400, 400),
  gif('9lEQB5TVh', 720, 404),
  gif('cxSjcDs', 500, 250),
  gif('UlfnaN2', 342, 262),
  gif('2qYUDPO', 500, 234),
  gif('8GI71fI', 260, 260),
];

/** For the home page: another one each time. */
export const anyGif = (): Gif => GIFS[Math.floor(Math.random() * GIFS.length)] ?? FIRST;

/** Always the same one for a creation, so everyone who opens its link sees the same face. */
export const gifOf = (id: string): Gif => {
  let hash = 0;
  for (const char of id) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 1_000_003;
  }
  return GIFS[hash % GIFS.length] ?? FIRST;
};
