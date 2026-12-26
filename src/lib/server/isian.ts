import { fail, isRedirect, type RequestEvent } from '@sveltejs/kit';
import { hariIni } from '../format.ts';
import { sekaligus } from './db.ts';

/** Kesalahan isian. `bidang` adalah nama input yang perlu diperbaiki. */
export class Salah extends Error {
	bidang?: string;
	constructor(pesan: string, bidang?: string) {
		super(pesan);
		this.bidang = bidang;
	}
}

const mentah = (f: FormData, bidang: string) => {
	const v = f.get(bidang);
	return typeof v === 'string' ? v.replaceAll('\0', '').trim() : '';
};

export function teks(f: FormData, bidang: string, maks = 200) {
	const v = opsional(f, bidang, maks);
	if (!v) throw new Salah('Bagian ini belum diisi.', bidang);
	return v;
}

export function opsional(f: FormData, bidang: string, maks = 200) {
	const v = mentah(f, bidang);
	if (v.length > maks) throw new Salah(`Terlalu panjang, maksimal ${maks} karakter.`, bidang);
	return v;
}

/** Menerima "25.000", "Rp 25.000", atau "25000". Rupiah disimpan bulat, tanpa sen. */
export function rupiah(f: FormData, bidang: string, min = 1) {
	const v = mentah(f, bidang).replace(/^rp\s*/i, '');
	if (!/^\d{1,3}(\.\d{3})+$|^\d+$/.test(v))
		throw new Salah('Isi dengan angka, misalnya 25.000.', bidang);
	const n = Number(v.replaceAll('.', ''));
	if (n < min) throw new Salah(`Jumlah minimal ${min}.`, bidang);
	if (n > 1e12) throw new Salah('Jumlahnya terlalu besar.', bidang);
	return n;
}

export function bulat(f: FormData, bidang: string, min: number, maks: number) {
	const n = Number(mentah(f, bidang) || NaN);
	if (!Number.isInteger(n) || n < min || n > maks)
		throw new Salah(`Isi dengan angka bulat dari ${min} sampai ${maks}.`, bidang);
	return n;
}

export const id = (f: FormData, bidang = 'id') => {
	const n = Number(mentah(f, bidang));
	if (!Number.isInteger(n) || n < 1) throw new Salah('Pilih salah satu.', bidang);
	return n;
};

export function pilihan<T extends string>(f: FormData, bidang: string, opsi: readonly T[]) {
	const v = mentah(f, bidang) as T;
	if (!opsi.includes(v)) throw new Salah('Pilih salah satu.', bidang);
	return v;
}

export function tanggal(f: FormData, bidang: string) {
	const v = mentah(f, bidang);
	const d = new Date(`${v}T00:00:00Z`);
	if (!/^\d{4}-\d\d-\d\d$/.test(v) || isNaN(+d) || d.toISOString().slice(0, 10) !== v)
		throw new Salah('Tanggalnya belum benar.', bidang);
	return v;
}

export function jam(f: FormData, bidang: string) {
	const v = mentah(f, bidang);
	if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw new Salah('Jamnya belum benar.', bidang);
	return v;
}

/** Hari formnya diisi. Bisa lebih awal dari hari ini kalau diisi tanpa internet. */
export const tanggalIsi = (f: FormData) => (f.has('_tanggal') ? tanggal(f, '_tanggal') : hariIni());

/**
 * Service worker memberi tiap simpanan sebuah kunci dan mengirim ulang yang tidak dijawab. Kunci yang sama hanya
 * dikerjakan sekali, jadi tidak ada catatan ganda. Id baris yang dibuat dikabarkan lewat header `x-id`.
 */
async function sekali<T>(kunci: string, event: RequestEvent, kerja: () => T) {
	let hasil: Awaited<T> | undefined;
	let alih: unknown;
	const id = await sekaligus(async ({ jalankan, satu }) => {
		if (await jalankan('INSERT INTO kiriman (kunci) VALUES ($1) ON CONFLICT DO NOTHING', kunci)) {
			try {
				hasil = await kerja();
			} catch (e) {
				if (!isRedirect(e)) throw e; // batal semua
				alih = e;
			}
			// Kalau tidak ada baris baru, isinya `nomor` kiriman ini dan tidak pernah dipakai.
			await jalankan('UPDATE kiriman SET id = lastval() WHERE kunci = $1', kunci);
		}
		return (await satu<{ id: number }>('SELECT id FROM kiriman WHERE kunci = $1', kunci))!.id;
	});
	event.setHeaders({ 'x-id': String(id) });
	if (alih) throw alih;
	return hasil;
}

/** Membungkus form action: kesalahan isian dan bentrokan data menjadi pesan di form. */
export function aksi<E extends RequestEvent, T>(kerja: (f: FormData, event: E) => T) {
	return async (event: E) => {
		try {
			const f = await event.request.formData();
			const kunci = event.request.headers.get('x-kunci');
			return await (kunci ? sekali(kunci, event, () => kerja(f, event)) : kerja(f, event));
		} catch (e) {
			if (e instanceof Salah) return fail(400, { pesan: e.message, bidang: e.bidang });
			// Kode kesalahan Postgres: 23505 data kembar, 23xxx lainnya melanggar hubungan antar tabel.
			const kode = String((e as { code?: string }).code);
			if (kode === '23505') return fail(409, { pesan: 'Sudah ada data yang sama.' });
			if (kode.startsWith('23'))
				return fail(409, { pesan: 'Tidak bisa disimpan karena terhubung dengan data lain. Muat ulang halaman, lalu coba lagi.' });
			throw e;
		}
	};
}

/** Isi `datetime-local`, bentuk "2026-12-24T23:59". */
export function waktu(f: FormData, bidang: string) {
	const [tgl, j] = mentah(f, bidang).split('T');
	const bagian = new FormData();
	bagian.set('t', tgl ?? '');
	bagian.set('j', (j ?? '').slice(0, 5));
	try {
		return `${tanggal(bagian, 't')}T${jam(bagian, 'j')}`;
	} catch {
		throw new Salah('Tanggal atau jamnya belum benar.', bidang);
	}
}
