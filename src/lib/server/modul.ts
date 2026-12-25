import type { Acara } from '../acara.ts';
import type { Angka } from '../modul.ts';
import { migrasiInti, migrasikan } from './db.ts';

/**
 * Isi `modul.server.ts` di folder tiap modul. Untuk beranda: `angka` mengisi kotak angka,
 * `acara` mengisi daftar Hari ini, dan `ringkasan` menjadi prop `data` di Ringkasan.svelte.
 */
type ModulServer = {
	id: string;
	migrasi: string[];
	angka?: () => Promise<Angka[]>;
	ringkasan?: () => Promise<unknown>;
	acara?: (tanggal: string) => Promise<Acara[]>;
};

const berkas = Object.values(
	import.meta.glob<ModulServer>('/src/routes/**/modul.server.ts', { eager: true })
);

export const migrasikanSemua = () => migrasikan([{ id: 'inti', migrasi: migrasiInti }, ...berkas]);

export const semuaRingkasan = async () =>
	Object.fromEntries(await Promise.all(berkas.map(async (m) => [m.id, await m.ringkasan?.()])));

export const semuaAngka = async () => (await Promise.all(berkas.map((m) => m.angka?.() ?? []))).flat();

export const semuaAcara = async (tanggal: string) =>
	(await Promise.all(berkas.map((m) => m.acara?.(tanggal) ?? [])))
		.flat()
		.sort((a, b) => a.mulai.localeCompare(b.mulai));
