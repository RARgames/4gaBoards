import Config from '../constants/Config';

const rebaseServerUrl = (url, route, serverBaseUrl = Config.SERVER_BASE_URL) => {
  if (!url || !route || !serverBaseUrl) {
    return url;
  }

  const parsedUrl = new URL(url, window.location.origin);
  const routePrefix = `/${route}/`;
  const routeIndex = parsedUrl.pathname.indexOf(routePrefix);

  if (routeIndex === -1) {
    return url;
  }

  return `${serverBaseUrl.replace(/\/$/, '')}${parsedUrl.pathname.slice(routeIndex)}${parsedUrl.search}${parsedUrl.hash}`;
};

export default rebaseServerUrl;
