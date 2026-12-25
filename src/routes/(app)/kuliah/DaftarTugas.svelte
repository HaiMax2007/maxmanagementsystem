<script lang="ts">
	import Pencil from '@lucide/svelte/icons/pencil';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import { jarakHari, tanggalPendek } from '#lib/format.ts';
	import { kirim } from '#lib/kirim.ts';
	import Jendela from '#lib/ui/Jendela.svelte';
	import FormTugas from './FormTugas.svelte';
	import type { Tugas } from './modul.server.ts';

	type Props = {
		tugas: Tugas[];
		hariIni: string;
		/** Isi untuk mengizinkan tugas diubah. */
		matkul?: { id: number; nama: string }[];
		tanpaMatkul?: boolean;
	};
	let { tugas, hariIni, matkul, tanpaMatkul = false }: Props = $props();
	let buka = $state(false);
	let diubah = $state<Tugas>();

	// Matkul dari semester lama tetap bisa dipilih saat tugasnya diubah.
	const pilihan = (t: Tugas) =>
		matkul!.some((m) => m.id === t.matkul_id) ? matkul! : [...matkul!, { id: t.matkul_id, nama: t.matkul }];
</script>

<ul class="divide-y">
	{#each tugas as t (t.id)}
		<li class="flex items-center gap-3 py-2">
			<form method="POST" action="/kuliah/tugas?/centang" class="flex" {@attach kirim()}>
				<input type="hidden" name="id" value={t.id} />
				<input type="hidden" name="selesai" value={t.selesai ? 0 : 1} />
				<Checkbox
					type="submit"
					bind:checked={() => !!t.selesai, () => {}}
					aria-label="{t.judul} selesai"
					class="relative after:absolute after:-inset-3"
				/>
			</form>
			<span class="grid min-w-0 flex-1">
				<span class={['font-medium wrap-anywhere', t.selesai && 'text-muted-foreground line-through']}>{t.judul}</span>
				<span class="text-muted-foreground">
					{tanpaMatkul ? '' : `${t.matkul} · `}{tanggalPendek(t.tenggat)}, {t.tenggat.slice(11).replace(':', '.')}
				</span>
			</span>
			{#if !t.selesai}
				<Badge variant={t.telat ? 'destructive' : t.tenggat.startsWith(hariIni) ? 'default' : 'secondary'}>
					{t.telat && t.tenggat.startsWith(hariIni) ? 'lewat jamnya' : jarakHari(t.tenggat, hariIni)}
				</Badge>
			{/if}
			{#if matkul}
				<Button variant="ghost" size="icon" aria-label="Ubah {t.judul}" onclick={() => ((diubah = t), (buka = true))}><Pencil class="text-muted-foreground" /></Button>
			{/if}
		</li>
	{/each}
</ul>

{#if matkul}
	<Jendela bind:open={buka} judul="Ubah tugas">
		{#if diubah}<FormTugas matkul={pilihan(diubah)} {hariIni} awal={diubah} selesai={() => (buka = false)} />{/if}
	</Jendela>
{/if}
