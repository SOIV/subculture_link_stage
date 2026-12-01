-- SCLS 상태 페이지 D1 스키마 (Onstage /status + 체커 Worker)
-- 적용: pnpm exec wrangler d1 migrations apply DB --remote   (로컬: pnpm status:migrate)
-- 시각은 모두 Unix ms(INTEGER), 날짜는 한국 시간 'YYYY-MM-DD'.
-- 구성 요소 키: onstage | backstage | api | db (packages/status-core/src/components.ts)

-- 체커가 한 번 돈 기록 (1분에 한 행). 같은 분에 두 번 돌면 두 번째는 여기서 걸러진다.
CREATE TABLE status_runs (
	minute INTEGER PRIMARY KEY,        -- floor(checked_at / 60000)
	checked_at INTEGER NOT NULL
);

-- 구성 요소별 1분 확인 기록 (7일 보관, 체커가 지움)
CREATE TABLE status_checks (
	minute INTEGER NOT NULL,
	component TEXT NOT NULL,
	checked_at INTEGER NOT NULL,
	state TEXT NOT NULL CHECK (state IN ('ok', 'degraded', 'down', 'unknown')),
	http_status INTEGER,               -- null = 응답 없음(타임아웃·네트워크)
	response_ms INTEGER,               -- db는 API가 알려 준 DB 응답 시간(latencyMs)
	PRIMARY KEY (minute, component)
);

-- 하루 요약 — 구성 요소별 분 수 (90일 보관). unknown(판정 보류)은 세지 않는다.
CREATE TABLE status_daily (
	day TEXT NOT NULL,
	component TEXT NOT NULL,
	total INTEGER NOT NULL DEFAULT 0,
	up INTEGER NOT NULL DEFAULT 0,
	degraded INTEGER NOT NULL DEFAULT 0,
	down INTEGER NOT NULL DEFAULT 0,
	response_ms_sum INTEGER NOT NULL DEFAULT 0,  -- 평균 응답 시간 = sum / count
	response_count INTEGER NOT NULL DEFAULT 0,
	PRIMARY KEY (day, component)
);

-- 체커가 확정한 전체 상태 (한 행) — 바뀔 때만 알림·초안
CREATE TABLE status_monitor (
	id INTEGER PRIMARY KEY CHECK (id = 1),
	state TEXT NOT NULL,               -- up|degraded|down
	since INTEGER NOT NULL,
	pending_state TEXT,
	pending_count INTEGER NOT NULL DEFAULT 0,
	draft_incident_id INTEGER          -- 자동으로 만든 초안 (회복하면 비움)
);

-- 장애(인시던트)
CREATE TABLE incidents (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	title TEXT NOT NULL,
	components TEXT NOT NULL DEFAULT '[]',   -- 영향 구성 요소 키 JSON 배열 (예: ["api","db"])
	impact TEXT NOT NULL CHECK (impact IN ('minor', 'major', 'critical')),
	status TEXT NOT NULL CHECK (status IN ('investigating', 'identified', 'monitoring', 'resolved')),
	published INTEGER NOT NULL DEFAULT 0,    -- 0 = 초안(공개 안 함)
	auto INTEGER NOT NULL DEFAULT 0,         -- 1 = 체커가 만든 초안
	started_at INTEGER NOT NULL,
	resolved_at INTEGER,
	created_at INTEGER NOT NULL,
	updated_at INTEGER NOT NULL
);
CREATE INDEX incidents_public ON incidents (published, started_at DESC);

CREATE TABLE incident_updates (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	incident_id INTEGER NOT NULL REFERENCES incidents (id) ON DELETE CASCADE,
	status TEXT NOT NULL CHECK (status IN ('investigating', 'identified', 'monitoring', 'resolved')),
	body TEXT NOT NULL,                      -- 짧은 서식 글 (src/lib/status/rich-text.ts)
	created_at INTEGER NOT NULL
);
CREATE INDEX incident_updates_incident ON incident_updates (incident_id, created_at);

-- 공지·점검 예고
CREATE TABLE notices (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	kind TEXT NOT NULL CHECK (kind IN ('maintenance', 'notice')),
	title TEXT NOT NULL,
	body TEXT NOT NULL,
	starts_at INTEGER NOT NULL,              -- 표시 시작
	ends_at INTEGER,                         -- 표시 끝 (null = 내릴 때까지)
	created_at INTEGER NOT NULL
);
CREATE INDEX notices_window ON notices (starts_at, ends_at);
