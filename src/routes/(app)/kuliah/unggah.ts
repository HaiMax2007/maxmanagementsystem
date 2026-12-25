export const MAKS_FILE = 25 * 1024 * 1024;
/** Vercel menolak kiriman di atas 4,5 MB, jadi file dikirim per potongan. */
export const POTONGAN = 4_000_000;

/** Mengirim file dari browser, lalu mengganti isi form dengan penunjuk ke file itu. */
export async function unggah(f: FormData, kemajuan: (persen: number) => void) {
	const file = f.get('file');
	if (!(file instanceof File)) return;
	if (!file.size) throw new Error('Pilih file yang tidak kosong.');
	if (file.size > MAKS_FILE) throw new Error('Ukuran file maksimal 25 MB.');
	const kunci = crypto.randomUUID();
	for (let i = 0; i * POTONGAN < file.size; i++) {
		kemajuan(Math.round((i * POTONGAN * 100) / file.size));
		const r = await fetch(`/kuliah/materi/unggah?kunci=${kunci}&urutan=${i}`, {
			method: 'PUT',
			headers: { 'Content-Type': 'application/octet-stream' },
			body: file.slice(i * POTONGAN, (i + 1) * POTONGAN)
		});
		// Sesi yang habis dialihkan ke halaman masuk, jadi status 200 saja belum cukup.
		if (r.status !== 204) throw new Error('File belum terunggah. Periksa koneksi, lalu coba lagi.');
	}
	f.delete('file');
	f.set('kunci', kunci);
	f.set('nama', file.name);
	f.set('mime', file.type);
	f.set('ukuran', String(file.size));
}
