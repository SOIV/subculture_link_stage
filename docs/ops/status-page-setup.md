[← 작업 로그](../devlog/2026-12.md) · [인프라·운영·보안](../plan/10-infra-ops-security.md)

# 서비스 상태 페이지 — 구조와 오너 할 일

오너 결정(2026-12-02): SCLS 서버 상태를 **Onstage 공개 상태 페이지**(`/status`, ko·en·ja)로 보여 준다. 봇 사이트(HYolss) `/status`와 같은 방식이고 DB 확인도 넣는다. Backstage 홈은 요약 API로 같은 내용을 짧게 보여 준다.

오너 결정(2026-12-02, 추가): 장애·공지 관리는 **평소엔 Backstage**(운영 → 서비스 상태)에서 한다. 저장은 그대로 Onstage D1이다. 브라우저에 비밀키를 두지 않으려고 Backstage → SCLS API(스태프 로그인·권한) → Onstage 서버 간 관리 API(`STATUS_ADMIN_SECRET`) → D1 순서로 거친다. **Onstage `/status/admin`(Cloudflare Access)은 API·Backstage가 멈췄을 때 쓰는 비상용**으로 남긴다.

## 구조

```txt
 [체커 Worker scls-status-checker (cron 1분)] ── Onstage·Backstage·API·DB 확인, 판정, 기록 ──▶ [D1 scls-status]
 [Onstage /status · /api/status/summary] ◀── D1만 읽는다 (API가 멈춰도 뜬다) ──────────────────────┘
 [Backstage 운영→서비스 상태] ─▶ [SCLS API 관리자 엔드포인트] ─ Bearer STATUS_ADMIN_SECRET ─▶ [Onstage /api/status/manage] ─▶ [D1]  (평소)
 [Onstage /status/admin] ── Cloudflare Access + 서버에서 토큰 확인 ── 장애·공지 쓰기 ──────────────▶ [D1]  (비상용)
```

| 구성 요소 | 확인 주소                                 | 정상                                      | 장애                         | 판정 보류(가동률에 안 셈)      |
| --------- | ----------------------------------------- | ----------------------------------------- | ---------------------------- | ------------------------------ |
| Onstage   | `https://scls-onstage.soiv-studio.xyz/`   | 2xx·3xx (3초 넘으면 "느림")               | 그 밖의 응답, 10초 넘게 없음 | 429                            |
| Backstage | `https://scls-backstage.soiv-studio.xyz/` | 2xx·3xx (3초 넘으면 "느림")               | 그 밖의 응답, 10초 넘게 없음 | 429                            |
| API       | `https://scls-api.fly.dev/v1/health`      | 200 (3초 넘으면 "느림")                   | 그 밖의 응답, 10초 넘게 없음 | 429                            |
| DB        | `https://scls-api.fly.dev/v1/health/db`   | 200 + `status: ok` (DB 1초 넘으면 "느림") | 503 또는 `status: down`      | 응답 없음(API 쪽 문제)·404·429 |

- DB 확인 주소·응답 모양은 API 쪽이 정했다(2026-12-02): 정상 200 `{"success":true,"data":{"status":"ok","latencyMs":n}}`, 장애 503 `{"success":false,"data":{"status":"down","latencyMs":n}}`, 서버 쪽 DB 타임아웃 2초 → 체커는 5초 기다린다.
- 전체 단계: API나 DB가 장애면 "서비스 장애"(Onstage·Backstage 모두 API를 거치므로), 그 밖의 구성 요소 장애는 "일부 장애", 느림만 있으면 "일부 서비스가 느려요". 진행 중(공개) 장애가 더 나쁘면 그쪽을 따른다.
- 같은 판정이 2번 연속이면 상태를 확정한다. 장애로 바뀌면 "조사 중" 장애 **초안**(공개 안 함)이 생긴다 → Backstage(또는 비상용 `/status/admin`)에서 다듬어 공개하거나 지운다. 디스코드 알림은 선택(아래 6번).
- 기록: 1분 기록 7일, 하루 요약 90일(한국 시간 날짜). 가동률은 "느림"도 가동으로 친다.
- 장애·공지 글은 한국어로만 쓴다(en·ja 페이지에 안내 한 줄).
- 코드: `apps/onstage/packages/status-core`(판정·D1), `apps/onstage/workers/status-checker`(체커), `apps/onstage/migrations/0001_status.sql`(스키마), `apps/onstage/src/lib/status`·`src/routes/[[lang=lang]]/status`·`src/routes/status/admin`·`src/routes/api/status/summary`·`src/routes/api/status/manage`(처리 `src/lib/status/manage.server.ts`, 입력 검사는 비상용 페이지와 같은 `admin-forms.ts`).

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

### 관리 API (서버 간 전용, 계약 v1)

SCLS API만 부른다. 기준 주소 `https://scls-onstage.soiv-studio.xyz/api/status/manage`(끝에 `/` 없이 GET = 개요).

- 모든 요청에 `Authorization: Bearer <STATUS_ADMIN_SECRET>`. Onstage에 비밀키가 없거나 32자보다 짧으면 503 `not_configured`, 틀리면 401 `unauthorized`(본문 검사보다 먼저). D1이 없어도 503 `not_configured`.
- 본문은 `Content-Type: application/json`(아니면 415), 16 KB까지(413). 시각은 ISO 8601(시간대 포함). CORS 헤더 없음, 응답은 `Cache-Control: no-store`.
- 바꾸면 공개 페이지·요약 API에 바로 보인다(15초 재사용을 비운다). 입력 규칙은 비상용 페이지와 같다(제목 120자, 본문 5000자, 시작 시각은 미래 불가, 공지 끝은 시작보다 뒤, 모르는 구성 요소 키는 버림).

| 방법·경로                      | 본문                                                                                      | 응답                                                                              |
| ------------------------------ | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `GET /`                        | —                                                                                         | 200 개요: 지금 상태·구성 요소, 장애 100건(초안 포함), 공지 50건, 입력용 `options` |
| `POST /incidents`              | `title, impact, status, body`, 선택 `components[], published(기본 false=초안), startedAt` | 201 `{incident}`                                                                  |
| `PATCH /incidents/{id}`        | 보낸 칸만: `title, impact, components, startedAt, published`                              | 200 `{incident}`                                                                  |
| `POST /incidents/{id}/updates` | `status, body` — 진행 글. `status: "resolved"`가 해결                                     | 201 `{incident}`                                                                  |
| `DELETE /incidents/{id}`       | — (초안만. 공개한 것은 409 `published`)                                                   | 200 `{deleted}`                                                                   |
| `POST /notices`                | `kind, title`, 선택 `body, startsAt(기본 지금), endsAt(null=내릴 때까지)`                 | 201 `{notice}`                                                                    |
| `PATCH /notices/{id}`          | 보낸 칸만: `kind, title, body, startsAt, endsAt`                                          | 200 `{notice}`                                                                    |
| `POST /notices/{id}/end`       | — 지금 내리기 (이미 끝났으면 409 `already_ended`)                                         | 200 `{notice}`                                                                    |
| `DELETE /notices/{id}`         | —                                                                                         | 200 `{deleted}`                                                                   |

`incident` = `{id, title, components, impact, status, published, auto, startedAt, resolvedAt, createdAt, updatedAt, updates:[{id, status, body, createdAt}]}`(진행 글은 오래된 것부터), `notice` = `{id, kind, title, body, startsAt, endsAt, createdAt, active}`. 그 밖의 오류: 400 `invalid_json` / `invalid_body`(+`issues`: 화면에 그대로 보여도 되는 한국어 문장), 404 `not_found`, 405 `method_not_allowed`, 500 `unavailable`.

## 오너 할 일 (한 번)

> 진행(2026-12-02): 1~3번 완료 — D1 `scls-status`(`12998e90-ef11-41ca-b10e-196e8aebf4ba`)를 오너가 만들었고, id 넣기와 원격 마이그레이션(표 7개·색인 3개 확인)은 작업자가 이 PC의 wrangler 로그인으로 했다. 4번 완료 — 오너가 Access 앱을 만들고 AUD(`82ea6aad…56dd`)를 `pnpm status:config aud`로 넣었다(팀 도메인 `psquare-division.cloudflareaccess.com` 확인). 남은 것은 4-2번(관리 API 비밀키)부터 — 4번 AUD는 5번 푸시 뒤에 적용된다.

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

### 4-2. 관리 API 비밀키 (Backstage에서 관리하려면)

Onstage와 SCLS API(Fly)에 **같은 비밀키**를 넣는다. 안 넣으면 Backstage 관리 화면만 "설정 안 됨"이고 공개 페이지·비상용 페이지는 그대로다.

1. 32자 이상 무작위 값을 하나 만든다: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` — 출력은 아래 두 곳에 바로 붙여 넣고 어디에도 남기지 않는다.
2. Onstage에 넣기 (`apps/onstage`에서, 넣는 즉시 적용·푸시 필요 없음):

   ```sh
   pnpm exec wrangler secret put STATUS_ADMIN_SECRET   # 1번 값 붙여 넣기
   ```

   대시보드로 하려면 Workers 및 Pages → `scls-platform-onstage` → 설정 → 변수 및 비밀 → 추가:

   | 칸   | 값                    |
   | ---- | --------------------- |
   | 유형 | 비밀(Secret)          |
   | 이름 | `STATUS_ADMIN_SECRET` |
   | 값   | 1번 값                |

3. SCLS API(Fly)에 넣기 — 터미널에서(이 명령은 API를 다시 배포한다):
   ```sh
   flyctl secrets set -a scls-api STATUS_ADMIN_URL=https://scls-onstage.soiv-studio.xyz/api/status/manage STATUS_ADMIN_SECRET=<1번과 같은 값>
   ```
4. Backstage 왼쪽 메뉴 **운영 → 서비스 상태**를 열어 현재 상태가 보이면 끝.
   - "설정 안 됨" → 3번 Fly secret이 빠졌다(또는 2번 Onstage secret이 없다).
   - "비밀키를 거절" → 두 곳의 값이 다르다. 같은 값으로 2·3번을 다시 한다.

값을 바꿀 때는 두 곳을 함께 바꾼다.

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

| 확인                                                                | 이렇게 보이면 된다                                |
| ------------------------------------------------------------------- | ------------------------------------------------- |
| 대시보드 → Workers 및 Pages → `scls-status-checker` → 설정 → 트리거 | Cron `* * * * *`                                  |
| 2~3분 뒤 `https://scls-onstage.soiv-studio.xyz/status`              | "마지막 확인 방금", 구성 요소 넷에 상태           |
| `https://scls-onstage.soiv-studio.xyz/api/status/summary`           | `"schemaVersion":1` JSON                          |
| `https://scls-onstage.soiv-studio.xyz/status/admin`                 | Access 로그인 뒤 "상태 관리 · 비상용" 화면        |
| Backstage → 운영 → 서비스 상태                                      | 장애·공지 목록, 만든 장애가 `/status`에 바로 보임 |
| 체커 로그 (`workers/status-checker`에서 `pnpm tail`)                | `[status-checker] onstage=ok(200) … db=ok(200)`   |

### 문제가 생기면

| 보이는 것                                             | 할 것                                                                                                                                                     |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/status`가 계속 "준비하고 있어요"                    | 2번 뒤 5번(푸시)을 했는지, Cloudflare 빌드가 끝났는지                                                                                                     |
| `/status`가 "불러오지 못했어요"                       | 3번(원격 마이그레이션)을 했는지                                                                                                                           |
| "아직 확인 기록이 없어요"·"확인 기록이 잠시 끊겼어요" | 6번 체커 배포, 트리거에 Cron이 있는지                                                                                                                     |
| DB만 계속 "확인 중"                                   | API에 `/v1/health/db`가 배포됐는지(배포 전에는 404 → 판정 보류)                                                                                           |
| 사이트는 잘 열리는데 Onstage·Backstage가 계속 "장애"  | 체커 로그의 상태 코드 확인. 403이면 Cloudflare 봇 차단·WAF가 Worker 요청을 막은 것 → 그 규칙에서 User-Agent `scls-status-checker` 예외를 두거나 알려 주기 |
| `/status/admin`이 "아직 설정되지 않았습니다"(503)     | 4번 AUD를 넣고 5번 푸시                                                                                                                                   |
| Backstage 서비스 상태가 "설정 안 됨"                  | 4-2번 3단계 Fly secret(또는 2단계 Onstage secret)                                                                                                         |
| Backstage 서비스 상태가 "비밀키를 거절"               | 두 곳의 `STATUS_ADMIN_SECRET`이 같은지 — 같은 값으로 4-2번 2·3단계 다시                                                                                   |
| Backstage 서비스 상태가 Onstage 응답 없음             | 비상용 `/status/admin`으로 관리하고, Onstage 배포·D1 상태 확인                                                                                            |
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
# (선택) 관리 API: .env에 STATUS_ADMIN_SECRET=<32자 이상 아무 값> 뒤
#   curl -H "Authorization: Bearer <값>" http://localhost:5173/api/status/manage
pnpm checker:dev                   # (선택) 체커를 로컬로 — 다른 터미널에서 curl "http://localhost:8788/__scheduled?cron=*+*+*+*+*"
```

로컬 체커는 실제 운영 주소 넷을 한 번씩 부르고 로컬 D1에 적는다(운영 D1에는 쓰지 않는다).
