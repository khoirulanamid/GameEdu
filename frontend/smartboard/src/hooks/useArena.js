import { useCallback, useEffect, useRef, useState } from 'react';
import { ambilDetailSesiArena, ambilTokenSmartboard } from '../services/api.js';
import {
  dengarkanEvent,
  kirimEvent,
  putuskanSocket,
  sambungkanSocket,
} from '../services/socket.js';

export function useArena(kodeRoom) {
  const [sesi, setSesi] = useState(null);
  const sesiRef = useRef(null);
  const [peserta, setPeserta] = useState([]);
  const [daftarSoal, setDaftarSoal] = useState([]);
  const [soalAktif, setSoalAktif] = useState(null);
  const [petakSawah, setPetakSawah] = useState([]);
  const [timGiliran, setTimGiliran] = useState('A');
  const [nomorSawah, setNomorSawah] = useState(1);
  const [sudahJawab, setSudahJawab] = useState({ sudah: 0, total: 0 });
  const [kunciTerbuka, setKunciTerbuka] = useState(null);
  const [pembahasanTerbuka, setPembahasanTerbuka] = useState('');
  const [sisaDetik, setSisaDetik] = useState(0);
  const [fase, setFase] = useState('lobi');
  const [hasilAkhir, setHasilAkhir] = useState(null);
  const [pilihanHidupkan, setPilihanHidupkan] = useState(null);
  const [statusSocket, setStatusSocket] = useState('menghubungkan');
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState('');
  const [hadir, setHadir] = useState([]);
  const [pelanggaran, setPelanggaran] = useState([]);
  const [kabarRoom, setKabarRoom] = useState([]);
  const [emotTerbang, setEmotTerbang] = useState([]);
  const [otomatisBerikutnya, setOtomatisBerikutnya] = useState(() => localStorage.getItem('gameedu-otomatis-berikutnya') === '1');
  const [detikBerikutnya, setDetikBerikutnya] = useState(() => Math.max(1, Number(localStorage.getItem('gameedu-detik-berikutnya') || 5)));
  const [sisaBerikutnya, setSisaBerikutnya] = useState(null);

  const muatDetail = useCallback(async () => {
    setMemuat(true);
    setError('');
    try {
      const detail = await ambilDetailSesiArena(kodeRoom);
      setSesi(detail.sesi);
      sesiRef.current = detail.sesi;
      setPeserta(detail.peserta || []);
      setDaftarSoal(detail.soal || []);
      setPetakSawah(detail.petakSawah || []);
      setSudahJawab((prev) => ({ ...prev, total: (detail.peserta || []).length }));
      if (detail.sesi?.status === 'selesai') {
        setFase('selesai');
      } else if (detail.sesi?.status === 'berlangsung' && (detail.soal || []).length > 0) {
        setFase('lobi');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setMemuat(false);
    }
  }, [kodeRoom]);

  useEffect(() => {
    muatDetail();
  }, [muatDetail]);

  useEffect(() => {
    const token = ambilTokenSmartboard();
    if (!token) return undefined;

    const sock = sambungkanSocket(token);
    setStatusSocket(sock.connected ? 'tersambung' : 'menghubungkan');

    const unsubs = [
      dengarkanEvent('connect', () => {
        setStatusSocket('tersambung');
        kirimEvent('room:join', { kodeRoom, token });
      }),
      dengarkanEvent('connect_error', () => {
        setStatusSocket('menunggu_starter_kit');
      }),
      dengarkanEvent('disconnect', () => {
        setStatusSocket((prev) => (prev === 'menunggu_starter_kit' ? prev : 'terputus'));
      }),
      dengarkanEvent('room:presence', (daftar) => {
        setHadir(Array.isArray(daftar) ? daftar : []);
      }),
      dengarkanEvent('room:player-left', (data) => {
        if (!data?.nama) return;
        const id = Date.now() + Math.random();
        setKabarRoom((prev) => [...prev.slice(-2), { id, teks: `${data.nama} keluar room` }]);
        setTimeout(() => setKabarRoom((prev) => prev.filter((item) => item.id !== id)), 4200);
      }),
      dengarkanEvent('room:pelanggaran', (data) => {
        if (!data?.nama) return;
        const id = Date.now() + Math.random();
        setKabarRoom((prev) => [...prev.slice(-2), { id, teks: `${data.nama} meninggalkan layar (${data.jumlah} kali)` }]);
        setPelanggaran((prev) => { const lain = prev.filter((item) => Number(item.siswaId) !== Number(data.siswaId)); return [...lain, data].sort((a, b) => b.jumlah - a.jumlah); });
        setTimeout(() => setKabarRoom((prev) => prev.filter((item) => item.id !== id)), 6000);
      }),
      dengarkanEvent('room:daftar-pelanggaran', (daftar) => { if (Array.isArray(daftar)) setPelanggaran(daftar); }),
      dengarkanEvent('room:emot', (data) => {
        if (!data?.emot) return;
        const item = { ...data, kiri: 10 + Math.random() * 76 };
        setEmotTerbang((prev) => [...prev.slice(-14), item]);
        setTimeout(() => setEmotTerbang((prev) => prev.filter((x) => x.id !== data.id)), 2800);
      }),
      dengarkanEvent('room:player-joined', (data) => {
        if (!data?.nama) return;
        const idKabar = Date.now() + Math.random();
        setKabarRoom((prev) => [...prev.slice(-2), { id: idKabar, teks: `${data.nama} masuk room` }]);
        setTimeout(() => setKabarRoom((prev) => prev.filter((item) => item.id !== idKabar)), 4200);
        setPeserta((prev) => {
          const sudahAda = prev.some((p) => (data.siswaId && Number(p.siswaId || p.siswa_id) === Number(data.siswaId)) || (p.nama === data.nama && p.tim === data.tim));
          if (sudahAda) return prev;
          const baru = [
            ...prev,
            {
              id: `live-${data.siswaId || data.nama}`,
              siswaId: data.siswaId || null,
              nama: data.nama,
              tim: data.tim || 'A',
              poin: 0,
              tereliminasi: false,
            },
          ];
          setSudahJawab((hitung) => ({ ...hitung, total: baru.length }));
          return baru;
        });
      }),
      dengarkanEvent('game:lobi', () => {
        setFase('lobi');
        setSoalAktif(null);
        setKunciTerbuka(null);
        setPembahasanTerbuka('');
        setHasilAkhir(null);
        setPilihanHidupkan(null);
        setPelanggaran([]);
        setSisaDetik(0);
        setSudahJawab((prev) => ({ sudah: 0, total: prev.total }));
      }),
      dengarkanEvent('question:show', (data) => {
        if (!data) return;
        setFase('soal');
        setKunciTerbuka(null);
        setPembahasanTerbuka('');
        setSoalAktif({
          id: data.soalId || data.id || null,
          nomor: data.nomor || 1,
          teks: data.teks,
          opsi: data.opsi || [],
          durasiDetik: Number(data.durasiDetik || 30),
        });
        setSisaDetik(Number(data.sisaDetik ?? data.durasiDetik ?? 30));
        setSudahJawab((prev) => ({ sudah: Number(data.terjawab || 0), total: Number(data.totalPeserta || prev.total) }));
      }),
      dengarkanEvent('answer:count', (data) => {
        if (!data) return;
        setSudahJawab({
          sudah: Number(data.sudah || 0),
          total: Number(data.total || 0),
        });
      }),
      dengarkanEvent('answer:result', (data) => {
        if (!data) return;
        setFase('reveal');
        if (sesiRef.current?.efek_suara !== 0) {
          try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osilator = ctx.createOscillator();
            osilator.frequency.value = 880;
            osilator.connect(ctx.destination);
            osilator.start();
            osilator.stop(ctx.currentTime + 0.25);
          } catch {}
        }
        setKunciTerbuka(data.kunci || null);
        setPembahasanTerbuka(data.pembahasan || '');
      }),
      dengarkanEvent('leaderboard:update', (daftar) => {
        if (!Array.isArray(daftar)) return;
        setPeserta((prev) =>
          daftar.map((item, idx) => {
            const cocok = prev.find((p) => p.nama === item.nama);
            return {
              id: item.id || cocok?.id || `lb-${idx}`,
              nama: item.nama,
              tim: item.tim || cocok?.tim || 'A',
              poin: Number(item.poin || 0),
              tereliminasi: Boolean(item.tereliminasi ?? cocok?.tereliminasi),
            };
          }),
        );
      }),
      dengarkanEvent('sawah:update', (data) => {
        if (!data) return;
        if (Array.isArray(data.petak)) setPetakSawah(data.petak);
        if (data.timGiliran) setTimGiliran(data.timGiliran);
        if (data.nomor) setNomorSawah(data.nomor);
        if (data.fase === 'pilih') { setSoalAktif(null); setKunciTerbuka(null); setFase('pilih'); setHasilAkhir(null); }
      }),
      dengarkanEvent('sawah:pilihan-hidupkan', (data) => setPilihanHidupkan(data)),
      dengarkanEvent('sawah:hadiah-dipilih', () => setPilihanHidupkan(null)),
      dengarkanEvent('game:end', (data) => {
        setFase('selesai');
        setHasilAkhir(data || null);
        if (Array.isArray(data?.skorAkhir)) {
          setPeserta(data.skorAkhir);
        }
      }),
    ];

    return () => {
      unsubs.forEach((off) => off());
      putuskanSocket();
    };
  }, [kodeRoom]);

  useEffect(() => {
    if (fase !== 'soal' || sisaDetik <= 0) return undefined;
    const timer = setInterval(() => {
      setSisaDetik((detik) => (detik > 0 ? detik - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [fase, sisaDetik]);

  const mulaiGame = useCallback(() => {
    return kirimEvent('game:start', { sesiId: sesi?.id });
  }, [sesi?.id]);

  const ulangGame = useCallback(() => {
    return kirimEvent('game:ulang', { sesiId: sesi?.id });
  }, [sesi?.id]);

  const bukaJawaban = useCallback(
    (soalId) => {
      return kirimEvent('answer:reveal', { soalId: soalId ?? soalAktif?.id });
    },
    [soalAktif],
  );

  const soalBerikutnya = useCallback(() => {
    return kirimEvent('question:next', {});
  }, []);

  useEffect(() => {
    localStorage.setItem('gameedu-otomatis-berikutnya', otomatisBerikutnya ? '1' : '0');
  }, [otomatisBerikutnya]);
  useEffect(() => {
    localStorage.setItem('gameedu-detik-berikutnya', String(detikBerikutnya));
  }, [detikBerikutnya]);

  useEffect(() => {
    if (!otomatisBerikutnya || fase !== 'reveal' || pilihanHidupkan) {
      setSisaBerikutnya(null);
      kirimEvent('question:countdown', { detik: null });
      return undefined;
    }
    setSisaBerikutnya(detikBerikutnya);
    kirimEvent('question:countdown', { detik: detikBerikutnya });
    const timer = setInterval(() => {
      setSisaBerikutnya((detik) => {
        if (detik === null) return null;
        if (detik <= 1) {
          clearInterval(timer);
          kirimEvent('question:countdown', { detik: null });
          kirimEvent('question:next', {});
          return null;
        }
        kirimEvent('question:countdown', { detik: detik - 1 });
        return detik - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [otomatisBerikutnya, fase, pilihanHidupkan, detikBerikutnya, soalAktif?.id]);

  return {
    sesi,
    peserta,
    daftarSoal,
    soalAktif,
    petakSawah,
    timGiliran,
    nomorSawah,
    sudahJawab,
    kunciTerbuka,
    pembahasanTerbuka,
    sisaDetik,
    fase,
    hasilAkhir,
    pilihanHidupkan,
    statusSocket,
    memuat,
    error,
    hadir,
    pelanggaran,
    kabarRoom,
    emotTerbang,
    muatDetail,
    mulaiGame,
    ulangGame,
    bukaJawaban,
    soalBerikutnya,
    otomatisBerikutnya,
    setOtomatisBerikutnya,
    detikBerikutnya,
    setDetikBerikutnya,
    sisaBerikutnya,
  };
}
