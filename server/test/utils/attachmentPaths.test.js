const { expect } = require('chai');
const path = require('path');

describe('attachment paths', () => {
  const baseDir = path.resolve(__dirname, 'attachment-paths');

  it('resolves safe path components', () => {
    expect(sails.helpers.utils.resolveWithinDir(baseDir, ['attachment-id', 'photo.png'])).to.equal(path.join(baseDir, 'attachment-id', 'photo.png'));
  });

  ['.', '..', '../outside', '..\\outside', 'nested/file', 'nested\\file', 'C:\\outside', ''].forEach((component) => {
    it(`rejects unsafe path component ${JSON.stringify(component)}`, () => {
      expect(() => sails.helpers.utils.resolveWithinDir(baseDir, [component, 'photo.png'])).to.throw();
    });
  });

  it('rejects unsafe thumbnail extensions', async () => {
    let error;

    try {
      await sails.helpers.attachments.resolvePath.with({
        dirname: 'attachment-id',
        thumbnailExtension: 'jpg/../../../../outside',
      });
    } catch (caughtError) {
      error = caughtError;
    }

    expect(error).to.have.property('code', 'invalidFile');
  });

  it('resolves generated thumbnail formats', async () => {
    const filePath = await sails.helpers.attachments.resolvePath.with({
      dirname: 'attachment-id',
      thumbnailExtension: 'webp',
    });

    expect(filePath).to.equal(path.join(sails.config.custom.attachmentsPath, 'attachment-id', 'thumbnails', 'cover-256.webp'));
  });
});
