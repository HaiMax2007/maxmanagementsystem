import { redirect } from '@sveltejs/kit';
import { aturSandi, buatSesi, hapusSesi, sandiCocok } from '#lib/server/auth.ts';
import { aksi, pilihan, Salah } from '#lib/server/isian.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ cookies }) => ({ tema: cookies.get('tema') ?? 'sistem' });

export const actions: Actions = {
	tema: aksi((f, { cookies, url }) => {
		cookies.set('tema', pilihan(f, 'tema', ['sistem', 'terang', 'gelap']), {
			path: '/',
			secure: url.protocol === 'https:',
			maxAge: 31_536_000
		});
	}),
	sandi: aksi(async (f, { cookies, url }) => {
		const baru = String(f.get('baru') ?? '');
		if (!(await sandiCocok(String(f.get('lama') ?? ''))))
			throw new Salah('Kata sandi sekarang salah.', 'lama');
		if (baru.length < 8) throw new Salah('Pakai minimal 8 karakter.', 'baru');
		await aturSandi(baru);
		const { token, umur } = await buatSesi();
		cookies.set('sesi', token, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: url.protocol === 'https:',
			maxAge: umur
		});
	}),
	keluar: async ({ cookies }) => {
		await hapusSesi(cookies.get('sesi') ?? '');
		cookies.delete('sesi', { path: '/' });
		redirect(303, '/masuk');
	}
};
