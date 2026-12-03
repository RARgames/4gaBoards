const path = require('path');

module.exports = {
  sync: true,

  inputs: {
    baseDir: {
      type: 'string',
      required: true,
    },
    parts: {
      type: 'json',
      required: true,
    },
  },

  exits: {
    invalidFile: {},
  },

  fn(inputs) {
    const { parts } = inputs;
    // Validates that parts contains only safe, individual path components and that the resulting resolved path stays within baseDir
    if (
      !Array.isArray(parts) ||
      parts.some(
        (part) => typeof part !== 'string' || !part || part === '.' || part === '..' || part.includes('\0') || part.includes('/') || part.includes('\\') || path.isAbsolute(part) || /^[a-zA-Z]:/.test(part),
      )
    ) {
      throw 'invalidFile';
    }

    const baseDir = path.resolve(inputs.baseDir);
    const resolvedPath = path.resolve(baseDir, ...parts);
    const relativePath = path.relative(baseDir, resolvedPath);

    if (relativePath === '' || (!relativePath.startsWith('..') && !path.isAbsolute(relativePath))) {
      return resolvedPath;
    }

    throw 'invalidFile';
  },
};
