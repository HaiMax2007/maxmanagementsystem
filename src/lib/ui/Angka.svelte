<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { Angka } from '#lib/modul.ts';
	let { judul, nilai, ket, jalur, buruk = false, children }: Angka & { children?: Snippet } = $props();
</script>

<Card.Root class={['relative gap-2', jalur && 'transition-colors hover:bg-muted/50']}>
	<Card.Header>
		<Card.Description>
			{#if jalur}<a href={jalur} class="after:absolute after:inset-0">{judul}</a>{:else}{judul}{/if}
		</Card.Description>
		<Card.Title class={['text-xl font-semibold tabular-nums sm:text-2xl', buruk && 'text-destructive']}>{nilai}</Card.Title>
	</Card.Header>
	{#if ket || children}
		<Card.Content class="text-muted-foreground">{ket}{@render children?.()}</Card.Content>
	{/if}
</Card.Root>
