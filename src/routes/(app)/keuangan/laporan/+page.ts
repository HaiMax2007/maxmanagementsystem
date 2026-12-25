import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent }) => {
	const { form, kategoriLalu } = await parent();
	const lalu = new Map(kategoriLalu.map((k) => [k.id, k.total]));
	return {
		kategori: form.kategori
			.map((k) => ({ id: k.id, nama: k.nama, jenis: k.jenis, urutan: k.urutan, total: k.total, lalu: lalu.get(k.id) ?? 0 }))
			.filter((k) => k.total || k.lalu)
			.sort((a, b) => b.total - a.total)
	};
};
