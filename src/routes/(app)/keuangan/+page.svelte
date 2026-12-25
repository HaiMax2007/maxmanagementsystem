<script lang="ts">
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import ReceiptText from '@lucide/svelte/icons/receipt-text';
	import Search from '@lucide/svelte/icons/search';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { NativeSelect } from '#lib/components/ui/native-select/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { namaBulan, rp, tanggalPanjang } from '#lib/format.ts';
	import Jendela from '#lib/ui/Jendela.svelte';
	import Kepala from '#lib/ui/Kepala.svelte';
	import type { PageProps } from './$types';
	import FormTransaksi from './FormTransaksi.svelte';
	import type { Transaksi } from './modul.server.ts';
	import PilihBulan from './PilihBulan.svelte';

	let { data }: PageProps = $props();
	let cari = $state('');
	let saringDompet = $state(0);
	let saringKategori = $state(0);
	let buka = $state(false);
	/** Kosong berarti jendela dipakai untuk transaksi baru. */
	let diubah = $state<Transaksi>();
	function tampilkan(t?: Transaksi) {
		diubah = t;
		buka = true;
	}

	const dompet = $derived(new Map(data.form.dompet.map((d) => [d.id, d])));
	const kategori = $derived(new Map(data.form.kategori.map((k) => [k.id, k])));
	const judul = (t: Transaksi) =>
		t.jenis === 'transfer'
			? `Transfer ke ${dompet.get(t.ke_dompet_id!)?.nama}`
			: (kategori.get(t.kategori_id!)?.nama ?? '');

	const tampil = $derived(
		data.transaksi.filter(
			(t) =>
				(!saringDompet || t.dompet_id === saringDompet || t.ke_dompet_id === saringDompet) &&
				(!saringKategori || t.kategori_id === saringKategori) &&
				`${judul(t)} ${t.catatan}`.toLowerCase().includes(cari.trim().toLowerCase())
		)
	);
	const disaring = $derived(!!cari.trim() || !!saringDompet || !!saringKategori);
	const perHari = $derived(Map.groupBy(tampil, (t) => t.tanggal));
	const tanda = { masuk: '+', keluar: '−', transfer: '' };

	const jumlah = (jenis: string) =>
		data.form.kategori.reduce((n, k) => (k.jenis === jenis ? n + k.total : n), 0);
	const masuk = $derived(jumlah('masuk'));
	const keluar = $derived(jumlah('keluar'));
	const pengeluaran = $derived(
		data.form.kategori
			.filter((k) => k.jenis === 'keluar' && (k.total || k.anggaran))
			.toSorted((a, b) => b.total - a.total)
	);
	const totalAnggaran = $derived(pengeluaran.reduce((n, k) => n + (k.anggaran ?? 0), 0));
	const dompetAktif = $derived(data.form.dompet.filter((d) => !d.arsip));
	const saldo = $derived(dompetAktif.reduce((n, d) => n + d.saldo, 0));

	function bersihkan() {
		cari = '';
		saringDompet = saringKategori = 0;
	}
</script>

<Kepala judul="Transaksi">
	<PilihBulan bulan={data.bulan} tahun={data.tahun} />
	<Button onclick={() => tampilkan()}><Plus />Tambah transaksi</Button>
</Kepala>

<div class="isi">
	<Card.Root>
		<Card.Content class="grid gap-5 xl:grid-cols-2 xl:items-center xl:gap-8">
			<div class="grid gap-3">
				<div>
					<h2 class="text-muted-foreground">Saldo saat ini</h2>
					<p class={['text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl', saldo < 0 && 'text-destructive']}>{rp(saldo)}</p>
				</div>
				<dl class="flex flex-wrap gap-x-6 gap-y-2">
					{#each dompetAktif as d (d.id)}
						<div><dt class="text-muted-foreground wrap-anywhere">{d.nama}</dt><dd class={['font-medium tabular-nums', d.saldo < 0 && 'text-destructive']}>{rp(d.saldo)}</dd></div>
					{/each}
				</dl>
			</div>
			<div class="grid gap-3 border-t pt-4 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-8">
				<h2 class="text-muted-foreground">{namaBulan(data.bulan)}</h2>
				<dl class="grid gap-2 sm:grid-cols-3 sm:gap-4">
					{#each [['Masuk', masuk], ['Keluar', keluar], ['Sisa', masuk - keluar]] as const as [nama, n] (nama)}
						<div class="flex items-baseline justify-between gap-3 sm:block">
							<dt class="text-muted-foreground">{nama}</dt><dd class={['text-base font-medium tabular-nums', n < 0 && 'text-destructive']}>{rp(n)}</dd>
						</div>
					{/each}
				</dl>
			</div>
		</Card.Content>
	</Card.Root>

	<div class="grid items-start gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
		<Card.Root>
			<Card.Header>
				<Card.Title><h2>Semua transaksi</h2></Card.Title>
				<Card.Description>
					{disaring ? `${tampil.length} dari ${data.transaksi.length}` : data.transaksi.length} transaksi di {namaBulan(data.bulan)}
				</Card.Description>
				{#if disaring}<Card.Action><Button variant="ghost" size="sm" onclick={bersihkan}>Hapus saringan</Button></Card.Action>{/if}
			</Card.Header>
			{#if data.transaksi.length}
				<Card.Content class="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
					<InputGroup.Root class="col-span-2 sm:col-span-1">
						<InputGroup.Addon><Search /></InputGroup.Addon>
						<InputGroup.Input type="search" placeholder="Cari kategori atau catatan" aria-label="Cari kategori atau catatan" bind:value={cari} />
					</InputGroup.Root>
					<NativeSelect class="w-full" aria-label="Saring kategori" bind:value={saringKategori}>
						<option value={0}>Semua kategori</option>
						{#each [['keluar', 'Pengeluaran'], ['masuk', 'Pemasukan']] as [jenis, label] (jenis)}
							<optgroup {label}>
								{#each data.form.kategori.filter((k) => k.jenis === jenis) as k (k.id)}<option value={k.id}>{k.nama}</option>{/each}
							</optgroup>
						{/each}
					</NativeSelect>
					<NativeSelect class="w-full" aria-label="Saring dompet" bind:value={saringDompet}>
						<option value={0}>Semua dompet</option>
						{#each data.form.dompet as d (d.id)}<option value={d.id}>{d.nama}</option>{/each}
					</NativeSelect>
				</Card.Content>
			{/if}
			{#if tampil.length}
				<Card.Content class="@container px-2">
					<Table.Root class="table-fixed">
						<Table.Header>
							<Table.Row>
								<Table.Head>Kategori</Table.Head>
								<Table.Head class="hidden @2xl:table-cell">Catatan</Table.Head>
								<Table.Head class="hidden w-28 @2xl:table-cell">Dompet</Table.Head>
								<Table.Head class="w-32 text-right">Jumlah</Table.Head>
								<Table.Head class="w-11"><span class="sr-only">Ubah</span></Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each perHari as [tgl, daftar] (tgl)}
								<Table.Row class="bg-muted/50 hover:bg-muted/50">
									<Table.Head colspan={3} scope="colgroup" class="h-8 text-muted-foreground">{tanggalPanjang(tgl)}</Table.Head>
									<!-- Dua kolom yang hilang di HP tidak boleh ikut dihitung colspan. -->
									<Table.Cell colspan={2} class="hidden p-0 @2xl:table-cell" />
								</Table.Row>
								{#each daftar as t (t.id)}
									<Table.Row class="cursor-pointer" onclick={() => tampilkan(t)}>
										<Table.Cell class="whitespace-normal">
											<span class="font-medium wrap-anywhere">{judul(t)}</span>
											<span class="block wrap-anywhere text-muted-foreground @2xl:hidden">
												{[t.catatan, dompet.get(t.dompet_id)?.nama].filter(Boolean).join(' · ')}
											</span>
										</Table.Cell>
										<Table.Cell class="hidden whitespace-normal wrap-anywhere text-muted-foreground @2xl:table-cell">{t.catatan}</Table.Cell>
										<Table.Cell class="hidden truncate text-muted-foreground @2xl:table-cell">{dompet.get(t.dompet_id)?.nama}</Table.Cell>
										<Table.Cell class={['text-right font-medium tabular-nums', t.jenis === 'masuk' && 'text-primary', t.jenis === 'transfer' && 'text-muted-foreground']}>
											{tanda[t.jenis]}{rp(t.jumlah)}
										</Table.Cell>
										<Table.Cell class="p-1 text-right">
											<Button variant="ghost" size="icon" aria-label="Ubah {judul(t)} {rp(t.jumlah)}"><Pencil class="text-muted-foreground" /></Button>
										</Table.Cell>
									</Table.Row>
								{/each}
							{/each}
						</Table.Body>
					</Table.Root>
				</Card.Content>
			{:else}
				<Empty.Root>
					<Empty.Header>
						<Empty.Media variant="icon"><ReceiptText /></Empty.Media>
						<Empty.Title>{disaring ? 'Tidak ada yang cocok' : 'Belum ada transaksi'}</Empty.Title>
						<Empty.Description>
							{disaring ? 'Coba kata lain atau hapus saringannya.' : `Catatan pengeluaran dan pemasukan ${namaBulan(data.bulan)} akan muncul di sini.`}
						</Empty.Description>
					</Empty.Header>
					<Empty.Content>
						{#if disaring}<Button variant="outline" onclick={bersihkan}>Hapus saringan</Button>
						{:else}<Button variant="outline" onclick={() => tampilkan()}><Plus />Tambah transaksi</Button>{/if}
					</Empty.Content>
				</Empty.Root>
			{/if}
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title><h2>Pengeluaran per kategori</h2></Card.Title>
				<Card.Description>{totalAnggaran ? `Anggaran ${rp(totalAnggaran)} sebulan` : 'Belum ada anggaran'}</Card.Description>
			</Card.Header>
			{#if pengeluaran.length}
				<Card.Content class="grid gap-1">
					{#each pengeluaran as k (k.id)}
						{const lebih = $derived(!!k.anggaran && k.total > k.anggaran)}
						<button
							type="button"
							class="-mx-2 grid gap-1.5 rounded-lg p-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-muted"
							aria-pressed={saringKategori === k.id}
							title="Tampilkan transaksi {k.nama} saja"
							onclick={() => (saringKategori = saringKategori === k.id ? 0 : k.id)}
						>
							<span class="flex justify-between gap-3"><span class="font-medium">{k.nama}</span><span class="tabular-nums">{rp(k.total)}</span></span>
							{#if k.anggaran}
								<Progress value={Math.min(k.total, k.anggaran)} max={k.anggaran} class={['h-1.5', lebih && '[&>div]:bg-destructive']} aria-label="Anggaran {k.nama}" />
								<span class={['text-xs tabular-nums', lebih ? 'text-destructive' : 'text-muted-foreground']}>
									{lebih ? `Lewat ${rp(k.total - k.anggaran)}` : `Sisa ${rp(k.anggaran - k.total)}`} dari {rp(k.anggaran)}
								</span>
							{/if}
						</button>
					{/each}
				</Card.Content>
			{/if}
			<Card.Footer><Button variant="outline" class="w-full" href="/keuangan/atur">Atur anggaran</Button></Card.Footer>
		</Card.Root>
	</div>
</div>

<Jendela bind:open={buka} judul={diubah ? 'Ubah transaksi' : 'Tambah transaksi'}>
	<FormTransaksi isi={data.form} awal={diubah} selesai={() => (buka = false)} />
</Jendela>
