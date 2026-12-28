/** The browser can offer installation before React is ready, so it is caught by this early script. */
export const catchPrompt = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.nkPrompt=e;dispatchEvent(new Event("nkprompt"))})`;
