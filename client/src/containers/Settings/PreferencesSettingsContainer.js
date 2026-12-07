import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';

import PreferencesSettings from '../../components/Settings/PreferencesSettings';
import entryActions from '../../entry-actions';
import selectors from '../../selectors';

const mapStateToProps = (state) => {
  const {
    language,
    subscribeToOwnCards,
    subscribeToNewBoards,
    subscribeToNewProjects,
    subscribeToUsers,
    subscribeToInstance,
    sidebarCompact,
    defaultView,
    listViewStyle,
    usersSettingsStyle,
    preferredDetailsFont,
    hideCardModalActivity,
    hideClosestDueDate,
    showFullDueDates,
    theme,
    themeShape,
    emailNotificationsEnabled,
    emailNotificationsTypes,
    emailNotificationsDeliveryMode,
    emailNotificationsMarkReadAsDelivered,
    notificationTypes,
    suppressedSystemNotificationTags,
    selfAssignBySpacebar,
    rightClickContextMenu,
    cardNameEditMode,
    autoCapitalizeCardTitle,
    completeTasksWithCard,
  } = selectors.selectCurrentUserPrefs(state);
  const { isAdmin, isVerified } = selectors.selectCurrentUser(state);
  const { pushNotificationsAvailable } = selectors.selectCoreSettings(state);
  const pushNotificationsEnabled = selectors.selectIsPushNotificationsEnabled(state);

  return {
    isAdmin,
    isVerified,
    pushNotificationsAvailable,
    language,
    subscribeToOwnCards,
    subscribeToNewBoards,
    subscribeToNewProjects,
    subscribeToUsers,
    subscribeToInstance,
    sidebarCompact,
    defaultView,
    listViewStyle,
    usersSettingsStyle,
    preferredDetailsFont,
    hideCardModalActivity,
    hideClosestDueDate,
    showFullDueDates,
    theme,
    themeShape,
    emailNotificationsEnabled,
    emailNotificationsTypes,
    emailNotificationsDeliveryMode,
    emailNotificationsMarkReadAsDelivered,
    pushNotificationsEnabled,
    notificationTypes,
    suppressedSystemNotificationTags,
    selfAssignBySpacebar,
    rightClickContextMenu,
    cardNameEditMode,
    autoCapitalizeCardTitle,
    completeTasksWithCard,
  };
};

const mapDispatchToProps = (dispatch) =>
  bindActionCreators(
    {
      onUpdate: entryActions.updateCurrentUserPrefs,
      onPushNotificationsUpdate: entryActions.updateCurrentUserPushNotifications,
    },
    dispatch,
  );

export default connect(mapStateToProps, mapDispatchToProps)(PreferencesSettings);
