module.exports.routes = {
  'GET /auth/google': 'AuthController.google',
  'GET /auth/google/callback': 'AuthController.googleCallback',
  'GET /auth/github': 'AuthController.github',
  'GET /auth/github/callback': 'AuthController.githubCallback',
  'GET /auth/microsoft': 'AuthController.microsoft',
  'GET /auth/microsoft/callback': 'AuthController.microsoftCallback',
  'GET /auth/oidc': 'AuthController.oidc',
  'GET /auth/oidc/callback': 'AuthController.oidcCallback',

  'POST /api/access-tokens': 'access-tokens/create',
  'GET /api/session': 'access-tokens/show-session',
  'DELETE /api/access-tokens/me': 'access-tokens/delete',

  'GET /api/api-clients': 'api-clients/index',
  'POST /api/api-clients': 'api-clients/create',
  'PATCH /api/api-clients/:id': 'api-clients/update',
  'DELETE /api/api-clients/:id': 'api-clients/delete',

  'POST /api/register': 'register/create',

  'GET /api/core-settings-public': 'core/show',
  'POST /api/core-settings': 'core/update',

  'GET /api/users': 'users/index',
  'POST /api/users': 'users/create',
  'GET /api/users/:id': 'users/show',
  'POST /api/users/find-by-email': 'users/find-by-email',
  'PATCH /api/users/:id': 'users/update',
  'PATCH /api/users/:id/email': 'users/update-email',
  'POST /api/users/:id/email-verification/request': 'users/request-email-verification',
  'POST /api/users/email-verification': 'users/update-email-verification',
  'PATCH /api/users/:id/password': 'users/update-password',
  'PATCH /api/users/:id/username': 'users/update-username',
  'POST /api/users/:id/avatar': 'users/update-avatar',
  'DELETE /api/users/:id': 'users/delete',

  'GET /api/user-prefs/:id': 'user-prefs/show',
  'PATCH /api/user-prefs/:id': 'user-prefs/update',

  'GET /api/projects': 'projects/index',
  'POST /api/projects': 'projects/create',
  'GET /api/projects/:id': 'projects/show',
  'PATCH /api/projects/:id': 'projects/update',
  'POST /api/projects/:id/background-image': 'projects/update-background-image',
  'DELETE /api/projects/:id': 'projects/delete',
  'POST /api/projects/import-getting-started': 'projects/import-getting-started',

  'POST /api/projects/:projectId/managers': 'project-managers/create',
  'DELETE /api/project-managers/:id': 'project-managers/delete',

  'GET /api/project-memberships': 'project-memberships/index',
  'GET /api/project-memberships/:projectId': 'project-memberships/show',
  'PATCH /api/project-memberships/:projectId': 'project-memberships/update',

  'POST /api/projects/:projectId/boards': 'boards/create',
  'GET /api/boards/:id': 'boards/show',
  'PATCH /api/boards/:id': 'boards/update',
  'POST /api/boards/:id/background-image': 'boards/update-background-image',
  'DELETE /api/boards/:id': 'boards/delete',
  'GET /api/boards/:id/export': 'boards/export',
  'POST /api/boards/:boardId/labels/find-by-name': 'boards/find-label-by-name',
  'POST /api/boards/:boardId/users/find-by-username': 'boards/find-user-by-username',

  'GET /api/board-templates': 'board-templates/index',
  'POST /api/boards/:boardId/templates': 'board-templates/create',
  'PATCH /api/board-templates/:id': 'board-templates/update',
  'DELETE /api/board-templates/:id': 'board-templates/delete',

  'POST /api/boards/:boardId/memberships': 'board-memberships/create',
  'PATCH /api/board-memberships/:id': 'board-memberships/update',
  'DELETE /api/board-memberships/:id': 'board-memberships/delete',

  'POST /api/boards/:boardId/labels': 'labels/create',
  'PATCH /api/labels/:id': 'labels/update',
  'DELETE /api/labels/:id': 'labels/delete',

  'POST /api/boards/:boardId/lists': 'lists/create',
  'PATCH /api/lists/:id': 'lists/update',
  'DELETE /api/lists/:id': 'lists/delete',

  'POST /api/lists/:listId/cards': 'cards/create',
  'GET /api/cards/:id': 'cards/show',
  'PATCH /api/cards/:id': 'cards/update',
  'POST /api/cards/:id/mentions': 'cards/create-mention',
  'POST /api/cards/:id/duplicate': 'cards/duplicate',
  'POST /api/cards/:id/mark-completed': 'cards/mark-completed',
  'DELETE /api/cards/:id': 'cards/delete',
  'POST /api/cards/:cardId/memberships': 'card-memberships/create',
  'DELETE /api/cards/:cardId/memberships': 'card-memberships/delete',
  'POST /api/cards/:cardId/labels': 'card-labels/create',
  'DELETE /api/cards/:cardId/labels/:labelId': 'card-labels/delete',

  'GET /api/projects/:projectId/card-links': 'card-links/index',

  'GET /api/mailTokens/:token/lists': 'mail-tokens/get-list-id',
  'POST /api/mailTokens': 'mail-tokens/create',
  'PATCH /api/mailTokens/:id': 'mail-tokens/update',
  'DELETE /api/mailTokens/:id': 'mail-tokens/delete',

  'POST /api/cards/:cardId/tasks': 'tasks/create',
  'PATCH /api/tasks/:id': 'tasks/update',
  'POST /api/tasks/:id/duplicate': 'tasks/duplicate',
  'DELETE /api/tasks/:id': 'tasks/delete',
  'POST /api/tasks/:taskId/memberships': 'task-memberships/create',
  'DELETE /api/tasks/:taskId/memberships': 'task-memberships/delete',

  'POST /api/cards/:cardId/attachments': 'attachments/create',
  'PATCH /api/attachments/:id': 'attachments/update',
  'POST /api/attachments/:id/thumbnail': 'attachments/regenerate-thumbnail',
  'DELETE /api/attachments/:id': 'attachments/delete',

  'GET /api/attachments/:attachmentId/actions': 'actions/index-attachment-actions',
  'GET /api/comments/:commentId/actions': 'actions/index-comment-actions',
  'GET /api/tasks/:taskId/actions': 'actions/index-task-actions',
  'GET /api/cards/:cardId/actions': 'actions/index-card-actions',
  'GET /api/lists/:listId/actions': 'actions/index-list-actions',
  'GET /api/boards/:boardId/actions': 'actions/index-board-actions',
  'GET /api/projects/:projectId/actions': 'actions/index-project-actions',
  'GET /api/users/:userId/actions': 'actions/index-user-actions',
  'GET /api/users/:userAccountId/account-actions': 'actions/index-user-account-actions',
  'GET /api/instance/actions': 'actions/index-instance-actions',

  'GET /api/cards/:cardId/comments': 'comments/index',
  'POST /api/cards/:cardId/comments': 'comments/create',
  'POST /api/comments/:cardId/mentions': 'comments/create-mention',
  'PATCH /api/comments/:id': 'comments/update',
  'DELETE /api/comments/:id': 'comments/delete',

  'GET /api/notifications': 'notifications/index',
  'GET /api/notifications/:id': 'notifications/show',
  'PATCH /api/notifications/:ids': 'notifications/update',
  'PATCH /api/notifications': 'notifications/mark-all-as',
  'DELETE /api/notifications/:ids': 'notifications/delete',
  'DELETE /api/notifications': 'notifications/delete-all',
  'GET /api/notifications/push-subscription': 'notifications/push-status',
  'POST /api/notifications/push-subscription': 'notifications/push-subscribe',
  'DELETE /api/notifications/push-subscription': 'notifications/push-unsubscribe',
  'POST /api/notifications/receive-system-notification': 'notifications/receive-system-notification',
  'POST /api/notifications/:id/submit-system-notification-response': 'notifications/submit-system-notification-response',

  'GET /attachments/:id/download/:filename': {
    action: 'attachments/download',
    skipAssets: false,
  },

  'GET /attachments/:id/download/thumbnails/cover-256.:extension': {
    action: 'attachments/download-thumbnail',
    skipAssets: false,
  },

  'GET /exports/:id/:filename': {
    action: 'boards/download',
    skipAssets: false,
  },

  'GET /.well-known/assetlinks.json': 'assetlinks/show',
  'GET /manifest.json': 'manifest/show',
  'GET /service-worker.js': 'service-worker/show',
  'GET /index.html': {
    action: 'client/show',
    skipAssets: false,
  },

  'GET /*': {
    action: 'client/show',
    skipAssets: true,
  },
};
