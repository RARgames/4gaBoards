const fs = require('fs');

const { isValidColor, toLabelColor } = require('../../../utils/colorValidator');

const parseJSON = (json) => {
  try {
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
};

module.exports = {
  inputs: {
    currentUser: {
      type: 'ref',
      required: true,
    },
    board: {
      type: 'ref',
      required: true,
    },
    importTempDir: {
      type: 'string',
      required: true,
    },
    importFilePath: {
      type: 'string',
      required: true,
    },
    importNonExistingUsers: {
      type: 'boolean',
    },
    importProjectManagers: {
      type: 'boolean',
    },
    importGettingStartedProject: {
      type: 'boolean',
    },
    request: {
      type: 'ref',
    },
  },

  exits: {
    invalidFile: {},
    importFromBoardFailed: {},
  },

  async fn(inputs) {
    const { currentUser } = inputs;

    const { projectManagers, boardMemberships, lists, cards, comments, cardMemberships, actions, attachments, cardLabels, cardSubscriptions, labels, tasks, taskMemberships, users, boards } =
      await sails.helpers.utils.loadCsvs.with({
        loadDir: inputs.importTempDir,
        filesToLoad: [
          'projectManagers',
          'boardMemberships',
          'lists',
          'cards',
          'comments',
          'cardMemberships',
          'actions',
          'attachments',
          'cardLabels',
          'cardSubscriptions',
          'labels',
          'tasks',
          'taskMemberships',
          'users',
          'boards',
        ],
        optionalFiles: ['comments'],
      });

    if (inputs.importGettingStartedProject) {
      boardMemberships.forEach((boardMembership) => {
        boardMembership.userId = currentUser.id; // eslint-disable-line no-param-reassign
      });
      cardMemberships.forEach((cardMembership) => {
        cardMembership.userId = currentUser.id; // eslint-disable-line no-param-reassign
      });
      actions.forEach((action) => {
        action.userId = currentUser.id; // eslint-disable-line no-param-reassign
        if (action.data) {
          const data = parseJSON(action.data);
          if (data && data.userId && data.userName) {
            data.userId = currentUser.id;
            data.userName = currentUser.name;
            action.data = JSON.stringify(data); // eslint-disable-line no-param-reassign
          }
        }
      });
      comments.forEach((comment) => {
        comment.userId = currentUser.id; // eslint-disable-line no-param-reassign
        const data = parseJSON(comment.data);
        if (data) {
          data.userId = currentUser.id;
          data.userName = currentUser.name;
          comment.data = JSON.stringify(data); // eslint-disable-line no-param-reassign
        }
      });
      cardSubscriptions.forEach((cardSubscription) => {
        cardSubscription.userId = currentUser.id; // eslint-disable-line no-param-reassign
      });
      taskMemberships.forEach((taskMembership) => {
        taskMembership.userId = currentUser.id; // eslint-disable-line no-param-reassign
      });
      users.forEach((user) => {
        user.id = currentUser.id; // eslint-disable-line no-param-reassign
      });
    }

    const importedLists = {};
    const importedLabels = {};
    const importedCardLabels = {};
    const importedAttachments = {};
    const importedCardMemberships = {};
    const importedTasks = {};
    const importedTaskMemberships = {};
    const importedComments = {};
    const importedBoardMemberships = {};
    const importedProjectManagers = {};
    const allUsers = {};

    const getCardsOfList = (listId) => cards.filter((card) => card.listId === listId);
    const getAttachmentsOfCard = (cardId) => attachments.filter((attachment) => attachment.cardId === cardId);
    const getCardMembershipsOfCard = (cardId) => cardMemberships.filter((cardMembership) => cardMembership.cardId === cardId);
    const getCardSubscriptionsOfCard = (cardId) => cardSubscriptions.filter((cardSubscription) => cardSubscription.cardId === cardId);
    const getCardLabelsOfCard = (cardId) => cardLabels.filter((cardLabel) => cardLabel.cardId === cardId);
    const getTasksOfCard = (cardId) => tasks.filter((task) => task.cardId === cardId);
    const getTaskMembershipsOfTask = (taskId) => taskMemberships.filter((taskMembership) => taskMembership.taskId === taskId);
    const getCommentsOfCard = (cardId) => comments.filter((comment) => comment.cardId === cardId);
    const getActionsOfCard = (cardId) => actions.filter((action) => action.cardId === cardId);
    const getActionsOfList = (listId) => actions.filter((action) => action.listId === listId && !action.cardId);
    const getActionsOfBoard = (boardId) => actions.filter((action) => action.boardId === boardId && !action.listId && !action.cardId);

    const importUsers = async () => {
      return Promise.all(
        users.map(async (user) => {
          // TODO matching by id should be used only for the same instance - add instance identifier to the export data
          const existingUserById = await sails.helpers.users.getOne(user.id);
          if (existingUserById) {
            allUsers[user.id] = existingUserById;
            return;
          }
          const existingUserByEmail = await sails.helpers.users.getOneByEmailOrUsername(user.email);
          if (existingUserByEmail) {
            allUsers[user.id] = existingUserByEmail;
            return;
          }
          if (inputs.importNonExistingUsers) {
            let fileData;
            let avatarData;
            if (user.avatar) {
              avatarData = parseJSON(user.avatar);
              if (avatarData) {
                const dirPath = sails.helpers.utils.resolveWithinDir(inputs.importTempDir, ['user-avatars', avatarData.dirname, `original.${avatarData.extension}`]);
                const metadata = {
                  fd: dirPath,
                  filename: `original.${avatarData.extension}`,
                };
                fileData = await sails.helpers.users.processUploadedAvatarFile(metadata);
              }
            }
            const newUser = await User.create({
              name: user.name,
              email: user.email,
              avatar: fileData && fileData.dirname ? { dirname: fileData.dirname, extension: avatarData.extension } : null,
              createdById: currentUser.id,
            })
              .intercept(
                {
                  message: 'Unexpected error from database adapter: conflicting key value violates exclusion constraint "user_email_unique"',
                },
                'emailAlreadyInUse',
              )
              .fetch();

            await sails.helpers.userPrefs.createOne.with({ values: { id: newUser.id }, currentUser });

            allUsers[user.id] = newUser;
          }
        }),
      );
    };

    const importProjectManagers = async () => {
      return Promise.all(
        projectManagers.map(async (projectManager) => {
          if (allUsers[projectManager.userId]) {
            const updatedAt = parseJSON(projectManager.updatedAt);
            const newProjectManager = await ProjectManager.create({
              projectId: inputs.board.projectId,
              userId: allUsers[projectManager.userId].id,
              createdAt: parseJSON(projectManager.createdAt),
              createdById: allUsers[projectManager.createdById]?.id ?? currentUser.id,
              updatedAt,
              updatedById: updatedAt && (allUsers[projectManager.updatedById]?.id ?? currentUser.id),
            })
              .tolerate('E_UNIQUE')
              .fetch();

            if (newProjectManager) {
              const projectRelatedUserIds = await sails.helpers.projects.getManagerAndBoardMemberUserIds(inputs.board.projectId);

              const userPrefs = await sails.helpers.userPrefs.getOne.with({ criteria: { id: allUsers[projectManager.userId].id }, currentUser });
              await sails.helpers.projectMemberships.createOne
                .with({
                  values: {
                    projectId: inputs.board.projectId,
                    userId: allUsers[projectManager.userId].id,
                    isSubscribed: userPrefs?.subscribeToNewProjects || false,
                  },
                  currentUser,
                })
                .tolerate('E_UNIQUE');

              projectRelatedUserIds.forEach((userId) => {
                sails.sockets.broadcast(
                  `user:${userId}`,
                  'projectManagerCreate',
                  {
                    item: newProjectManager,
                  },
                  inputs.request,
                );
              });

              importedProjectManagers[projectManager.id] = newProjectManager;
            }
          }
        }),
      );
    };

    const importBoardMemberships = async () => {
      return Promise.all(
        boardMemberships.map(async (boardMembership) => {
          if (allUsers[boardMembership.userId]) {
            const updatedAt = parseJSON(boardMembership.updatedAt);
            const userPrefs = await sails.helpers.userPrefs.getOne.with({ criteria: { id: allUsers[boardMembership.userId].id }, currentUser });
            const newBoardMembership = await BoardMembership.create({
              boardId: inputs.board.id,
              userId: allUsers[boardMembership.userId].id,
              role: boardMembership.role,
              ...(boardMembership.canComment !== '' && { canComment: boardMembership.canComment }),
              isSubscribed: userPrefs?.subscribeToNewBoards || false,
              createdAt: parseJSON(boardMembership.createdAt),
              createdById: allUsers[boardMembership.createdById]?.id ?? currentUser.id,
              updatedAt,
              updatedById: updatedAt && (allUsers[boardMembership.updatedById]?.id ?? currentUser.id),
            })
              .tolerate('E_UNIQUE')
              .fetch();

            if (newBoardMembership) {
              await sails.helpers.projectMemberships.createOne
                .with({
                  values: {
                    projectId: inputs.board.projectId,
                    userId: allUsers[boardMembership.userId].id,
                    isSubscribed: userPrefs?.subscribeToNewProjects || false,
                  },
                  currentUser,
                })
                .tolerate('E_UNIQUE');

              if (newBoardMembership.userId !== currentUser.id) {
                sails.sockets.broadcast(
                  `user:${newBoardMembership.userId}`,
                  'boardMembershipCreate',
                  {
                    item: newBoardMembership,
                  },
                  inputs.request,
                );
              }

              importedBoardMemberships[boardMembership.id] = newBoardMembership;
            }
          }
        }),
      );
    };

    const importLabels = async () => {
      return Promise.all(
        labels.map(async (label) => {
          const updatedAt = parseJSON(label.updatedAt);
          const newLabel = await Label.create({
            boardId: inputs.board.id,
            name: label.name || null,
            color: toLabelColor(label.color),
            position: label.position,
            createdAt: parseJSON(label.createdAt),
            createdById: allUsers[label.createdById]?.id ?? currentUser.id,
            updatedAt,
            updatedById: updatedAt && (allUsers[label.updatedById]?.id ?? currentUser.id),
          }).fetch();

          importedLabels[label.id] = newLabel;
        }),
      );
    };

    const importAttachments = async (newCard, card) => {
      const attachmentsToImport = getAttachmentsOfCard(card.id);

      const filesData = await Promise.all(
        attachmentsToImport.map((attachment) => {
          const dirPath = sails.helpers.utils.resolveWithinDir(inputs.importTempDir, ['attachments', attachment.dirname, attachment.filename]);
          return sails.helpers.attachments.processUploadedFile({
            fd: dirPath,
            filename: attachment.filename,
          });
        }),
      );

      const attachmentRecords = attachmentsToImport.map((attachment, i) => {
        const updatedAt = parseJSON(attachment.updatedAt);
        return {
          cardId: newCard.id,
          name: attachment.name,
          image: filesData[i].image,
          filename: filesData[i].filename,
          dirname: filesData[i].dirname,
          createdAt: parseJSON(attachment.createdAt),
          createdById: allUsers[attachment.createdById]?.id ?? currentUser.id,
          updatedAt,
          updatedById: updatedAt && (allUsers[attachment.updatedById]?.id ?? currentUser.id),
          // TODO add original attachment author here, migration, attachmentCreate
        };
      });

      const insertedAttachments = await Attachment.createEach(attachmentRecords).fetch();

      attachmentsToImport.forEach((attachment, i) => {
        importedAttachments[attachment.id] = insertedAttachments[i];
      });
    };

    const importCardMemberships = async (newCard, card) => {
      const cardMembershipsToImport = getCardMembershipsOfCard(card.id).filter((cardMembership) => allUsers[cardMembership.userId]);

      const cardMembershipRecords = cardMembershipsToImport.map((cardMembership) => {
        const updatedAt = parseJSON(cardMembership.updatedAt);
        return {
          cardId: newCard.id,
          userId: allUsers[cardMembership.userId].id,
          createdAt: parseJSON(cardMembership.createdAt),
          createdById: allUsers[cardMembership.createdById]?.id ?? currentUser.id,
          updatedAt,
          updatedById: updatedAt && (allUsers[cardMembership.updatedById]?.id ?? currentUser.id),
        };
      });

      const insertedCardMemberships = await CardMembership.createEach(cardMembershipRecords).tolerate('E_UNIQUE').fetch();

      cardMembershipsToImport.forEach((cardMembership, i) => {
        importedCardMemberships[cardMembership.id] = insertedCardMemberships[i];
      });
    };

    const importCardSubscriptions = async (newCard, card) => {
      const cardSubscriptionsToImport = getCardSubscriptionsOfCard(card.id).filter((cardSubscription) => allUsers[cardSubscription.userId]);

      const cardSubscriptionRecords = cardSubscriptionsToImport.map((cardSubscription) => ({
        cardId: newCard.id,
        userId: allUsers[cardSubscription.userId].id,
        isPermanent: cardSubscription.isPermanent,
        createdAt: parseJSON(cardSubscription.createdAt),
        updatedAt: parseJSON(cardSubscription.updatedAt),
      }));

      await CardSubscription.createEach(cardSubscriptionRecords).tolerate('E_UNIQUE');
    };

    const importCardLabels = async (newCard, card) => {
      const cardLabelsToImport = getCardLabelsOfCard(card.id).filter((cardLabel) => importedLabels[cardLabel.labelId]);

      const labelRecords = cardLabelsToImport.map((cardLabel) => {
        const updatedAt = parseJSON(cardLabel.updatedAt);
        return {
          cardId: newCard.id,
          labelId: importedLabels[cardLabel.labelId].id,
          createdAt: parseJSON(cardLabel.createdAt),
          createdById: allUsers[cardLabel.createdById]?.id ?? currentUser.id,
          updatedAt,
          updatedById: updatedAt && (allUsers[cardLabel.updatedById]?.id ?? currentUser.id),
        };
      });

      const insertedCardLabels = await CardLabel.createEach(labelRecords).fetch();

      cardLabelsToImport.forEach((cardLabel, i) => {
        importedCardLabels[cardLabel.id] = insertedCardLabels[i];
      });
    };

    const importTaskMemberships = async (newTask, task) => {
      const taskMembershipsToImport = getTaskMembershipsOfTask(task.id).filter((taskMembership) => allUsers[taskMembership.userId]);

      const taskMembershipRecords = taskMembershipsToImport.map((taskMembership) => {
        const updatedAt = parseJSON(taskMembership.updatedAt);
        return {
          taskId: newTask.id,
          userId: allUsers[taskMembership.userId].id,
          createdAt: parseJSON(taskMembership.createdAt),
          createdById: allUsers[taskMembership.createdById]?.id ?? currentUser.id,
          updatedAt,
          updatedById: updatedAt && (allUsers[taskMembership.updatedById]?.id ?? currentUser.id),
        };
      });

      const insertedTaskMemberships = await TaskMembership.createEach(taskMembershipRecords).tolerate('E_UNIQUE').fetch();

      taskMembershipsToImport.forEach((taskMembership, i) => {
        importedTaskMemberships[taskMembership.id] = insertedTaskMemberships[i];
      });
    };

    const importTasks = async (newCard, card) => {
      const tasksToImport = getTasksOfCard(card.id);

      const taskRecords = tasksToImport.map((task) => {
        const updatedAt = parseJSON(task.updatedAt);
        return {
          cardId: newCard.id,
          position: task.position,
          name: task.name,
          isCompleted: task.isCompleted,
          dueDate: parseJSON(task.dueDate),
          createdAt: parseJSON(task.createdAt),
          createdById: allUsers[task.createdById]?.id ?? currentUser.id,
          updatedAt,
          updatedById: updatedAt && (allUsers[task.updatedById]?.id ?? currentUser.id),
        };
      });

      const insertedTasks = await Task.createEach(taskRecords).fetch();

      await Promise.all(
        tasksToImport.map((task, i) => {
          importedTasks[task.id] = insertedTasks[i];
          return importTaskMemberships(insertedTasks[i], task);
        }),
      );
    };

    const importComments = async (newCard, card) => {
      const commentsToImport = getCommentsOfCard(card.id);

      const commentRecords = commentsToImport.map((comment) => {
        const updatedAt = parseJSON(comment.updatedAt);
        const newData = parseJSON(comment.data);
        if (newData) {
          if (newData.userId) newData.userId = allUsers[newData.userId]?.id ?? null;
          if (newData.text && !allUsers[comment.userId]) {
            newData.text = `${newData.text}\n\n---\n*Imported comment, original author: ${newData.userName ?? 'unknown'}*`;
          }
        }
        return {
          cardId: newCard.id,
          userId: allUsers[comment.userId]?.id ?? currentUser.id,
          data: newData,
          createdAt: parseJSON(comment.createdAt),
          createdById: allUsers[comment.createdById]?.id ?? currentUser.id,
          updatedAt,
          updatedById: updatedAt && (allUsers[comment.updatedById]?.id ?? currentUser.id),
        };
      });

      const insertedComments = await Comment.createEach(commentRecords).fetch();

      commentsToImport.forEach((comment, i) => {
        importedComments[comment.id] = insertedComments[i];
      });
    };

    const importActions = async (actionsToImport, newIds = {}) => {
      const actionRecords = actionsToImport
        .map((action) => {
          if (!Object.values(Action.Types).includes(action.type)) {
            return null;
          }

          const newData = parseJSON(action.data);
          if (newData) {
            if (newData.listId) newData.listId = importedLists[newData.listId]?.id ?? null;
            if (newData.listFromId) newData.listFromId = importedLists[newData.listFromId]?.id ?? null;
            if (newData.listToId) newData.listToId = importedLists[newData.listToId]?.id ?? null;
            if (newData.cardPrevCoverAttachmentId) newData.cardPrevCoverAttachmentId = importedAttachments[newData.cardPrevCoverAttachmentId]?.id ?? null;
            if (newData.cardCoverAttachmentId) newData.cardCoverAttachmentId = importedAttachments[newData.cardCoverAttachmentId]?.id ?? null;
            if (newData.attachmentId) newData.attachmentId = importedAttachments[newData.attachmentId]?.id ?? null;
            if (newData.labelId) newData.labelId = importedLabels[newData.labelId]?.id ?? null;
            if (newData.cardLabelId) newData.cardLabelId = importedCardLabels[newData.cardLabelId]?.id ?? null;
            if (newData.taskId) newData.taskId = importedTasks[newData.taskId]?.id ?? null;
            if (newData.taskMembershipId) newData.taskMembershipId = importedTaskMemberships[newData.taskMembershipId]?.id ?? null;
            if (newData.cardMembershipId) newData.cardMembershipId = importedCardMemberships[newData.cardMembershipId]?.id ?? null;
            if (newData.userId) newData.userId = allUsers[newData.userId]?.id ?? null;
            if (newData.commentId) newData.commentId = importedComments[newData.commentId]?.id ?? null;
            if (newData.boardMembershipId) newData.boardMembershipId = importedBoardMemberships[newData.boardMembershipId]?.id ?? null;
            if (newData.projectManagerId) newData.projectManagerId = importedProjectManagers[newData.projectManagerId]?.id ?? null;
            if (newData.boardId) newData.boardId = newIds?.boardId ?? null;
            if (newData.projectId) newData.projectId = newIds?.projectId ?? null;
          }
          const updatedAt = parseJSON(action.updatedAt);

          return {
            attachmentId: importedAttachments[action.attachmentId]?.id ?? null,
            taskId: importedTasks[action.taskId]?.id ?? null,
            commentId: importedComments[action.commentId]?.id ?? null,
            cardId: newIds?.cardId ?? null,
            listId: newIds?.listId ?? null,
            boardId: newIds?.boardId ?? null,
            projectId: newIds?.projectId ?? null,
            userId: allUsers[action.userId]?.id ?? currentUser.id,
            scope: action.scope,
            type: action.type,
            data: newData,
            createdAt: parseJSON(action.createdAt),
            createdById: allUsers[action.createdById]?.id ?? currentUser.id,
            updatedAt,
            updatedById: updatedAt && (allUsers[action.updatedById]?.id ?? currentUser.id),
          };
        })
        .filter(Boolean);

      if (!actionRecords.length) return;

      await Action.createEach(actionRecords).fetch();
    };

    const importCards = async (newList, list) => {
      const cardsToImport = getCardsOfList(list.id);

      const cardRecords = cardsToImport.map((card) => {
        const updatedAt = parseJSON(card.updatedAt);
        return {
          boardId: inputs.board.id,
          listId: newList.id,
          position: card.position,
          name: card.name,
          description: card.description || null,
          dueDate: parseJSON(card.dueDate),
          commentCount: card.commentCount,
          timer: parseJSON(card.timer),
          isCompleted: newList.isCompleted,
          isCreatedViaApi: !!(inputs.request && inputs.request.apiClient),
          createdAt: parseJSON(card.createdAt),
          createdById: allUsers[card.createdById]?.id ?? currentUser.id,
          updatedAt,
          updatedById: updatedAt && (allUsers[card.updatedById]?.id ?? currentUser.id),
          // TODO add original card author here, migration, cardCreate
        };
      });

      const insertedCards = await Card.createEach(cardRecords).fetch();

      await Promise.all(
        cardsToImport.map(async (card, i) => {
          const newCard = insertedCards[i];
          await Promise.all([
            importAttachments(newCard, card),
            importCardMemberships(newCard, card),
            importCardSubscriptions(newCard, card),
            importCardLabels(newCard, card),
            importTasks(newCard, card),
            importComments(newCard, card),
          ]);
          const actionsToImport = getActionsOfCard(card.id);
          await importActions(actionsToImport, { cardId: newCard.id, listId: newCard.listId, boardId: newCard.boardId, projectId: inputs.board.projectId });

          const coverAttachmentId = importedAttachments[card.coverAttachmentId]?.id ?? null;
          if (coverAttachmentId) {
            await Card.updateOne(newCard.id).set({ updatedAt: null, coverAttachmentId });
          }
        }),
      );
    };

    const importLists = async () => {
      const listRecords = await Promise.all(
        lists.map(async (list) => {
          const updatedAt = parseJSON(list.updatedAt);
          const isKeywordCompleted = await sails.helpers.utils.isCompletedListName(list.name);

          return {
            boardId: inputs.board.id,
            name: list.name,
            position: list.position,
            isCollapsed: list.isCollapsed,
            // CSV fields are strings, so the export's `true` arrives as 'true'
            isCompleted: parseJSON(list.isCompleted) === true || isKeywordCompleted ? true : undefined,
            createdAt: parseJSON(list.createdAt),
            createdById: allUsers[list.createdById]?.id ?? currentUser.id,
            updatedAt,
            updatedById: updatedAt && (allUsers[list.updatedById]?.id ?? currentUser.id),
          };
        }),
      );

      const insertedLists = await List.createEach(listRecords).fetch();

      const hasCompletedList = insertedLists.some((insertedList) => insertedList.isCompleted);
      if (!hasCompletedList) {
        const maxPosition = insertedLists.reduce((max, l) => (l.position > max ? l.position : max), 0);

        const completedList = await List.create({
          boardId: inputs.board.id,
          name: 'common.done',
          position: maxPosition + sails.config.custom.positionGap,
          isCollapsed: false,
          isCompleted: true,
          createdAt: new Date().toUTCString(),
          createdById: currentUser.id,
        }).fetch();

        insertedLists.push(completedList);
      }

      await Promise.all(
        lists.map(async (list, i) => {
          importedLists[list.id] = insertedLists[i];
          const actionsToImport = getActionsOfList(list.id);
          await importActions(actionsToImport, { boardId: inputs.board.id, projectId: inputs.board.projectId, listId: insertedLists[i].id });
          return importCards(insertedLists[i], list);
        }),
      );
    };

    try {
      const importedBackground = parseJSON(boards[0].background);
      const importedBackgroundImage = parseJSON(boards[0].backgroundImage);
      const importedBoardThumbnailImage = parseJSON(boards[0].thumbnailImage);
      let backgroundImage;
      if (importedBackgroundImage) {
        const imagePath = sails.helpers.utils.resolveWithinDir(inputs.importTempDir, ['board-background-images', importedBackgroundImage.dirname, `original.${importedBackgroundImage.extension}`]);
        backgroundImage = await sails.helpers.projects.processUploadedBackgroundImageFile({ fd: imagePath });
      }
      let boardThumbnailImage;
      if (importedBoardThumbnailImage) {
        const imagePath = sails.helpers.utils.resolveWithinDir(inputs.importTempDir, ['board-thumbnail-images', importedBoardThumbnailImage.dirname, `original.${importedBoardThumbnailImage.extension}`]);
        if (fs.existsSync(imagePath)) {
          boardThumbnailImage = await sails.helpers.projects.processUploadedBackgroundImageFile({ fd: imagePath });
        }
      }
      let background = null;
      if (importedBackground?.type === Project.BackgroundTypes.COLOR && isValidColor(importedBackground.color)) {
        background = { type: Project.BackgroundTypes.COLOR, color: importedBackground.color };
      } else if (importedBackground?.type === Project.BackgroundTypes.GRADIENT && Project.BACKGROUND_GRADIENTS.includes(importedBackground.name)) {
        background = { type: Project.BackgroundTypes.GRADIENT, name: importedBackground.name };
      } else if (importedBackground?.type === Project.BackgroundTypes.IMAGE && backgroundImage) {
        background = { type: Project.BackgroundTypes.IMAGE };
      }
      if (background || backgroundImage || boardThumbnailImage) {
        const updatedBoard = await Board.updateOne(inputs.board.id).set({
          ...(background && { background }),
          ...(background && { backgroundImage: backgroundImage || null }),
          ...(boardThumbnailImage && { thumbnail: { type: 'image' }, thumbnailImage: boardThumbnailImage }),
        });
        Object.assign(inputs.board, updatedBoard);
      }
      await importUsers();
      if (inputs.importProjectManagers) {
        await importProjectManagers();
      }
      await importBoardMemberships();
      await importLabels();
      await importLists();
      const boardActions = getActionsOfBoard(boards[0].id);
      await importActions(boardActions, { boardId: inputs.board.id, projectId: inputs.board.projectId });
    } catch (error) {
      sails.log.error('Import from board failed: ', error);
      throw 'importFromBoardFailed';
    }

    if (!inputs.importGettingStartedProject) {
      fs.rmSync(inputs.importTempDir, { recursive: true, force: true });
      fs.rmSync(inputs.importFilePath, { force: true });
    }
  },
};
