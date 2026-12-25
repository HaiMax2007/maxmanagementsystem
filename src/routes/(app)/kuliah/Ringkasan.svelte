<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { HARI } from '#lib/format.ts';
	import DaftarTugas from './DaftarTugas.svelte';
	import type { ringkasan } from './modul.server.ts';
	let { data }: { data: Awaited<ReturnType<typeof ringkasan>> } = $props();
	const dekat = $derived(data.tugas.slice(0, 5));
</script>

<div class="grid gap-4">
	<Card.Root>
		<Card.Header>
			<Card.Title><h3>Tugas terdekat</h3></Card.Title>
			{#if data.matkul.length}
				<Card.Action><Button variant="outline" size="sm" href="/kuliah/tugas">{dekat.length ? 'Lihat semua' : 'Buka tugas'}</Button></Card.Action>
			{/if}
		</Card.Header>
		<Card.Content>
			{#if dekat.length}
				<DaftarTugas tugas={dekat} hariIni={data.hariIni} />
			{:else if data.matkul.length}
				<p class="text-muted-foreground">Semua tugas sudah selesai.</p>
			{:else}
				<p class="mb-3 text-muted-foreground">Isi mata kuliah dulu supaya jadwal dan tugas muncul di sini.</p>
				<Button variant="outline" href="/kuliah">{data.semester ? `Buka semester ${data.semester.nomor}` : 'Isi semester'}</Button>
			{/if}
		</Card.Content>
	</Card.Root>
	{#if data.berikutnya.length}
		<Card.Root>
			<Card.Header><Card.Title><h3>Kelas berikutnya, {HARI[data.berikutnya[0].hari - 1]}</h3></Card.Title></Card.Header>
			<Card.Content>
				<ul class="divide-y">
					{#each data.berikutnya as j (j.id)}
						<li class="grid grid-cols-[3rem_minmax(0,1fr)] gap-3 py-2">
							<span class="text-muted-foreground tabular-nums">{j.mulai.replace(':', '.')}</span>
							<span class="grid">
								<a class="font-medium hover:underline" href="/kuliah/matkul/{j.matkul_id}">{j.matkul}</a>
								<span class="text-muted-foreground">{[`sampai ${j.selesai.replace(':', '.')}`, j.ruang].filter(Boolean).join(' · ')}</span>
							</span>
						</li>
					{/each}
				</ul>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
