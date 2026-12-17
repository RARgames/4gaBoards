import { createSelector } from 'redux-orm';

import { BoardMembershipRoles } from '../constants/Enums';
import orm from '../orm';
import getActivityDetails from '../utils/get-activity-details';
import getMeta from '../utils/get-meta';
import { isLocalId } from '../utils/local-id';
import { filterSidebarProjects } from '../utils/sidebar-filter';
import { getMailTokens } from './helpers/mail-tokens';

export const selectCurrentUserId = ({ auth: { userId } }) => userId;

export const makeSelectUserById = () =>
  createSelector(
    orm,
    (_, id) => id,
    ({ User }, id) => {
      const userModel = User.withId(id);

      if (!userModel) {
        return userModel;
      }

      return {
        ...userModel.ref,
        ...getMeta(userModel),
      };
    },
  );

export const selectUserById = makeSelectUserById();

export const selectUsers = createSelector(
  orm,
  (state) => selectCurrentUserId(state),
  ({ User }, currentUserId) => {
    const users = User.getOrderedUndeletedQuerySet()
      .toModelArray()
      .map((userModel) => ({
        ...userModel.ref,
        ...getMeta(userModel),
      }));

    return users.sort((a, b) => {
      if (a.id === currentUserId) return -1;
      if (b.id === currentUserId) return 1;
      return a.name.localeCompare(b.name);
    });
  },
);

export const selectUsersExceptCurrent = createSelector(
  orm,
  (state) => selectCurrentUserId(state),
  ({ User }, id) =>
    User.getOrderedUndeletedQuerySet()
      .exclude({ id })
      .toRefArray()
      .sort((a, b) => a.name.localeCompare(b.name)),
);

export const selectCurrentUser = createSelector(
  orm,
  (state) => selectCurrentUserId(state),
  ({ User }, id) => {
    if (!id) {
      return id;
    }

    const userModel = User.withId(id);

    if (!userModel) {
      return userModel;
    }

    return userModel.ref;
  },
);

export const selectProjectsForCurrentUser = createSelector(
  orm,
  (state) => selectCurrentUserId(state),
  ({ User }, id) => {
    if (!id) {
      return id;
    }

    const userModel = User.withId(id);

    if (!userModel) {
      return userModel;
    }

    const projects = userModel.getOrderedAvailableProjectsModelArray().map((projectModel) => {
      const boardsModels = projectModel.getOrderedBoardsModelArrayAvailableForUser(userModel.id);
      const projectMemberships = new Map();
      projectModel.managerUsers.toRefArray().forEach((user) => {
        projectMemberships.set(user.id, { user });
      });

      const boardsRefs = boardsModels.map((boardModel) => {
        const boardMemberships = boardModel.memberUsers.toRefArray().map((user) => ({ user }));
        boardMemberships.forEach(({ user }) => {
          if (!projectMemberships.has(user.id)) {
            projectMemberships.set(user.id, { user });
          }
        });

        return {
          ...boardModel.ref,
          memberships: boardMemberships,
          ...getMeta(boardModel),
          notificationsTotal: boardModel.getUnreadNotificationsQuerySet().count(),
          isPersisted: !isLocalId(boardModel.id),
        };
      });

      return {
        ...projectModel.ref,
        ...getMeta(projectModel),
        notificationsTotal: projectModel.getUnreadNotificationsQuerySet().count(),
        firstBoardId: boardsModels[0] && boardsModels[0].id,
        boards: boardsRefs,
        memberships: Array.from(projectMemberships.values()),
      };
    });

    const filteredProjects = filterSidebarProjects(projects, userModel.filter);

    return { projects, filteredProjects };
  },
);

export const selectFilteredProjectsWithDetailsForCurrentUser = createSelector(
  orm,
  selectProjectsForCurrentUser,
  (state) => selectCurrentUserId(state),
  ({ Project, Board, User }, projectsData, currentUserId) => {
    const filteredProjects = projectsData?.filteredProjects;
    if (!filteredProjects) {
      return filteredProjects;
    }

    const getActivities = (model) =>
      model
        .getOrderedActivitiesQuerySet()
        .toModelArray()
        .map((activityModel) => getActivityDetails(activityModel, currentUserId, User));

    return filteredProjects.map((project) => {
      const projectModel = Project.withId(project.id);

      return {
        ...project,
        activities: projectModel ? getActivities(projectModel) : [],
        boards: project.boards.map((board) => {
          const boardModel = Board.withId(board.id);

          if (!boardModel) {
            return { ...board, activities: [], mailTokens: [], mailTokenCount: 0, canEdit: false };
          }

          const membership = boardModel.getMembershipModelForUser(currentUserId);
          const { id, role, hideCompletedLists } = membership ? membership.ref : {};
          const mailTokens = getMailTokens(boardModel, currentUserId);

          return {
            ...board,
            activities: getActivities(boardModel),
            mailTokens,
            mailTokenCount: mailTokens.length,
            canEdit: role === BoardMembershipRoles.EDITOR,
            boardMembershipId: id,
            hideCompletedLists,
          };
        }),
      };
    });
  },
);

export const selectManagedProjectsForCurrentUser = createSelector(
  orm,
  (state) => selectCurrentUserId(state),
  ({ User }, id) => {
    if (!id) {
      return id;
    }

    const userModel = User.withId(id);

    if (!userModel) {
      return userModel;
    }

    return userModel
      .getOrderedAvailableProjectsModelArray()
      .filter((projectModel) => projectModel.hasManagerForUser(id))
      .map((projectModel) => {
        return {
          ...projectModel.ref,
        };
      });
  },
);

export const selectProjectsToListsForCurrentUser = createSelector(
  orm,
  (state) => selectCurrentUserId(state),
  ({ User }, id) => {
    if (!id) {
      return id;
    }

    const userModel = User.withId(id);

    if (!userModel) {
      return userModel;
    }

    return userModel.getOrderedAvailableProjectsModelArray().map((projectModel) => ({
      ...projectModel.ref,
      boards: projectModel.getOrderedBoardsModelArrayForUser(id).map((boardModel) => ({
        ...boardModel.ref,
        lists: boardModel.getOrderedListsQuerySet().toRefArray(),
      })),
    }));
  },
);

export const selectNotificationsForCurrentUser = createSelector(
  orm,
  (state) => selectCurrentUserId(state),
  ({ User }, id) => {
    if (!id) {
      return id;
    }

    const userModel = User.withId(id);

    if (!userModel) {
      return userModel;
    }

    const notifications = userModel
      .getOrderedUnreadNotificationsQuerySet()
      .toModelArray()
      .map((notificationModel) => ({
        ...notificationModel.ref,
        activity: notificationModel.activity ? getActivityDetails(notificationModel.activity, id, User, true) : undefined,
      }));

    let filteredNotifications = notifications;
    if (userModel.notificationFilter) {
      const query = userModel.notificationFilter.query.toLowerCase();

      if (query !== '') {
        switch (userModel.notificationFilter.target) {
          case 'project':
            filteredNotifications = notifications.filter((notification) => notification.activity?.project?.name?.toLowerCase().includes(query));
            break;
          case 'board':
            filteredNotifications = notifications.filter((notification) => notification.activity?.board?.name?.toLowerCase().includes(query));
            break;
          case 'user':
            filteredNotifications = notifications.filter((notification) => {
              const user = notification.activity?.user;
              if (!user) return false;
              return user.name?.toLowerCase().includes(query) || user.username?.toLowerCase().includes(query) || user.email?.toLowerCase().includes(query);
            });
            break;
          case 'card':
            filteredNotifications = notifications.filter((notification) => (notification.activity?.card?.name ?? notification.activity?.data?.cardName)?.toLowerCase().includes(query));
            break;
          case 'text':
            filteredNotifications = notifications.filter((notification) => {
              const { activity } = notification;
              return activity && (activity.type.toLowerCase().includes(query) || (activity.data && Object.values(activity.data).some((val) => String(val).toLowerCase().includes(query))));
            });
            break;
          case 'aggregated':
            filteredNotifications = notifications.filter((notification) => {
              const { activity } = notification;
              const inProject = activity?.project?.name?.toLowerCase().includes(query);
              const inBoard = activity?.board?.name?.toLowerCase().includes(query);
              const inUser = activity?.user && (activity.user.name?.toLowerCase().includes(query) || activity.user.username?.toLowerCase().includes(query) || activity.user.email?.toLowerCase().includes(query));
              const inCard = (notification.activity?.card?.name ?? notification.activity?.data?.cardName)?.toLowerCase().includes(query);
              const inTypeOrData = activity && (activity.type.toLowerCase().includes(query) || (activity.data && Object.values(activity.data).some((val) => String(val).toLowerCase().includes(query))));
              return inCard || inBoard || inProject || inUser || inTypeOrData;
            });
            break;
          default:
            break;
        }
      }
    }

    return { notifications, filteredNotifications };
  },
);

export const makeSelectNotificationByIdForCurrentUser = () =>
  createSelector(
    orm,
    (_, id) => id,
    (state) => selectCurrentUserId(state),
    ({ Notification }, notificationId, id) => {
      if (!notificationId || !id) {
        return null;
      }

      const notificationModel = Notification.withId(notificationId);

      if (!notificationModel || notificationModel.userId !== id) {
        return null;
      }

      return {
        ...notificationModel.ref,
      };
    },
  );

export const selectNotificationByIdForCurrentUser = makeSelectNotificationByIdForCurrentUser();

export const selectFilterForCurrentUser = createSelector(
  orm,
  (state) => selectCurrentUserId(state),
  ({ User }, id) => {
    if (!id) {
      return id;
    }

    const userModel = User.withId(id);

    if (!userModel) {
      return userModel;
    }

    return userModel.filter;
  },
);

export const selectIsFilteredForCurrentUser = createSelector(
  orm,
  (state) => selectCurrentUserId(state),
  ({ User }, id) => {
    if (!id) {
      return id;
    }

    const userModel = User.withId(id);

    if (!userModel) {
      return userModel;
    }

    return !!userModel.filter;
  },
);

export const makeSelectUserNotificationsTotalByUserId = () =>
  createSelector(
    orm,
    (_, id) => id,
    ({ User }, id) => {
      if (!id) {
        return id;
      }

      const userModel = User.withId(id);

      if (!userModel) {
        return userModel;
      }

      return userModel.getOrderedUnreadUserNotificationsQuerySet().count();
    },
  );

export const selectUserNotificationsTotalByUserId = makeSelectUserNotificationsTotalByUserId();

export const selectNotificationFilterForCurrentUser = createSelector(
  orm,
  (state) => selectCurrentUserId(state),
  ({ User }, id) => {
    if (!id) {
      return id;
    }

    const userModel = User.withId(id);

    if (!userModel) {
      return userModel;
    }

    return userModel.notificationFilter;
  },
);

export default {
  selectCurrentUserId,
  makeSelectUserById,
  selectUserById,
  selectUsers,
  selectUsersExceptCurrent,
  selectCurrentUser,
  selectProjectsForCurrentUser,
  selectFilteredProjectsWithDetailsForCurrentUser,
  selectManagedProjectsForCurrentUser,
  selectProjectsToListsForCurrentUser,
  selectNotificationsForCurrentUser,
  makeSelectNotificationByIdForCurrentUser,
  selectNotificationByIdForCurrentUser,
  selectFilterForCurrentUser,
  selectIsFilteredForCurrentUser,
  makeSelectUserNotificationsTotalByUserId,
  selectUserNotificationsTotalByUserId,
  selectNotificationFilterForCurrentUser,
};
