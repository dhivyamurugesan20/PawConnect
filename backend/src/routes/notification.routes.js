import { HttpError, sendJson } from '../lib/http.js';
import { formatNotification } from '../lib/formatters.js';

export function registerNotificationRoutes(router, { db, auth }) {
  router.get('/api/notifications', auth.requireAuth, async ({ user, res }) => {
    const [rows] = await db.execute(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC',
      [user.id]
    );
    const unreadCount = rows.filter((r) => !r.is_read).length;
    sendJson(res, 200, {
      notifications: rows.map(formatNotification),
      unreadCount,
    });
  });

  router.patch('/api/notifications/read-all', auth.requireAuth, async ({ user, res }) => {
    await db.execute('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [user.id]);
    sendJson(res, 200, { message: 'All notifications marked as read.' });
  });

  router.patch('/api/notifications/:id/read', auth.requireAuth, async ({ params, user, res }) => {
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new HttpError(400, 'Invalid notification ID.');
    }
    const [existingRows] = await db.execute(
      'SELECT id, user_id FROM notifications WHERE id = ?',
      [id]
    );
    const existing = existingRows[0];
    if (!existing) {
      throw new HttpError(404, 'Notification not found.');
    }
    if (existing.user_id !== user.id) {
      throw new HttpError(403, 'Access denied.');
    }
    await db.execute('UPDATE notifications SET is_read = 1 WHERE id = ?', [id]);
    const [updatedRows] = await db.execute('SELECT * FROM notifications WHERE id = ?', [id]);
    sendJson(res, 200, { notification: formatNotification(updatedRows[0]) });
  });
}
