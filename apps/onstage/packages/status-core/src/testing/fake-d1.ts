/**
 * 테스트용 D1 — Node 내장 SQLite(node:sqlite) 위에 D1Database에서 쓰는 만큼만 흉내 낸다.
 * 스키마는 apps/onstage/migrations/*.sql을 그대로 적용한다. (테스트 전용, 앱 코드에서 불러오지 않는다)
 */
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

const MIGRATIONS = new URL('../../../../migrations/', import.meta.url);

class FakeStatement {
	constructor(
		private readonly db: DatabaseSync,
		readonly sql: string,
		private readonly params: SQLInputValue[] = []
	) {}

	bind(...values: unknown[]) {
		return new FakeStatement(
			this.db,
			this.sql,
			values.map((v) =>
				v === undefined ? null : typeof v === 'boolean' ? Number(v) : (v as SQLInputValue)
			)
		);
	}

	async first<T>(column?: string): Promise<T | null> {
		const row = this.db.prepare(this.sql).get(...this.params) as
			Record<string, unknown> | undefined;
		if (!row) return null;
		return (column ? row[column] : { ...row }) as T;
	}

	async all<T>() {
		const rows = this.db.prepare(this.sql).all(...this.params) as Record<string, unknown>[];
		return { results: rows.map((r) => ({ ...r })) as T[], success: true, meta: {} };
	}

	async run() {
		return this.runSync();
	}

	runSync() {
		const r = this.db.prepare(this.sql).run(...this.params);
		return {
			results: [],
			success: true,
			meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) }
		};
	}
}

export function createFakeD1() {
	const db = new DatabaseSync(':memory:');
	db.exec('PRAGMA foreign_keys = ON');
	for (const file of readdirSync(MIGRATIONS)
		.filter((f) => f.endsWith('.sql'))
		.sort()) {
		db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'));
	}
	const d1 = {
		prepare: (sql: string) => new FakeStatement(db, sql),
		async batch(statements: FakeStatement[]) {
			db.exec('BEGIN');
			try {
				const out = statements.map((s) => s.runSync());
				db.exec('COMMIT');
				return out;
			} catch (error) {
				db.exec('ROLLBACK');
				throw error;
			}
		},
		async exec(sql: string) {
			db.exec(sql);
			return { count: 1, duration: 0 };
		}
	};
	return { d1: d1 as unknown as D1Database, sqlite: db };
}
