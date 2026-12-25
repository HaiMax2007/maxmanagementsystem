<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { ribuan } from '#lib/format.ts';

	let { nilai, ...sisa }: { nilai?: number | null } & HTMLInputAttributes = $props();

	// Memberi titik ribuan sambil mengetik, dengan kursor tetap di angka yang sama.
	function rapikan(e: Event & { currentTarget: HTMLInputElement }) {
		const el = e.currentTarget;
		const angka = (s: string) => s.replace(/\D/g, '');
		const setelah = angka(el.value.slice(el.selectionStart ?? el.value.length)).length;
		const bersih = angka(el.value).slice(0, 13);
		el.value = bersih && ribuan(Number(bersih));
		let posisi = el.value.length;
		for (let n = setelah; n > 0 && posisi > 0; posisi--) if (/\d/.test(el.value[posisi - 1])) n--;
		el.setSelectionRange(posisi, posisi);
	}
</script>

<InputGroup.Root>
	<InputGroup.Addon aria-hidden="true">Rp</InputGroup.Addon>
	<!-- Bukan InputGroup.Input: bind:value di dalamnya akan menimpa angka yang sudah dirapikan. -->
	<input
		type="text"
		inputmode="numeric"
		autocomplete="off"
		data-slot="input-group-control"
		class="h-full w-full min-w-0 flex-1 bg-transparent px-2 text-base tabular-nums outline-none md:text-sm"
		value={nilai == null ? '' : ribuan(nilai)}
		oninput={rapikan}
		{...sisa}
	/>
</InputGroup.Root>
