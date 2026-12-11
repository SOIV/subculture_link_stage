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

/**
 * 시설 종류. 앞으로 늘 수 있어서 모르는 값은 OTHER처럼 그린다.
 * 홀 바깥 구역(2단계 계약, 2026-12-03): LOBBY = 실내 로비·앞쪽 통로, CORRIDOR = 뒤쪽 서비스 통로,
 * OUTDOOR = 건물 밖(광장·보행로). 게이트는 GATE + label('1A GATE' 등).
 * TOILET_ACCESSIBLE(2026-12-04): 장애인 화장실(휠체어 아이콘).
 * OTHER_SPACE(2026-12-03): 방문객이 쓰지 않는 방(사무실·수납고 등) — 이름 없는 회색 덩어리, 범례에 없다.
 */
export type FeatureKind =
	| 'HALL'
	| 'LOBBY'
	| 'CORRIDOR'
	| 'OUTDOOR'
	| 'WALL'
	| 'PILLAR'
	| 'ENTRANCE'
	| 'EXIT'
	| 'TOILET'
	| 'TOILET_MALE'
	| 'TOILET_FEMALE'
	| 'TOILET_UNISEX'
	| 'TOILET_ACCESSIBLE'
	| 'NURSING_ROOM'
	| 'LOCKER'
	| 'GATE'
	| 'STAIRS'
	| 'ELEVATOR'
	| 'ESCALATOR'
	| 'INFO'
	| 'FIRST_AID'
	| 'STAGE'
	| 'AREA'
	| 'OTHER_SPACE'
	| 'OTHER';
export const FEATURE_KINDS: readonly FeatureKind[] = [
	'HALL',
	'LOBBY',
	'CORRIDOR',
	'OUTDOOR',
	'WALL',
	'PILLAR',
	'ENTRANCE',
	'EXIT',
	'TOILET',
	'TOILET_MALE',
	'TOILET_FEMALE',
	'TOILET_UNISEX',
	'TOILET_ACCESSIBLE',
	'NURSING_ROOM',
	'LOCKER',
	'GATE',
	'STAIRS',
	'ELEVATOR',
	'ESCALATOR',
	'INFO',
	'FIRST_AID',
	'STAGE',
	'AREA',
	'OTHER_SPACE',
	'OTHER'
];

/** 무대·행사 구역의 색 힌트(2026-12-03 계약 추가). 화면이 테마 색으로 바꿔 쓴다. */
export type ColorHint = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'gray';
export const COLOR_HINTS: readonly ColorHint[] = [
	'red',
	'blue',
	'green',
	'yellow',
	'purple',
	'gray'
];

export type VenueMapFeature = {
	id: string;
	/** 계약에 없는 새 값도 올 수 있다(string). 화면은 knownFeatureKind로 좁혀 쓴다. */
	kind: FeatureKind | (string & {});
	/** 요청 언어 이름(없으면 API가 en→ko→ja 순으로 대신 채움). null이면 화면이 종류 이름을 쓴다. */
	label: string | null;
	shape: Shape;
	/**
	 * 색 힌트 — 무대·행사 구역에만 온다(건물 시설은 화면이 종류별 고정 색). 없으면 null,
	 * 이 칸이 생기기 전 응답이면 undefined. 모르는 값은 sanitizeVenueMap이 null로 바꾼다.
	 */
	colorHint?: ColorHint | null;
	/** 같은 무대의 무대·객석·스탠딩 구역을 묶는 key(예: 'red-stage'). 없으면 null. */
	group?: string | null;
	/** 어느 층인지(floors의 key). 없으면 첫 층. */
	floorKey?: string | null;
	/**
	 * 출입구 위치(2026-12-03 계약 선택 칸) — 방 모양 시설(화장실·계단실 등) 도형 테두리 위의 점(미터).
	 * 화면이 그 자리 벽을 틈으로 비워 보여 준다. 없으면 null.
	 */
	doors?: Point[] | null;
	/**
	 * 어느 지도에서 온 시설인지(화면이 기대하는 선택 칸, 2026-12-04) — 'EVENT'는 행사 배치도(행사 운영 시설:
	 * 메이크업 탈의실·참가사 라운지·행사 물품보관소 등), 'VENUE'는 장소 기본 지도(건물 시설). 없거나 모르는
	 * 값이면 null — 건물 시설처럼 그린다(이 칸이 생기기 전 응답).
	 */
	source?: FeatureSource | null;
	/**
	 * 설명(2026-12-09 계약 추가, 요청 언어) — 모든 종류에 올 수 있다. 시설을 누르면 정보 카드에 보인다.
	 * 없으면 null(sanitizeVenueMap이 빈 문자열·모르는 값도 null로).
	 */
	description?: string | null;
	/**
	 * 글자 방향(2026-12-09 계약 추가) — LABEL에만 값. 'horizontal' 한 줄(좁으면 띄어쓰기에서만 줄바꿈),
	 * 'vertical' 글자를 위에서 아래로 세워 쌓음. LABEL의 모르는 값은 'horizontal', 그 밖의 종류는 null.
	 */
	writingMode?: WritingMode | null;
};

export type WritingMode = 'horizontal' | 'vertical';

/**
 * 구역 이름 글자(kind 'LABEL', 2026-12-09 계약 추가) — 도형을 그리지 않고 label 글자만 shape 상자 안에 가장
 * 크게 그린다(rect, rotation은 상자 가운데 기준 시계 방향 도 — 글자도 같이 돈다). 누를 수 없고 범례·검색·
 * 목록에 넣지 않는다. sanitizeVenueMap이 features에서 빼서 VenueMap.labels로 옮긴다.
 */
export const LABEL_KIND = 'LABEL';
export type VenueMapLabel = {
	id: string;
	label: string;
	shape: RectShape;
	writingMode: WritingMode;
	floorKey: string | null;
};

export type FeatureSource = 'EVENT' | 'VENUE';
const FEATURE_SOURCES: readonly FeatureSource[] = ['EVENT', 'VENUE'];

/**
 * 행사 시설 — 행사 배치도에서 온 시설(종류와 상관없이, 예: OTHER '메이크업 탈의실', LOCKER '물품보관소').
 * 건물 시설(아이콘·회색)과 달리 행사 쪽 색 + 이름으로 그리고, 범례도 '행사 시설'로 따로 묶는다. 무대·행사
 * 구역(STAGE·AREA)과 선(구분선)은 원래 행사 쪽 모양이라 넣지 않는다. 부스 목록·검색에는 넣지 않는다.
 */
export function isEventFacility(
	feature: Pick<VenueMapFeature, 'kind' | 'shape' | 'source'>
): boolean {
	if (feature.source !== 'EVENT' || feature.shape.type === 'line') return false;
	const kind = knownFeatureKind(feature.kind);
	return kind !== 'STAGE' && kind !== 'AREA';
}

/**
 * 부스의 공식 분류(게임·애니메이션 등 — 공식 배치도·부스 안내의 분류). 2026-12-03 계약 추가(선택 칸):
 * 부스 `category`, 지도 응답 `categories`(공식 순서). 이 칸이 없는 옛 응답도 그대로 동작해야 한다.
 */
export type VenueMapCategory = {
	key: string;
	name: { ko: string; en: string; ja: string };
};

/** 하루치 부스 이름. date는 행사 현지 날짜(YYYY-MM-DD). */
export type VenueMapDayEntry = { date: string; name: string | null };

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
	/** 공식 분류. 없으면 null(목록에서 '기타'), 이 칸이 생기기 전 응답이면 undefined. */
	category?: VenueMapCategory | null;
	/**
	 * 로고 이미지 주소 — 공식 사이트의 이미지 링크(SCLS가 저장하지 않는다). 없으면 null. https만 쓴다.
	 * 2026-12-03 계약 추가(선택 칸).
	 */
	logoUrl?: string | null;
	/** 어느 층인지(floors의 key). 없으면 첫 층. */
	floorKey?: string | null;
	/**
	 * 날마다 다른 부스의 날짜별 이름(2026-12-12 계약 추가, 날짜 오름차순) — $lib/venue-map/days.ts. 기간 내내
	 * 같은 부스는 빈 배열(name을 쓴다). 비어 있지 않은데 고른 날짜가 없으면 그날은 참가하지 않는다. 이 칸이
	 * 생기기 전 응답에는 없다 — sanitizeVenueMap이 빈 배열로 채운다.
	 */
	dayEntries?: VenueMapDayEntry[];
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
	/** 공식 분류 목록(공식 순서). 이 칸이 생기기 전 응답이면 없다 — sanitizeVenueMap이 빈 배열로 채운다. */
	categories?: VenueMapCategory[];
	/**
	 * 층 목록(아래층부터, 2026-12-03 계약 추가). 이 칸이 없거나 비면 한 층짜리 지도다.
	 * 층이 둘 이상일 때만 화면에 층 고르는 버튼이 생긴다.
	 */
	floors?: VenueMapFloor[];
	/**
	 * 처음 화면에 맞출 범위(2단계 계약 선택 칸). 없으면 화면이 지금 층의 홀(HALL)·부스로 계산한다 — 로비·바깥은
	 * 이동·축소하면 보인다. 첫 층에만 쓴다(다른 층은 그 층 홀로 계산).
	 */
	focus?: MapRect | null;
	/** 구역 이름 글자(LABEL) — 응답에는 features 안에 오고, sanitizeVenueMap이 여기로 옮긴다. */
	labels?: VenueMapLabel[];
};

export type VenueMapFloor = { key: string; name: { ko: string; en: string; ja: string } };

export function knownFeatureKind(kind: string): FeatureKind {
	return (FEATURE_KINDS as readonly string[]).includes(kind) ? (kind as FeatureKind) : 'OTHER';
}

/** 홀 바깥 구역(로비·뒤쪽 통로·건물 밖) 종류. */
export type OutsideZoneKind = 'LOBBY' | 'CORRIDOR' | 'OUTDOOR';
export const OUTSIDE_ZONE_KINDS: readonly OutsideZoneKind[] = ['LOBBY', 'CORRIDOR', 'OUTDOOR'];

export function isOutsideZone(kind: FeatureKind): kind is OutsideZoneKind {
	return kind === 'LOBBY' || kind === 'CORRIDOR' || kind === 'OUTDOOR';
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

export function isFloor(value: unknown): value is VenueMapFloor {
	return isCategory(value);
}

const optionalKey = (value: unknown) => (typeof value === 'string' && value ? value : null);

export function isCategory(value: unknown): value is VenueMapCategory {
	if (!isObject(value) || typeof value.key !== 'string' || !value.key) return false;
	const name = value.name;
	return (
		isObject(name) &&
		typeof name.ko === 'string' &&
		typeof name.en === 'string' &&
		typeof name.ja === 'string'
	);
}

function isLayout(value: unknown): value is VenueMapLayout {
	return isObject(value) && typeof value.url === 'string';
}

/** 응답의 LABEL 항목 → 그릴 글자. 글자가 없거나 사각형이 아니면(계약 밖) 버린다. */
function toMapLabel(feature: VenueMapFeature): VenueMapLabel | null {
	const text = typeof feature.label === 'string' ? feature.label.trim() : '';
	if (!text || feature.shape.type !== 'rect') return null;
	return {
		id: feature.id,
		label: text,
		shape: feature.shape,
		writingMode: feature.writingMode === 'vertical' ? 'vertical' : 'horizontal',
		floorKey: optionalKey(feature.floorKey)
	};
}

/** 날짜별 이름 — 날짜 모양이 틀린 것은 빼고 날짜 순서로. 칸이 없거나 배열이 아니면 빈 배열. */
function toDayEntries(value: unknown): VenueMapDayEntry[] {
	if (!Array.isArray(value)) return [];
	return value
		.filter(
			(entry): entry is { date: string; name?: unknown } =>
				isObject(entry) &&
				typeof entry.date === 'string' &&
				/^\d{4}-\d{2}-\d{2}$/.test(entry.date) &&
				!Number.isNaN(Date.parse(entry.date))
		)
		.map(({ date, name }) => ({
			date,
			name: typeof name === 'string' && name.trim() ? name.trim() : null
		}))
		.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** 그릴 수 없는 시설·부스(도형이 틀린 것), 모양이 다른 배치도·bounds를 빼고 돌려준다. */
export function sanitizeVenueMap(map: VenueMap): VenueMap {
	const bounds = map.bounds;
	const valid = map.features.filter(
		(feature) => isObject(feature) && typeof feature.id === 'string' && isShape(feature.shape)
	);
	return {
		...map,
		focus: isRect(map.focus) ? map.focus : null,
		expectedPublishOn: typeof map.expectedPublishOn === 'string' ? map.expectedPublishOn : null,
		layout: isLayout(map.layout) ? normalizeLayout(map.layout) : null,
		newLayout: isLayout(map.newLayout) ? normalizeLayout(map.newLayout) : null,
		bounds: isRect(bounds) ? bounds : null,
		features: valid
			.filter((feature) => feature.kind !== LABEL_KIND)
			.map((feature) => ({
				...feature,
				colorHint: (COLOR_HINTS as readonly unknown[]).includes(feature.colorHint)
					? feature.colorHint
					: null,
				group: optionalKey(feature.group),
				doors: Array.isArray(feature.doors) ? feature.doors.filter(isPoint) : null,
				floorKey: optionalKey(feature.floorKey),
				source: (FEATURE_SOURCES as readonly unknown[]).includes(feature.source)
					? feature.source
					: null,
				description:
					typeof feature.description === 'string' && feature.description.trim()
						? feature.description.trim()
						: null,
				writingMode: null
			})),
		labels: valid.flatMap((feature) => {
			if (feature.kind !== LABEL_KIND) return [];
			const label = toMapLabel(feature);
			return label ? [label] : [];
		}),
		// 분류 모양이 틀리면 그 부스만 분류 없음(null)으로 둔다 — 부스는 버리지 않는다.
		booths: map.booths
			.filter(
				(booth) =>
					isObject(booth) &&
					typeof booth.id === 'string' &&
					typeof booth.number === 'string' &&
					isShape(booth.shape)
			)
			.map((booth) => ({
				...booth,
				category: isCategory(booth.category) ? booth.category : null,
				logoUrl: typeof booth.logoUrl === 'string' && booth.logoUrl ? booth.logoUrl : null,
				floorKey: optionalKey(booth.floorKey),
				dayEntries: toDayEntries(booth.dayEntries)
			})),
		categories: Array.isArray(map.categories) ? map.categories.filter(isCategory) : [],
		floors: Array.isArray(map.floors) ? uniqueByKey(map.floors.filter(isFloor)) : []
	};
}

function isRect(value: unknown): value is MapRect {
	return (
		isObject(value) &&
		isNum(value.x) &&
		isNum(value.y) &&
		isNum(value.width) &&
		isNum(value.height) &&
		value.width > 0 &&
		value.height > 0
	);
}

function normalizeLayout(layout: VenueMapLayout): VenueMapLayout {
	return {
		url: layout.url,
		publishedOn: typeof layout.publishedOn === 'string' ? layout.publishedOn : null,
		imageUrl: typeof layout.imageUrl === 'string' ? layout.imageUrl : null
	};
}

function uniqueByKey<T extends { key: string }>(items: T[]): T[] {
	const seen = new Set<string>();
	return items.filter((item) => !seen.has(item.key) && seen.add(item.key));
}

/** 이 시설·부스가 고른 층에 있는지 — floorKey가 없으면 첫 층. 층 목록이 없으면 모두 한 층. */
export function onFloor(
	item: { floorKey?: string | null },
	floor: string | null,
	firstFloor: string | null
): boolean {
	if (floor === null) return true;
	return (item.floorKey ?? firstFloor) === floor;
}
