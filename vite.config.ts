import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';

// Di Vercel, DATABASE_URL datang dari pengaturan proyek.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
	plugins: [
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
