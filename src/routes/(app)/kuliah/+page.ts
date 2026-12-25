import { nomorHari } from '#lib/format.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ url, parent }) => {
	const { hariIni, semester, matkul, jadwal, rekap } = await parent();
	const diminta = Number(url.searchParams.get('semester'));
	const pilih = semester.find((s) => s.nomor === diminta) ?? semester[0];
	const isi = matkul.filter((m) => m.semester_id === pilih?.id);
	return {
		pilih,
		berjalan: pilih === semester[0],
		hariKe: nomorHari(hariIni),
		matkul: isi,
		jadwal: jadwal.filter((j) => isi.some((m) => m.id === j.matkul_id)),
		ip: rekap.tiapSemester.find((s) => s.semester === pilih?.nomor)?.beban
	};
};
