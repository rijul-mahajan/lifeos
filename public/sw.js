// Only here so notifications work on phones and open LifeOS when tapped. Caches nothing.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) =>
      windows[0] ? windows[0].focus() : self.clients.openWindow("/dashboard")),
  );
});
