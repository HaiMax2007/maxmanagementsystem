import { redirect } from '@sveltejs/kit';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { sesiSah } from '#lib/server/auth.ts';
import { migrasikanSemua } from '#lib/server/modul.ts';

export const init: ServerInit = () => migrasikanSemua();

export const handle: Handle = async ({ event, resolve }) => {
	// Semua halaman terkunci, termasuk modul yang ditambahkan nanti. Kecuali /masuk, dan /luring yang tidak berisi data.
	if (event.route.id !== '/masuk' && event.route.id !== '/luring' && !(await sesiSah(event.cookies.get('sesi')))) {
		const ke = event.request.method === 'GET' ? event.url.pathname + event.url.search : '/';
		redirect(303, ke === '/' ? '/masuk' : `/masuk?ke=${encodeURIComponent(ke)}`);
	}

	const tema = event.cookies.get('tema');
	const res = await resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace('%tema%', tema === 'terang' || tema === 'gelap' ? tema : 'sistem')
	});
	res.headers.set('X-Frame-Options', 'DENY');
	res.headers.set('X-Content-Type-Options', 'nosniff');
	res.headers.set('Referrer-Policy', 'same-origin');
	return res;
};
