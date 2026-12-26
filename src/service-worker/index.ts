import { version } from '$app/env';
import { assets, immutable, routes } from '$app/manifest';
import { self } from '$app/service-worker';
import {
	adaSalinan, ambilSalinan, aturLuring, BATAS, buang, DATA, dataLokal, kabar, kabari, kirimSemua, lupakan, luring, simpan, wasm
} from './antrean.ts';
import { adaAksi } from './lokal.ts';

// Server selalu didahulukan. Kalau tidak menjawab, halaman, data, dan simpanan dikerjakan di perangkat.
const APP = `app-${version}`;

const berkas = new Set([...[...immutable, ...assets].map((b) => new URL(b.path, self.location.origin).pathname), wasm]);
// File materi dan backup tidak disimpan, jadi dibiarkan lewat apa adanya.
const bukanHalaman = routes
	.filter((r) => r.endpoint)
	.map((r) => new RegExp(`^${r.id.replace(/\/\([^)]+\)/g, '').replace(/\[[^\]]+\]/g, '[^/]+')}$`));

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
	if (url.origin !== self.location.origin) return;
	if (url.pathname === '/sinkron') e.respondWith(sinkron(e.request));
	else if (e.request.method === 'POST') {
		if (e.request.headers.has('x-sveltekit-action') && adaAksi(url)) e.respondWith(form(e.request, url));
	} else if (e.request.method !== 'GET') return;
	else if (berkas.has(url.pathname)) e.respondWith(caches.match(url.pathname).then((r) => r ?? fetch(e.request)));
	else if (url.searchParams.has('x-sveltekit-invalidated')) e.respondWith(data(e.request, url));
	else if (e.request.mode === 'navigate' && !bukanHalaman.some((r) => r.test(url.pathname))) e.respondWith(halaman(e.request, url));
});

/** Dipanggil lewat sinkron() dan lupakanPerangkat() di jaringan.svelte.ts. */
async function sinkron(r: Request) {
	if (r.method === 'DELETE') await lupakan();
	else {
		const kunci = await r.text();
		if (kunci) await buang(kunci);
		const beres = await kirimSemua();
		aturLuring(beres === 'putus' || (beres === 'bersih' && !(await ambilSalinan())));
	}
	await kabari();
	return Response.json(await kabar());
}

async function form(r: Request, url: URL) {
	const isi = [...(await r.clone().formData())];
	if (isi.some(([, v]) => typeof v !== 'string')) return fetch(r);
	const jawaban = await simpan(url, isi as [string, string][]);
	await kabari();
	return jawaban;
}

/** Jawaban server setelah semua yang menunggu terkirim, atau undefined. Kalau ada salinan, menunggunya dibatasi. */
async function server(r: Request) {
	const jawaban = kirimSemua()
		.then((hasil) => (hasil === 'putus' ? undefined : fetch(r)))
		.catch(() => undefined);
	const ada = await adaSalinan();
	const j = await (ada ? Promise.race([jawaban, new Promise<undefined>((r) => setTimeout(r, BATAS))]) : jawaban);
	return ada && j && j.status >= 500 ? undefined : j;
}

async function halaman(r: Request, url: URL) {
	if (url.pathname === '/luring') {
		aturLuring(true);
		return (await caches.match('/luring')) ?? fetch(r);
	}
	const j = await server(r);
	if (j) aturLuring(false);
	return j ?? Response.redirect(`/luring?ke=${encodeURIComponent(url.pathname + url.search)}`);
}

async function data(r: Request, url: URL) {
	// Kalau sudah tahu terputus, tidak menunggu lagi. sinkron() yang mengakhirinya.
	const j = luring ? undefined : await server(r);
	const jawaban = j ?? (await dataLokal(url)) ?? Response.error();
	aturLuring(!j);
	await kabari();
	return jawaban;
}
