<script lang="ts">
	import { menit, susunLajur } from '#lib/acara.ts';
	import { HARI } from '#lib/format.ts';
	import type { Jadwal } from './modul.server.ts';
	/** `hariKe` menandai hari ini, 0 kalau bukan semester berjalan. */
	let { jadwal, hariKe }: { jadwal: Jadwal[]; hariKe: number } = $props();

	const awal = $derived(Math.floor(Math.min(...jadwal.map((j) => menit(j.mulai))) / 60));
	const akhir = $derived(Math.ceil(Math.max(...jadwal.map((j) => menit(j.selesai))) / 60));
	const persen = (m: number) => `${((m - awal * 60) / ((akhir - awal) * 60)) * 100}%`;
	const hari = $derived(
		HARI.map((nama, i) => ({ nama, ke: i + 1, daftar: susunLajur(jadwal.filter((j) => j.hari === i + 1)) })).filter(
			(h) => h.ke <= 5 || h.daftar.length
		)
	);
	const titik = (j: string) => j.replace(':', '.');
</script>

<div class="minggu text-sm" style:--jam={akhir - awal}>
	<div class="jam text-xs text-muted-foreground tabular-nums" aria-hidden="true">
		{#each { length: akhir - awal + 1 } as _, i (i)}<span style:top="{(i / (akhir - awal)) * 100}%">{awal + i}.00</span>{/each}
	</div>
	{#each hari as h (h.ke)}
		<section class={{ kosong: !h.daftar.length }}>
			<h3 class={['@min-[48rem]:text-center', h.ke === hariKe ? 'font-semibold text-primary' : 'text-muted-foreground']}>
				{h.nama}{#if h.ke === hariKe}<span class="sr-only"> (hari ini)</span>{/if}
			</h3>
			<ul class={{ kini: h.ke === hariKe }}>
				{#each h.daftar as j (j.id)}
					<li
						style:--a={persen(menit(j.mulai))}
						style:--t="calc({persen(menit(j.selesai))} - {persen(menit(j.mulai))})"
						style:left="{(j.lajur / j.dari) * 100}%"
						style:width="{100 / j.dari}%"
					>
						<a
							href="/kuliah/matkul/{j.matkul_id}"
							title={j.matkul}
							class="block h-full overflow-hidden rounded-md bg-secondary px-2.5 py-2 leading-snug wrap-anywhere ring-1 ring-foreground/10 outline-none ring-inset hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
						>
							<span class="line-clamp-2 font-medium">{j.matkul}</span>
							<span class="block truncate text-xs text-muted-foreground tabular-nums">{titik(j.mulai)}–{titik(j.selesai)} {j.ruang}</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	.minggu {
		display: grid;
		grid-template-columns: 2.75rem;
		grid-auto-columns: minmax(0, 1fr);
		grid-auto-flow: column;
	}
	.jam {
		position: relative;
		margin-top: 2rem;
	}
	.jam span {
		position: absolute;
		translate: 0 -50%;
	}
	section {
		display: grid;
		grid-template-rows: 2rem auto;
	}
	ul {
		position: relative;
		height: calc(var(--jam) * clamp(3.25rem, 24rem / var(--jam), 4.5rem));
		border-left: 1px solid var(--border);
		border-bottom: 1px solid var(--border);
		background: repeating-linear-gradient(
			var(--border) 0 1px,
			transparent 1px calc(100% / var(--jam))
		);
	}
	section:last-child ul {
		border-right: 1px solid var(--border);
	}
	.kini {
		background-color: color-mix(in oklab, var(--primary) 6%, transparent);
	}
	li {
		position: absolute;
		top: var(--a);
		height: var(--t);
		padding: 2px;
	}
	@container (max-width: 48rem) {
		.minggu {
			grid-template-columns: minmax(0, 1fr);
			grid-auto-flow: row;
			gap: 0.75rem;
		}
		.jam,
		.kosong {
			display: none;
		}
		section {
			grid-template-columns: 4.5rem minmax(0, 1fr);
			grid-template-rows: auto;
			align-items: start;
		}
		h3 {
			padding-top: 0.5rem;
		}
		ul,
		ul.kini,
		section:last-child ul {
			display: grid;
			gap: 0.375rem;
			height: auto;
			border: 0;
			background: none;
		}
		li {
			position: static;
			width: auto !important;
			height: auto;
			padding: 0;
		}
	}
</style>
