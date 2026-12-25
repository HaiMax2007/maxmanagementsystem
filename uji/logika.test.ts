import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { pgSementara } from './pg.ts';

const tutup = await pgSementara();
const { db, jalankan, migrasiInti, migrasikan, satu } = await import('#lib/server/db.ts');
const uang = await import('../src/routes/(app)/keuangan/modul.server.ts');
const kuliah = await import('../src/routes/(app)/kuliah/modul.server.ts');
const { hitungNilai } = await import('../src/routes/(app)/kuliah/hitung.ts');
const { geserBulan, jarakHari, nomorHari, waktuIni } = await import('#lib/format.ts');
const { susunLajur } = await import('#lib/acara.ts');
const isian = await import('#lib/server/isian.ts');
const auth = await import('#lib/server/auth.ts');

after(async () => {
	await db().end();
	await tutup();
});

await migrasikan([{ id: 'inti', migrasi: migrasiInti }, uang, kuliah]);

const form = (isi: Record<string, string>) => {
	const f = new FormData();
	for (const [k, v] of Object.entries(isi)) f.set(k, v);
	return f;
};

test('migrasi hanya berjalan sekali dan melanjutkan dari versi terakhir', async () => {
	const coba = (...migrasi: string[]) => migrasikan([{ id: 'coba', migrasi }]);
	await Promise.all([coba('CREATE TABLE coba (a INT)'), coba('CREATE TABLE coba (a INT)')]);
	await coba('CREATE TABLE coba (a INT)', 'ALTER TABLE coba ADD b INT');
	assert.equal((await satu<{ versi: number }>("SELECT versi FROM _migrasi WHERE modul = 'coba'"))?.versi, 2);
	await assert.rejects(coba('', '', 'INSERT INTO coba (a) VALUES (1); SALAH'));
	assert.equal((await satu<{ n: number }>('SELECT count(*) n FROM coba'))?.n, 0, 'migrasi gagal dibatalkan utuh');
	const terbuka = await satu<{ n: number }>("SELECT count(*) n FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relkind = 'r' AND NOT relrowsecurity");
	assert.equal(terbuka?.n, 0, 'semua tabel tertutup dari Data API Supabase');
});

test('percobaan masuk dibatasi, termasuk yang bersamaan', async () => {
	const hasil = await Promise.all(Array.from({ length: 12 }, () => auth.catatPercobaan('1.1.1.1')));
	assert.equal(hasil.filter((s) => s === 0).length, 5);
	assert.ok(hasil.every((s) => s <= 60));
	assert.equal(await auth.catatPercobaan('2.2.2.2'), 0);
	await jalankan("UPDATE masuk_gagal SET sampai = 1 WHERE ip = '1.1.1.1'");
	assert.equal(await auth.catatPercobaan('1.1.1.1'), 0, 'satu kesempatan setelah menunggu');
	assert.ok((await auth.catatPercobaan('1.1.1.1')) > 0);
	await auth.lupakanPercobaan('1.1.1.1');
	assert.equal(await auth.catatPercobaan('1.1.1.1'), 0);
});

test('kata sandi dan sesi', async () => {
	assert.equal(await auth.sudahPunyaSandi(), false);
	await auth.aturSandi('contoh-untuk-uji');
	assert.equal(await auth.sandiCocok('contoh-untuk-uji'), true);
	assert.equal(await auth.sandiCocok('contoh-untuk-ujI'), false);
	const { token } = await auth.buatSesi();
	assert.equal(await auth.sesiSah(token), true);
	assert.equal(await auth.sesiSah('x'), false);
	await auth.hapusSesi(token);
	assert.equal(await auth.sesiSah(token), false);
});

test('saldo, rekap, dan anggaran', async () => {
	await jalankan("INSERT INTO dompet (id, nama, jenis, saldo_awal) VALUES (2, 'BCA', 'bank', 100000)");
	const isi = 'INSERT INTO transaksi (jenis, jumlah, tanggal, dompet_id, ke_dompet_id, kategori_id) VALUES ($1,$2,$3,$4,$5,$6)';
	await jalankan(isi, 'masuk', 500000, '2026-11-30', 2, null, 10);
	await jalankan(isi, 'keluar', 20000, '2026-12-01', 2, null, 1);
	await jalankan(isi, 'transfer', 50000, '2026-12-31', 2, 1, null);

	const saldo = Object.fromEntries((await uang.daftarDompet()).map((d) => [d.nama, d.saldo]));
	assert.deepEqual(saldo, { Tunai: 50000, BCA: 530000 });
	assert.deepEqual(await uang.rekapBulanan('2026-12', 3), [
		{ bulan: '2026-10', masuk: 0, keluar: 0 },
		{ bulan: '2026-11', masuk: 500000, keluar: 0 },
		{ bulan: '2026-12', masuk: 0, keluar: 20000 }
	]);

	await jalankan("INSERT INTO anggaran VALUES (1, '2026-11', 300000), (1, '2027-01', 0)");
	const makan = async (b: string) => (await uang.daftarKategori(b)).find((k) => k.id === 1)!;
	assert.equal((await makan('2026-10')).anggaran, null);
	assert.equal((await makan('2026-12')).anggaran, 300000);
	assert.equal((await makan('2026-12')).total, 20000);
	assert.equal((await makan('2027-01')).anggaran, null, 'anggaran 0 berarti dihapus');

	await jalankan(isi, 'keluar', 1000, '2019-05-02', 2, null, 1);
	const tahunIni = uang.bulanIni().slice(0, 4);
	assert.deepEqual(await uang.daftarTahun('2018-03'), [...new Set([tahunIni, '2026', '2019', '2018'])].sort().reverse());

	await assert.rejects(jalankan(isi, 'transfer', 1, '2026-12-01', 2, 2, null), 'transfer ke dompet yang sama');
	await assert.rejects(jalankan('DELETE FROM dompet WHERE id = 2'), 'dompet terpakai tidak bisa dihapus');
	await assert.rejects(jalankan("INSERT INTO dompet (id, nama, jenis) VALUES (9, 'bca', 'bank')"), { code: '23505' });
	assert.equal((await uang.isiForm()).dompetTerakhir, 2, 'dompet tanpa transaksi tidak didahulukan');
});

test('IP beban, IP lulus, IPK, dan mata kuliah yang diulang', () => {
	const m = (semester: number, kode: string, sks: number, bobot: number | null) => ({ semester, kode, nama: kode, sks, bobot });
	const r = hitungNilai([m(1, 'IF1', 3, 0), m(1, 'IF2', 2, 400), m(2, 'if1', 3, 300), m(2, 'IF3', 4, null), m(1, 'IF9', 2, 0)]);
	assert.deepEqual(r.tiapSemester.map((s) => [s.semester, s.beban.toFixed(4), s.lulus]), [[1, (8 / 7).toFixed(4), 4], [2, (9 / 7).toFixed(4), 3]]);
	assert.equal(r.ipkBeban?.toFixed(4), (17 / 11).toFixed(4));
	assert.equal(r.ipkLulus?.toFixed(4), (17 / 5).toFixed(4));
	assert.equal(r.sksLulus, 5);
	assert.equal(r.sksBerjalan, 4);
	assert.equal(hitungNilai([]).ipkBeban, null);
	const d = hitungNilai([m(1, 'IF1', 3, 100), m(2, 'IF1', 3, null), m(2, 'IF2', 2, 200)]);
	assert.deepEqual([d.sksLulus, d.sksBerjalan, d.tiapSemester[0].lulus], [2, 3, 0], 'D tidak lulus, C lulus');

	// Angka dari portal kampus: 60 poin, 17 SKS lulus, 19 SKS beban.
	const nilai = [[5, 400], [4, 350], [2, 400], [2, null], [2, 200], [2, 400], [2, 300]] as const;
	const p = hitungNilai([...nilai.map(([sks, bobot], i) => m(1, `P${i}`, sks, bobot)), m(2, 'Q1', 3, null), m(2, 'Q2', 5, null)]);
	assert.deepEqual(p.tiapSemester.map((s) => [s.semester, s.lulus.toFixed(2), s.beban.toFixed(2)]), [[1, '3.53', '3.16']]);
	assert.deepEqual([p.ipkLulus?.toFixed(2), p.ipkBeban?.toFixed(2), p.sksLulus, p.sksBerjalan], ['3.53', '3.16', 17, 8]);
});

test('ringkasan kuliah tahan data kosong dan menemukan hari kuliah berikutnya', async () => {
	assert.equal((await kuliah.terdekat()).semester, undefined);
	await jalankan("INSERT INTO semester (id, nomor) VALUES (1, 5)");
	await jalankan("INSERT INTO matkul (id, semester_id, nama, sks) VALUES (1, 1, 'Basis Data', 3)");
	assert.deepEqual((await kuliah.terdekat()).berikutnya, []);
	const kini = (await kuliah.terdekat()).hariIni;
	const besok = (nomorHari(kini) % 7) + 1;
	await jalankan("INSERT INTO jadwal (matkul_id, hari, mulai, selesai) VALUES (1, $1, '08:00', '09:00')", besok);
	assert.equal((await kuliah.terdekat()).berikutnya[0].hari, besok);
	await jalankan('UPDATE jadwal SET hari = $1', nomorHari(kini));
	assert.equal((await kuliah.acara(kini)).length, 1);
	assert.equal((await kuliah.acara('2026-01-01')).length, nomorHari(kini) === 4 ? 1 : 0);
	assert.equal((await kuliah.terdekat()).berikutnya.length, 1, 'kuliah seminggu sekali muncul lagi minggu depan');
});

test('isian rupiah dan tanggal', () => {
	assert.equal(isian.rupiah(form({ j: 'Rp 1.250.000' }), 'j'), 1250000);
	assert.equal(isian.rupiah(form({ j: '25000' }), 'j'), 25000);
	for (const j of ['', '0', '-5', '1.5', '10.000,50', 'abc'])
		assert.throws(() => isian.rupiah(form({ j }), 'j'), isian.Salah, j);
	assert.throws(() => isian.tanggal(form({ t: '2026-02-30' }), 't'), isian.Salah);
	assert.equal(isian.waktu(form({ t: '2026-12-24T23:59' }), 't'), '2026-12-24T23:59');
	assert.throws(() => isian.waktu(form({ t: '2026-12-24' }), 't'), isian.Salah);
	assert.equal(geserBulan('2026-01', -1), '2025-12');
	assert.equal(jarakHari('2027-01-01', '2026-12-31'), 'besok');
	assert.equal(nomorHari('2026-12-27'), 7);
	assert.equal(waktuIni(new Date('2026-12-31T18:05:00Z')), '2027-01-01T01:05', 'jam Jakarta, apa pun zona waktu server');
});

test('jadwal yang bentrok ditaruh di lajur berbeda', () => {
	const j = (mulai: string, selesai: string) => ({ mulai, selesai });
	const r = susunLajur([j('13:00', '14:00'), j('10:00', '11:00'), j('08:00', '10:00'), j('09:59', '10:30')]);
	assert.deepEqual(r.map((a) => [a.mulai, a.lajur, a.dari]), [['08:00', 0, 2], ['09:59', 1, 2], ['10:00', 0, 2], ['13:00', 0, 1]]);
	assert.deepEqual(susunLajur([]), []);
});
