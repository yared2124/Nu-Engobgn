import http from 'http';
import os from 'os';
import path from 'path';
import { LIMITS } from '@nu/shared';
import {
  createSharedMockApp,
  parseMultipartImage,
  readUploadedImage,
  resolveUploadUrls,
  saveUploadedImage,
} from './index';
import { HttpError, type MockRequest } from './helpers';

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? '0.0.0.0';
const dataDir = path.resolve(__dirname, '../.mock-data');
const app = createSharedMockApp({ dataDir, persist: true });

function setCors(res: http.ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, Idempotency-Key, X-App-Version, X-Admin-Id',
  );
}

function readRawBody(req: http.IncomingMessage, maxBytes: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function getLanIps(): string[] {
  const ips: string[] = [];
  for (const ifaces of Object.values(os.networkInterfaces())) {
    for (const iface of ifaces ?? []) {
      if (iface.family === 'IPv4' && !iface.internal) ips.push(iface.address);
    }
  }
  return ips;
}

const server = http.createServer(async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const hostHeader = req.headers.host ?? `localhost:${PORT}`;
  const origin = `http://${hostHeader}`;
  const url = new URL(req.url ?? '/', origin);

  // Serve uploaded static images: GET /uploads/<filename>
  if (req.method === 'GET' && url.pathname.startsWith('/uploads/')) {
    const filename = decodeURIComponent(url.pathname.slice('/uploads/'.length));
    const file = readUploadedImage(app.uploadsDir, filename);
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Image not found.' } }));
      return;
    }
    res.writeHead(200, {
      'Content-Type': file.contentType,
      'Content-Length': file.data.length,
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
    res.end(file.data);
    return;
  }

  // Handle multipart image upload directly: POST /api/v1/admin/uploads or POST /api/v1/users/me/avatar
  const contentType = req.headers['content-type'] ?? '';
  const cleanPathname = url.pathname.replace(/\/+$/, '');
  if (
    req.method === 'POST' &&
    (cleanPathname === '/api/v1/admin/uploads' || cleanPathname === '/api/v1/users/me/avatar') &&
    contentType.toLowerCase().startsWith('multipart/form-data')
  ) {
    try {
      const headers: Record<string, string> = {};
      for (const [k, v] of Object.entries(req.headers)) {
        if (typeof v === 'string') headers[k] = v;
      }

      if (cleanPathname === '/api/v1/users/me/avatar') {
        const authCheck = app.handle({ method: 'GET', path: '/api/v1/users/me', headers, origin });
        if (authCheck.status !== 200) {
          res.writeHead(authCheck.status, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(authCheck.body));
          return;
        }
      }

      const raw = await readRawBody(req, LIMITS.IMAGE_MAX_BYTES + 1024 * 1024);
      const parsed = parseMultipartImage(raw, contentType);
      if (!parsed) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            error: {
              code: 'VALIDATION_FAILED',
              message: 'No image file found in multipart upload.',
            },
          }),
        );
        return;
      }
      const saved = saveUploadedImage(
        app.uploadsDir,
        parsed.buffer,
        parsed.mimeType,
        parsed.filename,
      );
      if (cleanPathname === '/api/v1/users/me/avatar') {
        const updated = app.handle({
          method: 'PATCH',
          path: '/api/v1/users/me',
          body: { imageUrl: saved.relativeUrl },
          headers,
          origin,
        });
        res.writeHead(updated.status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(updated.body));
        return;
      }

      const payload = resolveUploadUrls(
        {
          filename: saved.filename,
          url: saved.relativeUrl,
          size: saved.size,
          mimeType: saved.mimeType,
        },
        origin,
      );
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(payload));
    } catch (err) {
      if (err instanceof HttpError) {
        res.writeHead(err.status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { code: err.code, message: err.message } }));
      } else if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            error: { code: 'UPLOAD_TOO_LARGE', message: 'Image exceeds the 5 MB limit.' },
          }),
        );
      } else {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: 'Upload failed.' } }));
      }
    }
    return;
  }

  // Standard JSON REST API
  try {
    const raw = await readRawBody(req, LIMITS.IMAGE_MAX_BYTES * 2);
    let body: unknown = undefined;
    if (raw.length > 0) {
      try {
        body = JSON.parse(raw.toString('utf8'));
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            error: { code: 'VALIDATION_FAILED', message: 'Invalid JSON request body.' },
          }),
        );
        return;
      }
    }

    const query: Record<string, string> = {};
    url.searchParams.forEach((v, k) => {
      query[k] = v;
    });

    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === 'string') headers[k] = v;
    }

    const result = app.handle({
      method: (req.method ?? 'GET').toUpperCase() as MockRequest['method'],
      path: url.pathname,
      query,
      body,
      headers,
      origin,
    });

    if (result.status === 204) {
      res.writeHead(204);
      res.end();
      return;
    }
    res.writeHead(result.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result.body));
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        error: {
          code: 'INTERNAL_ERROR',
          message: err instanceof Error ? err.message : 'Unexpected server error.',
        },
      }),
    );
  }
});

server.listen(PORT, HOST, () => {
  console.log(`\nNu Engobgn Shared Mock Server running:`);
  console.log(`  Local:  http://localhost:${PORT}/api/v1/health`);
  for (const ip of getLanIps()) {
    console.log(`  LAN:    http://${ip}:${PORT}/api/v1/health`);
  }
  console.log(`  DB:     ${app.dbPath}`);
  console.log(`  Files:  ${app.uploadsDir}\n`);
});
