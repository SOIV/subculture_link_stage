// 행사장 지도(2D) 공개 API 응답 모양 — GET /v1/events/{slug}/venue-map (scls-platform과 함께 정한 계약 v1,
// 2026-12-02). 설계는 docs/plan/02-users-and-scope.md §2.2.4·docs/devlog/future-feature-discussions.md#record-5.
//
// 좌표계는 SVG와 같다: 원점 왼쪽 위, x 오른쪽, y 아래, 1 = 1m(소수 둘째 자리까지). bounds를 그대로 viewBox로 쓴다.

/**
 * 지도 상태.
 * - NOT_PUBLISHED: 공식 배치도가 아직 공개되지 않았다.
 * - DRAWING: 공식 배치도는 공개됐고 SCLS가 지도를 그리는 중이다.
 * - READY: 지도가 완성됐다.
 * - UPDATING: 공식 배치도가 바뀌어 다시 그리는 중이다(기존 지도는 그대로 보여 준다).
 */
export type VenueMapStatus = 'NOT_PUBLISHED' | 'DRAWING' | 'READY' | 'UPDATING';
export const VENUE_MAP_STATUSES: readonly VenueMapStatus[] = [
	'NOT_PUBLISHED',
	'DRAWING',
	'READY',
	'UPDATING'
];

export type Point = [number, number];

/** rotation은 도 단위, 사각형 중심 기준 시계 방향(SVG rotate와 같다). */
export type RectShape = {
	type: 'rect';
	x: number;
	y: number;
	width: number;
	height: number;
	rotation?: number;
};
/** 닫힌 도형(3점 이상). */
export type PolygonShape = { type: 'polygon'; points: Point[] };
export type CircleShape = { type: 'circle'; cx: number; cy: number; r: number };
/** 열린 선(2점 이상) — 벽·통로선. */
export type LineShape = { type: 'line'; points: Point[] };
export type Shape = RectShape | PolygonShape | CircleShape | LineShape;

/** 시설 종류. 앞으로 늘 수 있어서 모르는 값은 OTHER처럼 그린다. */
export type FeatureKind =
	| 'HALL'
	| 'WALL'
	| 'PILLAR'
	| 'ENTRANCE'
	| 'EXIT'
	| 'TOILET'
	| 'STAIRS'
	| 'ELEVATOR'
	| 'ESCALATOR'
	| 'INFO'
	| 'FIRST_AID'
	| 'STAGE'
	| 'AREA'
	| 'OTHER';
export const FEATURE_KINDS: readonly FeatureKind[] = [
	'HALL',
	'WALL',
	'PILLAR',
	'ENTRANCE',
	'EXIT',
	'TOILET',
	'STAIRS',
	'ELEVATOR',
	'ESCALATOR',
	'INFO',
	'FIRST_AID',
	'STAGE',
	'AREA',
	'OTHER'
];

export type VenueMapFeature = {
	id: string;
	/** 계약에 없는 새 값도 올 수 있다(string). 화면은 knownFeatureKind로 좁혀 쓴다. */
	kind: FeatureKind | (string & {});
	/** 요청 언어 이름(없으면 API가 en→ko→ja 순으로 대신 채움). null이면 화면이 종류 이름을 쓴다. */
	label: string | null;
	shape: Shape;
};

export type VenueMapBooth = {
	id: string;
	/** 회차 안에서 유일한 부스 번호(예: 'A-12'). */
	number: string;
	/** 요청 언어 이름, 없으면 원문, 둘 다 없으면 null. */
	name: string | null;
	/** 번역하지 않는 구역 표시(예: 'Hall A'). */
	area: string | null;
	/** 공식 부스·기업 페이지(http(s)). */
	url: string | null;
	shape: Shape;
};

/** 공식 배치도. imageUrl은 이용 조건이 이미지 표시를 허용한 곳만 있다(기본 null — 그때는 url 링크만). */
export type VenueMapLayout = {
	url: string;
	publishedOn: string | null;
	imageUrl: string | null;
};

export type MapRect = { x: number; y: number; width: number; height: number };

export type VenueMap = {
	status: VenueMapStatus;
	/** NOT_PUBLISHED일 때 공개 예정일(YYYY-MM-DD, 알면). */
	expectedPublishOn: string | null;
	/** DRAWING: 작업 중인 공식 배치도. READY·UPDATING: 지금 지도의 기준 배치도. */
	layout: VenueMapLayout | null;
	/** UPDATING일 때만 — 바뀐 새 공식 배치도. */
	newLayout: VenueMapLayout | null;
	updatedAt: string;
	/** READY·UPDATING에서만 값이 있다. */
	bounds: MapRect | null;
	/** 그리는 순서(장소 기본 지도 먼저, 행사별 시설 뒤). READY·UPDATING에서만 채워진다. */
	features: VenueMapFeature[];
	/** 부스 번호 순서. READY·UPDATING에서만 채워진다. */
	booths: VenueMapBooth[];
};

export function knownFeatureKind(kind: string): FeatureKind {
	return (FEATURE_KINDS as readonly string[]).includes(kind) ? (kind as FeatureKind) : 'OTHER';
}

/** 지도(도형)를 그릴 수 있는 상태인지 — READY·UPDATING. */
export function hasDrawnMap(status: VenueMapStatus | null | undefined): boolean {
	return status === 'READY' || status === 'UPDATING';
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

const isNum = (value: unknown): value is number =>
	typeof value === 'number' && Number.isFinite(value);

function isPoint(value: unknown): value is Point {
	return Array.isArray(value) && value.length === 2 && isNum(value[0]) && isNum(value[1]);
}

export function isShape(value: unknown): value is Shape {
	if (!isObject(value)) return false;
	switch (value.type) {
		case 'rect':
			return (
				isNum(value.x) &&
				isNum(value.y) &&
				isNum(value.width) &&
				isNum(value.height) &&
				value.width >= 0 &&
				value.height >= 0 &&
				(value.rotation === undefined || value.rotation === null || isNum(value.rotation))
			);
		case 'polygon':
			return Array.isArray(value.points) && value.points.length >= 3 && value.points.every(isPoint);
		case 'line':
			return Array.isArray(value.points) && value.points.length >= 2 && value.points.every(isPoint);
		case 'circle':
			return isNum(value.cx) && isNum(value.cy) && isNum(value.r) && value.r >= 0;
		default:
			return false;
	}
}

/**
 * 응답 겉모양만 확인한다. 도형 하나가 잘못됐다고 지도 전체를 버리지 않도록, 도형이 틀린 시설·부스는
 * sanitizeVenueMap이 따로 걸러 낸다.
 */
export function isVenueMap(data: unknown): data is VenueMap {
	return (
		isObject(data) &&
		typeof data.status === 'string' &&
		(VENUE_MAP_STATUSES as readonly string[]).includes(data.status) &&
		Array.isArray(data.features) &&
		Array.isArray(data.booths)
	);
}

function isLayout(value: unknown): value is VenueMapLayout {
	return isObject(value) && typeof value.url === 'string';
}

/** 그릴 수 없는 시설·부스(도형이 틀린 것), 모양이 다른 배치도·bounds를 빼고 돌려준다. */
export function sanitizeVenueMap(map: VenueMap): VenueMap {
	const bounds = map.bounds;
	return {
		...map,
		expectedPublishOn: typeof map.expectedPublishOn === 'string' ? map.expectedPublishOn : null,
		layout: isLayout(map.layout) ? normalizeLayout(map.layout) : null,
		newLayout: isLayout(map.newLayout) ? normalizeLayout(map.newLayout) : null,
		bounds:
			isObject(bounds) &&
			isNum(bounds.x) &&
			isNum(bounds.y) &&
			isNum(bounds.width) &&
			isNum(bounds.height) &&
			bounds.width > 0 &&
			bounds.height > 0
				? bounds
				: null,
		features: map.features.filter(
			(feature) => isObject(feature) && typeof feature.id === 'string' && isShape(feature.shape)
		),
		booths: map.booths.filter(
			(booth) =>
				isObject(booth) &&
				typeof booth.id === 'string' &&
				typeof booth.number === 'string' &&
				isShape(booth.shape)
		)
	};
}

function normalizeLayout(layout: VenueMapLayout): VenueMapLayout {
	return {
		url: layout.url,
		publishedOn: typeof layout.publishedOn === 'string' ? layout.publishedOn : null,
		imageUrl: typeof layout.imageUrl === 'string' ? layout.imageUrl : null
	};
}
