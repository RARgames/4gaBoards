import ActionTypes from '../constants/ActionTypes';

const createProject = (data) => ({
  type: ActionTypes.PROJECT_CREATE,
  payload: {
    data,
  },
});

createProject.success = (project, projectManagers) => ({
  type: ActionTypes.PROJECT_CREATE__SUCCESS,
  payload: {
    project,
    projectManagers,
  },
});

createProject.failure = (error) => ({
  type: ActionTypes.PROJECT_CREATE__FAILURE,
  payload: {
    error,
  },
});

const handleProjectCreate = (project, users, projectManagers, boards, boardMemberships) => ({
  type: ActionTypes.PROJECT_CREATE_HANDLE,
  payload: {
    project,
    users,
    projectManagers,
    boards,
    boardMemberships,
  },
});

const updateProject = (id, data) => ({
  type: ActionTypes.PROJECT_UPDATE,
  payload: {
    id,
    data,
  },
});

updateProject.success = (project) => ({
  type: ActionTypes.PROJECT_UPDATE__SUCCESS,
  payload: {
    project,
  },
});

updateProject.failure = (id, error) => ({
  type: ActionTypes.PROJECT_UPDATE__FAILURE,
  payload: {
    id,
    error,
  },
});

const handleProjectUpdate = (project) => ({
  type: ActionTypes.PROJECT_UPDATE_HANDLE,
  payload: {
    project,
  },
});

const updateProjectBackgroundImage = (id) => ({
  type: ActionTypes.PROJECT_BACKGROUND_IMAGE_UPDATE,
  payload: {
    id,
  },
});

updateProjectBackgroundImage.success = (project) => ({
  type: ActionTypes.PROJECT_BACKGROUND_IMAGE_UPDATE__SUCCESS,
  payload: {
    project,
  },
});

updateProjectBackgroundImage.failure = (id, error) => ({
  type: ActionTypes.PROJECT_BACKGROUND_IMAGE_UPDATE__FAILURE,
  payload: {
    id,
    error,
  },
});

const deleteProject = (id) => ({
  type: ActionTypes.PROJECT_DELETE,
  payload: {
    id,
  },
});

deleteProject.success = (project) => ({
  type: ActionTypes.PROJECT_DELETE__SUCCESS,
  payload: {
    project,
  },
});

deleteProject.failure = (id, error) => ({
  type: ActionTypes.PROJECT_DELETE__FAILURE,
  payload: {
    id,
    error,
  },
});

const handleProjectDelete = (project) => ({
  type: ActionTypes.PROJECT_DELETE_HANDLE,
  payload: {
    project,
  },
});

const importGettingStartedProject = (data) => ({
  type: ActionTypes.PROJECT_IMPORT_GETTING_STARTED,
  payload: {
    data,
  },
});

importGettingStartedProject.success = (project, projectManagers, boards, boardMemberships) => ({
  type: ActionTypes.PROJECT_IMPORT_GETTING_STARTED__SUCCESS,
  payload: {
    project,
    projectManagers,
    boards,
    boardMemberships,
  },
});

importGettingStartedProject.failure = (error) => ({
  type: ActionTypes.PROJECT_IMPORT_GETTING_STARTED__FAILURE,
  payload: {
    error,
  },
});

const fetchProjectCardLinks = (id) => ({
  type: ActionTypes.PROJECT_CARD_LINKS_FETCH,
  payload: {
    id,
  },
});

fetchProjectCardLinks.success = (id, cardLinks, boards, lists, cards) => ({
  type: ActionTypes.PROJECT_CARD_LINKS_FETCH__SUCCESS,
  payload: {
    id,
    cardLinks,
    boards,
    lists,
    cards,
  },
});

fetchProjectCardLinks.failure = (id, error) => ({
  type: ActionTypes.PROJECT_CARD_LINKS_FETCH__FAILURE,
  payload: {
    id,
    error,
  },
});

export default {
  createProject,
  handleProjectCreate,
  updateProject,
  handleProjectUpdate,
  updateProjectBackgroundImage,
  deleteProject,
  handleProjectDelete,
  importGettingStartedProject,
  fetchProjectCardLinks,
};
