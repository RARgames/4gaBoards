import socket from './socket';

/* Actions */

const getCardLinks = (projectId, headers) => socket.get(`/projects/${projectId}/card-links`, undefined, headers);

export default {
  getCardLinks,
};
