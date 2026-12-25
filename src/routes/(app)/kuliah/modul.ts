import Award from '@lucide/svelte/icons/award';
import BookOpen from '@lucide/svelte/icons/book-open';
import CalendarDays from '@lucide/svelte/icons/calendar-days';
import GraduationCap from '@lucide/svelte/icons/graduation-cap';
import ListChecks from '@lucide/svelte/icons/list-checks';
import type { Modul } from '#lib/modul.ts';

export default {
	id: 'kuliah',
	nama: 'Kuliah',
	ikon: GraduationCap,
	urutan: 2,
	halaman: [
		{ jalur: '/kuliah', nama: 'Semester', ikon: CalendarDays },
		{ jalur: '/kuliah/tugas', nama: 'Tugas', ikon: ListChecks },
		{ jalur: '/kuliah/materi', nama: 'Materi', ikon: BookOpen },
		{ jalur: '/kuliah/nilai', nama: 'Nilai dan SKS', ikon: Award }
	]
} satisfies Modul;
