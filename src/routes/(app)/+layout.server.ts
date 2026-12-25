import type { LayoutServerLoad } from './$types';

// Dibaca di server supaya menu yang ditutup tidak sempat terbuka saat halaman dimuat.
export const load: LayoutServerLoad = ({ cookies }) => ({
	menuTerbuka: cookies.get('sidebar_state') !== 'false',
	tema: cookies.get('tema') ?? 'sistem'
});
