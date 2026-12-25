<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { cn } from '#lib/utils.ts';
	type Props = { open: boolean; judul: string; ket?: string; class?: string; children: Snippet };
	let { open = $bindable(), judul, ket, class: kelas, children }: Props = $props();

	// Isi dibuat baru tiap kali dibuka, juga kalau dibuka lagi sebelum animasi tutupnya selesai.
	let ke = $state(0);
	$effect.pre(() => {
		if (open) untrack(() => ke++);
	});

	let isi = $state<HTMLElement | null>(null);
	// Dengan mouse, langsung ke isian pertama. Di layar sentuh itu akan memunculkan keyboard tanpa diminta.
	function fokus(e: Event) {
		const awal = matchMedia('(pointer: fine)').matches
			? isi?.querySelector<HTMLElement>('input:not([type=hidden], [type=radio]), textarea')
			: isi;
		if (!awal) return;
		e.preventDefault();
		awal.focus();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content bind:ref={isi} onOpenAutoFocus={fokus} class={cn('max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md', kelas)}>
		<Dialog.Header>
			<Dialog.Title class="pe-8 wrap-anywhere">{judul}</Dialog.Title>
			{#if ket}<Dialog.Description>{ket}</Dialog.Description>{/if}
		</Dialog.Header>
		{#key ke}{@render children()}{/key}
	</Dialog.Content>
</Dialog.Root>
