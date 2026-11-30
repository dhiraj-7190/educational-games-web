import { hashString } from './rng';

/** Stable file name for a narration line. */
export const voiceFile = (text: string) => `${hashString(text.trim()).toString(36)}.mp3`;
