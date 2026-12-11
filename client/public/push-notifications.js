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

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      const isActivelyUsed = windowClients.some((client) => client.focused || client.visibilityState === 'visible');
      if (isActivelyUsed) return null;

      return self.registration.showNotification(title, options);
    }),
  );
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
    const coreResponse = await fetch(new URL('api/core', self.registration.scope), {
      credentials: 'same-origin',
      headers: {
        'X-4gaBoards-Request': '1',
      },
    });
    if (!coreResponse.ok) {
      throw new Error(`Failed to fetch push configuration: ${coreResponse.status}`);
    }

    const { item: core } = await coreResponse.json();
    if (!core?.pushNotificationsPublicKey) {
      throw new Error('Push notifications are not configured');
    }

    const encodedKey = core.pushNotificationsPublicKey;
    const padding = '='.repeat((4 - (encodedKey.length % 4)) % 4);
    const base64 = (encodedKey + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawKey = self.atob(base64);
    const applicationServerKey = Uint8Array.from(rawKey, (character) => character.charCodeAt(0));
    const subscription =
      event.newSubscription ||
      (await self.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      }));

    const response = await fetch(new URL('api/notifications/push-subscription', self.registration.scope), {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-4gaBoards-Request': '1',
      },
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        previousEndpoint: oldSubscription?.endpoint,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to renew push subscription: ${response.status}`);
    }
  };

  event.waitUntil(renewSubscription());
});
