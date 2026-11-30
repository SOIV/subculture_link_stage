# 이름 번역 출처 감사 — 2026년 11월

> 이름·언어·출처를 고르는 현재 기준은 [naming-locale-source-standard.md](../../plan/12-data-naming-locale-source-standard.md)를 따른다. 이 문서는 2026-11 감사 기록이다.

조사·적용일: 2026-11-29(KST). **후속: 오너가 허용한 일본어 ko 이름 13개를 한국어로 수정 완료했다(문서 끝의 후속 적용 절).** 브랜치 `SOIV/scls-data-fill-details`. 기존 미완성 조사·seed 파일을 검토해 이어서 적용했으며 커밋하고 푸시하지 않는다.

## 1차 감사 결과

- 시리즈 16·회차 130·장소 54의 ko/ja/en 600개 이름을 검토했다. 기존 이름 476개에서 빈 언어 행 124개(ja 56·en 68)를 추가해 세 언어의 NULL/빈 이름 누락은 0개다. 한국어 빈 행은 처음부터 0개였다.
- 출처 묶음: 110행의 `translationSource`/`translationStatus`만 변경했다. `OFFICIAL / VERIFIED → MACHINE / REVIEW_REQUIRED` 100행, `MACHINE / VERIFIED → MACHINE / REVIEW_REQUIRED` 2행, `HUMAN / VERIFIED → HUMAN / REVIEW_REQUIRED` 8행이다. HUMAN 작성 이력은 보존하면서 기존 Onstage의 검수 경고를 켰다.
- 이름 묶음: 공식 근거를 확인한 새 이름 35개는 `OFFICIAL / VERIFIED`, 자연스러운 번역·통용 표기 89개는 `MACHINE / REVIEW_REQUIRED`로 추가했다. 빈 title을 가진 기존 행은 없어 기존 행 채우기는 0개다.
- 적용 후 대상 이름은 `OFFICIAL / VERIFIED` 257개, `MACHINE / REVIEW_REQUIRED` 335개, `HUMAN / REVIEW_REQUIRED` 8개다. 기존 비어 있지 않은 title 838개(다른 엔터티 번역 포함) 모두 보존, 삭제·예상 밖 기존 필드 변경 0개다.
- 공개 API에서 세 언어 이름 600개와 상세 표본 3개(603회), 회차 번역 메타데이터 393회 대조에 실패 0개다. 운영 Onstage 카드·상세의 자동번역 표시도 확인했다.

## 범위와 판정 기준

기존 값 변경의 허용 범위는 source/status 두 칸뿐이다. 메타데이터 dry run에 title·summary·description·address·sourceLocale·reviewedAt·canonicalName·행사 일정 등 다른 필드 변경 또는 생성·삭제가 섞이면 거부하도록 분리했다. 두 번째 묶음은 새 로케일 행 또는 정확한 NULL/빈 문자열 title만 허용하고, 공백을 포함한 비어 있지 않은 기존 이름은 덮어쓰지 않는다.

OFFICIAL은 주최측·시설·운영기관의 공식 본문 또는 공식 SNS에서 저장 명칭을 확인한 경우에만 유지했다. 언어별로 확인하며 공백·문장부호·대소문자 차이, 공식 약칭/소속 기관 병기는 따로 설명했다. 공식 일본어 본문의 영문 브랜드명은 원문 그대로 제공된 명칭으로 대조했고, 한국어 페이지가 없는 이름을 임의 음역해 OFFICIAL로 간주하지 않았다. 소매점 COMIC1 자료는 주최측 회차별 공식 서클 목록으로 교체했다. 언론 기사만 확보한 일러스타16 한국어 이름은 OFFICIAL 근거로 쓰지 않고 검수 표시로 바꿨다. PlayX4의 경기도 자료는 공동 주최기관 자료, WONDERLIVET의 Ticketlink 페이지는 주최측 제공 공식 예매 상품의 명칭이다.

EntityLocalization의 출처는 title뿐 아니라 같은 행의 주소·설명에도 적용된다. 예를 들어 Tokyo Dome 영어 이름이 공식 본문과 같아도 이미 MACHINE인 영어 주소 행 전체를 OFFICIAL로 승격하지 않았다. 그러한 경우 공식 이름 근거는 검토 JSON에 남기되 기존 MACHINE 출처를 유지했다. HUMAN 8개 역시 자동생성으로 바꿔 기록하지 않았다. 이 둘 모두 `REVIEW_REQUIRED`라 현재 Onstage에서 자동번역/검수 경고가 나타난다.

## 적용 전 읽기 전용 현황

최초 전체 현황 (`scls-platform/docs/data/translation-source-before-2026-11.json`)과 적용 직전 재조회(2026-11-29T12:39:14.619Z)의 엔터티·이름·메타데이터가 동일했다. 각 행의 ID, ko/ja/en 문자열, source, status, sourceLocale는 현황 JSON에 보존했다.

| 대상 | 개수 | 기존 이름 | 빠진 ko | 빠진 ja | 빠진 en |
| --- | --- | --- | --- | --- | --- |
| EVENT_SERIES | 16 | 46 | 0 | 1 | 1 |
| EVENT | 130 | 271 | 0 | 53 | 66 |
| VENUE | 54 | 159 | 0 | 2 | 1 |

기존 출처는 OFFICIAL 322·MACHINE 146·HUMAN 8개였다. 상태 VERIFIED를 쓰던 MACHINE 2개 때문에 원래 자동번역 배지가 숨겨져 있었다. 공식 이름 근거를 확인한 기존 OFFICIAL 222개는 유지했다.

### Backstage의 일본어 표시와 한국어 누락 구분

운영 Backstage 브라우저는 현재 로그인 화면이어서 인증을 우회하지 않았다. DB 읽기와 같은 브랜치의 화면/API 코드를 대조했다. 시리즈 목록은 pickSeriesDisplayName (`scls-platform/apps/api/src/lib/series-display-name.ts`)의 `primaryLocale → ko → ja → en`을 쓰며, 장소 목록은 VenuesPage (`scls-platform/apps/backstage/src/routes/VenuesPage.tsx`)의 `canonicalName`을 직접 쓴다. 아래 예시는 한국어 행이 없는 사례가 아니다. 기본 언어·canonicalName을 한국어로 덮어쓰지 않았다.

| 대상 | Backstage 기준 표시 | 기존 ko title | 판정 |
| --- | --- | --- | --- |
| wonder-festival | ワンダーフェスティバル | Wonder Festival | ko 행 존재; 한국어 음역은 없음, 기존 비어 있지 않은 문자열 보존 |
| comitia | コミティア | COMITIA | ko 행 존재; 한국어 음역은 없음, 기존 문자열 보존 |
| tokyo-big-sight | 東京ビッグサイト | 도쿄 빅사이트 | 한국어 이름 이미 존재(MACHINE / REVIEW_REQUIRED) |
| tokyo-dome | 東京ドーム | 도쿄 돔 | 한국어 이름 이미 존재(MACHINE / REVIEW_REQUIRED) |

한국어 칸에 한글이 없는 시리즈 전체 목록:

| 시리즈 | ko title | 적용 전 source / status |
| --- | --- | --- |
| agf | Anime x Game Festival (AGF) | OFFICIAL / VERIFIED |
| comic1 | COMIC1 | OFFICIAL / VERIFIED |
| comitia | COMITIA | OFFICIAL / VERIFIED |
| ffxiv-orchestra-concert | FINAL FANTASY XIV ORCHESTRA CONCERT | OFFICIAL / VERIFIED |
| hololive-super-expo | hololive SUPER EXPO | OFFICIAL / VERIFIED |
| wonder-festival | Wonder Festival | OFFICIAL / VERIFIED |
| wonderlivet | WONDERLIVET | OFFICIAL / VERIFIED |

1차 감사 시점에는 아래 13개 회차의 ko 칸에 일본어 원문이 있었다. 당시에는 문자열 변경 권한이 없어 검수 경고만 붙였다. **이후 같은 날 오너가 이 13개 기존 이름 변경을 명시적으로 허용해, 문서 끝의 후속 적용에서 모두 한국어로 수정했다.** 아래 표와 1차 계획·검토 JSON은 당시 상태의 이력으로 보존한다.

| 회차 | ko 칸의 기존 일본어 문자열 |
| --- | --- |
| comiket-104 | コミックマーケット104 |
| comiket-105 | コミックマーケット105 |
| comiket-106 | コミックマーケット106 |
| comiket-107 | コミックマーケット107 |
| comitia-n-2026 | コミティアN |
| ffxiv-fan-festival-2024-tokyo | ファイナルファンタジーXIV ファンフェスティバル 2024 in 東京 |
| ffxiv-fan-festival-2026-tokyo | ファイナルファンタジーXIV ファンフェスティバル 2026 in TOKYO |
| wonder-festival-2024-summer | ワンダーフェスティバル2024[夏] |
| wonder-festival-2024-winter | ワンダーフェスティバル2024[冬] |
| wonder-festival-2025-summer | ワンダーフェスティバル2025[夏] |
| wonder-festival-2025-winter | ワンダーフェスティバル2025[冬] |
| wonder-festival-2026-summer | ワンダーフェスティバル2026[夏] |
| wonder-festival-2026-winter | ワンダーフェスティバル2026[冬] |


## 출처·상태 변경 전체 목록

메타데이터 dry run (`scls-platform/docs/data/translation-source-metadata-plan-2026-11.json`) SHA256: `33d813525a27b35e5125841b92079ca0bb191907fd9252b2df293bb39fa85a5d`. 기존 문자열은 모두 동일하다. 근거 미확보는 공식 명칭이 존재하지 않는다는 절대적 주장 대신, 이번 조사에서 저장 명칭을 해당 언어의 직접 공식 표기로 확인하지 못했다는 뜻이다.

| 종류 | slug | 언어 | 보존한 이름 | 적용 전 | 적용 후 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| EVENT_SERIES | agf | ja | Anime x Game Festival (AGF) | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT_SERIES | anime-japan | ko | 애니메 재팬 (AnimeJapan) | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT_SERIES | comic-market | ko | 코믹마켓 | MACHINE / VERIFIED | MACHINE / REVIEW_REQUIRED | 이름의 공식 표기는 확인했으나 기존 로케일 행의 주소·설명 등 번역 출처 MACHINE을 보존하고 검수 경고 표시 |
| EVENT_SERIES | comic-world | ja | Comic World | MACHINE / VERIFIED | MACHINE / REVIEW_REQUIRED | 공식 명칭 직접 근거 미확보; 기존 MACHINE 출처 보존 및 검수 경고 표시 |
| EVENT_SERIES | comic-world | en | Comic World | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT_SERIES | comic1 | ko | COMIC1 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT_SERIES | comitia | ko | COMITIA | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT_SERIES | ffxiv-orchestra-concert | ko | FINAL FANTASY XIV ORCHESTRA CONCERT | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT_SERIES | g-star | ja | G-STAR | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT_SERIES | hololive-super-expo | ko | hololive SUPER EXPO | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT_SERIES | illustar-fes | ja | ILLUSTAR FES | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT_SERIES | illustar-fes | en | ILLUSTAR FES | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT_SERIES | playx4 | ja | PlayX4 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT_SERIES | tokyo-game-show | ko | 도쿄 게임쇼 (TGS) | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT_SERIES | wonder-festival | ko | Wonder Festival | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT_SERIES | wonderlivet | ja | WONDERLIVET | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | agf-2026 | ja | Anime x Game Festival 2026 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | anime-japan-2024 | ko | AnimeJapan 2024 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | anime-japan-2025 | ko | AnimeJapan 2025 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | animejapan-2026 | ko | AnimeJapan 2026 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | animejapan-2027 | ko | AnimeJapan 2027 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-338-suwon | ko | 코믹월드 338 수원 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 원어를 바탕으로 재구성한 저장 이름의 직접 공식 표기 근거 미확보; 문자열을 보존하고 검수 경고 표시 |
| EVENT | comic-world-busan-125-2024 | ko | 125회 부산코믹월드 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 원어를 바탕으로 재구성한 저장 이름의 직접 공식 표기 근거 미확보; 문자열을 보존하고 검수 경고 표시 |
| EVENT | comic-world-seoul-179-2024 | ko | 179회 서울코믹월드 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 원어를 바탕으로 재구성한 저장 이름의 직접 공식 표기 근거 미확보; 문자열을 보존하고 검수 경고 표시 |
| EVENT | comic-world-winter-2024 | ko | 코믹월드 2024 WINTER | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 원어를 바탕으로 재구성한 저장 이름의 직접 공식 표기 근거 미확보; 문자열을 보존하고 검수 경고 표시 |
| EVENT | comic1-24 | ko | COMIC1☆24 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic1-25 | ko | COMIC1☆25 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic1-26 | ko | COMIC1☆26 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic1-27 | ko | COMIC1☆27 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic1-28 | ko | COMIC1☆28 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic1-29 | ko | COMIC1☆29 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic1-30 | ko | COMIC1☆30 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comiket-104 | ko | コミックマーケット104 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comiket-105 | ko | コミックマーケット105 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comiket-106 | ko | コミックマーケット106 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comiket-107 | ko | コミックマーケット107 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-147 | ko | COMITIA147 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-148 | ko | COMITIA148 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-149 | ko | COMITIA149 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-150 | ko | COMITIA150 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-151 | ko | COMITIA151 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-152 | ko | COMITIA152 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-153 | ko | COMITIA153 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-154 | ko | COMITIA154 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-155 | ko | COMITIA155 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-156 | ko | COMITIA156 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-157 | ko | COMITIA157 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-158 | ko | COMITIA158 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-159 | ko | COMITIA159 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-160 | ko | COMITIA160 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comitia-n-2026 | ko | コミティアN | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | ffxiv-fan-festival-2024-tokyo | ko | ファイナルファンタジーXIV ファンフェスティバル 2024 in 東京 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | ffxiv-fan-festival-2026-tokyo | ko | ファイナルファンタジーXIV ファンフェスティバル 2026 in TOKYO | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | ffxiv-orchestra-concert-2025-tokyo | ko | FINAL FANTASY XIV ORCHESTRA CONCERT 2025 -Eorzean Symphony- | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | ffxiv-orchestra-concert-2027-seoul | ko | FINAL FANTASY XIV ORCHESTRA CONCERT 2027 -Eorzean Symphony- | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | ffxiv-orchestra-concert-2027-seoul | ja | FINAL FANTASY XIV ORCHESTRA CONCERT 2027 -Eorzean Symphony- | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | g-star-2025 | ko | G-STAR 2025 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | g-star-2025 | en | G-STAR 2025 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 원어를 바탕으로 재구성한 저장 이름의 직접 공식 표기 근거 미확보; 문자열을 보존하고 검수 경고 표시 |
| EVENT | g-star-2026 | ja | G-STAR 2026 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | hololive-5th-fes-2024 | ko | hololive 5th fes. Capture the Moment | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | hololive-6th-fes-2025 | ko | hololive 6th fes. Color Rise Harmony | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | hololive-7th-fes-2026 | ko | hololive 7th fes. Ridin’ on Dreams | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | hololive-8th-fes-2027 | ko | hololive 8th fes. Brand-New Fanfare Supported By LAWSON | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | hololive-super-expo-2024 | ko | hololive SUPER EXPO 2024 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | hololive-super-expo-2025 | ko | hololive SUPER EXPO 2025 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | hololive-super-expo-2026 | ko | hololive SUPER EXPO 2026 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | hololive-super-expo-2027 | ko | hololive SUPER EXPO 2027 Supported By BANDAI | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-11 | ja | ILLUSTAR FES 11 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-11 | en | ILLUSTAR FES 11 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-12 | ja | ILLUSTAR FES 12 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-12 | en | ILLUSTAR FES 12 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-13 | ja | ILLUSTAR FES 13 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-13 | en | ILLUSTAR FES 13 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-14 | ja | ILLUSTAR FES 14 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-14 | en | ILLUSTAR FES 14 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-15 | ja | ILLUSTAR FES 15 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-15 | en | ILLUSTAR FES 15 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-16 | ko | 일러스타 페스 16 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 언론 기사만 확보되어 주최측의 직접 공식 이름 근거로 삼지 않음; 기존 문자열 보존 및 검수 경고 표시 |
| EVENT | illustar-fes-5 | ko | 일러스타 페스 5 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 원어를 바탕으로 재구성한 저장 이름의 직접 공식 표기 근거 미확보; 문자열을 보존하고 검수 경고 표시 |
| EVENT | illustar-petit-gstar-2023 | ko | 일러스타 쁘띠 in G-STAR 2023 | HUMAN / VERIFIED | HUMAN / REVIEW_REQUIRED | 기존 HUMAN 작성 출처 보존; 공식 명칭 원문 직접 근거 미확보로 검수 경고 표시 |
| EVENT | illustar-petit-gstar-2024 | ko | 일러스타 쁘띠 in G-STAR 2024 | HUMAN / VERIFIED | HUMAN / REVIEW_REQUIRED | 기존 HUMAN 작성 출처 보존; 공식 명칭 원문 직접 근거 미확보로 검수 경고 표시 |
| EVENT | illustar-petit-gxg-2024 | ko | 일러스타 쁘띠 in GXG 2024 | HUMAN / VERIFIED | HUMAN / REVIEW_REQUIRED | 기존 HUMAN 작성 출처 보존; 공식 명칭 원문 직접 근거 미확보로 검수 경고 표시 |
| EVENT | illustar-petit-gxg-2025 | ko | 일러스타 쁘띠 in GXG 2025 | HUMAN / VERIFIED | HUMAN / REVIEW_REQUIRED | 기존 HUMAN 작성 출처 보존; 공식 명칭 원문 직접 근거 미확보로 검수 경고 표시 |
| EVENT | illustar-petit-gxg-2026 | ko | 에픽세븐 X 일러스타 쁘띠 in GXG 2026 | HUMAN / VERIFIED | HUMAN / REVIEW_REQUIRED | 기존 HUMAN 작성 출처 보존; 공식 명칭 원문 직접 근거 미확보로 검수 경고 표시 |
| EVENT | illustar-petit-ief-2026 | ko | 일러스타 페스 쁘띠 in IEF 2026 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 원어를 바탕으로 재구성한 저장 이름의 직접 공식 표기 근거 미확보; 문자열을 보존하고 검수 경고 표시 |
| EVENT | illustar-petit-jeonbuk-2024 | ko | 전북 서브컬처 게임 페스티벌 2024 with 일러스타 페스 | HUMAN / VERIFIED | HUMAN / REVIEW_REQUIRED | 기존 HUMAN 작성 출처 보존; 공식 명칭 원문 직접 근거 미확보로 검수 경고 표시 |
| EVENT | illustar-petit-suncheon-2025 | ko | 일러스타 쁘띠 순천 올 텐가 | HUMAN / VERIFIED | HUMAN / REVIEW_REQUIRED | 기존 HUMAN 작성 출처 보존; 공식 명칭 원문 직접 근거 미확보로 검수 경고 표시 |
| EVENT | illustar-petit-wefe-2026 | ko | 일러스타 페스 쁘띠 in WEFE 2026 | HUMAN / VERIFIED | HUMAN / REVIEW_REQUIRED | 기존 HUMAN 작성 출처 보존; 공식 명칭 원문 직접 근거 미확보로 검수 경고 표시 |
| EVENT | tokyo-game-show-2024 | ko | TOKYO GAME SHOW 2024 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | tokyo-game-show-2025 | ko | TOKYO GAME SHOW 2025 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2024-summer | ko | ワンダーフェスティバル2024[夏] | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2024-winter | ko | ワンダーフェスティバル2024[冬] | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2025-summer | ko | ワンダーフェスティバル2025[夏] | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2025-winter | ko | ワンダーフェスティバル2025[冬] | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2026-summer | ko | ワンダーフェスティバル2026[夏] | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2026-winter | ko | ワンダーフェスティバル2026[冬] | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2027-winter | ko | Wonder Festival 2027 Winter | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonderlivet-2026 | ja | WONDERLIVET 2026 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 원어를 바탕으로 재구성한 저장 이름의 직접 공식 표기 근거 미확보; 문자열을 보존하고 검수 경고 표시 |
| VENUE | bexco | ja | BEXCO | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | coex | ja | COEX | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | exco | ja | EXCO | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | intex-osaka | en | INTEX Osaka | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | jeonju-indoor-gymnasium | ko | 전주실내체육관 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | kintex | ja | KINTEX | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | kspo-dome | ja | KSPO DOME | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | pangyo-station-plaza | ko | 판교역 광장 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | pia-arena-mm | en | PIA ARENA MM | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | saitama-super-arena | en | GMO ARENA saitama (Saitama Super Arena) | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | setec | ja | SETEC | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | suncheon-ocheon-green-plaza | ko | 순천 오천그린광장 | OFFICIAL / VERIFIED | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |


## 새로 채운 이름 전체 목록

이름 dry run (`scls-platform/docs/data/translation-source-names-plan-2026-11.json`) SHA256: `3bbe0d6f01b0f50fa722ffbac1b0e174a091576851b74bcc9f5a0a7e903f0e96`. 새 행 124개, 기존 title 변경/빈 칸 보완/삭제 0개. 공식 근거가 없는 새 이름은 모두 MACHINE으로 표시했다.

| 종류 | slug | 언어 | 새 이름 | source / status | 근거 또는 판정 |
| --- | --- | --- | --- | --- | --- |
| EVENT_SERIES | ffxiv-fan-festival | ja | ファイナルファンタジーXIV ファンフェスティバル | OFFICIAL / VERIFIED | [공식1](https://fanfest.finalfantasyxiv.com/2026/jp/about/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | ffxiv-fan-festival | en | FINAL FANTASY XIV Fan Festival | OFFICIAL / VERIFIED | [공식1](https://fanfest.finalfantasyxiv.com/2014/na/faq.php) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | agf-2024 | ja | Anime X Game Festival 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | agf-2025 | ja | Anime X Game Festival 2025 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | anime-japan-2024 | ja | AnimeJapan 2024 | OFFICIAL / VERIFIED | [공식1](https://anime-japan.jp/2024/about/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | anime-japan-2025 | ja | AnimeJapan 2025 | OFFICIAL / VERIFIED | [공식1](https://anime-japan.jp/2025/about/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-317-busan | ja | コミックワールド 317 釜山 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-317-busan | en | Comic World 317 Busan | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-318-ilsan | ja | コミックワールド 318 一山 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-318-ilsan | en | Comic World 318 Ilsan | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-319-busan | ja | コミックワールド 319 釜山 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-319-busan | en | Comic World 319 Busan | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-320-suwon | ja | コミックワールド 320 水原 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-320-suwon | en | Comic World 320 Suwon | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-321-cheongju | ja | コミックワールド 321 清州 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-321-cheongju | en | Comic World 321 Cheongju | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-323-ulsan | ja | コミックワールド 323 蔚山 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-323-ulsan | en | Comic World 323 Ulsan | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-324-ilsan | ja | コミックワールド 324 一山 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-324-ilsan | en | Comic World 324 Ilsan | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-325-suwon | ja | コミックワールド 325 水原 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-325-suwon | en | Comic World 325 Suwon | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-326-daegu | ja | コミックワールド 326 大邱 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-326-daegu | en | Comic World 326 Daegu | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-busan-123-2024 | ja | コミックワールド 123 釜山 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-busan-123-2024 | en | Comic World 123 Busan 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-busan-124-2024 | ja | コミックワールド 124 釜山 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-busan-124-2024 | en | Comic World 124 Busan 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-busan-125-2024 | ja | コミックワールド 125 釜山 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-busan-125-2024 | en | Comic World 125 Busan 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-daegu-11-2024 | ja | コミックワールド 11 大邱 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-daegu-11-2024 | en | Comic World 11 Daegu 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-seoul-176-2024 | ja | コミックワールド 176 ソウル 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-seoul-176-2024 | en | Comic World 176 Seoul 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-seoul-177-2024 | ja | コミックワールド 177 ソウル 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-seoul-177-2024 | en | Comic World 177 Seoul 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-seoul-179-2024 | ja | コミックワールド 179 ソウル 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-seoul-179-2024 | en | Comic World 179 Seoul 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-summer-2024 | ja | コミックワールド 夏 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-summer-2024 | en | Comic World SUMMER 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-summer-2025 | ja | コミックワールド 夏 2025 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-summer-2025 | en | Comic World SUMMER 2025 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-winter-2024 | ja | コミックワールド 冬 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-winter-2024 | en | Comic World WINTER 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-winter-2025 | ja | コミックワールド 冬 2025 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic-world-winter-2025 | en | Comic World WINTER 2025 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | comic1-24 | en | COMIC1☆24 | OFFICIAL / VERIFIED | [공식1](https://www.comic1.jp/CM24_circle_list.htm) (ja; 주최측 공식 회차별 서클 목록 제목의 COMIC1☆회차 브랜드명 직접 확인) |
| EVENT | comic1-25 | en | COMIC1☆25 | OFFICIAL / VERIFIED | [공식1](https://www.comic1.jp/CM25_circle_list.htm) (ja; 주최측 공식 회차별 서클 목록 제목의 COMIC1☆회차 브랜드명 직접 확인) |
| EVENT | comic1-26 | en | COMIC1☆26 | OFFICIAL / VERIFIED | [공식1](https://www.comic1.jp/CM26_circle_list.htm) (ja; 주최측 공식 회차별 서클 목록 제목의 COMIC1☆회차 브랜드명 직접 확인) |
| EVENT | comic1-27 | en | COMIC1☆27 | OFFICIAL / VERIFIED | [공식1](https://www.comic1.jp/CM27_circle_list.htm) (ja; 주최측 공식 회차별 서클 목록 제목의 COMIC1☆회차 브랜드명 직접 확인) |
| EVENT | comic1-28 | en | COMIC1☆28 | OFFICIAL / VERIFIED | [공식1](https://www.comic1.jp/CM28_circle_list.htm) (ja; 주최측 공식 회차별 서클 목록 제목의 COMIC1☆회차 브랜드명 직접 확인) |
| EVENT | comic1-29 | en | COMIC1☆29 | OFFICIAL / VERIFIED | [공식1](https://www.comic1.jp/CM29_circle_list.htm) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comiket-104 | en | Comic Market 104 | OFFICIAL / VERIFIED | [공식1](https://www.comiket.co.jp/info-a/TAFO/C104TAFO/cmkfor.html) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comiket-105 | en | Comic Market 105 | OFFICIAL / VERIFIED | [공식1](https://www.comiket.co.jp/info-a/TAFO/C105TAFO/cmkfor.html) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comiket-106 | en | Comic Market 106 | OFFICIAL / VERIFIED | [공식1](https://www.comiket.co.jp/info-a/TAFO/C106TAFO/cmkfor.html) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comiket-107 | en | Comic Market 107 | OFFICIAL / VERIFIED | [공식1](https://www.comiket.co.jp/info-a/TAFO/C107TAFO/index.html) (en; 공식 해당 언어 페이지의 행사·시설 명칭 확인) |
| EVENT | comitia-147 | en | COMITIA147 | OFFICIAL / VERIFIED | [공식1](https://www.comitia.co.jp/history/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-148 | en | COMITIA148 | OFFICIAL / VERIFIED | [공식1](https://www.comitia.co.jp/history/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-149 | en | COMITIA149 | OFFICIAL / VERIFIED | [공식1](https://www.comitia.co.jp/history/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-150 | en | COMITIA150 | OFFICIAL / VERIFIED | [공식1](https://www.comitia.co.jp/history/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-151 | en | COMITIA151 | OFFICIAL / VERIFIED | [공식1](https://www.comitia.co.jp/history/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-152 | en | COMITIA152 | OFFICIAL / VERIFIED | [공식1](https://www.comitia.co.jp/history/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-153 | en | COMITIA153 | OFFICIAL / VERIFIED | [공식1](https://www.comitia.co.jp/history/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-154 | en | COMITIA154 | OFFICIAL / VERIFIED | [공식1](https://www.comitia.co.jp/history/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-155 | en | COMITIA155 | OFFICIAL / VERIFIED | [공식1](https://www.comitia.co.jp/history/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-156 | en | COMITIA156 | OFFICIAL / VERIFIED | [공식1](https://www.comitia.co.jp/history/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-157 | en | COMITIA157 | OFFICIAL / VERIFIED | [공식1](https://www.comitia.co.jp/history/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-n-2026 | en | COMITIA N | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | ffxiv-fan-festival-2024-seoul | ja | ファイナルファンタジーXIV ファンフェスティバル 2024 in ソウル | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | ffxiv-fan-festival-2024-seoul | en | FINAL FANTASY XIV Fan Festival 2024 in Seoul | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | ffxiv-fan-festival-2024-tokyo | en | FINAL FANTASY XIV Fan Festival 2024 in Tokyo | OFFICIAL / VERIFIED | [공식1](https://fanfest.finalfantasyxiv.com/2023-24/jp/) (ja; 공식 사이트의 영어 제목 FINAL FANTASY XIV FAN FESTIVAL 2024 in TOKYO 직접 확인; 공백·대소문자만 정규화) |
| EVENT | ffxiv-fan-festival-2026-tokyo | en | FINAL FANTASY XIV Fan Festival 2026 in Tokyo | OFFICIAL / VERIFIED | [공식1](https://fanfest.finalfantasyxiv.com/2026/jp/about/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | ffxiv-fan-festival-2027-seoul | ja | ファイナルファンタジーXIV ファンフェスティバル 2027 in ソウル | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | ffxiv-fan-festival-2027-seoul | en | FINAL FANTASY XIV Fan Festival 2027 in Seoul | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | ffxiv-orchestra-concert-2024-seoul | ja | ファイナルファンタジーXIV オーケストラコンサート 2024 in ソウル | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | ffxiv-orchestra-concert-2024-seoul | en | FINAL FANTASY XIV ORCHESTRA CONCERT 2024 in Seoul | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | ffxiv-orchestra-concert-2025-tokyo | ja | ファイナルファンタジーXIV オーケストラコンサート 2025 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | g-star-2024 | ja | G-STAR 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | g-star-2025 | ja | G-STAR 2025 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | hololive-5th-fes-2024 | ja | hololive 5th fes. Capture the Moment | OFFICIAL / VERIFIED | [공식1](https://hololive.hololivepro.com/events/hololivesuperexpo2024/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-6th-fes-2025 | ja | hololive 6th fes. Color Rise Harmony | OFFICIAL / VERIFIED | [공식1](https://hololive.hololivepro.com/events/hololivesuperexpo2025/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-7th-fes-2026 | ja | hololive 7th fes. Ridin’ on Dreams | OFFICIAL / VERIFIED | [공식1](https://hololive.hololivepro.com/events/hololivesuperexpo2026/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-super-expo-2024 | ja | hololive SUPER EXPO 2024 | OFFICIAL / VERIFIED | [공식1](https://hololive.hololivepro.com/events/hololivesuperexpo2024/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-super-expo-2025 | ja | hololive SUPER EXPO 2025 | OFFICIAL / VERIFIED | [공식1](https://hololive.hololivepro.com/events/hololivesuperexpo2025/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-super-expo-2026 | ja | hololive SUPER EXPO 2026 | OFFICIAL / VERIFIED | [공식1](https://hololive.hololivepro.com/events/hololivesuperexpo2026/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | illustar-fes-10 | ja | イラスタフェス 10 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-10 | en | ILLUSTAR FES 10 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-16 | ja | イラスタフェス 16 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-16 | en | ILLUSTAR FES 16 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-3 | ja | イラスタフェス 3 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-3 | en | ILLUSTAR FES 3 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-4 | ja | イラスタフェス 4 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-4 | en | ILLUSTAR FES 4 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-5 | ja | イラスタフェス 5 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-5 | en | ILLUSTAR FES 5 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-6 | ja | イラスタフェス 6 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-6 | en | ILLUSTAR FES 6 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-7 | ja | イラスタフェス 7 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-7 | en | ILLUSTAR FES 7 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-8 | ja | イラスタフェス 8 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-8 | en | ILLUSTAR FES 8 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-9 | ja | イラスタフェス 9 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-9 | en | ILLUSTAR FES 9 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-bicof-2024 | ja | イラスタフェス in 富川国際漫画祭2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | illustar-fes-bicof-2024 | en | ILLUSTAR FES at Bucheon International Comics Festival 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | playx4-2024 | ja | PlayX4 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | playx4-2024 | en | PlayX4 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | playx4-2025 | ja | PlayX4 2025 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | playx4-2025 | en | PlayX4 2025 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | tokyo-game-show-2024 | ja | 東京ゲームショウ2024 | OFFICIAL / VERIFIED | [공식1](https://expo.nikkeibp.co.jp/tgs/2024/jp/) (ja; 공식 해당 언어 페이지의 행사·시설 명칭 확인) |
| EVENT | tokyo-game-show-2025 | ja | 東京ゲームショウ2025 | OFFICIAL / VERIFIED | [공식1](https://tgs.cesa.or.jp/2025/) (ja; 공식 해당 언어 페이지의 행사·시설 명칭 확인) |
| EVENT | wonder-festival-2024-summer | en | Wonder Festival 2024 Summer | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2024-winter | en | Wonder Festival 2024 Winter | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2025-korea | ja | ワンダーフェスティバル2025コリア | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2025-korea | en | Wonder Festival 2025 Korea | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2025-summer | en | Wonder Festival 2025 Summer | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2025-winter | en | Wonder Festival 2025 Winter | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2026-summer | en | Wonder Festival 2026 Summer | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonder-festival-2026-winter | en | Wonder Festival 2026 Winter | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonderlivet-2024 | ja | WONDERLIVET 2024 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| EVENT | wonderlivet-2025 | ja | WONDERLIVET 2025 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | korea-manhwa-museum | ja | 韓国漫画博物館 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | korea-manhwa-museum | en | Korea Manhwa Museum | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |
| VENUE | kyunghee-university-peace-hall | ja | 慶熙大学校 平和の殿堂 | MACHINE / REVIEW_REQUIRED | 해당 언어의 공식 명칭 근거 미확보: 자동 번역/통용 표기로 표시 |


## OFFICIAL 유지 근거 전체 목록

기존 OFFICIAL 222개는 아래 직접 근거로 유지했다. 새 OFFICIAL 35개의 근거는 위 이름 표에 있다. 명칭별 원문 언어·대조 방법·URL은 600개 검토 데이터 (`scls-platform/apps/api/src/scripts/seed-data/translation-name-reviews-2026-11.json`)에도 기록했다. 일러스타의 공식 판매 화면은 API 본문이 숫자 배열로 감싸져 있어 브라우저 렌더링으로 확인했다(10·11 상품의 입장권 접미사, 12의 부산 병기와 행사명은 구분). UECO·SETEC·지스타·경희대는 시설/행사와 공식 약칭·상위 기관을 병기한 원어 이름으로 확인했다.

| 종류 | slug | 언어 | 보존한 공식 이름 | 공식 URL 및 대조 방법 |
| --- | --- | --- | --- | --- |
| EVENT_SERIES | agf | ko | Anime x Game Festival (AGF) | [공식1](https://www.agfkorea.com/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | agf | en | Anime x Game Festival (AGF) | [공식1](https://www.agfkorea.com/) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT_SERIES | anime-japan | ja | アニメジャパン | [공식1](https://anime-japan.jp/2026/about/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | anime-japan | en | AnimeJapan | [공식1](https://anime-japan.jp/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT_SERIES | comic-market | ja | コミックマーケット | [공식1](https://www.comiket.co.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | comic-market | en | Comic Market | [공식1](https://www.comiket.co.jp/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT_SERIES | comic-world | ko | 코믹월드 | [공식1](https://comicw.net/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | comic1 | ja | COMIC1 | [공식1](https://www.comic1.jp/entry.htm) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | comic1 | en | COMIC1 | [공식1](https://www.comic1.jp/entry.htm) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT_SERIES | comitia | ja | コミティア | [공식1](https://www.comitia.co.jp/html/about.html) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | comitia | en | COMITIA | [공식1](https://www.comitia.co.jp/html/about.html) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT_SERIES | ffxiv-fan-festival | ko | 파이널판타지14 팬페스티벌 | [공식1](https://www.ff14.co.kr/events/Fanfest2024/faq) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | ffxiv-orchestra-concert | ja | FINAL FANTASY XIV ORCHESTRA CONCERT | [공식1](https://www.jp.square-enix.com/music/sem/page/ff14/concert/2025/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | ffxiv-orchestra-concert | en | FINAL FANTASY XIV ORCHESTRA CONCERT | [공식1](https://www.jp.square-enix.com/music/sem/page/ff14/concert/2027/en/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | g-star | ko | 지스타(G-STAR) | [공식1](https://www.gstar.or.kr/part/gstar_part_info.do) (ko; 공식 한국어 본문의 지스타와 G-STAR 병기를 확인; 괄호로 병기한 원어명이며 새 번역 아님) |
| EVENT_SERIES | g-star | en | G-STAR | [공식1](https://www.gstar.or.kr/part/gstar_part_info.do) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT_SERIES | hololive-super-expo | ja | hololive SUPER EXPO | [공식1](https://hololivesuperexpo.hololivepro.com/) (ja; 일본어 공식 포털과 회차 페이지에 제공된 영문 브랜드명 그대로) |
| EVENT_SERIES | hololive-super-expo | en | hololive SUPER EXPO | [공식1](https://hololivesuperexpo.hololivepro.com/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | illustar-fes | ko | 일러스타 페스 | [공식1](https://illustar.net/performance-list) (ko; 공식 판매 목록을 브라우저로 렌더링해 시리즈명 확인; 불투명 API 응답을 명칭 근거로 삼지 않음) |
| EVENT_SERIES | illustar-petit | ko | 일러스타 쁘띠 | [공식1](https://illustar.net/) (ko; 공식 홈페이지 공지 목록을 브라우저로 렌더링해 일러스타 쁘띠 표기 확인) |
| EVENT_SERIES | playx4 | ko | 플레이엑스포 (PlayX4) | [공식1](https://www.playx4.or.kr/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | playx4 | en | PlayX4 | [공식1](https://www.playx4.or.kr/) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT_SERIES | tokyo-game-show | ja | 東京ゲームショウ | [공식1](https://tgs.cesa.or.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | tokyo-game-show | en | TOKYO GAME SHOW | [공식1](https://tgs.cesa.or.jp/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT_SERIES | wonder-festival | ja | ワンダーフェスティバル | [공식1](https://wonfes.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | wonder-festival | en | Wonder Festival | [공식1](https://wonfes.jp/specialsite/en/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | wonderlivet | ko | WONDERLIVET | [공식1](https://www.wonderli.vet/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT_SERIES | wonderlivet | en | WONDERLIVET | [공식1](https://www.wonderli.vet/) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | agf-2024 | ko | Anime X Game Festival 2024 | [공식1](https://2024.agfkorea.com/event) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | agf-2024 | en | Anime X Game Festival 2024 | [공식1](https://2024.agfkorea.com/event) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | agf-2025 | ko | Anime X Game Festival 2025 | [공식1](https://2025.agfkorea.com/event) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | agf-2025 | en | Anime X Game Festival 2025 | [공식1](https://2025.agfkorea.com/event) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | agf-2026 | ko | Anime x Game Festival 2026 | [공식1](https://www.agfkorea.com/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | agf-2026 | en | Anime x Game Festival 2026 | [공식1](https://www.agfkorea.com/) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | anime-japan-2024 | en | AnimeJapan 2024 | [공식1](https://anime-japan.jp/2024/about/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | anime-japan-2025 | en | AnimeJapan 2025 | [공식1](https://anime-japan.jp/2025/about/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | animejapan-2026 | ja | AnimeJapan 2026 | [공식1](https://anime-japan.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | animejapan-2026 | en | AnimeJapan 2026 | [공식1](https://anime-japan.jp/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | animejapan-2027 | ja | AnimeJapan 2027 | [공식1](https://anime-japan.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | animejapan-2027 | en | AnimeJapan 2027 | [공식1](https://anime-japan.jp/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comic-world-317-busan | ko | 코믹월드 317 부산 | [공식1](https://comicw.net/c/3) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-318-ilsan | ko | 코믹월드 318 일산 | [공식1](https://comicw.net/c/4) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-319-busan | ko | 코믹월드 319 부산 | [공식1](https://comicw.net/c/5) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-320-suwon | ko | 코믹월드 320 수원 | [공식1](https://comicw.net/c/6) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-321-cheongju | ko | 코믹월드 321 청주 | [공식1](https://comicw.net/c/7) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-323-ulsan | ko | 코믹월드 323 울산 | [공식1](https://comicw.net/c/94) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-324-ilsan | ko | 코믹월드 324 일산 | [공식1](https://comicw.net/c/95) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-325-suwon | ko | 코믹월드 325 수원 | [공식1](https://comicw.net/c/104) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-326-daegu | ko | 코믹월드 326 대구 | [공식1](https://comicw.net/c/105) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-328-busan | ko | 코믹월드 328 부산 | [공식1](https://comicw.net/c/233) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-329-cheongju | ko | 코믹월드 329 청주 | [공식1](https://comicw.net/c/234) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-330-ilsan | ko | 코믹월드 330 일산 | [공식1](https://comicw.net/archives/250) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-331-busan | ko | 코믹월드 331 부산 | [공식1](https://comicw.net/c/330) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-332-suwon | ko | 코믹월드 332 수원 | [공식1](https://comicw.net/c/331) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-333-busan | ko | 코믹월드 333 부산 | [공식1](https://comicw.net/c/332) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-335-ilsan | ko | 코믹월드 335 일산 | [공식1](https://comicw.net/shop/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-336-ilsan | ko | 코믹월드 336 일산 | [공식1](https://comicw.net/c/400) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-337-ulsan | ko | 코믹월드 337 울산 | [공식1](https://comicw.net/c/404) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-339-ilsan | ko | 코믹월드 339 일산 | [공식1](https://comicw.net/c/416) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-341-ilsan | ko | 코믹월드 341 일산 | [공식1](https://comicw.net/e/341/8) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-342-suwon | ko | 코믹월드 342 수원 | [공식1](https://comicw.net/e/342/8) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-343-busan | ko | 코믹월드 343 부산 | [공식1](https://comicw.net/free/9651) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-busan-123-2024 | ko | 123회 부산코믹월드 | [공식1](https://comicw.net/notice/4048) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-busan-124-2024 | ko | 124회 부산코믹월드 | [공식1](https://comicw.net/notice/4084) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-daegu-11-2024 | ko | 코믹월드 대구 11 | [공식1](https://comicw.net/notice/4114) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-seoul-176-2024 | ko | 176회 서울코믹월드 | [공식1](https://comicw.net/notice/4052) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-seoul-177-2024 | ko | 177회 서울코믹월드 | [공식1](https://comicw.net/notice/4065) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-summer-2024 | ko | 코믹월드 2024 SUMMER | [공식1](https://comicw.net/notice/4093) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-summer-2025 | ko | 코믹월드 SUMMER 2025 | [공식1](https://comicw.net/c/8) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-summer-2026 | ko | 코믹월드 SUMMER 2026 | [공식1](https://comicw.net/c/334) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-winter-2025 | ko | 코믹월드 WINTER 2025 | [공식1](https://comicw.net/c/106) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic-world-winter-2026 | ko | 코믹월드 WINTER 2026 | [공식1](https://comicw.net/c/421) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic1-24 | ja | COMIC1☆24 | [공식1](https://www.comic1.jp/CM24_circle_list.htm) (ja; 주최측 공식 회차별 서클 목록 제목의 COMIC1☆회차 브랜드명 직접 확인) |
| EVENT | comic1-25 | ja | COMIC1☆25 | [공식1](https://www.comic1.jp/CM25_circle_list.htm) (ja; 주최측 공식 회차별 서클 목록 제목의 COMIC1☆회차 브랜드명 직접 확인) |
| EVENT | comic1-26 | ja | COMIC1☆26 | [공식1](https://www.comic1.jp/CM26_circle_list.htm) (ja; 주최측 공식 회차별 서클 목록 제목의 COMIC1☆회차 브랜드명 직접 확인) |
| EVENT | comic1-27 | ja | COMIC1☆27 | [공식1](https://www.comic1.jp/CM27_circle_list.htm) (ja; 주최측 공식 회차별 서클 목록 제목의 COMIC1☆회차 브랜드명 직접 확인) |
| EVENT | comic1-28 | ja | COMIC1☆28 | [공식1](https://www.comic1.jp/CM28_circle_list.htm) (ja; 주최측 공식 회차별 서클 목록 제목의 COMIC1☆회차 브랜드명 직접 확인) |
| EVENT | comic1-29 | ja | COMIC1☆29 | [공식1](https://www.comic1.jp/CM29_circle_list.htm) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic1-30 | ja | COMIC1☆30 | [공식1](https://www.comic1.jp/entry.htm) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comic1-30 | en | COMIC1☆30 | [공식1](https://www.comic1.jp/entry.htm) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comiket-104 | ja | コミックマーケット104 | [공식1](https://www.comiket.co.jp/archives/Chronology.html) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comiket-105 | ja | コミックマーケット105 | [공식1](https://www.comiket.co.jp/archives/Chronology.html) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comiket-106 | ja | コミックマーケット106 | [공식1](https://www.comiket.co.jp/archives/Chronology.html) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comiket-107 | ja | コミックマーケット107 | [공식1](https://www.comiket.co.jp/archives/Chronology.html) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comiket-108 | ja | コミックマーケット108 | [공식1](https://www.comiket.co.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comiket-108 | en | Comic Market 108 | [공식1](https://www.comiket.co.jp/info-a/TAFO/C108TAFO/index.html) (en; 공식 해당 언어 페이지의 행사·시설 명칭 확인) |
| EVENT | comiket-109 | ja | コミックマーケット109 | [공식1](https://www.comiket.co.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comiket-109 | en | Comic Market 109 | [공식1](https://www.comiket.co.jp/info-a/TAFO/C109TAFO/index.html) (en; 공식 해당 언어 페이지의 행사·시설 명칭 확인) |
| EVENT | comitia-147 | ja | COMITIA147 | [공식1](https://www.comitia.co.jp/history/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-148 | ja | COMITIA148 | [공식1](https://www.comitia.co.jp/history/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-149 | ja | COMITIA149 | [공식1](https://www.comitia.co.jp/history/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-150 | ja | COMITIA150 | [공식1](https://www.comitia.co.jp/history/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-151 | ja | COMITIA151 | [공식1](https://www.comitia.co.jp/history/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-152 | ja | COMITIA152 | [공식1](https://www.comitia.co.jp/history/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-153 | ja | COMITIA153 | [공식1](https://www.comitia.co.jp/history/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-154 | ja | COMITIA154 | [공식1](https://www.comitia.co.jp/history/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-155 | ja | COMITIA155 | [공식1](https://www.comitia.co.jp/history/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-156 | ja | COMITIA156 | [공식1](https://www.comitia.co.jp/history/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-157 | ja | COMITIA157 | [공식1](https://www.comitia.co.jp/history/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-158 | ja | COMITIA158 | [공식1](https://www.comitia.co.jp/html/158.html) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-158 | en | COMITIA158 | [공식1](https://www.comitia.co.jp/html/158.html) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-159 | ja | COMITIA159 | [공식1](https://www.comitia.co.jp/html/entry159.html) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-159 | en | COMITIA159 | [공식1](https://www.comitia.co.jp/html/entry159.html) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-160 | ja | COMITIA160 | [공식1](https://www.comitia.co.jp/html/schedule.html) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | comitia-160 | en | COMITIA160 | [공식1](https://www.comitia.co.jp/html/schedule.html) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | comitia-n-2026 | ja | コミティアN | [공식1](https://www.comitia.co.jp/history/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | ffxiv-fan-festival-2024-seoul | ko | 2024 파이널판타지14 팬페스티벌 서울 | [공식1](https://www.ff14.co.kr/events/Fanfest2024/faq) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | ffxiv-fan-festival-2024-tokyo | ja | ファイナルファンタジーXIV ファンフェスティバル 2024 in 東京 | [공식1](https://fanfest.finalfantasyxiv.com/2023-24/jp/about/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | ffxiv-fan-festival-2026-tokyo | ja | ファイナルファンタジーXIV ファンフェスティバル 2026 in TOKYO | [공식1](https://fanfest.finalfantasyxiv.com/2026/jp/about/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | ffxiv-fan-festival-2027-seoul | ko | 파이널판타지14 팬페스티벌 2027 in 서울 | [공식1](https://www.youtube.com/watch?v=IFTIZAOqb7Y) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | ffxiv-orchestra-concert-2024-seoul | ko | 파이널판타지14 오케스트라 콘서트 | [공식1](https://www.youtube.com/watch?v=U4122pYYEGU) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | ffxiv-orchestra-concert-2025-tokyo | en | FINAL FANTASY XIV ORCHESTRA CONCERT 2025 -Eorzean Symphony- | [공식1](https://www.jp.square-enix.com/music/sem/page/ff14/concert/2025/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | ffxiv-orchestra-concert-2027-seoul | en | FINAL FANTASY XIV ORCHESTRA CONCERT 2027 -Eorzean Symphony- | [공식1](https://www.jp.square-enix.com/music/sem/page/ff14/concert/2027/en/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | g-star-2024 | ko | G-STAR 2024 | [공식1](https://www.gstar.or.kr/board/board_user_view.do?bd_idx=1129&bmt_idx=1) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | g-star-2024 | en | G-STAR 2024 | [공식1](https://www.gstar.or.kr/board/board_user_view.do?bd_idx=1129&bmt_idx=1) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | g-star-2026 | ko | 지스타 2026 | [공식1](https://www.gstar.or.kr/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | g-star-2026 | en | G-STAR 2026 | [공식1](https://www.gstar.or.kr/) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | hololive-5th-fes-2024 | en | hololive 5th fes. Capture the Moment | [공식1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2024/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-6th-fes-2025 | en | hololive 6th fes. Color Rise Harmony | [공식1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2025/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-7th-fes-2026 | en | hololive 7th fes. Ridin’ on Dreams | [공식1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2026/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-8th-fes-2027 | ja | hololive 8th fes. Brand-New Fanfare Supported By LAWSON | [공식1](https://hololive.hololivepro.com/events/hololivesuperexpo2027/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-8th-fes-2027 | en | hololive 8th fes. Brand-New Fanfare Supported By LAWSON | [공식1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2027/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-super-expo-2024 | en | hololive SUPER EXPO 2024 | [공식1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2024/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-super-expo-2025 | en | hololive SUPER EXPO 2025 | [공식1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2025/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-super-expo-2026 | en | hololive SUPER EXPO 2026 | [공식1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2026/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-super-expo-2027 | ja | hololive SUPER EXPO 2027 Supported By BANDAI | [공식1](https://hololive.hololivepro.com/events/hololivesuperexpo2027/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | hololive-super-expo-2027 | en | hololive SUPER EXPO 2027 Supported By BANDAI | [공식1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2027/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | illustar-fes-10 | ko | 일러스타 페스 10 | [공식1](https://illustar.net/performance-list/wpAwmW5E) (ko; 주최 공식 판매 페이지의 표시 행사명 확인(브라우저 렌더링); 상품 접미사 입장권은 행사명 아님) |
| EVENT | illustar-fes-11 | ko | 일러스타 페스 11 | [공식1](https://illustar.net/performance-list/EPQ6RDQ2) (ko; 주최 공식 판매 페이지의 표시 행사명 확인(브라우저 렌더링); 상품 접미사 입장권은 행사명 아님) |
| EVENT | illustar-fes-12 | ko | 일러스타 페스 12 | [공식1](https://illustar.net/performance-list/LqANbYAp) (ko; 주최 공식 판매 페이지의 표시 행사명 확인(브라우저 렌더링); 상품 접미사 입장권은 행사명 아님) |
| EVENT | illustar-fes-13 | ko | 일러스타 페스 13 | [공식1](https://illustar.net/performance-list/0JAP4rAP) (ko; 주최 공식 판매 페이지의 표시 행사명 확인(브라우저 렌더링); 상품 접미사 입장권은 행사명 아님) |
| EVENT | illustar-fes-14 | ko | 일러스타 페스 14 | [공식1](https://illustar.net/performance-list/mEQ8Nzne) (ko; 주최 공식 판매 페이지의 표시 행사명 확인(브라우저 렌더링); 상품 접미사 입장권은 행사명 아님) |
| EVENT | illustar-fes-15 | ko | 일러스타 페스 15 | [공식1](https://illustar.net/performance-list/vonDwg5m) (ko; 주최 공식 판매 페이지의 표시 행사명 확인(브라우저 렌더링); 상품 접미사 입장권은 행사명 아님) |
| EVENT | illustar-fes-3 | ko | 제3회 일러스타 페스 | [공식1](https://x.com/illustar_fes/status/1754096655878795605) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | illustar-fes-4 | ko | 제4회 일러스타 페스 | [공식1](https://x.com/illustar_fes/status/1762687443130880465) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | illustar-fes-6 | ko | 일러스타 페스 6 | [공식1](https://kr.linkedin.com/posts/illustar-fes_%EC%9D%BC%EB%9F%AC%EC%8A%A4%ED%83%80%ED%8E%98%EC%8A%A4-%EC%9D%BC%ED%8E%98-%EC%9D%BC%EB%9F%AC%EC%8A%A4%ED%83%806-activity-7286387458148048897-HXge) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | illustar-fes-7 | ko | 일러스타 페스 7 | [공식1](https://x.com/illustar_fes/status/1917053001451405443) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | illustar-fes-8 | ko | 일러스타 페스 8 | [공식1](https://x.com/illustar_fes/status/1912171131194548646) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | illustar-fes-9 | ko | 일러스타 페스 9 | [공식1](https://x.com/illustar_fes/status/1947262759395344576) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | illustar-fes-bicof-2024 | ko | 일러스타 페스 | [공식1](https://x.com/illustar_fes/status/1821469346713223399) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | playx4-2024 | ko | 2024 플레이엑스포 | [공식1](https://gnews.gg.go.kr/news/news_detail.do?number=202405201402253661C049&s_code=C049) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | playx4-2025 | ko | 2025 플레이엑스포 | [공식1](https://gnews.gg.go.kr/briefing/brief_gongbo_view.do?BS_CODE=s017&number=66081) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | playx4-2026 | ko | 2026 플레이엑스포 | [공식1](https://www.playx4.or.kr/b2c/playx4/page1.php) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | tokyo-game-show-2024 | en | TOKYO GAME SHOW 2024 | [공식1](https://expo.nikkeibp.co.jp/tgs/2024/en/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | tokyo-game-show-2025 | en | TOKYO GAME SHOW 2025 | [공식1](https://tgs.cesa.or.jp/2025/en) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | tokyo-game-show-2026 | ja | 東京ゲームショウ2026 | [공식1](https://tgs.cesa.or.jp/2026/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | tokyo-game-show-2026 | en | TOKYO GAME SHOW 2026 | [공식1](https://tgs.cesa.or.jp/2026/) (ja; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | wonder-festival-2024-summer | ja | ワンダーフェスティバル2024[夏] | [공식1](https://wonfes.jp/pastlist/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | wonder-festival-2024-winter | ja | ワンダーフェスティバル2024[冬] | [공식1](https://wonfes.jp/pastlist/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | wonder-festival-2025-korea | ko | 원더페스티벌 2025 코리아 | [공식1](https://www.wonfes.kr/bbs/board.php?bo_table=m01_01&wr_id=2) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | wonder-festival-2025-summer | ja | ワンダーフェスティバル2025[夏] | [공식1](https://wonfes.jp/pastlist/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | wonder-festival-2025-winter | ja | ワンダーフェスティバル2025[冬] | [공식1](https://wonfes.jp/pastlist/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | wonder-festival-2026-summer | ja | ワンダーフェスティバル2026[夏] | [공식1](https://wonfes.jp/pastlist/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | wonder-festival-2026-winter | ja | ワンダーフェスティバル2026[冬] | [공식1](https://wonfes.jp/pastlist/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | wonder-festival-2027-winter | ja | ワンダーフェスティバル2027[冬] | [공식1](https://wonfes.jp/specialsite/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | wonder-festival-2027-winter | en | Wonder Festival 2027 Winter | [공식1](https://wonfes.jp/specialsite/en/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | wonderlivet-2024 | ko | WONDERLIVET 2024 | [공식1](https://www.ticketlink.co.kr/help/notice/59955) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | wonderlivet-2024 | en | WONDERLIVET 2024 | [공식1](https://www.ticketlink.co.kr/help/notice/59955) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | wonderlivet-2025 | ko | WONDERLIVET 2025 | [공식1](https://www.ticketlink.co.kr/help/notice/62672) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | wonderlivet-2025 | en | WONDERLIVET 2025 | [공식1](https://www.ticketlink.co.kr/help/notice/62672) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| EVENT | wonderlivet-2026 | ko | WONDERLIVET 2026 | [공식1](https://www.wonderli.vet/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| EVENT | wonderlivet-2026 | en | WONDERLIVET 2026 | [공식1](https://www.wonderli.vet/) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| VENUE | ariake-arena | ja | 有明アリーナ | [공식1](https://ariake-arena.tokyo/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | at-center | ko | aT센터 | [공식1](https://www.at.or.kr/contents/apko316510/view.action) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | axes-sapporo | ja | アクセスサッポロ | [공식1](https://www.axes.or.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | belluna-dome | ja | ベルーナドーム | [공식1](https://www.seibulions.jp/stadium/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | bexco | ko | 벡스코 | [공식1](https://www.bexco.co.kr/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | bexco | en | BEXCO | [공식1](https://www.bexco.co.kr/) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| VENUE | blue-square | ko | 블루스퀘어 | [공식1](https://www.bluesquare.kr/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | ceco-changwon | ko | 창원컨벤션센터(CECO) | [공식1](https://www.ceco.co.kr/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | cheongju-univ-seogwoo-gymnasium | ko | 청주대학교 석우문화체육관 | [공식1](https://www.cju.ac.kr/culturegym/index.do) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | coex | ko | 코엑스 | [공식1](https://www.coex.co.kr/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | coex | en | COEX | [공식1](https://www.coex.co.kr/) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| VENUE | daejeon-convention-center | ko | 대전컨벤션센터(DCC) | [공식1](https://www.dcckorea.or.kr/content/view.do?contentKey=98&menuKey=215) (ko; 시설 공식 안내의 대전컨벤션센터 및 공식 약칭 DCC 병기 확인) |
| VENUE | exco | ko | 엑스코(EXCO) | [공식1](https://www.exco.co.kr/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | exco | en | EXCO | [공식1](https://www.exco.co.kr/) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| VENUE | gocheok-sky-dome | ko | 고척스카이돔 | [공식1](https://www.sisul.or.kr/open_content/skydome/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | inspire-arena | ko | 인스파이어 아레나 | [공식1](https://www.youtube.com/watch?v=djCIs488CfM) (ko; 시설 운영사 INSPIRE KOREA의 공식 채널 영상 설명에서 한국어 명칭 직접 확인) |
| VENUE | intex-osaka | ja | インテックス大阪 | [공식1](https://intex-osaka.com/jp/) (ja; 공식 해당 언어 페이지의 행사·시설 명칭 확인) |
| VENUE | jamsil-arena | ko | 잠실실내체육관 | [공식1](https://stadium.seoul.go.kr/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | jangchung-arena | ko | 장충체육관 | [공식1](https://www.sisul.or.kr/open_content/jangchung/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | k-arena-yokohama | ja | Kアリーナ横浜 | [공식1](https://k-arena.com/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | kimdaejung-convention-center | ko | 김대중컨벤션센터 | [공식1](https://kdjcenter.gjto.or.kr/facility/hall/conference) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | kintex | ko | 킨텍스 | [공식1](https://www.kintex.com/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | kintex | en | KINTEX | [공식1](https://www.kintex.com/) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| VENUE | kitakyushu-messe | ja | 北九州メッセ | [공식1](https://hello-kitakyushu.or.jp/messe/detail/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | korea-manhwa-museum | ko | 한국만화박물관 | [공식1](https://www.komacon.kr/comicsmuseum/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | kspo-dome | ko | KSPO DOME (올림픽체조경기장) | [공식1](https://www.ksponco.or.kr/menu.es?mid=a20301030800) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | kspo-dome | en | KSPO DOME | [공식1](https://www.ksponco.or.kr/menu.es?mid=a20301030800) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| VENUE | kyocera-dome-osaka | ja | 京セラドーム大阪 | [공식1](https://www.kyoceradome-osaka.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | kyunghee-university-peace-hall | ko | 경희대학교 평화의전당 | [공식1](https://com.khu.ac.kr/khugpp/user/contents/view.do?menuNo=6900007) (ko; 학교 공식 평화의전당 페이지의 시설명과 경희대학교 명칭 병기 확인; 원어 소속 기관명 병기) |
| VENUE | kyunghee-university-peace-hall | en | Kyung Hee University Peace Hall | [공식1](https://www.jp.square-enix.com/music/sem/page/ff14/concert/2027/en/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | makuhari-messe | ja | 幕張メッセ | [공식1](https://www.m-messe.co.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | makuhari-messe | en | Makuhari Messe | [공식1](https://www.m-messe.co.jp/en/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | miyako-messe | ja | みやこめっせ | [공식1](https://www.miyakomesse.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | musinsa-garage | ko | 무신사 개러지 | [공식1](https://www.musinsagarage.com/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | nippon-budokan | ja | 日本武道館 | [공식1](https://www.nipponbudokan.or.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | olympic-hall | ko | 올림픽홀 | [공식1](https://www.ksponco.or.kr/olympicpark/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | osaka-jo-hall | ja | 大阪城ホール | [공식1](https://www.osaka-johall.com/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | osco-cheongju | ko | 청주오스코 | [공식1](https://osco.or.kr/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | pacifico-yokohama | ja | パシフィコ横浜 | [공식1](https://www.pacifico.co.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | pia-arena-mm | ja | ぴあアリーナMM | [공식1](https://pia-arena-mm.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | port-messe-nagoya | ja | ポートメッセなごや | [공식1](https://portmesse.com/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | saitama-super-arena | ja | GMOアリーナさいたま（さいたまスーパーアリーナ） | [공식1](https://www.saitama-arena.co.jp/news/2026/03303344.html) (ja; 공식 해당 언어 페이지의 행사·시설 명칭 확인) |
| VENUE | setec | ko | 세텍(SETEC) | [공식1](https://www.setec.or.kr/front/introduce/setecInfo03.do) (ko; 운영 시설개요의 명칭란 SETEC / 세텍 공식 병기 확인; 괄호 병기는 번역 아님) |
| VENUE | setec | en | SETEC | [공식1](https://www.setec.or.kr/) (ko; 공식 본문에 직접 제공된 영문 고유명 표기 대조) |
| VENUE | songdo-convensia | ko | 송도컨벤시아 | [공식1](https://www.songdoconvensia.com/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | sunshine-city | ja | サンシャインシティ | [공식1](https://sunshinecity.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | suwon-messe | ko | 수원메쎄 | [공식1](https://suwonmesse.com/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | ticketlink-live-arena | ko | 티켓링크 라이브 아레나 (핸드볼경기장) | [공식1](https://www.ksponco.or.kr/olympicpark/) (ko; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | tokyo-big-sight | ja | 東京ビッグサイト | [공식1](https://www.bigsight.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | tokyo-big-sight | en | Tokyo Big Sight | [공식1](https://www.bigsight.jp/english/) (en; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | tokyo-dome | ja | 東京ドーム | [공식1](https://www.tokyo-dome.co.jp/dome/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | tokyo-garden-theater | ja | 東京ガーデンシアター | [공식1](https://www.shopping-sumitomo-rd.com/tokyo_garden_theater/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | tokyo-international-forum | ja | 東京国際フォーラム | [공식1](https://www.t-i-forum.co.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | tokyo-ryutsu-center | ja | 東京流通センター | [공식1](https://www.trc-inc.co.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | ueco-ulsan | ko | 울산 유에코(UECO) | [공식1](https://ueco.or.kr/ueco/center) (ko; 시설 소개의 울산전시컨벤션센터 및 유에코(UECO) 원어 명칭 확인; 도시명 병기는 번역 아님) |
| VENUE | west-japan-general-exhibition-center | ja | 西日本総合展示場 | [공식1](https://hello-kitakyushu.or.jp/nishiten/detail/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | yes24-live-hall | ko | YES24 라이브홀 | [공식1](https://www.yes24livehall.com/ko/about/yes24livehall.php) (ko; 시설 소개와 공식 BI의 YES24 및 예스24 라이브홀 병기 확인; 브랜드 로마자 표기는 번역 아님) |
| VENUE | yokohama-arena | ja | 横浜アリーナ | [공식1](https://www.yokohama-arena.co.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |
| VENUE | yoyogi-national-gymnasium | ja | 国立代々木競技場 第一体育館 | [공식1](https://www.jpnsport.go.jp/yoyogi/facility/1st.html) (ja; 공식 페이지의 원어 명칭·공식 약칭/상위 시설명 병기 확인(번역 없음)) |
| VENUE | yume-messe-miyagi | ja | 夢メッセみやぎ | [공식1](https://www.yumemesse.or.jp/) (ja; 해당 언어 공식 본문에서 공백·문장부호·대소문자 정규화 후 명칭 대조) |


## 운영 검증

- 출처 묶음 감사 (`scls-platform/docs/data/translation-source-metadata-audit-2026-11.json`): 기존 838 title 보존, source/status 110행 변경, 생성·삭제·예상 밖 변경 0. 9개 행사 관련 테이블의 모든 기존 필드를 대조했다.
- 이름 묶음 감사 (`scls-platform/docs/data/translation-source-names-audit-2026-11.json`): 기존 838 title 및 모든 기존 필드 동일, 다국어 행 124개만 추가, 삭제·예상 밖 변경 0. 전체 entityLocalization 838 → 962(그중 대상 이름 476 → 600), 행사·장소·시리즈·일정·권종·링크 개수 불변.
- 최종 공개 API 대조: 57요청, 이름 603회, 회차 source/status/sourceLocale 393회, 실패 0. 세 언어 시리즈·장소 목록과 16개 시리즈의 전체 회차 이력, 한국어 상세 3개를 확인했다.
- [COMITIA158 한국어 API](https://scls-api.fly.dev/v1/events/comitia-158?locale=ko): `MACHINE / REVIEW_REQUIRED`, 기존 title `COMITIA158` 그대로. [FF14 도쿄2024](https://scls-api.fly.dev/v1/events/ffxiv-fan-festival-2024-tokyo?locale=ko)·[hololive EXPO2026](https://scls-api.fly.dev/v1/events/hololive-super-expo-2026?locale=ko)도 같은 경고 메타데이터 확인.
- 운영 Onstage DOM 기록 (`scls-platform/docs/data/translation-source-onstage-2026-11.json`): 홈 COMITIA158·IEF 쁘띠·WEFE 쁘띠 카드의 `자동 번역`, [COMITIA 상세](https://scls-platform-onstage.soiv-cloud.workers.dev/events/comitia-158)의 `자동 번역 포함 — 공식 출처와 다를 수 있습니다.`를 확인했다. 공식 AGF 한국어 카드에는 자동번역 배지가 없고, 새로 추가한 [hololive EXPO2026 일본어 상세](https://scls-platform-onstage.soiv-cloud.workers.dev/ja/events/hololive-super-expo-2026)는 공식 이름과 경고 없음이 맞았다.
- 한계: 공개 시리즈·장소 응답 스키마에는 번역 메타데이터가 없어서 그 이름의 자동번역 배지는 공개 화면에서 따로 검증할 수 없다. 이름 응답은 전수 대조했고 source/status는 DB에서 검증했다. 공개 회차 카드·상세의 경고는 event.translation.status를 사용한다. UI/API 배포 코드는 변경하지 않았다.
- 재실행 dry run (`scls-platform/docs/data/translation-source-rerun-2026-11.json`): 두 묶음 모두 수정·빈 칸 보완·생성·삭제 0. 안전성 테스트 6개, API 타입 검사, `git diff --check` 통과.

실행 진입점은 `pnpm --filter @scls/api seed:translation-source-audit --batch=metadata` / `--batch=names`다. 적용은 `--apply --expect-plan=<검토 SHA256>`가 필요하고 Serializable 트랜잭션 안에서 다시 계산한 해시가 다르면 전체 거부한다. 기존 운영 DB 환경 설정만 사용했으며 접속 정보·인증 테이블·.env는 산출물이나 커밋에 포함하지 않았다.

## 후속 적용: 일본어 ko 이름 13개를 한국어로 수정 (2026-11-29)

오너가 위 13개 기존 이름 문자열 변경을 명시적으로 허용했다. 대상은 고정된 EVENT/ko 로케일 ID 13개이며, 허용 필드는 `title`, `translationSource`, `translationStatus`뿐이다. 실제로 title 13칸, source 5칸, status 5칸을 바꿨다. 나머지 8행은 원래의 `MACHINE / REVIEW_REQUIRED`를 유지했다. 다른 로케일·행, summary·description·address·sourceLocale·날짜·검수 시각 등은 모두 보존했다.

공식 한국어 이름을 확인한 코미케104~107과 FF14 도쿄2026은 `OFFICIAL / VERIFIED`를 사용했다. 코미케104~106은 여러 언어가 함께 있는 공식 참가 안내의 한국어 절, 107은 별도 한국어 참가 안내에서 직접 대조했다. FF14 2026은 한국 서비스 공식 공지 본문에 쓰인 `파이널판타지14 팬페스티벌 2026`을 그대로 사용했고, 같은 본문에서 일본 도쿄 회차임을 확인했다. 나머지 COMITIA N·FF14 도쿄2024·원더페스2024~2026 겨울/여름은 원어를 바탕으로 자연스럽게 음역·계절 번역했으며 직접 공식 한국어 명칭 근거를 확보하지 못해 `MACHINE / REVIEW_REQUIRED`로 표시했다.

| 회차 | 변경 전 ko title | 변경 후 ko title | 적용 후 source / status | 근거·판정 |
| --- | --- | --- | --- | --- |
| comiket-104 | コミックマーケット104 | 코믹마켓 104 | OFFICIAL / VERIFIED | [공식 한국어](https://www.comiket.co.jp/info-a/TAFO/C104TAFO/cmkfor.html) — 주최측 공식 참가 안내 한국어 본문에 회차별 명칭을 직접 제공 |
| comiket-105 | コミックマーケット105 | 코믹마켓 105 | OFFICIAL / VERIFIED | [공식 한국어](https://www.comiket.co.jp/info-a/TAFO/C105TAFO/cmkfor.html) — 주최측 공식 참가 안내 한국어 본문에 회차별 명칭을 직접 제공 |
| comiket-106 | コミックマーケット106 | 코믹마켓 106 | OFFICIAL / VERIFIED | [공식 한국어](https://www.comiket.co.jp/info-a/TAFO/C106TAFO/cmkfor.html) — 주최측 공식 참가 안내 한국어 본문에 회차별 명칭을 직접 제공 |
| comiket-107 | コミックマーケット107 | 코믹마켓 107 | OFFICIAL / VERIFIED | [공식 한국어](https://www.comiket.co.jp/info-a/TAFO/C107TAFO/index_kr.html) — 주최측 공식 참가 안내 한국어 본문에 회차별 명칭을 직접 제공 |
| comitia-n-2026 | コミティアN | 코미티아 N | MACHINE / REVIEW_REQUIRED | [공식 원어](https://www.comitia.co.jp/history/) — 공식 일본어 원문을 한국어로 음역·번역했으며 해당 회차의 직접 공식 한국어 명칭 근거를 확보하지 못해 자동번역으로 표시 |
| ffxiv-fan-festival-2024-tokyo | ファイナルファンタジーXIV ファンフェスティバル 2024 in 東京 | 파이널판타지14 팬페스티벌 2024 in 도쿄 | MACHINE / REVIEW_REQUIRED | [공식 원어](https://fanfest.finalfantasyxiv.com/2023-24/jp/about/) — 공식 일본어 원문을 한국어로 음역·번역했으며 해당 회차의 직접 공식 한국어 명칭 근거를 확보하지 못해 자동번역으로 표시 |
| ffxiv-fan-festival-2026-tokyo | ファイナルファンタジーXIV ファンフェスティバル 2026 in TOKYO | 파이널판타지14 팬페스티벌 2026 | OFFICIAL / VERIFIED | [공식 한국어](https://www.ff14.co.kr/news/notice/view/3155) — 한국 서비스 공식 공지 본문의 한국어 행사명을 그대로 사용; 본문에서 일본 도쿄 회차임을 명시 |
| wonder-festival-2024-summer | ワンダーフェスティバル2024[夏] | 원더페스티벌 2024 여름 | MACHINE / REVIEW_REQUIRED | [공식 원어](https://wonfes.jp/pastlist/) — 공식 일본어 원문을 한국어로 음역·번역했으며 해당 회차의 직접 공식 한국어 명칭 근거를 확보하지 못해 자동번역으로 표시 |
| wonder-festival-2024-winter | ワンダーフェスティバル2024[冬] | 원더페스티벌 2024 겨울 | MACHINE / REVIEW_REQUIRED | [공식 원어](https://wonfes.jp/pastlist/) — 공식 일본어 원문을 한국어로 음역·번역했으며 해당 회차의 직접 공식 한국어 명칭 근거를 확보하지 못해 자동번역으로 표시 |
| wonder-festival-2025-summer | ワンダーフェスティバル2025[夏] | 원더페스티벌 2025 여름 | MACHINE / REVIEW_REQUIRED | [공식 원어](https://wonfes.jp/pastlist/) — 공식 일본어 원문을 한국어로 음역·번역했으며 해당 회차의 직접 공식 한국어 명칭 근거를 확보하지 못해 자동번역으로 표시 |
| wonder-festival-2025-winter | ワンダーフェスティバル2025[冬] | 원더페스티벌 2025 겨울 | MACHINE / REVIEW_REQUIRED | [공식 원어](https://wonfes.jp/pastlist/) — 공식 일본어 원문을 한국어로 음역·번역했으며 해당 회차의 직접 공식 한국어 명칭 근거를 확보하지 못해 자동번역으로 표시 |
| wonder-festival-2026-summer | ワンダーフェスティバル2026[夏] | 원더페스티벌 2026 여름 | MACHINE / REVIEW_REQUIRED | [공식 원어](https://wonfes.jp/pastlist/) — 공식 일본어 원문을 한국어로 음역·번역했으며 해당 회차의 직접 공식 한국어 명칭 근거를 확보하지 못해 자동번역으로 표시 |
| wonder-festival-2026-winter | ワンダーフェスティバル2026[冬] | 원더페스티벌 2026 겨울 | MACHINE / REVIEW_REQUIRED | [공식 원어](https://wonfes.jp/pastlist/) — 공식 일본어 원문을 한국어로 음역·번역했으며 해당 회차의 직접 공식 한국어 명칭 근거를 확보하지 못해 자동번역으로 표시 |

- 수정 dry run (`scls-platform/docs/data/translation-source-ko-title-plan-2026-11.json`): 정확히 13행, ko만, 생성·삭제 0. SHA256 `cebb0d5b384f914e096580eb4a1cbb2b91612f4ec4219f92d5835967cc21da86`로 적용했다. 적용 직전 Serializable 트랜잭션 안에서 계획을 재계산해 해시를 비교하고, ID·EVENT·ko·기존 이름·출처·상태가 모두 같은 행만 조건부 UPDATE했다.
- 운영 DB·API 감사 (`scls-platform/docs/data/translation-source-ko-title-audit-2026-11.json`): 허용된 title 13개만 변경, source/status 각 5개 변경. 9개 행사 테이블 총 2,024행 중 나머지 2,011행의 모든 필드 동일, 다른 다국어 행 949개 동일, 대상 13행의 나머지 칸도 모두 동일, 생성·삭제·예상 밖 변경 0.
- 운영 공개 API: 13개 한국어 상세를 모두 확인하고 전체 세 언어 목록·이력도 대조했다. 67요청, 이름 613회, 회차 번역 메타데이터 403회, 실패 0. 시리즈·회차·장소의 ko title에 일본어만 들어간 행은 13 → 0이다. 대상 이름 총 600개는 유지하며 현재 출처 합계는 OFFICIAL 262·MACHINE 330·HUMAN 8개다.
- 운영 Onstage 표본: [원더페스2024 여름](https://scls-platform-onstage.soiv-cloud.workers.dev/events/wonder-festival-2024-summer)의 새 한국어 이름과 자동번역 안내, [코믹마켓107](https://scls-platform-onstage.soiv-cloud.workers.dev/events/comiket-107)의 공식 한국어 이름과 자동번역 안내 없음을 DOM으로 확인했다.
- 재실행 dry run (`scls-platform/docs/data/translation-source-ko-title-rerun-2026-11.json`): 수정 0·보존 13·생성/삭제 0. 기존 이름 무단 변경·다른 로케일·추가 필드·부분 적용·공식 한국어 근거 누락을 거부하는 새 안전성 테스트 4개와 기존 테스트 6개(총10개), API 타입 검사, `git diff --check` 통과.

재실행 진입점은 `pnpm --filter @scls/api fix:ko-titles-2026-11`이며 `--apply --expect-plan=<검토 SHA256>`로만 기존 값을 바꿀 수 있다. 1차 감사의 원본 검토·계획·스냅샷은 과거 결과로 보존하며, 이번 후속 변경은 별도 seed와 근거 데이터로 재현한다. 같은 브랜치에서 커밋하며 푸시하지 않는다.
