const urlBase64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from(rawData, (character) => character.charCodeAt(0));
};

export const isPushNotificationSupported = () =>
  process.env.NODE_ENV === 'production' &&
  typeof window !== 'undefined' &&
  typeof navigator !== 'undefined' &&
  window.isSecureContext &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

const getPushNotificationsSubscription = async () => {
  if (!isPushNotificationSupported()) return null;

  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
};

export const getPushNotificationsSubscriptionData = async () => (await getPushNotificationsSubscription())?.toJSON() || null;

export const getPushNotificationsEndpoint = async () => (await getPushNotificationsSubscription())?.endpoint || null;

export const getPushNotificationsPromptKey = (userId) => `push_notifications_prompted:${userId}`;

export const subscribeToPushNotifications = async (publicKey) => {
  if (!isPushNotificationSupported() || window.Notification.permission === 'denied') {
    throw new Error('Push notifications are unavailable or permission was denied');
  }

  const permission = window.Notification.permission === 'granted' ? 'granted' : await window.Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Browser notification permission was not granted');
  }

  const registration = await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  const subscription =
    existing ||
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    }));

  return subscription.toJSON();
};

export const unsubscribeFromPushNotifications = async () => {
  if (!isPushNotificationSupported()) return null;

  const subscription = await getPushNotificationsSubscription();
  if (!subscription) return null;

  const { endpoint } = subscription;
  await subscription.unsubscribe();
  return endpoint;
};
