import accessTokens from './access-tokens';
import activities from './activities';
import apiClients from './api-clients';
import attachments from './attachments';
import boardMemberships from './board-memberships';
import boardTemplates from './board-templates';
import boards from './boards';
import cardLabels from './card-labels';
import cardMemberships from './card-memberships';
import cards from './cards';
import comments from './comments';
import core from './core';
import customFields from './custom-fields';
import http from './http';
import labels from './labels';
import lists from './lists';
import mailTokens from './mail-tokens';
import notifications from './notifications';
import projectManagers from './project-managers';
import projectMemberships from './project-memberships';
import projects from './projects';
import register from './register';
import socket from './socket';
import taskMemberships from './task-memberships';
import tasks from './tasks';
import userPrefs from './user-prefs';
import users from './users';

export { http, socket };

export default {
  ...accessTokens,
  ...activities,
  ...apiClients,
  ...attachments,
  ...boardMemberships,
  ...boardTemplates,
  ...boards,
  ...cardLabels,
  ...cardMemberships,
  ...cards,
  ...comments,
  ...core,
  ...customFields,
  ...labels,
  ...lists,
  ...mailTokens,
  ...notifications,
  ...projectManagers,
  ...projectMemberships,
  ...projects,
  ...register,
  ...taskMemberships,
  ...tasks,
  ...userPrefs,
  ...users,
};
