import { error } from '@sveltejs/kit';
import { geserHari, hariIni } from '#lib/format.ts';
import { jalankan } from '#lib/server/db.ts';
import { MAKS_FILE, POTONGAN } from '../../unggah.ts';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = async ({ request, url }) => {
	const kunci = url.searchParams.get('kunci') ?? '';
	const urutan = Number(url.searchParams.get('urutan') ?? NaN);
	if (!/^[0-9a-f-]{36}$/.test(kunci) || !Number.isInteger(urutan) || urutan < 0 || urutan * POTONGAN >= MAKS_FILE)
		error(400, 'Potongan file tidak dikenal');
	const data = new Uint8Array(await request.arrayBuffer());
	if (!data.length || data.length > POTONGAN) error(413, 'Potongan file terlalu besar');

	if (urutan === 0) {
		// Sisa unggahan yang terputus.
		await jalankan('DELETE FROM materi_file WHERE materi_id IS NULL AND dibuat < $1', geserHari(hariIni(), -1));
		await jalankan('INSERT INTO materi_file (kunci, dibuat) VALUES ($1, $2)', kunci, hariIni());
	}
	const masuk = await jalankan(
		`INSERT INTO materi_potongan
		 SELECT kunci, $2::int, $3::bytea FROM materi_file WHERE kunci = $1 AND materi_id IS NULL`,
		kunci,
		urutan,
		data
	);
	if (!masuk) error(409, 'Unggahan tidak ditemukan');
	return new Response(null, { status: 204 });
};
