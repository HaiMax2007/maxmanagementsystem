<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { lupakanPerangkat } from '#lib/jaringan.svelte.ts';
	import { kirim } from '#lib/kirim.ts';
	import Bidang from '#lib/ui/Bidang.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	onMount(lupakanPerangkat);
</script>

<svelte:head><title>{data.baru ? 'Buat kata sandi' : 'Masuk'} · Max</title></svelte:head>

<main class="flex min-h-svh flex-col items-center justify-center gap-5 bg-sidebar p-4">
	<img src="/ikon.svg" alt="Max" class="size-11" />
	<Card.Root class="w-full max-w-sm">
		<Card.Header>
			<Card.Title><h1 class="text-lg font-semibold">{data.baru ? 'Buat kata sandi untuk Max' : 'Masuk ke Max'}</h1></Card.Title>
			{#if data.baru}
				<Card.Description>Simpan baik-baik. Belum ada cara memulihkannya lewat web kalau lupa.</Card.Description>
			{/if}
		</Card.Header>
		<Card.Content>
			<form method="POST" class="grid gap-4" {@attach kirim()}>
				<Bidang label="Kata sandi">
					<Input type="password" name="sandi" required autofocus autocomplete={data.baru ? 'new-password' : 'current-password'} />
				</Bidang>
				{#if data.baru}
					<Bidang label="Ulangi kata sandi"><Input type="password" name="ulang" required autocomplete="new-password" /></Bidang>
				{/if}
				<Button type="submit" size="lg">{data.baru ? 'Buat kata sandi' : 'Masuk'}</Button>
			</form>
		</Card.Content>
	</Card.Root>
</main>
