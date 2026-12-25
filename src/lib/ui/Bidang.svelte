<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Label } from '#lib/components/ui/label/index.js';
	import { cn } from '#lib/utils.ts';
	type Props = { label: string; ket?: string; class?: string; children: Snippet };
	let { label, ket, class: kelas, children }: Props = $props();
</script>

<Label class={cn('min-w-0 flex-col items-stretch self-start font-normal', kelas)}>
	<span class="font-medium">{label}</span>
	{@render children()}
	{#if ket}<span class="leading-normal text-muted-foreground">{ket}</span>{/if}
</Label>
