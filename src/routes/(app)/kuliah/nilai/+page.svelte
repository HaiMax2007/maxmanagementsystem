<script lang="ts">
	import Award from '@lucide/svelte/icons/award';
	import Settings2 from '@lucide/svelte/icons/settings-2';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { NativeSelect } from '#lib/components/ui/native-select/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { desimal } from '#lib/format.ts';
	import { kirim } from '#lib/kirim.ts';
	import Angka from '#lib/ui/Angka.svelte';
	import Bidang from '#lib/ui/Bidang.svelte';
	import Jendela from '#lib/ui/Jendela.svelte';
	import Kepala from '#lib/ui/Kepala.svelte';
	import Ringkasan from '../Ringkasan.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let buka = $state(false);
	const r = $derived(data.rekap);
	const sisa = $derived(Math.max(0, r.target - r.sksLulus));
	const isi = $derived(
		data.semester
			.map((s) => ({ ...s, matkul: data.matkul.filter((m) => m.semester_id === s.id) }))
			.filter((s) => s.matkul.length)
	);
</script>

<Kepala judul="Nilai dan SKS">
	<Button variant="outline" onclick={() => (buka = true)}><Settings2 />Atur target dan skala</Button>
</Kepala>

<div class="isi">
	<div class="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
		<Angka judul="IPK lulus" nilai={r.ipkLulus === null ? '–' : desimal(r.ipkLulus)} ket={r.ipkBeban === null ? 'Belum ada nilai' : `IPK beban ${desimal(r.ipkBeban)}`} />
		<Angka judul="Belum ada nilai" nilai="{r.sksBerjalan} SKS" ket="Sedang diambil" />
		<div class="order-first col-span-2 grid lg:order-none lg:col-span-1">
			<Angka judul="SKS lulus" nilai="{r.sksLulus} dari {r.target}">
				<Progress value={Math.min(r.sksLulus, r.target)} max={r.target} class="mb-2 h-1.5" aria-label="SKS lulus" />
				{sisa ? `Kurang ${sisa} SKS` : 'Target tercapai'}
			</Angka>
		</div>
	</div>

	{#if r.tiapSemester.length}<Ringkasan data={r.tiapSemester} />{/if}

	{#if isi.length}
		<div class="grid items-start gap-4 md:gap-6 lg:grid-cols-2">
			{#each isi as s (s.id)}
				{const ip = $derived(r.tiapSemester.find((t) => t.semester === s.nomor))}
				<Card.Root>
					<Card.Header>
						<Card.Title><h2>Semester {s.nomor}</h2></Card.Title>
						<Card.Description>
							{s.matkul.reduce((n, m) => n + m.sks, 0)} SKS{ip ? ` · IP beban ${desimal(ip.beban)} · IP lulus ${desimal(ip.lulus)}` : ''}
						</Card.Description>
					</Card.Header>
					<Card.Content class="px-2">
						<Table.Root>
							<Table.Header>
								<Table.Row><Table.Head>Mata kuliah</Table.Head><Table.Head class="text-right">SKS</Table.Head><Table.Head class="w-24">Nilai</Table.Head></Table.Row>
							</Table.Header>
							<Table.Body>
								{#each s.matkul as m (m.id)}
									<Table.Row>
										<Table.Cell class="whitespace-normal"><a class="font-medium wrap-anywhere hover:underline" href="/kuliah/matkul/{m.id}">{m.nama}</a></Table.Cell>
										<Table.Cell class="text-right text-muted-foreground tabular-nums">{m.sks}</Table.Cell>
										<Table.Cell>
											<form method="POST" action="?/nilai" {@attach kirim({ sukses: `Nilai ${m.nama} tersimpan.` })}>
												<input type="hidden" name="id" value={m.id} />
												<NativeSelect class="w-full min-w-22" name="nilai" aria-label="Nilai {m.nama}" value={m.nilai ?? ''} onchange={(e) => e.currentTarget.form!.requestSubmit()}>
													<option value="">Belum</option>
													{#each data.skala as k (k.huruf)}<option value={k.huruf}>{k.huruf}</option>{/each}
												</NativeSelect>
											</form>
										</Table.Cell>
									</Table.Row>
								{/each}
							</Table.Body>
						</Table.Root>
					</Card.Content>
				</Card.Root>
			{/each}
		</div>
		<p class="text-sm text-muted-foreground">Mata kuliah yang diulang dihitung sekali dengan nilai terbaik. Nilai di bawah C (bobot 2,00) tidak lulus dan tidak menambah SKS lulus.</p>
	{:else}
		<Empty.Root class="flex-none border py-16">
			<Empty.Header>
				<Empty.Media variant="icon"><Award /></Empty.Media>
				<Empty.Title>Belum ada mata kuliah</Empty.Title>
				<Empty.Description>Nilai diisi per mata kuliah, lalu IP dan IPK dihitung otomatis.</Empty.Description>
			</Empty.Header>
			<Empty.Content><Button variant="outline" href="/kuliah">Buka semester</Button></Empty.Content>
		</Empty.Root>
	{/if}
</div>

<Jendela bind:open={buka} judul="Target dan skala nilai">
	<form method="POST" action="?/target" class="flex items-end gap-2" {@attach kirim({ sukses: 'Target SKS tersimpan.' })}>
		<Bidang label="SKS untuk lulus" class="flex-1"><Input type="number" name="target" min="1" max="400" required value={r.target} /></Bidang>
		<Button type="submit" variant="outline">Simpan target</Button>
	</form>
	<div>
		<h3 class="mb-1 text-sm font-medium">Skala nilai</h3>
		<ul class="divide-y rounded-lg border text-sm">
			{#each data.skala as k (k.huruf)}
				<li class="flex items-center gap-3 py-0.5 pr-1 pl-3">
					<span class="w-10 font-medium">{k.huruf}</span><span class="flex-1 text-muted-foreground tabular-nums">{desimal(k.bobot / 100)}</span>
					<form method="POST" action="?/hapusSkala" {@attach kirim({ sukses: `Nilai ${k.huruf} dihapus dari skala.` })}>
						<input type="hidden" name="huruf" value={k.huruf} />
						<Button type="submit" variant="ghost" size="icon" aria-label="Hapus {k.huruf}"><Trash2 class="text-muted-foreground" /></Button>
					</form>
				</li>
			{/each}
		</ul>
	</div>
	<form method="POST" action="?/skala" class="grid gap-2" {@attach kirim({ sukses: 'Skala tersimpan.', selesai: (f) => f.reset() })}>
		<div class="flex items-end gap-2">
			<Bidang label="Huruf" class="flex-1"><Input name="huruf" maxlength={5} required placeholder="AB" /></Bidang>
			<Bidang label="Bobot" class="flex-1"><Input name="bobot" inputmode="decimal" maxlength={5} required placeholder="3,5" /></Bidang>
			<Button type="submit" variant="outline">Simpan huruf</Button>
		</div>
		<p class="text-sm text-muted-foreground">Isi huruf yang sudah ada untuk mengganti bobotnya.</p>
	</form>
</Jendela>
