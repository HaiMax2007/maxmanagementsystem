<script lang="ts">
	import House from '@lucide/svelte/icons/house';
	import { untrack } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { daftarModul, halamanAktif, modulAktif } from '#lib/modul.ts';
	import MenuSamping from '#lib/ui/MenuSamping.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let terbuka = $state(untrack(() => data.menuTerbuka));
	const bawah = [
		{ id: undefined, nama: 'Beranda', ikon: House, jalur: '/' },
		...daftarModul.map((m) => ({ id: m.id, nama: m.nama, ikon: m.ikon, jalur: m.halaman[0].jalur }))
	];
	const aktif = $derived(page.url.pathname === '/' ? '/' : modulAktif(page.url.pathname)?.halaman[0].jalur);

	// Pindah tab dalam satu modul: isinya bergeser searah urutan tab. Gayanya ada di app.css.
	let geseran: ViewTransition | undefined;
	onNavigate((nav) => {
		const dari = nav.from?.url.pathname ?? '';
		const ke = nav.to?.url.pathname ?? '';
		const modul = modulAktif(ke);
		if (!modul || modul !== modulAktif(dari)) return;
		const urutan = (jalur: string) => modul.halaman.indexOf(halamanAktif(jalur)!);
		const arah = urutan(ke) - urutan(dari);
		const lama = document.querySelector('.isi');
		if (
			!arah ||
			!lama ||
			!document.startViewTransition ||
			matchMedia('(prefers-reduced-motion: reduce)').matches ||
			document.querySelector('[data-mobile="true"]') // menu samping di HP masih menutupi halaman
		)
			return;

		const akar = document.documentElement;
		const atas = lama.getBoundingClientRect().top;
		return new Promise<void>((lanjut) => {
			akar.dataset.geser = arah > 0 ? 'maju' : 'mundur';
			const ini = document.startViewTransition(async () => {
				lanjut();
				await nav.complete;
				// Halaman lama tetap di tempatnya walau sudah digulir atau tinggi kepalanya beda.
				const baru = document.querySelector('.isi')?.getBoundingClientRect().top ?? atas;
				akar.style.setProperty('--geser-atas', `${atas - baru}px`);
			});
			geseran = ini;
			// Keduanya gagal kalau perpindahan ini disusul perpindahan berikutnya.
			ini.ready.catch(() => {});
			ini.updateCallbackDone.catch(() => {});
			ini.finished.finally(() => geseran === ini && delete akar.dataset.geser).catch(() => {});
		});
	});
</script>

<a href="#isi" class="sr-only z-50 rounded-md bg-background p-3 focus:not-sr-only focus:absolute focus:top-2 focus:left-2">Langsung ke isi</a>

<Sidebar.Provider bind:open={terbuka}>
	<MenuSamping />
	<Sidebar.Inset id="isi" tabindex={-1} class="min-w-0 pb-[calc(4rem+env(safe-area-inset-bottom))] outline-none md:pb-0">
		{@render children()}
	</Sidebar.Inset>
	<nav
		aria-label="Modul"
		class="menu-bawah fixed inset-x-0 bottom-0 z-20 flex border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
	>
		{#each bawah as b (b.jalur)}
			<a
				href={b.jalur}
				aria-current={aktif === b.jalur ? 'true' : undefined}
				class="flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs text-muted-foreground aria-[current]:font-medium aria-[current]:text-primary"
				><b.ikon class="size-5" />{b.nama}</a
			>
		{/each}
	</nav>
</Sidebar.Provider>
