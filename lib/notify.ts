"use client";

import { external } from "./external";
import { handlesSound, play, type Sound } from "./sound";

type Permission = NotificationPermission | "unsupported";

const read = (): Permission =>
  typeof Notification === "undefined" || !isSecureContext ? "unsupported" : Notification.permission;

/** Whether this browser may show LifeOS notifications. Set by `prepareNotifications`. */
export const permission = external<Permission>("default");

// Phones only allow notifications through a service worker.
const register = () => navigator.serviceWorker?.register("/sw.js").catch(() => {});

export function prepareNotifications() {
  permission.set(read());
  if (read() === "granted") register();
}

// INTEGRATION POINT: push notifications. A browser can't wake a closed page by itself. That takes a
// server that knows the reminders and sends Web Push to public/sw.js (add a "push" listener there).

/** Must be called from a click; browsers ignore the request otherwise. */
export async function allowNotifications() {
  await Notification.requestPermission();
  prepareNotifications();
}

/** Plays a sound, and shows a notification where that's allowed. `tag` makes a second open tab replace the notification instead of repeating it. */
export async function notify(title: string, body: string, tag: string, sound: Sound = "notify") {
  play(sound);
  if (read() !== "granted") return;
  // Never two sounds at once, and none from the device when LifeOS is muted.
  const options = { body, tag, icon: "/icon.svg", silent: handlesSound() };
  try {
    const worker = await navigator.serviceWorker?.getRegistration();
    if (worker) await worker.showNotification(title, options);
    else new Notification(title, options);
  } catch {} // The message is also shown inside the app.
}
