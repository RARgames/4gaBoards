const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const util = require('util');
const { v4: uuid } = require('uuid');

const execFileAsync = util.promisify(execFile);
const VIDEO_EXTENSIONS = new Set(['.mp4', '.m4v', '.webm', '.mkv', '.mov']);
const THUMBNAIL_WIDTH = 256;
const PORTRAIT_HEIGHT = 320;
const EXTRACT_SIZE = 1024;
const JPEG_QUALITY = 85;

const rmQuiet = (p) => fs.promises.rm(p, { force: true }).catch(() => {});

module.exports = {
  inputs: {
    filePath: {
      type: 'string',
      required: true,
    },
  },

  async fn(inputs) {
    const { maxInputPixels } = sails.config.custom.sharpLimits;
    const timeout = sails.config.custom.thumbnailGenerationTimeoutMs;

    const thumbnailsPath = path.join(path.dirname(inputs.filePath), 'thumbnails');
    const temporaryId = uuid();
    const extractedBase = path.join(thumbnailsPath, `extracted-${temporaryId}`);
    const extractedImagePath = `${extractedBase}.png`;
    let temporaryThumbnailPath;
    let wasExtracted = false;

    const extension = path.extname(inputs.filePath).toLowerCase();
    const isPdf = extension === '.pdf';
    const isVideo = VIDEO_EXTENSIONS.has(extension);

    try {
      let source = inputs.filePath;
      let metadata;

      try {
        metadata = await sharp(source, { animated: true, limitInputPixels: maxInputPixels }).metadata();
      } catch (error) {
        sails.log.debug(`Unable to read image metadata: ${error.message}`);
      }

      const needsExtraction = metadata?.format === 'svg' || isPdf || isVideo;

      if (needsExtraction) {
        if (metadata?.format === 'svg' && !isPdf && !isVideo) {
          return null;
        }

        await fs.promises.mkdir(thumbnailsPath, { recursive: true });

        if (isPdf) {
          await execFileAsync('pdftoppm', ['-f', '1', '-l', '1', '-singlefile', '-scale-to', String(EXTRACT_SIZE), '-png', inputs.filePath, extractedBase], { timeout, windowsHide: true });
        } else {
          await execFileAsync(
            'ffmpeg',
            ['-hide_banner', '-loglevel', 'error', '-y', '-i', inputs.filePath, '-frames:v', '1', '-vf', `scale=${EXTRACT_SIZE}:${EXTRACT_SIZE}:force_original_aspect_ratio=decrease`, extractedImagePath],
            { timeout, windowsHide: true },
          );
        }

        wasExtracted = true;
        source = extractedImagePath;
        metadata = await sharp(source, { limitInputPixels: maxInputPixels }).metadata();
      }

      if (!metadata || metadata.format === 'svg' || metadata.format === 'pdf') {
        return null;
      }

      const swap = metadata.orientation >= 5;
      const rawWidth = metadata.width;
      const rawHeight = metadata.pageHeight || metadata.height;
      const width = swap ? rawHeight : rawWidth;
      const height = swap ? rawWidth : rawHeight;
      const isPortrait = height > width;

      const ext = wasExtracted || metadata.format === 'jpeg' ? 'jpg' : metadata.format;
      const thumbnailPath = path.join(thumbnailsPath, `cover-256.${ext}`);
      temporaryThumbnailPath = path.join(thumbnailsPath, `cover-256-${temporaryId}.${ext}`);

      let pipeline = sharp(source, { animated: !wasExtracted, limitInputPixels: maxInputPixels }).rotate();
      if (wasExtracted) pipeline = pipeline.jpeg({ quality: JPEG_QUALITY });

      const tooSmall = width < THUMBNAIL_WIDTH || (isPortrait && height < PORTRAIT_HEIGHT);

      await fs.promises.mkdir(thumbnailsPath, { recursive: true });
      await pipeline
        .resize(THUMBNAIL_WIDTH, isPortrait ? PORTRAIT_HEIGHT : undefined, {
          fit: 'cover',
          ...(tooSmall && { kernel: sharp.kernel.nearest }),
        })
        .toFile(temporaryThumbnailPath);

      await fs.promises.rename(temporaryThumbnailPath, thumbnailPath);
      temporaryThumbnailPath = undefined;

      const siblings = await fs.promises.readdir(thumbnailsPath);
      await Promise.all(siblings.filter((name) => name.startsWith('cover-256.') && name !== path.basename(thumbnailPath)).map((name) => rmQuiet(path.join(thumbnailsPath, name))));

      return { width, height, thumbnailsExtension: ext, generatedAt: Date.now() };
    } catch (error) {
      sails.log.debug(`Unable to generate attachment thumbnail: ${error.message}`);
      return null;
    } finally {
      await Promise.all([extractedImagePath, temporaryThumbnailPath].filter(Boolean).map(rmQuiet));
    }
  },
};
