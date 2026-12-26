import { toast } from 'svelte-sonner';
import { applyAction, enhance } from '$app/forms';
import { refreshAll } from '$app/navigation';
import { page } from '$app/state';
import { tanggalPendek } from './format.ts';
import { jaringan, sinkronNanti } from './jaringan.svelte.ts';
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

		const sukses = submitter?.dataset.sukses ?? opsi.sukses;
		formData.set('_ket', keterangan(formElement, sukses));

		return async ({ result }) => {
			delete formElement.dataset.mengirim;
			const pesan = () => sukses && toast.success(jaringan.luring ? `${sukses} Dikirim saat ada internet.` : sukses);
			if (result.type === 'success') {
				await refreshAll();
				sinkronNanti();
				pesan();
				opsi.selesai?.(formElement);
			} else if (result.type === 'failure') {
				tunjukkan(formElement, String(result.data?.pesan ?? ''), result.data?.bidang as string | undefined);
			} else if (result.type === 'redirect') {
				await applyAction(result);
				if (page.route.id !== '/masuk') sinkronNanti();
				pesan();
				opsi.selesai?.(formElement);
			} else {
				// Tetap di halaman supaya isian tidak hilang.
				toast.error('Belum tersimpan. Periksa koneksi, lalu coba lagi.');
			}
		};
	});
}

/** Isi form dalam kata-kata, untuk daftar yang belum terkirim. */
function keterangan(form: HTMLFormElement, sukses = 'Perubahan') {
	const isi = [...form.elements].map((el) => {
		if (el instanceof HTMLSelectElement) return el.selectedOptions[0]?.text;
		if (el instanceof HTMLTextAreaElement) return el.value.slice(0, 80);
		if (!(el instanceof HTMLInputElement) || ['hidden', 'password', 'file'].includes(el.type)) return;
		if (['radio', 'checkbox'].includes(el.type)) return el.checked ? el.labels?.[0]?.textContent?.trim() : undefined;
		if (!el.value || !el.type.startsWith('date')) return el.value;
		return [tanggalPendek(el.value), el.value.slice(11).replace(':', '.')].join(' ').trim();
	});
	return [sukses.replace(/( tersimpan)?\.$/, ''), ...isi].filter(Boolean).join(' · ');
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
