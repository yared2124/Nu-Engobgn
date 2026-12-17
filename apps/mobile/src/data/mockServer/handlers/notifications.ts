import { noContent, ok, type Router } from '../router';
import { toNotification } from '../mappers';
import { notFound } from '../errors';
import { pageOf } from '../util';

export function notificationRoutes(r: Router) {
  r.get('/notifications', (ctx) => {
    const uid = ctx.userId();
    const rows = ctx.db.notifications
      .filter((n) => n.userId === uid && (ctx.query.unread !== 'true' || !n.readAt))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return ok(pageOf(rows.map(toNotification), ctx.query));
  });
  r.get('/notifications/unread-count', (ctx) =>
    ok({
      count: ctx.db.notifications.filter((n) => n.userId === ctx.userId() && !n.readAt).length,
    }),
  );
  r.post('/notifications/read-all', (ctx) => {
    const uid = ctx.userId();
    for (const n of ctx.db.notifications)
      if (n.userId === uid && !n.readAt) n.readAt = ctx.now.toISOString();
    return noContent();
  });
  r.patch('/notifications/:id/read', (ctx) => {
    const n = ctx.db.notifications.find((x) => x.id === ctx.params.id && x.userId === ctx.userId());
    if (!n) throw notFound('We could not find that notification.');
    n.readAt ??= ctx.now.toISOString();
    return ok(toNotification(n));
  });
}
