import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';

import LinksView from '../components/Board/LinksView';
import entryActions from '../entry-actions';
import selectors from '../selectors';

const mapStateToProps = (state) => {
  const { projectId, boardId, cardId } = selectors.selectPath(state);
  const {
    ui: {
      cardLinks: { projectId: fetchedProjectId, isFetching, error },
    },
  } = state;
  const boards = selectors.selectLinkedBoards(state);

  return {
    projectId,
    currentBoardId: boardId,
    currentCardId: cardId,
    boards,
    links: selectors.selectCardLinks(state),
    isFetched: fetchedProjectId === projectId && (isFetching === false || boards.length > 0),
    isError: !!error,
  };
};

const mapDispatchToProps = (dispatch) =>
  bindActionCreators(
    {
      onFetch: entryActions.fetchCardLinksInCurrentProject,
      onCardOpen: entryActions.openLinkedCard,
    },
    dispatch,
  );

export default connect(mapStateToProps, mapDispatchToProps)(LinksView);
