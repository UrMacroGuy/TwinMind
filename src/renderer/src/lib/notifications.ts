/**
 * Lightweight browser Notification API wrapper.
 * Works in both the Electron renderer and the Cloudflare Pages web app.
 */

export function notificationsSupported(): boolean {
  return 'Notification' in window
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  if (!notificationsSupported()) return 'unsupported'
  return Notification.permission
}

export function canNotify(): boolean {
  return notificationsSupported() && Notification.permission === 'granted'
}

/**
 * Request notification permission from the user.
 * Returns true if permission is granted.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!notificationsSupported()) return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  try {
    const result = await Notification.requestPermission()
    return result === 'granted'
  } catch {
    return false
  }
}

/**
 * Fire a notification. No-ops silently if permission isn't granted.
 */
export function sendNotification(title: string, body: string, tag?: string): void {
  if (!canNotify()) return
  try {
    new Notification(title, {
      body,
      tag: tag ?? title,  // dedup: same-tag notifications replace each other
      // icon is omitted — works without it and avoids path issues across envs
    })
  } catch {
    // Some browsers block notifications in certain contexts — fail silently
  }
}
