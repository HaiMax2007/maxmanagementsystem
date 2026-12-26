/** Satu simpanan yang belum sampai atau ditolak server. */
export type Perubahan = { kunci: string; alamat: string; ket: string; waktu: string; pesan?: string };

/** Keadaan yang dikabarkan service worker ke halaman. */
export type Kabar = {
	luring: boolean;
	/** Waktu data terakhir diambil dari server. */
	disimpan?: string;
	menunggu: Perubahan[];
	gagal: Perubahan[];
	/** Id sementara dan id aslinya setelah terkirim. */
	peta: Record<string, number>;
};
