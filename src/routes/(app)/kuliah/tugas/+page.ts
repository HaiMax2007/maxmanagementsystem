import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent }) => {
	const { semester, matkul } = await parent();
	return { matkul: matkul.filter((m) => m.semester_id === semester[0]?.id).map(({ id, nama }) => ({ id, nama })) };
};
