<script lang="ts">
	import House from '@lucide/svelte/icons/house';
	import Settings from '@lucide/svelte/icons/settings';
	import { afterNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { daftarModul, halamanAktif, type Modul } from '#lib/modul.ts';

	const samping = Sidebar.useSidebar();
	afterNavigate(() => samping.setOpenMobile(false));
	const jalur = $derived((navigating.to?.url ?? page.url).pathname);
	const aktif = $derived(halamanAktif(jalur)?.jalur ?? jalur);
</script>

{#snippet tautan(h: Modul['halaman'][number])}
	<Sidebar.MenuItem>
		<Sidebar.MenuButton isActive={aktif === h.jalur} tooltipContent={h.nama}>
			{#snippet child({ props })}
				<a {...props} href={h.jalur} aria-current={aktif === h.jalur ? 'page' : undefined}><h.ikon /><span>{h.nama}</span></a>
			{/snippet}
		</Sidebar.MenuButton>
	</Sidebar.MenuItem>
{/snippet}

<Sidebar.Root variant="inset" collapsible="icon">
	<Sidebar.Header>
		<div class="flex items-center gap-2 p-1 group-data-[collapsible=icon]:p-0">
			<img src="/ikon.svg" alt="" class="size-8 shrink-0" />
			<span class="text-base font-semibold group-data-[collapsible=icon]:hidden">Max</span>
		</div>
	</Sidebar.Header>
	<Sidebar.Content>
		<Sidebar.Group>
			<Sidebar.Menu>{@render tautan({ jalur: '/', nama: 'Beranda', ikon: House })}</Sidebar.Menu>
		</Sidebar.Group>
		{#each daftarModul as m (m.id)}
			<Sidebar.Group>
				<Sidebar.GroupLabel>{m.nama}</Sidebar.GroupLabel>
				<Sidebar.Menu>{#each m.halaman as h (h.jalur)}{@render tautan(h)}{/each}</Sidebar.Menu>
			</Sidebar.Group>
		{/each}
	</Sidebar.Content>
	<Sidebar.Footer>
		<Sidebar.Menu>{@render tautan({ jalur: '/pengaturan', nama: 'Pengaturan', ikon: Settings })}</Sidebar.Menu>
	</Sidebar.Footer>
</Sidebar.Root>
