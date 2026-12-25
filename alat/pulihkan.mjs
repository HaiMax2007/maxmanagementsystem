// Mengisi database dari backup (.jsonl.gz) atau dari Max versi lama (.db, SQLite).
// Semua berhasil atau semua batal. Database yang sudah dipakai hanya ditimpa dengan --timpa.
import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { db, migrasiInti, migrasikan, sekaligus } from '../src/lib/server/db.ts';

const berkas = process.argv.slice(2).find((a) => !a.startsWith('--'));
const timpa = process.argv.includes('--timpa');
const gagal = (pesan) => {
	throw new Error(pesan);
};

// shortcut: backup dibaca utuh ke memori, ganti ke stream kalau ukurannya sudah ratusan MB
function bacaBackup() {
	const baris = gunzipSync(readFileSync(berkas)).toString().trimEnd().split('\n');
	if (baris.pop() !== '{"selesai":true}') gagal('Berkas backup terpotong. Unduh ulang.');
	return baris.map((b) => JSON.parse(b));
}

function* bacaSqlite() {
	const lama = new DatabaseSync(berkas, { readOnly: true });
	const hex = (b) => `\\x${Buffer.from(b).toString('hex')}`;
	for (const { name: tabel } of lama.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid").all())
		for (const baris of lama.prepare(`SELECT * FROM "${tabel}"`).iterate()) {
			if (tabel !== 'materi_file') {
				yield { tabel, baris };
				continue;
			}
			// Dulu satu file satu baris, sekarang dibagi per potongan.
			const { data, ...file } = baris;
			const kunci = crypto.randomUUID();
			yield { tabel, baris: { ...file, kunci, dibuat: '2026-01-01' } };
			for (let i = 0; i * 4e6 < data.length; i++)
				yield { tabel: 'materi_potongan', baris: { kunci, urutan: i, data: hex(data.subarray(i * 4e6, (i + 1) * 4e6)) } };
		}
}

try {
	if (!berkas) gagal('Pakai: npm run pulihkan -- <berkas backup> [--timpa]');
	const modul = [{ id: 'inti', migrasi: migrasiInti }];
	for (const m of globSync('src/routes/**/modul.server.ts')) modul.push(await import(pathToFileURL(resolve(m)).href));

	const semua = [...(berkas.endsWith('.gz') ? bacaBackup() : bacaSqlite())];
	const versi = Object.fromEntries(semua.filter((b) => b.tabel === '_migrasi').map((b) => [b.baris.modul, b.baris.versi]));
	const isi = semua.filter((b) => b.tabel !== '_migrasi');
	for (const id of Object.keys(versi)) if (!modul.some((m) => m.id === id)) gagal(`Modul ${id} ada di backup, tapi tidak ada di kode.`);

	const jumlah = {};
	await sekaligus(async (t) => {
		const ada = await t.satu("SELECT to_regclass('pengaturan') IS NOT NULL AS ada");
		if (ada.ada && !timpa && (await t.satu("SELECT 1 FROM pengaturan WHERE kunci = 'sandi'")))
			gagal('Database ini sudah dipakai. Tambahkan --timpa kalau isinya memang mau diganti.');

		// Tabel dibuat ulang memakai versi saat backup dibuat, diisi, lalu dinaikkan ke versi sekarang.
		const tabel = modul.flatMap((m) => m.migrasi.flatMap((s) => [...s.matchAll(/CREATE TABLE (\w+)/g)].map((c) => c[1])));
		await t.jalankan(`DROP TABLE IF EXISTS _migrasi, ${tabel.join(', ')} CASCADE`);
		await migrasikan(modul.map((m) => ({ id: m.id, migrasi: m.migrasi.slice(0, versi[m.id] ?? 0) })), t);
		const urutan = (await t.semua("SELECT relname AS nama FROM pg_class WHERE relnamespace = current_schema()::regnamespace AND relkind = 'r' AND relname <> '_migrasi' ORDER BY oid")).map((b) => b.nama).filter((n) => tabel.includes(n));
		await t.jalankan(`TRUNCATE ${urutan.join(', ')}`);
		for (const nama of urutan) {
			const baris = isi.filter((b) => b.tabel === nama).map((b) => b.baris);
			jumlah[nama] = baris.length;
			const banyak = nama === 'materi_potongan' ? 1 : 500;
			for (let i = 0; i < baris.length; i += banyak) {
				const kolom = Object.keys(baris[0]).map((k) => `"${k}"`).join(', ');
				await t.jalankan(`INSERT INTO "${nama}" (${kolom}) SELECT ${kolom} FROM json_populate_recordset(null::"${nama}", $1::text::json)`, JSON.stringify(baris.slice(i, i + banyak)));
			}
			const id = await t.satu("SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1 AND is_identity = 'YES' AND column_name = 'id'", nama);
			if (id) await t.jalankan(`SELECT setval(pg_get_serial_sequence('"${nama}"', 'id'), coalesce(max(id), 0) + 1, false) FROM "${nama}"`);
		}
		const hilang = isi.filter((b) => !(b.tabel in jumlah)).map((b) => b.tabel);
		if (hilang.length) gagal(`Tabel ${[...new Set(hilang)].join(', ')} tidak dikenal.`);
		await migrasikan(modul, t);
	});
	console.log('Data masuk:', Object.entries(jumlah).filter(([, n]) => n).map(([n, j]) => `${n} ${j}`).join(', '));
} catch (e) {
	console.error(`Tidak ada yang diubah. ${e.message}`);
	process.exitCode = 1;
}
if (process.env.DATABASE_URL) await db().end();
