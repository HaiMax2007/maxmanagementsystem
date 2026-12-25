<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.js';
	import { NativeSelect } from '#lib/components/ui/native-select/index.js';
	import { kirim } from '#lib/kirim.ts';
	import AksiForm from '#lib/ui/AksiForm.svelte';
	import Bidang from '#lib/ui/Bidang.svelte';
	import type { Tugas } from './modul.server.ts';

	type Props = {
		matkul: { id: number; nama: string }[];
		hariIni: string;
		awal?: Tugas;
		selesai: () => void;
	};
	let { matkul, hariIni, awal, selesai }: Props = $props();
</script>

<form
	method="POST"
	action="/kuliah/tugas?/simpan"
	class="grid gap-4"
	{@attach kirim({ sukses: awal ? 'Perubahan tersimpan.' : 'Tugas tersimpan.', selesai })}
>
	{#if awal}<input type="hidden" name="id" value={awal.id} />{/if}
	<Bidang label="Tugas"><Input name="judul" required maxlength={200} value={awal?.judul ?? ''} /></Bidang>
	{#if matkul.length === 1}
		<input type="hidden" name="matkul" value={matkul[0].id} />
	{:else}
		<Bidang label="Mata kuliah">
			<NativeSelect class="w-full" name="matkul" required value={awal?.matkul_id ?? ''}>
				<option value="" disabled>Pilih mata kuliah</option>
				{#each matkul as m (m.id)}<option value={m.id}>{m.nama}</option>{/each}
			</NativeSelect>
		</Bidang>
	{/if}
	<Bidang label="Tenggat"><Input type="datetime-local" name="tenggat" required value={awal?.tenggat ?? `${hariIni}T23:59`} /></Bidang>
	<AksiForm
		simpan={awal ? 'Simpan perubahan' : 'Simpan tugas'}
		hapus={awal && { aksi: '/kuliah/tugas?/hapus', nama: 'Hapus', yakin: `Hapus tugas ${awal.judul}? Ini tidak bisa dibatalkan.`, sukses: 'Tugas dihapus.' }}
	/>
</form>
