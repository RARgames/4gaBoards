const Errors = {
  PROJECT_MANAGER_NOT_FOUND: { projectManagerNotFound: 'Project manager not found' },
  LAST_PROJECT_MANAGER: { lastProjectManager: 'Cannot remove the last project manager' },
};

module.exports = {
  inputs: {
    id: {
      type: 'string',
      regex: /^[0-9]+$/,
      required: true,
    },
  },

  exits: {
    projectManagerNotFound: { responseType: 'notFound' },
    lastProjectManager: { responseType: 'conflict' },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    let projectManager = await ProjectManager.findOne(inputs.id);

    if (!projectManager) {
      throw Errors.PROJECT_MANAGER_NOT_FOUND;
    }

    const isProjectManager = await sails.helpers.users.isProjectManager(currentUser.id, projectManager.projectId);

    if (!isProjectManager) {
      throw Errors.PROJECT_MANAGER_NOT_FOUND; // Forbidden
    }

    const projectManagersCount = await ProjectManager.count({ projectId: projectManager.projectId });

    if (projectManagersCount <= 1) {
      throw Errors.LAST_PROJECT_MANAGER;
    }

    projectManager = await sails.helpers.projectManagers.deleteOne.with({
      record: projectManager,
      currentUser,
      request: this.req,
    });

    if (!projectManager) {
      throw Errors.PROJECT_MANAGER_NOT_FOUND;
    }

    // Delete projectMembership if the user is not a member of any board in the project
    const boardMemberships = await sails.helpers.boardMemberships.getMany({ userId: projectManager.userId });
    const boardIds = boardMemberships.map((boardMembership) => boardMembership.boardId);
    const projects = await sails.helpers.boards.getMany({ id: boardIds });
    const projectIds = projects.map((project) => project.projectId);
    if (!projectIds.includes(projectManager.projectId)) {
      const projectMembership = await sails.helpers.projectMemberships.getOne({ userId: projectManager.userId, projectId: projectManager.projectId });
      if (projectMembership) {
        await sails.helpers.projectMemberships.deleteOne.with({
          record: projectMembership,
          currentUser,
          request: this.req,
        });
      }
    }

    return {
      item: projectManager,
    };
  },
};
