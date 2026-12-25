<script lang="ts">
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { tanya } from '#lib/tanya.svelte.ts';

	// "Hapus X? Ini tidak bisa dibatalkan." menjadi judul dan keterangan.
	const bagian = $derived(tanya.isi.split(/(?<=\?) /));
	function jawab(ya: boolean) {
		tanya.jawab?.(ya);
		tanya.jawab = undefined;
	}
</script>

<!-- alert-dialog memakai z-60, satu tingkat di atas Jendela. Dengan z yang sama, Jendela yang dipasang belakangan menutupinya. -->
<AlertDialog.Root bind:open={() => !!tanya.jawab, (buka) => buka || jawab(false)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title class="wrap-anywhere">{bagian[0]}</AlertDialog.Title>
			{#if bagian[1]}<AlertDialog.Description>{bagian[1]}</AlertDialog.Description>{/if}
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={() => jawab(true)}>Hapus</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
