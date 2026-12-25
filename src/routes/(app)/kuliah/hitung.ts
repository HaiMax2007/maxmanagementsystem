export type Dinilai = {
	semester: number;
	kode: string;
	nama: string;
	sks: number;
	/** Bobot dikali 100 (A = 400), null kalau belum ada nilai. */
	bobot: number | null;
};

/** Nilai C. Di bawah ini mata kuliahnya tidak lulus. */
const LULUS = 200;

const rata = (daftar: Dinilai[]) => {
	const sks = daftar.reduce((n, m) => n + m.sks, 0);
	return sks ? daftar.reduce((n, m) => n + m.bobot! * m.sks, 0) / sks / 100 : null;
};
const kunci = (m: Dinilai) => (m.kode.trim() || m.nama.trim()).toLowerCase();

/**
 * Tiap semester: `beban` menghitung semua nilai di semester itu, `lulus` hanya mata kuliah yang lulus.
 * IPK dan SKS lulus menghitung mata kuliah yang diulang sekali saja, dengan nilai terbaik.
 */
export function hitungNilai(matkul: Dinilai[]) {
	const dinilai = matkul.filter((m) => m.bobot !== null && m.sks);
	const terbaik = new Map<string, Dinilai>();
	for (const m of dinilai) {
		const lama = terbaik.get(kunci(m));
		if (!lama || m.bobot! > lama.bobot!) terbaik.set(kunci(m), m);
	}
	const lulus = [...terbaik.values()].filter((m) => m.bobot! >= LULUS);
	const sudahLulus = new Set(lulus.map(kunci));
	const berjalan = [
		...new Map(
			matkul.filter((m) => m.bobot === null && !sudahLulus.has(kunci(m))).map((m) => [kunci(m), m])
		).values()
	];
	return {
		ipk: rata([...terbaik.values()]),
		sksLulus: lulus.reduce((n, m) => n + m.sks, 0),
		sksBerjalan: berjalan.reduce((n, m) => n + m.sks, 0),
		tiapSemester: [...Map.groupBy(dinilai, (m) => m.semester)]
			.map(([semester, daftar]) => ({
				semester,
				beban: rata(daftar)!,
				lulus: rata(daftar.filter((m) => m.bobot! >= LULUS)) ?? 0
			}))
			.sort((a, b) => a.semester - b.semester)
	};
}
