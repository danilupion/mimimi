declare module '@echogarden/espeak-ng-emscripten' {
  export interface Espeak {
    set_voice: (voice: string) => number;
    synthesize_ipa: (text: string) => { ipa: string };
  }
  const initialize: () => Promise<{ eSpeakNGWorker: new () => Espeak }>;
  export default initialize;
}
