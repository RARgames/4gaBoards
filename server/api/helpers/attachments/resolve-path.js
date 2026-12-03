const THUMBNAIL_EXTENSIONS = new Set(['avif', 'gif', 'heif', 'jp2', 'jpg', 'jxl', 'png', 'tiff', 'webp']);

module.exports = {
  inputs: {
    dirname: {
      type: 'string',
      required: true,
    },
    filename: {
      type: 'string',
    },
    thumbnailExtension: {
      type: 'string',
    },
  },

  exits: {
    invalidFile: {},
  },

  async fn(inputs) {
    let parts;

    if (inputs.thumbnailExtension && !inputs.filename) {
      if (!THUMBNAIL_EXTENSIONS.has(inputs.thumbnailExtension)) {
        throw 'invalidFile';
      }

      parts = [inputs.dirname, 'thumbnails', `cover-256.${inputs.thumbnailExtension}`];
    } else if (inputs.filename && !inputs.thumbnailExtension) {
      parts = [inputs.dirname, inputs.filename];
    } else {
      throw 'invalidFile';
    }

    return sails.helpers.utils.resolveWithinDir(sails.config.custom.attachmentsPath, parts);
  },
};
