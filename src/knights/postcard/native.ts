// src/knights/postcard/native.ts — the phone's own share sheet, in the iPhone and Android apps. Only ever loaded by
// the import in send.ts, which the website's build leaves out along with this file.
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

/** Waits here while the sheet is up. The phone may clear it, which is fine once it is sent. */
const DIR = 'brackenford-postcards';

const base64 = (picture: Blob): Promise<string> => new Promise((done, failed) => {
  const reader = new FileReader();
  reader.onload = () => done(String(reader.result).replace(/^[^,]*,/, ''));
  reader.onerror = () => failed(reader.error ?? new Error('unreadable picture'));
  reader.readAsDataURL(picture);
});

/** True when it was shared, false when the player changed their mind. */
export async function shareNatively(name: string, picture: Blob): Promise<boolean> {
  // Android's sheet can close before the app it chose has read the picture, so the last ones are cleared now and not after.
  await Filesystem.rmdir({ path: DIR, directory: Directory.Cache, recursive: true }).catch(() => {});
  const { uri } = await Filesystem.writeFile({ path: `${DIR}/${name}`, directory: Directory.Cache, data: await base64(picture), recursive: true });
  try { await Share.share({ files: [uri] }); return true; }
  catch (err) { if (/cancel/i.test(err instanceof Error ? err.message : String(err))) return false; throw err; }
}
