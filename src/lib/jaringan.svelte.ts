import { toast } from 'svelte-sonner';
import { browser } from '$app/env';
import type { Kabar } from './kabar.ts';

/** Diisi oleh service worker. `disimpan` adalah waktu data terakhir diambil dari server. */
export const jaringan = $state<Kabar>({ luring: false, menunggu: [], gagal: [], peta: {} });

function terima(k: Kabar) {
	if (jaringan.menunggu.length && !k.menunggu.length && !k.gagal.length) toast.success('Semua perubahan sudah terkirim.');
	// Minta browser tidak membuang data ini saat penyimpanan penuh.
	if (!jaringan.menunggu.length && k.menunggu.length) navigator.storage?.persist?.();
	Object.assign(jaringan, k);
}
if (browser) navigator.serviceWorker?.addEventListener('message', ({ data }) => terima(data));

/** Mengirim yang menunggu lalu memperbarui data di perangkat. Mengembalikan true kalau server menjawab. */
export async function sinkron(buang = '') {
	clearTimeout(nanti);
	if (!navigator.serviceWorker?.controller) {
		const ada = await fetch('/ikon.svg', { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(6000) }).catch(() => null);
		jaringan.luring = !ada?.ok;
	} else
		await fetch('/sinkron', { method: 'POST', body: buang })
			.then(async (r) => terima(await r.json()))
			.catch(() => {});
	return !jaringan.luring;
}

let nanti: ReturnType<typeof setTimeout> | undefined;
/** Menunggu sebentar supaya tidak berebut koneksi dengan halaman yang sedang dibuka. */
export function sinkronNanti() {
	clearTimeout(nanti);
	nanti = setTimeout(sinkron, 2000);
}

/** Dipanggil saat sudah keluar, supaya data tidak tertinggal di perangkat. Yang belum terkirim tetap disimpan. */
export async function lupakanPerangkat() {
	clearTimeout(nanti);
	if (navigator.serviceWorker?.controller) await fetch('/sinkron', { method: 'DELETE' }).catch(() => {});
}
