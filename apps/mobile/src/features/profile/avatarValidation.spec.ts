import { LIMITS } from '@nu/shared';
import { validateAvatarAsset } from './avatarValidation';

describe('validateAvatarAsset', () => {
  it('accepts JPEG, PNG, and WebP images up to 5 MB', () => {
    expect(
      validateAvatarAsset({
        mimeType: 'image/jpeg',
        fileSize: LIMITS.IMAGE_MAX_BYTES,
        filename: 'me.jpg',
      }),
    ).toEqual({
      ok: true,
      mimeType: 'image/jpeg',
      filename: 'me.jpg',
    });
    expect(
      validateAvatarAsset({
        mimeType: 'image/png',
        fileSize: 1024 * 500,
        uri: 'file:///tmp/photo.png',
      }),
    ).toEqual({
      ok: true,
      mimeType: 'image/png',
      filename: 'photo.png',
    });
    expect(
      validateAvatarAsset({ fileSize: 2 * 1024 * 1024, uri: 'file:///tmp/avatar.webp' }),
    ).toEqual({
      ok: true,
      mimeType: 'image/webp',
      filename: 'avatar.webp',
    });
  });

  it('rejects images larger than 5 MB', () => {
    const res = validateAvatarAsset({
      mimeType: 'image/jpeg',
      fileSize: LIMITS.IMAGE_MAX_BYTES + 1,
      filename: 'big.jpg',
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain('5 MB');
  });

  it('rejects unsupported file types', () => {
    const res = validateAvatarAsset({
      mimeType: 'image/gif',
      fileSize: 100_000,
      filename: 'anim.gif',
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain('JPG, PNG, or WebP');
  });
});
