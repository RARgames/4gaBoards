self.addEventListener('push', (event) => {
  let data = {};

  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      data = {
        title: '4ga Boards',
        body: event.data.text(),
      };
    }
  }

  const title = data.title || '4ga Boards';
  const options = {
    body: data.body || 'You have a new notification',
    icon: data.icon,
    badge: data.badge,
    tag: data.tag,
    data: {
      url: data.url,
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = new URL(event.notification.data?.url || '/', self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      const matchingClient = windowClients.find((client) => client.url === targetUrl);
      if (matchingClient) {
        return matchingClient.focus();
      }

      return self.clients.openWindow(targetUrl);
    }),
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  const renewSubscription = async () => {
    const oldSubscription = event.oldSubscription;
    const subscription =
      event.newSubscription ||
      (await self.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: oldSubscription?.options.applicationServerKey,
      }));

    const response = await fetch(new URL('api/notifications/push-subscription', self.registration.scope), {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-4gaBoards-Request': '1',
      },
      body: JSON.stringify({
        previousEndpoint: oldSubscription?.endpoint,
        subscription: subscription.toJSON(),
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to renew push subscription: ${response.status}`);
    }
  };

  event.waitUntil(renewSubscription());
});
