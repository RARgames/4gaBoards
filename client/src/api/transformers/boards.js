import rebaseServerUrl from '../../utils/server-url';

const transformImage = (image) =>
  image && {
    ...image,
    ...(image.url && {
      url: rebaseServerUrl(image.url, 'project-background-images'),
    }),
    ...(image.coverUrl && {
      coverUrl: rebaseServerUrl(image.coverUrl, 'project-background-images'),
    }),
  };

// eslint-disable-next-line import-x/prefer-default-export
export const transformBoard = (board) => ({
  ...board,
  ...(board.backgroundImage && {
    backgroundImage: transformImage(board.backgroundImage),
  }),
  ...(board.thumbnailImage && {
    thumbnailImage: transformImage(board.thumbnailImage),
  }),
  ...(board.createdAt && {
    createdAt: new Date(board.createdAt),
  }),
  ...(board.updatedAt && {
    updatedAt: new Date(board.updatedAt),
  }),
});
