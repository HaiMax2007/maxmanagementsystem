import { jalankan, satu } from '#lib/server/db.ts';
import { aksi, id, opsional, pilihan, rupiah, Salah, tanggal } from '#lib/server/isian.ts';
import type { Actions, PageServerLoad } from './$types';
import { bulanDari, daftarBulan, isiForm, transaksiBulan } from './modul.server.ts';

export const load: PageServerLoad = async ({ url }) => {
	const bulan = bulanDari(url);
	const [pilihanBulan, form, transaksi] = await Promise.all([daftarBulan(bulan), isiForm(bulan), transaksiBulan(bulan)]);
	return { bulan, pilihanBulan, form, transaksi };
};

export const actions: Actions = {
	simpan: aksi(async (f) => {
		const jenis = pilihan(f, 'jenis', ['masuk', 'keluar', 'transfer']);
		const jumlah = rupiah(f, 'jumlah');
		const dompet = id(f, 'dompet');
		const ke = jenis === 'transfer' ? id(f, 'ke_dompet') : null;
		if (ke === dompet) throw new Salah('Pilih dompet yang berbeda.', 'ke_dompet');
		const kategori = jenis === 'transfer' ? null : id(f, 'kategori');
		if (kategori && !(await satu('SELECT 1 FROM kategori WHERE id = $1 AND jenis = $2', kategori, jenis)))
			throw new Salah('Pilih kategori yang sesuai.', 'kategori');
		const isi = [jenis, jumlah, tanggal(f, 'tanggal'), dompet, ke, kategori, opsional(f, 'catatan')];

		if (f.has('id'))
			await jalankan(
				`UPDATE transaksi SET jenis = $1, jumlah = $2, tanggal = $3, dompet_id = $4, ke_dompet_id = $5,
				 kategori_id = $6, catatan = $7 WHERE id = $8`,
				...isi,
				id(f)
			);
		else
			await jalankan(
				`INSERT INTO transaksi (jenis, jumlah, tanggal, dompet_id, ke_dompet_id, kategori_id, catatan)
				 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
				...isi
			);
	}),
	hapus: aksi(async (f) => {
		await jalankan('DELETE FROM transaksi WHERE id = $1', id(f));
	})
};
