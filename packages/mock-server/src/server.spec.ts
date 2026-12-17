import fs from 'fs';
import os from 'os';
import path from 'path';
import { createSharedMockApp, readUploadedImage } from './index';

let tmpDir = '';

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nu-mock-test-'));
});

afterEach(() => {
  if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('shared mock server (live web ↔ mobile sync + file uploads)', () => {
  it('uploads an image in Web Admin, publishes a draft destination, and serves it to Mobile with LAN origin', () => {
    const app = createSharedMockApp({ dataDir: tmpDir, persist: true });

    // 1x1 valid PNG pixel
    const pngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

    // Upload from Web Admin on localhost
    const upload = app.handle({
      method: 'POST',
      path: '/api/v1/admin/uploads',
      origin: 'http://localhost:3000',
      body: { filename: 'sof-omar-interior.png', mimeType: 'image/png', dataBase64: pngBase64 },
    });
    expect(upload.status).toBe(201);
    const uploaded = upload.body as { filename: string; url: string };
    expect(uploaded.url).toMatch(/^http:\/\/localhost:3000\/uploads\/sof-omar-interior-/);
    expect(readUploadedImage(app.uploadsDir, uploaded.filename)?.contentType).toBe('image/png');

    // Find draft Sof Omar Caves in Admin state
    const state1 = app.handle({
      method: 'GET',
      path: '/api/v1/admin/state',
      origin: 'http://localhost:3000',
    }).body as {
      destinations: Array<{
        id: string;
        slug: string;
        images: Array<{ id: string; url: string; caption: string; isCover: boolean }>;
      }>;
    };
    const sof = state1.destinations.find((d) => d.slug === 'sof-omar-caves')!;
    expect(sof).toBeTruthy();

    // Update Sof Omar with uploaded image + missing checklist fields
    const saveRes = app.handle({
      method: 'POST',
      path: '/api/v1/admin/destinations',
      origin: 'http://localhost:3000',
      body: {
        ...sof,
        images: [
          { id: 'img-uploaded', url: uploaded.url, caption: 'Uploaded cave photo', isCover: true },
          ...sof.images.map((im) => ({ ...im, isCover: false })),
        ],
        openingHoursNote: 'Daily 08:00-17:00',
        entryFeeNote: 'Local guide fee applies',
        advisoryNote: 'Bring a headlamp and water shoes.',
      },
    });
    expect(saveRes.status).toBe(200);

    // Publish Sof Omar Caves
    const pubRes = app.handle({
      method: 'PATCH',
      path: `/api/v1/admin/destinations/${sof.id}/status`,
      origin: 'http://localhost:3000',
      body: { status: 'PUBLISHED' },
    });
    expect(pubRes.status).toBe(200);

    // Mobile on LAN fetches destinations -> Sof Omar is now live AND coverImageUrl uses the LAN origin!
    const mobileList = app.handle({
      method: 'GET',
      path: '/api/v1/destinations',
      query: { limit: 50 },
      origin: 'http://192.168.1.50:3000',
    });
    expect(mobileList.status).toBe(200);
    const items = (mobileList.body as { items: Array<{ slug: string; coverImageUrl: string }> })
      .items;
    const mobileSof = items.find((d) => d.slug === 'sof-omar-caves');
    expect(mobileSof).toBeTruthy();
    expect(mobileSof!.coverImageUrl).toBe(`http://192.168.1.50:3000/uploads/${uploaded.filename}`);
  });

  it('syncs traveler booking requests and review moderation live between Mobile and Web Admin', () => {
    const app = createSharedMockApp({ dataDir: tmpDir, persist: true });

    // Mobile logs in as Demo Traveler
    const loginRes = app.handle({
      method: 'POST',
      path: '/api/v1/auth/login',
      body: { email: 'demo@nuengobgn.test', password: 'Password123!' },
    });
    expect(loginRes.status).toBe(200);
    const token = (loginRes.body as { accessToken: string }).accessToken;

    // Mobile submits a booking for service 2 (Tana Shore Hotel)
    const futureStart = new Date(Date.now() + 25 * 86_400_000).toISOString().slice(0, 10);
    const futureEnd = new Date(Date.now() + 27 * 86_400_000).toISOString().slice(0, 10);
    const createBooking = app.handle({
      method: 'POST',
      path: '/api/v1/bookings',
      headers: { Authorization: `Bearer ${token}`, 'Idempotency-Key': 'sync-test-1' },
      body: {
        serviceId: 'e1000000-0000-4000-8000-000000000002',
        startDate: futureStart,
        endDate: futureEnd,
        guestCount: 2,
        contactName: 'Demo Traveler',
        contactPhone: '+251911234567',
      },
    });
    expect(createBooking.status).toBe(201);
    const bookingId = (createBooking.body as { id: string }).id;

    // Web Admin confirms the booking
    const decide = app.handle({
      method: 'POST',
      path: `/api/v1/admin/bookings/${bookingId}/decide`,
      body: {
        toStatus: 'CONFIRMED',
        adminNote: 'Room reserved at lakeside wing.',
        shareWithUser: true,
      },
    });
    expect(decide.status).toBe(200);

    // Mobile immediately sees CONFIRMED + adminNote
    const mobileBooking = app.handle({
      method: 'GET',
      path: `/api/v1/bookings/${bookingId}`,
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(mobileBooking.status).toBe(200);
    expect((mobileBooking.body as { status: string; adminNote: string }).status).toBe('CONFIRMED');
    expect((mobileBooking.body as { adminNote: string }).adminNote).toBe(
      'Room reserved at lakeside wing.',
    );

    // Mobile writes a review on destination 10 (Lake Langano)
    const createReview = app.handle({
      method: 'POST',
      path: '/api/v1/destinations/d1000000-0000-4000-8000-000000000010/reviews',
      headers: { Authorization: `Bearer ${token}` },
      body: { rating: 5, comment: 'Lovely sunset by the lake.' },
    });
    expect(createReview.status).toBe(201);
    const reviewId = (createReview.body as { id: string }).id;

    // Web Admin publishes the review -> Mobile sees rating updated
    const mod = app.handle({
      method: 'POST',
      path: `/api/v1/admin/reviews/${reviewId}/moderate`,
      body: { nextStatus: 'PUBLISHED' },
    });
    expect(mod.status).toBe(200);
    const destAfter = app.handle({
      method: 'GET',
      path: '/api/v1/destinations/d1000000-0000-4000-8000-000000000010',
    }).body as { avgRating: number; reviewCount: number };
    expect(destAfter.reviewCount).toBe(1);
    expect(destAfter.avgRating).toBe(5);
  });
});
