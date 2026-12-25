import { redirect } from '@sveltejs/kit';
import { hariIni, nomorHari } from '#lib/format.ts';
import { jalankan } from '#lib/server/db.ts';
import { aksi, bulat, id, opsional, teks } from '#lib/server/isian.ts';
import type { Actions, PageServerLoad } from './$types';
import { daftarMatkul, daftarSemester, jadwalSemester, rekapNilai } from './modul.server.ts';

export const load: PageServerLoad = async ({ url }) => {
	const [semester, rekap] = await Promise.all([daftarSemester(), rekapNilai()]);
	const diminta = Number(url.searchParams.get('semester'));
	const pilih = semester.find((s) => s.nomor === diminta) ?? semester[0];
	const [matkul, jadwal] = pilih ? await Promise.all([daftarMatkul(pilih.id), jadwalSemester(pilih.id)]) : [[], []];
	return {
		semester,
		pilih,
		berjalan: pilih === semester[0],
		hariKe: nomorHari(hariIni()),
		matkul,
		jadwal,
		ip: rekap.tiapSemester.find((s) => s.semester === pilih?.nomor)?.beban
	};
};

export const actions: Actions = {
	semester: aksi(async (f) => {
		const nomor = bulat(f, 'nomor', 1, 20);
		const keterangan = opsional(f, 'keterangan', 60);
		if (f.has('id'))
			await jalankan('UPDATE semester SET nomor = $1, keterangan = $2 WHERE id = $3', nomor, keterangan, id(f));
		else await jalankan('INSERT INTO semester (nomor, keterangan) VALUES ($1, $2)', nomor, keterangan);
		redirect(303, `/kuliah?semester=${nomor}`);
	}),
	hapusSemester: aksi(async (f) => {
		await jalankan('DELETE FROM semester WHERE id = $1', id(f));
		redirect(303, '/kuliah');
	}),
	matkul: aksi(async (f) => {
		const isi = [
			id(f, 'semester'),
			opsional(f, 'kode', 30),
			teks(f, 'nama', 120),
			bulat(f, 'sks', 0, 24),
			opsional(f, 'dosen', 120)
		];
		if (f.has('id'))
			await jalankan(
				'UPDATE matkul SET semester_id = $1, kode = $2, nama = $3, sks = $4, dosen = $5 WHERE id = $6',
				...isi,
				id(f)
			);
		else await jalankan('INSERT INTO matkul (semester_id, kode, nama, sks, dosen) VALUES ($1, $2, $3, $4, $5)', ...isi);
	}),
	hapusMatkul: aksi(async (f) => {
		await jalankan('DELETE FROM matkul WHERE id = $1', id(f));
		redirect(303, '/kuliah');
	})
};
