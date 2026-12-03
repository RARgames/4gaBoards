import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Gallery, Item as GalleryItem } from 'react-photoswipe-gallery';
import clsx from 'clsx';
import PropTypes from 'prop-types';

import { useToggle } from '../../../lib/hooks';
import { Button, ButtonVariant } from '../../Utils';
import Attachment from './Attachment';
import VideoItem from './VideoItem';

import * as s from './Attachments.module.scss';

const INITIALLY_VISIBLE = 4;
// Formats the server streams with a video content type (see attachments/download)
const VIDEO_EXTENSIONS_REGEX = /\.(mp4|m4v|webm|mkv|mov)$/i;

const Attachments = React.memo(({ items, canEdit, boardMemberships, rightClickContextMenu, onUpdate, onThumbnailRegenerate, onDelete, onCoverUpdate, onGalleryOpen, onGalleryClose, onActivitiesFetch }) => {
  const [t] = useTranslation();
  const [isAllVisible, toggleAllVisible] = useToggle();

  const handleCoverSelect = useCallback(
    (id) => {
      onCoverUpdate(id);
    },
    [onCoverUpdate],
  );

  const handleCoverDeselect = useCallback(() => {
    onCoverUpdate(null);
  }, [onCoverUpdate]);

  const handleUpdate = useCallback(
    (id, data) => {
      onUpdate(id, data);
    },
    [onUpdate],
  );

  const handleDelete = useCallback(
    (id) => {
      onDelete(id);
    },
    [onDelete],
  );

  const handleBeforeGalleryOpen = useCallback(
    (gallery) => {
      onGalleryOpen();

      // Let native video controls (seek bar, volume) handle the pointer instead of the swipe/close gestures
      gallery.on('pointerDown', (e) => {
        if (e.originalEvent.target.closest('video')) {
          e.preventDefault();
        }
      });

      // Stop playback when switching slides, closing removes the video anyway
      gallery.on('change', () => {
        gallery.element.querySelectorAll('video').forEach((video) => video.pause());
      });

      gallery.on('destroy', () => {
        onGalleryClose();
      });
    },
    [onGalleryOpen, onGalleryClose],
  );

  const handleToggleAllVisibleClick = useCallback(() => {
    toggleAllVisible();
  }, [toggleAllVisible]);

  const galleryItemsNode = items.map((item, index) => {
    const isPdf = item.url && item.url.endsWith('.pdf');
    const isVideo = item.url && VIDEO_EXTENSIONS_REGEX.test(item.url);

    let props;
    if (item.image && !isPdf && !isVideo) {
      props = item.image;
    } else if (isPdf) {
      props = {
        // eslint-disable-next-line jsx-a11y/alt-text
        content: <object data={item.url} type="application/pdf" className={clsx(s.content, s.contentPdf)} />,
      };
    } else if (isVideo) {
      props = {
        content: <VideoItem url={item.url} className={clsx(s.content, s.contentVideo)} errorClassName={clsx(s.content, s.contentError)} />,
      };
    } else {
      props = {
        content: <span className={clsx(s.content, s.contentError)}>{t('common.thereIsNoPreviewAvailableForThisAttachment')}</span>,
      };
    }

    const isVisible = isAllVisible || index < INITIALLY_VISIBLE;

    return (
      <GalleryItem
        {...props} // eslint-disable-line react/jsx-props-no-spreading
        key={item.id}
        original={isPdf || isVideo ? `${item.url}?download=true` : item.url}
        caption={item.name}
      >
        {({ ref, open }) =>
          isVisible ? (
            <Attachment
              ref={ref}
              name={item.name}
              url={item.url}
              coverUrl={item.coverUrl}
              isCover={item.isCover}
              isPersisted={item.isPersisted}
              canEdit={canEdit}
              activities={item.activities}
              isActivitiesFetching={item.isActivitiesFetching}
              isAllActivitiesFetched={item.isAllActivitiesFetched}
              isThumbnailRegenerating={item.isThumbnailRegenerating}
              lastActivityId={item.lastActivityId}
              createdAt={item.createdAt}
              createdBy={item.createdBy}
              updatedAt={item.updatedAt}
              updatedBy={item.updatedBy}
              boardMemberships={boardMemberships}
              rightClickContextMenu={rightClickContextMenu}
              onClick={item.image || isPdf || isVideo ? open : undefined}
              onCoverSelect={() => handleCoverSelect(item.id)}
              onCoverDeselect={handleCoverDeselect}
              onUpdate={(data) => handleUpdate(item.id, data)}
              onThumbnailRegenerate={() => onThumbnailRegenerate(item.id)}
              onDelete={() => handleDelete(item.id)}
              onActivitiesFetch={() => onActivitiesFetch(item.id)}
            />
          ) : (
            <span ref={ref} />
          )
        }
      </GalleryItem>
    );
  });

  return (
    <>
      <Gallery
        withCaption
        withDownloadButton
        options={{
          wheelToZoom: true,
          showHideAnimationType: 'none',
          closeTitle: '',
          zoomTitle: '',
          arrowPrevTitle: '',
          arrowNextTitle: '',
          errorMsg: '',
        }}
        onBeforeOpen={handleBeforeGalleryOpen}
      >
        {galleryItemsNode}
      </Gallery>
      {items.length > INITIALLY_VISIBLE && (
        <Button
          variant={ButtonVariant.NoBackground}
          content={isAllVisible ? t('common.showFewerAttachments') : t('common.showAllAttachments', { hidden: items.length - INITIALLY_VISIBLE })}
          className={s.toggleButton}
          onClick={handleToggleAllVisibleClick}
        />
      )}
    </>
  );
});

Attachments.propTypes = {
  items: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  canEdit: PropTypes.bool.isRequired,
  boardMemberships: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  rightClickContextMenu: PropTypes.bool.isRequired,
  onUpdate: PropTypes.func.isRequired,
  onThumbnailRegenerate: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onCoverUpdate: PropTypes.func.isRequired,
  onGalleryOpen: PropTypes.func.isRequired,
  onGalleryClose: PropTypes.func.isRequired,
  onActivitiesFetch: PropTypes.func.isRequired,
};

export default Attachments;
