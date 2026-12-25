<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	type Props = {
		/** Tulisan tombol simpan. */
		simpan: string;
		/** Tombol kedua di form yang sama, dikirim ke `aksi` lain. `yakin` dikosongkan kalau bisa dibatalkan. */
		hapus?: { aksi: string; nama: string; yakin?: string; sukses?: string };
	};
	let { simpan, hapus }: Props = $props();
</script>

<!-- Tombol simpan harus lebih dulu di DOM, karena itu yang ditekan oleh Enter. -->
<div class="flex flex-row-reverse flex-wrap items-center justify-between gap-2 pt-1">
	<Button type="submit">{simpan}</Button>
	{#if hapus}
		<Button
			type="submit"
			variant={hapus.yakin ? 'destructive' : 'outline'}
			formaction={hapus.aksi}
			formnovalidate
			data-yakin={hapus.yakin}
			data-sukses={hapus.sukses}>{hapus.nama}</Button
		>
	{/if}
</div>
