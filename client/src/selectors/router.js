import { createSelector as createReduxOrmSelector } from 'redux-orm';
import { createSelector as createReselectSelector } from 'reselect';

import Paths from '../constants/Paths';
import orm from '../orm';
import matchPaths from '../utils/match-paths';
import { getPathView, stripPathView } from '../utils/path-view';
import { selectCurrentUserId } from './users';

export const selectPathname = ({
  router: {
    location: { pathname },
  },
}) => pathname;

export const selectSearch = ({
  router: {
    location: { search },
  },
}) => search;

export const selectPathView = createReselectSelector(selectPathname, (pathname) => getPathView(pathname));

export const selectPathsMatch = createReselectSelector(selectPathname, (pathname) => matchPaths(stripPathView(pathname), Object.values(Paths)));

export const selectPathConstant = createReselectSelector(selectPathsMatch, (pathsMatch) => pathsMatch?.pattern.path);

export const selectPath = createReduxOrmSelector(
  orm,
  selectPathsMatch,
  (state) => selectCurrentUserId(state),
  ({ Project, Board, Card }, pathsMatch, currentUserId) => {
    if (pathsMatch) {
      switch (pathsMatch.pattern.path) {
        case Paths.SETTINGS_PROJECT:
        case Paths.PROJECTS: {
          const projectModel = Project.withId(pathsMatch.params.id);

          if (!projectModel || !projectModel.isAvailableForUser(currentUserId)) {
            return {
              projectId: null,
            };
          }

          return {
            projectId: projectModel.id,
          };
        }
        case Paths.BOARDS: {
          const boardModel = Board.withId(pathsMatch.params.id);

          if (!boardModel || !boardModel.isAvailableForUser(currentUserId)) {
            return {
              boardId: null,
              projectId: null,
            };
          }

          return {
            boardId: boardModel.id,
            projectId: boardModel.projectId,
          };
        }
        case Paths.CARDS: {
          const cardModel = Card.withId(pathsMatch.params.id);

          if (!cardModel || !cardModel.isAvailableForUser(currentUserId)) {
            return {
              cardId: null,
              boardId: null,
              projectId: null,
            };
          }

          return {
            cardId: cardModel.id,
            boardId: cardModel.boardId,
            projectId: cardModel.board.projectId,
          };
        }
        default:
      }
    }

    return {};
  },
);

export default {
  selectPathname,
  selectSearch,
  selectPathView,
  selectPathsMatch,
  selectPathConstant,
  selectPath,
};
