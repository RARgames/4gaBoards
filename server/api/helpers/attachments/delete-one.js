const rimraf = require('rimraf');

module.exports = {
  inputs: {
    record: {
      type: 'ref',
      required: true,
    },
    board: {
      type: 'ref',
      required: true,
    },
    card: {
      type: 'ref',
      required: true,
    },
    currentUser: {
      type: 'ref',
      required: true,
    },
    skipMetaUpdate: {
      type: 'boolean',
      defaultsTo: false,
    },
    request: {
      type: 'ref',
    },
  },

  async fn(inputs) {
    const { currentUser, skipMetaUpdate } = inputs;

    if (inputs.record.id === inputs.card.coverAttachmentId) {
      await sails.helpers.cards.updateOne.with({
        record: inputs.card,
        values: {
          coverAttachmentId: null,
        },
        currentUser,
        request: inputs.request,
      });
    }

    await Attachment.updateOne(inputs.record.id).set({ updatedById: currentUser.id });
    const attachment = await Attachment.archiveOne(inputs.record.id);

    if (attachment) {
      const sameDirnameAttachments = await Attachment.find({
        dirname: attachment.dirname,
      });
      if (sameDirnameAttachments.length === 0) {
        try {
          const attachmentDir = sails.helpers.utils.resolveWithinDir(sails.config.custom.attachmentsPath, [attachment.dirname]);
          rimraf.sync(attachmentDir);
        } catch (error) {
          sails.log.warn(error.stack);
        }
      }

      sails.sockets.broadcast(
        `board:${inputs.board.id}`,
        'attachmentDelete',
        {
          item: attachment,
        },
        inputs.request,
      );

      await sails.helpers.actions.createOne.with({
        values: {
          attachment,
          card: inputs.card,
          scope: Action.Scopes.ATTACHMENT,
          type: Action.Types.CARD_ATTACHMENT_DELETE,
          data: {
            attachmentId: attachment.id,
            attachmentName: attachment.name,
          },
        },
        currentUser,
        request: inputs.request,
      });

      await sails.helpers.cards.updateMeta.with({ id: attachment.cardId, currentUser, skipMetaUpdate });
    }

    return attachment;
  },
};
