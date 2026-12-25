<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	// Halaman kosong yang disimpan di perangkat. Isinya dibuat di browser dari salinan data, lihat service-worker.
	const buka = (jalur: string) => goto(jalur, { replaceState: true });
	onMount(() => {
		buka(page.url.searchParams.get('ke') ?? '/').catch(() => buka('/')); // alamat yang tidak dikenal
	});
</script>

<svelte:head><title>Max</title></svelte:head>
<main class="grid min-h-svh place-items-center"><img src="/ikon.svg" alt="Membuka Max" class="size-11" /></main>
