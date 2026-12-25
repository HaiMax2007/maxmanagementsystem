// Menghapus kata sandi dan semua sesi. Data lain tidak berubah.
import { db } from '../src/lib/server/db.ts';

await db().unsafe("DELETE FROM pengaturan WHERE kunci = 'sandi'; DELETE FROM sesi; DELETE FROM masuk_gagal;");
await db().end();
console.log('Kata sandi dihapus. Segera buka app dan buat yang baru.');
