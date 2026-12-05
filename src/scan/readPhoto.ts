// Reads a photo task's picture on the iPhone (1.2, №9) and returns what to suggest, or null.
// Quiet by design: no module (web stand, old build), a demo photo, an unreadable file or any
// error → null, and the task sheet simply shows no chips. Results are kept per photo.
import { SnapdoVision } from '../../modules/snapdo-vision';
import type { Lang } from '../i18n';
import { suggest, visionLanguages, type ScanSuggestion } from '../model/scan';
import type { Media } from '../model/types';
import { mediaFileUri } from '../storage/media';

const seen = new Map<string, ScanSuggestion | null>();

export async function readPhoto(media: Media | null | undefined, lang: Lang): Promise<ScanSuggestion | null> {
  if (!media || media.kind !== 'image' || !SnapdoVision) return null;
  const path = mediaFileUri(media.uri);
  if (!path) return null;
  if (seen.has(media.uri)) return seen.get(media.uri) ?? null;
  try {
    const found = suggest(await SnapdoVision.read(path, visionLanguages(lang)), new Date(), lang);
    seen.set(media.uri, found);
    return found;
  } catch {
    seen.set(media.uri, null);
    return null;
  }
}
