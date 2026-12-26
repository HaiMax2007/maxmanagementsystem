<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import LogOut from '@lucide/svelte/icons/log-out';
	import { untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { jaringan } from '#lib/jaringan.svelte.ts';
	import { kirim } from '#lib/kirim.ts';
	import Bidang from '#lib/ui/Bidang.svelte';
	import Kepala from '#lib/ui/Kepala.svelte';
	import Ruas from '#lib/ui/Ruas.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let tema = $state(untrack(() => data.tema));

	async function cekMenunggu() {
		if (jaringan.menunggu.length) throw new Error('Masih ada perubahan yang belum terkirim. Sambungkan internet dulu, lalu coba lagi.');
	}
</script>

<Kepala judul="Pengaturan" />

<div class="isi mx-0 max-w-3xl">
	<Card.Root>
		<Card.Header><Card.Title><h2>Tampilan</h2></Card.Title></Card.Header>
		<Card.Content>
			<form
				method="POST"
				action="?/tema"
				class="max-w-md"
				{@attach kirim()}
				onchange={(e) => {
					document.documentElement.dataset.tema = (e.target as HTMLInputElement).value;
					e.currentTarget.requestSubmit();
				}}
			>
				<Ruas label="Tema" name="tema" bind:value={tema} pilihan={{ sistem: 'Ikuti perangkat', terang: 'Terang', gelap: 'Gelap' }} />
			</form>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title><h2>Backup</h2></Card.Title>
			<Card.Description>Satu berkas berisi semua data dari semua modul, termasuk file materi. Cara memulihkannya ada di README.</Card.Description>
		</Card.Header>
		<Card.Content><Button variant="outline" href="/pengaturan/cadangan" download><Download />Unduh backup</Button></Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header><Card.Title><h2>Kata sandi</h2></Card.Title></Card.Header>
		<Card.Content>
			<form
				method="POST"
				action="?/sandi"
				class="grid gap-4 sm:grid-cols-2"
				{@attach kirim({ sukses: 'Kata sandi diganti. Perangkat lain perlu masuk lagi.', selesai: (f) => f.reset() })}
			>
				<Bidang label="Kata sandi sekarang"><Input type="password" name="lama" required autocomplete="current-password" /></Bidang>
				<Bidang label="Kata sandi baru" ket="Minimal 8 karakter."><Input type="password" name="baru" required autocomplete="new-password" /></Bidang>
				<div><Button type="submit" variant="outline">Ganti kata sandi</Button></div>
			</form>
		</Card.Content>
	</Card.Root>

	<form method="POST" action="?/keluar" {@attach kirim({ sebelum: cekMenunggu })}><Button type="submit" variant="outline"><LogOut />Keluar dari Max</Button></form>
</div>
