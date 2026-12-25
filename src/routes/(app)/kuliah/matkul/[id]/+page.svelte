<script lang="ts">
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { NativeSelect } from '#lib/components/ui/native-select/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { HARI } from '#lib/format.ts';
	import { kirim } from '#lib/kirim.ts';
	import AksiForm from '#lib/ui/AksiForm.svelte';
	import Bidang from '#lib/ui/Bidang.svelte';
	import Jendela from '#lib/ui/Jendela.svelte';
	import Kepala from '#lib/ui/Kepala.svelte';
	import Ruas from '#lib/ui/Ruas.svelte';
	import DaftarMateri from '../../DaftarMateri.svelte';
	import DaftarTugas from '../../DaftarTugas.svelte';
	import FormMatkul from '../../FormMatkul.svelte';
	import FormTugas from '../../FormTugas.svelte';
	import { unggah } from '../../unggah.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();

	const m = $derived(data.matkul);
	const pilihan = $derived([{ id: m.id, nama: m.nama }]);
	let bukaMatkul = $state(false);
	let bukaJadwal = $state(false);
	let bukaTugas = $state(false);
	let bukaMateri = $state(false);
	let persen = $state<number>();
	let jenis = $state<'catatan' | 'link' | 'file'>('catatan');
	const ikut = $derived(
		[data.tugas.length && `${data.tugas.length} tugas`, data.materi.length && `${data.materi.length} materi`]
			.filter(Boolean)
			.join(' dan ')
	);
</script>

<Kepala judul={m.nama} atas={{ jalur: `/kuliah?semester=${m.semester}`, nama: `Semester ${m.semester}` }}>
	<Button variant="outline" onclick={() => (bukaMatkul = true)}><Pencil />Ubah mata kuliah</Button>
</Kepala>

<div class="isi">
	<p class="text-muted-foreground">
		{[m.kode, `${m.sks} SKS`, m.dosen, m.nilai ? `Nilai ${m.nilai}` : 'Belum ada nilai'].filter(Boolean).join(' · ')}
	</p>
	<div class="grid items-start gap-4 md:gap-6 lg:grid-cols-2">
		<Card.Root>
			<Card.Header>
				<Card.Title><h2>Materi</h2></Card.Title>
				<Card.Action><Button variant="outline" size="sm" onclick={() => (bukaMateri = true)}><Plus />Tambah materi</Button></Card.Action>
			</Card.Header>
			<Card.Content>
				{#if data.materi.length}<DaftarMateri materi={data.materi} tanpaMatkul />
				{:else}<p class="text-muted-foreground">Simpan catatan, link, atau file kuliah di sini.</p>{/if}
			</Card.Content>
		</Card.Root>

		<div class="grid gap-4 md:gap-6">
			<Card.Root>
				<Card.Header>
					<Card.Title><h2>Jadwal</h2></Card.Title>
					<Card.Action><Button variant="outline" size="sm" onclick={() => (bukaJadwal = true)}><Plus />Tambah jadwal</Button></Card.Action>
				</Card.Header>
				<Card.Content>
					{#if data.jadwal.length}
						<ul class="divide-y">
							{#each data.jadwal as j (j.id)}
								<li class="flex items-center gap-3 py-2">
									<span class="grid min-w-0 flex-1">
										<span class="font-medium tabular-nums">{HARI[j.hari - 1]}, {j.mulai.replace(':', '.')}–{j.selesai.replace(':', '.')}</span>
										{#if j.ruang}<span class="wrap-anywhere text-muted-foreground">{j.ruang}</span>{/if}
									</span>
									<form method="POST" action="?/hapusJadwal" {@attach kirim({ yakin: `Hapus jadwal ${HARI[j.hari - 1]} ${j.mulai.replace(':', '.')}?`, sukses: 'Jadwal dihapus.' })}>
										<input type="hidden" name="id" value={j.id} />
										<Button type="submit" variant="ghost" size="icon" aria-label="Hapus jadwal {HARI[j.hari - 1]} {j.mulai}"><Trash2 class="text-muted-foreground" /></Button>
									</form>
								</li>
							{/each}
						</ul>
					{:else}<p class="text-muted-foreground">Belum ada jadwal.</p>{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title><h2>Tugas</h2></Card.Title>
					<Card.Action><Button variant="outline" size="sm" onclick={() => (bukaTugas = true)}><Plus />Tambah tugas</Button></Card.Action>
				</Card.Header>
				<Card.Content>
					{#if data.tugas.length}<DaftarTugas tugas={data.tugas} hariIni={data.hariIni} matkul={pilihan} tanpaMatkul />
					{:else}<p class="text-muted-foreground">Belum ada tugas.</p>{/if}
				</Card.Content>
			</Card.Root>
		</div>
	</div>
</div>

<Jendela bind:open={bukaMatkul} judul="Ubah mata kuliah">
	<FormMatkul
		semester={data.semester}
		semesterId={m.semester_id}
		awal={m}
		yakinHapus="Hapus {m.nama}{ikut ? ` beserta ${ikut}` : ''}? Ini tidak bisa dibatalkan."
		selesai={() => (bukaMatkul = false)}
	/>
</Jendela>

<Jendela bind:open={bukaTugas} judul="Tambah tugas">
	<FormTugas matkul={pilihan} hariIni={data.hariIni} selesai={() => (bukaTugas = false)} />
</Jendela>

<Jendela bind:open={bukaJadwal} judul="Tambah jadwal">
	<form method="POST" action="?/jadwal" class="grid gap-4" {@attach kirim({ sukses: 'Jadwal tersimpan.', selesai: () => (bukaJadwal = false) })}>
		<Bidang label="Hari"><NativeSelect class="w-full" name="hari">{#each HARI as h, i (h)}<option value={i + 1}>{h}</option>{/each}</NativeSelect></Bidang>
		<div class="grid grid-cols-2 gap-4">
			<Bidang label="Mulai"><Input type="time" name="mulai" required value="08:00" /></Bidang>
			<Bidang label="Selesai"><Input type="time" name="selesai" required value="09:40" /></Bidang>
		</div>
		<Bidang label="Ruang (opsional)"><Input name="ruang" maxlength={60} /></Bidang>
		<AksiForm simpan="Simpan jadwal" />
	</form>
</Jendela>

<Jendela bind:open={bukaMateri} judul="Tambah materi" class="sm:max-w-2xl">
	<form
		method="POST"
		action="/kuliah/materi?/tambah"
		class="grid gap-4"
		{@attach kirim({
			sebelum: (f) => unggah(f, (p) => (persen = p)).finally(() => (persen = undefined)),
			sukses: 'Materi tersimpan.',
			selesai: () => (bukaMateri = false)
		})}
	>
		<input type="hidden" name="matkul" value={m.id} />
		<Ruas label="Jenis materi" name="jenis" bind:value={jenis} pilihan={{ catatan: 'Catatan', link: 'Link', file: 'File' }} />
		<Bidang label="Judul{jenis === 'catatan' ? '' : ' (opsional)'}"><Input name="judul" maxlength={200} required={jenis === 'catatan'} /></Bidang>
		{#if jenis === 'catatan'}
			<Bidang label="Isi catatan"><Textarea name="isi" class="min-h-40" maxlength={100000} /></Bidang>
		{:else if jenis === 'link'}
			<Bidang label="Alamat link"><Input type="url" name="url" required placeholder="https://" /></Bidang>
		{:else}
			<Bidang label="File" ket={persen === undefined ? 'Maksimal 25 MB.' : `Mengunggah ${persen}%`}><Input type="file" name="file" required /></Bidang>
		{/if}
		<AksiForm simpan="Simpan materi" />
	</form>
</Jendela>
