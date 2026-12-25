<script lang="ts">
	import FileDown from '@lucide/svelte/icons/file-down';
	import Link from '@lucide/svelte/icons/link';
	import StickyNote from '@lucide/svelte/icons/sticky-note';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { tanggalPendek, ukuran } from '#lib/format.ts';
	import { jaringan } from '#lib/jaringan.svelte.ts';
	import { kirim } from '#lib/kirim.ts';
	import AksiForm from '#lib/ui/AksiForm.svelte';
	import Bidang from '#lib/ui/Bidang.svelte';
	import Jendela from '#lib/ui/Jendela.svelte';
	import type { Materi } from './modul.server.ts';
	let { materi, tanpaMatkul = false }: { materi: Materi[]; tanpaMatkul?: boolean } = $props();
	let buka = $state(false);
	let catatan = $state<Materi>();

	const ikon = { catatan: StickyNote, link: Link, file: FileDown };
	const yakin = (m: Materi) => `Hapus materi ${m.judul}? Ini tidak bisa dibatalkan.`;
	function cekInternet(e: MouseEvent) {
		if (!jaringan.luring) return;
		e.preventDefault();
		toast.error('File dan link butuh internet.');
	}
	const ket = (m: Materi) =>
		[
			tanpaMatkul ? '' : m.matkul,
			m.jenis === 'file' ? `File ${ukuran(m.ukuran)}` : m.jenis === 'link' ? new URL(m.isi).hostname : 'Catatan',
			tanggalPendek(m.dibuat)
		]
			.filter(Boolean)
			.join(' · ');
</script>

<ul class="divide-y">
	{#each materi as m (m.id)}
		{const Ikon = $derived(ikon[m.jenis])}
		<li class="relative flex items-center gap-3 py-2.5 hover:bg-muted/50">
			<Ikon class="size-4 shrink-0 text-muted-foreground" />
			<span class="grid min-w-0 flex-1">
				{#if m.jenis === 'catatan'}
					<button type="button" class="text-left font-medium wrap-anywhere after:absolute after:inset-0" onclick={() => ((catatan = m), (buka = true))}>{m.judul}</button>
				{:else}
					<a class="font-medium wrap-anywhere after:absolute after:inset-0" href={m.jenis === 'link' ? m.isi : `/kuliah/materi/${m.id}`} target="_blank" rel="noreferrer" onclick={cekInternet}>{m.judul}</a>
				{/if}
				<span class="wrap-anywhere text-muted-foreground">{ket(m)}</span>
			</span>
			<form method="POST" action="/kuliah/materi?/hapus" class="relative z-1" {@attach kirim({ yakin: yakin(m), sukses: 'Materi dihapus.' })}>
				<input type="hidden" name="id" value={m.id} />
				<Button type="submit" variant="ghost" size="icon" aria-label="Hapus {m.judul}"><Trash2 class="text-muted-foreground" /></Button>
			</form>
		</li>
	{/each}
</ul>

<Jendela bind:open={buka} judul="Catatan" ket={catatan && ket(catatan)} class="sm:max-w-2xl">
	{#if catatan}
		<form method="POST" action="/kuliah/materi?/catatan" class="grid gap-4" {@attach kirim({ sukses: 'Catatan tersimpan.', selesai: () => (buka = false) })}>
			<input type="hidden" name="id" value={catatan.id} />
			<Bidang label="Judul"><Input name="judul" required maxlength={200} value={catatan.judul} /></Bidang>
			<Bidang label="Isi catatan"><Textarea name="isi" class="min-h-64" maxlength={100000} value={catatan.isi} /></Bidang>
			<AksiForm simpan="Simpan catatan" hapus={{ aksi: '/kuliah/materi?/hapus', nama: 'Hapus', yakin: yakin(catatan), sukses: 'Materi dihapus.' }} />
		</form>
	{/if}
</Jendela>
