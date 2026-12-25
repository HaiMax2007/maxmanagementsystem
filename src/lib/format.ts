const angka = new Intl.NumberFormat('id-ID');
export const ribuan = (n: number) => angka.format(n);
export const rp = (n: number) => `${n < 0 ? '−' : ''}Rp\u00a0${angka.format(Math.abs(n))}`;

const ringkas = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });
export const rpRingkas = (n: number) => ringkas.format(n);

export const desimal = (n: number) =>
	n.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const ukuran = (b: number) =>
	b < 1024 * 1024
		? `${Math.max(1, Math.round(b / 1024))} KB`
		: `${(b / 1024 / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB`;

// Tanggal disimpan sebagai teks lokal ("2026-12-24"), jadi diproses di UTC agar tidak bergeser.
const utc = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);
const format = (iso: string, o: Intl.DateTimeFormatOptions) =>
	utc(iso).toLocaleDateString('id-ID', { timeZone: 'UTC', ...o });

export const tanggalPanjang = (iso: string) =>
	format(iso, { weekday: 'long', day: 'numeric', month: 'long' });
export const tanggalPendek = (iso: string) => format(iso, { day: 'numeric', month: 'short' });
export const namaBulan = (bulan: string) =>
	format(`${bulan}-01`, { month: 'long', year: 'numeric' });
export const bulanPendek = (bulan: string) => format(`${bulan}-01`, { month: 'short' });

export function geserHari(iso: string, n: number) {
	const d = utc(iso);
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
}
export function geserBulan(bulan: string, n: number) {
	const d = utc(`${bulan}-01`);
	d.setUTCMonth(d.getUTCMonth() + n);
	return d.toISOString().slice(0, 7);
}
export const selisihHari = (dari: string, ke: string) => (+utc(ke) - +utc(dari)) / 86_400_000;

// Server di Vercel memakai jam UTC, jadi zona waktunya ditulis di sini.
const lokal = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta', dateStyle: 'short', timeStyle: 'short' });
/** Tanggal dan jam di Jakarta, bentuk "2026-12-24T23:59". */
export const waktuIni = (d = new Date()) => lokal.format(d).replace(' ', 'T');
export const hariIni = () => waktuIni().slice(0, 10);

/** Senin = 1 sampai Minggu = 7. */
export const nomorHari = (iso: string) => utc(iso).getUTCDay() || 7;
export const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export function jarakHari(iso: string, acuan: string) {
	const n = selisihHari(acuan, iso);
	if (n === 0) return 'hari ini';
	if (n === 1) return 'besok';
	if (n === -1) return 'kemarin';
	return n > 0 ? `${n} hari lagi` : `lewat ${-n} hari`;
}
