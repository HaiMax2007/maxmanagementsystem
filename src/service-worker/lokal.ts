import { isActionFailure, isRedirect } from '@sveltejs/kit';
import { stringify } from 'devalue';

// Menjalankan `load` dan form action dari +layout.server.ts dan +page.server.ts di perangkat.

type Kejadian = {
	url: URL;
	params: Record<string, string>;
	cookies: { get: (nama: string) => string | undefined };
	request: { headers: Headers; formData: () => Promise<FormData> };
	setHeaders: () => void;
};
type Berkas = {
	load?: (k: Kejadian) => unknown;
	actions?: Record<string, (k: Kejadian) => unknown>;
};

const AWAL = '/src/routes/(app)';
// Pengaturan (kata sandi, backup, tema) hanya bekerja di server.
const berkas = Object.entries(
	import.meta.glob<Berkas>(['/src/routes/(app)/**/+{layout,page}.server.ts', '!/src/routes/(app)/pengaturan/**'], { eager: true })
).map(([alamat, isi]) => {
	const [, folder, jenis] = alamat.slice(AWAL.length).match(/^(.*)\/\+(layout|page)/)!;
	const pola = folder.replace(/\[(\w+)\]/g, '(?<$1>[^/]+)');
	return { ...isi, folder, layout: jenis === 'layout', pola: new RegExp(`^${pola}${jenis === 'layout' ? '(/|$)' : '$'}`) };
});

function cocok(url: URL) {
	const jalur = url.pathname.replace(/\/$/, '');
	const ada = berkas.filter((b) => b.pola.test(jalur)).sort((a, b) => a.folder.length - b.folder.length);
	const halaman = ada.find((b) => !b.layout);
	return { layout: ada.filter((b) => b.layout), halaman, params: { ...halaman?.pola.exec(jalur)?.groups } };
}

const namaAksi = (url: URL) => [...url.searchParams.keys()].find((k) => k.startsWith('/'))?.slice(1) ?? 'default';
const cariAksi = (url: URL) => cocok(url).halaman?.actions?.[namaAksi(url)];
export const adaAksi = (url: URL) => !!cariAksi(url);

/** Hasilnya sama dengan jawaban server untuk form action. */
export async function jalankanAksi(url: URL, isi: [string, string][]) {
	const f = new FormData();
	for (const [k, v] of isi) f.append(k, v);
	try {
		const hasil = await cariAksi(url)!({
			url,
			params: cocok(url).params,
			cookies: { get: () => undefined },
			request: { headers: new Headers(), formData: async () => f },
			setHeaders: () => {}
		});
		if (isActionFailure(hasil)) return { type: 'failure' as const, status: hasil.status, data: stringify(hasil.data) };
		return { type: 'success' as const, status: 200, data: stringify(hasil) };
	} catch (e) {
		if (isRedirect(e)) return { type: 'redirect' as const, status: e.status, location: e.location };
		throw e;
	}
}

/**
 * Isi `__data.json`. `diminta` berisi satu angka per layout dan halaman, 1 berarti perlu dimuat.
 * Setiap folder di bawah (app) yang punya +layout.svelte atau +layout.ts juga harus punya +layout.server.ts,
 * karena urutannya dihitung dari sini.
 */
export async function muat(url: URL, diminta: string, kuki: Record<string, string>) {
	const { layout, halaman, params } = cocok(url);
	const susunan = [undefined, ...layout]; // yang pertama src/routes/+layout.svelte
	const nodes: string[] = [];
	for (let i = 0; i < diminta.length; i++) {
		const muatan = (i === diminta.length - 1 ? halaman : susunan[i])?.load;
		if (!muatan) nodes.push('null');
		else if (diminta[i] !== '1') nodes.push('{"type":"skip"}');
		else {
			const dibaca = new Set<string>();
			const alamat = new URL(url);
			const cari = alamat.searchParams;
			cari.get = (k) => (dibaca.add(k), URLSearchParams.prototype.get.call(cari, k));
			const isi = await muatan({
				url: alamat,
				params,
				cookies: { get: (nama) => kuki[nama] },
				request: { headers: new Headers(), formData: async () => new FormData() },
				setHeaders: () => {}
			});
			nodes.push(`{"type":"data","data":${stringify(isi)},"uses":${JSON.stringify({ search_params: [...dibaca], params: Object.keys(params) })}}`);
		}
	}
	return `{"type":"data","nodes":[${nodes}]}`;
}
