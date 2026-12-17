import { useEffect } from 'react';

export default function ConfirmModal({
  title,
  description,
  itemTitle,
  itemMeta,
  warningText,
  confirmLabel = 'Hapus',
  submittingLabel = 'Menghapus...',
  confirmButtonClass = 'dolan-btn-danger',
  submitting = false,
  onBatal,
  onKonfirmasi,
}) {
  useEffect(() => {
    const tutupDenganEscape = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onBatal();
      }
    };
    window.addEventListener('keydown', tutupDenganEscape);
    return () => window.removeEventListener('keydown', tutupDenganEscape);
  }, [onBatal, submitting]);

  return (
    <div
      className="dolan-modal-overlay"
      onClick={() => {
        if (!submitting) onBatal();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="dolan-modal-card" onClick={(e) => e.stopPropagation()}>
        <h2 className="dolan-modal-title">{title}</h2>
        <p className="dolan-modal-desc">{description}</p>
        {itemTitle && <div className="dolan-modal-item">{itemTitle}</div>}
        {itemMeta && <p className="dolan-modal-meta">{itemMeta}</p>}
        {warningText && (
          <div className="dolan-modal-warning" role="alert">
            {warningText}
          </div>
        )}
        <div className="dolan-modal-actions">
          <button
            type="button"
            className="dolan-btn-secondary"
            onClick={onBatal}
            disabled={submitting}
          >
            Batal
          </button>
          <button
            type="button"
            className={confirmButtonClass}
            onClick={onKonfirmasi}
            disabled={submitting}
            autoFocus
          >
            {submitting ? submittingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
