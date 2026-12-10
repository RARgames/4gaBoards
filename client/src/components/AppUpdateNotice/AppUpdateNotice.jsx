import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';

import selectors from '../../selectors';
import checkForAppUpdate from '../../utils/app-update';

import * as s from './AppUpdateNotice.module.scss';

const CHECK_INTERVAL = 5 * 60 * 1000;

const AppUpdateNotice = React.memo(() => {
  const [t] = useTranslation();
  const isSocketDisconnected = useSelector(selectors.selectIsSocketDisconnected);
  const [isUpdateAvailable, setIsUpdateAvailable] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      return undefined;
    }

    let active = true;
    let checking = false;
    const check = async () => {
      if (checking) {
        return;
      }

      checking = true;
      try {
        const hasUpdate = await checkForAppUpdate();
        if (active && hasUpdate) {
          setIsUpdateAvailable(true);
        }
      } catch (error) {
        console.warn('Unable to check for an app update:', error); // eslint-disable-line no-console
      } finally {
        checking = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        check();
      }
    };

    check();
    const interval = setInterval(check, CHECK_INTERVAL);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', check);

    return () => {
      active = false;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', check);
    };
  }, [isSocketDisconnected]);

  if (!isUpdateAvailable) {
    return null;
  }

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
    <div className={s.message} onClick={() => window.location.reload()}>
      <span className={s.title}>{t('common.newVersionAvailable')}</span>
      <span className={s.content}>{t('common.reloadNow')}</span>
    </div>
  );
});

export default AppUpdateNotice;
