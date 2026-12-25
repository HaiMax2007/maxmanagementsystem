<script lang="ts">
	import House from '@lucide/svelte/icons/house';
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { daftarModul, modulAktif } from '#lib/modul.ts';
	import MenuSamping from '#lib/ui/MenuSamping.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let terbuka = $state(untrack(() => data.menuTerbuka));
	const bawah = [
		{ id: undefined, nama: 'Beranda', ikon: House, jalur: '/' },
		...daftarModul.map((m) => ({ id: m.id, nama: m.nama, ikon: m.ikon, jalur: m.halaman[0].jalur }))
	];
	const aktif = $derived(page.url.pathname === '/' ? '/' : modulAktif(page.url.pathname)?.halaman[0].jalur);
</script>

<a href="#isi" class="sr-only z-50 rounded-md bg-background p-3 focus:not-sr-only focus:absolute focus:top-2 focus:left-2">Langsung ke isi</a>

<Sidebar.Provider bind:open={terbuka}>
	<MenuSamping />
	<Sidebar.Inset id="isi" tabindex={-1} class="min-w-0 pb-[calc(4rem+env(safe-area-inset-bottom))] outline-none md:pb-0">
		{@render children()}
	</Sidebar.Inset>
	<nav
		aria-label="Modul"
		class="fixed inset-x-0 bottom-0 z-20 flex border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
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
