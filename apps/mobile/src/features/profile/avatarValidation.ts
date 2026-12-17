import { IMAGE_MIME_TYPES, LIMITS } from '@nu/shared';

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function inferImageMime(
  mimeType?: string | null,
  filename?: string | null,
  uri?: string,
): string {
  const raw = mimeType?.toLowerCase().split(';')[0]?.trim();
  if (raw === 'image/jpg') return 'image/jpeg';
  if (raw) return raw;
  const source = filename || uri || '';
  const ext = source.split('?')[0]?.split('.').pop()?.toLowerCase() ?? '';
  return EXT_TO_MIME[ext] ?? '';
}

export type AvatarValidationResult =
  { ok: true; mimeType: string; filename: string } | { ok: false; error: string };

export function validateAvatarAsset(input: {
  mimeType?: string | null;
  fileSize?: number | null;
  filename?: string | null;
  uri?: string;
}): AvatarValidationResult {
  const mimeType = inferImageMime(input.mimeType, input.filename, input.uri);
  if (!(IMAGE_MIME_TYPES as readonly string[]).includes(mimeType)) {
    return {
      ok: false,
      error: 'Unsupported image format. Please choose a JPG, PNG, or WebP photo.',
    };
  }
  if (input.fileSize != null && input.fileSize > LIMITS.IMAGE_MAX_BYTES) {
    const sizeMb = (input.fileSize / (1024 * 1024)).toFixed(1);
    const maxMb = Math.round(LIMITS.IMAGE_MAX_BYTES / (1024 * 1024));
    return {
      ok: false,
      error: `Photo is ${sizeMb} MB. Please choose an image ${maxMb} MB or smaller.`,
    };
  }
  const ext = MIME_TO_EXT[mimeType] ?? 'jpg';
  const rawName =
    input.filename?.trim() || input.uri?.split('/').pop()?.split('?')[0] || `avatar.${ext}`;
  const filename = rawName.includes('.') ? rawName : `${rawName}.${ext}`;
  return { ok: true, mimeType, filename };
}
