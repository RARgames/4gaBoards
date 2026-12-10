import Config from '../constants/Config';

const waitForActivation = (worker) =>
  new Promise((resolve, reject) => {
    let timeout;
    const handleStateChange = () => {
      if (worker.state === 'activated' || worker.state === 'redundant') {
        clearTimeout(timeout);
        worker.removeEventListener('statechange', handleStateChange);
        if (worker.state === 'activated') {
          resolve();
        } else {
          reject(new Error('The updated service worker became redundant'));
        }
      }
    };

    timeout = setTimeout(() => {
      worker.removeEventListener('statechange', handleStateChange);
      reject(new Error('Timed out waiting for the updated service worker'));
    }, 60 * 1000);
    worker.addEventListener('statechange', handleStateChange);
    handleStateChange();
  });

const checkForAppUpdate = async (signal) => {
  const options = { cache: 'no-store' };
  if (signal) {
    options.signal = signal;
  }
  const response = await fetch(`${Config.BASE_PATH}/asset-manifest.json`, options);
  if (!response.ok) {
    throw new Error(`Failed to check for an app update: HTTP ${response.status}`);
  }

  const manifest = await response.json();
  if (!manifest.files || typeof manifest.files['main.js'] !== 'string' || !Array.isArray(manifest.entrypoints) || manifest.entrypoints.some((entry) => typeof entry !== 'string')) {
    throw new Error('Invalid app asset manifest');
  }

  const loadedAssets = Array.from(document.querySelectorAll('script[src], link[rel="stylesheet"][href]'), (element) => new URL(element.src || element.href).pathname.split('/').pop());
  const entrypoints = manifest.entrypoints.filter((entry) => /\.(js|css)$/.test(entry));
  if (entrypoints.length === 0) {
    throw new Error('Invalid app asset manifest: no entrypoints');
  }
  const hasUpdate = entrypoints.some((entry) => !loadedAssets.includes(new URL(entry, window.location.href).pathname.split('/').pop()));

  if (hasUpdate && 'serviceWorker' in navigator) {
    const registration = await navigator.serviceWorker.getRegistration(`${Config.BASE_PATH}/`);
    if (registration) {
      await registration.update();
      const worker = registration.installing || registration.waiting;
      if (worker) {
        await waitForActivation(worker);
      }
    }
  }

  return hasUpdate;
};

export const checkForStartupUpdate = async () => {
  const controller = new window.AbortController();
  const reloadKey = `4ga-boards:update-reload:${Config.BASE_PATH}`;
  let timeout;

  try {
    const hasUpdate = await Promise.race([
      checkForAppUpdate(controller.signal),
      new Promise((resolve, reject) => {
        timeout = setTimeout(() => {
          controller.abort();
          reject(new Error('Timed out checking for an app update during startup'));
        }, 3000);
      }),
    ]);

    if (hasUpdate && !window.sessionStorage.getItem(reloadKey)) {
      window.sessionStorage.setItem(reloadKey, 'true');
      return true;
    }

    window.sessionStorage.removeItem(reloadKey);
    return false;
  } catch (error) {
    console.warn('Unable to check for an app update during startup:', error); // eslint-disable-line no-console
    return false;
  } finally {
    clearTimeout(timeout);
  }
};

export default checkForAppUpdate;
