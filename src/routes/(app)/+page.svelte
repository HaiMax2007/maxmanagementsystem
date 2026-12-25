<script lang="ts">
	import type { Component } from 'svelte';
	import CalendarCheck from '@lucide/svelte/icons/calendar-check';
	import Plus from '@lucide/svelte/icons/plus';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { HARI, tanggalPanjang } from '#lib/format.ts';
	import { daftarModul } from '#lib/modul.ts';
	import Angka from '#lib/ui/Angka.svelte';
	import Jendela from '#lib/ui/Jendela.svelte';
	import Kepala from '#lib/ui/Kepala.svelte';
	import Ruas from '#lib/ui/Ruas.svelte';
	import type { PageProps } from './$types';
	import FormTransaksi from './keuangan/FormTransaksi.svelte';
	import DaftarTugas from './kuliah/DaftarTugas.svelte';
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

	let catat = $state(false);
	const k = $derived(data.kuliah);
	const dekat = $derived(k.tugas.slice(0, 5));

	const slide = { hari: 'Hari ini', kelas: 'Kelas', tugas: 'Tugas' };
	type Slide = keyof typeof slide;
	const urutan = Object.keys(slide) as Slide[];
	let tampil = $state<Slide>('hari');
	let rel: HTMLElement;
	/** Slide yang sedang dituju setelah namanya diklik, supaya pilihan tidak melompat ke slide yang dilewati. */
	let tujuan: Slide | undefined;
	function geser(s: Slide) {
		tampil = tujuan = s;
		rel.scrollTo({ left: urutan.indexOf(s) * rel.clientWidth });
	}
	function tergeser() {
		const s = urutan[Math.round(rel.scrollLeft / rel.clientWidth)];
		if (tujuan && s !== tujuan) return;
		tampil = s;
		tujuan = undefined;
	}
	const lepas = () => (tujuan = undefined);
</script>

{#snippet kosong(judul: string, ket: string)}
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon"><CalendarCheck /></Empty.Media>
			<Empty.Title>{judul}</Empty.Title>
			<Empty.Description>{ket}</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{/snippet}

<Kepala judul="Beranda"><Button onclick={() => (catat = true)}><Plus />Catat transaksi</Button></Kepala>

<div class="isi">
	<h2 class="text-2xl font-semibold tracking-tight">{tanggalPanjang(data.hariIni)}</h2>

	<div class="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
		{#each data.angka as a (a.judul)}<Angka {...a} />{/each}
	</div>

	<!-- Di dua kolom, kartu pai yang tinggi mengisi kolom kanan dan sisanya bertumpuk di kiri. -->
	<div class="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-3 lg:max-xl:*:nth-2:row-span-2">
		<Card.Root>
			<Card.Content><Ruas label="Kelas dan tugas" name="slide" pilihan={slide} bind:value={() => tampil, geser} /></Card.Content>
			<div
				bind:this={rel}
				role="group"
				aria-label="Kelas dan tugas"
				onscroll={tergeser}
				ontouchstart={lepas}
				onwheel={lepas}
				class="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth *:grid *:w-full *:shrink-0 *:snap-start *:snap-always *:content-start *:gap-3 *:px-(--card-spacing)"
			>
				<section>
					<h3 class="text-base font-medium">Kelas dan tenggat hari ini</h3>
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
					{:else}{@render kosong('Hari ini kosong', 'Tidak ada kelas atau tenggat tugas.')}{/if}
				</section>

				<section>
					{#if k.berikutnya.length}
						<h3 class="text-base font-medium">Kelas berikutnya, {HARI[k.berikutnya[0].hari - 1]}</h3>
						<ul class="grid gap-1">
							{#each k.berikutnya as j (j.id)}
								<li>
									<a href="/kuliah/matkul/{j.matkul_id}" class="-mx-2 grid grid-cols-[3rem_minmax(0,1fr)] gap-3 rounded-lg px-2 py-2 hover:bg-muted">
										<span class="text-muted-foreground tabular-nums">{titik(j.mulai)}</span>
										<span class="grid min-w-0">
											<span class="font-medium wrap-anywhere">{j.matkul}</span>
											<span class="text-muted-foreground">{[`sampai ${titik(j.selesai)}`, j.ruang].filter(Boolean).join(' · ')}</span>
										</span>
									</a>
								</li>
							{/each}
						</ul>
					{:else}
						<h3 class="text-base font-medium">Kelas berikutnya</h3>
						{@render kosong('Belum ada jadwal', 'Jadwal diisi dari halaman mata kuliah.')}
						<Button variant="outline" class="justify-self-center" href="/kuliah">Buka semester</Button>
					{/if}
				</section>

				<section>
					<h3 class="text-base font-medium">Tugas terdekat</h3>
					{#if dekat.length}<DaftarTugas tugas={dekat} hariIni={data.hariIni} />
					{:else}{@render kosong('Tidak ada tugas', 'Tugas yang belum selesai muncul di sini.')}{/if}
					<Button variant="outline" class={dekat.length ? 'justify-self-start' : 'justify-self-center'} href="/kuliah/tugas">{dekat.length ? 'Lihat semua tugas' : 'Buka tugas'}</Button>
				</section>
			</div>
		</Card.Root>
		{#each ringkasan as { id, Isi } (id)}<Isi data={data.ringkasan[id]} />{/each}
	</div>
</div>

<Jendela bind:open={catat} judul="Catat transaksi">
	<FormTransaksi isi={data.transaksi} selesai={() => (catat = false)} />
</Jendela>
