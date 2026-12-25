<script lang="ts">
	import type { Component } from 'svelte';
	import CalendarCheck from '@lucide/svelte/icons/calendar-check';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { tanggalPanjang } from '#lib/format.ts';
	import { daftarModul } from '#lib/modul.ts';
	import Angka from '#lib/ui/Angka.svelte';
	import Kepala from '#lib/ui/Kepala.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();

	const berkas = import.meta.glob<{ default: Component<{ data: any }> }>(
		'/src/routes/**/Ringkasan.svelte',
		{ eager: true }
	);
	const ringkasan = daftarModul.flatMap((m) => {
		const jalur = Object.keys(berkas).find((b) => b.endsWith(`/${m.id}/Ringkasan.svelte`));
		return jalur ? [{ id: m.id, Isi: berkas[jalur].default }] : [];
	});
	const titik = (jam: string) => jam.replace(':', '.');
</script>

<Kepala judul="Beranda" />

<div class="isi">
	<h2 class="text-2xl font-semibold tracking-tight">{tanggalPanjang(data.hariIni)}</h2>

	<div class="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
		{#each data.angka as a (a.judul)}<Angka {...a} />{/each}
	</div>

	<div class="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-3">
		<Card.Root>
			<Card.Header>
				<Card.Title><h3>Hari ini</h3></Card.Title>
				<Card.Description>Kelas dan tenggat, urut jam</Card.Description>
			</Card.Header>
			<Card.Content>
				{#if data.acara.length}
					<ol class="grid gap-1">
						{#each data.acara as a, i (i)}
							{const lewat = $derived((a.selesai ?? a.mulai) < data.jam)}
							<li>
								<a
									href={a.jalur}
									class={['-mx-2 grid grid-cols-[3rem_minmax(0,1fr)_auto] items-start gap-3 rounded-lg px-2 py-2 hover:bg-muted', lewat && a.selesai && 'text-muted-foreground']}
								>
									<span class="text-muted-foreground tabular-nums">{titik(a.mulai)}</span>
									<span class="grid min-w-0">
										<span class="font-medium wrap-anywhere">{a.judul}</span>
										<span class="text-muted-foreground">{[a.selesai && `sampai ${titik(a.selesai)}`, a.ket].filter(Boolean).join(' · ')}</span>
									</span>
									{#if !a.selesai}<Badge variant={lewat ? 'destructive' : 'outline'}>{lewat ? 'Lewat tenggat' : 'Tenggat'}</Badge>
									{:else if a.mulai <= data.jam && !lewat}<Badge>Sekarang</Badge>{/if}
								</a>
							</li>
						{/each}
					</ol>
				{:else}
					<Empty.Root>
						<Empty.Header>
							<Empty.Media variant="icon"><CalendarCheck /></Empty.Media>
							<Empty.Title>Hari ini kosong</Empty.Title>
							<Empty.Description>Tidak ada kelas atau tenggat tugas.</Empty.Description>
						</Empty.Header>
					</Empty.Root>
				{/if}
			</Card.Content>
		</Card.Root>
		{#each ringkasan as { id, Isi } (id)}<Isi data={data.ringkasan[id]} />{/each}
	</div>
</div>
