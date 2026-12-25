import { hariIni } from '#lib/format.ts';
import { db } from '#lib/server/db.ts';
import type { RequestHandler } from './$types';

/**
 * Satu baris JSON per baris tabel, dipadatkan dengan gzip. Dibaca lagi oleh `alat/pulihkan.mjs`.
 * Tabel diurutkan sesuai waktu dibuat, jadi tabel induk selalu lebih dulu.
 */
export const GET: RequestHandler = async () => {
	const { readable, writable } = new TransformStream<string, string>();
	const tulis = writable.getWriter();
	db()
		.begin('isolation level repeatable read read only', async (sql) => {
			const tabel = await sql<{ nama: string; berat: boolean }[]>`
				SELECT relname AS nama, EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid = c.oid AND atttypid = 'bytea'::regtype) AS berat
				FROM pg_class c WHERE relnamespace = current_schema()::regnamespace AND relkind = 'r' ORDER BY oid`;
			for (const { nama, berat } of tabel)
				for await (const baris of sql`SELECT to_json(t)::text AS isi FROM ${sql(nama)} t`.cursor(berat ? 1 : 500))
					await tulis.write(baris.map((b) => `{"tabel":"${nama}","baris":${b.isi}}\n`).join(''));
			// Tanpa baris ini berarti unduhannya terpotong.
			await tulis.write('{"selesai":true}\n');
		})
		.then(() => tulis.close())
		.catch((e) => tulis.abort(e).catch(() => {}));

	return new Response(
		readable.pipeThrough(new TextEncoderStream()).pipeThrough(new CompressionStream('gzip') as TransformStream<Uint8Array, Uint8Array<ArrayBuffer>>),
		{
			headers: {
				'Content-Type': 'application/gzip',
				'Content-Disposition': `attachment; filename="max-${hariIni()}.jsonl.gz"`,
				'Cache-Control': 'no-store'
			}
		}
	);
};
