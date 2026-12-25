<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { Button } from '#lib/components/ui/button/index.js';
	import { bulanPendek, geserBulan, namaBulan } from '#lib/format.ts';
	let { bulan }: { bulan: string } = $props();
	const lalu = $derived(geserBulan(bulan, -1));
	const nanti = $derived(geserBulan(bulan, 1));
</script>

<nav class="flex items-center gap-1" aria-label="Pilih bulan">
	<Button variant="outline" size="icon" href="?bulan={lalu}" data-sveltekit-reset={false} aria-label={namaBulan(lalu)}><ChevronLeft /></Button>
	<span class="min-w-20 text-center text-sm font-medium tabular-nums" aria-live="polite">{bulanPendek(bulan)} {bulan.slice(0, 4)}</span>
	<Button variant="outline" size="icon" href="?bulan={nanti}" data-sveltekit-reset={false} aria-label={namaBulan(nanti)}><ChevronRight /></Button>
</nav>
