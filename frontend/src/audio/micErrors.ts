export type MicErrorKind = 'unsupported' | 'denied' | 'no-microphone' | 'failed' | 'disconnected';

export const MIC_ERROR_MESSAGES: Record<MicErrorKind, string> = {
  unsupported:
    "This browser can't use the microphone here. Open the page on localhost or HTTPS in an up-to-date browser.",
  denied:
    "Microphone access was blocked. Allow it for this site in your browser, and check your computer's microphone privacy settings, then try again.",
  'no-microphone': 'No microphone was found. Connect one, then try again.',
  failed: "The microphone couldn't be started. Close other apps that may be using it, then try again.",
  disconnected: 'The microphone was disconnected. Reconnect it, then try again.',
};

export class MicError extends Error {
  readonly kind: MicErrorKind;

  constructor(kind: MicErrorKind) {
    super(`Microphone error: ${kind}`);
    this.kind = kind;
  }
}
