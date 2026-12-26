import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { after, test } from 'node:test';
import { pgSementara } from './pg.ts';

// Berkas yang dimuat dengan `?perangkat` memakai SQLite, seperti di service worker. Yang lain memakai Postgres.
registerHooks({
	resolve(nama, konteks, lanjut) {
		const r = lanjut(nama, konteks);
		if (!konteks.parentURL?.endsWith('?perangkat') || !r.url.includes('/src/') || r.url.includes('node_modules')) return r;
		return { ...r, url: r.url.replace('/lib/server/sambungan.ts', '/service-worker/sambungan.ts').replace(/(\?.*)?$/, '?perangkat') };
	}
});

const tutup = await pgSementara();
const server = await muatSemua('');
const perangkat = await muatSemua('?perangkat');
const { bangun, pakaiId } = await import('../src/service-worker/sambungan.ts?perangkat' as '../src/service-worker/sambungan.ts');
const { GET } = await import('../src/routes/(app)/salinan/+server.ts');

async function muatSemua(q: string) {
	const buka = (jalur: string) => import(`../src/routes/(app)/${jalur}${q}`);
	const alamat = ['/keuangan', '/keuangan/atur', '/kuliah', '/kuliah/materi', '/kuliah/matkul/[id]', '/kuliah/nilai', '/kuliah/tugas'];
	return {
		inti: await import(`#lib/server/db.ts`).then((m) => (q ? import(`../src/lib/server/db.ts${q}`) : m)),
		uang: await buka('keuangan/modul.server.ts'),
		kuliah: await buka('kuliah/modul.server.ts'),
		muat: [await buka('keuangan/+layout.server.ts'), await buka('kuliah/+layout.server.ts')],
		aksi: Object.fromEntries(await Promise.all(alamat.map(async (a) => [a, (await buka(`${a.slice(1)}/+page.server.ts`)).actions])))
	};
}

after(async () => {
	await server.inti.db().end();
	await tutup();
});

const modul = [{ id: 'inti', migrasi: server.inti.migrasiInti }, server.uang, server.kuliah];
await server.inti.migrasikan(modul);
await server.inti.simpanPengaturan('sandi', 'rahasia');

/** Mengembalikan id baris baru dan hasil aksinya. */
async function jalankan(di: typeof server, alamat: string, isi: Record<string, string | number>, kunci?: string) {
	const f = new FormData();
	for (const [k, v] of Object.entries(isi)) f.set(k, String(v));
	const [jalur, nama] = alamat.split('?/');
	let id = 0;
	const hasil = await di.aksi[jalur.replace(/\d+$/, '[id]')][nama]({
		request: { headers: new Headers(kunci ? { 'x-kunci': kunci } : {}), formData: async () => f },
		params: { id: jalur.match(/\d+$/)?.[0] },
		setHeaders: (h: Record<string, string>) => (id = Number(h['x-id']))
	}).catch((e: { status?: number; location?: string }) => {
		if (!e.location) throw e;
		return { status: e.status, location: e.location };
	});
	return { id, hasil: hasil && { ...hasil } };
}

/** Semua yang ditampilkan, tanpa beda true/1 yang tidak berpengaruh di halaman. */
async function tampilan(di: typeof server) {
	const isi = [];
	for (const bulan of ['2026-11', '2026-12', '2027-01'])
		isi.push(await di.muat[0].load({ url: new URL(`http://x/keuangan?bulan=${bulan}`) }));
	isi.push(await di.muat[1].load({}), await di.uang.angka(), await di.uang.ringkasan(), await di.kuliah.angka(), await di.kuliah.ringkasan());
	isi.push(await di.kuliah.terdekat(), await di.kuliah.acara('2026-12-28'));
	return JSON.parse(JSON.stringify(isi, (k, v) => (k === 'dimuat' ? undefined : typeof v === 'boolean' ? Number(v) : v)));
}

const salinan = async () => (await GET({ cookies: { get: () => 'gelap' } } as never)).json();

test('perangkat memberi hasil yang sama dengan server', async () => {
	const s = await salinan();
	assert.equal(JSON.stringify(s).includes('rahasia'), false, 'kata sandi tidak ikut');
	assert.deepEqual(Object.keys(s.tabel).filter((t) => ['sesi', 'masuk_gagal', 'materi_potongan', 'kiriman'].includes(t)), []);
	await bangun(modul.flatMap((m) => m.migrasi), s.tabel);
	assert.deepEqual(await tampilan(perangkat), await tampilan(server));

	const id: Record<string, number> = {};
	const langkah: [string, () => Record<string, string | number>, string?][] = [
		['/keuangan/atur?/dompet', () => ({ nama: 'BCA', jenis: 'bank', saldo_awal: '1.000.000' }), 'bca'],
		['/keuangan/atur?/dompet', () => ({ nama: 'bca', jenis: 'bank' })], // nama kembar, ditolak
		['/keuangan/atur?/kategori', () => ({ nama: 'Kos', jenis: 'keluar', anggaran: '900.000', _tanggal: '2026-11-30' }), 'kos'],
		['/keuangan?/simpan', () => ({ jenis: 'keluar', jumlah: '850.000', tanggal: '2026-12-01', dompet: id.bca, kategori: id.kos, catatan: 'Desember' }), 't1'],
		['/keuangan?/simpan', () => ({ jenis: 'transfer', jumlah: '50.000', tanggal: '2026-12-02', dompet: id.bca, ke_dompet: 1 }), 't2'],
		['/keuangan?/simpan', () => ({ jenis: 'masuk', jumlah: '2.000.000', tanggal: '2026-11-02', dompet: id.bca, kategori: 10 }), 't3'],
		['/keuangan?/simpan', () => ({ jenis: 'keluar', jumlah: '1', tanggal: '2026-12-02', dompet: 999, kategori: 1 })], // dompet tidak ada
		['/keuangan?/simpan', () => ({ jenis: 'keluar', jumlah: '1', tanggal: '2026-12-02', dompet: 1, kategori: 10 })], // salah jenis
		['/keuangan?/simpan', () => ({ id: id.t1, jenis: 'keluar', jumlah: '800.000', tanggal: '2026-12-03', dompet: id.bca, kategori: id.kos })],
		['/keuangan?/hapus', () => ({ id: id.t2 })],
		['/keuangan/atur?/hapus', () => ({ tabel: 'dompet', id: id.bca })], // masih dipakai, ditolak
		['/keuangan/atur?/arsip', () => ({ tabel: 'kategori', id: 3 })],
		['/keuangan/atur?/kategori', () => ({ id: id.kos, nama: 'Kontrakan', anggaran: '0', _tanggal: '2027-01-02' })],
		['/kuliah?/semester', () => ({ nomor: 4, keterangan: '' }), 's4'],
		['/kuliah?/semester', () => ({ nomor: 5, keterangan: 'Ganjil' }), 's5'],
		['/kuliah?/matkul', () => ({ semester: id.s4, kode: 'IF1', nama: 'Kalkulus', sks: 3, dosen: '' }), 'kal'],
		['/kuliah?/matkul', () => ({ semester: id.s5, kode: 'IF2', nama: 'Basis Data', sks: 4, dosen: 'Bu Rina' }), 'bd'],
		['/kuliah/nilai?/nilai', () => ({ id: id.kal, nilai: 'B+' })],
		['/kuliah/nilai?/nilai', () => ({ id: id.kal, nilai: 'Z' })], // huruf tidak ada, ditolak
		['/kuliah/nilai?/skala', () => ({ huruf: 'B+', bobot: '3,4' })],
		['/kuliah/nilai?/hapusSkala', () => ({ huruf: 'B+' })], // masih dipakai, ditolak
		['/kuliah/nilai?/target', () => ({ target: 146 })],
		['/kuliah/matkul/ID?/jadwal', () => ({ hari: 1, mulai: '08:00', selesai: '09:40', ruang: 'R1' }), 'j1'],
		['/kuliah/tugas?/simpan', () => ({ matkul: id.bd, judul: 'Laporan', tenggat: '2026-12-28T23:59' }), 'tg'],
		['/kuliah/tugas?/simpan', () => ({ matkul: id.bd, judul: 'Kuis', tenggat: '2020-01-01T10:00' })],
		['/kuliah/tugas?/centang', () => ({ id: id.tg, selesai: 1 })],
		['/kuliah/materi?/tambah', () => ({ matkul: id.bd, jenis: 'catatan', judul: "It's 100% ::text", isi: 'Isi $1 ::int', _tanggal: '2026-12-20' }), 'm1'],
		['/kuliah/materi?/tambah', () => ({ matkul: id.bd, jenis: 'link', url: 'https://example.com', _tanggal: '2026-12-21' })],
		['/kuliah/materi?/catatan', () => ({ id: id.m1, judul: 'Ringkasan', isi: 'Baru' })],
		['/kuliah?/hapusSemester', () => ({ id: id.s4 })], // masih ada isinya, ditolak
		['/kuliah?/hapusMatkul', () => ({ id: id.kal })],
		['/kuliah?/hapusSemester', () => ({ id: id.s4 })]
	];
	for (const [i, [alamat, isi, nama]] of langkah.entries()) {
		const tujuan = alamat.replace('ID', String(id.bd));
		const a = await jalankan(server, tujuan, isi(), `kunci-${i}`);
		if (nama) id[nama] = a.id;
		const ulang = await jalankan(server, tujuan, isi(), `kunci-${i}`);
		if (!a.hasil?.data) assert.equal(ulang.id, a.id, 'kiriman ulang mendapat id yang sama');
		if (a.id) pakaiId(a.id);
		const b = await jalankan(perangkat, tujuan, isi());
		assert.deepEqual(b.hasil, a.hasil, `langkah ${i + 1}: ${alamat}`);
		assert.deepEqual(await tampilan(perangkat), await tampilan(server), `langkah ${i + 1}: ${alamat}`);
	}
	const ditolak = (await server.inti.semua('SELECT kunci FROM kiriman')).length;
	assert.equal(ditolak, langkah.length - 7, 'yang ditolak tidak dianggap terkirim');

	// Dibangun ulang dari salinan terbaru harus tetap sama.
	await bangun(modul.flatMap((m) => m.migrasi), (await salinan()).tabel);
	assert.deepEqual(await tampilan(perangkat), await tampilan(server));
});

test('kunci yang sama secara bersamaan hanya dikerjakan sekali', async () => {
	const isi = { jenis: 'keluar', jumlah: '7.777', tanggal: '2026-12-05', dompet: 1, kategori: 1 };
	const hasil = await Promise.all([1, 2, 3].map(() => jalankan(server, '/keuangan?/simpan', isi, 'bersamaan')));
	assert.equal(new Set(hasil.map((h) => h.id)).size, 1);
	assert.equal((await server.inti.satu('SELECT count(*) n FROM transaksi WHERE jumlah = 7777')).n, 1);
});
