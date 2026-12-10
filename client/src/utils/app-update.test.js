/* global afterEach, beforeEach, jest */

import checkForAppUpdate, { checkForStartupUpdate } from './app-update';

jest.mock('../constants/Config', () => ({ BASE_PATH: '/boards' }));

describe('checkForAppUpdate', () => {
  const manifest = {
    files: { 'main.js': '/static/js/main.old.js' },
    entrypoints: ['static/js/runtime.old.js', 'static/js/main.old.js', 'static/css/styles.old.css'],
  };

  beforeEach(() => {
    document.head.innerHTML = '<script src="/boards/static/js/runtime.old.js"></script><script src="/boards/static/js/main.old.js"></script><link rel="stylesheet" href="/boards/static/css/styles.old.css">';
    window.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => manifest });
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: undefined });
    delete navigator.serviceWorker;
  });

  afterEach(() => {
    document.head.innerHTML = '';
    delete window.fetch;
    delete navigator.serviceWorker;
    window.sessionStorage.clear();
  });

  test('does not report an update when the loaded entrypoints match', async () => {
    await expect(checkForAppUpdate()).resolves.toBe(false);
    expect(window.fetch).toHaveBeenCalledWith('/boards/asset-manifest.json', { cache: 'no-store' });
  });

  test('detects an updated stylesheet even when the main script is unchanged', async () => {
    window.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ ...manifest, entrypoints: ['static/js/main.old.js', 'static/css/styles.new.css'] }),
    });

    await expect(checkForAppUpdate()).resolves.toBe(true);
  });

  test('waits for the new service worker to activate before reporting an update', async () => {
    const worker = new window.EventTarget();
    worker.state = 'installing';
    const registration = { update: jest.fn().mockResolvedValue(), installing: worker };
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { getRegistration: jest.fn().mockResolvedValue(registration) },
    });
    window.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ ...manifest, entrypoints: ['static/js/main.new.js'] }),
    });

    let finished = false;
    const result = checkForAppUpdate().then((value) => {
      finished = true;
      return value;
    });
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    expect(finished).toBe(false);
    worker.state = 'activated';
    worker.dispatchEvent(new window.Event('statechange'));
    await expect(result).resolves.toBe(true);
    expect(navigator.serviceWorker.getRegistration).toHaveBeenCalledWith('/boards/');
    expect(registration.update).toHaveBeenCalled();
  });

  test('rejects invalid manifests and failed checks', async () => {
    window.fetch.mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    await expect(checkForAppUpdate()).rejects.toThrow('Invalid app asset manifest');
    window.fetch.mockResolvedValueOnce({ ok: false, status: 503 });
    await expect(checkForAppUpdate()).rejects.toThrow('HTTP 503');
  });

  test('requests one automatic reload for a stale app without entering a reload loop', async () => {
    window.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ ...manifest, entrypoints: ['static/js/main.new.js'] }),
    });

    await expect(checkForStartupUpdate()).resolves.toBe(true);
    await expect(checkForStartupUpdate()).resolves.toBe(false);
    await expect(checkForStartupUpdate()).resolves.toBe(true);
  });

  test('continues startup when the update check fails', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    window.fetch.mockRejectedValue(new Error('Offline'));

    await expect(checkForStartupUpdate()).resolves.toBe(false);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  test('continues startup if the update check stalls', async () => {
    jest.useFakeTimers();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    window.fetch.mockImplementation(() => new Promise(() => {}));

    const result = checkForStartupUpdate();
    jest.advanceTimersByTime(10000);
    await expect(result).resolves.toBe(false);
    expect(window.fetch.mock.calls[0][1].signal.aborted).toBe(true);

    warn.mockRestore();
    jest.useRealTimers();
  });
});
