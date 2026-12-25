import { browser, dev, version } from '$app/env';
import { waktuIni } from './format.ts';
import { daftarModul } from './modul.ts';

/** `disimpan` adalah waktu salinan data yang sedang tampil. Diisi oleh service worker. */
export const jaringan = $state<{ luring: boolean; disimpan?: string }>({ luring: false });

if (browser)
	navigator.serviceWorker?.addEventListener('message', ({ data }) => {
		jaringan.luring = data.luring;
		jaringan.disimpan = data.luring ? data.disimpan : undefined;
	});

let batal: AbortController | undefined;

/** Menyimpan data terbaru semua modul di perangkat, supaya bisa dilihat tanpa internet. */
export async function simpanSalinan() {
	batal?.abort();
	if (dev || !('caches' in window)) return;
	const { signal } = (batal = new AbortController());
	try {
		// Menunggu sebentar supaya tidak berebut koneksi dengan halaman yang sedang dibuka.
		await new Promise((r) => setTimeout(r, 2000));
		if (signal.aborted) return;
		const jalur = ['/', ...daftarModul.map((m) => `/${m.id}`), '/pengaturan'];
		const isi = await Promise.all(
			jalur.map(async (j) => {
				const r = await fetch(`${j === '/' ? '' : j}/__data.json`, { signal });
				const teks = await r.text();
				// Sesi yang habis dijawab 200 berisi pengalihan ke halaman masuk.
				const { type, nodes } = JSON.parse(teks);
				if (!r.ok || type !== 'data' || nodes.some((n: { type: string } | null) => n?.type === 'error')) throw new Error(j);
				return teks;
			})
		);
		const c = await caches.open(`data-${version}`);
		if (signal.aborted) return;
		const headers = { 'Content-Type': 'application/json', 'x-disimpan': waktuIni() };
		await Promise.all(jalur.map((j, i) => c.put(j, new Response(isi[i], { headers }))));
	} catch {
		// Salinan sebelumnya tetap dipakai.
	}
}

/** Dipanggil saat sudah keluar, supaya data tidak tertinggal di perangkat. */
export async function hapusSalinan() {
	batal?.abort();
	if (!('caches' in window)) return;
	for (const k of await caches.keys()) if (k.startsWith('data-')) await caches.delete(k);
}
