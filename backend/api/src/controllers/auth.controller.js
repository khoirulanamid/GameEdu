import * as Guru from '../models/guru.model.js';
import * as Smartboard from '../models/smartboard.model.js';
import { HttpError } from '../utils/httpError.js';
import { cocokPassword, hashPassword } from '../utils/password.js';
import { buatToken } from '../utils/token.js';
import { catatLoginGagal } from '../utils/logLogin.js';
import { ambilPairingSementara, buatPairingSementara } from '../utils/pairingSementara.js';

function formatProfil(guru) {
  return {
    id: guru.id,
    nama: guru.nama,
    email: guru.email,
    mapel: guru.mapel ?? '',
    sekolah: guru.sekolah ?? '',
    peran: guru.peran || 'guru',
    status: guru.status || 'aktif',
    fotoProfil: guru.foto_profil ?? '',
    acakOpsiJawaban: guru.acak_opsi_jawaban === undefined ? true : Boolean(guru.acak_opsi_jawaban),
    tampilkanPembahasan: guru.tampilkan_pembahasan === undefined ? true : Boolean(guru.tampilkan_pembahasan),
    efekSuara: guru.efek_suara === undefined ? true : Boolean(guru.efek_suara),
    keluarOtomatisMenit: guru.keluar_otomatis_menit === undefined ? 30 : Number(guru.keluar_otomatis_menit),
    created_at: guru.created_at,
  };
}

function pastikanTidakManipulasiId(req, guruIdToken) {
  const kandidat = [req.body?.id, req.body?.guru_id, req.body?.guruId, req.query?.guru_id, req.query?.guruId];
  for (const nilai of kandidat) {
    if (nilai !== undefined && nilai !== null && String(nilai).trim() !== '') {
      if (Number(nilai) !== Number(guruIdToken)) {
        throw new HttpError(403, 'Tidak dapat mengakses atau mengubah profil akun lain');
      }
    }
  }
}

export async function loginGuru(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) {
      throw new HttpError(400, 'Email dan kata sandi wajib diisi');
    }

    const guru = await Guru.cariGuruDariEmail(email);
    if (!guru || !cocokPassword(password, guru.password_hash)) {
      await catatLoginGagal(req, email, 'kredensial-salah');
      throw new HttpError(401, 'Email atau kata sandi salah');
    }
    if (guru.status !== 'aktif') {
      await catatLoginGagal(req, email, 'akun-nonaktif');
      throw new HttpError(403, 'Akun dinonaktifkan, hubungi admin');
    }
    const peran = guru.peran === 'admin' ? 'admin' : 'guru';

    const token = buatToken({ sub: guru.id, peran, email: guru.email });
    return res.json({
      data: {
        token,
        guru: {
          id: guru.id,
          nama: guru.nama,
          email: guru.email,
          mapel: guru.mapel,
          sekolah: guru.sekolah,
          peran,
          status: guru.status,
        },
      },
      pesan: 'Berhasil masuk',
    });
  } catch (error) {
    return next(error);
  }
}

export async function pairingSmartboard(req, res, next) {
  try {
    const kodePairing = String(req.body?.kodePairing || '').trim().toUpperCase();
    if (!kodePairing) throw new HttpError(400, 'Kode pairing wajib diisi');

    const smartboard = await Smartboard.hubungkanSmartboard(kodePairing);
    if (!smartboard) throw new HttpError(404, 'Kode pairing tidak ditemukan');

    const token = buatToken(
      { sub: smartboard.id, peran: 'smartboard', guruId: smartboard.guru_id },
      12 * 60 * 60,
    );
    return res.json({
      data: {
        token,
        smartboard: {
          id: smartboard.id,
          guruId: smartboard.guru_id,
          nama: smartboard.nama,
          terakhirAktif: smartboard.terakhir_aktif,
        },
      },
      pesan: 'Smartboard berhasil terhubung',
    });
  } catch (error) {
    return next(error);
  }
}

export async function ambilProfil(req, res, next) {
  try {
    const guru = await Guru.cariGuruDariId(req.guru.id);
    if (!guru) {
      throw new HttpError(404, 'Akun guru tidak ditemukan');
    }
    if (guru.status !== 'aktif') {
      throw new HttpError(403, 'Akun Anda berstatus nonaktif dan tidak dapat mengakses profil');
    }

    return res.json({
      data: formatProfil(guru),
      pesan: 'Profil berhasil diambil',
    });
  } catch (error) {
    return next(error);
  }
}

export async function ubahProfil(req, res, next) {
  try {
    pastikanTidakManipulasiId(req, req.guru.id);

    const body = req.body ?? {};
    const fieldTerlarang = ['peran', 'status', 'email', 'password', 'password_hash'];
    for (const field of fieldTerlarang) {
      if (body[field] !== undefined) {
        throw new HttpError(400, 'Peran, status, email, dan kata sandi tidak dapat diubah lewat endpoint profil');
      }
    }

    const guruSaatIni = await Guru.cariGuruDariId(req.guru.id);
    if (!guruSaatIni) {
      throw new HttpError(404, 'Akun guru tidak ditemukan');
    }
    if (guruSaatIni.status !== 'aktif') {
      throw new HttpError(403, 'Akun Anda berstatus nonaktif dan tidak dapat mengubah profil');
    }

    const nama = typeof body.nama === 'string' ? body.nama.trim() : '';
    if (!nama) {
      throw new HttpError(400, 'Nama lengkap wajib diisi');
    }
    if (nama.length > 100) {
      throw new HttpError(400, 'Nama lengkap maksimal 100 karakter');
    }

    if (body.mapel !== undefined && body.mapel !== null && typeof body.mapel !== 'string') {
      throw new HttpError(400, 'Mata pelajaran harus berupa teks');
    }
    const mapel = typeof body.mapel === 'string' ? body.mapel.trim() : '';
    if (mapel.length > 60) {
      throw new HttpError(400, 'Mata pelajaran maksimal 60 karakter');
    }

    if (body.sekolah !== undefined && body.sekolah !== null && typeof body.sekolah !== 'string') {
      throw new HttpError(400, 'Nama sekolah harus berupa teks');
    }
    const sekolah = typeof body.sekolah === 'string' ? body.sekolah.trim() : '';
    if (sekolah.length > 120) {
      throw new HttpError(400, 'Nama sekolah maksimal 120 karakter');
    }

    const terbaru = await Guru.ubahProfilGuru(req.guru.id, {
      nama,
      mapel: mapel || null,
      sekolah: sekolah || null,
    });

    return res.json({
      data: formatProfil(terbaru),
      pesan: 'Profil berhasil diperbarui',
    });
  } catch (error) {
    return next(error);
  }
}

export async function gantiPassword(req, res, next) {
  try {
    pastikanTidakManipulasiId(req, req.guru.id);

    const body = req.body ?? {};
    const passwordLama = String(body.passwordLama ?? body.password_lama ?? '');
    const passwordBaru = String(body.passwordBaru ?? body.password_baru ?? '');
    const konfirmasiPassword = String(
      body.konfirmasiPassword ?? body.konfirmasi_password ?? '',
    );

    if (!passwordLama || !passwordBaru || !konfirmasiPassword) {
      throw new HttpError(400, 'Kata sandi lama, kata sandi baru, dan konfirmasi wajib diisi');
    }
    if (passwordBaru.length < 6) {
      throw new HttpError(400, 'Kata sandi baru minimal 6 karakter');
    }
    if (passwordBaru.length > 100) {
      throw new HttpError(400, 'Kata sandi baru maksimal 100 karakter');
    }
    if (passwordBaru !== konfirmasiPassword) {
      throw new HttpError(400, 'Konfirmasi kata sandi baru tidak sama');
    }
    if (passwordBaru === passwordLama) {
      throw new HttpError(400, 'Kata sandi baru tidak boleh sama dengan kata sandi lama');
    }

    const guru = await Guru.cariGuruDenganPasswordDariId(req.guru.id);
    if (!guru) {
      throw new HttpError(404, 'Akun guru tidak ditemukan');
    }
    if (guru.status !== 'aktif') {
      throw new HttpError(403, 'Akun Anda berstatus nonaktif dan tidak dapat mengganti kata sandi');
    }
    if (!cocokPassword(passwordLama, guru.password_hash)) {
      throw new HttpError(400, 'Kata sandi lama tidak sesuai');
    }

    const passwordHashBaru = hashPassword(passwordBaru);
    await Guru.ubahPasswordGuru(req.guru.id, passwordHashBaru);

    return res.json({
      data: { diperbarui: true },
      pesan: 'Kata sandi berhasil diperbarui',
    });
  } catch (error) {
    return next(error);
  }
}

export async function hapusAkun(req, res, next) {
  try {
    const password = String(req.body?.password || '');
    if (!password) throw new HttpError(400, 'Kata sandi wajib diisi untuk menghapus akun');
    const guru = await Guru.cariGuruDenganPasswordDariId(req.guru.id);
    if (!guru) throw new HttpError(404, 'Akun guru tidak ditemukan');
    if (!cocokPassword(password, guru.password_hash)) {
      throw new HttpError(400, 'Kata sandi tidak sesuai');
    }
    await Guru.hapusGuru(req.guru.id);
    return res.json({ data: { terhapus: true }, pesan: 'Akun berhasil dihapus' });
  } catch (error) {
    return next(error);
  }
}


export async function ubahFotoProfil(req, res, next) {
  try {
    const fotoProfil = String(req.body?.fotoProfil || '');
    if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(fotoProfil)) {
      throw new HttpError(400, 'Foto profil harus berupa gambar PNG, JPG, WebP, atau GIF');
    }
    if (fotoProfil.length > 1400000) {
      throw new HttpError(400, 'Ukuran foto profil maksimal 1 MB');
    }
    const terbaru = await Guru.ubahFotoProfilGuru(req.guru.id, fotoProfil);
    return res.json({ data: formatProfil(terbaru), pesan: 'Foto profil berhasil disimpan' });
  } catch (error) {
    return next(error);
  }
}


export async function ubahAcakOpsi(req, res, next) {
  try {
    if (typeof req.body?.aktif !== 'boolean') throw new HttpError(400, 'Pilihan acak opsi harus true atau false');
    const terbaru = await Guru.ubahAcakOpsiGuru(req.guru.id, req.body.aktif);
    return res.json({ data: formatProfil(terbaru), pesan: 'Pengaturan acak opsi berhasil disimpan' });
  } catch (error) { return next(error); }
}


export async function ubahPreferensi(req, res, next) {
  try {
    let nilai = req.body?.aktif;
    if (req.body?.kunci === 'keluarOtomatisMenit') {
      nilai = Number(req.body?.nilai);
      if (![0, 15, 30, 60].includes(nilai)) throw new HttpError(400, 'Pilihan keluar otomatis harus 0, 15, 30, atau 60 menit');
    } else if (typeof nilai !== 'boolean') throw new HttpError(400, 'Pilihan harus true atau false');
    const terbaru = await Guru.ubahPreferensiGuru(req.guru.id, req.body.kunci, nilai);
    if (!terbaru) throw new HttpError(400, 'Pengaturan tidak dikenal');
    return res.json({ data: formatProfil(terbaru), pesan: 'Pengaturan berhasil disimpan' });
  } catch (error) { return next(error); }
}

export async function buatKodePairingSementara(req, res, next) {
  try {
    const item = buatPairingSementara();
    return res.status(201).json({
      data: { kodePairing: item.kode, kedaluwarsaPada: new Date(item.kedaluwarsa).toISOString(), berlakuDetik: 60 },
      pesan: 'Kode pairing sementara berhasil dibuat',
    });
  } catch (error) { return next(error); }
}

export async function statusKodePairingSementara(req, res, next) {
  try {
    const item = ambilPairingSementara(req.params.kode);
    if (!item) throw new HttpError(404, 'Kode pairing sudah kedaluwarsa');
    return res.json({
      data: {
        terhubung: Boolean(item.token),
        token: item.token,
        smartboard: item.smartboard,
        kedaluwarsaPada: new Date(item.kedaluwarsa).toISOString(),
      },
      pesan: item.token ? 'Smartboard berhasil terhubung' : 'Menunggu guru menghubungkan smartboard',
    });
  } catch (error) { return next(error); }
}

export async function loginGuruSmartboard(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) throw new HttpError(400, 'Email dan kata sandi wajib diisi');
    const guru = await Guru.cariGuruDariEmail(email);
    if (!guru || !cocokPassword(password, guru.password_hash)) { await catatLoginGagal(req, email, 'kredensial-salah-smartboard'); throw new HttpError(401, 'Email atau kata sandi salah'); }
    if (guru.peran === 'admin') { await catatLoginGagal(req, email, 'admin-di-smartboard'); throw new HttpError(403, 'Akun admin tidak dapat masuk sebagai guru di smartboard'); }
    if (guru.status !== 'aktif') { await catatLoginGagal(req, email, 'akun-nonaktif-smartboard'); throw new HttpError(403, 'Akun dinonaktifkan, hubungi admin'); }
    let daftar = await Smartboard.daftarSmartboardGuru(guru.id);
    let smartboard = daftar[0];
    if (!smartboard) {
      smartboard = await Smartboard.buatSmartboardGuru({
        guruId: guru.id,
        nama: 'Smartboard ruang kelas',
        kodePairing: `SB-${Math.floor(1000 + Math.random() * 9000)}`,
      });
    }
    const token = buatToken({ sub: smartboard.id, peran: 'smartboard', guruId: guru.id }, 12 * 60 * 60);
    return res.json({
      data: { token, smartboard: { id: smartboard.id, guruId: guru.id, nama: smartboard.nama, terakhirAktif: smartboard.terakhir_aktif } },
      pesan: 'Berhasil masuk sebagai guru di smartboard',
    });
  } catch (error) { return next(error); }
}

export async function pengaturanSmartboard(req, res, next) {
  try {
    const papan = await Smartboard.cariSmartboardDariId(req.smartboard.id);
    if (!papan) throw new HttpError(401, 'Smartboard tidak terhubung');
    const guru = await Guru.cariGuruDariId(papan.guru_id);
    return res.json({
      data: { keluarOtomatisMenit: guru?.keluar_otomatis_menit === undefined ? 30 : Number(guru.keluar_otomatis_menit) },
      pesan: 'Pengaturan smartboard',
    });
  } catch (error) { return next(error); }
}
