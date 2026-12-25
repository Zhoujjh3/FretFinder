/**
 * What the app's audio is doing right now, so the backing track and the
 * microphone can make room for each other. Only read from audio code: changes
 * here don't re-render anything.
 */
export const audioActivity = {
  beatPlaying: false,
  micListening: false,
};
