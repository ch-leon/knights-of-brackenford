// src/knights/postcard/send.ts — how a postcard leaves the game: the share sheet of the phone or the browser where
// there is one, and a saved picture where there isn't. Nothing is uploaded anywhere.
import { APP_PLATFORM } from '../../platform';

declare const __NRL_PLATFORM__: string | undefined;
/** Written on the raw define so the build folds it: the website carries none of native.ts. */
const NATIVE: boolean = typeof __NRL_PLATFORM__ !== 'undefined' && __NRL_PLATFORM__ !== 'web';

export type Sent = 'shared' | 'saved' | 'cancelled' | 'failed';
export interface Post { /** Opens a share sheet, if this device has one. */ share?: (picture: File) => Promise<Sent>; /** Puts it with the player's downloads. The apps can't: their sheet has its own way to save. */ save?: (picture: File) => Sent }

const shareInApp = async (picture: File): Promise<boolean> => (NATIVE ? (await import('./native')).shareNatively(picture.name, picture) : Promise.reject(new Error('not an app')));

async function outcome(share: () => Promise<boolean>): Promise<Sent> {
  try { return (await share()) ? 'shared' : 'cancelled'; }
  catch (err) {
    // How a browser says the player closed the sheet.
    if (err instanceof Error && err.name === 'AbortError') return 'cancelled';
    console.warn('postcard not shared', err);
    return 'failed';
  }
}

function save(picture: File): Sent {
  const url = URL.createObjectURL(picture), a = document.createElement('a');
  a.href = url; a.download = picture.name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'saved';
}

/** What this device can do with one. `nav` is the browser's, for tests. */
export function postFor(picture: File, nav: Pick<Navigator, 'canShare' | 'share'> = navigator, native = APP_PLATFORM !== 'web'): Post {
  if (native) return { share: (p) => outcome(() => shareInApp(p)) };
  // Some browsers can share a link but not a picture, so ask about this very one.
  const can = typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files: [picture] });
  return { save, ...(can ? { share: (p) => outcome(async () => { await nav.share({ files: [p] }); return true; }) } : {}) };
}
