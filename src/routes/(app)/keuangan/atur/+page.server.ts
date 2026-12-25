import { jalankan, sekaligus } from '#lib/server/db.ts';
import { aksi, id, pilihan, rupiah, teks } from '#lib/server/isian.ts';
import { bulanIni, daftarDompet, daftarKategori } from '../modul.server.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [dompet, kategori] = await Promise.all([daftarDompet(), daftarKategori(bulanIni())]);
	return { dompet, kategori };
};

export const actions: Actions = {
	dompet: aksi(async (f) => {
		const isi = [
			teks(f, 'nama', 40),
			pilihan(f, 'jenis', ['tunai', 'bank', 'ewallet']),
			f.get('saldo_awal') ? rupiah(f, 'saldo_awal', 0) : 0
		];
		if (f.has('id'))
			await jalankan('UPDATE dompet SET nama = $1, jenis = $2, saldo_awal = $3 WHERE id = $4', ...isi, id(f));
		else await jalankan('INSERT INTO dompet (nama, jenis, saldo_awal) VALUES ($1, $2, $3)', ...isi);
	}),
	kategori: aksi(async (f) => {
		const nama = teks(f, 'nama', 40);
		const anggaran = f.get('anggaran') ? rupiah(f, 'anggaran', 0) : 0;
		await sekaligus(async ({ jalankan, satu }) => {
			const k = f.has('id')
				? await satu<{ id: number; jenis: string }>('UPDATE kategori SET nama = $1 WHERE id = $2 RETURNING id, jenis', nama, id(f))
				: await satu<{ id: number; jenis: string }>(
						'INSERT INTO kategori (nama, jenis) VALUES ($1, $2) RETURNING id, jenis',
						nama,
						pilihan(f, 'jenis', ['masuk', 'keluar'])
					);
			if (k?.jenis === 'keluar')
				await jalankan(
					`INSERT INTO anggaran VALUES ($1, $2, $3)
					 ON CONFLICT (kategori_id, mulai) DO UPDATE SET jumlah = excluded.jumlah`,
					k.id,
					bulanIni(),
					anggaran
				);
		});
	}),
	arsip: aksi(async (f) => {
		await jalankan(`UPDATE ${pilihan(f, 'tabel', ['dompet', 'kategori'])} SET arsip = 1 - arsip WHERE id = $1`, id(f));
	}),
	hapus: aksi(async (f) => {
		await jalankan(`DELETE FROM ${pilihan(f, 'tabel', ['dompet', 'kategori'])} WHERE id = $1`, id(f));
	})
};
