<script lang="ts">
	import { untrack } from 'svelte';
	import { Input } from '#lib/components/ui/input/index.js';
	import { NativeSelect } from '#lib/components/ui/native-select/index.js';
	import { rp } from '#lib/format.ts';
	import { kirim } from '#lib/kirim.ts';
	import AksiForm from '#lib/ui/AksiForm.svelte';
	import Bidang from '#lib/ui/Bidang.svelte';
	import InputRupiah from '#lib/ui/InputRupiah.svelte';
	import Ruas from '#lib/ui/Ruas.svelte';
	import type { Dompet, Jenis, Kategori, Transaksi } from './modul.server.ts';

	type Props = {
		isi: { hariIni: string; dompet: Dompet[]; kategori: Kategori[]; dompetTerakhir: number | null };
		/** Transaksi yang diubah. Kosong berarti transaksi baru. */
		awal?: Transaksi;
		selesai?: () => void;
	};
	let { isi, awal, selesai }: Props = $props();

	let jenis = $state<Jenis>(untrack(() => awal?.jenis ?? 'keluar'));
	let dompetId = $state(untrack(() => awal?.dompet_id ?? isi.dompetTerakhir));

	const dompet = $derived(
		isi.dompet.filter((d) => !d.arsip || d.id === awal?.dompet_id || d.id === awal?.ke_dompet_id)
	);
	const kategori = $derived(
		isi.kategori.filter((k) => k.jenis === jenis && (!k.arsip || k.id === awal?.kategori_id))
	);
	const nama = { keluar: 'Pengeluaran', masuk: 'Pemasukan', transfer: 'Transfer' };

	function beres(form: HTMLFormElement) {
		if (selesai) return selesai();
		// Tanggal, dompet, dan jenis dipertahankan supaya bisa mencatat beberapa sekaligus.
		for (const n of ['jumlah', 'catatan'])
			(form.elements.namedItem(n) as HTMLInputElement).value = '';
		(form.elements.namedItem('jumlah') as HTMLInputElement).focus();
	}
</script>

<form
	method="POST"
	action="/keuangan?/simpan"
	class="grid gap-4"
	{@attach kirim({ sukses: awal ? 'Perubahan tersimpan.' : 'Transaksi tersimpan.', selesai: beres })}
>
	{#if awal}<input type="hidden" name="id" value={awal.id} />{/if}
	<Ruas label="Jenis transaksi" name="jenis" bind:value={jenis} pilihan={nama} />

	<Bidang label="Jumlah"><InputRupiah name="jumlah" nilai={awal?.jumlah} required /></Bidang>

	<div class="grid grid-cols-2 gap-4">
		{#key jenis}
			{#if jenis === 'transfer'}
				<Bidang label="Ke dompet">
					<NativeSelect class="w-full" name="ke_dompet" required value={awal?.ke_dompet_id ?? ''}>
						<option value="" disabled>Pilih dompet</option>
						{#each dompet as d (d.id)}<option value={d.id} disabled={d.id === dompetId}>{d.nama}</option>{/each}
					</NativeSelect>
				</Bidang>
			{:else}
				<Bidang label="Kategori">
					<NativeSelect class="w-full" name="kategori" required value={awal?.jenis === jenis ? awal.kategori_id : ''}>
						<option value="" disabled>Pilih kategori</option>
						{#each kategori as k (k.id)}<option value={k.id}>{k.nama}</option>{/each}
					</NativeSelect>
				</Bidang>
			{/if}
		{/key}
		<Bidang label={jenis === 'transfer' ? 'Dari dompet' : 'Dompet'}>
			<NativeSelect class="w-full" name="dompet" required bind:value={dompetId}>
				{#each dompet as d (d.id)}<option value={d.id}>{d.nama}</option>{/each}
			</NativeSelect>
		</Bidang>
	</div>

	<Bidang label="Tanggal"><Input type="date" name="tanggal" required value={awal?.tanggal ?? isi.hariIni} /></Bidang>
	<Bidang label="Catatan (opsional)"><Input name="catatan" maxlength={200} value={awal?.catatan ?? ''} /></Bidang>

	<AksiForm
		simpan={awal ? 'Simpan perubahan' : 'Simpan transaksi'}
		hapus={awal && {
			aksi: '/keuangan?/hapus',
			nama: 'Hapus',
			yakin: `Hapus transaksi ${rp(awal.jumlah)}? Ini tidak bisa dibatalkan.`,
			sukses: 'Transaksi dihapus.'
		}}
	/>
</form>
