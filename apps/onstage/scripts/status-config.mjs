/**
 * 상태 페이지 설정값 넣기 — 오너가 Cloudflare에서 값을 만든 뒤 한 번 실행한다.
 * 안내: SCLS 저장소 docs/ops/status-page-setup.md
 *
 *   pnpm status:config d1 <database_id>   D1 id를 Onstage(wrangler.jsonc)·체커(workers/status-checker/wrangler.jsonc)에
 *   pnpm status:config aud <AUD 태그>      Cloudflare Access 애플리케이션 AUD를 Onstage wrangler.jsonc에
 *   pnpm status:config check-checker      체커 배포 전 확인(자리 id면 멈춤) — 체커의 `pnpm run deploy`가 부른다
 *
 * 파일을 고친 뒤 `pnpm gen`(Env 타입)도 다시 만든다. 고친 파일은 커밋한다.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ONSTAGE = join(ROOT, 'wrangler.jsonc');
const CHECKER = join(ROOT, 'workers', 'status-checker', 'wrangler.jsonc');
const PLACEHOLDER_ID = '00000000-0000-0000-0000-000000000000';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UUID_IN_FILE =
	/("database_id":\s*")[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(")/gi;

/** @param {string} message @returns {never} */
function fail(message) {
	console.error(`\n[status:config] ${message}\n`);
	process.exit(1);
}

function regenerateTypes() {
	const result = spawnSync('pnpm', ['gen'], { cwd: ROOT, stdio: 'inherit', shell: true });
	if (result.status !== 0) fail('pnpm gen이 실패했어요. 위 오류를 확인해 주세요.');
}

/** Onstage wrangler.jsonc의 STATUS_D1 자리에 운영 D1 칸을 넣는다(이미 있으면 id만 바꾼다) */
/** @param {string} source @param {string} id @returns {string | null} */
export function withOnstageD1(source, id) {
	const marker = /^([ \t]*)\/\/ STATUS_D1[ \t]*$/m;
	const match = marker.exec(source);
	if (match) {
		const indent = match[1];
		const block = [
			'"d1_databases": [',
			'\t{',
			'\t\t"binding": "DB",',
			'\t\t"database_name": "scls-status",',
			`\t\t"database_id": "${id}",`,
			'\t\t"preview_database_id": "scls-status-local",',
			'\t\t"migrations_dir": "migrations"',
			'\t}',
			'],'
		]
			.map((line) => indent + line)
			.join('\n');
		return source.replace(marker, block);
	}
	if (!UUID_IN_FILE.test(source)) return null;
	UUID_IN_FILE.lastIndex = 0;
	return source.replace(UUID_IN_FILE, `$1${id}$2`);
}

/** @param {string} source @param {string} id @returns {string | null} */
export function withCheckerD1(source, id) {
	if (!UUID_IN_FILE.test(source)) return null;
	UUID_IN_FILE.lastIndex = 0;
	return source.replace(UUID_IN_FILE, `$1${id}$2`);
}

/** @param {string} source @param {string} aud @returns {string | null} */
export function withAud(source, aud) {
	const pattern = /("ACCESS_AUD":\s*")[^"]*(")/g;
	if (!pattern.test(source)) return null;
	return source.replace(pattern, `$1${aud}$2`);
}

function main() {
	const [command, rawValue] = process.argv.slice(2);
	const value = (rawValue ?? '').trim();

	if (command === 'd1') {
		if (!UUID.test(value) || value === PLACEHOLDER_ID) {
			fail('D1 데이터베이스 ID(예: 8dd0dc70-4720-4797-892d-ee016d781764)를 붙여 주세요.');
		}
		const onstage = withOnstageD1(readFileSync(ONSTAGE, 'utf8'), value.toLowerCase());
		const checker = withCheckerD1(readFileSync(CHECKER, 'utf8'), value.toLowerCase());
		if (!onstage || !checker) fail('wrangler.jsonc에서 D1 자리를 찾지 못했어요.');
		writeFileSync(ONSTAGE, onstage);
		writeFileSync(CHECKER, checker);
		regenerateTypes();
		console.log(
			'\n[status:config] D1 id를 넣었어요: wrangler.jsonc, workers/status-checker/wrangler.jsonc'
		);
		return;
	}

	if (command === 'aud') {
		if (!/^[0-9a-f]{32,128}$/i.test(value)) {
			fail('Access 애플리케이션의 AUD 태그(64자리 영문·숫자)를 붙여 주세요.');
		}
		const onstage = withAud(readFileSync(ONSTAGE, 'utf8'), value.toLowerCase());
		if (!onstage) fail('wrangler.jsonc에서 ACCESS_AUD 자리를 찾지 못했어요.');
		writeFileSync(ONSTAGE, onstage);
		regenerateTypes();
		console.log('\n[status:config] Access AUD를 넣었어요: wrangler.jsonc');
		return;
	}

	if (command === 'check-checker') {
		const source = readFileSync(CHECKER, 'utf8');
		if (source.includes(PLACEHOLDER_ID)) {
			fail(
				'체커 wrangler.jsonc의 database_id가 아직 자리값(0000…)이에요. 먼저 Onstage 폴더에서 `pnpm status:config d1 <id>`를 실행해 주세요.'
			);
		}
		return;
	}

	fail('사용법: pnpm status:config d1 <database_id> | aud <AUD 태그> | check-checker');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
