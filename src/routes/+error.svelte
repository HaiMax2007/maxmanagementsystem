<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
</script>

<svelte:head><title>Ada masalah · Max</title></svelte:head>
<main class="grid min-h-svh place-items-center">
	<Empty.Root>
		<Empty.Header>
			<Empty.Title><h1>{page.status === 404 ? 'Halaman ini tidak ada' : 'Halaman gagal dimuat'}</h1></Empty.Title>
			<Empty.Description>
				{page.status === 404
					? 'Mungkin datanya sudah dihapus atau alamatnya salah.'
					: 'Coba muat ulang. Kalau tetap gagal, lihat pesan di terminal server.'}
			</Empty.Description>
		</Empty.Header>
		<Empty.Content><Button href="/">Buka beranda</Button></Empty.Content>
	</Empty.Root>
</main>
