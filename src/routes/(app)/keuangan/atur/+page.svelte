<script lang="ts">
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { NativeSelect } from '#lib/components/ui/native-select/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { rp } from '#lib/format.ts';
	import { kirim } from '#lib/kirim.ts';
	import AksiForm from '#lib/ui/AksiForm.svelte';
	import Bidang from '#lib/ui/Bidang.svelte';
	import InputRupiah from '#lib/ui/InputRupiah.svelte';
	import Jendela from '#lib/ui/Jendela.svelte';
	import Kepala from '#lib/ui/Kepala.svelte';
	import type { Dompet, Kategori } from '../modul.server.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();

	type Isi =
		| { tabel: 'dompet'; d?: Dompet }
		| { tabel: 'kategori'; jenis: 'masuk' | 'keluar'; d?: Kategori };
	let buka = $state(false);
	let isi = $state<Isi>({ tabel: 'dompet' });
	function tampilkan(i: Isi) {
		isi = i;
		buka = true;
	}
	const tutup = () => (buka = false);

	const namaJenis = { tunai: 'Tunai', bank: 'Bank', ewallet: 'E-wallet' };
	const kategori = (jenis: string) => data.kategori.filter((k) => k.jenis === jenis);
	const totalAnggaran = $derived(data.kategori.reduce((n, k) => n + (k.arsip ? 0 : (k.anggaran ?? 0)), 0));

	/** Yang sudah punya transaksi hanya bisa diarsipkan supaya riwayatnya tidak hilang. */
	const hapus = (d?: Dompet | Kategori) =>
		d && (d.dipakai
			? { aksi: '?/arsip', nama: d.arsip ? 'Pakai lagi' : 'Arsipkan', sukses: d.arsip ? `${d.nama} dipakai lagi.` : `${d.nama} diarsipkan.` }
			: { aksi: '?/hapus', nama: 'Hapus', yakin: `Hapus ${d.nama}?`, sukses: `${d.nama} dihapus.` });
</script>

{#snippet baris(i: Isi & { d: Dompet | Kategori }, ket: string, kanan: string)}
	<Table.Row class="cursor-pointer" onclick={() => tampilkan(i)}>
		<Table.Cell class="font-medium whitespace-normal wrap-anywhere">
			{i.d.nama}
			{#if i.d.arsip}<Badge variant="secondary" class="ms-1">Arsip</Badge>{/if}
			{#if ket}<span class="block font-normal text-muted-foreground">{ket}</span>{/if}
		</Table.Cell>
		<Table.Cell class={['text-right tabular-nums', !kanan.startsWith('Rp') && 'text-muted-foreground']}>{kanan}</Table.Cell>
		<Table.Cell class="w-11 p-1 text-right">
			<Button variant="ghost" size="icon" aria-label="Ubah {i.d.nama}"><Pencil class="text-muted-foreground" /></Button>
		</Table.Cell>
	</Table.Row>
{/snippet}

<Kepala judul="Dompet dan anggaran" />

<div class="isi">
	<div class="grid items-start gap-4 md:gap-6 lg:grid-cols-2">
		<Card.Root>
			<Card.Header>
				<Card.Title><h2>Kategori pengeluaran</h2></Card.Title>
				<Card.Description>{totalAnggaran ? `Anggaran ${rp(totalAnggaran)} sebulan` : 'Buka kategori untuk mengisi anggarannya'}</Card.Description>
				<Card.Action><Button variant="outline" size="sm" onclick={() => tampilkan({ tabel: 'kategori', jenis: 'keluar' })}><Plus />Tambah kategori</Button></Card.Action>
			</Card.Header>
			<Card.Content class="px-2">
				<Table.Root><Table.Body>
					{#each kategori('keluar') as d (d.id)}
						{@render baris({ tabel: 'kategori', jenis: 'keluar', d }, '', d.anggaran ? rp(d.anggaran) : 'Tanpa anggaran')}
					{/each}
				</Table.Body></Table.Root>
			</Card.Content>
		</Card.Root>

		<div class="grid gap-4 md:gap-6">
			<Card.Root>
				<Card.Header>
					<Card.Title><h2>Dompet</h2></Card.Title>
					<Card.Description>Saldo saat ini</Card.Description>
					<Card.Action><Button variant="outline" size="sm" onclick={() => tampilkan({ tabel: 'dompet' })}><Plus />Tambah dompet</Button></Card.Action>
				</Card.Header>
				<Card.Content class="px-2">
					<Table.Root><Table.Body>
						{#each data.dompet as d (d.id)}{@render baris({ tabel: 'dompet', d }, namaJenis[d.jenis] === d.nama ? '' : namaJenis[d.jenis], rp(d.saldo))}{/each}
					</Table.Body></Table.Root>
				</Card.Content>
			</Card.Root>
			<Card.Root>
				<Card.Header>
					<Card.Title><h2>Kategori pemasukan</h2></Card.Title>
					<Card.Action><Button variant="outline" size="sm" onclick={() => tampilkan({ tabel: 'kategori', jenis: 'masuk' })}><Plus />Tambah kategori</Button></Card.Action>
				</Card.Header>
				<Card.Content class="px-2">
					<Table.Root><Table.Body>
						{#each kategori('masuk') as d (d.id)}{@render baris({ tabel: 'kategori', jenis: 'masuk', d }, '', '')}{/each}
					</Table.Body></Table.Root>
				</Card.Content>
			</Card.Root>
		</div>
	</div>
</div>

<Jendela bind:open={buka} judul="{isi.d ? 'Ubah' : 'Tambah'} {isi.tabel}">
	<form
		method="POST"
		action="?/{isi.tabel}"
		class="grid gap-4"
		{@attach kirim({ sukses: isi.tabel === 'dompet' ? 'Dompet tersimpan.' : 'Kategori tersimpan.', selesai: tutup })}
	>
		{#if isi.d}<input type="hidden" name="id" value={isi.d.id} />{/if}
		<input type="hidden" name="tabel" value={isi.tabel} />
		<Bidang label="Nama"><Input name="nama" required maxlength={40} value={isi.d?.nama ?? ''} /></Bidang>
		{#if isi.tabel === 'dompet'}
			<Bidang label="Jenis">
				<NativeSelect class="w-full" name="jenis" value={isi.d?.jenis ?? 'bank'}>
					{#each Object.entries(namaJenis) as [n, l] (n)}<option value={n}>{l}</option>{/each}
				</NativeSelect>
			</Bidang>
			<Bidang label="Saldo awal" ket="Saldo sebelum transaksi pertama dicatat di Max."><InputRupiah name="saldo_awal" nilai={isi.d?.saldo_awal ?? 0} /></Bidang>
		{:else}
			<input type="hidden" name="jenis" value={isi.jenis} />
			{#if isi.jenis === 'keluar'}
				<Bidang label="Anggaran per bulan (opsional)" ket="Perubahan berlaku mulai bulan ini."><InputRupiah name="anggaran" nilai={isi.d?.anggaran} /></Bidang>
			{/if}
		{/if}
		<AksiForm simpan="Simpan {isi.tabel}" hapus={hapus(isi.d)} />
		{#if isi.d?.dipakai && !isi.d.arsip}
			<p class="text-sm text-muted-foreground">Kalau diarsipkan, riwayatnya tetap ada tapi tidak muncul di pilihan.</p>
		{/if}
	</form>
</Jendela>
