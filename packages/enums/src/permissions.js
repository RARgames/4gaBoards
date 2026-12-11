const Permissions = {
  APICLIENT_LIST: 'api-clients.index',
  APICLIENT_CREATE: 'api-clients.create',
  APICLIENT_UPDATE: 'api-clients.update',
  APICLIENT_DELETE: 'api-clients.delete',

  CORESETTINGS_UPDATE: 'core.update',

  USER_LIST: 'users.index',
  USER_CREATE: 'users.create',
  USER_DETAILS: 'users.show',
  USER_FIND_BY_EMAIL: 'users.find-by-email',
  USER_UPDATE: 'users.update',
  USER_UPDATE_EMAIL: 'users.update-email',
  USER_REQUEST_EMAIL_VERIFICATION: 'users.request-email-verification',
  USER_UPDATE_EMAIL_VERIFICATION: 'users.update-email-verification',
  USER_UPDATE_PASSWORD: 'users.update-password',
  USER_UPDATE_USERNAME: 'users.update-username',
  USER_UPDATE_AVATAR: 'users.update-avatar',
  USER_DELETE: 'users.delete',

  USERPREFS_DETAILS: 'user-prefs.show',
  USERPREFS_UPDATE: 'user-prefs.update',

  PROJECT_LIST: 'projects.index',
  PROJECT_CREATE: 'projects.create',
  PROJECT_DETAILS: 'projects.show',
  PROJECT_UPDATE: 'projects.update',
  PROJECT_UPDATE_BACKGROUND_IMAGE: 'projects.update-background-image',
  PROJECT_DELETE: 'projects.delete',
  PROJECT_IMPORT_GETTING_STARTED: 'projects.import-getting-started',

  PROJECTMANAGER_CREATE: 'project-managers.create',
  PROJECTMANAGER_DELETE: 'project-managers.delete',

  PROJECTMEMBERSHIP_LIST: 'project-memberships.index',
  PROJECTMEMBERSHIP_DETAILS: 'project-memberships.show',
  PROJECTMEMBERSHIP_UPDATE: 'project-memberships.update',

  BOARD_CREATE: 'boards.create',
  BOARD_DETAILS: 'boards.show',
  BOARD_UPDATE: 'boards.update',
  BOARD_UPDATE_BACKGROUND_IMAGE: 'boards.update-background-image',
  BOARD_DELETE: 'boards.delete',
  BOARD_EXPORT: 'boards.export',
  BOARD_FIND_LABEL_BY_NAME: 'boards.find-label-by-name',
  BOARD_FIND_USER_BY_USERNAME: 'boards.find-user-by-username',

  BOARDTEMPLATE_LIST: 'board-templates.index',
  BOARDTEMPLATE_CREATE: 'board-templates.create',
  BOARDTEMPLATE_UPDATE: 'board-templates.update',
  BOARDTEMPLATE_DELETE: 'board-templates.delete',

  BOARDMEMBERSHIP_CREATE: 'board-memberships.create',
  BOARDMEMBERSHIP_UPDATE: 'board-memberships.update',
  BOARDMEMBERSHIP_DELETE: 'board-memberships.delete',

  LABEL_CREATE: 'labels.create',
  LABEL_UPDATE: 'labels.update',
  LABEL_DELETE: 'labels.delete',

  LIST_CREATE: 'lists.create',
  LIST_UPDATE: 'lists.update',
  LIST_DELETE: 'lists.delete',

  CARD_CREATE: 'cards.create',
  CARD_DETAILS: 'cards.show',
  CARD_UPDATE: 'cards.update',
  CARD_CREATE_MENTION: 'cards.create-mention',
  CARD_DUPLICATE: 'cards.duplicate',
  CARD_MARK_COMPLETED: 'cards.mark-completed',
  CARD_DELETE: 'cards.delete',

  CARDMEMBERSHIP_CREATE: 'card-memberships.create',
  CARDMEMBERSHIP_DELETE: 'card-memberships.delete',

  CARDLABEL_CREATE: 'card-labels.create',
  CARDLABEL_DELETE: 'card-labels.delete',

  CARDCUSTOMFIELD_CREATE: 'card-custom-fields.create',
  CARDCUSTOMFIELD_UPDATE: 'card-custom-fields.update',
  CARDCUSTOMFIELD_DELETE: 'card-custom-fields.delete',

  MAILTOKEN_LIST_ID: 'mail-tokens.get-list-id',
  MAILTOKEN_CREATE: 'mail-tokens.create',
  MAILTOKEN_UPDATE: 'mail-tokens.update',
  MAILTOKEN_DELETE: 'mail-tokens.delete',

  TASK_CREATE: 'tasks.create',
  TASK_UPDATE: 'tasks.update',
  TASK_DUPLICATE: 'tasks.duplicate',
  TASK_DELETE: 'tasks.delete',

  TASKMEMBERSHIP_CREATE: 'task-memberships.create',
  TASKMEMBERSHIP_DELETE: 'task-memberships.delete',

  ATTACHMENT_CREATE: 'attachments.create',
  ATTACHMENT_UPDATE: 'attachments.update',
  ATTACHMENT_REGENERATE_THUMBNAIL: 'attachments.regenerate-thumbnail',
  ATTACHMENT_DELETE: 'attachments.delete',

  ACTION_ATTACHMENT_LIST: 'actions.index-attachment-actions',
  ACTION_COMMENTS_LIST: 'actions.index-comment-actions',
  ACTION_TASK_LIST: 'actions.index-task-actions',
  ACTION_CARD_LIST: 'actions.index-card-actions',
  ACTION_LIST_LIST: 'actions.index-list-actions',
  ACTION_BOARD_LIST: 'actions.index-board-actions',
  ACTION_PROJECT_LIST: 'actions.index-project-actions',
  ACTION_USER_LIST: 'actions.index-user-actions',
  ACTION_USER_ACCOUNT_LIST: 'actions.index-user-account-actions',
  ACTION_INSTANCE_LIST: 'actions.index-instance-actions',

  COMMENT_LIST: 'comments.index',
  COMMENT_CREATE: 'comments.create',
  COMMENT_CREATE_MENTION: 'comments.create-mention',
  COMMENT_UPDATE: 'comments.update',
  COMMENT_DELETE: 'comments.delete',

  NOTIFICATION_LIST: 'notifications.index',
  NOTIFICATION_DETAILS: 'notifications.show',
  NOTIFICATION_UPDATE: 'notifications.update',
  NOTIFICATION_MARK_ALL_AS: 'notifications.mark-all-as',
  NOTIFICATION_DELETE: 'notifications.delete',
  NOTIFICATION_DELETE_ALL: 'notifications.delete-all',
  NOTIFICATION_PUSH_STATUS: 'notifications.push-status',
  NOTIFICATION_PUSH_SUBSCRIBE: 'notifications.push-subscribe',
  NOTIFICATION_PUSH_UNSUBSCRIBE: 'notifications.push-unsubscribe',
  NOTIFICATION_SUBMIT_SYSTEM_NOTIFICATION_RESPONSE: 'notifications.submit-system-notification-response',

  ATTACHMENT_DOWNLOAD: 'attachments.download',
  ATTACHMENT_DOWNLOAD_THUMBNAIL: 'attachments.download-thumbnail',
  BOARD_EXPORT_DOWNLOAD: 'boards.download',
};

export default Permissions;
