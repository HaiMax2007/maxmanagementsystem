/** Pertanyaan yang sedang tampil di Tanya.svelte. `jawab` kosong berarti tidak ada. */
export const tanya = $state<{ isi: string; jawab?: (ya: boolean) => void }>({ isi: '' });

export const tanyakan = (isi: string) =>
	new Promise<boolean>((jawab) => {
		tanya.isi = isi;
		tanya.jawab = jawab;
	});
