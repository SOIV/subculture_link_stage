// 앱 버전 값(YYMMDD.채널.순번, 예 261221.BETA.1)의 규칙. 오너 결정(2026-12-21, Orca 아이템 17).
//
// - 값은 빌드할 때 한 번 만든다(vite.config.ts가 git 정보로 만들어 kit.version.name에 넣는다). 화면(설정 메뉴
//   맨 아래)·HTML 응답의 x-scls-version(src/hooks.server.ts)·service worker 캐시 이름(src/service-worker.ts)이
//   모두 SvelteKit의 같은 version을 쓴다.
// - YYMMDD: 빌드한 커밋의 날짜(한국 시간). 같은 커밋을 다시 빌드해도 값이 같다.
// - 채널: main 브랜치 배포는 MAIN_CHANNEL(오픈베타 동안 BETA, 정식 출시 때 LIVE — 아래 한 줄만 바꾼다),
//   beta 브랜치 배포는 BETA(나중에 BETA 전용 배포를 따로 둘 때), 그 밖의 브랜치(Cloudflare 미리보기 배포)는
//   DEV, Cloudflare 밖(이 컴퓨터)의 빌드는 LOCAL.
// - 순번: 그날 그 브랜치의 몇 번째 커밋인지(첫 부모만 따라 센다 — PR 병합 커밋 하나가 1). 배포 횟수는 git에
//   남지 않아서 커밋으로 센다. 한 번에 여러 커밋을 푸시하면 번호가 건너뛸 수 있지만 줄어들거나 겹치지 않는다.
// 이 파일은 브라우저에도 실리므로 node 전용 기능을 쓰지 않는다(git은 vite.config.ts에서 부른다).

export type VersionChannel = 'LIVE' | 'BETA' | 'DEV' | 'LOCAL';

/**
 * main 브랜치 배포의 채널. 지금은 오픈베타라 BETA다. 정식 출시 때 이 값만 'LIVE'로 바꾸면 그다음 main 배포부터
 * 261221.LIVE.1처럼 표시된다(오너 결정 2026-12-21). 다른 곳은 손댈 필요가 없다.
 */
export const MAIN_CHANNEL: 'LIVE' | 'BETA' = 'BETA';
/** 운영 배포 브랜치(Cloudflare Workers Builds의 production branch). */
export const MAIN_BRANCH = 'main';
/** BETA 전용 배포 브랜치(아직 없음 — 만들면 이 브랜치 배포가 BETA로 표시된다). */
export const BETA_BRANCH = 'beta';
/** 날짜를 정하는 시간대. 오너·운영 기준이 한국이다. */
export const VERSION_TIME_ZONE = 'Asia/Seoul';

const VERSION_PATTERN = /^(\d{2})(\d{2})(\d{2})\.(LIVE|BETA|DEV|LOCAL)\.(\d+)$/;

/**
 * 빌드 환경의 브랜치로 채널을 정한다. Cloudflare Workers Builds는 WORKERS_CI=1과 WORKERS_CI_BRANCH(푸시한
 * 브랜치)를 넣어 준다. 그 밖(이 컴퓨터)의 빌드는 LOCAL이다. mainChannel은 테스트에서 정식 출시 뒤를 볼 때만 준다.
 */
export function versionChannel(
	env: Record<string, string | undefined>,
	mainChannel: 'LIVE' | 'BETA' = MAIN_CHANNEL
): VersionChannel {
	if (env.WORKERS_CI !== '1') return 'LOCAL';
	if (env.WORKERS_CI_BRANCH === MAIN_BRANCH) return mainChannel;
	if (env.WORKERS_CI_BRANCH === BETA_BRANCH) return 'BETA';
	return 'DEV';
}

/** 시각의 날짜(VERSION_TIME_ZONE)를 YYYY-MM-DD로. */
export function versionDay(at: Date): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone: VERSION_TIME_ZONE,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(at);
}

/**
 * 커밋 시각들(최근 것부터, 첫 번째가 빌드한 커밋)로 그날 순번을 센다. 빌드한 커밋과 같은 날인 커밋이
 * 이어지는 동안 센다(날짜가 바뀌면 멈춘다 — 커밋 시각이 뒤섞인 기록도 앞쪽만 본다).
 */
export function sameDaySequence(commitTimes: readonly Date[]): number {
	if (commitTimes.length === 0) return 1;
	const day = versionDay(commitTimes[0]);
	let count = 0;
	for (const time of commitTimes) {
		if (versionDay(time) !== day) break;
		count += 1;
	}
	return count;
}

export function formatVersion(day: string, channel: VersionChannel, sequence: number): string {
	const [year, month, date] = day.split('-');
	return `${year.slice(2)}${month}${date}.${channel}.${Math.max(1, Math.trunc(sequence))}`;
}

export type ParsedVersion = {
	/** YYYY-MM-DD */
	day: string;
	channel: VersionChannel;
	sequence: number;
};

/** 버전 값을 나눈다. 규칙과 다른 값(직접 넣은 SCLS_VERSION 등)이면 null. */
export function parseVersion(version: string): ParsedVersion | null {
	const match = VERSION_PATTERN.exec(version);
	if (!match) return null;
	const [, yy, mm, dd, channel, sequence] = match;
	return {
		day: `20${yy}-${mm}-${dd}`,
		channel: channel as VersionChannel,
		sequence: Number(sequence)
	};
}
