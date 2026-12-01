[← 작업 로그](../devlog/2026-12.md) · [인프라·운영·보안](../plan/10-infra-ops-security.md)

# 서비스 상태 페이지 — 구조와 오너 할 일

오너 결정(2026-12-02): SCLS 서버 상태를 **Onstage 공개 상태 페이지**(`/status`, ko·en·ja)로 보여 준다. 봇 사이트(HYolss) `/status`와 같은 방식이고 DB 확인도 넣는다. Backstage 홈은 요약 API로 같은 내용을 짧게 보여 준다.

## 구조

```txt
 [체커 Worker scls-status-checker (cron 1분)] ── Onstage·Backstage·API·DB 확인, 판정, 기록 ──▶ [D1 scls-status]
 [Onstage /status · /api/status/summary] ◀── D1만 읽는다 (API가 멈춰도 뜬다) ──────────────────────┘
 [Onstage /status/admin] ── Cloudflare Access + 서버에서 토큰 확인 ── 장애·공지 쓰기 ──────────────▶ [D1]
```

| 구성 요소 | 확인 주소                                 | 정상                                      | 장애                         | 판정 보류(가동률에 안 셈)      |
| --------- | ----------------------------------------- | ----------------------------------------- | ---------------------------- | ------------------------------ |
| Onstage   | `https://scls-onstage.soiv-studio.xyz/`   | 2xx·3xx (3초 넘으면 "느림")               | 그 밖의 응답, 10초 넘게 없음 | 429                            |
| Backstage | `https://scls-backstage.soiv-studio.xyz/` | 2xx·3xx (3초 넘으면 "느림")               | 그 밖의 응답, 10초 넘게 없음 | 429                            |
| API       | `https://scls-api.fly.dev/v1/health`      | 200 (3초 넘으면 "느림")                   | 그 밖의 응답, 10초 넘게 없음 | 429                            |
| DB        | `https://scls-api.fly.dev/v1/health/db`   | 200 + `status: ok` (DB 1초 넘으면 "느림") | 503 또는 `status: down`      | 응답 없음(API 쪽 문제)·404·429 |

- DB 확인 주소·응답 모양은 API 쪽이 정했다(2026-12-02): 정상 200 `{"success":true,"data":{"status":"ok","latencyMs":n}}`, 장애 503 `{"success":false,"data":{"status":"down","latencyMs":n}}`, 서버 쪽 DB 타임아웃 2초 → 체커는 5초 기다린다.
- 전체 단계: API나 DB가 장애면 "서비스 장애"(Onstage·Backstage 모두 API를 거치므로), 그 밖의 구성 요소 장애는 "일부 장애", 느림만 있으면 "일부 서비스가 느려요". 진행 중(공개) 장애가 더 나쁘면 그쪽을 따른다.
- 같은 판정이 2번 연속이면 상태를 확정한다. 장애로 바뀌면 "조사 중" 장애 **초안**(공개 안 함)이 생긴다 → `/status/admin`에서 다듬어 공개하거나 지운다. 디스코드 알림은 선택(아래 6번).
- 기록: 1분 기록 7일, 하루 요약 90일(한국 시간 날짜). 가동률은 "느림"도 가동으로 친다.
- 장애·공지 글은 한국어로만 쓴다(en·ja 페이지에 안내 한 줄).
- 코드: `apps/onstage/packages/status-core`(판정·D1), `apps/onstage/workers/status-checker`(체커), `apps/onstage/migrations/0001_status.sql`(스키마), `apps/onstage/src/lib/status`·`src/routes/[[lang=lang]]/status`·`src/routes/status/admin`·`src/routes/api/status/summary`.

### 요약 API (Backstage 홈용, 계약 v1)

`GET https://scls-onstage.soiv-studio.xyz/api/status/summary` — CORS `*`, 30초 캐시.

```json
{
  "schemaVersion": 1,
  "generatedAt": "2026-12-02T03:00:00.000Z",
  "overall": "operational | degraded | partial | major | unknown",
  "lastCheckAt": "ISO 또는 null",
  "components": [
    {
      "key": "onstage | backstage | api | db",
      "state": "ok | degraded | down | unknown",
      "responseMs": 120,
      "uptime90d": 0.9995
    }
  ],
  "activeIncidents": [
    {
      "id": 1,
      "title": "…",
      "impact": "minor | major | critical",
      "status": "investigating | identified | monitoring",
      "components": ["api"],
      "startedAt": "ISO",
      "updatedAt": "ISO"
    }
  ],
  "notices": [
    {
      "id": 1,
      "kind": "maintenance | notice",
      "title": "…",
      "startsAt": "ISO",
      "endsAt": "ISO 또는 null"
    }
  ],
  "pageUrl": "https://scls-onstage.soiv-studio.xyz/status"
}
```

D1을 연결하기 전에는 503 `{"error":"not_configured"}`, 읽기 실패는 500 `{"error":"unavailable"}`. Backstage는 CSP `connect-src`에 `https://scls-onstage.soiv-studio.xyz`를 더해야 한다. 칸은 더해질 수 있으니 모르는 칸은 무시한다.

## 오너 할 일 (한 번)

**순서를 지킨다.** D1을 만들고 표(테이블)를 만든 **뒤에** 푸시한다. 그 전에 이 브랜치가 배포돼도 사이트는 그대로 뜨고 `/status`만 "준비하고 있어요"가 보인다(D1 칸이 없으면 배포가 깨지지 않게 해 두었다 — 아래 "왜 자리 id를 쓰지 않나").

명령은 `apps/onstage` 폴더에서 한다. 처음 한 번 `pnpm exec wrangler login`(브라우저가 열리면 허용). 비밀 값은 채팅·이슈·커밋에 붙이지 않는다.

### 1. D1 만들기

Cloudflare 대시보드 → **스토리지 및 데이터베이스** → **D1 SQL 데이터베이스** → **데이터베이스 만들기**

| 칸   | 값            |
| ---- | ------------- |
| 이름 | `scls-status` |
| 위치 | 자동(그대로)  |

만든 뒤 개요 화면의 **데이터베이스 ID**(`8dd0dc70-…` 모양)를 복사한다. (명령으로 하려면 `pnpm exec wrangler d1 create scls-status`, 출력의 `database_id`)

### 2. ID 넣기

```sh
pnpm status:config d1 <복사한 데이터베이스 ID>
```

`wrangler.jsonc`(Onstage)와 `workers/status-checker/wrangler.jsonc`(체커) 두 곳에 들어가고 Env 타입(`worker-configuration.d.ts`)도 다시 만들어진다.

### 3. 표 만들기 (원격 마이그레이션)

```sh
pnpm exec wrangler d1 migrations apply DB --remote
```

"About to apply 1 migration(s)" → `y`. `0001_status.sql ✅`가 보이면 된다.

### 4. 관리 페이지 보호 (Cloudflare Access)

팀 도메인 `psquare-division.cloudflareaccess.com`은 이미 넣어 두었다. 애플리케이션만 만든다.

Zero Trust 대시보드 → **Access** → **애플리케이션** → **애플리케이션 추가** → **자체 호스팅**

| 칸                   | 값                                                     |
| -------------------- | ------------------------------------------------------ |
| 애플리케이션 이름    | `SCLS 상태 관리`                                       |
| 도메인               | `scls-onstage.soiv-studio.xyz`                         |
| 경로                 | `status/admin`                                         |
| 정책 → 작업          | 허용(Allow)                                            |
| 정책 → 포함(Include) | 이메일 → 오너 이메일 (봇 사이트 상태 관리와 같은 방식) |

저장한 뒤 그 애플리케이션 → **개요** → **애플리케이션 대상(AUD) 태그**를 복사해서:

```sh
pnpm status:config aud <복사한 AUD 태그>
```

AUD는 비밀 값이 아니다(커밋한다). Access를 거치지 않는 주소(workers.dev 등)로 들어와도 서버가 토큰을 확인해 403이다.

### 5. 커밋·푸시 (Onstage 배포)

2·4번이 바꾼 `wrangler.jsonc`, `worker-configuration.d.ts`, `workers/status-checker/wrangler.jsonc`를 커밋해 푸시한다. Cloudflare가 Onstage를 다시 배포한다(설정 바꿀 것 없음).

### 6. 체커 Worker 배포

```sh
cd workers/status-checker
pnpm run deploy        # = 자리 id 확인 후 wrangler deploy ("pnpm deploy"는 pnpm 자체 명령이라 run을 붙인다)
```

- ID를 안 넣었으면 배포 전에 "자리값(0000…)이에요"로 멈춘다 → 2번부터.
- (선택) 디스코드 알림: 알림 받을 채널 → 채널 편집 → 연동 → 웹후크 → 새 웹후크 → 웹후크 URL 복사 → `pnpm exec wrangler secret put DISCORD_WEBHOOK_URL`에 붙여 넣기. 안 넣으면 알림만 건너뛴다.
- 체커 코드를 바꾸면 이 단계만 다시 한다. Onstage 자동 배포는 체커를 배포하지 않는다.

### 7. 확인

| 확인                                                                | 이렇게 보이면 된다                              |
| ------------------------------------------------------------------- | ----------------------------------------------- |
| 대시보드 → Workers 및 Pages → `scls-status-checker` → 설정 → 트리거 | Cron `* * * * *`                                |
| 2~3분 뒤 `https://scls-onstage.soiv-studio.xyz/status`              | "마지막 확인 방금", 구성 요소 넷에 상태         |
| `https://scls-onstage.soiv-studio.xyz/api/status/summary`           | `"schemaVersion":1` JSON                        |
| `https://scls-onstage.soiv-studio.xyz/status/admin`                 | Access 로그인 뒤 "상태 관리" 화면               |
| 체커 로그 (`workers/status-checker`에서 `pnpm tail`)                | `[status-checker] onstage=ok(200) … db=ok(200)` |

### 문제가 생기면

| 보이는 것                                             | 할 것                                                                                                                                                     |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/status`가 계속 "준비하고 있어요"                    | 2번 뒤 5번(푸시)을 했는지, Cloudflare 빌드가 끝났는지                                                                                                     |
| `/status`가 "불러오지 못했어요"                       | 3번(원격 마이그레이션)을 했는지                                                                                                                           |
| "아직 확인 기록이 없어요"·"확인 기록이 잠시 끊겼어요" | 6번 체커 배포, 트리거에 Cron이 있는지                                                                                                                     |
| DB만 계속 "확인 중"                                   | API에 `/v1/health/db`가 배포됐는지(배포 전에는 404 → 판정 보류)                                                                                           |
| 사이트는 잘 열리는데 Onstage·Backstage가 계속 "장애"  | 체커 로그의 상태 코드 확인. 403이면 Cloudflare 봇 차단·WAF가 Worker 요청을 막은 것 → 그 규칙에서 User-Agent `scls-status-checker` 예외를 두거나 알려 주기 |
| `/status/admin`이 "아직 설정되지 않았습니다"(503)     | 4번 AUD를 넣고 5번 푸시                                                                                                                                   |
| `/status/admin`이 Forbidden(403)                      | Access 정책에 그 이메일이 있는지, 경로가 `status/admin`인지                                                                                               |

## 왜 자리 id를 쓰지 않나

봇 사이트 때 겪은 것: Onstage는 푸시하면 자동 배포된다.

- `database_id`에 `0000…` 같은 자리값을 넣어 두면 Cloudflare가 "없는 D1"이라며 **배포를 거절**한다.
- `database_id`를 비우면 지금 wrangler는 배포 때 D1을 **새로 만들어** 버린다(체커와 다른 D1이 된다).
- `secrets.required`에 secret을 적으면 secret을 넣기 전 배포가 실패한다. 그래서 체커의 선택 secret(`DISCORD_WEBHOOK_URL`)은 `secrets` 칸에 넣지 않았다.

그래서 Onstage `wrangler.jsonc`에는 운영 D1 칸을 아예 두지 않고 `// STATUS_D1` 자리 표시만 두었다. `pnpm status:config d1`이 그 자리에 칸을 넣는다. 로컬 개발용 D1은 `env.local`에만 있다(배포하지 않음). 체커는 오너가 손으로 배포하므로 자리 id를 두되, `pnpm run deploy`가 자리값이면 멈춘다.

참고: `wrangler.jsonc`에 `env`가 생겨서 Cloudflare 빌드 로그에 "환경을 지정하라"는 노란 경고가 한 줄 나온다. 배포에는 영향이 없다(기본 환경으로 배포).

## 로컬에서 보기 (개발)

```sh
cd apps/onstage
pnpm status:migrate                # 로컬 D1에 표 (.wrangler/state)
pnpm status:seed partial           # 가짜 데이터: normal | partial | major | stale | empty
pnpm dev                           # http://localhost:5173/status, /status/admin (dev에서만 Access 건너뜀)
pnpm checker:dev                   # (선택) 체커를 로컬로 — 다른 터미널에서 curl "http://localhost:8788/__scheduled?cron=*+*+*+*+*"
```

로컬 체커는 실제 운영 주소 넷을 한 번씩 부르고 로컬 D1에 적는다(운영 D1에는 쓰지 않는다).
