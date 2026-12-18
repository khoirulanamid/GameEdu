import { QRCodeSVG } from 'qrcode.react';

export default function QrRoom({ kode }) {
  if (!kode) return null;
  return (
    <div className="arena-room-qr" title={`QR kode room ${kode}`}>
      <QRCodeSVG value={String(kode)} size={92} marginSize={1} />
      <span>Pindai dari HP siswa</span>
    </div>
  );
}
