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

const lulus = (m: Dinilai) => m.bobot! >= LULUS;

/**
 * Sama dengan portal kampus. `beban` membagi dengan semua SKS yang diambil, `lulus` hanya mata kuliah yang lulus.
 * Begitu satu semester punya nilai, mata kuliahnya yang belum bernilai ikut beban dengan bobot 0.
 * IPK dan SKS lulus menghitung mata kuliah yang diulang sekali saja, dengan nilai terbaik.
 */
export function hitungNilai(matkul: Dinilai[]) {
	const bernilai = new Set(matkul.filter((m) => m.bobot !== null && m.sks).map((m) => m.semester));
	const diambil = matkul.filter((m) => m.sks && bernilai.has(m.semester)).map((m) => ({ ...m, bobot: m.bobot ?? 0 }));
	const terbaik = new Map<string, Dinilai>();
	for (const m of diambil) {
		const lama = terbaik.get(kunci(m));
		if (!lama || m.bobot > lama.bobot!) terbaik.set(kunci(m), m);
	}
	const semua = [...terbaik.values()];
	const sudahLulus = semua.filter(lulus);
	const terakhir = Math.max(...matkul.map((m) => m.semester));
	return {
		ipkBeban: rata(semua),
		ipkLulus: rata(sudahLulus),
		sksLulus: sudahLulus.reduce((n, m) => n + m.sks, 0),
		sksBerjalan: matkul
			.filter((m) => m.semester === terakhir && m.bobot === null && !sudahLulus.some((l) => kunci(l) === kunci(m)))
			.reduce((n, m) => n + m.sks, 0),
		tiapSemester: [...Map.groupBy(diambil, (m) => m.semester)]
			.map(([semester, daftar]) => ({ semester, beban: rata(daftar)!, lulus: rata(daftar.filter(lulus)) ?? 0 }))
			.sort((a, b) => a.semester - b.semester)
	};
}
