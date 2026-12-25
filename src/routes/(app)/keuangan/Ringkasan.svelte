<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import FormTransaksi from './FormTransaksi.svelte';
	import type { ringkasan } from './modul.server.ts';
	let { data }: { data: Awaited<ReturnType<typeof ringkasan>> } = $props();
</script>

<Card.Root>
	<Card.Header><Card.Title><h3>Catat transaksi</h3></Card.Title></Card.Header>
	<Card.Content><FormTransaksi isi={data} /></Card.Content>
</Card.Root>
