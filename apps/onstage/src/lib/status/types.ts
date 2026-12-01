/** 공개 상태 데이터의 모양 (브라우저에서도 쓰는 타입만 — 만드는 코드는 public.server.ts) */
import type {
	ComponentKey,
	ComponentState,
	DayLevel,
	Incident,
	IncidentImpact,
	IncidentStatus,
	Level,
	Notice,
	NoticeKind
} from 'status-core';

export type PublicDay = {
	day: string;
	level: DayLevel;
	/** 그날 확인한 분 수 (0 = 기록 없음) */
	total: number;
	degraded: number;
	down: number;
};

export type PublicComponent = {
	key: ComponentKey;
	state: ComponentState;
	/** 마지막 확인의 응답 시간(ms). db는 DB 응답 시간 */
	responseMs: number | null;
	/** 0~1, 기록이 없으면 null (90일) */
	uptime: number | null;
	/** 최근 30일 (좁은 화면) */
	uptimeRecent: number | null;
	days: PublicDay[];
};

export type PublicIncident = Omit<Incident, 'published' | 'auto' | 'updates' | 'createdAt'> & {
	updates: { id: number; status: Incident['status']; html: string; createdAt: number }[];
};

export type PublicNotice = Omit<Notice, 'body' | 'createdAt'> & { html: string };

export type PublicStatus = {
	generatedAt: number;
	overall: Level;
	/** 체커가 마지막으로 돈 시각 */
	lastCheckAt: number | null;
	/** 체커가 최근(3분 안)에 돌았는지 */
	checkerFresh: boolean;
	components: PublicComponent[];
	notices: PublicNotice[];
	activeIncidents: PublicIncident[];
	pastIncidents: PublicIncident[];
};

/**
 * `GET /api/status/summary` 응답(계약 v1 — Backstage 홈이 읽는다).
 * 칸을 더하는 것은 버전 그대로, 모양이 깨지게 바뀔 때만 schemaVersion을 올린다. 시각은 ISO 8601.
 */
export type StatusSummary = {
	schemaVersion: 1;
	generatedAt: string;
	overall: Level;
	lastCheckAt: string | null;
	components: {
		key: ComponentKey;
		state: ComponentState;
		responseMs: number | null;
		uptime90d: number | null;
	}[];
	activeIncidents: {
		id: number;
		title: string;
		impact: IncidentImpact;
		status: Exclude<IncidentStatus, 'resolved'>;
		components: ComponentKey[];
		startedAt: string;
		updatedAt: string;
	}[];
	notices: {
		id: number;
		kind: NoticeKind;
		title: string;
		startsAt: string;
		endsAt: string | null;
	}[];
	pageUrl: string;
};
