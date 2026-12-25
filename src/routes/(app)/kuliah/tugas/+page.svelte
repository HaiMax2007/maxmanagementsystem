<script lang="ts">
	import ListChecks from '@lucide/svelte/icons/list-checks';
	import Plus from '@lucide/svelte/icons/plus';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { selisihHari } from '#lib/format.ts';
	import Jendela from '#lib/ui/Jendela.svelte';
	import Kepala from '#lib/ui/Kepala.svelte';
	import DaftarTugas from '../DaftarTugas.svelte';
	import FormTugas from '../FormTugas.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let buka = $state(false);
	let lihatSelesai = $state(false);
	const belum = $derived(data.tugas.filter((t) => !t.selesai));
	const selesai = $derived(data.tugas.filter((t) => t.selesai));
	const kelompok = $derived(
		(
			[
				['Terlambat', (t, n) => !!t.telat],
				['Hari ini', (t, n) => !t.telat && n === 0],
				['Tujuh hari ke depan', (t, n) => n > 0 && n <= 7],
				['Nanti', (t, n) => n > 7]
			] as [string, (t: (typeof belum)[0], n: number) => boolean][]
		)
			.map(([nama, cocok]) => ({ nama, isi: belum.filter((t) => cocok(t, selisihHari(data.hariIni, t.tenggat))) }))
			.filter((k) => k.isi.length)
	);
</script>

<Kepala judul="Tugas">
	{#if data.matkul.length}<Button onclick={() => (buka = true)}><Plus />Tambah tugas</Button>{/if}
</Kepala>

<div class="isi *:max-w-[53rem]">
	{#if kelompok.length}
		<Card.Root>
			<Card.Content class="grid gap-6">
				{#each kelompok as k (k.nama)}
					<section>
						<h2 class="mb-1 flex items-center gap-2 font-semibold">{k.nama}<Badge variant="outline">{k.isi.length}</Badge></h2>
						<DaftarTugas tugas={k.isi} hariIni={data.hariIni} matkul={data.matkul} />
					</section>
				{/each}
			</Card.Content>
		</Card.Root>
	{:else}
		<Empty.Root class="flex-none border py-16">
			<Empty.Header>
				<Empty.Media variant="icon"><ListChecks /></Empty.Media>
				<Empty.Title>{selesai.length ? 'Semua tugas selesai' : 'Belum ada tugas'}</Empty.Title>
				<Empty.Description>
					{data.matkul.length ? 'Tugas baru akan diurutkan menurut tenggatnya.' : 'Tugas perlu mata kuliah. Tambahkan mata kuliah dulu.'}
				</Empty.Description>
			</Empty.Header>
			<Empty.Content>
				{#if data.matkul.length}<Button variant="outline" onclick={() => (buka = true)}><Plus />Tambah tugas</Button>
				{:else}<Button variant="outline" href="/kuliah">Buka semester</Button>{/if}
			</Empty.Content>
		</Empty.Root>
	{/if}

	{#if selesai.length}
		<Card.Root>
			<Card.Header>
				<Card.Title><h2>{selesai.length} tugas selesai</h2></Card.Title>
				<Card.Action>
					<Button variant="outline" size="sm" aria-expanded={lihatSelesai} onclick={() => (lihatSelesai = !lihatSelesai)}>{lihatSelesai ? 'Sembunyikan' : 'Tampilkan'}</Button>
				</Card.Action>
			</Card.Header>
			{#if lihatSelesai}
				<Card.Content><DaftarTugas tugas={selesai} hariIni={data.hariIni} matkul={data.matkul} /></Card.Content>
			{/if}
		</Card.Root>
	{/if}
</div>

<Jendela bind:open={buka} judul="Tambah tugas">
	<FormTugas matkul={data.matkul} hariIni={data.hariIni} selesai={() => (buka = false)} />
</Jendela>
