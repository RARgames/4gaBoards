const { default: filenamify } = require('filenamify');
const fs = require('fs');
const path = require('path');
const { v4: uuid } = require('uuid');

const moveFile = async (...args) => {
  const moveFileModule = await import('move-file');
  return moveFileModule.moveFile(...args);
};

module.exports = {
  inputs: {
    file: {
      type: 'json',
      required: true,
    },
    copyFile: {
      type: 'boolean',
      defaultsTo: true,
    },
  },

  async fn(inputs) {
    const dirname = uuid();
    const filename = filenamify(inputs.file.filename);
    const rootPath = path.join(sails.config.custom.attachmentsPath, dirname);
    const filePath = path.join(rootPath, filename);

    fs.mkdirSync(rootPath);
    if (inputs.copyFile) {
      fs.copyFileSync(inputs.file.fd, filePath);
    } else {
      await moveFile(inputs.file.fd, filePath);
    }

    const image = await sails.helpers.attachments.generateThumbnail.with({ filePath });

    return {
      dirname,
      filename,
      image,
      name: inputs.file.filename,
    };
  },
};
