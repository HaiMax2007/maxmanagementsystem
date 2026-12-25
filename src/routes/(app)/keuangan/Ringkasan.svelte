<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { namaBulan, rp } from '#lib/format.ts';
	import type { ringkasan } from './modul.server.ts';
	import Pai, { persen, warna } from './Pai.svelte';
	let { data }: { data: Awaited<ReturnType<typeof ringkasan>> } = $props();

	const isi = $derived(data.kategori.filter((k) => k.jenis === 'keluar' && k.total).sort((a, b) => b.total - a.total));
	const total = $derived(isi.reduce((n, k) => n + k.total, 0));
</script>

<Card.Root>
	<Card.Header>
		<Card.Title><h2>Pengeluaran per kategori</h2></Card.Title>
		<Card.Description>{isi.length ? `${rp(total)} di ${namaBulan(data.bulan)}` : `Belum ada pengeluaran di ${namaBulan(data.bulan)}.`}</Card.Description>
	</Card.Header>
	{#if isi.length}
		<Card.Content class="grid gap-4">
			<Pai kategori={isi} />
			<ul class="grid gap-2">
				{#each isi as k (k.id)}
					<li class="grid grid-cols-[auto_minmax(0,1fr)_auto_2.5rem] items-baseline gap-2">
						<span class="size-2.5 rounded-[2px]" style:background={warna(k.urutan)}></span>
						<span class="wrap-anywhere">{k.nama}</span>
						<span class="tabular-nums">{rp(k.total)}</span>
						<span class="text-right text-muted-foreground tabular-nums">{persen(k.total, total)}</span>
					</li>
				{/each}
			</ul>
		</Card.Content>
	{/if}
</Card.Root>
