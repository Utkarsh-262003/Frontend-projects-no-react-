/** Open the global "Ask Punch" assistant from anywhere, optionally sending a first message. */
export const ASSISTANT_EVENT = "punch:assistant";

export function openAssistant(message?: string): void {
  window.dispatchEvent(new CustomEvent<string | undefined>(ASSISTANT_EVENT, { detail: message }));
}
