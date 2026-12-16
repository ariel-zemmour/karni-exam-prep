import { useRef, useState } from 'react';
import { he } from '../i18n/he';
import { AVATARS } from './avatars';

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

/**
 * Avatar choice + optional upload (§23.5–23.6). Uploads are redrawn on a
 * 256px canvas (resized, metadata stripped) before saving; the session
 * never stores the original file.
 */
export default function AvatarPicker({
  avatarId,
  pictureDataUrl,
  onAvatarChange,
  onPictureChange,
}: {
  avatarId: string | null;
  pictureDataUrl: string | null;
  onAvatarChange: (id: string) => void;
  onPictureChange: (dataUrl: string | null) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(he.profile.pictureTooLarge);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        onPictureChange(canvas.toDataURL('image/jpeg', 0.85));
      } catch {
        setError(he.profile.pictureTooLarge);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError(he.profile.pictureTooLarge);
    };
    img.src = url;
  };

  return (
    <div>
      <div className="avatar-grid" role="radiogroup" aria-label={he.profile.picture}>
        {AVATARS.map((avatar) => (
          <button
            key={avatar.id}
            type="button"
            role="radio"
            aria-checked={!pictureDataUrl && avatarId === avatar.id}
            className={
              !pictureDataUrl && avatarId === avatar.id ? 'avatar-option selected' : 'avatar-option'
            }
            onClick={() => {
              onPictureChange(null);
              onAvatarChange(avatar.id);
            }}
          >
            <img src={avatar.src} alt="" width={56} height={56} />
          </button>
        ))}
        {pictureDataUrl ? (
          <span className="avatar-option selected" aria-hidden="true">
            <img src={pictureDataUrl} alt="" width={56} height={56} />
          </span>
        ) : null}
      </div>
      <div className="chip-row" style={{ marginTop: 10 }}>
        <button
          type="button"
          className="chip-button small-chip"
          onClick={() => fileRef.current?.click()}
        >
          📷 {he.profile.uploadPicture}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          aria-label={he.profile.uploadPicture}
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
