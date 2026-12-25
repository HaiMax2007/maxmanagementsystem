<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.js';
	import { NativeSelect } from '#lib/components/ui/native-select/index.js';
	import { kirim } from '#lib/kirim.ts';
	import AksiForm from '#lib/ui/AksiForm.svelte';
	import Bidang from '#lib/ui/Bidang.svelte';
	import type { Matkul, Semester } from './modul.server.ts';
	type Props = {
		semester: Semester[];
		semesterId: number;
		awal?: Matkul;
		/** Pertanyaan sebelum mata kuliah `awal` dihapus. */
		yakinHapus?: string;
		selesai: () => void;
	};
	let { semester, semesterId, awal, yakinHapus, selesai }: Props = $props();
</script>

<form method="POST" action="/kuliah?/matkul" class="grid gap-4" {@attach kirim({ sukses: 'Mata kuliah tersimpan.', selesai })}>
	{#if awal}<input type="hidden" name="id" value={awal.id} />{/if}
	<Bidang label="Nama mata kuliah"><Input name="nama" required maxlength={120} value={awal?.nama ?? ''} /></Bidang>
	<div class="grid grid-cols-2 gap-4">
		<Bidang label="SKS"><Input type="number" name="sks" required min="0" max="24" value={awal?.sks ?? 3} /></Bidang>
		<Bidang label="Semester">
			<NativeSelect class="w-full" name="semester" value={awal?.semester_id ?? semesterId}>
				{#each semester as s (s.id)}<option value={s.id}>Semester {s.nomor}</option>{/each}
			</NativeSelect>
		</Bidang>
	</div>
	<Bidang label="Kode (opsional)"><Input name="kode" maxlength={30} value={awal?.kode ?? ''} /></Bidang>
	<Bidang label="Dosen (opsional)"><Input name="dosen" maxlength={120} value={awal?.dosen ?? ''} /></Bidang>
	<AksiForm
		simpan="Simpan mata kuliah"
		hapus={awal && { aksi: '/kuliah?/hapusMatkul', nama: 'Hapus', yakin: yakinHapus, sukses: `${awal.nama} dihapus.` }}
	/>
</form>
