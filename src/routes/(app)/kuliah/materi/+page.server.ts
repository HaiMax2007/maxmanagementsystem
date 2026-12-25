import { hariIni } from '#lib/format.ts';
import { jalankan, sekaligus } from '#lib/server/db.ts';
import { aksi, bulat, id, opsional, pilihan, Salah, teks } from '#lib/server/isian.ts';
import { daftarMateri } from '../modul.server.ts';
import { MAKS_FILE } from '../unggah.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({ materi: await daftarMateri() });

export const actions: Actions = {
	tambah: aksi(async (f) => {
		const matkul = id(f, 'matkul');
		const jenis = pilihan(f, 'jenis', ['catatan', 'link', 'file']);
		let judul = opsional(f, 'judul');
		let isi = '';
		let ukuran = 0;

		if (jenis === 'catatan') isi = opsional(f, 'isi', 100_000);
		if (jenis === 'link') {
			isi = teks(f, 'url', 2000);
			if (!URL.canParse(isi) || !/^https?:$/.test(new URL(isi).protocol))
				throw new Salah('Tempel alamat lengkap yang diawali https://', 'url');
			judul ||= isi.slice(0, 200);
		}
		if (jenis === 'file') {
			if (!f.get('kunci')) throw new Salah('Pilih file yang tidak kosong.', 'file');
			ukuran = bulat(f, 'ukuran', 1, MAKS_FILE);
			judul ||= teks(f, 'nama', 300).slice(0, 200);
		}
		if (!judul) throw new Salah('Bagian ini belum diisi.', 'judul');

		await sekaligus(async ({ jalankan, satu }) => {
			const m = await satu<{ id: number }>(
				'INSERT INTO materi (matkul_id, jenis, judul, isi, ukuran, dibuat) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
				matkul, jenis, judul, isi, ukuran, hariIni()
			);
			if (jenis !== 'file') return;
			// File (dari `unggah.ts`) harus sudah masuk utuh.
			const lengkap = await jalankan(
				`UPDATE materi_file SET materi_id = $1, nama = $2, mime = $3 WHERE kunci = $4 AND materi_id IS NULL
				 AND $5 = (SELECT sum(length(data)) FROM materi_potongan p WHERE p.kunci = materi_file.kunci)`,
				m!.id, teks(f, 'nama', 300), opsional(f, 'mime', 200), teks(f, 'kunci'), ukuran
			);
			if (!lengkap) throw new Salah('File belum terunggah utuh. Pilih lagi filenya.', 'file');
		});
	}),
	catatan: aksi(async (f) => {
		await jalankan(
			"UPDATE materi SET judul = $1, isi = $2 WHERE id = $3 AND jenis = 'catatan'",
			teks(f, 'judul'),
			opsional(f, 'isi', 100_000),
			id(f)
		);
	}),
	hapus: aksi(async (f) => {
		await jalankan('DELETE FROM materi WHERE id = $1', id(f));
	})
};
