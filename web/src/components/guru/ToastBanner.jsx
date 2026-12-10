import { useEffect } from 'react';

export default function ToastBanner({ message, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="dolan-toast" role="status">
      <span className="dolan-toast-icon" aria-hidden="true">
        ✓
      </span>
      <span className="dolan-toast-message">{message}</span>
      <button
        type="button"
        className="dolan-toast-close"
        onClick={onClose}
        aria-label="Tutup notifikasi"
      >
        ×
      </button>
    </div>
  );
}
