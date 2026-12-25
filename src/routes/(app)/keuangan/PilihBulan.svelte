<script lang="ts">
	import { goto } from '$app/navigation';
	import { NativeSelect } from '#lib/components/ui/native-select/index.js';
	import { bulanPendek } from '#lib/format.ts';
	import { jaringan } from '#lib/jaringan.svelte.ts';
	/** `bulan` berbentuk "2026-12". */
	let { bulan, tahun }: { bulan: string; tahun: string[] } = $props();
	const [t, b] = $derived(bulan.split('-'));
	const semuaBulan = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));

	// Dibaca dari form, bukan dari `bulan`, supaya mengganti keduanya dengan cepat tidak saling membatalkan.
	function buka(e: Event & { currentTarget: HTMLFormElement }) {
		const f = new FormData(e.currentTarget);
		goto(`?bulan=${f.get('t')}-${f.get('b')}`, { reset: false });
	}
</script>

<form class="flex gap-2" onchange={buka}>
	<NativeSelect name="b" aria-label="Bulan" value={b} disabled={jaringan.luring}>
		{#each semuaBulan as n (n)}<option value={n}>{bulanPendek(`${t}-${n}`)}</option>{/each}
	</NativeSelect>
	<NativeSelect name="t" aria-label="Tahun" value={t} disabled={jaringan.luring}>
		{#each tahun as n (n)}<option value={n}>{n}</option>{/each}
	</NativeSelect>
</form>
