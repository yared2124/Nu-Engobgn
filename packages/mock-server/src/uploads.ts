import fs from 'fs';
import path from 'path';
import { ErrorCode, IMAGE_MIME_TYPES, LIMITS } from '@nu/shared';
import { HttpError, uuid } from './helpers';

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const EXT_TO_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export function saveUploadedImage(
  uploadsDir: string,
  buffer: Buffer,
  mimeType: string,
  originalName?: string,
): { filename: string; relativeUrl: string; size: number; mimeType: string } {
  const cleanMime = mimeType.toLowerCase().split(';')[0]!.trim();
  if (!(IMAGE_MIME_TYPES as readonly string[]).includes(cleanMime)) {
    throw new HttpError(
      400,
      ErrorCode.UPLOAD_INVALID_TYPE,
      `Unsupported image type "${cleanMime}". Allowed: JPEG, PNG, WebP.`,
    );
  }
  if (buffer.length === 0) {
    throw new HttpError(400, ErrorCode.VALIDATION_FAILED, 'Uploaded file is empty.');
  }
  if (buffer.length > LIMITS.IMAGE_MAX_BYTES) {
    throw new HttpError(
      413,
      ErrorCode.UPLOAD_TOO_LARGE,
      `Image exceeds the ${Math.round(LIMITS.IMAGE_MAX_BYTES / (1024 * 1024))} MB limit.`,
    );
  }
  fs.mkdirSync(uploadsDir, { recursive: true });
  const ext = MIME_TO_EXT[cleanMime] ?? '.jpg';
  const safeBase = (originalName ?? 'upload')
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 32);
  const filename = `${safeBase || 'image'}-${uuid().slice(0, 8)}${ext}`;
  fs.writeFileSync(path.join(uploadsDir, filename), buffer);
  return {
    filename,
    relativeUrl: `/uploads/${filename}`,
    size: buffer.length,
    mimeType: cleanMime,
  };
}

export function readUploadedImage(
  uploadsDir: string,
  filename: string,
): { data: Buffer; contentType: string } | null {
  const safeName = path.basename(filename);
  if (safeName !== filename || safeName.includes('..')) return null;
  const fullPath = path.join(uploadsDir, safeName);
  if (!fs.existsSync(fullPath)) return null;
  const ext = path.extname(safeName).toLowerCase();
  return {
    data: fs.readFileSync(fullPath),
    contentType: EXT_TO_MIME[ext] ?? 'application/octet-stream',
  };
}

/** Converts any stored http://<host>/uploads/... back to canonical /uploads/... before persisting. */
export function normalizeUploadUrl(url: string): string {
  const match = /^https?:\/\/[^/]+(\/uploads\/[^?#]+)$/.exec(url.trim());
  return match ? match[1]! : url.trim();
}

/** Recursively rewrites relative '/uploads/...' strings to '<origin>/uploads/...' for the caller's host. */
export function resolveUploadUrls<T>(value: T, origin: string): T {
  if (!origin) return value;
  const cleanOrigin = origin.replace(/\/+$/, '');
  const walk = (node: unknown): unknown => {
    if (typeof node === 'string') {
      return node.startsWith('/uploads/') ? `${cleanOrigin}${node}` : node;
    }
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        out[k] = walk(v);
      }
      return out;
    }
    return node;
  };
  return walk(value) as T;
}

/** Minimal zero-dependency multipart/form-data parser for single image upload ('file' field). */
export function parseMultipartImage(
  body: Buffer,
  contentTypeHeader: string,
): { buffer: Buffer; mimeType: string; filename: string } | null {
  const boundaryMatch = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentTypeHeader);
  if (!boundaryMatch) return null;
  const boundary = `--${boundaryMatch[1] ?? boundaryMatch[2]}`;
  const boundaryBuf = Buffer.from(boundary);

  let pos = body.indexOf(boundaryBuf);
  while (pos !== -1) {
    const partStart = pos + boundaryBuf.length;
    // Check end marker '--'
    if (body.subarray(partStart, partStart + 2).toString() === '--') break;
    const headerStart = partStart + 2; // skip \r\n
    const headerEnd = body.indexOf(Buffer.from('\r\n\r\n'), headerStart);
    if (headerEnd === -1) break;
    const headersText = body.subarray(headerStart, headerEnd).toString('utf8');
    const dataStart = headerEnd + 4;
    const nextBoundary = body.indexOf(boundaryBuf, dataStart);
    if (nextBoundary === -1) break;
    const dataEnd = nextBoundary - 2; // strip trailing \r\n

    if (/filename=/i.test(headersText)) {
      const nameMatch = /filename="([^"]*)"/i.exec(headersText);
      const mimeMatch = /content-type:\s*([^\r\n]+)/i.exec(headersText);
      return {
        buffer: body.subarray(dataStart, dataEnd),
        mimeType: mimeMatch?.[1]?.trim() ?? 'application/octet-stream',
        filename: nameMatch?.[1] ?? 'upload.jpg',
      };
    }
    pos = nextBoundary;
  }
  return null;
}
