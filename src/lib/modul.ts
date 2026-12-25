import type { Component } from 'svelte';

type Ikon = Component<{ class?: string }>;

/** Isi `modul.ts` di folder tiap modul. Lihat README untuk cara menambah modul. */
export type Modul = {
	id: string;
	nama: string;
	ikon: Ikon;
	urutan: number;
	halaman: { jalur: string; nama: string; ikon: Ikon }[];
};

/** Satu kotak angka di beranda. */
export type Angka = { judul: string; nilai: string; ket?: string; jalur?: string; buruk?: boolean };

const berkas = import.meta.glob<{ default: Modul }>('/src/routes/**/modul.ts', { eager: true });

export const daftarModul = Object.values(berkas)
	.map((m) => m.default)
	.sort((a, b) => a.urutan - b.urutan);

export const modulAktif = (jalur: string) => daftarModul.find((m) => m.id === jalur.split('/')[1]);

/** Halaman dengan awalan terpanjang, jadi /kuliah/matkul/3 tetap menandai /kuliah. */
export const halamanAktif = (jalur: string) =>
	modulAktif(jalur)
		?.halaman.filter((h) => jalur === h.jalur || jalur.startsWith(`${h.jalur}/`))
		.sort((a, b) => b.jalur.length - a.jalur.length)[0];
