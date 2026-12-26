import wasm from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { self } from '$app/service-worker';
import { hariIni, waktuIni } from '#lib/format.ts';
import { migrasiInti } from '#lib/server/db.ts';
import type { Kabar, Perubahan } from '#lib/kabar.ts';
import { jalankanAksi, muat } from './lokal.ts';
import { bangun, pakaiId, type Tabel } from './sambungan.ts';

// Data di perangkat = salinan terakhir dari server + semua simpanan sesudahnya, dijalankan berurutan.
// Simpanan yang belum sampai ke server dikirim ulang dengan kunci yang sama, jadi tidak tercatat dua kali.

export { wasm };
export const DATA = 'data';
export const BATAS = 6000; // ms menunggu server sebelum memakai data di perangkat

type Simpanan = Perubahan & { id: number; isi: [string, string][]; terkirim?: boolean };
type Catatan = {
	antrean: Simpanan[];
	gagal: Simpanan[];
	/** Id sementara yang dibuat di perangkat, dan id aslinya di server. */
	peta: Record<string, number>;
	id: number;
};
type Salinan = { disimpan: string; kuki: Record<string, string>; tabel: Tabel };

const migrasi = [
	...migrasiInti,
	...Object.values(import.meta.glob<{ migrasi: string[] }>('/src/routes/**/modul.server.ts', { eager: true })).flatMap((m) => m.migrasi)
];

const baca = async (k: string) => (await caches.open(DATA)).match(k).then((r) => r?.json());
const tulis = async (k: string, isi: string) =>
	(await caches.open(DATA)).put(k, new Response(isi, { headers: { 'Content-Type': 'application/json' } }));

let catatan: Promise<Catatan> | undefined;
const kosong = (): Catatan => ({ antrean: [], gagal: [], peta: {}, id: 1_000_000_000 });
const bukaCatatan = () => (catatan ??= baca('/antrean').then((c?: Catatan) => c ?? kosong()));

/** Bertambah setiap antrean berubah. */
let perubahan = 0;
async function simpanCatatan() {
	perubahan++;
	const c = await bukaCatatan();
	const lama = Object.keys(c.peta);
	for (const k of lama.slice(0, -500)) delete c.peta[k];
	await tulis('/antrean', JSON.stringify(c));
}

// Database di memori hanya boleh dipakai satu pekerjaan dalam satu waktu.
let ekor: Promise<unknown> = Promise.resolve();
function bergiliran<T>(kerja: () => Promise<T>) {
	const ini = ekor.then(kerja);
	ekor = ini.catch(() => {});
	return ini;
}

/** Salinan yang sedang ada di database memori. Kosong berarti perlu dibangun lagi. */
let terpasang: Omit<Salinan, 'tabel'> | undefined;

async function pasang() {
	if (terpasang) return terpasang;
	const s: Salinan | undefined = await baca('/salinan');
	if (!s) return;
	const { antrean } = await bukaCatatan();
	const mesin = await caches.match(wasm).then((r) => r ?? fetch(wasm));
	await bangun(migrasi, s.tabel, await mesin.arrayBuffer());
	for (const o of antrean) await kerjakan(o).catch(() => {});
	return (terpasang = { disimpan: s.disimpan, kuki: s.kuki });
}

const kerjakan = (o: Simpanan) => {
	pakaiId(o.id);
	return jalankanAksi(new URL(o.alamat, self.location.origin), o.isi);
};

export let luring = false;
export function aturLuring(l: boolean) {
	luring = l;
}

export async function kabar(): Promise<Kabar> {
	const { antrean, gagal, peta } = await bukaCatatan();
	const ringkas = ({ kunci, alamat, ket, waktu, pesan }: Simpanan) => ({ kunci, alamat, ket, waktu, pesan });
	return {
		luring,
		disimpan: terpasang?.disimpan,
		menunggu: antrean.filter((o) => !o.terkirim).map(ringkas),
		gagal: gagal.map(ringkas),
		peta
	};
}
export async function kabari() {
	const k = await kabar();
	for (const t of await self.clients.matchAll()) t.postMessage(k);
}

export const adaSalinan = async () => !!(await (await caches.open(DATA)).match('/salinan'));

/** `__data.json` dari data di perangkat. */
export const dataLokal = (url: URL) =>
	bergiliran(async () => {
		const s = await pasang();
		if (!s) return;
		const halaman = new URL(url);
		halaman.pathname = url.pathname.replace(/__data\.json$/, '');
		const isi = await muat(halaman, url.searchParams.get('x-sveltekit-invalidated')!, s.kuki);
		return new Response(isi, { headers: { 'Content-Type': 'application/json' } });
	});

type Jawaban = { status: number; teks: string; id: string | null; hasil: { type: string; location?: string; data?: string } };
const perluMasuk = (j: Jawaban) => j.hasil.type === 'redirect' && !!j.hasil.location?.startsWith('/masuk');
const diterima = (j: Jawaban) => j.hasil.type === 'success' || (j.hasil.type === 'redirect' && !perluMasuk(j));

/** Undefined berarti tidak sampai, atau servernya sedang bermasalah. */
async function kirim(o: Simpanan): Promise<Jawaban | undefined> {
	const { peta } = await bukaCatatan();
	const f = new FormData();
	for (const [k, v] of o.isi) f.append(k, String(peta[v] ?? v));
	try {
		const r = await fetch(o.alamat.replace(/\d{10}/g, (id) => String(peta[id] ?? id)), {
			method: 'POST',
			body: f,
			headers: { accept: 'application/json', 'x-sveltekit-action': 'true', 'x-kunci': o.kunci },
			signal: AbortSignal.timeout(BATAS)
		});
		const teks = await r.text();
		const hasil = JSON.parse(teks);
		if (r.status < 500 && ['success', 'redirect', 'failure', 'error'].includes(hasil.type)) return { status: r.status, teks, id: r.headers.get('x-id'), hasil };
	} catch {
		// tidak ada internet, terlalu lama, atau yang menjawab bukan Max
	}
}

let pengiriman: Promise<'bersih' | 'masuk' | 'putus'> | undefined;
/** Mengirim semua yang menunggu, urut dari yang pertama. */
export const kirimSemua = () =>
	(pengiriman ??= (async () => {
		const c = await bukaCatatan();
		for (;;) {
			const o = c.antrean.find((o) => !o.terkirim);
			if (!o) return 'bersih';
			const j = await kirim(o);
			if (!j) return 'putus';
			if (perluMasuk(j)) return 'masuk';
			await bergiliran(async () => {
				if (diterima(j)) {
					o.terkirim = true;
					if (j.id) c.peta[o.id] = Number(j.id);
				} else {
					// Ditolak, misalnya karena datanya sudah dihapus dari perangkat lain. Disimpan supaya isinya tidak hilang.
					const [bentuk, ...nilai] = JSON.parse(j.hasil.data ?? '[{}]');
					c.antrean = c.antrean.filter((x) => x !== o);
					c.gagal.push({ ...o, pesan: String(nilai[bentuk.pesan - 1] ?? 'Ditolak server.') });
					terpasang = undefined;
				}
				await simpanCatatan();
			});
		}
	})().finally(() => (pengiriman = undefined)));

/** Mengganti salinan dengan isi server. Mengembalikan false kalau server tidak menjawab. */
export async function ambilSalinan() {
	const mulai = perubahan;
	try {
		const r = await fetch('/salinan', { signal: AbortSignal.timeout(20_000) });
		if (r.redirected) return true; // perlu masuk lagi
		const teks = await r.text();
		if (!r.ok || !JSON.parse(teks).tabel) return false;
		await bergiliran(async () => {
			// Ada simpanan baru selama mengunduh, jadi salinan ini mungkin belum memuatnya. Dicoba lagi berikutnya.
			if (perubahan !== mulai) return;
			const c = await bukaCatatan();
			if (c.antrean.some((o) => !o.terkirim)) return;
			await tulis('/salinan', teks);
			if (c.antrean.length) {
				c.antrean = [];
				await simpanCatatan();
			}
			terpasang = undefined;
		});
		return true;
	} catch {
		return false;
	}
}

/** Form yang disimpan dari halaman. Kalau server tidak menjawab, dikerjakan di perangkat dan masuk antrean. */
export async function simpan(url: URL, f: [string, string][]) {
	const c = await bukaCatatan();
	const o: Simpanan = {
		kunci: crypto.randomUUID(),
		id: ++c.id,
		alamat: url.pathname + url.search,
		ket: f.find(([k]) => k === '_ket')?.[1] ?? '',
		waktu: waktuIni(),
		isi: [...f.filter(([k]) => k !== '_ket'), ['_tanggal', hariIni()]]
	};
	const j = luring || (await kirimSemua()) === 'putus' ? undefined : await kirim(o);
	return bergiliran(async () => {
		// Halaman yang belum disegarkan bisa masih memakai id sementara yang di perangkat sudah berganti id asli.
		const asli = (id: string) => (c.antrean.some((x) => String(x.id) === id) ? id : String(c.peta[id] ?? id));
		o.isi = o.isi.map(([k, v]) => [k, asli(v)]);
		o.alamat = o.alamat.replace(/\d{10}/g, asli);
		if (j) {
			if (diterima(j)) {
				o.terkirim = true;
				if (j.id) c.peta[o.id] = Number(j.id);
				c.antrean.push(o);
				if (terpasang) await kerjakan(o).catch(() => (terpasang = undefined));
				await simpanCatatan().catch(() => {});
			}
			return new Response(j.teks, { status: j.status, headers: { 'Content-Type': 'application/json' } });
		}

		if (!(await pasang())) return Response.error();
		const hasil = await kerjakan(o);
		if (hasil.type !== 'failure') {
			c.antrean.push(o);
			try {
				await simpanCatatan();
			} catch {
				// Penyimpanan perangkat penuh. Jangan bilang tersimpan.
				c.antrean = c.antrean.filter((x) => x !== o);
				terpasang = undefined;
				return Response.error();
			}
		}
		luring = true;
		return Response.json(hasil);
	});
}

export const buang = (kunci: string) =>
	bergiliran(async () => {
		const c = await bukaCatatan();
		c.gagal = c.gagal.filter((o) => o.kunci !== kunci);
		if (c.antrean.some((o) => o.kunci === kunci && !o.terkirim)) {
			c.antrean = c.antrean.filter((o) => o.kunci !== kunci);
			terpasang = undefined;
		}
		await simpanCatatan();
	});

/** Dipanggil di halaman masuk. Yang belum sampai ke server tetap disimpan dan dikirim setelah masuk lagi. */
export const lupakan = () =>
	bergiliran(async () => {
		const c = await bukaCatatan();
		terpasang = undefined;
		perubahan++;
		await (await caches.open(DATA)).delete('/salinan');
		if (c.antrean.some((o) => !o.terkirim) || c.gagal.length) return;
		catatan = undefined;
		await caches.delete(DATA);
	});
