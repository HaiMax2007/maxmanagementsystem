import ChartColumn from '@lucide/svelte/icons/chart-column';
import ReceiptText from '@lucide/svelte/icons/receipt-text';
import Wallet from '@lucide/svelte/icons/wallet';
import type { Modul } from '#lib/modul.ts';

export default {
	id: 'keuangan',
	nama: 'Keuangan',
	ikon: Wallet,
	urutan: 1,
	halaman: [
		{ jalur: '/keuangan', nama: 'Transaksi', ikon: ReceiptText },
		{ jalur: '/keuangan/laporan', nama: 'Laporan', ikon: ChartColumn },
		{ jalur: '/keuangan/atur', nama: 'Dompet dan anggaran', ikon: Wallet }
	]
} satisfies Modul;
