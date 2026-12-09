import rebaseServerUrl from '../../utils/server-url';

// eslint-disable-next-line import-x/prefer-default-export
export const transformAttachment = (attachment) => ({
  ...attachment,
  ...(attachment.url && {
    url: rebaseServerUrl(attachment.url, 'attachments'),
  }),
  ...(attachment.coverUrl && {
    coverUrl: rebaseServerUrl(attachment.coverUrl, 'attachments'),
  }),
  ...(attachment.createdAt && {
    createdAt: new Date(attachment.createdAt),
  }),
  ...(attachment.updatedAt && {
    updatedAt: new Date(attachment.updatedAt),
  }),
});
