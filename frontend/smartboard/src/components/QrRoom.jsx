import { QRCodeSVG } from 'qrcode.react';

export default function QrRoom({ kode, ukuran = 92, besar = false }) {
  if (!kode) return null;
  return (
    <div className={`arena-room-qr${besar ? ' besar' : ''}`} title={`QR kode room ${kode}`}>
      <QRCodeSVG value={String(kode)} size={ukuran} marginSize={1} />
      <span>Pindai dari HP siswa</span>
    </div>
  );
}
