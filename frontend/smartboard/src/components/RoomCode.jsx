import QrRoom from './QrRoom.jsx';

export default function RoomCode({ kode, label = 'Kode Room' }) {
  return (
    <div className="arena-room-code">
      <span className="arena-room-label">{label}</span>
      <strong className="arena-room-digits">{kode || '------'}</strong>
      <QrRoom kode={kode} />
    </div>
  );
}
