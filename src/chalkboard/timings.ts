import { msToFrame } from "../hielo/theme";

/** Absolute frames for public/chalkboard.mp3, from the whisper.cpp timestamps in transcript.ts. */
export const A = {
  // 1. "Nails on a chalkboard. Ugh, just reading that makes you cringe, right?"
  nails: 0,
  ugh: msToFrame(2680),
  cringe: msToFrame(4830),
  // 2. "But why does this one sound feel so painful?"
  why: msToFrame(6120),
  painful: msToFrame(8430),
  // 3. "It's packed with super high tones, between 2 and 5,000 hertz."
  packed: msToFrame(9260),
  high: msToFrame(10690),
  between: msToFrame(11420),
  hertz: msToFrame(13500),
  // 4. "And that's exactly where your ear canal works like an amplifier, making those tones extra loud."
  ear: msToFrame(13920),
  canal: msToFrame(15310),
  amplifier: msToFrame(16630),
  loud: msToFrame(18430),
  // 5. "Then your brain's alarm center, the amygdala, jumps in and treats the sound like danger."
  brain: msToFrame(19340),
  alarm: msToFrame(20230),
  amygdala: msToFrame(21230),
  danger: msToFrame(23830),
  // 6. "So that shiver down your spine? That's your brain hitting the panic button."
  shiver: msToFrame(24540),
  brainPanic: msToFrame(27230),
  hitting: msToFrame(27500),
  panic: msToFrame(28040),
};

/** The final text says the words, so captions hide from "brain hitting the panic button". */
export const FINAL_TEXT = [A.brainPanic, 99999] as const;

/** Screen shakes: [absolute frame, strength in px]. Light shaking during the scrape. */
export const IMPACTS: [number, number][] = [
  [0, 10],
  [8, 8],
  [16, 6],
  [A.ugh, 8],
  [A.danger, 14],
  [A.hitting, 24],
];
