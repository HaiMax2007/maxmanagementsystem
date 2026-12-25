import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, parent }) => {
	const d = await parent();
	const matkul = d.matkul.find((m) => m.id === Number(params.id));
	if (!matkul) error(404, 'Mata kuliah tidak ditemukan');
	const miliknya = (x: { matkul_id: number }) => x.matkul_id === matkul.id;
	return { matkul, jadwal: d.jadwal.filter(miliknya), tugas: d.tugas.filter(miliknya), materi: d.materi.filter(miliknya) };
};
