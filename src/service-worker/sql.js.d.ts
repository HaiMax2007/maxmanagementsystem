// sql.js tidak membawa tipe. Hanya bagian yang dipakai sambungan.ts.
declare module 'sql.js' {
	type Nilai = string | number | null | Uint8Array;
	export type Database = {
		run(sql: string): void;
		prepare(sql: string): {
			bind(isi: Record<string, unknown> | unknown[]): boolean;
			step(): boolean;
			run(isi: unknown[]): void;
			getAsObject(): Record<string, Nilai>;
			free(): void;
		};
		getRowsModified(): number;
		close(): void;
	};
	export default function mulai(opsi?: { wasmBinary?: ArrayBuffer }): Promise<{ Database: new () => Database }>;
}
