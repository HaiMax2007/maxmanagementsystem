import { error } from '@sveltejs/kit';
import { satu } from '#lib/server/db.ts';
import type { RequestHandler } from './$types';

// Selain jenis ini selalu diunduh, supaya file HTML atau SVG tidak bisa menjalankan skrip di app.
const BISA_DIBUKA = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export const GET: RequestHandler = async ({ params }) => {
	const file = await satu<{ kunci: string; nama: string; mime: string; ukuran: number }>(
		'SELECT f.*, m.ukuran FROM materi_file f JOIN materi m ON m.id = f.materi_id WHERE m.id = $1',
		Number(params.id) || 0
	);
	if (!file) error(404, 'File tidak ditemukan');
	const buka = BISA_DIBUKA.includes(file.mime);
	const nama = encodeURIComponent(file.nama).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`);

	let urutan = 0;
	const isi = new ReadableStream<Uint8Array>({
		async pull(aliran) {
			const p = await satu<{ data: Uint8Array }>(
				'SELECT data FROM materi_potongan WHERE kunci = $1 AND urutan = $2',
				file.kunci,
				urutan++
			);
			if (p) aliran.enqueue(new Uint8Array(p.data));
			else aliran.close();
		}
	});
	return new Response(isi, {
		headers: {
			'Content-Type': buka ? file.mime : 'application/octet-stream',
			'Content-Length': String(file.ukuran),
			'Content-Disposition': `${buka ? 'inline' : 'attachment'}; filename*=UTF-8''${nama}`,
			'Cache-Control': 'private, no-cache'
		}
	});
};
