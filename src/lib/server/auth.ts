import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { bacaPengaturan, jalankan, satu, simpanPengaturan } from './db.ts';

const hitung = promisify<string, Buffer, number, Buffer>(scrypt);
const UMUR_SESI = 90 * 24 * 60 * 60; // detik

export const sudahPunyaSandi = async () => (await bacaPengaturan('sandi')) !== undefined;

export async function aturSandi(sandi: string) {
	const garam = randomBytes(16);
	const hash = await hitung(sandi, garam, 64);
	await simpanPengaturan('sandi', `${garam.toString('hex')}:${hash.toString('hex')}`);
	await jalankan('DELETE FROM sesi');
}

export async function sandiCocok(sandi: string) {
	const [garam, hash] = ((await bacaPengaturan('sandi')) ?? '').split(':');
	if (!hash) return false;
	return timingSafeEqual(
		await hitung(sandi, Buffer.from(garam, 'hex'), 64),
		Buffer.from(hash, 'hex')
	);
}

// Yang disimpan hanya hash token, jadi berkas backup tidak bisa dipakai untuk masuk.
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
const sekarang = () => Math.floor(Date.now() / 1000);

export async function buatSesi() {
	const token = randomBytes(32).toString('base64url');
	await jalankan('DELETE FROM sesi WHERE kedaluwarsa < $1', sekarang());
	await jalankan('INSERT INTO sesi VALUES ($1, $2)', hashToken(token), sekarang() + UMUR_SESI);
	return { token, umur: UMUR_SESI };
}

export const sesiSah = async (token: string | undefined) =>
	!!token &&
	!!(await satu('SELECT 1 FROM sesi WHERE hash = $1 AND kedaluwarsa > $2', hashToken(token), sekarang()));

export const hapusSesi = (token: string) =>
	jalankan('DELETE FROM sesi WHERE hash = $1', hashToken(token));

/**
 * Setelah 5 kali gagal, satu percobaan per menit. Dicatat sebelum kata sandi diperiksa dan dalam
 * satu perintah, supaya banyak percobaan bersamaan tidak lolos. Mengembalikan sisa detik menunggu.
 */
export async function catatPercobaan(ip: string) {
	const boleh = await jalankan(
		`INSERT INTO masuk_gagal VALUES ($1, 1, $2)
		 ON CONFLICT (ip) DO UPDATE SET kali = masuk_gagal.kali + 1, sampai = excluded.sampai
		 WHERE masuk_gagal.kali < 5 OR masuk_gagal.sampai <= $3`,
		ip,
		sekarang() + 60,
		sekarang()
	);
	if (boleh) return 0;
	const g = await satu<{ sampai: number }>('SELECT sampai FROM masuk_gagal WHERE ip = $1', ip);
	return Math.max(1, (g?.sampai ?? 0) - sekarang());
}

export const lupakanPercobaan = (ip: string) =>
	jalankan('DELETE FROM masuk_gagal WHERE ip = $1 OR sampai < $2', ip, sekarang() - 86_400);
