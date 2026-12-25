<script lang="ts" module>
	/** Warna mengikuti kategorinya, jadi tidak berubah saat ganti bulan. Kategori kesembilan dan seterusnya abu-abu. */
	export const warna = (urutan: number) => (urutan <= 8 ? `var(--kategori-${urutan})` : 'var(--chart-2)');
	export const persen = (n: number, total: number) => (n && n / total < 0.005 ? '<1%' : `${Math.round((n / (total || 1)) * 100)}%`);
</script>

<script lang="ts">
	import { PieChart } from 'layerchart';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import { rp } from '#lib/format.ts';
	import { geser } from '#lib/geser.ts';
	import type { Kategori } from './modul.server.ts';
	type Irisan = Pick<Kategori, 'id' | 'nama' | 'total' | 'urutan'>;
	let { kategori }: { kategori: Irisan[] } = $props();

	const isi = $derived(kategori.map((k) => ({ ...k, warna: warna(k.urutan) })));
	const total = $derived(kategori.reduce((n, k) => n + k.total, 0));
</script>

<!-- Nama dan angkanya selalu ada di daftar di sebelahnya, jadi gambar ini dilewati pembaca layar. -->
<Chart.Container config={{}} class="mx-auto aspect-square w-full max-w-52" aria-hidden="true">
	{#await geser.selesai then}
		<PieChart
			data={isi}
			key="id"
			label="nama"
			value="total"
			c="warna"
			props={{ arc: { stroke: 'var(--card)', strokeWidth: isi.length > 1 ? 2 : 0 } }}
		>
			{#snippet tooltip({ context })}
				{const k = $derived(context.tooltip.data as (typeof isi)[number] | null)}
				<Chart.Tooltip hideLabel>
					{#snippet formatter()}
						{#if k}
							<span class="size-2.5 self-center rounded-[2px]" style:background={k.warna}></span>
							<span class="text-muted-foreground">{k.nama}</span>
							<span class="font-medium tabular-nums">{rp(k.total)} · {persen(k.total, total)}</span>
						{/if}
					{/snippet}
				</Chart.Tooltip>
			{/snippet}
		</PieChart>
	{/await}
</Chart.Container>
