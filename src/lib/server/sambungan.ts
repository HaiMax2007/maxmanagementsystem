import { AsyncLocalStorage } from 'node:async_hooks';
import postgres from 'postgres';

// Di service worker, berkas ini diganti oleh src/service-worker/sambungan.ts (lihat vite.config.ts).

/** Transaksi database yang sedang berjalan. */
export const dalam = new AsyncLocalStorage<postgres.TransactionSql>();

let koneksi: postgres.Sql | undefined;

// Dibuka saat pertama dipakai, supaya `vite build` tidak butuh database.
export function db() {
	if (!koneksi) {
		const alamat = process.env.DATABASE_URL;
		if (!alamat) throw new Error('DATABASE_URL belum diisi. Lihat bagian Memasang di README.');
		koneksi = postgres(alamat, {
			prepare: false, // wajib untuk pooler Supabase
			max_pipeline: 1, // pooler Supabase tidak menjawab query yang ditumpuk di satu sambungan
			idle_timeout: 20,
			connect_timeout: 15,
			ssl: ['localhost', '127.0.0.1'].includes(new URL(alamat).hostname) ? false : 'require',
			onnotice: () => {},
			// bigint dan hasil sum() datang sebagai teks. Angka di app ini jauh di bawah batas aman Number.
			types: { angka: { to: 20, from: [20, 1700], serialize: String, parse: Number } }
		});
	}
	return koneksi;
}
