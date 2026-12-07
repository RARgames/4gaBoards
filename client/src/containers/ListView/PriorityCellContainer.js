import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';

import Priority from '../../components/Priority';
import { BoardMembershipRoles } from '../../constants/Enums';
import entryActions from '../../entry-actions';
import selectors from '../../selectors';

const mapStateToProps = (state, { priority }) => {
  const currentUserMembership = selectors.selectCurrentUserMembershipForCurrentBoard(state);
  const isCurrentUserEditor = !!currentUserMembership && currentUserMembership.role === BoardMembershipRoles.EDITOR;

  return {
    ...priority,
    canEdit: isCurrentUserEditor,
  };
};

const mapDispatchToProps = (dispatch, { id, priority }) =>
  bindActionCreators(
    {
      onSelect: (value) => entryActions.setCardPriority(id, priority, value),
    },
    dispatch,
  );

export default connect(mapStateToProps, mapDispatchToProps)(Priority);
