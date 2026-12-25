<script lang="ts">
	import { scaleBand } from 'd3-scale';
	import { BarChart } from 'layerchart';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import { desimal } from '#lib/format.ts';
	import { geser } from '#lib/geser.ts';
	import type { ringkasan } from './modul.server.ts';
	let { data }: { data: Awaited<ReturnType<typeof ringkasan>> } = $props();

	const akhir = $derived(data.at(-1));
	const seri = {
		beban: { label: 'IP beban', color: 'var(--chart-1)' },
		lulus: { label: 'IP lulus', color: 'var(--chart-2)' }
	} satisfies Chart.ChartConfig;
</script>

<Card.Root>
	<Card.Header>
		<Card.Title><h2>IP tiap semester</h2></Card.Title>
		<Card.Description>
			{#if akhir}Semester {akhir.semester}: IP beban {desimal(akhir.beban)}, IP lulus {desimal(akhir.lulus)}
			{:else}Muncul setelah ada mata kuliah yang bernilai.{/if}
		</Card.Description>
	</Card.Header>
	<Card.Content class="grid gap-4">
		{#if akhir}
			<ul class="flex gap-4" aria-hidden="true">
				{#each Object.values(seri) as s (s.label)}
					<li class="flex items-center gap-2"><span class="size-2.5 rounded-[2px]" style:background={s.color}></span>{s.label}</li>
				{/each}
			</ul>
			<Chart.Container config={seri} class="aspect-auto h-56 w-full max-w-2xl" aria-hidden="true">
				{#await geser.selesai then}
					<BarChart
						{data}
						x="semester"
						xScale={scaleBand().padding(0.35)}
						groupPadding={0.06}
						yDomain={[0, 4]}
						series={Object.entries(seri).map(([key, s]) => ({ key, ...s }))}
						seriesLayout="group"
						axis
						rule={false}
						padding={{ left: 20, bottom: 24, top: 8 }}
						props={{
							bars: { stroke: 'none', strokeWidth: 0, rounded: 'top', radius: 4 },
							highlight: { area: { fill: 'none' } },
							xAxis: { format: (s: number) => String(s) },
							yAxis: { format: (n: number) => String(n), ticks: 4 }
						}}
					>
						{#snippet tooltip()}
							<Chart.Tooltip labelFormatter={(s) => `Semester ${s}`}>
								{#snippet formatter({ value, name, item })}
									<span class="size-2.5 self-center rounded-[2px]" style:background={item.color}></span>
									<span class="flex flex-1 justify-between gap-4"><span class="text-muted-foreground">{name}</span><span class="font-medium tabular-nums">{desimal(Number(value))}</span></span>
								{/snippet}
							</Chart.Tooltip>
						{/snippet}
					</BarChart>
				{/await}
			</Chart.Container>
			<table class="sr-only">
				<caption>IP beban dan IP lulus tiap semester</caption>
				<thead><tr><th>Semester</th><th>IP beban</th><th>IP lulus</th></tr></thead>
				<tbody>
					{#each data as s (s.semester)}<tr><th>{s.semester}</th><td>{desimal(s.beban)}</td><td>{desimal(s.lulus)}</td></tr>{/each}
				</tbody>
			</table>
			<p class="text-muted-foreground">IP beban menghitung semua SKS yang diambil, yang belum bernilai dihitung 0. IP lulus hanya yang nilainya C ke atas.</p>
		{:else}
			<Button variant="outline" class="justify-self-start" href="/kuliah/nilai">Isi nilai</Button>
		{/if}
	</Card.Content>
</Card.Root>
