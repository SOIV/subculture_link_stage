// 층·처음 화면 계산(2단계 — 홀 바깥과 위층까지 그린 장소 기본 지도). 장소 기본 지도는 로비·통로·건물 밖과
// 2F·3F까지 있지만, 행사는 보통 홀 몇 개와 한두 층만 쓴다. 그래서
// - 처음 화면(전체 보기 버튼도)은 '행사 홀 중심': API focus(첫 층만) → 지금 층의 홀(HALL)·부스 → 층 전체.
// - 층 버튼은 행사가 쓰는 층(부스·무대·행사 구역이 있는 층)과 첫 층(입구 층)만, 둘 이상일 때 보인다.
// - 계단·에스컬레이터·엘리베이터를 누르면 같은 자리(가까운 곳)에 같은 종류가 있는 다른 층을 알려 준다.
import { shapeBounds, shapeCenter, unionRects } from './geometry';
import {
	knownFeatureKind,
	onFloor,
	type FeatureKind,
	type MapRect,
	type VenueMap,
	type VenueMapBooth,
	type VenueMapFeature,
	type VenueMapFloor
} from './types';

/** 행사가 쓰는 것 — 부스와 무대·행사 구역. 건물 시설·홀·로비는 장소 기본 지도라 넣지 않는다. */
function isEventFeature(feature: VenueMapFeature): boolean {
	const kind = knownFeatureKind(feature.kind);
	return kind === 'STAGE' || kind === 'AREA';
}

/**
 * 화면에 버튼을 보일 층 — 첫 층(입구 층)과 행사가 쓰는 층, 원래 순서(아래층부터). 행사가 쓰는 층을 알 수
 * 없으면(부스·무대가 하나도 없음) 모든 층.
 */
export function eventFloors(
	map: Pick<VenueMap, 'floors' | 'features' | 'booths'>
): VenueMapFloor[] {
	const floors = map.floors ?? [];
	if (floors.length < 2) return floors;
	const first = floors[0].key;
	const used = new Set<string>();
	for (const booth of map.booths) used.add(booth.floorKey ?? first);
	for (const feature of map.features) {
		if (isEventFeature(feature)) used.add(feature.floorKey ?? first);
	}
	if (used.size === 0) return floors;
	return floors.filter((floor) => floor.key === first || used.has(floor.key));
}

/** 처음 보여 줄 층 — 행사가 쓰는 첫 층(입구 층에 행사가 없으면 그 위층), 없으면 첫 층. */
export function startFloor(
	map: Pick<VenueMap, 'floors' | 'features' | 'booths'>,
	visible: readonly VenueMapFloor[]
): string | null {
	const first = map.floors?.[0]?.key ?? null;
	if (first === null) return null;
	const hasEvent = (key: string) =>
		map.booths.some((booth) => (booth.floorKey ?? first) === key) ||
		map.features.some((feature) => isEventFeature(feature) && (feature.floorKey ?? first) === key);
	return visible.find((floor) => hasEvent(floor.key))?.key ?? first;
}

/**
 * 행사가 쓰는 홀 — 부스·무대·행사 구역의 가운데가 들어 있는 홀(HALL). 그런 홀이 없으면(행사 것이 없거나 모두
 * 홀 밖) 홀 전부. 입력은 한 층의 것만 넣는다.
 */
export function hallsInUse(
	features: readonly VenueMapFeature[],
	booths: readonly VenueMapBooth[]
): VenueMapFeature[] {
	const halls = features.filter((feature) => knownFeatureKind(feature.kind) === 'HALL');
	const points = [...booths, ...features.filter(isEventFeature)].map((item) =>
		shapeCenter(item.shape)
	);
	const used = halls.filter((hall) => {
		const box = shapeBounds(hall.shape);
		return points.some(
			([x, y]) => x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height
		);
	});
	return used.length > 0 ? used : halls;
}

/**
 * 처음 화면 범위(행사 홀 중심). 순서: API focus(첫 층에서만) → 이 층에서 행사가 쓰는 홀(hallsInUse) →
 * 이 층의 행사 것들(부스·무대·행사 구역) → 이 층에 있는 것 전부 → null(지도 전체).
 * 로비·통로·건물 밖(그리고 거기 있는 대기열 같은 행사 구역)은 넣지 않는다 — 이동·축소하면 보인다.
 * 계산한 범위는 가장자리를 조금 넓힌다(API focus는 그대로).
 */
export function homeRect(
	map: Pick<VenueMap, 'focus' | 'features' | 'booths'>,
	floor: string | null,
	firstFloor: string | null
): MapRect | null {
	if (map.focus && (floor === null || floor === firstFloor)) return map.focus;
	const features = map.features.filter((item) => onFloor(item, floor, firstFloor));
	const booths = map.booths.filter((item) => onFloor(item, floor, firstFloor));
	const bounds = (items: readonly { shape: VenueMapFeature['shape'] }[]) =>
		unionRects(items.map((item) => shapeBounds(item.shape)));
	const rect =
		bounds(hallsInUse(features, booths)) ??
		bounds([...booths, ...features.filter(isEventFeature)]) ??
		bounds([...features, ...booths]);
	if (!rect) return null;
	// 홀 벽 바로 밖의 출입구·화장실 아이콘이 화면 끝에 잘리지 않게 조금 넓힌다(긴 변의 3%, 4m 이상).
	const pad = Math.max(4, Math.max(rect.width, rect.height) * 0.03);
	return {
		x: rect.x - pad,
		y: rect.y - pad,
		width: rect.width + pad * 2,
		height: rect.height + pad * 2
	};
}

/** 층을 잇는 시설(누르면 이어지는 층을 알려 준다). */
export const CONNECTOR_KINDS: ReadonlySet<FeatureKind> = new Set([
	'STAIRS',
	'ESCALATOR',
	'ELEVATOR'
]);

export function isConnector(feature: Pick<VenueMapFeature, 'kind' | 'shape'>): boolean {
	return feature.shape.type !== 'line' && CONNECTOR_KINDS.has(knownFeatureKind(feature.kind));
}

/** 같은 자리로 볼 거리(미터) — 층마다 계단을 조금씩 다르게 그려도 같은 계단으로 본다. */
const SAME_PLACE_M = 15;

/**
 * 계단·에스컬레이터·엘리베이터가 이어지는 다른 층 — 다른 층에 같은 종류가 가까이(15m 또는 도형 크기 안)
 * 있으면 그 층. 층 순서(아래층부터)로 돌려준다.
 */
export function connectedFloors(
	feature: VenueMapFeature,
	features: readonly VenueMapFeature[],
	floors: readonly VenueMapFloor[]
): VenueMapFloor[] {
	if (floors.length < 2 || !isConnector(feature)) return [];
	const first = floors[0].key;
	const kind = knownFeatureKind(feature.kind);
	const own = feature.floorKey ?? first;
	const [x, y] = shapeCenter(feature.shape);
	const box = shapeBounds(feature.shape);
	const reach = Math.max(SAME_PLACE_M, box.width, box.height);
	const keys = new Set<string>();
	for (const other of features) {
		const key = other.floorKey ?? first;
		if (key === own || knownFeatureKind(other.kind) !== kind || other.shape.type === 'line')
			continue;
		const [ox, oy] = shapeCenter(other.shape);
		if (Math.hypot(ox - x, oy - y) <= reach) keys.add(key);
	}
	return floors.filter((floor) => keys.has(floor.key));
}
