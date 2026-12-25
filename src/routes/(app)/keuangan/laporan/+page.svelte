<script lang="ts">
	import { scaleBand } from 'd3-scale';
	import { BarChart } from 'layerchart';
	import ChartColumn from '@lucide/svelte/icons/chart-column';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { bulanPendek, geserBulan, namaBulan, ribuan, rp, rpRingkas } from '#lib/format.ts';
	import { geser } from '#lib/geser.ts';
	import Kepala from '#lib/ui/Kepala.svelte';
	import Pai, { persen, warna } from '../Pai.svelte';
	import PilihBulan from '../PilihBulan.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();

	const ada = $derived(data.rekap.some((r) => r.masuk || r.keluar));
	const kini = $derived(data.rekap[data.rekap.length - 1]);
	const lalu = $derived(data.rekap[data.rekap.length - 2]);
	const beda = $derived(kini.keluar - lalu.keluar);

	const seri = {
		masuk: { label: 'Masuk', color: 'var(--chart-1)' },
		keluar: { label: 'Keluar', color: 'var(--chart-2)' }
	} satisfies Chart.ChartConfig;
</script>

<Kepala judul="Laporan"><PilihBulan bulan={data.bulan} tahun={data.tahun} /></Kepala>

<div class="isi">
	{#if !ada}
		<Empty.Root class="flex-none border py-16">
			<Empty.Header>
				<Empty.Media variant="icon"><ChartColumn /></Empty.Media>
				<Empty.Title>Belum ada yang bisa dilaporkan</Empty.Title>
				<Empty.Description>Tidak ada transaksi dalam enam bulan sampai {namaBulan(data.bulan)}.</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<Card.Root>
			<Card.Header>
				<Card.Title><h2>Masuk dan keluar, enam bulan terakhir</h2></Card.Title>
				<Card.Description>
					Pengeluaran {namaBulan(data.bulan)} {rp(kini.keluar)}{beda === 0 ? ', sama dengan' : `, ${beda > 0 ? 'naik' : 'turun'} ${rp(Math.abs(beda))} dari`}
					{namaBulan(lalu.bulan)}.
				</Card.Description>
			</Card.Header>
			<Card.Content class="grid gap-4">
				<ul class="flex gap-4" aria-hidden="true">
					{#each Object.values(seri) as s (s.label)}
						<li class="flex items-center gap-2"><span class="size-2.5 rounded-[2px]" style:background={s.color}></span>{s.label}</li>
					{/each}
				</ul>
				<Chart.Container config={seri} class="aspect-auto h-64 w-full" aria-hidden="true">
					{#await geser.selesai then}
						<BarChart
							data={data.rekap}
							x="bulan"
							xScale={scaleBand().padding(0.35)}
							x1Scale={scaleBand().paddingInner(0.1)}
							series={[
								{ key: 'masuk', label: 'Masuk', color: seri.masuk.color },
								{ key: 'keluar', label: 'Keluar', color: seri.keluar.color }
							]}
							seriesLayout="group"
							axis
							rule={false}
							padding={{ left: 48, bottom: 24, top: 8 }}
							props={{
								bars: { stroke: 'none', strokeWidth: 0, rounded: 'top', radius: 4 },
								highlight: { area: { fill: 'none' } },
								xAxis: { format: (b: string) => bulanPendek(b) },
								yAxis: { format: (n: number) => rpRingkas(n), ticks: 4 }
							}}
						>
							{#snippet tooltip()}
								<Chart.Tooltip labelFormatter={(b) => namaBulan(b)}>
									{#snippet formatter({ value, name, item })}
										<span class="size-2.5 self-center rounded-[2px]" style:background={item.color}></span>
										<span class="flex flex-1 justify-between gap-4"><span class="text-muted-foreground">{name}</span><span class="font-medium tabular-nums">{rp(Number(value))}</span></span>
									{/snippet}
								</Chart.Tooltip>
							{/snippet}
						</BarChart>
					{/await}
				</Chart.Container>
				<Table.Root class="tabular-nums">
					<Table.Caption class="sr-only">Masuk dan keluar per bulan dalam rupiah</Table.Caption>
					<Table.Header>
						<Table.Row><Table.Head>Bulan</Table.Head><Table.Head class="text-right">Masuk</Table.Head><Table.Head class="text-right">Keluar</Table.Head><Table.Head class="text-right">Selisih</Table.Head></Table.Row>
					</Table.Header>
					<Table.Body>
						{#each data.rekap.toReversed() as r (r.bulan)}
							<Table.Row>
								<Table.Cell class="font-medium">{bulanPendek(r.bulan)}{' '}<span class="max-sm:hidden">{r.bulan.slice(0, 4)}</span></Table.Cell>
								<Table.Cell class="text-right">{ribuan(r.masuk)}</Table.Cell>
								<Table.Cell class="text-right">{ribuan(r.keluar)}</Table.Cell>
								<Table.Cell class={['text-right', r.masuk < r.keluar && 'text-destructive']}>{ribuan(r.masuk - r.keluar)}</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</Card.Content>
		</Card.Root>

		<div class="grid items-start gap-4 md:gap-6 lg:grid-cols-2">
			{#each [['keluar', 'Pengeluaran per kategori'], ['masuk', 'Pemasukan per kategori']] as const as [jenis, judul] (jenis)}
				{const isi = $derived(data.kategori.filter((k) => k.jenis === jenis))}
				{#if isi.length}
					<Card.Root>
						<Card.Header>
							<Card.Title><h2>{judul}</h2></Card.Title>
							<Card.Description>Dalam rupiah, dibanding bulan sebelumnya</Card.Description>
						</Card.Header>
						{#if jenis === 'keluar' && kini.keluar}<Card.Content><Pai kategori={isi.filter((k) => k.total)} /></Card.Content>{/if}
						<Card.Content class="px-2">
							<Table.Root class="tabular-nums">
								<Table.Header>
									<Table.Row>
										<Table.Head>Kategori</Table.Head>
										<Table.Head class="text-right">{bulanPendek(data.bulan)}</Table.Head>
										<Table.Head class="text-right">Bagian</Table.Head>
										<Table.Head class="text-right">{bulanPendek(geserBulan(data.bulan, -1))}</Table.Head>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{#each isi as k (k.id)}
										<Table.Row>
											<Table.Cell class="font-medium whitespace-normal">
												{#if jenis === 'keluar'}<span class="me-2 inline-block size-2.5 rounded-[2px]" style:background={warna(k.urutan)}></span>{/if}{k.nama}
											</Table.Cell>
											<Table.Cell class="text-right">{ribuan(k.total)}</Table.Cell>
											<Table.Cell class="text-right text-muted-foreground">{persen(k.total, kini[jenis])}</Table.Cell>
											<Table.Cell class="text-right text-muted-foreground">{ribuan(k.lalu)}</Table.Cell>
										</Table.Row>
									{/each}
								</Table.Body>
							</Table.Root>
						</Card.Content>
					</Card.Root>
				{/if}
			{/each}
		</div>
	{/if}
</div>
