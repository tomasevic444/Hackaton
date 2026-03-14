/**
 * Lightweight activity/notification creation.
 * Calls backend to log activity for the feed.
 */
export async function logActivity(attendeeId, type, message, relatedItemType = null, relatedItemId = null) {
  if (!attendeeId) return
  try {
    await fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        attendeeId,
        type,
        message,
        relatedItemType,
        relatedItemId,
      }),
    })
  } catch {
    // ignore
  }
}
