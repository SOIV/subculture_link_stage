// 새 버전 반영 재현 도구. 진짜 배포처럼 버전 A를 띄웠다가 다시 빌드한 버전 B로 바꾼다(빌드마다 앱 버전과
// 앱 파일 이름(해시)이 바뀐다 — 가짜 알림이 아니다). 사용법은 README "새 버전 재현·진단".
// 앱 버전은 보통 git 커밋으로 정해져(src/lib/version.ts) 같은 커밋을 두 번 빌드하면 같으므로, 여기서는
// SCLS_VERSION으로 A·B에 다른 값(YYMMDD.LOCAL.<시각>)을 준다.
//
//   pnpm repro:update                 이 PC에서 http://127.0.0.1:4173 (기본)
//   pnpm repro:update -- --https --cert <cert.pem> --key <key.pem>
//                                     https://127.0.0.1:4173 (믿을 수 있는 인증서가 있어야 service worker가 등록된다)
//   pnpm repro:update -- --remote     Cloudflare 미리보기 주소(운영 트래픽과 별개, wrangler 로그인 필요)
//
// 이 PC 모드는 빌드를 .repro-update/<A|B>에 복사해 거기서 띄운다. 그래서 A를 띄운 채 B를 빌드할 수 있고
// (Windows에서 띄운 폴더가 잠기는 문제 없음), 서버가 멈추는 시간은 바꿔 띄우는 몇 초뿐이다.
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => {
	const index = args.indexOf(`--${name}`);
	return index >= 0 ? args[index + 1] : undefined;
};

const remote = flag('remote');
const https = flag('https');
const port = Number(option('port') ?? 4173);
const cert = option('cert');
const key = option('key');
const alias = option('alias') ?? 'update-repro';
const isWindows = process.platform === 'win32';
const work = join(root, '.repro-update');

if (!existsSync(join(root, '.env'))) {
	console.error('.env가 없어요. .env.example을 복사해 .env를 만든 뒤 다시 실행하세요.');
	process.exit(1);
}
if (https && Boolean(cert) !== Boolean(key)) {
	console.error('--cert와 --key는 함께 줘야 해요.');
	process.exit(1);
}

const rl = createInterface({ input: process.stdin, output: process.stdout });
const ask = (text) => new Promise((resolve) => rl.question(text, resolve));

function run(command, commandArgs, options = {}) {
	const result = spawnSync(command, commandArgs, {
		cwd: root,
		stdio: options.capture ? ['inherit', 'pipe', 'inherit'] : 'inherit',
		shell: isWindows,
		encoding: 'utf8',
		env: { ...process.env, ...options.env }
	});
	if (options.capture && result.stdout) process.stdout.write(result.stdout);
	if (result.status !== 0) throw new Error(`${command} ${commandArgs.join(' ')} 실패`);
	return result.stdout ?? '';
}

/** 빌드마다 다른 앱 버전. 같은 날 여러 번 돌려도 겹치지 않게 순번 자리에 시각(시분초)을 쓴다. */
function reproVersion() {
	const now = new Date();
	const pad = (value) => String(value).padStart(2, '0');
	const day = `${String(now.getFullYear()).slice(2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
	return `${day}.LOCAL.${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

function build(label) {
	const version = reproVersion();
	console.log(`\n── 버전 ${label}(${version}) 빌드 중… (1분쯤 걸려요)`);
	rmSync(join(root, '.svelte-kit', 'cloudflare'), { recursive: true, force: true });
	run('pnpm', ['exec', 'vite', 'build', '--logLevel', 'warn'], { env: { SCLS_VERSION: version } });
}

/** 빌드 결과(_worker.js가 ../output·../cloudflare-tmp를 읽는다)를 통째로 복사한다. */
function snapshot(label) {
	const target = join(work, label);
	rmSync(target, { recursive: true, force: true });
	for (const part of ['cloudflare', 'cloudflare-tmp', 'output']) {
		cpSync(join(root, '.svelte-kit', part), join(target, part), { recursive: true });
	}
	return label;
}

/** Windows에서는 shell을 거쳐 pnpm을 부르므로 빈칸이 든 경로를 따옴표로 묶는다. */
function quote(path) {
	return isWindows && /\s/.test(path) ? `"${path}"` : path;
}

let server;

function serve(dir) {
	const serverArgs = [
		'exec',
		'wrangler',
		'dev',
		`.repro-update/${dir}/cloudflare/_worker.js`,
		'--assets',
		`.repro-update/${dir}/cloudflare`,
		'--port',
		String(port),
		'--ip',
		'127.0.0.1',
		'--persist-to',
		'.repro-update/state',
		'--show-interactive-dev-session=false'
	];
	if (https) {
		serverArgs.push('--local-protocol', 'https');
		if (cert) serverArgs.push('--https-cert-path', quote(cert), '--https-key-path', quote(key));
	}
	server = spawn('pnpm', serverArgs, {
		cwd: root,
		shell: isWindows,
		stdio: ['ignore', 'pipe', 'pipe']
	});
	return new Promise((resolve, reject) => {
		const onData = (chunk) => {
			const text = String(chunk);
			if (/Ready on/i.test(text)) resolve();
			if (/error/i.test(text)) process.stderr.write(text);
		};
		server.stdout.on('data', onData);
		server.stderr.on('data', onData);
		server.on('exit', (code) => reject(new Error(`서버가 멈췄어요(코드 ${code})`)));
	});
}

function stopServer() {
	if (!server || server.exitCode !== null) return;
	server.removeAllListeners('exit');
	if (isWindows)
		spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
	else server.kill('SIGTERM');
	server = undefined;
}

function upload(label) {
	console.log(
		`\n── 버전 ${label}을 Cloudflare 미리보기(${alias})로 올리는 중… (운영 주소는 바뀌지 않아요)`
	);
	const out = run(
		'pnpm',
		[
			'exec',
			'wrangler',
			'versions',
			'upload',
			'--preview-alias',
			alias,
			'--message',
			quote(`update repro ${label}`)
		],
		{ capture: true }
	);
	const url = out.match(new RegExp(`https://${alias}-[^\\s]+`))?.[0];
	return url ?? '(위 출력의 "Version Preview Alias URL")';
}

const steps = (url) => `
버전 A가 떠 있어요: ${url}

1. 평소 쓰는 크롬(AdGuard·확장 그대로)으로 위 주소를 열어 1~2개 화면을 둘러보세요.
   개발자 도구(F12) → Console에서 "Preserve log"(로그 유지)를 켜 두면 새로고침 전후 기록이 남아요.
   더 자세한 기록을 보려면 주소 끝에 ?debug=update 를 붙여 한 번 여세요(이 탭에서 진단이 켜짐).
2. 주소창 오른쪽·개발자 도구 Application → Service workers에 worker가 "activated"인지 확인.
`;

async function main() {
	if (remote) {
		build('A');
		const url = upload('A');
		console.log(steps(url));
		await ask('준비되면 엔터 — 버전 B를 올립니다. ');
		build('B');
		upload('B');
	} else {
		build('A');
		const a = snapshot('A');
		await serve(a);
		const url = `${https ? 'https' : 'http'}://127.0.0.1:${port}/`;
		console.log(steps(url));
		if (https && !cert) {
			console.log(
				'※ --cert/--key 없이 https로 띄우면 브라우저가 인증서를 믿지 않아 service worker가 등록되지 않아요.\n'
			);
		}
		await ask(
			'준비되면 엔터 — 버전 B를 빌드해 바꿔 띄웁니다(A는 빌드가 끝날 때까지 그대로 떠 있어요). '
		);
		build('B');
		const b = snapshot('B');
		stopServer();
		await serve(b);
	}
	console.log(`
버전 B로 바뀌었어요.

3. 열어 둔 탭에서 다른 화면으로 이동해 보세요. 브라우저가 새 worker를 받아 설치를 마치면(몇 초) 안내 없이
   바로 넘겨받고, 그다음 화면 이동이 한 번 전체 새로 고침이 되며 B로 바뀌어요(설정 메뉴 맨 아래 버전).
   새 창이나 F5도 바로 B예요. 흰 화면이 나오면 Console 기록과 Network(빨간 줄)를 캡처해 주세요.
   보호 장치가 다시 새로 고치면 Console에 "[SCLS 새 버전]"으로 시작하는 경고가 남아요.
`);
	await ask('끝나면 엔터 — 서버를 멈춥니다. ');
}

process.on('SIGINT', () => {
	stopServer();
	process.exit(130);
});

main()
	.catch((error) => {
		console.error(error instanceof Error ? error.message : error);
		process.exitCode = 1;
	})
	.finally(() => {
		stopServer();
		rl.close();
	});
