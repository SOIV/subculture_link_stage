// 가짜 행사장 지도 — 개발 서버의 미리보기(?mapDemo=…)와 테스트에서만 쓴다. 실제 장소·행사·기업과 상관없는
// 가상의 전시장이다(가로 140m × 세로 80m, 1층에 4홀과 위아래로 나뉜 5A홀·5B홀, 2층에 회의실 하나).
// 운영 빌드에는 들어가지 않는다(dev 조건으로만 불러온다).
import type { Locale } from '$lib/i18n';
import type {
	VenueMap,
	VenueMapBooth,
	VenueMapCategory,
	VenueMapFeature,
	VenueMapFloor,
	VenueMapStatus
} from './types';

const LABELS: Record<Locale, Record<string, string>> = {
	ko: {
		hallA: '4홀',
		hallB: '5A홀',
		hallB2: '5B홀',
		escalator: '에스컬레이터',
		gate: '입장 게이트',
		nursing: '수유실',
		locker: '물품보관소',
		makeup: '메이크업 탈의실',
		eventLocker: '행사 물품보관소',
		room: '201호 회의실',
		main: '정문',
		east: '동쪽 출입구',
		exit: '비상구',
		toilet: '화장실',
		info: '안내',
		stage: '메인 무대',
		firstAid: '구급실',
		stairs: '계단',
		elevator: '엘리베이터',
		queue: '대기열',
		subStage: '서브 무대',
		audience: '관객석'
	},
	ja: {
		hallA: '4ホール',
		hallB: '5Aホール',
		hallB2: '5Bホール',
		escalator: 'エスカレーター',
		gate: '入場ゲート',
		nursing: '授乳室',
		locker: 'クローク',
		makeup: 'メイク・更衣室',
		eventLocker: 'イベントクローク',
		room: '201会議室',
		main: '正面入口',
		east: '東側出入口',
		exit: '非常口',
		toilet: 'トイレ',
		info: '案内所',
		stage: 'メインステージ',
		firstAid: '救護室',
		stairs: '階段',
		elevator: 'エレベーター',
		queue: '待機列',
		subStage: 'サブステージ',
		audience: '観客席'
	},
	en: {
		hallA: 'Hall 4',
		hallB: 'Hall 5A',
		hallB2: 'Hall 5B',
		escalator: 'Escalator',
		gate: 'Entry gate',
		nursing: 'Nursing room',
		locker: 'Cloakroom',
		makeup: 'Makeup & changing room',
		eventLocker: 'Event cloakroom',
		room: 'Room 201',
		main: 'Main entrance',
		east: 'East entrance',
		exit: 'Emergency exit',
		toilet: 'Restrooms',
		info: 'Information',
		stage: 'Main stage',
		firstAid: 'First aid',
		stairs: 'Stairs',
		elevator: 'Elevator',
		queue: 'Queue area',
		subStage: 'Sub stage',
		audience: 'Audience'
	}
};

// 가상의 서클·기업 이름. 실제 이름과 겹치지 않게 지어낸 것이다.
const CIRCLE_NAMES = [
	'달빛 공방',
	'Starlit Atelier',
	'ほしぞら堂',
	'새벽 문구점',
	'Paper Lantern',
	'ねこまち印刷',
	'구름다리 서재',
	'Pixel Garden',
	'あおぞら工房',
	'모래시계',
	'Tinker Bell Works',
	'ゆめみ書房',
	'파란 우체통',
	'Cobalt Sketch',
	'こもれび屋',
	'노을빛 스튜디오',
	'Mint Tea Press',
	'さくら色帖',
	'바람개비',
	'Northern Lights',
	'つきよみ',
	'작은 별 상점',
	'Velvet Ink',
	'しろくま舎'
];

// 가상의 공식 분류(2026-12-03 계약). 순서가 공식 순서다.
const CATEGORIES: VenueMapCategory[] = [
	{ key: 'game', name: { ko: '게임', en: 'Games', ja: 'ゲーム' } },
	{ key: 'anime', name: { ko: '애니메이션', en: 'Animation', ja: 'アニメ' } },
	{ key: 'creator', name: { ko: '창작·동인', en: 'Creators', ja: '創作・同人' } }
];

// 층(2026-12-03 계약). 첫 층이 기본 — floorKey가 없는 시설·부스는 첫 층에 있다.
const FLOORS: VenueMapFloor[] = [
	{ key: '1F', name: { ko: '1층', en: '1F', ja: '1階' } },
	{ key: '2F', name: { ko: '2층', en: '2F', ja: '2階' } }
];

const COMPANY_NAMES = [
	'가상 게임즈',
	'Fictional Studio',
	'みらいアニメ',
	'예시 엔터테인먼트',
	'Sample Pictures',
	'テスト出版',
	'데모 굿즈샵',
	'Mock Interactive'
];

function hallAFeatures(text: Record<string, string>): VenueMapFeature[] {
	return [
		{
			id: 'hall-a',
			kind: 'HALL',
			label: text.hallA,
			shape: { type: 'rect', x: 0, y: 0, width: 68, height: 80 }
		},
		// 5홀은 아래가 5A홀, 위가 5B홀(실제 전시장에서 흔한 나눔 — 이름 사전 5A·5B 확인용).
		{
			id: 'hall-5a',
			kind: 'HALL',
			label: text.hallB,
			shape: { type: 'rect', x: 72, y: 32, width: 68, height: 48 }
		},
		{
			id: 'hall-5b',
			kind: 'HALL',
			label: text.hallB2,
			shape: { type: 'rect', x: 72, y: 0, width: 68, height: 32 }
		},
		// 두 홀을 잇는 통로(홀 사이 4m).
		{
			id: 'corridor',
			kind: 'AREA',
			label: null,
			shape: { type: 'rect', x: 68, y: 30, width: 4, height: 20 }
		},
		{
			id: 'wall-a',
			kind: 'WALL',
			label: null,
			shape: {
				type: 'line',
				points: [
					[0, 0],
					[68, 0],
					[68, 30]
				]
			}
		},
		{
			id: 'entrance-main',
			kind: 'ENTRANCE',
			label: text.main,
			shape: { type: 'rect', x: 26, y: 78, width: 16, height: 2 }
		},
		{
			id: 'entrance-east',
			kind: 'ENTRANCE',
			label: text.east,
			shape: { type: 'rect', x: 138, y: 34, width: 2, height: 12 }
		},
		{
			id: 'exit-1',
			kind: 'EXIT',
			label: text.exit,
			shape: { type: 'rect', x: 0, y: 6, width: 1.5, height: 6 }
		},
		{
			id: 'toilet-a',
			kind: 'TOILET_MALE',
			label: text.toilet,
			shape: { type: 'rect', x: 2, y: 66, width: 8, height: 10 }
		},
		{
			id: 'toilet-b',
			kind: 'TOILET_FEMALE',
			label: text.toilet,
			shape: { type: 'rect', x: 130, y: 66, width: 8, height: 10 }
		},
		{
			id: 'stairs-1',
			kind: 'STAIRS',
			label: text.stairs,
			shape: { type: 'rect', x: 56, y: 66, width: 8, height: 10 }
		},
		{
			id: 'elevator-1',
			kind: 'ELEVATOR',
			label: text.elevator,
			shape: { type: 'rect', x: 76, y: 70, width: 5, height: 6 }
		},
		{
			id: 'gate-1',
			kind: 'GATE',
			label: text.gate,
			shape: { type: 'rect', x: 26, y: 74, width: 16, height: 3 }
		},
		{
			id: 'nursing-1',
			kind: 'NURSING_ROOM',
			label: text.nursing,
			shape: { type: 'rect', x: 120, y: 70, width: 6, height: 6 }
		},
		{
			id: 'locker-1',
			kind: 'LOCKER',
			label: text.locker,
			shape: { type: 'rect', x: 132, y: 52, width: 6, height: 8 }
		},
		{
			id: 'escalator-1',
			kind: 'ESCALATOR',
			label: text.escalator,
			floorKey: '1F',
			shape: { type: 'rect', x: 44, y: 66, width: 4, height: 10 }
		},
		...[20, 40, 60].flatMap((y) =>
			[18, 50, 90, 122].map((x): VenueMapFeature => ({
				id: `pillar-${x}-${y}`,
				kind: 'PILLAR',
				label: null,
				shape: { type: 'circle', cx: x, cy: y, r: 0.6 }
			}))
		)
	];
}

function eventFeatures(text: Record<string, string>): VenueMapFeature[] {
	return [
		// 행사 시설(행사 배치도에서 온 것 — source 'EVENT'): 종류와 상관없이 보라 칸 + 이름, 범례 '행사 시설'.
		// 건물 물품보관소(locker-1)와 행사 물품보관소가 범례에서 섞이지 않는지 본다.
		{
			id: 'makeup-room',
			kind: 'OTHER',
			label: text.makeup,
			source: 'EVENT',
			shape: { type: 'rect', x: 40, y: 51, width: 12, height: 7 }
		},
		{
			id: 'event-locker',
			kind: 'LOCKER',
			label: text.eventLocker,
			source: 'EVENT',
			shape: { type: 'rect', x: 53, y: 51, width: 12, height: 7 }
		},
		// 메인 무대(레드)와 객석은 같은 group — 객석은 colorHint 없이 group으로 무대 색을 따른다.
		{
			id: 'stage',
			kind: 'STAGE',
			label: text.stage,
			colorHint: 'red',
			group: 'main-stage',
			shape: {
				type: 'polygon',
				points: [
					[100, 4],
					[136, 4],
					[136, 22],
					[118, 26],
					[100, 22]
				]
			}
		},
		{
			id: 'stage-audience',
			kind: 'AREA',
			label: text.audience,
			colorHint: null,
			group: 'main-stage',
			shape: { type: 'rect', x: 102, y: 27, width: 32, height: 5 }
		},
		{
			id: 'sub-stage',
			kind: 'STAGE',
			label: text.subStage,
			colorHint: 'blue',
			group: 'sub-stage',
			shape: { type: 'rect', x: 120, y: 62.5, width: 9, height: 4 }
		},
		{
			id: 'info',
			kind: 'INFO',
			label: text.info,
			shape: { type: 'circle', cx: 34, cy: 70, r: 2.5 }
		},
		{
			id: 'first-aid',
			kind: 'FIRST_AID',
			label: text.firstAid,
			shape: { type: 'rect', x: 84, y: 70, width: 7, height: 6 }
		},
		{
			id: 'queue',
			kind: 'AREA',
			label: text.queue,
			shape: { type: 'rect', x: 12, y: 66, width: 12, height: 10 }
		},
		{
			id: 'future-kind',
			// 계약에 없는 새 종류 — 화면이 OTHER처럼 그리는지 본다.
			kind: 'PHOTO_SPOT',
			label: 'Photo',
			shape: { type: 'rect', x: 96, y: 70, width: 6, height: 6 }
		}
	];
}

/** 2층: 회의실 하나와 계단·에스컬레이터·엘리베이터(1층과 같은 자리), 부스 몇 개. */
function secondFloorFeatures(text: Record<string, string>): VenueMapFeature[] {
	return [
		{
			id: 'room-201',
			kind: 'HALL',
			label: text.room,
			floorKey: '2F',
			shape: { type: 'rect', x: 0, y: 40, width: 68, height: 40 }
		},
		{
			id: 'stairs-2f',
			kind: 'STAIRS',
			label: text.stairs,
			floorKey: '2F',
			shape: { type: 'rect', x: 56, y: 66, width: 8, height: 10 }
		},
		{
			id: 'escalator-2f',
			kind: 'ESCALATOR',
			label: text.escalator,
			floorKey: '2F',
			shape: { type: 'rect', x: 44, y: 66, width: 4, height: 10 }
		},
		{
			id: 'toilet-2f',
			kind: 'TOILET_UNISEX',
			label: text.toilet,
			floorKey: '2F',
			shape: { type: 'rect', x: 2, y: 66, width: 8, height: 10 }
		}
	];
}

/** 4홀: 2.5m × 2.5m 서클 부스를 줄마다 등을 맞댄 두 줄씩. 5A·5B홀: 기업 부스(큰 사각형)와 기울어진 부스 하나.
 * 로고(logoUrl)는 몇 개만 — 그림이 뜨는 주소, 404인 주소(첫 글자로 대신하는지), 없음이 섞여 있다. */
function booths(): VenueMapBooth[] {
	const list: VenueMapBooth[] = [];
	const rows = ['A', 'B', 'C', 'D', 'E', 'F'];
	let nameIndex = 0;
	rows.forEach((row, rowIndex) => {
		// 두 줄(등을 맞댐)을 한 블록으로, 블록 사이 통로 4m.
		const blockY = 8 + Math.floor(rowIndex / 2) * 18 + (rowIndex % 2) * 2.5;
		for (let i = 0; i < 18; i += 1) {
			const number = `${row}-${String(i + 1).padStart(2, '0')}`;
			// 부스 이름이 아직 없는 자리도 섞는다(번호만 보이는지).
			const name =
				(rowIndex * 18 + i) % 7 === 3 ? null : CIRCLE_NAMES[nameIndex++ % CIRCLE_NAMES.length];
			list.push({
				id: `booth-${number}`,
				number,
				name,
				area: 'Hall 4',
				url: name && i % 3 === 0 ? `https://example.com/circle/${number}` : null,
				// 분류가 아직 없는 부스도 섞는다(목록에서 '기타').
				category: i % 5 === 4 ? null : CATEGORIES[2],
				shape: {
					type: 'rect',
					x: 8 + i * 2.5 + Math.floor(i / 6) * 3,
					y: blockY,
					width: 2.5,
					height: 2.5
				}
			});
		}
	});
	COMPANY_NAMES.forEach((name, i) => {
		const col = i % 4;
		const row = Math.floor(i / 4);
		list.push({
			id: `booth-B${i + 1}`,
			number: `B${i + 1}`,
			name,
			area: 'Hall 5A',
			url: `https://example.com/company/${i + 1}`,
			category: CATEGORIES[i % 2],
			logoUrl:
				i % 3 === 0
					? `https://placehold.co/96x96/png?text=B${i + 1}`
					: i % 3 === 1
						? `https://example.com/logo-missing-${i + 1}.png`
						: null,
			shape: { type: 'rect', x: 78 + col * 14, y: 34 + row * 16, width: 10, height: 10 }
		});
	});
	list.push({
		id: 'booth-B9',
		number: 'B9',
		name: 'Rotated Booth',
		// 두 홀에 걸친 부스 표시(API가 'Hall 4·5A'처럼 준다).
		area: 'Hall 4·5A',
		url: null,
		category: null,
		shape: { type: 'rect', x: 108, y: 68, width: 8, height: 4, rotation: 30 }
	});
	// 2층 회의실 부스.
	for (let i = 0; i < 6; i += 1) {
		list.push({
			id: `booth-R${i + 1}`,
			number: `R${i + 1}`,
			name: CIRCLE_NAMES[(i * 5) % CIRCLE_NAMES.length],
			area: 'Room 201',
			url: null,
			category: CATEGORIES[2],
			floorKey: '2F',
			shape: { type: 'rect', x: 8 + i * 9, y: 50, width: 6, height: 4 }
		});
	}
	return list;
}

const LAYOUT = {
	url: 'https://example.com/official/floor-map',
	publishedOn: '2026-11-20',
	imageUrl: null
};

/** 상태별 가짜 지도. 응답 계약 그대로(그릴 수 없는 상태는 도형이 비어 있다). */
export function demoVenueMap(status: VenueMapStatus, locale: Locale): VenueMap {
	const text = LABELS[locale];
	const drawn = status === 'READY' || status === 'UPDATING';
	return {
		status,
		expectedPublishOn: status === 'NOT_PUBLISHED' ? '2026-12-10' : null,
		layout: status === 'NOT_PUBLISHED' ? null : LAYOUT,
		newLayout:
			status === 'UPDATING'
				? {
						url: 'https://example.com/official/floor-map-v2',
						publishedOn: '2026-12-01',
						imageUrl: null
					}
				: null,
		updatedAt: '2026-11-28T09:00:00.000Z',
		bounds: drawn ? { x: 0, y: 0, width: 140, height: 80 } : null,
		features: drawn
			? [...hallAFeatures(text), ...eventFeatures(text), ...secondFloorFeatures(text)]
			: [],
		booths: drawn ? booths() : [],
		categories: drawn ? CATEGORIES : [],
		floors: drawn ? FLOORS : []
	};
}

/** 개발 서버 미리보기 주소의 ?mapDemo= 값 → 상태. */
export function demoStatusFromParam(value: string | null): VenueMapStatus | null {
	switch (value) {
		case 'not-published':
			return 'NOT_PUBLISHED';
		case 'drawing':
			return 'DRAWING';
		case 'ready':
		case 'outside':
			return 'READY';
		case 'updating':
			return 'UPDATING';
		default:
			return null;
	}
}
