// Onstage UI 문구(사이트 껍데기)의 다국어 사전. 행사 자체의 제목/요약/설명은 여기 없다 —
// 그건 API의 entity_localizations에서 오는 콘텐츠 번역이고(§06-i18n-translation-glossary.md),
// 이 파일은 "검색", "행사 없음" 같은 화면 문구만 다룬다. Backstage의 i18next와는 별개 개념
// (docs/plan/07-admin-dashboard.md §7.7 참고 — 거기는 관리자 UI, 여기는 공개 웹).

export const LOCALES = ['ko', 'ja', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ko';
// 기본 로케일은 URL에 접두사가 없다(/events/foo). 나머지만 접두사가 붙는다(/ja/events/foo).
export const PREFIXED_LOCALES = LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);

/** 언어 메뉴에는 각 언어를 그 언어 자신의 이름으로 보여준다(현재 화면 언어와 무관). */
export const LOCALE_NAMES: Record<Locale, string> = { ko: '한국어', ja: '日本語', en: 'English' };

const ko = {
	'site.name': 'SCLS Onstage',
	'footer.siteName': 'Subculture Link Stage (SCLS) for Onstage',
	'site.tagline': '한국·일본·글로벌 서브컬처 행사 캘린더',
	'nav.events': '행사 일정 목록',
	'nav.events.short': '일정',
	'nav.series': '행사 목록',
	'nav.series.short': '행사',
	'nav.label': '주 메뉴',
	'series.listDescription':
		'한국·일본 서브컬처 행사를 시리즈별로 모아 다음 회차와 지난 회차를 한눈에 보여줍니다.',
	'series.count': '{n}개 시리즈',
	'series.empty': '등록된 행사가 아직 없습니다.',
	'series.next': '다음 회차',
	'series.latest': '최근 회차',
	'series.noEditions': '아직 공개된 회차가 없어요',
	'series.founded': '{year}년 시작',
	'series.editionCount': '회차 {n}개',
	'series.editionCount.one': '회차 1개',
	'series.backToList': '행사 목록으로',
	'series.upcoming': '다가오는 회차',
	'series.upcoming.empty': '예정된 회차가 아직 없어요.',
	'series.history': '연혁',
	'series.historyNote': 'SCLS에 등록된 회차만 보여요. 그 이전 연혁은 차차 채워 갈게요.',
	'series.year': '{year}년',
	'series.yearUnknown': '날짜 미정',
	'series.metaDescription': '{title}의 다가오는 회차와 연도별 연혁을 한곳에서 확인하세요.',
	'series.viewSeries': '{title} 행사 목록 보기',
	'phase.ongoing': '진행 중',
	'phase.upcoming': '예정',
	'phase.postponed': '연기',
	'phase.ended': '종료',
	'phase.cancelled': '취소',

	'menu.settings': '설정',
	'menu.language': '언어',
	'menu.theme': '화면 모드',

	'theme.system': '시스템',
	'theme.light': '라이트',
	'theme.dark': '다크',

	'filter.all': '전체',
	'filter.country': '국가',
	'filter.country.KR': '한국',
	'filter.country.JP': '일본',
	'filter.from': '시작일 이후',
	'filter.to': '종료일 이전',
	'filter.reset': '초기화',
	'filter.open': '필터',
	'filter.close': '필터 닫기',
	'filter.showResults': '{n}개 행사 보기',
	'format.allOf': '{name} 전체',
	'format.empty': '{name} (행사 없음)',

	'subscribe.title': '캘린더 구독',
	'subscribe.google': 'Google Calendar에 추가',
	'subscribe.webcal': 'Apple 캘린더 (iPhone·Mac)',
	'subscribe.copy': '주소 복사 (다른 앱용)',
	'subscribe.copied': '복사됨',
	'subscribe.outlook': 'Outlook에 추가',
	'subscribe.file': '파일 받기 (한 번만 추가)',
	'subscribe.hint':
		'구독하면 새 행사와 변경이 자동으로 반영돼요. 반영 간격은 앱마다 달라요(Google은 반나절~하루).',

	'list.empty': '조건에 맞는 행사가 없습니다.',
	'list.count': '개 행사',
	'list.searchResults': '‘{q}’ 검색 결과',
	'list.showEnded': '종료된 행사 보기',

	'card.online': '온라인',
	'card.venueUnknown': '장소 미정',
	'card.dateUnknown': '일정 미정',
	'card.next': '다음 일정',
	'card.inProgress': '진행 중',
	'card.today': '오늘',
	'card.dday': 'D-{n}',
	'card.moreSchedules': '일정 {n}개 더 보기',
	'card.autoTranslated': '자동 번역',

	'status.DRAFT': '준비 중',
	'status.CONFIRMED': '확정',
	'status.CANCELLED': '취소',
	'status.POSTPONED': '연기',
	'status.ENDED': '종료',
	'status.ARCHIVED': '보관됨',

	'scheduleStatus.COMPLETED': '종료',
	'scheduleStatus.CANCELLED': '취소',
	'scheduleStatus.POSTPONED': '연기',

	'schedule.EVENT_START': '행사 시작',
	'schedule.EVENT_END': '행사 종료',
	'schedule.TICKET_OPEN': '티켓 판매 시작',
	'schedule.TICKET_CLOSE': '티켓 판매 종료',
	'schedule.LOTTERY_OPEN': '추첨 접수 시작',
	'schedule.LOTTERY_CLOSE': '추첨 접수 마감',
	'schedule.LOTTERY_RESULT': '추첨 결과 발표',
	'schedule.REGISTRATION_OPEN': '참가 신청 시작',
	'schedule.REGISTRATION_CLOSE': '참가 신청 마감',
	'schedule.STREAM_START': '스트리밍 시작',
	'schedule.STREAM_END': '스트리밍 종료',
	'schedule.ARCHIVE_END': '다시보기 종료',
	'schedule.MERCH_OPEN': '굿즈 판매 시작',
	'schedule.MERCH_CLOSE': '굿즈 판매 종료',
	'schedule.ANNOUNCEMENT': '공지',
	'schedule.untilSoldOut': '소진 시 마감',

	'url.OFFICIAL_SITE': '공식 사이트',
	'url.TICKET': '티켓 구매',
	'url.STREAMING': '스트리밍',
	'url.SNS': 'SNS',
	'url.PRESS': '보도자료',
	'url.OTHER': '관련 링크',

	'group.event-format': '행사 형식',
	'group.participation': '참가 방식',
	'group.ticketing': '티켓 방식',

	'detail.venue': '장소',
	'detail.organizers': '주최',
	'detail.schedule': '일정',
	'detail.tags': '태그',
	'detail.links': '링크',
	'detail.backToList': '목록으로',
	'detail.noDescription': '아직 등록된 설명이 없습니다.',
	'detail.translationNotice': '자동 번역 포함 — 공식 출처와 다를 수 있습니다.',
	'detail.cancelledNotice': '취소된 회차예요. 아래 일정과 티켓 정보는 기록으로만 남겨 둔 거예요.',
	'detail.endedNotice': '끝난 회차예요. 다음 회차는 시리즈 페이지에서 확인할 수 있어요.',
	'detail.series': '시리즈',
	'detail.map': '지도에서 보기',
	'map.naver': '네이버 지도',
	'map.kakao': '카카오맵',
	'map.google': '구글 지도',
	'detail.ticket': '티켓',
	'ticket.types': '권종·가격',
	'ticket.channels': '예매처',
	'ticket.audience.DOMESTIC': '국내',
	'ticket.audience.OVERSEAS': '해외',
	'ticket.priceTbd': '가격 미정',

	'role.HOST': '주최',
	'role.CO_HOST': '공동 주최',
	'role.SPONSOR': '후원',
	'role.MAIN_SPONSOR': '메인 스폰서',
	'role.SUPERVISOR': '주관',

	'search.placeholder': '행사 이름 검색',
	'search.button': '검색',

	'home.hero.title': '서브컬처 행사 일정, 한 곳에서 캘린더로',
	'home.hero.desc':
		'한국·일본·글로벌 공식 행사를 티켓 오픈, 추첨 발표 일정까지 한 번에 확인하고 내 캘린더에 그대로 담아 가세요.',
	'home.upcoming': '곧 열리는 행사',
	'home.upcoming.empty': '예정된 행사가 없습니다.',
	'home.viewAll': '전체 행사 보기',
	'home.promoted': '추천 행사',
	'home.promoted.placeholder': '광고 자리 (개발 모드에서만 보입니다)',
	'home.schedules': '티켓·신청 일정',
	'home.schedules.desc': '앞으로 다가오는 티켓 오픈, 추첨, 신청 일정입니다.',
	'home.schedules.empty': '예정된 티켓·신청 일정이 없습니다.',
	'home.subscribe.title': '캘린더로 받아보기',
	'home.subscribe.desc': '한 번 구독해 두면 새 행사와 일정 변경이 내 캘린더에 자동으로 반영됩니다.',

	'ad.label': '광고',

	'footer.about': 'SCLS는 한국·일본·글로벌 서브컬처 및 게임 관련 공식 행사 정보를 모아 제공합니다.',
	'footer.sourceLink': '프로젝트 저장소',
	'footer.icsAll': '전체 일정 구독',
	'footer.trademark': '행사명·로고 등 각 행사에 관한 권리는 해당 주최측에 있어요.',
	'footer.contact': '문의·제보',
	'footer.issues': 'GitHub Issues',
	'detail.changeNotice':
		'일정·가격은 주최측 사정으로 바뀔 수 있어요. 방문 전 공식 공지를 확인해 주세요.',

	'offline.title': '오프라인 상태예요',
	'offline.unsaved':
		'이 페이지는 아직 저장된 적이 없어서 지금은 볼 수 없어요. 전에 본 페이지는 통신이 끊겨도 열 수 있어요.',
	'error.title': '페이지를 열 수 없어요',
	'error.notFound': '찾는 페이지가 없어요',
	'error.desc': '주소가 바뀌었거나 잠시 문제가 생겼어요. 메인에서 다시 찾아 주세요.',
	'error.home': '메인으로',
	'saved.notice': '저장해 둔 내용을 보여 주고 있어요. 최신 정보가 아닐 수 있어요.',
	'saved.checkedAt': '마지막 확인 {time}',
	'saved.retry': '다시 불러오기',
	'update.available': '새 버전이 있어요. 새로 고치면 바로 적용돼요.',
	'update.apply': '새로 고침',
	'filter.invalidDate': '알아볼 수 없는 날짜가 있어서 그 기간 조건은 빼고 찾았어요.',
	'list.invalidQuery': '이 검색 조건으로는 찾을 수 없었어요. 조건을 바꾸거나 초기화해 주세요.',
	'state.on': '켜짐',
	'state.off': '꺼짐',
	'offline.notice': '오프라인 상태예요. 전에 본 내용을 보여 주고 있어서 최신 정보가 아닐 수 있어요.'
};

const ja: Record<keyof typeof ko, string> = {
	'site.name': 'SCLS Onstage',
	'footer.siteName': 'Subculture Link Stage (SCLS) for Onstage',
	'site.tagline': '韓国・日本・グローバルのサブカルチャーイベントカレンダー',
	'nav.events': '開催スケジュール',
	'nav.events.short': '日程',
	'nav.series': 'イベント一覧',
	'nav.series.short': 'イベント',
	'nav.label': 'メインメニュー',
	'series.listDescription':
		'韓国・日本のサブカルチャーイベントをシリーズごとにまとめ、次回と過去の開催をひと目で確認できます。',
	'series.count': '{n}シリーズ',
	'series.empty': '登録されたイベントはまだありません。',
	'series.next': '次回開催',
	'series.latest': '前回開催',
	'series.noEditions': '公開中の開催回はまだありません',
	'series.founded': '{year}年から開催',
	'series.editionCount': '{n}回',
	'series.editionCount.one': '1回',
	'series.backToList': 'イベント一覧へ',
	'series.upcoming': '今後の開催',
	'series.upcoming.empty': '予定されている開催回はまだありません。',
	'series.history': '開催履歴',
	'series.historyNote':
		'SCLSに登録されている開催回のみ表示しています。それ以前の履歴は順次追加します。',
	'series.year': '{year}年',
	'series.yearUnknown': '日程未定',
	'series.metaDescription': '{title}の今後の開催予定と年ごとの開催履歴をまとめて確認できます。',
	'series.viewSeries': '{title}のイベント一覧を見る',
	'phase.ongoing': '開催中',
	'phase.upcoming': '開催予定',
	'phase.postponed': '延期',
	'phase.ended': '終了',
	'phase.cancelled': '中止',

	'menu.settings': '設定',
	'menu.language': '言語',
	'menu.theme': '表示モード',

	'theme.system': 'システム',
	'theme.light': 'ライト',
	'theme.dark': 'ダーク',

	'filter.all': 'すべて',
	'filter.country': '国',
	'filter.country.KR': '韓国',
	'filter.country.JP': '日本',
	'filter.from': '開始日以降',
	'filter.to': '終了日以前',
	'filter.reset': 'リセット',
	'filter.open': '絞り込み',
	'filter.close': '絞り込みを閉じる',
	'filter.showResults': '{n}件のイベントを表示',
	'format.allOf': '{name}すべて',
	'format.empty': '{name}（イベントなし）',

	'subscribe.title': 'カレンダー購読',
	'subscribe.google': 'Googleカレンダーに追加',
	'subscribe.webcal': 'Appleカレンダー（iPhone・Mac）',
	'subscribe.copy': 'アドレスをコピー（他のアプリ用）',
	'subscribe.copied': 'コピーしました',
	'subscribe.outlook': 'Outlookに追加',
	'subscribe.file': 'ファイルを保存（1回だけ追加）',
	'subscribe.hint':
		'購読すると新しいイベントや変更が自動で反映されます。反映の間隔はアプリによって異なります（Googleは半日〜1日）。',

	'list.empty': '条件に合うイベントがありません。',
	'list.count': '件のイベント',
	'list.searchResults': '「{q}」の検索結果',
	'list.showEnded': '終了したイベントも表示',

	'card.online': 'オンライン',
	'card.venueUnknown': '会場未定',
	'card.dateUnknown': '日程未定',
	'card.next': '次の予定',
	'card.inProgress': '開催中',
	'card.today': '今日',
	'card.dday': 'あと{n}日',
	'card.moreSchedules': '他{n}件の予定を見る',
	'card.autoTranslated': '自動翻訳',

	'status.DRAFT': '準備中',
	'status.CONFIRMED': '確定',
	'status.CANCELLED': '中止',
	'status.POSTPONED': '延期',
	'status.ENDED': '終了',
	'status.ARCHIVED': 'アーカイブ',

	'scheduleStatus.COMPLETED': '終了',
	'scheduleStatus.CANCELLED': '中止',
	'scheduleStatus.POSTPONED': '延期',

	'schedule.EVENT_START': '開催開始',
	'schedule.EVENT_END': '開催終了',
	'schedule.TICKET_OPEN': 'チケット販売開始',
	'schedule.TICKET_CLOSE': 'チケット販売終了',
	'schedule.LOTTERY_OPEN': '抽選受付開始',
	'schedule.LOTTERY_CLOSE': '抽選受付終了',
	'schedule.LOTTERY_RESULT': '抽選結果発表',
	'schedule.REGISTRATION_OPEN': '参加申込開始',
	'schedule.REGISTRATION_CLOSE': '参加申込締切',
	'schedule.STREAM_START': '配信開始',
	'schedule.STREAM_END': '配信終了',
	'schedule.ARCHIVE_END': '見逃し配信終了',
	'schedule.MERCH_OPEN': 'グッズ販売開始',
	'schedule.MERCH_CLOSE': 'グッズ販売終了',
	'schedule.ANNOUNCEMENT': 'お知らせ',
	'schedule.untilSoldOut': 'なくなり次第終了',

	'url.OFFICIAL_SITE': '公式サイト',
	'url.TICKET': 'チケット購入',
	'url.STREAMING': '配信視聴',
	'url.SNS': 'SNS',
	'url.PRESS': 'プレスリリース',
	'url.OTHER': '関連リンク',

	'group.event-format': '開催形式',
	'group.participation': '参加形式',
	'group.ticketing': 'チケット方式',

	'detail.venue': '会場',
	'detail.organizers': '主催',
	'detail.schedule': 'スケジュール',
	'detail.tags': 'タグ',
	'detail.links': 'リンク',
	'detail.backToList': '一覧に戻る',
	'detail.noDescription': 'まだ説明が登録されていません。',
	'detail.translationNotice': '自動翻訳を含みます — 公式情報と異なる場合があります。',
	'detail.cancelledNotice':
		'中止になった開催回です。以下の日程・チケット情報は記録として残しています。',
	'detail.endedNotice': '終了した開催回です。次回の開催はシリーズのページで確認できます。',
	'detail.series': 'シリーズ',
	'detail.map': '地図で見る',
	'map.naver': 'NAVER Map',
	'map.kakao': 'カカオマップ',
	'map.google': 'Google マップ',
	'detail.ticket': 'チケット',
	'ticket.types': '券種・料金',
	'ticket.channels': '販売サイト',
	'ticket.audience.DOMESTIC': '国内',
	'ticket.audience.OVERSEAS': '海外',
	'ticket.priceTbd': '料金未定',

	'role.HOST': '主催',
	'role.CO_HOST': '共同主催',
	'role.SPONSOR': '後援',
	'role.MAIN_SPONSOR': 'メインスポンサー',
	'role.SUPERVISOR': '主管',

	'search.placeholder': 'イベント名で検索',
	'search.button': '検索',

	'home.hero.title': 'サブカルチャーイベントの日程を、ひとつのカレンダーに',
	'home.hero.desc':
		'韓国・日本・グローバルの公式イベントを、チケット発売や抽選発表の日程までまとめて確認。自分のカレンダーにそのまま取り込めます。',
	'home.upcoming': 'まもなく開催',
	'home.upcoming.empty': '予定されているイベントはありません。',
	'home.viewAll': 'すべてのイベントを見る',
	'home.promoted': 'おすすめイベント',
	'home.promoted.placeholder': '広告枠(開発モードでのみ表示されます)',
	'home.schedules': 'チケット・申込スケジュール',
	'home.schedules.desc': '今後のチケット発売・抽選・申込の日程です。',
	'home.schedules.empty': '予定されているチケット・申込の日程はありません。',
	'home.subscribe.title': 'カレンダーで受け取る',
	'home.subscribe.desc':
		'一度購読しておけば、新しいイベントや日程の変更がカレンダーに自動で反映されます。',

	'ad.label': '広告',

	'footer.about':
		'SCLSは韓国・日本・グローバルのサブカルチャー及びゲーム関連の公式イベント情報をまとめて提供します。',
	'footer.sourceLink': 'プロジェクトリポジトリ',
	'footer.icsAll': '全イベントを購読',
	'footer.trademark':
		'イベント名・ロゴなど各イベントに関する権利は、それぞれの主催者に帰属します。',
	'footer.contact': 'お問い合わせ・情報提供',
	'footer.issues': 'GitHub Issues',
	'detail.changeNotice':
		'日程・価格は主催者の都合により変更される場合があります。お出かけ前に公式のお知らせをご確認ください。',

	'offline.title': 'オフラインです',
	'offline.unsaved':
		'このページはまだ保存されていないため、今は表示できません。以前に表示したページはオフラインでも開けます。',
	'error.title': 'ページを開けません',
	'error.notFound': 'ページが見つかりません',
	'error.desc':
		'アドレスが変わったか、一時的な問題が発生しました。トップからもう一度お探しください。',
	'error.home': 'トップへ',
	'saved.notice': '保存済みの内容を表示しています。最新の情報ではない場合があります。',
	'saved.checkedAt': '最終確認 {time}',
	'saved.retry': '再読み込み',
	'update.available': '新しいバージョンがあります。再読み込みするとすぐに反映されます。',
	'update.apply': '再読み込み',
	'filter.invalidDate': '認識できない日付があったため、その期間の条件を除いて検索しました。',
	'list.invalidQuery': 'この条件では検索できませんでした。条件を変えるかリセットしてください。',
	'state.on': 'オン',
	'state.off': 'オフ',
	'offline.notice': 'オフラインです。以前に表示した内容のため、最新の情報ではない場合があります。'
};

const en: Record<keyof typeof ko, string> = {
	'site.name': 'SCLS Onstage',
	'footer.siteName': 'Subculture Link Stage (SCLS) for Onstage',
	'site.tagline': 'A calendar for Korean, Japanese, and global subculture events',
	'nav.events': 'Events',
	'nav.events.short': 'Events',
	'nav.series': 'Event series',
	'nav.series.short': 'Series',
	'nav.label': 'Main menu',
	'series.listDescription':
		'Korean and Japanese subculture events grouped by series, with upcoming and past editions at a glance.',
	'series.count': '{n} series',
	'series.empty': 'No events have been added yet.',
	'series.next': 'Next edition',
	'series.latest': 'Latest edition',
	'series.noEditions': 'No editions published yet',
	'series.founded': 'Since {year}',
	'series.editionCount': '{n} editions',
	'series.editionCount.one': '1 edition',
	'series.backToList': 'Back to event series',
	'series.upcoming': 'Upcoming editions',
	'series.upcoming.empty': 'No upcoming editions yet.',
	'series.history': 'History',
	'series.historyNote':
		'Only editions listed on SCLS are shown. Earlier history will be added over time.',
	'series.year': '{year}',
	'series.yearUnknown': 'Date TBA',
	'series.metaDescription': 'Upcoming editions and year-by-year history of {title} in one place.',
	'series.viewSeries': 'View {title} event series',
	'phase.ongoing': 'Happening now',
	'phase.upcoming': 'Upcoming',
	'phase.postponed': 'Postponed',
	'phase.ended': 'Ended',
	'phase.cancelled': 'Cancelled',

	'menu.settings': 'Settings',
	'menu.language': 'Language',
	'menu.theme': 'Appearance',

	'theme.system': 'System',
	'theme.light': 'Light',
	'theme.dark': 'Dark',

	'filter.all': 'All',
	'filter.country': 'Country',
	'filter.country.KR': 'Korea',
	'filter.country.JP': 'Japan',
	'filter.from': 'From',
	'filter.to': 'To',
	'filter.reset': 'Reset',
	'filter.open': 'Filters',
	'filter.close': 'Close filters',
	'filter.showResults': 'Show {n} events',
	'format.allOf': 'All {name}',
	'format.empty': '{name} (no events)',

	'subscribe.title': 'Subscribe',
	'subscribe.google': 'Add to Google Calendar',
	'subscribe.webcal': 'Apple Calendar (iPhone & Mac)',
	'subscribe.copy': 'Copy link (for other apps)',
	'subscribe.copied': 'Copied',
	'subscribe.outlook': 'Add to Outlook',
	'subscribe.file': 'Download file (adds once)',
	'subscribe.hint':
		'Subscribe to get new events and changes automatically. Update frequency depends on the app (Google: every 12–24 hours).',

	'list.empty': 'No events match these filters.',
	'list.count': ' events',
	'list.searchResults': 'Results for “{q}”',
	'list.showEnded': 'Show ended events',

	'card.online': 'Online',
	'card.venueUnknown': 'Venue TBA',
	'card.dateUnknown': 'Date TBA',
	'card.next': 'Next',
	'card.inProgress': 'Happening now',
	'card.today': 'Today',
	'card.dday': 'in {n} days',
	'card.moreSchedules': '{n} more dates',
	'card.autoTranslated': 'Auto-translated',

	'status.DRAFT': 'Draft',
	'status.CONFIRMED': 'Confirmed',
	'status.CANCELLED': 'Cancelled',
	'status.POSTPONED': 'Postponed',
	'status.ENDED': 'Ended',
	'status.ARCHIVED': 'Archived',

	'scheduleStatus.COMPLETED': 'Ended',
	'scheduleStatus.CANCELLED': 'Cancelled',
	'scheduleStatus.POSTPONED': 'Postponed',

	'schedule.EVENT_START': 'Event starts',
	'schedule.EVENT_END': 'Event ends',
	'schedule.TICKET_OPEN': 'Ticket sales open',
	'schedule.TICKET_CLOSE': 'Ticket sales close',
	'schedule.LOTTERY_OPEN': 'Lottery entry opens',
	'schedule.LOTTERY_CLOSE': 'Lottery entry closes',
	'schedule.LOTTERY_RESULT': 'Lottery results',
	'schedule.REGISTRATION_OPEN': 'Registration opens',
	'schedule.REGISTRATION_CLOSE': 'Registration closes',
	'schedule.STREAM_START': 'Stream starts',
	'schedule.STREAM_END': 'Stream ends',
	'schedule.ARCHIVE_END': 'Archive viewing ends',
	'schedule.MERCH_OPEN': 'Merch sales open',
	'schedule.MERCH_CLOSE': 'Merch sales close',
	'schedule.ANNOUNCEMENT': 'Announcement',
	'schedule.untilSoldOut': 'until sold out',

	'url.OFFICIAL_SITE': 'Official site',
	'url.TICKET': 'Buy tickets',
	'url.STREAMING': 'Watch stream',
	'url.SNS': 'SNS',
	'url.PRESS': 'Press release',
	'url.OTHER': 'Related link',

	'group.event-format': 'Event format',
	'group.participation': 'Participation',
	'group.ticketing': 'Ticketing',

	'detail.venue': 'Venue',
	'detail.organizers': 'Organizers',
	'detail.schedule': 'Schedule',
	'detail.tags': 'Tags',
	'detail.links': 'Links',
	'detail.backToList': 'Back to list',
	'detail.noDescription': 'No description yet.',
	'detail.translationNotice': 'Includes machine translation — may differ from the official source.',
	'detail.cancelledNotice':
		'This edition was cancelled. The schedule and ticket details below are kept for reference only.',
	'detail.endedNotice': 'This edition has ended. Check the series page for the next edition.',
	'detail.series': 'Series',
	'detail.map': 'View on map',
	'map.naver': 'Naver Map',
	'map.kakao': 'Kakao Map',
	'map.google': 'Google Maps',
	'detail.ticket': 'Tickets',
	'ticket.types': 'Ticket types & prices',
	'ticket.channels': 'Where to buy',
	'ticket.audience.DOMESTIC': 'Domestic',
	'ticket.audience.OVERSEAS': 'Overseas',
	'ticket.priceTbd': 'Price TBA',

	'role.HOST': 'Host',
	'role.CO_HOST': 'Co-host',
	'role.SPONSOR': 'Sponsor',
	'role.MAIN_SPONSOR': 'Main sponsor',
	'role.SUPERVISOR': 'Supervisor',

	'search.placeholder': 'Search events',
	'search.button': 'Search',

	'home.hero.title': 'Subculture event dates, all in one calendar',
	'home.hero.desc':
		'Official events in Korea, Japan and beyond — including ticket sales and lottery results — ready to add to your own calendar.',
	'home.upcoming': 'Coming up',
	'home.upcoming.empty': 'No upcoming events.',
	'home.viewAll': 'View all events',
	'home.promoted': 'Featured events',
	'home.promoted.placeholder': 'Ad slot (visible in development mode only)',
	'home.schedules': 'Tickets & sign-ups',
	'home.schedules.desc': 'Upcoming ticket sales, lotteries and sign-up dates.',
	'home.schedules.empty': 'No upcoming ticket or sign-up dates.',
	'home.subscribe.title': 'Get it in your calendar',
	'home.subscribe.desc':
		'Subscribe once and new events and schedule changes show up in your calendar automatically.',

	'ad.label': 'Ad',

	'footer.about':
		'SCLS collects official subculture and game event information across Korea, Japan, and worldwide.',
	'footer.sourceLink': 'Project repository',
	'footer.icsAll': 'Subscribe to all events',
	'footer.trademark':
		'Event names, logos, and related rights belong to their respective organizers.',
	'footer.contact': 'Contact & reports',
	'footer.issues': 'GitHub Issues',
	'detail.changeNotice':
		"Dates and prices may change at the organizer's discretion. Please check the official announcements before you go.",

	'offline.title': "You're offline",
	'offline.unsaved':
		"This page hasn't been saved yet, so it can't be shown right now. Pages you've viewed before still open offline.",
	'error.title': "This page can't be opened",
	'error.notFound': 'Page not found',
	'error.desc':
		'The address may have changed, or something went wrong for a moment. Try finding it again from the home page.',
	'error.home': 'Go to home',
	'saved.notice': 'Showing saved content, so it may be out of date.',
	'saved.checkedAt': 'last checked {time}',
	'saved.retry': 'Reload',
	'update.available': 'A new version is available. Reload to update.',
	'update.apply': 'Reload',
	'filter.invalidDate': "One of the dates couldn't be read, so that date filter was left out.",
	'list.invalidQuery': "These filters couldn't be used. Change or reset them and try again.",
	'state.on': 'on',
	'state.off': 'off',
	'offline.notice': "You're offline. This is what you viewed earlier, so it may be out of date."
};

const dictionaries: Record<Locale, Record<string, string>> = { ko, ja, en };

export type MessageKey = keyof typeof ko;

// key는 보통 MessageKey 리터럴이지만, status.${status}처럼 API 값을 그대로 이어붙여
// 만드는 동적 키도 받는다 — 그런 값은 문자열 리터럴 유니언으로 좁힐 수 없어서 string도 허용한다.
// 사전에 없는 키는 마지막 수단으로 키 자체를 보여준다(문구가 통째로 빠지는 것보다 낫다).
export function t(locale: Locale, key: MessageKey | (string & {})): string {
	return dictionaries[locale]?.[key] ?? ko[key as MessageKey] ?? key;
}

/** "D-{n}"처럼 {이름} 자리표시자가 들어 있는 문구에 값을 채운다. 값이 없는 자리표시자는 그대로 둔다. */
export function tv(
	locale: Locale,
	key: MessageKey | (string & {}),
	vars: Record<string, string | number>
): string {
	return t(locale, key).replace(/\{(\w+)\}/g, (match, name: string) =>
		name in vars ? String(vars[name]) : match
	);
}

/** 로케일이 붙지 않은 절대 경로(예: '/events/agf-2026')를 그 로케일의 실제 경로로 바꾼다. */
export function localeHref(locale: Locale, path: string): string {
	if (locale === DEFAULT_LOCALE) return path;
	// 루트는 `/ja/`가 아니라 `/ja`다 — 슬래시가 붙은 주소는 308로 `/ja`로 넘어가므로 canonical·sitemap에 쓰면 안 된다.
	return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

/** 현재 경로에서 로케일 접두사를 떼어낸 "로케일 없는" 경로를 돌려준다. */
export function stripLocale(pathname: string): string {
	for (const locale of PREFIXED_LOCALES) {
		if (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)) {
			return pathname.slice(locale.length + 1) || '/';
		}
	}
	return pathname;
}
