<script lang="ts">
	import type { Snippet } from 'svelte';
	import { navigating, page } from '$app/state';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { halamanAktif, modulAktif } from '#lib/modul.ts';
	type Props = {
		judul: string;
		/** Halaman di atasnya, untuk halaman rincian. */
		atas?: { jalur: string; nama: string };
		/** Tombol di kanan. */
		children?: Snippet;
	};
	let { judul, atas, children }: Props = $props();
	const modul = $derived(modulAktif(page.url.pathname));
	// Tab yang ditekan langsung ditandai, tanpa menunggu datanya datang.
	const aktif = $derived(halamanAktif((navigating.to?.url ?? page.url).pathname));
</script>

<svelte:head><title>{judul} · Max</title></svelte:head>

<header class="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2 md:px-6">
	<div class="flex min-w-0 flex-1 basis-40 items-center gap-2">
		<Sidebar.Trigger class="-ms-1.5" />
		<Separator orientation="vertical" class="me-1 h-4! self-center!" />
		{#if atas}
			<a href={atas.jalur} class="shrink-0 text-sm text-muted-foreground hover:text-foreground max-sm:hidden">{atas.nama}</a>
			<span class="text-muted-foreground max-sm:hidden" aria-hidden="true">/</span>
		{/if}
		<h1 class="text-base font-semibold wrap-anywhere sm:truncate" title={judul}>{judul}</h1>
	</div>
	{#if children}<div class="flex flex-wrap items-center gap-2">{@render children()}</div>{/if}
</header>

{#if modul}
	<nav class="tab-modul no-scrollbar flex gap-1 overflow-x-auto border-b px-3 md:hidden" aria-label="Halaman {modul.nama}">
		{#each modul.halaman as h (h.jalur)}
			<a
				href={h.jalur}
				aria-current={h === aktif ? 'page' : undefined}
				class="shrink-0 border-b-2 border-transparent px-2 py-3 text-sm text-muted-foreground transition-colors aria-[current]:border-primary aria-[current]:font-medium aria-[current]:text-foreground"
				>{h.nama}</a
			>
		{/each}
	</nav>
{/if}
