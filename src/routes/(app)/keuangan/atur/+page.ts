import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent }) => {
	const { dompet, kategori } = (await parent()).form;
	return { dompet, kategori };
};
