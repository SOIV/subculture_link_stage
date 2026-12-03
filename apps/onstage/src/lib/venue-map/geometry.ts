// 행사장 지도의 도형 계산과 화면(이동·확대) 계산. 좌표는 미터(1 = 1m), 화면은 픽셀이다.
// 화면 상태(MapView)는 "지도 위 가운데 점 + 1m가 몇 픽셀인지"로 둔다 — 화면 크기가 바뀌어도 보던 곳과
// 배율이 그대로 남고, viewBox는 화면 크기에서 바로 나온다(가로세로 비율이 늘 화면과 같아 여백 계산이 없다).
import type { MapRect, Point, Shape, VenueMap } from './types';

export type MapView = { cx: number; cy: number; scale: number };
export type ScreenSize = { width: number; height: number };

function rotatePoint([x, y]: Point, [ox, oy]: Point, degrees: number): Point {
	const rad = (degrees * Math.PI) / 180;
	const cos = Math.cos(rad);
	const sin = Math.sin(rad);
	const dx = x - ox;
	const dy = y - oy;
	return [ox + dx * cos - dy * sin, oy + dx * sin + dy * cos];
}

function boundsOfPoints(points: Point[]): MapRect {
	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;
	for (const [x, y] of points) {
		minX = Math.min(minX, x);
		minY = Math.min(minY, y);
		maxX = Math.max(maxX, x);
		maxY = Math.max(maxY, y);
	}
	return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/** 사각형의 네 꼭짓점(회전 반영). */
export function rectCorners(shape: Extract<Shape, { type: 'rect' }>): Point[] {
	const { x, y, width, height } = shape;
	const corners: Point[] = [
		[x, y],
		[x + width, y],
		[x + width, y + height],
		[x, y + height]
	];
	const rotation = shape.rotation ?? 0;
	if (!rotation) return corners;
	const center: Point = [x + width / 2, y + height / 2];
	return corners.map((point) => rotatePoint(point, center, rotation));
}

/** 도형을 감싸는 축 정렬 사각형. */
export function shapeBounds(shape: Shape): MapRect {
	switch (shape.type) {
		case 'rect':
			return boundsOfPoints(rectCorners(shape));
		case 'circle':
			return {
				x: shape.cx - shape.r,
				y: shape.cy - shape.r,
				width: shape.r * 2,
				height: shape.r * 2
			};
		case 'polygon':
		case 'line':
			return boundsOfPoints(shape.points);
	}
}

/** 이름표를 놓을 자리(감싸는 사각형의 가운데). */
export function shapeCenter(shape: Shape): Point {
	if (shape.type === 'circle') return [shape.cx, shape.cy];
	if (shape.type === 'rect') return [shape.x + shape.width / 2, shape.y + shape.height / 2];
	const box = shapeBounds(shape);
	return [box.x + box.width / 2, box.y + box.height / 2];
}

/** 이름표 글자가 들어갈 짧은 변의 길이(미터). 회전한 사각형도 원래 변으로 잰다. */
export function shapeLabelSize(shape: Shape): number {
	if (shape.type === 'rect') return Math.min(shape.width, shape.height);
	if (shape.type === 'circle') return shape.r * 2;
	const box = shapeBounds(shape);
	return Math.min(box.width, box.height);
}

export function unionRects(rects: MapRect[]): MapRect | null {
	if (rects.length === 0) return null;
	return boundsOfPoints(
		rects.flatMap((rect): Point[] => [
			[rect.x, rect.y],
			[rect.x + rect.width, rect.y + rect.height]
		])
	);
}

/** 지도 전체 범위. API의 bounds를 쓰고, 없으면 도형들로 계산한다. 그릴 게 없으면 null. */
export function contentBounds(
	map: Pick<VenueMap, 'bounds' | 'features' | 'booths'>
): MapRect | null {
	if (map.bounds) return map.bounds;
	const box = unionRects([...map.features, ...map.booths].map((item) => shapeBounds(item.shape)));
	if (!box) return null;
	// 점 하나·선 하나뿐이어도 0으로 나누지 않게 최소 크기를 준다.
	return {
		...box,
		width: Math.max(box.width, 1),
		height: Math.max(box.height, 1)
	};
}

/** SVG 그리기용 문자열. */
export function pointsAttr(points: Point[]): string {
	return points.map(([x, y]) => `${x},${y}`).join(' ');
}

export function rectTransform(shape: Extract<Shape, { type: 'rect' }>): string | undefined {
	if (!shape.rotation) return undefined;
	return `rotate(${shape.rotation} ${shape.x + shape.width / 2} ${shape.y + shape.height / 2})`;
}

// --- 화면 계산 -------------------------------------------------------------------------------

/** 화면에 보이는 지도 범위(viewBox). */
export function viewBoxOf(view: MapView, screen: ScreenSize): MapRect {
	const width = screen.width / view.scale;
	const height = screen.height / view.scale;
	return { x: view.cx - width / 2, y: view.cy - height / 2, width, height };
}

/** 지도 범위가 화면 안에 다 들어오는 배율. padding은 화면 가장자리 여백(픽셀). */
export function fitScale(content: MapRect, screen: ScreenSize, padding = 16): number {
	const width = Math.max(screen.width - padding * 2, 1);
	const height = Math.max(screen.height - padding * 2, 1);
	return Math.min(width / content.width, height / content.height);
}

export function fitView(content: MapRect, screen: ScreenSize, padding = 16): MapView {
	return {
		cx: content.x + content.width / 2,
		cy: content.y + content.height / 2,
		scale: fitScale(content, screen, padding)
	};
}

export type ScaleLimits = { min: number; max: number };

/**
 * 확대·축소 한계. 가장 작게는 전체가 보이는 배율의 절반, 가장 크게는 1m가 80픽셀(3m 부스가 240픽셀)
 * 이거나 전체 배율의 4배 중 큰 쪽이다(작은 행사장도 조금은 확대되게).
 */
export function scaleLimits(content: MapRect, screen: ScreenSize): ScaleLimits {
	const fit = fitScale(content, screen);
	return { min: fit / 2, max: Math.max(80, fit * 4) };
}

/** 지도 가운데 점이 지도 범위 밖으로 나가지 않게 한다(끌다가 지도를 잃어버리지 않게). */
export function clampView(view: MapView, content: MapRect, limits: ScaleLimits): MapView {
	const scale = Math.min(Math.max(view.scale, limits.min), limits.max);
	const cx = Math.min(Math.max(view.cx, content.x), content.x + content.width);
	const cy = Math.min(Math.max(view.cy, content.y), content.y + content.height);
	return { cx, cy, scale };
}

/** 화면 위 점(픽셀, 화면 왼쪽 위 기준)을 지도 좌표로. */
export function screenToMap(view: MapView, screen: ScreenSize, [sx, sy]: Point): Point {
	return [
		view.cx + (sx - screen.width / 2) / view.scale,
		view.cy + (sy - screen.height / 2) / view.scale
	];
}

/** 화면 위 한 점(anchor)을 그 자리에 둔 채 배율을 factor배 한다(휠·두 손가락·버튼 확대). */
export function zoomAt(
	view: MapView,
	screen: ScreenSize,
	factor: number,
	anchor: Point,
	limits: ScaleLimits
): MapView {
	const scale = Math.min(Math.max(view.scale * factor, limits.min), limits.max);
	const [mx, my] = screenToMap(view, screen, anchor);
	return {
		cx: mx - (anchor[0] - screen.width / 2) / scale,
		cy: my - (anchor[1] - screen.height / 2) / scale,
		scale
	};
}

/** 화면에서 dx, dy 픽셀만큼 끌었을 때. 지도는 손가락을 따라 움직이므로 가운데 점은 반대로 간다. */
export function panBy(view: MapView, dx: number, dy: number): MapView {
	return { ...view, cx: view.cx - dx / view.scale, cy: view.cy - dy / view.scale };
}

/**
 * 부스 하나로 화면을 옮긴다. 부스가 화면 짧은 변의 1/4 정도로 보이게 확대하되, 이미 그보다 크게 보고
 * 있으면 배율은 그대로 둔다(검색 결과를 고를 때마다 확대가 들쭉날쭉하지 않게).
 */
export function focusView(
	view: MapView,
	target: MapRect,
	screen: ScreenSize,
	limits: ScaleLimits
): MapView {
	const side = Math.max(target.width, target.height, 0.5);
	const wanted = Math.min(screen.width, screen.height) / 4 / side;
	const scale = Math.min(Math.max(Math.max(view.scale, wanted), limits.min), limits.max);
	return { cx: target.x + target.width / 2, cy: target.y + target.height / 2, scale };
}

/** 두 화면 상태 사이(t는 0~1). 배율은 곱셈 비율로 섞어야 확대 속도가 고르게 보인다. */
export function lerpView(from: MapView, to: MapView, t: number): MapView {
	return {
		cx: from.cx + (to.cx - from.cx) * t,
		cy: from.cy + (to.cy - from.cy) * t,
		scale: from.scale * Math.pow(to.scale / from.scale, t)
	};
}

/** 도형의 테두리 꼭짓점(닫힌 도형). 원·선은 null. */
function outline(shape: Shape): Point[] | null {
	if (shape.type === 'rect') return rectCorners(shape);
	if (shape.type === 'polygon') return shape.points;
	return null;
}

/**
 * 출입구 틈 — door 점에서 가장 가까운 테두리 변을 따라 길이 length(미터)짜리 선분. 그 자리 벽을 지우는 데 쓴다.
 * 테두리에서 너무 먼 점(변까지 max(2m, length) 넘게)이나 원·선 도형이면 null.
 */
export function doorSegment(shape: Shape, door: Point, length: number): [Point, Point] | null {
	const points = outline(shape);
	if (!points || points.length < 2) return null;
	let best: { dist: number; at: Point; dir: Point } | null = null;
	for (let i = 0; i < points.length; i += 1) {
		const [ax, ay] = points[i];
		const [bx, by] = points[(i + 1) % points.length];
		const dx = bx - ax;
		const dy = by - ay;
		const len2 = dx * dx + dy * dy;
		if (len2 === 0) continue;
		const t = Math.min(Math.max(((door[0] - ax) * dx + (door[1] - ay) * dy) / len2, 0), 1);
		const at: Point = [ax + dx * t, ay + dy * t];
		const dist = Math.hypot(door[0] - at[0], door[1] - at[1]);
		if (!best || dist < best.dist) {
			const len = Math.sqrt(len2);
			best = { dist, at, dir: [dx / len, dy / len] };
		}
	}
	if (!best || best.dist > Math.max(2, length)) return null;
	const half = length / 2;
	return [
		[best.at[0] - best.dir[0] * half, best.at[1] - best.dir[1] * half],
		[best.at[0] + best.dir[0] * half, best.at[1] + best.dir[1] * half]
	];
}
