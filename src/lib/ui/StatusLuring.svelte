<script lang="ts">
	import CloudAlert from '@lucide/svelte/icons/cloud-alert';
	import WifiOff from '@lucide/svelte/icons/wifi-off';
	import { Button } from '#lib/components/ui/button/index.js';
	import { tanggalPanjang } from '#lib/format.ts';
	import { jaringan, sinkron } from '#lib/jaringan.svelte.ts';
	import type { Perubahan } from '#lib/kabar.ts';
	import { modulAktif } from '#lib/modul.ts';
	import { tanyakan } from '#lib/tanya.svelte.ts';
	import Jendela from '#lib/ui/Jendela.svelte';

	let buka = $state(false);
	let mencoba = $state(false);
	const jumlah = $derived(jaringan.menunggu.length);
	const jam = (w: string) => `${tanggalPanjang(w)}, ${w.slice(11).replace(':', '.')}`;

	async function coba() {
		mencoba = true;
		await sinkron();
		mencoba = false;
	}
	async function buang(p: Perubahan) {
		if (await tanyakan('Buang perubahan ini? Isinya tidak bisa dikembalikan.')) await sinkron(p.kunci);
		if (!jumlah && !jaringan.gagal.length) buka = false;
	}
</script>

{#snippet daftar(judul: string, isi: Perubahan[])}
	{#if isi.length}
		<section class="grid gap-1">
			<h3 class="font-medium">{judul}</h3>
			<ul class="divide-y">
				{#each isi as p (p.kunci)}
					<li class="flex items-center gap-3 py-2.5">
						<span class="grid min-w-0 flex-1 text-sm">
							<span class="wrap-anywhere">{p.ket}</span>
							<span class="text-muted-foreground">{modulAktif(p.alamat.split('?')[0])?.nama} · {jam(p.waktu)}</span>
							{#if p.pesan}<span class="text-destructive">{p.pesan}</span>{/if}
						</span>
						<Button variant="outline" size="sm" onclick={() => buang(p)}>Buang</Button>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
{/snippet}

{#if jaringan.luring}
	<div role="status" class="flex items-center gap-3 border-b bg-muted px-4 py-2 text-sm md:px-6">
		<WifiOff class="size-4 shrink-0" />
		<p class="flex-1">
			Tidak ada internet, tapi Max tetap bisa dipakai.
			{#if jumlah}
				<button type="button" class="underline underline-offset-2" onclick={() => (buka = true)}>{jumlah} perubahan</button> dikirim nanti.
			{:else if jaringan.disimpan}
				Data dari {jam(jaringan.disimpan)}.
			{/if}
		</p>
		<Button variant="outline" size="sm" disabled={mencoba} onclick={coba}>{mencoba ? 'Mencoba…' : 'Coba lagi'}</Button>
	</div>
{/if}
{#if jaringan.gagal.length}
	<div role="alert" class="flex items-center gap-3 border-b bg-destructive/10 px-4 py-2 text-sm md:px-6">
		<CloudAlert class="size-4 shrink-0 text-destructive" />
		<p class="flex-1">{jaringan.gagal.length} perubahan tidak bisa disimpan di server.</p>
		<Button variant="outline" size="sm" onclick={() => (buka = true)}>Lihat</Button>
	</div>
{/if}

<Jendela bind:open={buka} judul="Perubahan di perangkat ini">
	<div class="grid gap-5">
		{@render daftar('Ditolak server', jaringan.gagal)}
		{@render daftar('Menunggu internet', jaringan.menunggu)}
	</div>
</Jendela>
