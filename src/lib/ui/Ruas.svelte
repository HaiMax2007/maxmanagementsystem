<script lang="ts" generics="T extends string">
	type Props = { label: string; name: string; pilihan: Record<T, string>; value: T };
	let { label, name, pilihan, value = $bindable() }: Props = $props();
</script>

<!-- Radio biasa dengan rupa Tabs shadcn, supaya nilainya ikut terkirim bersama form. -->
<fieldset class="flex rounded-lg bg-muted p-[3px]">
	<legend class="sr-only">{label}</legend>
	{#each Object.entries(pilihan) as [nilai, nama] (nilai)}
		<label
			class="relative grid h-8 flex-1 cursor-pointer place-items-center rounded-md px-3 text-sm font-medium whitespace-nowrap text-muted-foreground has-checked:bg-background has-checked:text-foreground has-checked:shadow-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50 pointer-coarse:h-10 dark:has-checked:bg-input"
		>
			<input type="radio" {name} value={nilai} bind:group={value} class="absolute inset-0 cursor-pointer opacity-0" />{nama}
		</label>
	{/each}
</fieldset>
