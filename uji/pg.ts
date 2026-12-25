import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

/**
 * Mengisi DATABASE_URL dengan Postgres sementara di memori, yang hanya sanggup satu koneksi.
 * Isi UJI_DATABASE_URL (database kosong) untuk menguji di Postgres sungguhan.
 */
export async function pgSementara() {
	if (process.env.UJI_DATABASE_URL) {
		process.env.DATABASE_URL = process.env.UJI_DATABASE_URL;
		return async () => {};
	}
	const pg = await PGlite.create();
	const server = new PGLiteSocketServer({ db: pg, host: '127.0.0.1', port: 0 });
	await server.start();
	process.env.DATABASE_URL = `postgres://postgres:postgres@${server.getServerConn()}/postgres?max=1`;
	return async () => {
		await server.stop();
		await pg.close();
	};
}
