import { waktuIni } from '#lib/format.ts';
import { db } from '#lib/server/db.ts';
import type { RequestHandler } from './$types';

/**
 * Isi semua tabel untuk dipakai di perangkat tanpa internet, lihat src/service-worker/. Tanpa isi file materi, sesi,
 * dan kata sandi.
 * shortcut: selalu semua baris, kirim yang berubah saja kalau ukurannya sudah beberapa MB.
 */
export const GET: RequestHandler = async ({ cookies }) => {
	const disimpan = waktuIni();
	const tabel = await db().begin('isolation level repeatable read read only', async (sql) => {
		const nama = await sql<{ nama: string }[]>`
			SELECT relname AS nama FROM pg_class c
			WHERE relnamespace = current_schema()::regnamespace AND relkind = 'r'
				AND relname NOT IN ('_migrasi', 'sesi', 'masuk_gagal', 'kiriman')
				AND NOT EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid = c.oid AND atttypid = 'bytea'::regtype)
			ORDER BY oid`;
		const isi: string[] = [];
		for (const t of nama) {
			const saring = t.nama === 'pengaturan' ? sql`WHERE kunci <> 'sandi'` : sql``;
			const [b] = await sql<{ isi: string }[]>`SELECT coalesce(json_agg(t), '[]')::text AS isi FROM ${sql(t.nama)} t ${saring}`;
			isi.push(`"${t.nama}":${b.isi}`);
		}
		return isi;
	});
	const kuki = Object.fromEntries(['tema', 'sidebar_state'].map((k) => [k, cookies.get(k)]));
	return new Response(`{"disimpan":"${disimpan}","kuki":${JSON.stringify(kuki)},"tabel":{${tabel}}}`, {
		headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
	});
};
