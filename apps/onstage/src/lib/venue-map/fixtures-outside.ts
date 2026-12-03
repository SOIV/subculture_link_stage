// 가짜 행사장 지도(2단계 — 홀 바깥과 위층) — 개발 서버 미리보기(?mapDemo=outside)와 테스트에서만 쓴다.
// 실제 장소와 상관없는 가상의 전시장이다: 1층에 홀 다섯 개(1~5홀)가 한 줄로 있고, 홀 앞(남쪽)에 로비,
// 뒤(북쪽)에 서비스 통로, 그 바깥에 야외 광장·하역장. 로비와 홀 사이에 게이트(1A GATE…), 로비에 화장실·
// 에스컬레이터. 2층은 로비 위 회의실(행사 없음 — 층 버튼에 안 나와야 한다), 3층은 볼룸(무대·부스 있음).
// 행사는 3~5홀과 3층 볼룸을 쓴다. 운영 빌드에는 들어가지 않는다(dev 조건으로만 불러온다).
import type { Locale } from '$lib/i18n';
import type { VenueMap, VenueMapBooth, VenueMapFeature, VenueMapFloor } from './types';

const TEXT: Record<Locale, Record<string, string>> = {
	ko: {
		hall: '{n}홀',
		lobby: '로비',
		corridor: '서비스 통로',
		plaza: '야외 광장',
		yard: '하역장',
		main: '정문',
		toilet: '화장실',
		escalator: '에스컬레이터',
		stairs: '계단',
		elevator: '엘리베이터',
		info: '안내',
		locker: '물품보관소',
		nursing: '수유실',
		firstAid: '구급실',
		rooms: '회의실',
		ballroom: '그랜드 볼룸',
		stage: '메인 무대',
		queue: '입장 대기열',
		audience: '관객석'
	},
	ja: {
		hall: '{n}ホール',
		lobby: 'ロビー',
		corridor: 'サービス通路',
		plaza: '屋外広場',
		yard: '搬入ヤード',
		main: '正面入口',
		toilet: 'トイレ',
		escalator: 'エスカレーター',
		stairs: '階段',
		elevator: 'エレベーター',
		info: '案内所',
		locker: 'クローク',
		nursing: '授乳室',
		firstAid: '救護室',
		rooms: '会議室',
		ballroom: 'グランドボールルーム',
		stage: 'メインステージ',
		queue: '入場待機列',
		audience: '観客席'
	},
	en: {
		hall: 'Hall {n}',
		lobby: 'Lobby',
		corridor: 'Service corridor',
		plaza: 'Outdoor plaza',
		yard: 'Loading yard',
		main: 'Main entrance',
		toilet: 'Restrooms',
		escalator: 'Escalator',
		stairs: 'Stairs',
		elevator: 'Elevator',
		info: 'Information',
		locker: 'Cloakroom',
		nursing: 'Nursing room',
		firstAid: 'First aid',
		rooms: 'Meeting rooms',
		ballroom: 'Grand Ballroom',
		stage: 'Main stage',
		queue: 'Entry queue',
		audience: 'Audience'
	}
};

const FLOORS: VenueMapFloor[] = [
	{ key: '1F', name: { ko: '1층', en: '1F', ja: '1階' } },
	{ key: '2F', name: { ko: '2층', en: '2F', ja: '2階' } },
	{ key: '3F', name: { ko: '3층', en: '3F', ja: '3階' } }
];

// 홀: x = 20 + i·80, 폭 76, y 40~150. 로비 y 150~175, 서비스 통로 y 28~40, 바깥은 그 밖.
const HALL_X = (i: number) => 20 + i * 80;
const HALL_W = 76;
const HALL_TOP = 40;
const HALL_BOTTOM = 150;
const LOBBY_BOTTOM = 175;
// 로비 가운데의 에스컬레이터·엘리베이터(층마다 같은 자리).
const ESCALATOR = { x: 222, y: 158, width: 4, height: 12 } as const;
const ELEVATOR = { x: 380, y: 160, width: 6, height: 6 } as const;
const STAIRS = { x: 60, y: 158, width: 8, height: 10 } as const;

const rect = (x: number, y: number, width: number, height: number) =>
	({ type: 'rect', x, y, width, height }) as const;

function firstFloor(text: Record<string, string>): VenueMapFeature[] {
	const list: VenueMapFeature[] = [
		{
			id: 'outdoor-plaza',
			kind: 'OUTDOOR',
			label: text.plaza,
			shape: rect(0, LOBBY_BOTTOM, 436, 40)
		},
		{ id: 'outdoor-yard', kind: 'OUTDOOR', label: text.yard, shape: rect(0, 0, 436, 28) },
		{
			id: 'corridor-back',
			kind: 'CORRIDOR',
			label: text.corridor,
			shape: rect(20, 28, 396, HALL_TOP - 28)
		},
		{
			id: 'lobby-1f',
			kind: 'LOBBY',
			label: text.lobby,
			shape: rect(20, HALL_BOTTOM, 396, LOBBY_BOTTOM - HALL_BOTTOM)
		}
	];
	for (let i = 0; i < 5; i += 1) {
		const n = i + 1;
		list.push({
			id: `hall-${n}`,
			kind: 'HALL',
			label: text.hall.replace('{n}', String(n)),
			shape: rect(HALL_X(i), HALL_TOP, HALL_W, HALL_BOTTOM - HALL_TOP)
		});
		// 로비 쪽 벽의 입장 게이트 두 개(A·B).
		for (const [suffix, dx] of [
			['A', 16],
			['B', 54]
		] as const) {
			list.push({
				id: `gate-${n}${suffix}`,
				kind: 'GATE',
				label: `${n}${suffix} GATE`,
				shape: rect(HALL_X(i) + dx, HALL_BOTTOM - 2, 6, 4)
			});
		}
	}
	// 홀 사이 로비 쪽 화장실(남·여), 1홀 안쪽 구석 화장실, 뒤쪽 통로의 공용 화장실.
	// 1홀·2홀 사이 로비 쪽 서비스 코어(방 모양 + 출입구): 남·여·장애인 화장실, 계단실, 엘리베이터,
	// 방문객이 안 쓰는 방(OTHER_SPACE, 이름 없음). 화장실·계단 출입구는 로비(남쪽·동쪽) 쪽,
	// 엘리베이터는 안쪽 복도(옆 OTHER_SPACE 사이 틈) 쪽 예시.
	list.push(
		{
			id: 'core12-toilet-m',
			kind: 'TOILET_MALE',
			label: text.toilet,
			shape: rect(84, 156, 8, 10),
			doors: [[88, 166]]
		},
		{
			id: 'core12-toilet-f',
			kind: 'TOILET_FEMALE',
			label: text.toilet,
			shape: rect(92, 156, 8, 10),
			doors: [[96, 166]]
		},
		{
			id: 'core12-toilet-a',
			kind: 'TOILET_UNISEX',
			label: text.toilet,
			shape: rect(100, 156, 5, 10),
			doors: [[102.5, 166]]
		},
		{
			id: 'core12-stairs',
			kind: 'STAIRS',
			label: text.stairs,
			shape: rect(105, 156, 7, 10),
			doors: [[112, 161]]
		},
		{ id: 'core12-space-1', kind: 'OTHER_SPACE', label: null, shape: rect(84, 151, 10, 5) },
		{
			id: 'core12-elevator',
			kind: 'ELEVATOR',
			label: text.elevator,
			shape: rect(94, 151, 5, 5),
			doors: [[99, 153.5]]
		},
		{
			id: 'core12-space-2',
			kind: 'OTHER_SPACE',
			label: null,
			shape: {
				type: 'polygon',
				points: [
					[99, 151],
					[112, 151],
					[112, 156],
					[99, 156]
				]
			}
		}
	);
	for (const gapX of [256]) {
		list.push(
			{
				id: `toilet-m-${gapX}`,
				kind: 'TOILET_MALE',
				label: text.toilet,
				shape: rect(gapX - 7, 162, 6, 6)
			},
			{
				id: `toilet-f-${gapX}`,
				kind: 'TOILET_FEMALE',
				label: text.toilet,
				shape: rect(gapX + 5, 162, 6, 6)
			}
		);
	}
	list.push(
		{ id: 'toilet-hall1', kind: 'TOILET', label: text.toilet, shape: rect(24, 44, 8, 8) },
		{
			id: 'toilet-corridor',
			kind: 'TOILET_UNISEX',
			label: text.toilet,
			shape: rect(330, 30, 6, 8)
		},
		{
			id: 'escalator-1f',
			kind: 'ESCALATOR',
			label: text.escalator,
			shape: { type: 'rect', ...ESCALATOR }
		},
		{
			id: 'elevator-1f',
			kind: 'ELEVATOR',
			label: text.elevator,
			shape: { type: 'rect', ...ELEVATOR }
		},
		{ id: 'stairs-1f', kind: 'STAIRS', label: text.stairs, shape: { type: 'rect', ...STAIRS } },
		{
			id: 'info-1f',
			kind: 'INFO',
			label: text.info,
			shape: { type: 'circle', cx: 210, cy: 164, r: 3 }
		},
		{ id: 'locker-1f', kind: 'LOCKER', label: text.locker, shape: rect(300, 160, 8, 8) },
		{ id: 'nursing-1f', kind: 'NURSING_ROOM', label: text.nursing, shape: rect(140, 162, 6, 6) },
		{ id: 'first-aid-1f', kind: 'FIRST_AID', label: text.firstAid, shape: rect(170, 162, 6, 6) },
		...[60, 218, 376].map((x): VenueMapFeature => ({
			id: `entrance-${x}`,
			kind: 'ENTRANCE',
			label: text.main,
			shape: rect(x - 6, LOBBY_BOTTOM - 1.5, 12, 3)
		}))
	);
	return list;
}

function upperFloors(text: Record<string, string>): VenueMapFeature[] {
	return [
		// 2층: 로비 위 회의실(행사 없음).
		{
			id: 'lobby-2f',
			kind: 'LOBBY',
			label: text.lobby,
			floorKey: '2F',
			shape: rect(40, 150, 360, 25)
		},
		{
			id: 'rooms-2f',
			kind: 'HALL',
			label: text.rooms,
			floorKey: '2F',
			shape: rect(120, 120, 200, 30)
		},
		{
			id: 'escalator-2f',
			kind: 'ESCALATOR',
			label: text.escalator,
			floorKey: '2F',
			shape: { type: 'rect', ...ESCALATOR }
		},
		{
			id: 'elevator-2f',
			kind: 'ELEVATOR',
			label: text.elevator,
			floorKey: '2F',
			shape: { type: 'rect', ...ELEVATOR }
		},
		{
			id: 'stairs-2f',
			kind: 'STAIRS',
			label: text.stairs,
			floorKey: '2F',
			shape: { type: 'rect', ...STAIRS }
		},
		{
			id: 'toilet-2f',
			kind: 'TOILET_UNISEX',
			label: text.toilet,
			floorKey: '2F',
			shape: rect(100, 160, 6, 6)
		},
		// 3층: 볼룸(무대·부스).
		{
			id: 'lobby-3f',
			kind: 'LOBBY',
			label: text.lobby,
			floorKey: '3F',
			shape: rect(150, 150, 250, 25)
		},
		{
			id: 'ballroom',
			kind: 'HALL',
			label: text.ballroom,
			floorKey: '3F',
			shape: rect(150, 70, 140, 80)
		},
		{
			id: 'escalator-3f',
			kind: 'ESCALATOR',
			label: text.escalator,
			floorKey: '3F',
			shape: { type: 'rect', ...ESCALATOR }
		},
		{
			id: 'elevator-3f',
			kind: 'ELEVATOR',
			label: text.elevator,
			floorKey: '3F',
			shape: { type: 'rect', ...ELEVATOR }
		},
		{
			id: 'toilet-3f-m',
			kind: 'TOILET_MALE',
			label: text.toilet,
			floorKey: '3F',
			shape: rect(300, 160, 6, 6)
		},
		{
			id: 'toilet-3f-f',
			kind: 'TOILET_FEMALE',
			label: text.toilet,
			floorKey: '3F',
			shape: rect(312, 160, 6, 6)
		},
		{
			id: 'gate-ballroom',
			kind: 'GATE',
			label: 'BALLROOM GATE',
			floorKey: '3F',
			shape: rect(214, 148, 12, 4)
		},
		{
			id: 'stage-3f',
			kind: 'STAGE',
			label: text.stage,
			colorHint: 'red',
			group: 'ballroom-stage',
			floorKey: '3F',
			shape: rect(180, 74, 80, 14)
		},
		{
			id: 'audience-3f',
			kind: 'AREA',
			label: text.audience,
			group: 'ballroom-stage',
			floorKey: '3F',
			shape: rect(180, 92, 80, 26)
		}
	];
}

function eventFeatures(text: Record<string, string>): VenueMapFeature[] {
	return [
		// 5홀 무대, 야외 광장의 입장 대기열(홀 바깥 행사 구역 — 처음 화면에는 안 들어가도 된다).
		{
			id: 'stage-hall5',
			kind: 'STAGE',
			label: text.stage,
			colorHint: 'blue',
			group: 'hall5-stage',
			shape: rect(HALL_X(4) + 12, 46, 52, 14)
		},
		{
			id: 'queue-plaza',
			kind: 'AREA',
			label: text.queue,
			colorHint: 'yellow',
			shape: rect(250, 185, 120, 20)
		}
	];
}

function booths(): VenueMapBooth[] {
	const list: VenueMapBooth[] = [];
	// 3·4홀: 4m × 3m 부스, 5홀: 기업 부스 몇 개.
	for (const [i, hall] of [
		[2, 'Hall 3'],
		[3, 'Hall 4']
	] as const) {
		const letter = hall === 'Hall 3' ? 'C' : 'D';
		let k = 0;
		for (let row = 0; row < 6; row += 1) {
			for (let col = 0; col < 8; col += 1) {
				k += 1;
				list.push({
					id: `booth-${letter}${k}`,
					number: `${letter}-${String(k).padStart(2, '0')}`,
					name: k % 6 === 0 ? null : `Circle ${letter}${k}`,
					area: hall,
					url: null,
					shape: rect(HALL_X(i) + 6 + col * 8.2, 56 + row * 14 + (row % 2) * -4, 7, 3)
				});
			}
		}
	}
	for (let k = 0; k < 6; k += 1) {
		list.push({
			id: `booth-E${k + 1}`,
			number: `E${k + 1}`,
			name: `Company ${k + 1}`,
			area: 'Hall 5',
			url: null,
			shape: rect(HALL_X(4) + 6 + (k % 3) * 22, 78 + Math.floor(k / 3) * 30, 18, 18)
		});
	}
	for (let k = 0; k < 8; k += 1) {
		list.push({
			id: `booth-G${k + 1}`,
			number: `G${k + 1}`,
			name: `Ballroom ${k + 1}`,
			area: 'Ballroom',
			url: null,
			floorKey: '3F',
			shape: rect(158 + k * 16, 128, 12, 8)
		});
	}
	return list;
}

/** ?mapDemo=outside — 홀 바깥(로비·통로·야외)과 1~3층이 있는 가짜 지도. */
export function demoOutsideVenueMap(locale: Locale): VenueMap {
	const text = TEXT[locale];
	return {
		status: 'READY',
		expectedPublishOn: null,
		layout: {
			url: 'https://example.com/official/floor-map',
			publishedOn: '2026-11-20',
			imageUrl: null
		},
		newLayout: null,
		updatedAt: '2026-12-03T09:00:00.000Z',
		bounds: { x: 0, y: 0, width: 436, height: 215 },
		features: [...firstFloor(text), ...upperFloors(text), ...eventFeatures(text)],
		booths: booths(),
		categories: [],
		floors: FLOORS
	};
}
