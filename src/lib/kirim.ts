import { toast } from 'svelte-sonner';
import { applyAction, enhance } from '$app/forms';
import { refreshAll } from '$app/navigation';
import { page } from '$app/state';
import { jaringan, simpanSalinan } from './jaringan.svelte.ts';
import { tanyakan } from './tanya.svelte.ts';

type Opsi = {
	/** Pesan setelah tersimpan. */
	sukses?: string;
	/** Pertanyaan sebelum menghapus, untuk aksi yang tidak bisa dibatalkan. */
	yakin?: string;
	/** Dijalankan sebelum form dikirim. Kalau gagal, pesannya ditampilkan dan form tidak dikirim. */
	sebelum?: (isi: FormData) => Promise<void>;
	selesai?: (form: HTMLFormElement) => void;
};

/**
 * Pakai di setiap form: `{@attach kirim({ sukses: 'Transaksi tersimpan.' })}`.
 * Tombol dengan `formaction` sendiri bisa mengganti pesannya lewat `data-yakin` dan `data-sukses`.
 */
export function kirim(opsi: Opsi = {}) {
	return enhance(async ({ formElement, formData, submitter, cancel }) => {
		if (formElement.dataset.mengirim) return cancel();
		formElement.dataset.mengirim = 'ya';
		const yakin = submitter?.dataset.yakin ?? opsi.yakin;
		if (yakin && !(await tanyakan(yakin))) {
			delete formElement.dataset.mengirim;
			return cancel();
		}

		try {
			await opsi.sebelum?.(formData);
		} catch (e) {
			delete formElement.dataset.mengirim;
			toast.error((e as Error).message);
			return cancel();
		}

		return async ({ result }) => {
			delete formElement.dataset.mengirim;
			const sukses = submitter?.dataset.sukses ?? opsi.sukses;
			if (result.type === 'success') {
				await refreshAll();
				simpanSalinan();
				// Yang tampil bisa masih salinan lama. Tanpa keterangan ini, orang bisa mengira belum tersimpan lalu mengisi lagi.
				if (sukses) toast.success(jaringan.luring ? `${sukses} Baru terlihat di sini setelah internet lancar.` : sukses);
				opsi.selesai?.(formElement);
			} else if (result.type === 'failure') {
				tunjukkan(formElement, String(result.data?.pesan ?? ''), result.data?.bidang as string | undefined);
			} else if (result.type === 'redirect') {
				await applyAction(result);
				if (page.route.id !== '/masuk') simpanSalinan();
				if (sukses) toast.success(sukses);
				opsi.selesai?.(formElement);
			} else {
				// Tetap di halaman supaya isian tidak hilang.
				toast.error('Belum tersimpan. Periksa koneksi, lalu coba lagi.');
			}
		};
	});
}

function tunjukkan(form: HTMLFormElement, pesan: string, bidang?: string) {
	const input = bidang && form.elements.namedItem(bidang);
	if (
		(input instanceof HTMLInputElement && input.type !== 'hidden') ||
		input instanceof HTMLSelectElement ||
		input instanceof HTMLTextAreaElement
	) {
		input.setCustomValidity(pesan);
		input.reportValidity();
		input.addEventListener('input', () => input.setCustomValidity(''), { once: true });
	} else toast.error(pesan);
}
