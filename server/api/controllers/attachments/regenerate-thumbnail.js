const Errors = {
  NOT_ENOUGH_RIGHTS: { notEnoughRights: 'Not enough rights' },
  ATTACHMENT_NOT_FOUND: { attachmentNotFound: 'Attachment not found' },
  THUMBNAIL_GENERATION_FAILED: { thumbnailGenerationFailed: 'Unable to generate thumbnail' },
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
    notEnoughRights: { responseType: 'forbidden' },
    attachmentNotFound: { responseType: 'notFound' },
    thumbnailGenerationFailed: { responseType: 'unprocessableEntity' },
  },

  async fn(inputs) {
    const { currentUser } = this.req;
    const { attachment, board } = await sails.helpers.attachments.getProjectPath(inputs.id).intercept('pathNotFound', () => Errors.ATTACHMENT_NOT_FOUND);

    const boardMembership = await BoardMembership.findOne({
      boardId: board.id,
      userId: currentUser.id,
    });

    if (!boardMembership) {
      throw Errors.ATTACHMENT_NOT_FOUND; // Forbidden
    }

    if (boardMembership.role !== BoardMembership.Roles.EDITOR) {
      throw Errors.NOT_ENOUGH_RIGHTS;
    }

    const filePath = await sails.helpers.attachments.resolvePath.with({ dirname: attachment.dirname, filename: attachment.filename }).intercept('invalidFile', () => Errors.ATTACHMENT_NOT_FOUND);
    const image = await sails.helpers.attachments.generateThumbnail.with({ filePath });

    if (!image) {
      throw Errors.THUMBNAIL_GENERATION_FAILED;
    }

    const updatedAttachment = await sails.helpers.attachments.updateOne.with({
      values: { image },
      board,
      record: attachment,
      currentUser,
      skipMetaUpdate: true,
      skipActions: true,
      request: this.req,
    });

    if (!updatedAttachment) {
      throw Errors.ATTACHMENT_NOT_FOUND;
    }

    return { item: updatedAttachment };
  },
};
