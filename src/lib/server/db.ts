import postgres from 'postgres';

type Isi = string | number | null | Uint8Array;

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

type Sql = postgres.Sql | postgres.TransactionSql;
const alat = (sql: () => Sql) => ({
	semua: async <T>(q: string, ...isi: Isi[]) => [...(await sql().unsafe(q, isi))] as T[],
	satu: async <T>(q: string, ...isi: Isi[]) => (await sql().unsafe(q, isi))[0] as T | undefined,
	/** Mengembalikan jumlah baris yang berubah. */
	jalankan: async (q: string, ...isi: Isi[]) => (await sql().unsafe(q, isi)).count
});
export type Alat = ReturnType<typeof alat>;

export const { semua, satu, jalankan } = alat(db);

/** Semua berhasil atau semua batal. Di dalamnya pakai fungsi dari `t`, bukan yang diimpor. */
export const sekaligus = <T>(kerja: (t: Alat) => Promise<T>) =>
	db().begin((sql) => kerja(alat(() => sql))) as Promise<T>;

export const migrasiInti = [
	`CREATE TABLE pengaturan (kunci TEXT PRIMARY KEY, nilai TEXT NOT NULL);
	 CREATE TABLE sesi (hash TEXT PRIMARY KEY, kedaluwarsa BIGINT NOT NULL);
	 CREATE TABLE masuk_gagal (ip TEXT PRIMARY KEY, kali INTEGER NOT NULL, sampai BIGINT NOT NULL);`
];

/** Menjalankan migrasi yang belum pernah dijalankan. Tambahkan di akhir daftar, jangan ubah yang lama. */
export const migrasikan = (modul: { id: string; migrasi: string[] }[], t?: Alat) =>
	t ? jalankanMigrasi(modul, t) : sekaligus((t) => jalankanMigrasi(modul, t));

async function jalankanMigrasi(modul: { id: string; migrasi: string[] }[], { jalankan, semua }: Alat) {
	// Dua server yang mulai bersamaan bergiliran di sini.
	await jalankan('SELECT pg_advisory_xact_lock(7291)');
	await jalankan('CREATE TABLE IF NOT EXISTS _migrasi (modul TEXT PRIMARY KEY, versi INTEGER NOT NULL)');
	const versi = new Map(
		(await semua<{ modul: string; versi: number }>('SELECT * FROM _migrasi')).map((m) => [m.modul, m.versi])
	);
	const tertinggal = modul.filter((m) => m.migrasi.length > (versi.get(m.id) ?? 0));
	for (const m of tertinggal) {
		for (const sql of m.migrasi.slice(versi.get(m.id) ?? 0)) await jalankan(sql);
		await jalankan(
			'INSERT INTO _migrasi VALUES ($1, $2) ON CONFLICT (modul) DO UPDATE SET versi = excluded.versi',
			m.id,
			m.migrasi.length
		);
	}
	// Tanpa RLS, tabel bisa dibaca lewat Data API Supabase. App masuk sebagai pemilik tabel, jadi tidak terpengaruh.
	if (tertinggal.length)
		await jalankan(`DO $$ DECLARE t regclass; BEGIN
			FOR t IN SELECT oid FROM pg_class WHERE relnamespace = current_schema()::regnamespace AND relkind = 'r' AND NOT relrowsecurity
			LOOP EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', t); END LOOP;
		END $$`);
}

export const bacaPengaturan = async (kunci: string) =>
	(await satu<{ nilai: string }>('SELECT nilai FROM pengaturan WHERE kunci = $1', kunci))?.nilai;

export const simpanPengaturan = (kunci: string, nilai: string) =>
	jalankan(
		'INSERT INTO pengaturan VALUES ($1, $2) ON CONFLICT (kunci) DO UPDATE SET nilai = excluded.nilai',
		kunci,
		nilai
	);
