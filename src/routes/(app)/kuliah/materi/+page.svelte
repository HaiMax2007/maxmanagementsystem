<script lang="ts">
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Search from '@lucide/svelte/icons/search';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import Kepala from '#lib/ui/Kepala.svelte';
	import DaftarMateri from '../DaftarMateri.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let cari = $state('');
	const tampil = $derived(
		data.materi.filter((m) =>
			`${m.judul} ${m.matkul} ${m.isi}`.toLowerCase().includes(cari.trim().toLowerCase())
		)
	);
</script>

<Kepala judul="Materi" />

<div class="isi *:max-w-[53rem]">
	{#if data.materi.length}
		<Card.Root>
			<Card.Header>
				<Card.Title><h2>Semua materi</h2></Card.Title>
				<Card.Description>{cari.trim() ? `${tampil.length} dari ${data.materi.length} materi cocok` : `${data.materi.length} materi`}</Card.Description>
			</Card.Header>
			<Card.Content class="grid gap-3">
				<InputGroup.Root>
					<InputGroup.Addon><Search /></InputGroup.Addon>
					<InputGroup.Input type="search" placeholder="Cari judul, mata kuliah, atau isi catatan" aria-label="Cari judul, mata kuliah, atau isi catatan" bind:value={cari} />
				</InputGroup.Root>
				{#if tampil.length}<DaftarMateri materi={tampil} />
				{:else}<p class="py-6 text-center text-muted-foreground">Tidak ada materi yang cocok.</p>{/if}
			</Card.Content>
		</Card.Root>
	{:else}
		<Empty.Root class="flex-none border py-16">
			<Empty.Header>
				<Empty.Media variant="icon"><BookOpen /></Empty.Media>
				<Empty.Title>Belum ada materi</Empty.Title>
				<Empty.Description>Buka salah satu mata kuliah untuk menambahkan catatan, link, atau file.</Empty.Description>
			</Empty.Header>
			<Empty.Content><Button variant="outline" href="/kuliah">Buka semester</Button></Empty.Content>
		</Empty.Root>
	{/if}
</div>
