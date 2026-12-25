import { version } from '$app/env';
import { assets, immutable, routes } from '$app/manifest';
import { self } from '$app/service-worker';

// Server selalu didahulukan. Salinan di perangkat baru dipakai kalau server tidak menjawab.
// Salinan datanya diisi oleh simpanSalinan() di jaringan.svelte.ts.
const APP = `app-${version}`;
const DATA = `data-${version}`;
const BATAS = 6000; // ms menunggu server sebelum memakai salinan

const berkas = new Set([...immutable, ...assets].map((b) => new URL(b.path, self.location.origin).pathname));
// File materi dan backup tidak disimpan, jadi dibiarkan lewat apa adanya.
const bukanHalaman = routes
	.filter((r) => r.endpoint)
	.map((r) => new RegExp(`^${r.id.replace(/\/\([^)]+\)/g, '').replace(/\[[^\]]+\]/g, '[^/]+')}$`));

/** Halaman di perangkat baru saja dibuka karena server tidak menjawab, jadi datanya tidak perlu menunggu lagi. */
let langsungSalinan = false;

self.addEventListener('install', (e) => {
	e.waitUntil(
		caches
			.open(APP)
			.then((c) => c.addAll([...berkas, new Request('/luring', { cache: 'reload' })]))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (e) => {
	e.waitUntil(
		caches
			.keys()
			.then((semua) => Promise.all(semua.filter((k) => k !== APP && k !== DATA).map((k) => caches.delete(k))))
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (e) => {
	const url = new URL(e.request.url);
	if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
	if (berkas.has(url.pathname)) e.respondWith(caches.match(url.pathname).then((r) => r ?? fetch(e.request)));
	// Tanpa parameter ini berarti simpanSalinan(), yang harus mendapat jawaban asli dari server.
	else if (url.searchParams.has('x-sveltekit-invalidated')) e.respondWith(data(e, url));
	else if (e.request.mode === 'navigate' && !bukanHalaman.some((r) => r.test(url.pathname))) e.respondWith(halaman(e, url));
});

/** Data semua tab satu modul sama, jadi yang disimpan hanya data halaman utamanya. */
const salinan = async (jalur: string) => (await caches.open(DATA)).match(`/${jalur.split('/')[1]}`);

/** Jawaban server, atau undefined kalau gagal. Kalau ada salinan, menunggunya dibatasi. */
function server(e: FetchEvent, adaSalinan: boolean) {
	const jawaban = fetch(e.request).catch(() => undefined);
	if (!adaSalinan) return jawaban;
	return Promise.race([jawaban, new Promise<undefined>((r) => setTimeout(r, BATAS))]);
}

async function halaman(e: FetchEvent, url: URL) {
	if (url.pathname === '/luring') {
		langsungSalinan = true;
		return (await caches.match('/luring')) ?? fetch(e.request);
	}
	const dariServer = await server(e, !!(await salinan(url.pathname)));
	return dariServer ?? Response.redirect(`/luring?ke=${encodeURIComponent(url.pathname + url.search)}`);
}

async function data(e: FetchEvent, url: URL) {
	const simpanan = await salinan(url.pathname.replace(/__data\.json$/, ''));
	const dariServer = langsungSalinan && simpanan ? undefined : await server(e, !!simpanan);
	langsungSalinan = false;
	const klien = await self.clients.get(e.clientId);
	klien?.postMessage({ luring: !dariServer, disimpan: simpanan?.headers.get('x-disimpan') });
	return dariServer ?? simpanan ?? Response.error();
}
