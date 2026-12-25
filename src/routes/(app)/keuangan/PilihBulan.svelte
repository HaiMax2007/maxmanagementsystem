<script lang="ts">
	import { goto } from '$app/navigation';
	import { NativeSelect } from '#lib/components/ui/native-select/index.js';
	import { namaBulan } from '#lib/format.ts';
	let { bulan, pilihan }: { bulan: string; pilihan: string[] } = $props();
</script>

<NativeSelect
	aria-label="Pilih bulan"
	value={bulan}
	onchange={(e) => goto(`?bulan=${e.currentTarget.value}`, { reset: false })}
>
	{#each pilihan as b (b)}<option value={b}>{namaBulan(b)}</option>{/each}
</NativeSelect>
