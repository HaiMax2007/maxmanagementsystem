import { fail, redirect } from '@sveltejs/kit';
import {
	aturSandi, buatSesi, catatPercobaan, lupakanPercobaan, sandiCocok, sesiSah, sudahPunyaSandi
} from '#lib/server/auth.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies }) => {
	if (await sesiSah(cookies.get('sesi'))) redirect(303, '/');
	return { baru: !(await sudahPunyaSandi()) };
};

export const actions: Actions = {
	default: async ({ request, cookies, url, getClientAddress }) => {
		const f = await request.formData();
		const sandi = String(f.get('sandi') ?? '');

		if (!(await sudahPunyaSandi())) {
			if (sandi.length < 8) return fail(400, { pesan: 'Pakai minimal 8 karakter.', bidang: 'sandi' });
			if (sandi !== f.get('ulang'))
				return fail(400, { pesan: 'Belum sama dengan kata sandi di atas.', bidang: 'ulang' });
			await aturSandi(sandi);
		} else {
			const ip = getClientAddress();
			const tunggu = await catatPercobaan(ip);
			if (tunggu)
				return fail(429, { pesan: `Terlalu banyak percobaan. Coba lagi ${tunggu} detik lagi.`, bidang: 'sandi' });
			if (!(await sandiCocok(sandi))) return fail(400, { pesan: 'Kata sandi salah.', bidang: 'sandi' });
			await lupakanPercobaan(ip);
		}

		const { token, umur } = await buatSesi();
		cookies.set('sesi', token, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: url.protocol === 'https:',
			maxAge: umur
		});

		// Hanya alamat di dalam app ini.
		const ke = new URL(url.searchParams.get('ke') ?? '/', url.origin);
		redirect(303, ke.origin === url.origin ? ke.pathname + ke.search : '/');
	}
};
