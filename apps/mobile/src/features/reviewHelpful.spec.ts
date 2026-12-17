import { createMockServer, memoryStorage, type MockResponse } from '../data/mockServer';

let now = new Date('2026-11-27T10:00:00.000Z');
let server = createMockServer({ storage: memoryStorage(), clock: () => now });

beforeEach(() => {
  now = new Date('2026-11-27T10:00:00.000Z');
  server = createMockServer({ storage: memoryStorage(), clock: () => now });
});

type Body = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function call(
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  o: { body?: unknown; token?: string } = {},
): Promise<MockResponse & { body: Body }> {
  const res = await server.handle({
    method,
    path,
    body: o.body,
    headers: o.token ? { Authorization: `Bearer ${o.token}` } : {},
  });
  return res as MockResponse & { body: Body };
}

const D = (n: number) => `d1000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

describe('photo reviews and helpful votes', () => {
  it('stores review photos on create and update, and supports helpful vote toggling', async () => {
    const login = await call('POST', '/auth/login', {
      body: { email: 'demo@nuengobgn.test', password: 'Password123!' },
    });
    const token = login.body.accessToken as string;

    // Create review with photos on destination 9
    const created = await call('POST', `/destinations/${D(9)}/reviews`, {
      token,
      body: {
        rating: 5,
        comment: 'Great museum exhibits',
        photos: ['https://picsum.photos/seed/lucy-1/800/600'],
      },
    });
    expect(created.status).toBe(201);
    expect(created.body.photos).toEqual(['https://picsum.photos/seed/lucy-1/800/600']);
    // Demo Traveler has a CONFIRMED booking, so verifiedStay is true
    expect(created.body.verifiedStay).toBe(true);

    // Publish review via dev endpoint and ensure voting on own review fails with 403
    await call('POST', `/__dev/reviews/${created.body.id}/publish`, { token });
    const selfVote = await call('POST', `/reviews/${created.body.id}/helpful`, { token });
    expect(selfVote.status).toBe(403);

    // Vote on another published review on Lalibela (seeded review 1 by user 3)
    const listBefore = await call('GET', `/destinations/${D(1)}/reviews`, { token });
    const seededRev = listBefore.body.items[0] as Body;
    const initialHelpful = seededRev.helpfulCount as number;
    expect(seededRev.viewerFoundHelpful).toBe(false);

    const voteOn = await call('POST', `/reviews/${seededRev.id}/helpful`, { token });
    expect(voteOn.status).toBe(200);
    expect(voteOn.body).toEqual({ helpfulCount: initialHelpful + 1, viewerFoundHelpful: true });

    const voteOff = await call('POST', `/reviews/${seededRev.id}/helpful`, { token });
    expect(voteOff.status).toBe(200);
    expect(voteOff.body).toEqual({ helpfulCount: initialHelpful, viewerFoundHelpful: false });
  });
});
