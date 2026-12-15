import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';

import CardLinks3D from '../components/CardLinks3D';
import entryActions from '../entry-actions';
import selectors from '../selectors';

const mapStateToProps = (state) => {
  const { projectId, boardId, cardId } = selectors.selectPath(state);
  const {
    ui: {
      projectCardLinks: { isFetching, error, cardLinks, boards, lists, cards },
    },
  } = state;

  return {
    projectId,
    boardId,
    cardId,
    isFetching,
    hasError: !!error,
    cardLinks,
    boards,
    lists,
    cards,
  };
};

const mapDispatchToProps = (dispatch) =>
  bindActionCreators(
    {
      onFetch: entryActions.fetchCurrentProjectCardLinks,
      onCardOpen: entryActions.openLinkedCard,
    },
    dispatch,
  );

export default connect(mapStateToProps, mapDispatchToProps)(CardLinks3D);
