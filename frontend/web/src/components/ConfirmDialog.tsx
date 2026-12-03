import { useEffect } from "react";
import type { Soal } from "@gameedu/types";

interface ConfirmDialogProps {
  soal?: Soal;
  title?: string;
  description?: string;
  itemTitle?: string;
  itemMeta?: string;
  confirmLabel?: string;
  ariaLabel?: string;
  onBatal: () => void;
  onKonfirmasi: () => void;
}

export default function ConfirmDialog({
  soal,
  title,
  description,
  itemTitle,
  itemMeta,
  confirmLabel,
  ariaLabel,
  onBatal,
  onKonfirmasi,
}: ConfirmDialogProps) {
  useEffect(() => {
    const tutupDenganEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBatal();
    };
    window.addEventListener("keydown", tutupDenganEscape);
    return () => window.removeEventListener("keydown", tutupDenganEscape);
  }, [onBatal]);

  const judulDialog = title ?? "Hapus soal ini?";
  const deskripsiDialog =
    description ?? "Soal yang dihapus tidak bisa dikembalikan.";
  const teksItem = itemTitle ?? soal?.pertanyaan ?? "";
  const teksMeta =
    itemMeta ??
    (soal ? `${soal.mapel} · ${soal.materi} · Kelas ${soal.kelas}` : "");
  const labelTombol = confirmLabel ?? "Hapus Soal";

  return (
    <div
      className="modal-overlay"
      onClick={onBatal}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel ?? "Konfirmasi hapus soal"}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">{judulDialog}</h2>
        <p className="modal-desc">{deskripsiDialog}</p>
        {teksItem && <div className="modal-soal">{teksItem}</div>}
        {teksMeta && <p className="modal-meta">{teksMeta}</p>}
        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onBatal}>
            Batal
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={onKonfirmasi}
            autoFocus
          >
            {labelTombol}
          </button>
        </div>
      </div>
    </div>
  );
}
