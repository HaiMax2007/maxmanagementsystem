export type Acara = {
	/** Jam "08:00". Tanpa `selesai` berarti batas waktu, bukan kegiatan. */
	mulai: string;
	selesai?: string;
	judul: string;
	ket?: string;
	jalur: string;
};

export const menit = (jam: string) => Number(jam.slice(0, 2)) * 60 + Number(jam.slice(3, 5));

/**
 * Menaruh kegiatan yang bentrok di lajur berbeda. Tiap kegiatan dapat `lajur` (dari 0) dan
 * `dari`, jumlah lajur di kelompok bentroknya.
 */
export function susunLajur<T extends { mulai: string; selesai?: string }>(daftar: T[]) {
	const hasil: (T & { lajur: number; dari: number })[] = [];
	let kelompok: typeof hasil = [];
	let ujung: number[] = [];
	for (const k of daftar.toSorted((x, y) => x.mulai.localeCompare(y.mulai))) {
		const mulai = menit(k.mulai);
		if (ujung.every((u) => u <= mulai)) {
			kelompok = [];
			ujung = [];
		}
		let lajur = ujung.findIndex((u) => u <= mulai);
		if (lajur < 0) lajur = ujung.length;
		ujung[lajur] = menit(k.selesai ?? k.mulai);
		const baru = { ...k, lajur, dari: 1 };
		kelompok.push(baru);
		hasil.push(baru);
		for (const x of kelompok) x.dari = ujung.length;
	}
	return hasil;
}
