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
export const transformProject = (project) => ({
  ...project,
  ...(project.backgroundImage && {
    backgroundImage: transformImage(project.backgroundImage),
  }),
  ...(project.thumbnailImage && {
    thumbnailImage: transformImage(project.thumbnailImage),
  }),
  ...(project.createdAt && {
    createdAt: new Date(project.createdAt),
  }),
  ...(project.updatedAt && {
    updatedAt: new Date(project.updatedAt),
  }),
});
