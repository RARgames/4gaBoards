import React from 'react';
import ReactDOM from 'react-dom/client';

import Root from './components/Root';
import { Loader, LoaderSize } from './components/Utils';
import Config from './constants/Config';
import history from './history';
import store from './store';
import './i18n';
import { checkForStartupUpdate } from './utils/app-update';
import { setupConsoleTracking } from './utils/hyperdx-tracking';

setupConsoleTracking();

const root = ReactDOM.createRoot(document.getElementById('root'));
const renderApp = () => root.render(React.createElement(Root, { store, history }));

if (process.env.NODE_ENV === 'production' && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const serviceWorkerPath = `${Config.BASE_PATH}/service-worker.js`;
    const serviceWorkerScope = `${Config.BASE_PATH}/`;
    navigator.serviceWorker.register(serviceWorkerPath, { scope: serviceWorkerScope }).catch(() => {});
  });
}

if (process.env.NODE_ENV === 'production') {
  root.render(React.createElement(Loader, { size: LoaderSize.Massive }));
  checkForStartupUpdate().then((hasUpdate) => {
    if (hasUpdate) {
      window.location.reload();
    } else {
      renderApp();
    }
  });
} else {
  renderApp();
}
