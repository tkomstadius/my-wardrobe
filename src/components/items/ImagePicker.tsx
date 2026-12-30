import { useEffect } from 'react';
import { LuCamera, LuPencil } from 'react-icons/lu';
import { useImageUpload } from '../../hooks/useImageUpload';
import { cx, Spinner } from '../ui';
import styles from './ItemForm.module.css';

/** Photo field that submits a compressed data URL (or the unchanged original URL) as `imageUrl` */
export function ImagePicker({ originalImageUrl }: { originalImageUrl?: string }) {
  const { imagePreview, setImagePreview, handleImageUpload, isUploading } = useImageUpload();

  useEffect(() => {
    if (originalImageUrl) setImagePreview(originalImageUrl);
  }, [originalImageUrl, setImagePreview]);

  return (
    <label className={cx(styles.photo, imagePreview && styles.filled)}>
      {isUploading ? (
        <Spinner />
      ) : imagePreview ? (
        <>
          <img src={imagePreview} alt="Preview" />
          <span className={styles.photoChange}>
            <LuPencil /> Change photo
          </span>
        </>
      ) : (
        <span className={styles.photoHint}>
          <LuCamera />
          Add a photo
        </span>
      )}
      <input type="file" accept="image/*" onChange={handleImageUpload} />
      <input type="hidden" name="imageUrl" value={imagePreview} />
    </label>
  );
}
