# SCLS Onstage

SCLS(Subculture Link Stage)의 사용자 공개 웹. [SCLS 공개 API](../../docs/plan/08-api-and-ics.md)만 소비하며, 내부 DB나 Private `scls-platform`에는 직접 접근하지 않는다(전체 아키텍처는 [docs/plan/03-architecture-and-domain.md §3.2.1](../../docs/plan/03-architecture-and-domain.md#321-repository-구조-확정) 참고). Phase 1 범위는 메인 페이지, 행사 목록(시리즈별 묶음)·시리즈 상세와 연혁, 행사 일정 목록(회차)·필터·검색·상세와 ICS 구독 링크이며, 사용자 제보/수정 요청 같은 이후 기능은 아직 없다([docs/plan/02-users-and-scope.md §2.2.1](../../docs/plan/02-users-and-scope.md#221-core-mvp-기능-phase-1)). 목록의 검색어(`q`)와 태그 그룹별 조건(같은 그룹 "또는", 그룹 사이 "그리고")은 공개 API가 지원해야 동작한다([docs/plan/08-api-and-ics.md §8.2](../../docs/plan/08-api-and-ics.md#82-공개-api-예시)) — API를 먼저 배포한 뒤 Onstage를 배포한다.

## 개발 서버 실행

```bash
pnpm install
pnpm dev
```

`.env.example`을 복사해 `.env`를 만들고 `PUBLIC_API_BASE_URL`을 실제 API 주소로 설정한다(현재는 임시 도메인). 로컬 API를 붙여 개발할 때는 `http://localhost:3000/v1`(`scls-platform`의 `pnpm dev:api`)로 바꾼다. `.env`는 저장소에 올라가지 않는다.

## 검사

```bash
pnpm check    # 타입 검사 (check:types = wrangler types 확인, check:app = svelte-check)
pnpm lint     # prettier + eslint
pnpm format   # prettier 자동 정리
pnpm test     # 단위 테스트(vitest) — 날짜·일정 상태·시리즈 묶기·API 응답 검사·service worker 캐시
pnpm build    # 운영 빌드 (Cloudflare 어댑터)
```

- `check:types`는 `.env.example`을 읽어 변수 이름만 맞춰 본다. 그래서 `.env`가 없어도 통과한다. `check:app`·`build`·`test`는 `PUBLIC_API_BASE_URL` 값이 있어야 한다(`.env` 또는 환경 변수).
- `worker-configuration.d.ts`는 wrangler가 만드는 파일이라 직접 고치거나 prettier·eslint로 정리하지 않는다(`.prettierignore`·`eslint.config.js`에서 제외). 내용을 바꿔야 하면 `pnpm gen`으로 다시 만든다.
- 저장소 루트의 `.gitattributes`가 텍스트 파일을 LF로 받게 한다. Windows에서 이 파일이 생기기 전에 받은 체크아웃이 CRLF면 prettier와 `wrangler types --check`가 실패한다 — 작업 내용이 없을 때 파일을 지우고 다시 받으면(`git rm --cached -r . && git reset --hard`) LF가 된다.
- 테스트는 서버(Cloudflare Workers)와 같은 UTC 시간대로 돈다. 날짜 계산이 실행 환경 시간대에 기대면 테스트가 잡는다.
- `pnpm build`가 만든 `.svelte-kit/cloudflare`가 남아 있으면 `pnpm check`의 `wrangler types --check`가 실패한다. 그 폴더를 지우면 통과한다. 개발 서버(`pnpm dev`)가 떠 있으면 폴더가 잠겨(Windows) 빌드가 실패하니 서버를 먼저 멈춘다.

## 구조

```text
src/
├─ params/lang.ts           로케일 URL 접두사 매처(ja, en만 — ko는 접두사 없음)
├─ lib/
│  ├─ api.ts                공개 API(/v1) 클라이언트, 응답 타입
│  ├─ i18n.ts                UI 문구 사전(ko/ja/en)과 로케일 경로 헬퍼
│  ├─ format.ts               날짜·상태·태그 코드값 → 문구 변환
│  ├─ tags.ts                태그 색인, 드롭다운 옵션, 카드 분류 칩 고르기
│  ├─ schedule.ts            카드의 다음 일정·D-day, 메인의 티켓·신청 임박 일정 계산
│  ├─ series.ts              행사 목록(시리즈)·연혁: 카드 요약·회차 상태(예정·진행 중·종료·연기·취소)·정렬
│  ├─ dates.ts               일정 시간대 기준 날짜 계산(같은 날·종일 마지막 날)
│  ├─ clock.svelte.ts        화면 공통 "지금" 시각(15분 경계·화면 복귀 때 갱신)
│  ├─ pwa.svelte.ts          service worker와 앱 연결(새 버전 반영, 데이터 저장·첫 방문 저장, 저장본 안내)
│  ├─ update-guard.ts        새 버전 새로고침 보호(흰 화면이면 1회 다시 새로 고침)·진단 스위치 약속값
│  ├─ offline-data.ts        서버 렌더 HTML에 실려 온 API 응답 꺼내기(오프라인 저장용)
│  ├─ sw/cache.ts            service worker 캐시 도우미(저장 실패해도 네트워크 응답 유지)
│  ├─ url.ts                 외부 주소를 http(s)만 링크로 만들기
│  ├─ filters.ts             행사 목록의 검색·필터 조건(URL 쿼리와 1:1)
│  ├─ event-list-load.ts     행사 일정 목록·행사 달력이 같이 쓰는 load(조건 읽기·API 호출)
│  ├─ calendar.ts            행사 달력: 달 이동, 주 칸, 행사 현지 날짜 범위, 주마다 가로 막대 배치·+N
│  ├─ components/            Header, SettingsMenu(언어·화면 모드), Footer, EventCard, SeriesCard,
│                            EditionPhaseBadge(회차 상태),
│                            FilterBar(휴대폰에서는 아래에서 올라오는 시트), CountryBadge(국기),
│                            PromotedEvents(광고 자리), UpcomingSchedules, OfflineNotice,
│                            UpdateNotice, status/(StatusIcon·UptimeBars·IncidentCard)
│  └─ status/                상태 페이지: 공개 데이터·요약 API 모양·Access 확인·관리 폼·본문 서식(*.server.ts는 서버 전용)
│  ├─ venue-map/            행사장 지도: 응답 타입·검사, 도형·이동/확대 계산, 부스 검색, 글자 줄임, 개발용 가짜 지도(fixtures)
├─ service-worker.ts          오프라인 보기(본 페이지·API 응답 저장, 앱 껍데기) — SvelteKit이 자동 등록
├─ hooks.client.ts            브라우저 load 오류에 API 실패 코드를 실어 오류 화면에 넘김
└─ routes/
   ├─ app-shell/             오프라인용 앱 껍데기(ssr = false — 직접 열면 메인으로)
   ├─ status/admin/          상태 관리(장애·공지, Access로 보호, 한국어만)
   ├─ api/status/summary/    상태 요약 JSON(Backstage 홈용, CORS *)
   ├─ api/status/manage/     서버 간 상태 관리 API(SCLS API만 부름, 비밀키)
   └─ [[lang=lang]]/         status(서비스 상태), 메인(/), series(행사 목록 — 시리즈), series/[slug](시리즈 상세·연혁),
                             events(행사 일정 목록+검색+필터), calendar/[[month]](행사 달력 — 같은 필터, /calendar/2026-12), events/[slug](상세), events/[slug]/map(행사장 지도), +error,
                             manifest.webmanifest(언어별 설치 정보)
static/icons/                 앱 아이콘(임시 — 디자인 확정 전)
migrations/                   상태 페이지 D1 스키마(*.sql)
packages/status-core/         상태 페이지 공통 로직(판정·가동률·D1) — Onstage와 체커가 같이 쓴다
workers/status-checker/       상태 체커 Worker(cron 1분, 따로 배포)
scripts/status-*.mjs          상태 페이지 가짜 데이터(status:seed)·설정값 넣기(status:config)
```

## 휴대폰·PWA

- 휴대폰 폭(약 360~430px)에서 가로 스크롤이 없고, 누르는 곳은 40px 이상, 입력칸 글자는 16px 이상(아이폰 확대 방지)으로 둔다. 넓은 화면 크기는 `sm:` 이상에서 따로 준다.
- 홈 화면에 설치할 수 있다(언어별 매니페스트, 아이콘은 임시). 한 번 본 페이지는 통신이 끊겨도 다시 열린다 — 동작은 `src/service-worker.ts` 위 주석 참고. 저장본을 보여줄 때는(오프라인, API만 실패, 4초 넘게 느림) 헤더 아래에 "저장본·마지막 확인 시각"을 띄운다. 14일 넘은 저장본은 쓰지 않는다.
- 새로 배포하면 새 service worker는 설치를 마치는 대로 **바로 넘겨받는다**(안내 배너 없음, 2026-12-21). 새 창·F5는 곧바로 새 버전이다. 이미 열려 있던 탭은 보던 화면을 그대로 두고, 다음 화면 이동 때 그 주소를 한 번 전체 새로 고쳐 새 버전이 된다(뒤로 가기는 제외). 그동안 그 탭이 아직 받지 않은 화면 파일은 worker가 남겨 둔 **바로 앞 버전 하나**의 앱 파일 캐시에서 꺼내 준다(`src/lib/sw/versions.ts`). API 저장본은 버전과 상관없이 하나라 새 버전으로 넘어가도 오프라인 보기가 이어진다. 페이지 HTML 저장본은 버전별이라 넘어갈 때 지운다(오프라인이면 앱 껍데기 + API 저장본으로 그린다). 서버는 HTML에 앱 버전(`x-scls-version`)을 붙이고, worker는 다른 버전의 HTML을 저장하지 않는다.
- 앱 버전은 `YYMMDD.채널.순번`(예 `261221.BETA.1`)이다. 빌드할 때 `vite.config.ts`가 git으로 한 번 만들어 `kit.version.name`에 넣고, 설정 메뉴 맨 아래·`x-scls-version`·service worker 캐시 이름이 모두 이 값을 쓴다. 날짜는 빌드한 커밋의 날짜(한국 시간), 순번은 그날 그 브랜치의 몇 번째 커밋인지(첫 부모만 셈 — 브랜치마다 따로)다. 규칙은 `src/lib/version.ts`. `SCLS_VERSION` 환경 변수로 값을 직접 줄 수 있다(새 버전 재현 도구가 씀). 채널은 Cloudflare 빌드의 `WORKERS_CI_BRANCH`로 정한다.

  | 빌드                     | 채널                                                       |
  | ------------------------ | ---------------------------------------------------------- |
  | `main` 브랜치 배포       | `MAIN_CHANNEL` — 오픈베타 동안 `BETA`, 정식 출시 뒤 `LIVE` |
  | `beta` 브랜치 배포       | `BETA`(BETA 전용 배포를 따로 둘 때 — 아직 브랜치 없음)     |
  | 그 밖의 브랜치(미리보기) | `DEV`                                                      |
  | 이 PC 빌드               | `LOCAL`                                                    |
  - **정식 출시 때(main을 LIVE로):** `src/lib/version.ts`의 `export const MAIN_CHANNEL: 'LIVE' | 'BETA' = 'BETA';`를 `= 'LIVE';`로 한 줄 바꿔 main에 올린다. 그다음 main 배포부터 `…LIVE.n`이다. `src/lib/version.test.ts`의 `expect(MAIN_CHANNEL).toBe('BETA')`와 그 테스트 이름도 같이 `LIVE`로 고친다(일부러 걸리게 둔 확인).
  - **beta 브랜치를 쓸 때:** 코드는 이미 `beta` 브랜치 배포를 `BETA`로 표시한다(이름은 `BETA_BRANCH`). Workers Builds는 운영 브랜치(main)만 운영 주소에 배포하고, 다른 브랜치는 미리보기 명령(`wrangler preview`/`versions upload`)으로 미리보기 주소에만 올린다. 그래서 ① 미리보기 주소를 베타 주소로 쓰려면 `beta` 브랜치를 만들어 푸시하고 Cloudflare 대시보드의 미리보기(non-production) 브랜치 빌드가 켜져 있는지만 본다. ② 고정된 베타 주소(별도 Worker)가 필요하면 Cloudflare에서 Worker를 하나 더 만들어 같은 저장소를 연결하고 운영 브랜치를 `beta`로 정한다 — 이때 Worker 이름이 `wrangler.jsonc`의 `name`과 달라 빌드·배포 명령에서 이름을 맞추는 설정(예: wrangler 환경 추가)이 따로 필요하고, 상태 페이지 D1·Access 값도 그 Worker에 맞는지 확인한다.

- 오프라인 저장은 데이터(API 응답) 중심이다. 화면 안 이동은 브라우저가 부른 API 응답을 worker가 저장하고, 서버에서 그린 페이지는 HTML에 실려 온 API 응답을 앱이 worker에 넘긴다(추가 요청 없음). 저장된 HTML이 없는 주소를 오프라인에서 열면 worker가 앱 껍데기(`/app-shell`)를 주고 앱이 API 저장본으로 그린다. 그래서 앱 파일 주소는 절대 경로(`paths.relative = false`)다.
- 첫 방문한 페이지는 worker가 처음 페이지를 맡을 때 그 데이터를 저장하고, 그 언어의 시작 화면 데이터도 미리 받아 둔다.
- 개발 서버(`pnpm dev`)에서도 service worker가 등록된다. 이상하면 브라우저 개발자 도구 → Application → Service workers에서 해제한다.
- 오프라인 시험은 운영 빌드로 한다(`pnpm build` 뒤 `pnpm preview`). Windows에서는 `pnpm preview`를 띄운 채 다시 빌드하면 `.svelte-kit/cloudflare`가 잠겨 지난 빌드가 그대로 나간다 — 미리보기를 멈추고 빌드한다. 페이지를 몇 개 본 뒤 서버를 끄고 다시 연다(개발자 도구로 할 때는 Network의 Offline이 아니라 Application → Service workers의 Offline을 켠다 — Network 쪽은 service worker의 요청까지 막지 못할 수 있다).

## 행사장 지도 (`/events/{slug}/map`)

공식 배치도를 밑그림으로 SCLS가 그린 2D 지도(설계: [docs/plan/02-users-and-scope.md §2.2.4](../../docs/plan/02-users-and-scope.md#224-후기-확장-기능), [행사장 지도 검토 기록](../../docs/devlog/future-feature-discussions.md#record-5)).

- 데이터: `GET /v1/events/{slug}/venue-map`(상태·도형·부스, 좌표는 SVG와 같고 1 = 1m). 행사 상세 응답의 `venueMap`(상태·갱신 시각, 없으면 null)으로 상세에 '행사장 지도' 칸을 띄우고, 지도 본문은 지도 페이지에서만 받는다. 지도가 그려져 있으면 상세를 연 뒤 지도 데이터를 미리 받아 service worker가 저장한다(오프라인).
- 상태: `NOT_PUBLISHED`(공식 배치도 미공개) · `DRAWING`(SCLS 작업 중, 공식 배치도 링크) · `READY`(지도) · `UPDATING`(기존 지도 + 새 공식 배치도 링크). 그린 지도에는 늘 "공식 배치도 기준 · 비공식"·기준 날짜·출처 링크를 붙인다. 공식 배치도 이미지는 API가 `imageUrl`을 줄 때만 원본 주소로 띄운다(CSP `img-src`에 `https:`).
- 화면: 끌어서 이동, 두 손가락·휠·버튼으로 확대, 방향키·+/−·0, 부스를 누르면 카드(번호·이름·구역·공식 페이지), 번호·이름 검색(하이픈·전각 무시), 같은 내용의 목록 보기(구역별, 시설 포함).
- 날짜 전환: 부스의 `dayEntries`(날짜별 이름, `[{ date, name }]`)가 하나라도 채워진 배치도에서만 나온다. 날짜는 행사 기간에서 만들고, 처음은 오늘(행사 현지 날짜, 기간 밖이면 첫날). 빈 배열이거나 칸이 없으면 늘 `name`을 쓰고, 고른 날짜가 없는 부스는 그날 참가하지 않는 것으로 보인다(`src/lib/venue-map/days.ts`).
- 가짜 데이터로 보기(개발 서버만): 행사 상세나 지도 주소 끝에 `?mapDemo=ready`(`not-published`·`drawing`·`updating`). 운영 빌드에서는 이 분기가 빠진다. `src/lib/venue-map/api-example.response.ko.json`은 scls-platform이 만든 실제 예시 응답이고 계약 테스트에 쓴다.

## 새 버전 재현·진단

새 버전 안내의 "새로 고침" 뒤 흰 화면 제보(2026-12-01, [작업 로그](../../docs/devlog/2026-12.md)) 때문에 둔 도구다. 안내 배너는 2026-12-21에 없앴고, 지금은 지난 버전 탭이 화면 이동 때 새 버전으로 새로 고치는 길을 지킨다.

- 자동 복구: 새 버전으로 새로 고친 화면이 앱 파일을 못 읽거나 8초 안에 시작하지 못하면(화면이 비어도) **한 번만** 다시 새로 고친다. 그때 콘솔에 `[SCLS 새 버전]`으로 시작하는 경고와 원인 기록(단계·오류, 주소는 경로만)이 남는다. 개발자 도구 Console의 "Preserve log"(로그 유지)를 켜 두면 새로고침 전 기록도 남는다.
- 진단 스위치(운영에서도 됨): 주소 끝에 `?debug=update`를 붙여 연다 → 이 탭에서 진단이 켜지고, 그렇게 연 화면은 새 버전이 온 것처럼 다음 화면 이동을 실제 새로고침 길(`navigation`)로 보낸다. Console에 worker 버전·새로고침 경로·시작 결과가 `[SCLS 새 버전]`으로 남는다. 끄려면 `?debug=off` 또는 탭을 닫는다. 다른 사용자에게는 영향이 없다.
- 재현 도구(진짜 새 버전으로 바꿈):

  | 하고 싶은 것            | 명령                                                              | 열 주소                                           |
  | ----------------------- | ----------------------------------------------------------------- | ------------------------------------------------- |
  | 이 PC에서               | `pnpm repro:update`                                               | `http://127.0.0.1:4173`                           |
  | 이 PC에서 https로       | `pnpm repro:update -- --https --cert <인증서.pem> --key <키.pem>` | `https://127.0.0.1:4173`                          |
  | AdGuard·확장까지 그대로 | `pnpm repro:update -- --remote`                                   | 출력에 나오는 `https://update-repro-…workers.dev` |
  1. 명령을 실행하면 버전 A를 빌드해 띄운다. 평소 크롬으로 주소를 열고 화면을 1~2개 둘러본다.
  2. 터미널에서 엔터 → 버전 B를 다시 빌드해(앱 버전 `YYMMDD.LOCAL.<시각>`·파일 이름이 바뀜) 바꿔 띄운다.
  3. 열어 둔 탭에서 화면을 이동한다. 새 worker가 설치를 마치면(몇 초) 그다음 화면 이동이 한 번 전체 새로 고침이 되며 B가 된다(설정 메뉴 맨 아래 버전). 새 창·F5도 바로 B다.
  4. 흰 화면이면 Console·Network(빨간 줄)를 캡처한다. 끝나면 터미널에서 엔터(서버 멈춤).

- 한계: AdGuard는 보통 `localhost`를 걸러내지 않아서 이 PC 모드로는 AdGuard 영향이 안 겹칠 수 있다. https 이 PC 모드는 브라우저가 믿는 인증서(예: mkcert)가 있어야 service worker가 등록된다(인증서 없이 `--https`만 주면 등록 안 됨). AdGuard까지 재현하려면 `--remote`가 가장 가깝다 — `wrangler login`이 필요하고, 운영 주소가 아닌 미리보기 버전으로만 올라간다(운영 트래픽은 그대로).
- 빌드는 `.repro-update/`에 복사해 띄운다(git에 안 올라감). A를 띄운 채 B를 빌드하므로 Windows 폴더 잠김 문제가 없다.

## 서비스 상태 페이지 (`/status`)

구조·판정 규칙·요약 API 계약·**오너 할 일(D1·Access·체커 배포)**은 [docs/ops/status-page-setup.md](../../docs/ops/status-page-setup.md). 여기는 개발 메모만 둔다.

- 다른 페이지와 달리 공개 API를 부르지 않고 **이 사이트의 D1(`DB`)만** 읽는다. D1 칸이 없으면(오너가 만들기 전) "준비하고 있어요"를 보여 주고 배포는 그대로 된다 — 그래서 운영 D1 칸은 `wrangler.jsonc`에 없고 `// STATUS_D1` 자리 표시만 있다(`pnpm status:config d1 <id>`가 채운다). 로컬 D1은 `env.local`에만 있고 `pnpm dev`(vite.config.ts의 `platformProxy.environment`)·`pnpm preview`가 그것을 쓴다.
- 공통 로직은 `packages/status-core`(판정·단계·가동률·D1 읽기쓰기, 테스트용 node:sqlite D1 흉내), 체커는 `workers/status-checker`(pnpm 워크스페이스, 따로 배포). 스키마는 `migrations/`. 둘 다 `pnpm check`·`pnpm test`에 들어 있다.
- `/status/admin`은 `hooks.server.ts`가 Cloudflare Access 토큰을 확인한다(`$lib/status/admin-guard.server.ts`). `pnpm dev`에서만 건너뛴다(dev@localhost). `pnpm preview`는 운영 빌드라 AUD가 비어 있으면 503이다. 관리 화면은 한국어로만 둔다.
- 평소 장애·공지 관리는 Backstage → SCLS API → 서버 간 관리 API `/api/status/manage/*`(`$lib/status/manage.server.ts`, `STATUS_ADMIN_SECRET` Bearer, CORS 없음)로 한다. `/status/admin`은 비상용이다. 둘은 같은 입력 검사(`$lib/status/admin-forms.ts` — 폼·JSON 공통)와 같은 D1 함수를 쓴다. 비밀키 타입은 `.env.example`의 키로 만든다(값은 비워 둠, 로컬 시험은 `.env`에).
- `/status`·`/status/admin`·`/api/status/*`는 service worker가 저장하지 않는다(지난 상태를 지금처럼 보여 주지 않게).
- 공개 데이터는 같은 Worker 안에서 15초 재사용한다. 관리 페이지에서 바꾸면 바로 비운다. 장애·공지 본문은 짧은 서식만 된다(`$lib/status/rich-text.ts` — HTML은 글자 그대로).

| 하고 싶은 것                | 명령                                                                            |
| --------------------------- | ------------------------------------------------------------------------------- |
| 로컬 D1에 표 만들기         | `pnpm status:migrate`                                                           |
| 가짜 데이터                 | `pnpm status:seed normal` (`partial`·`major`·`stale`·`empty`)                   |
| 체커를 로컬로               | `pnpm checker:dev` 뒤 `curl "http://localhost:8788/__scheduled?cron=*+*+*+*+*"` |
| D1 id·Access AUD 넣기(오너) | `pnpm status:config d1 <id>` · `pnpm status:config aud <태그>`                  |

## 배포

Cloudflare(`adapter-cloudflare`, Workers)로 배포한다([docs/plan/10-infra-ops-security.md §10.1.2](../../docs/plan/10-infra-ops-security.md#1012-배포-구조-예시) 결정 사항). Node 전용 라이브러리 의존을 지양하고 공개 API `fetch` 위주로 유지한다. 현재 임시 도메인으로 초기 배포해 테스트 중이다.

- 앱 파일 캐시: 있는 `/_app/immutable/*` 파일은 1년 immutable(어댑터의 `_headers`), 없는 파일 404·오류는 `no-store`다. `_headers`는 상태 코드로 나눌 수 없어서, `vite.config.ts`가 어댑터가 만든 Worker를 감싸 `/_app/…` 오류 응답만 바꾼다(`src/cloudflare/app-error-cache.js`, 원래 Worker는 `.svelte-kit/cloudflare-tmp/sveltekit-worker.js`). 확인: `curl -sI <주소>/_app/immutable/chunks/NOPE123.js` → 404 + `Cache-Control: no-store`.

Cloudflare 대시보드의 Git 연결(Workers Builds)로 푸시할 때마다 자동 빌드·배포하며, 설정값은 다음과 같다.

| 칸            | 값                                                                                                                                                                                  |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 루트 디렉터리 | `apps/onstage`                                                                                                                                                                      |
| 빌드 명령     | `pnpm exec vite build` (빌드만 한다. 2026-11-23부터 `pnpm build`도 `.env` 없이 돌지만, 배포 설정은 바꾸지 않았다)                                                                   |
| 빌드 변수     | `PUBLIC_API_BASE_URL` = 공개 API 주소(`…/v1`). 빌드 때 코드에 박히므로 _런타임_ 변수가 아니라 **빌드** 변수에 넣어야 한다. 콘텐츠 보안 정책(CSP)의 `connect-src`도 이 값에서 만든다 |
| Worker 이름   | `wrangler.jsonc`의 `name`과 Cloudflare 프로젝트 이름이 같아야 한다                                                                                                                  |
| 배포 명령     | 기본값                                                                                                                                                                              |

시크릿이나 API 쪽 허용 주소 등록은 필요 없다(공개 GET만 쓴다). 보안 헤더(CSP·`X-Frame-Options`·`nosniff`·`Referrer-Policy`)는 앱이 페이지 응답에 직접 붙인다(`vite.config.ts`의 `csp`, `src/hooks.server.ts`). 글꼴·API 외의 외부 스크립트·이미지를 쓰게 되면 CSP에 그 주소를 더해야 한다. `pnpm-workspace.yaml`에는 `packages`가 있어야 한다. 없으면 오래된 pnpm에서 `pnpm install`이 실패한다.
