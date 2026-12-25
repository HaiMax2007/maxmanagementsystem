<script lang="ts">
	import BookOpen from '@lucide/svelte/icons/book-open';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import Plus from '@lucide/svelte/icons/plus';
	import { goto } from '$app/navigation';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { NativeSelect } from '#lib/components/ui/native-select/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { desimal } from '#lib/format.ts';
	import { kirim } from '#lib/kirim.ts';
	import AksiForm from '#lib/ui/AksiForm.svelte';
	import Bidang from '#lib/ui/Bidang.svelte';
	import Jendela from '#lib/ui/Jendela.svelte';
	import Kepala from '#lib/ui/Kepala.svelte';
	import type { PageProps } from './$types';
	import FormMatkul from './FormMatkul.svelte';
	import JadwalMinggu from './JadwalMinggu.svelte';
	import type { Semester } from './modul.server.ts';
	let { data }: PageProps = $props();

	let bukaMatkul = $state(false);
	let bukaSemester = $state(false);
	/** Kosong berarti jendela dipakai untuk semester baru. */
	let diubah = $state<Semester>();
	function tampilkan(s?: Semester) {
		diubah = s;
		bukaSemester = true;
	}
	const sks = $derived(data.matkul.reduce((n, m) => n + m.sks, 0));
</script>

{#snippet formSemester(nomor: number, s?: Semester)}
	<form method="POST" action="?/semester" class="grid gap-4" {@attach kirim({ sukses: 'Semester tersimpan.', selesai: () => (bukaSemester = false) })}>
		{#if s}<input type="hidden" name="id" value={s.id} />{/if}
		<Bidang label="Semester ke"><Input type="number" name="nomor" min="1" max="20" required value={nomor} /></Bidang>
		<Bidang label="Tahun ajaran (opsional)"><Input name="keterangan" maxlength={60} placeholder="2026/2027 Ganjil" value={s?.keterangan ?? ''} /></Bidang>
		<AksiForm
			simpan="Simpan semester"
			hapus={s && !data.matkul.length ? { aksi: '?/hapusSemester', nama: 'Hapus', yakin: `Hapus semester ${s.nomor}?`, sukses: 'Semester dihapus.' } : undefined}
		/>
	</form>
{/snippet}

{#if !data.pilih}
	<Kepala judul="Semester" />
	<div class="isi">
		<Card.Root class="w-full max-w-md">
			<Card.Header>
				<Card.Title><h2>Kamu sekarang semester berapa?</h2></Card.Title>
				<Card.Description>Semester lama bisa ditambahkan belakangan supaya IPK-nya lengkap.</Card.Description>
			</Card.Header>
			<Card.Content>{@render formSemester(1)}</Card.Content>
		</Card.Root>
	</div>
{:else}
	<Kepala judul="Semester {data.pilih.nomor}">
		{#if data.semester.length > 1}
			<NativeSelect aria-label="Pindah semester" value={data.pilih.nomor} onchange={(e) => goto(`/kuliah?semester=${e.currentTarget.value}`)}>
				{#each data.semester as s (s.id)}<option value={s.nomor}>Semester {s.nomor}</option>{/each}
			</NativeSelect>
		{/if}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}<Button {...props} variant="outline" size="icon" aria-label="Pilihan semester"><Ellipsis /></Button>{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="w-48">
				<DropdownMenu.Item onSelect={() => tampilkan(data.pilih)}>Ubah semester {data.pilih.nomor}</DropdownMenu.Item>
				<DropdownMenu.Item onSelect={() => tampilkan()}>Tambah semester</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
		<Button onclick={() => (bukaMatkul = true)}><Plus />Tambah mata kuliah</Button>
	</Kepala>

	<div class="isi">
		{#if data.matkul.length}
			<Card.Root>
				<Card.Header>
					<Card.Title><h2>Jadwal kuliah</h2></Card.Title>
					{#if !data.jadwal.length}<Card.Description>Belum ada jadwal. Buka salah satu mata kuliah untuk mengisinya.</Card.Description>{/if}
				</Card.Header>
				{#if data.jadwal.length}
					<Card.Content class="@container pb-2"><JadwalMinggu jadwal={data.jadwal} hariKe={data.berjalan ? data.hariKe : 0} /></Card.Content>
				{/if}
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title><h2>{data.matkul.length} mata kuliah</h2></Card.Title>
					<Card.Description>
						{[data.pilih.keterangan, `${sks} SKS`, data.ip !== undefined && `IP beban ${desimal(data.ip)}`].filter(Boolean).join(' · ')}
					</Card.Description>
				</Card.Header>
				<Card.Content class="@container px-2">
					<Table.Root>
						<Table.Header>
							<Table.Row>
								<Table.Head>Nama</Table.Head>
								<Table.Head class="hidden @2xl:table-cell">Kode</Table.Head>
								<Table.Head class="hidden @2xl:table-cell">Dosen</Table.Head>
								<Table.Head class="text-right">SKS</Table.Head>
								<Table.Head class="text-right">Nilai</Table.Head>
								<Table.Head class="w-8"></Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each data.matkul as m (m.id)}
								<Table.Row class="relative">
									<Table.Cell class="py-3 whitespace-normal">
										<a href="/kuliah/matkul/{m.id}" class="font-medium wrap-anywhere after:absolute after:inset-0">{m.nama}</a>
										<span class="block text-muted-foreground @2xl:hidden">{[m.kode, m.dosen].filter(Boolean).join(' · ')}</span>
									</Table.Cell>
									<Table.Cell class="hidden text-muted-foreground @2xl:table-cell">{m.kode}</Table.Cell>
									<Table.Cell class="hidden whitespace-normal text-muted-foreground @2xl:table-cell">{m.dosen}</Table.Cell>
									<Table.Cell class="text-right tabular-nums">{m.sks}</Table.Cell>
									<Table.Cell class="text-right font-medium">{m.nilai ?? '–'}</Table.Cell>
									<Table.Cell><ChevronRight class="size-4 text-muted-foreground" /></Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				</Card.Content>
			</Card.Root>
		{:else}
			<Empty.Root class="flex-none border py-16">
				<Empty.Header>
					<Empty.Media variant="icon"><BookOpen /></Empty.Media>
					<Empty.Title>Belum ada mata kuliah</Empty.Title>
					<Empty.Description>Jadwal, tugas, materi, dan nilai dicatat per mata kuliah.</Empty.Description>
				</Empty.Header>
				<Empty.Content><Button variant="outline" onclick={() => (bukaMatkul = true)}><Plus />Tambah mata kuliah</Button></Empty.Content>
			</Empty.Root>
		{/if}
	</div>

	<Jendela bind:open={bukaMatkul} judul="Tambah mata kuliah">
		<FormMatkul semester={data.semester} semesterId={data.pilih.id} selesai={() => (bukaMatkul = false)} />
	</Jendela>
	<Jendela bind:open={bukaSemester} judul={diubah ? `Ubah semester ${diubah.nomor}` : 'Tambah semester'}>
		{@render formSemester(diubah?.nomor ?? data.semester[0].nomor + 1, diubah)}
	</Jendela>
{/if}
