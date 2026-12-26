import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { defineConfig, type Plugin } from 'vite';

// Di Vercel, DATABASE_URL datang dari pengaturan proyek.
if (existsSync('.env')) process.loadEnvFile('.env');

/**
 * Service worker memakai kode server yang sama, supaya Max tetap bekerja tanpa internet. SvelteKit melarangnya, jadi
 * hanya berkas ini yang diizinkan. Sambungan ke Postgres diganti SQLite.
 */
const kodeServerDiPerangkat: Plugin = {
	name: 'kode-server-di-perangkat',
	enforce: 'pre',
	applyToEnvironment: (env) => env.name === 'serviceWorker',
	// redirect() dari SvelteKit membaca `window`, yang tidak ada di service worker.
	config: () => ({ environments: { serviceWorker: { define: { 'window.location': 'self.location' } } } }),
	load(id) {
		if (id.endsWith('/src/lib/server/sambungan.ts')) return "export * from '/src/service-worker/sambungan.ts';";
		if (/\/src\/(lib\/server\/(db|isian|modul)|routes\/\(app\)\/(?!pengaturan\/).*\.server)\.ts$/.test(id)) return readFile(id, 'utf8');
	}
};

export default defineConfig({
	plugins: [
		kodeServerDiPerangkat,
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({ runtime: 'nodejs24.x', regions: ['dub1'] }) // Dublin, sama dengan database (eu-west-1)
		})
	]
});
