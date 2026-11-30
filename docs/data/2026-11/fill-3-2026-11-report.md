# SCLS 데이터 채우기 3차

조사·적용일: 2026-11-29(KST). 기준 main `dc0bb5ff923304f415a317ed5da7c6f51cc508df`, 새 브랜치 `SOIV/scls-data-fill-details`. 푸시하지 않는다. 1·2차의 seed planner를 재사용하며 새 행 생성과 정확한 NULL/빈 문자열 보완만 허용한다. 공백·0·기존 통화·기존 번역은 보존한다.

**최종 결과: 빈 필드32칸 보완(최초26+후속 창설 연도6), 종료81회차·장소1곳 생성, 새 시리즈0.** 세부 보완172행과 종료 이력652행을 합해 **824행 생성**했고 기존에 채워진 값 변경·삭제는0이다. 운영 공개 API의 시리즈16·회차130·장소54를 확인했으며, 16개 시리즈 모두 2024년 이후 종료 이력이 있다. 미확인 값과 보류 후보는 아래에 남겼다.

후속 창설 연도는 COMIC1 2007·COMITIA1984·FF14팬페스2014·FF14오케스트라2017·hololiveSUPER EXPO2022·원더페스1985를 확인해 NULL6칸만 적용했다. [별도 보고서](fill-3-founded-years-2026-11-report.md)에 값별 공식 근거, 글로벌/한국·공연/EXPO 범위 판단, dry run·적용·API 및 기존10연도 보존 검증을 기록했다.

## 1. 세부 데이터 — 적용 완료

기존 빈 필드 **26칸**(시설 좌표 12곳×2, 공식 URL 2곳)을 채우고 **110행**(권종 23·예매처 3·일정 21·링크 2·다국어 61)을 만들었다. 시리즈·장소·회차 생성은 0건이다. 기존 값 변경·삭제는 0건(보완 대상의 자동 `updatedAt` 제외).

값마다 근거 URL과 입력값은 세부 seed (`scls-platform/apps/api/src/scripts/seed-data/fill-3-details-2026-11.ts`), 실제 검토 계획은 plan (`scls-platform/docs/data/fill-3-details-plan.json`), 전후 감사·API 결과와 전체 미입력 목록은 audit (`scls-platform/docs/data/fill-3-details-audit.json`)에 있다.

| 항목 | 입력과 대표 공식 근거 |
|---|---|
| 좌표 12곳 | 사이타마 슈퍼아레나·미야코메세·벨루나돔·액세스 삿포로·일본무도관·마쿠하리 멧세·유메멧세 미야기·도쿄 가든 시어터·도쿄 빅사이트·기타큐슈 메세·국립 요요기 경기장·청주대 석우문화체육관. [마쿠하리 공식 접근 안내](https://www.m-messe.co.jp/en/access/), [요요기 공식 지도 링크](https://www.jpnsport.go.jp/yoyogi/access.html), [청주시 시설 지도](https://cjyu.cheongju.go.kr/home/sub.do?code1=apply1&menukey=7104&mode=view&sn=1388) 등 각 URL은 seed에 별도 기재 |
| 시설 URL 2곳 | [청주대 석우문화체육관 전용 사이트](https://www.cju.ac.kr/culturegym/index.do), [전북체육회 전주실내체육관 안내](https://www.jbsports.or.kr/site/menu/MENU_000000000000059). 기존 권삼득로 308 시설 안내로 대조 |
| 원더페스 2027 겨울 | 10권종: 우선 7,500엔, 국내 2일 5,000엔, 일반 사전 3,500엔, T셔츠 7,000엔, U22 2,200엔, 오후 2,300엔, 14시 1,500엔, 당일 4,000엔, 해외 2일 5,200엔·일반 사전 3,700엔. 예매처 2개, 추첨·판매 일정 6개. [공식 티켓 페이지](https://wonfes.jp/specialsite/ticket/) |
| hololive 2027 | EXPO 6,600엔; fes 일반/여성석 각각 11,000엔·패밀리 22,000엔. 두 회차의 추첨 3차·일반 판매와 스트리밍 판매 기간, 4개 공연 입장 시각을 일정으로 추가. [공식 영문 티켓 페이지](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| C108 | 오전 1,210엔·오후 전문점 440엔·현장 1,000엔과 7/11 종일 판매 시작. [회차 고정 공식 안내](https://www.comiket.co.jp/info-a/C108/C108EntryTicket4.html), [직접 열어 본 공식 가격표](https://www.comiket.co.jp/info-a/C108/images/C108chart.png) |
| PlayX4 2026 | 사전 일반·코스어 각각 4일 3,000원, 현장 성인 10,000원·학생 6,000원, 조건별 무료 2권종, 네이버 예약(개별 상품 URL 미확보), 4/1~5/15 사전등록. [공식 참관 안내](https://www.playx4.or.kr/b2c/member/guide.php). 무료 대상·증빙 조건은 권종 메모에 명시 |
| 공식 권종 표기 | 새 권종의 일본어 13개·영어 4개. 기존 행사·장소 이름은 변경하지 않음 |

좌표는 공식 지도 iframe의 **이름이 있는 시설 feature 마커** 또는 공식 지도 링크 좌표를 확인했다. iframe URL `pb`의 화면 중심을 시설 좌표로 쓰지 않았다. 예를 들어 마쿠하리 iframe 중심(35.6481394, 140.0314456)과 시설 마커(35.6476856, 140.0355286)는 다르다. 기타큐슈 신관(浅野3-8-1)의 마커를 주소가 다른 본관(浅野3-7-1)에 복사하지 않았다.

- dry run: 빈 칸 26, 생성 110, 기존 값 변경 0·삭제 0·없는 대상 0.
- 검토 SHA256: `1f4a4edd589255c5909e83f6994c62de5b9ccd612ca2534f41af6fb7fcc3643f`.
- `seed:fill-3-details --apply --expect-plan=<해시>`로 Serializable 트랜잭션에서 해시를 다시 확인하고 적용. `APPLIED: one transaction committed; only creates and empty-field fills.` 확인.
- 전후 9개 관련 테이블을 모든 기존 ID·필드별로 대조: 삭제 0, 계획 밖 변경 0. 새 행 수가 계획과 일치. 공개 API 75항목 대조 실패 0. 공개 엔티티 수는 시리즈 16·회차 49·장소 53 유지.
- 적용 후 dry run `COUNTS {}`. API 타입 검사와 기존 두 planner 안전성 테스트 14개 통과.

### 세부 보완에서 남긴 값

- 좌표: 1차의 47곳 중 12곳 보완, 나머지 35곳과 2차 신설 평화의전당 1곳, 합계 36곳 미입력. 공식 사이트·접근 안내를 재조회했으나 시설명/위치가 확정되는 마커를 확보하지 못했거나 연결 오류가 있었다. PIA·포트멧세 지도는 주소 점만 있고, 도쿄돔 사이트의 지도는 인접 어트랙션을 가리켜 제외했다. 평화의전당의 공식 대학 안내에는 38/127이라는 부정확한 기본 좌표가 있어 사용하지 않았다. 전체 목록은 audit에 있다.
- 시설 URL: 판교역 광장·오천그린광장은 시설 전용 공식 안내를 확정하지 못했다. 시·대학 전체 홈페이지나 행사 보도자료를 시설 URL에 대입하지 않았다.
- 최초 적용에서는 1차 권종 없는 27회차 중 C108·PlayX4 2회차 보완. 이후 아래 추가 확인으로 일러스타11·12·13도 보완했다. 나머지 22회차 및 2차의 일부 회차는 공식 가격표 미공개·종료 후 상품 정보 미확보로 비웠다. 타 회차 가격을 전용하지 않았다.
- 코믹월드 338 사전 예매 입장권의 기존 빈 가격은 해당 권종의 공식 확정 가격 근거를 확보하지 못해 유지. `/c/338`은 회차 번호와 다른 **일러스타 13 일정**이므로 사용하지 않았다. TGS 판매 종료 상품 URL 12개도 추측하지 않았다.
- 일러스타 16 장소·시각·공식 영문/일문, COMITIA160 운영 시각, FF14 공연 종료 시각·정확한 예매일 등 2차 미입력 값은 새 공식 근거를 확보하지 못했다. 기존의 기사 기반 값이나 검증 시각은 변경하지 않았다.

## 2. 계획됐던 행사 — 검토 완료, 신규 0건

공개 저장소 로컬 원문 `docs/plan/02-users-and-scope.md` §2.3.3, `11-roadmap-and-success.md`의 초기 데이터·성공 기준, `docs/devlog/phase-0-planning-and-design.md`의 2026-09-27 등록 기준, `phase-1-initial-implementation.md`, 월별 2026-10/11 기록을 대조했다.

초기 확정 9시리즈 **AGF·코믹월드·지스타·PlayX4·일러스타·TGS·코미케·AnimeJapan·WONDERLIVET**은 각각 `agf`, `comic-world`, `g-star`, `playx4`, `illustar-fes`, `tokyo-game-show`, `comic-market`, `anime-japan`, `wonderlivet`으로 모두 운영 DB에 있다. 구체적으로 추가 약속된 미등록 회차는 찾지 못했다. BanG Dream!·Project SEKAI·게임사 쇼케이스는 원문에 초기 선정에서 **제외**, 반복 투어 1~2개는 **추가 검토**로 쓰여 있어 확정 등록 약속으로 바꾸지 않았다. 시리즈10+·일정50+·태그30+는 수량 목표이며 임의 시리즈·태그를 만드는 근거가 아니다. 현재 시리즈16·일정95·태그16으로 태그30+ 목표는 별도 분류 설계 과제다.

| 보류 후보 | 2026-11-29 공식 재확인 결과 |
|---|---|
| 니코니코 초회의 2027 | **아직 미확인**. [드왕고 발표](https://dwango.co.jp/news/5114875097382912/)는 2027년 4월까지만 명시. [현재 공식 사이트](https://chokaigi.jp/)는 2026년 4/25~26 마쿠하리 안내이므로 2027년 일자·장소로 옮기지 않음 |
| PlayX4 2027 | **아직 미확인**. [공식 메인](https://www.playx4.or.kr/), [B2C 공지 목록](https://www.playx4.or.kr/b2c/board/notice.php)은 2026년 안내/결과 보고. 공식 검색에서도 2027년 확정 공지를 확보하지 못함 |
| ComicSphre/ComicSphere 2027 | **아직 미확인**. [공식 메인](https://www.comicsphere.kr/)은 연도만 명시. [티켓 화면](https://www.comicsphere.kr/tickets)에는 3/14(토)·3/15(일) 표기가 있으나 2027년 실제 요일과 불일치. [공지](https://www.comicsphere.kr/notice)는 비어 있고, [지도](https://www.comicsphere.kr/map)는 홀 도식만 있어 시설명·주소 없음. 날짜·장소를 확정하지 않음 |

생성 전용 3차 seed (`scls-platform/apps/api/src/scripts/seed-fill-3-events.ts`) `--batch=planned`의 dry run (`scls-platform/docs/data/fill-3-planned-plan.json`)은 모든 생성·수정·삭제 0건. 검토 SHA256 `924849d5bea5d93460796d093f24aad103bf112754d20a75dc8e37fe4af81dfc`와 함께 `--apply`를 실행했고 빈 트랜잭션을 커밋했다. 재실행도 0건. 감사 (`scls-platform/docs/data/fill-3-planned-audit.json`)에서 9개 테이블 기존 필드·행 수 전부 동일, 공개 API 시리즈16·장소53 유지(회차49는 DB 대조). 타입 검사 통과. 이 묶음에서 채운 칸·만든 시리즈·회차는 모두 **0**이다.

1묶음 커밋: `740fd73` (`feat(seed): fill third-pass verified event details`).

### 종료 이력 조사 중 추가로 확인한 세부 티켓

공식 `/concert?row_per_page=100&page=1&keyword=` 목록과 브라우저 판매 화면을 대조하자 불투명한 JSON 본문과 달리 지난 상품의 실제 권종이 표시됐다. **3묶음의 회차 생성 전** 세부 보완만 별도 dry run·적용·API 감사했다. 추가 계획 (`scls-platform/docs/data/fill-3-details-extra-plan.json`), 추가 감사 (`scls-platform/docs/data/fill-3-details-extra-audit.json`).

- [11회 공식 판매](https://illustar.net/performance-list/EPQ6RDQ2): 멤버스+얼리 20,000원·얼리17,000원·일반10,000원, 토·일 각 상품(6개).
- [12회 공식 판매](https://illustar.net/performance-list/LqANbYAp): 멤버스+얼리22,000원·얼리17,000원·일반10,000원, 토·일 각 상품(6개).
- [13회 공식 판매](https://illustar.net/performance-list/0JAP4rAP): 토요일 멤버스22,000원·얼리17,000원·일반10,000원, 일요일 할인 표시20,000원·15,000원·8,000원(6개). 토·일 할인 차이를 합치지 않음.
- [14회 공식 판매](https://illustar.net/performance-list/mEQ8Nzne): 기존 일반·얼리 권종을 보존하고 멤버스+얼리 토·일22,000원만 추가(2개).
- [15회 공식 판매](https://illustar.net/performance-list/vonDwg5m): 표시 할인가 멤버스20,000원·얼리15,000원·일반8,000원, 토·일 각 상품(6개). 정가와 할인 적용 금액의 구분은 메모에 명시. 목록의 개최 장소는 킨텍스 제2전시장9·10홀로 표시되지만 이미 있는 설명은 바꾸지 않음.

추가 권종26·예매처5·링크5·한국어 다국어26 = **62행** 생성, 기존 필드 보완0. 검토 SHA256 `ec6b0cfa66baa1d5379e1e8581d0fe9ac1e75a5625e51e5006c9b0d39a2a3360`로 한 트랜잭션 적용. DB 기존 필드 변경·삭제0, 공개 API36항목 실패0, 적용 후 dry run 추가0. 세부 묶음 전체 합계는 빈 칸26, 새 권종49·예매처8·일정21·링크7·다국어87 = **172행**이다.

## 3. 종료 회차 — 기본80건+한국 원더페스1건 적용 완료

기존 16시리즈를 검토하고 **15시리즈의 종료 회차 80건**을 `ENDED`로 만들었다. 일러스타 쁘띠는 2024년 이후 확인된 기존 회차가 이미 있어 중복 생성하지 않았다. **새 시리즈0·새 장소1**(한국만화박물관), 일정98(`COMPLETED`), 태그 연결240, 공식 링크80, 다국어146을 포함해 **645행 생성**이다. 새 회차에 붙는 자식 행만 만들고 기존 49회차·53장소·16시리즈의 어떤 값도 바꾸지 않았다.

이력 seed (`scls-platform/apps/api/src/scripts/seed-data/fill-3-history-2026-11.ts`), 검토 계획 (`scls-platform/docs/data/fill-3-history-plan.json`), DB/API 감사 (`scls-platform/docs/data/fill-3-history-audit.json`), 16개 시리즈 API 전수 확인 (`scls-platform/docs/data/fill-3-history-public-api.json`)에 값과 근거·검증 결과를 남겼다. 공식 원문의 이름을 기본 한국어 화면에도 그대로 표시하고 `sourceLocale`로 원문 언어를 명시했다. 임의의 영문/일문 번역은 만들지 않았다. 날짜만 있는 회차는 종일이며 종료 경계는 마지막 날 다음 날 00:00이다. 공연 종료 시각은 추정하지 않았다.

| 시리즈 | 새 회차 | 적용 후 2024년 이후 종료 회차(API) |
|---|---:|---:|
| AGF | 2 | 2 |
| AnimeJapan | 2 | 3 |
| 코믹마켓 | 4 | 5 |
| 코믹월드 | 20 | 32 |
| COMIC1 | 6 | 6 |
| COMITIA | 12 | 12 |
| FF14 팬페스티벌 | 3 | 3 |
| FF14 오케스트라 | 2 | 2 |
| G-STAR | 2 | 3 |
| hololive SUPER EXPO/fes | 6 | 6 |
| 일러스타 페스 | 9 | 13 |
| 일러스타 쁘띠 | 0 | 6 |
| PlayX4 | 2 | 3 |
| TGS | 2 | 3 |
| 원더페스티벌(한국 추가 포함) | 7 | 7 |
| WONDERLIVET | 2 | 3 |
| 합계(추가 소묶음 포함) | **81** | **109** |

대표적으로 COMITIA147~157과 특별행사 커미티아N은 [공식 전체 연혁](https://www.comitia.co.jp/history/), 원더페스 2024~2026 겨울/여름 6회는 [공식 지난 행사 목록](https://wonfes.jp/pastlist/), C104~107은 [주최 공식 연표](https://www.comiket.co.jp/archives/Chronology.html)로 확인했다. AGF는 [2024](https://2024.agfkorea.com/event)·[2025](https://2025.agfkorea.com/event)의 회차 고정 공식 사이트를 찾아 양일/3일과 09:30~18:00를 확인했다. [일러스타9 모집 공지](https://x.com/illustar_fes/status/1947262759395344576)의 10/3~4와 모집 시작 7/22를 구분했고, 6회는 [공식 판매 안내의 첨부 포스터](https://kr.linkedin.com/posts/illustar-fes_%EC%9D%BC%EB%9F%AC%EC%8A%A4%ED%83%80%ED%8E%98%EC%8A%A4-%EC%9D%BC%ED%8E%98-%EC%9D%BC%EB%9F%AC%EC%8A%A4%ED%83%806-activity-7286387458148048897-HXge)를 직접 읽어 2025-2/8~9 킨텍스를 확인했다.

새 장소의 이름·주소 `경기도 부천시 원미구 길주로1`·공식 URL은 [한국만화박물관](https://www.komacon.kr/comicsmuseum/)에서 확인했다. [주최 공지](https://x.com/illustar_fes/status/1821469346713223399)의 2024-10/3~6 부천 특별회차에만 연결했다. 정규 회차 번호나 쁘띠 명칭은 임의로 붙이지 않았다. 좌표·번역은 비웠다.

- dry run: 행사80·장소1·기존 값 변경0·삭제0. 기존 slug 중복0, 기존 엔티티에 붙는 자식 행0.
- 검토 SHA256: `1b7e282c43d09042be87c39c0d9cfba08568ad96b19cd745669135f6aaba5f89`.
- 같은 해시로 `--batch=history --apply --expect-plan=...`를 실행해 Serializable 한 트랜잭션 커밋 확인.
- 9개 관련 테이블의 모든 기존 ID와 필드를 전후 대조: 기존 값 변경0·삭제0, 신규 데이터 전 필드/행 수 계획과 일치. API 81항목(신규80회차+장소1) 실패0.
- 기본 묶음 뒤 운영 API 시리즈16·회차129·장소54. 아래 한국 추가 뒤 회차130. 시리즈별 회차 목록을 16개 전부 다시 읽어, 2024년 이후 종료 이력이 없는 시리즈 **0** 확인.
- 적용 후 dry run의 모든 생성·수정·삭제0. 세부 보완 seed도 `COUNTS {}`. API 타입 검사와 안전성 테스트3파일18개 통과, `git diff --check` 통과.

### 종료 이력에서 비우거나 제외한 것

- COMIC1은 주최 COMIC1準備会 발행 입장 카탈로그의 지정 판매처 보존 공지로 24~28회 날짜·도쿄 빅사이트·11:00~15:00(예정)를 확인했다. 25·26회는 주최 PDF 신청서 날짜도 대조했다. 26회의 세부 홀은 판매처와 참가사 안내가 달라 비웠다. 29회는 주최 PDF 매뉴얼 1쪽을 기준으로 했다.
- G-STAR2025는 공식 지난 행사 결과의 보존된 검색 본문에서 BTC 11/13~16·벡스코를 확인했다. 현재 해당 URL의 직접 HTTP 조회는404이므로 재접근성에 한계가 있다. 비공식 후기나 일정 모음으로 대체하지 않았다.
- TGS·AnimeJapan은 기존 초기 seed 정책과 같이 일반 공개일만 입력했다. 비즈니스 전용일은 별도 회차로 만들지 않았다. 동시 개최 hololive EXPO와 fes는 기존2027 데이터와 같은 두 회차로 분리했다. fes 공연별 시작12개, FF14 공연 시작6개는 입력하고 끝 시각은 NULL이다.
- 코믹월드179 본 행사와 [취소된 이타샤 부대 프로그램](https://comicw.net/itasha/294)을 구분했다. 본 행사 전체를 CANCELLED로 바꾸지 않았다. 일러스타 쁘띠 커넥트현대 청주 취소 제보의 원 공식 SNS는 현재 본문을 확인할 수 없어 일자·장소·취소를 확정 입력하지 않았다. 공식적으로 확인된 독립 취소 회차가 없어 이 묶음의 CANCELLED 생성은0이다.
- 새 과거 회차의 가격·판매처·세부 입장·종료 시각은 이번에 직접 확인한 값 외에는 비웠다. 기존 가격이나 다음 회차 가격을 복사하지 않았다. 새 박물관 장소를 포함한 좌표 미입력은37곳이며, 기존 미확인36곳의 목록과 새 장소는 최종 audit에서 확인 가능하다.
- 원더페스티벌2024 한국 계획의 원 날짜와 최종 상태는 현행 공식 자료에서 독립된 취소 회차로 확정하지 못했다. 2025 실제 개최 이력은 아래에 입력했고 추정한2024 취소 회차를 따로 만들지 않았다. 2027 코리아는 [2026-10-30 공식 변경 공지](https://wonfes.kr/bbs/board.php?bo_table=m01_01&wr_id=45)에서 4/10~11을 변경하고 새 날짜 미정이라고 명시해 확정 회차를 만들지 않았다.

### 한국 원더페스 추가 소묶음

[주최 개최 공지](https://www.wonfes.kr/bbs/board.php?bo_table=m01_01&wr_id=2)의 **원더페스티벌2025코리아, 2025-08-02~03, 킨텍스, 매일10:00~18:00**와 [공식 결과 공지](https://www.wonfes.kr/bbs/board.php?bo_table=m01_01&wr_id=41)의 실제 개최·종료를 확인해 기존 `wonder-festival` 시리즈에 `wonder-festival-2025-korea`를 추가했다. 일본 회차의 날짜·가격·장소를 복사하지 않았다.

추가 dry run (`scls-platform/docs/data/fill-3-history-extra-plan.json`)은 ENDED 회차1·COMPLETED 일정1·태그 연결3·공식 링크1·한국어1 = **7행**이며 기존 값 변경/삭제0이다. 검토 SHA256 `ce3387803d180290df3e1a25630713d3c0bd763c27e1efa3f25492c069f35df8`로 별도 Serializable 트랜잭션을 적용했다. 추가 감사 (`scls-platform/docs/data/fill-3-history-extra-audit.json`)에서 기존129회차를 포함한 모든 기존 필드 동일, 삭제0·예상 밖 생성0, API 대조1회차 실패0을 확인했다. 이력 묶음 합계는 ENDED81·장소1·일정99·태그 연결243·링크81·다국어147 = **652행**이다.

이력 seed 최종 재실행은 생성·수정·삭제 전부0. 최종 공개 API 시리즈16·회차130·장소54, 2024년 이후 종료 회차109, 종료 이력이 없는 시리즈0. 시리즈별 최종 API 결과 (`scls-platform/docs/data/fill-3-history-public-api.json`)에 전체 slug를 남겼다.

커밋은 순서대로 `740fd73`(세부 보완), `a8ea7c2`(계획 후보 검토), `33b2dff`(일러스타 세부 추가), `55a0b03`(종료80회차), `5a32508`(한국 원더페스1회차)다. 최종 보고서는 별도 문서 커밋으로 마무리했다. 원격 푸시는 하지 않았다.

### 생성한 종료 회차의 날짜·장소·근거 전수 목록

아래 날짜는 한국/일본 현지 날짜다. 종일 일정의 DB 종료는 마지막 날 다음 날 00:00이며, 시각이 있는 일정은 게시된 운영 시각을 사용한다. 세부 시각·공연별 시작 및 출처별 필드 매핑은 JSON plan의 provenance에 있다.

| 시리즈 | 회차 | 개최일 | 장소 | 공식 근거 |
|---|---|---|---|---|
| comitia | COMITIA147 | 2024-02-25 | 東京ビッグサイト | [1](https://www.comitia.co.jp/history/) |
| comitia | COMITIA148 | 2024-05-26 | 東京ビッグサイト | [1](https://www.comitia.co.jp/history/) |
| comitia | COMITIA149 | 2024-08-18 | 東京ビッグサイト | [1](https://www.comitia.co.jp/history/) |
| comitia | COMITIA150 | 2024-11-17 | 東京ビッグサイト | [1](https://www.comitia.co.jp/history/) |
| comitia | COMITIA151 | 2025-02-16 | 東京ビッグサイト | [1](https://www.comitia.co.jp/history/) |
| comitia | COMITIA152 | 2025-06-01 | 東京ビッグサイト | [1](https://www.comitia.co.jp/history/) |
| comitia | COMITIA153 | 2025-09-07 | 東京ビッグサイト | [1](https://www.comitia.co.jp/history/) |
| comitia | COMITIA154 | 2025-11-24 | 東京ビッグサイト | [1](https://www.comitia.co.jp/history/) |
| comitia | COMITIA155 | 2026-02-22 | 東京ビッグサイト | [1](https://www.comitia.co.jp/history/) |
| comitia | COMITIA156 | 2026-06-07 | 東京ビッグサイト | [1](https://www.comitia.co.jp/history/) |
| comitia | COMITIA157 | 2026-08-23 | 東京ビッグサイト | [1](https://www.comitia.co.jp/history/) |
| comitia | コミティアN | 2026-06-21 | 東京流通センター | [1](https://www.comitia.co.jp/history/) |
| wonder-festival | ワンダーフェスティバル2024[冬] | 2024-02-11 | 幕張メッセ | [1](https://wonfes.jp/pastlist/) |
| wonder-festival | ワンダーフェスティバル2024[夏] | 2024-07-28 | 幕張メッセ | [1](https://wonfes.jp/pastlist/) |
| wonder-festival | ワンダーフェスティバル2025[冬] | 2025-02-09 | 幕張メッセ | [1](https://wonfes.jp/pastlist/) |
| wonder-festival | ワンダーフェスティバル2025[夏] | 2025-07-27 | 幕張メッセ | [1](https://wonfes.jp/pastlist/) |
| wonder-festival | ワンダーフェスティバル2026[冬] | 2026-02-08 | 幕張メッセ | [1](https://wonfes.jp/pastlist/) |
| wonder-festival | ワンダーフェスティバル2026[夏] | 2026-07-26 | 幕張メッセ | [1](https://wonfes.jp/pastlist/) |
| comic-market | コミックマーケット104 | 2024-08-11~2024-08-12 | 東京ビッグサイト | [1](https://www.comiket.co.jp/archives/Chronology.html) |
| comic-market | コミックマーケット105 | 2024-12-29~2024-12-30 | 東京ビッグサイト | [1](https://www.comiket.co.jp/archives/Chronology.html) |
| comic-market | コミックマーケット106 | 2025-08-16~2025-08-17 | 東京ビッグサイト | [1](https://www.comiket.co.jp/archives/Chronology.html) |
| comic-market | コミックマーケット107 | 2025-12-30~2025-12-31 | 東京ビッグサイト | [1](https://www.comiket.co.jp/archives/Chronology.html) |
| comic1 | COMIC1☆24 | 2024-04-28 | 東京ビッグサイト | [1](https://ecs.toranoana.jp/tora/ec/item/040031143312/) |
| comic1 | COMIC1☆25 | 2024-10-13 | 東京ビッグサイト | [1](https://ecs.toranoana.jp/tora/ec/item/040031186538/) [2](https://www.comic1.jp/DL/COMIC1-25_entry.pdf) |
| comic1 | COMIC1☆26 | 2025-04-27 | 東京ビッグサイト | [1](https://ecs.toranoana.jp/tora/ec/item/040031231147/) [2](https://www.comic1.jp/DL/COMIC1-26_entry.pdf) |
| comic1 | COMIC1☆27 | 2025-10-13 | 東京ビッグサイト | [1](https://ecs.toranoana.jp/tora/ec/item/040031269284/) |
| comic1 | COMIC1☆28 | 2026-04-29 | 東京ビッグサイト | [1](https://ecs.toranoana.jp/tora/ec/item/040031309494/) |
| comic1 | COMIC1☆29 | 2026-10-18 | 東京ビッグサイト | [1](https://www.comic1.jp/DL/manual.pdf) |
| hololive-super-expo | hololive SUPER EXPO 2024 | 2024-03-16~2024-03-17 | 幕張メッセ | [1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2024/) |
| hololive-super-expo | hololive SUPER EXPO 2025 | 2025-03-08~2025-03-09 | 幕張メッセ | [1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2025/) |
| hololive-super-expo | hololive SUPER EXPO 2026 | 2026-03-06~2026-03-08 | 幕張メッセ | [1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2026/) |
| hololive-super-expo | hololive 5th fes. Capture the Moment | 2024-03-16~2024-03-17 | 幕張メッセ | [1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2024/) |
| hololive-super-expo | hololive 6th fes. Color Rise Harmony | 2025-03-08~2025-03-09 | 幕張メッセ | [1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2025/) |
| hololive-super-expo | hololive 7th fes. Ridin’ on Dreams | 2026-03-06~2026-03-08 | 幕張メッセ | [1](https://hololive.hololivepro.com/en/events/hololivesuperexpo2026/) |
| ffxiv-fan-festival | ファイナルファンタジーXIV ファンフェスティバル 2024 in 東京 | 2024-01-07~2024-01-08 | 東京ドーム | [1](https://fanfest.finalfantasyxiv.com/2023-24/jp/about/) |
| ffxiv-fan-festival | 2024 파이널판타지14 팬페스티벌 서울 | 2024-10-12~2024-10-13 | KINTEX | [1](https://www.ff14.co.kr/events/Fanfest2024/news/detail/10?pageNo=1) [2](https://www.actoz.com/publicize/press/1092) |
| ffxiv-fan-festival | ファイナルファンタジーXIV ファンフェスティバル 2026 in TOKYO | 2026-10-31~2026-11-01 | 幕張メッセ | [1](https://fanfest.finalfantasyxiv.com/2026/jp/about/) |
| ffxiv-orchestra-concert | 파이널판타지14 오케스트라 콘서트 | 2024-10-14~2024-10-15 | 경희대학교 평화의전당 | [1](https://www.ticketlink.co.kr/help/notice/60033) [2](https://www.youtube.com/watch?v=U4122pYYEGU) |
| ffxiv-orchestra-concert | FINAL FANTASY XIV ORCHESTRA CONCERT 2025 -Eorzean Symphony- | 2025-12-27~2025-12-28 | 東京国際フォーラム | [1](https://www.jp.square-enix.com/music/sem/page/ff14/concert/2025/) |
| anime-japan | AnimeJapan 2024 | 2024-03-23~2024-03-24 | 東京ビッグサイト | [1](https://anime-japan.jp/2024/about/) |
| anime-japan | AnimeJapan 2025 | 2025-03-22~2025-03-23 | 東京ビッグサイト | [1](https://anime-japan.jp/2025/about/) |
| tokyo-game-show | TOKYO GAME SHOW 2024 | 2024-09-28~2024-09-29 | 幕張メッセ | [1](https://expo.nikkeibp.co.jp/tgs/2024/en/) |
| tokyo-game-show | TOKYO GAME SHOW 2025 | 2025-09-27~2025-09-28 | 幕張メッセ | [1](https://tgs.cesa.or.jp/2025/en) |
| playx4 | 2024 플레이엑스포 | 2024-05-23~2024-05-26 | KINTEX | [1](https://gnews.gg.go.kr/news/news_detail.do?number=202405201402253661C049&s_code=C049) |
| playx4 | 2025 플레이엑스포 | 2025-05-22~2025-05-25 | KINTEX | [1](https://gnews.gg.go.kr/briefing/brief_gongbo_view.do?BS_CODE=s017&number=66081) |
| g-star | G-STAR 2024 | 2024-11-14~2024-11-17 | BEXCO | [1](https://www.gstar.or.kr/board/board_user_view.do?bd_idx=1129&bmt_idx=1) |
| g-star | G-STAR 2025 | 2025-11-13~2025-11-16 | BEXCO | [1](https://www.gstar.or.kr/gstar/gstar_last_list.do) |
| agf | Anime X Game Festival 2024 | 2024-12-07~2024-12-08 | KINTEX | [1](https://2024.agfkorea.com/event) |
| agf | Anime X Game Festival 2025 | 2025-12-05~2025-12-07 | KINTEX | [1](https://2025.agfkorea.com/event) |
| wonderlivet | WONDERLIVET 2024 | 2024-11-08~2024-11-10 | KINTEX | [1](https://www.ticketlink.co.kr/help/notice/59955) |
| wonderlivet | WONDERLIVET 2025 | 2025-11-14~2025-11-16 | KINTEX | [1](https://www.ticketlink.co.kr/help/notice/62672) |
| illustar-fes | 제3회 일러스타 페스 | 2024-02-17~2024-02-18 | KINTEX | [1](https://x.com/illustar_fes/status/1754096655878795605) [2](https://x.com/illustar_fes/status/1758334551015993365) |
| illustar-fes | 제4회 일러스타 페스 | 2024-05-04~2024-05-05 | KINTEX | [1](https://x.com/illustar_fes/status/1762687443130880465) |
| illustar-fes | 일러스타 페스 | 2024-10-03~2024-10-06 | 한국만화박물관 | [1](https://x.com/illustar_fes/status/1821469346713223399) |
| illustar-fes | 일러스타 페스 5 | 2024-08-24~2024-08-25 | SETEC | [1](https://www.setec.or.kr/front/schedule/view.do?sIdx=1955) |
| illustar-fes | 일러스타 페스 6 | 2025-02-08~2025-02-09 | KINTEX | [1](https://kr.linkedin.com/posts/illustar-fes_%EC%9D%BC%EB%9F%AC%EC%8A%A4%ED%83%80%ED%8E%98%EC%8A%A4-%EC%9D%BC%ED%8E%98-%EC%9D%BC%EB%9F%AC%EC%8A%A4%ED%83%806-activity-7286387458148048897-HXge) |
| illustar-fes | 일러스타 페스 7 | 2025-05-03~2025-05-04 | KINTEX | [1](https://x.com/illustar_fes/status/1917053001451405443) [2](https://x.com/illustar_fes/status/1872117590010867938) |
| illustar-fes | 일러스타 페스 8 | 2025-08-09~2025-08-10 | BEXCO | [1](https://x.com/illustar_fes/status/1912171131194548646) |
| illustar-fes | 일러스타 페스 9 | 2025-10-03~2025-10-04 | KINTEX | [1](https://x.com/illustar_fes/status/1947262759395344576) |
| illustar-fes | 일러스타 페스 10 | 2026-02-21~2026-02-22 | KINTEX | [1](https://illustar.net/performance-list/wpAwmW5E) [2](https://api.illustar.net/v1/concert?row_per_page=100&page=1&keyword=) |
| comic-world | 123회 부산코믹월드 | 2024-01-27~2024-01-28 | BEXCO | [1](https://comicw.net/notice/4048) |
| comic-world | 176회 서울코믹월드 | 2024-03-09~2024-03-10 | aT센터 | [1](https://comicw.net/notice/4052) |
| comic-world | 177회 서울코믹월드 | 2024-05-11~2024-05-12 | 수원메쎄 | [1](https://comicw.net/notice/4065) |
| comic-world | 124회 부산코믹월드 | 2024-06-01~2024-06-02 | BEXCO | [1](https://comicw.net/notice/4084) |
| comic-world | 코믹월드 2024 SUMMER | 2024-07-20~2024-07-21 | KINTEX | [1](https://comicw.net/notice/4093) |
| comic-world | 125회 부산코믹월드 | 2024-09-21~2024-09-22 | BEXCO | [1](https://comicw.net/notice/4104) |
| comic-world | 179회 서울코믹월드 | 2024-10-05~2024-10-06 | 수원메쎄 | [1](https://comicw.net/notice/4105) |
| comic-world | 코믹월드 대구 11 | 2024-11-23~2024-11-24 | EXCO | [1](https://comicw.net/notice/4114) |
| comic-world | 코믹월드 2024 WINTER | 2024-12-21~2024-12-22 | KINTEX | [1](https://comicw.net/notice/4119) |
| comic-world | 코믹월드 317 부산 | 2025-01-11~2025-01-12 | BEXCO | [1](https://comicw.net/c/3) |
| comic-world | 코믹월드 318 일산 | 2025-03-22~2025-03-23 | KINTEX | [1](https://comicw.net/c/4) |
| comic-world | 코믹월드 319 부산 | 2025-04-12~2025-04-13 | BEXCO | [1](https://comicw.net/c/5) |
| comic-world | 코믹월드 320 수원 | 2025-05-17~2025-05-18 | 수원메쎄 | [1](https://comicw.net/c/6) |
| comic-world | 코믹월드 321 청주 | 2025-06-07~2025-06-08 | 청주오스코 | [1](https://comicw.net/c/7) |
| comic-world | 코믹월드 SUMMER 2025 | 2025-07-19~2025-07-20 | KINTEX | [1](https://comicw.net/c/8) |
| comic-world | 코믹월드 323 울산 | 2025-08-16~2025-08-17 | 울산 유에코(UECO) | [1](https://comicw.net/c/94) |
| comic-world | 코믹월드 324 일산 | 2025-09-13~2025-09-14 | KINTEX | [1](https://comicw.net/c/95) |
| comic-world | 코믹월드 325 수원 | 2025-10-25~2025-10-26 | 수원메쎄 | [1](https://comicw.net/c/104) |
| comic-world | 코믹월드 326 대구 | 2025-11-29~2025-11-30 | EXCO | [1](https://comicw.net/c/105) |
| comic-world | 코믹월드 WINTER 2025 | 2025-12-20~2025-12-21 | KINTEX | [1](https://comicw.net/c/106) |


## 부록: 세부 보완 값별 근거

기존 필드 보완 값과 생성된 권종·판매처·일정·링크의 실제 값을 기록한다. 다국어 제목·설명은 같은 행의 공식 원문 또는 한국어 요약이며, 개별 문자열과 매핑은 각 dry run JSON에 보존했다.

| 대상 | 필드 | 입력값 | 공식 근거 |
|---|---|---|---|
| saitama-super-arena | latitude | 35.895081 | [근거1](https://www.saitama-arena.co.jp/access/) |
| saitama-super-arena | longitude | 139.6307319 | [근거1](https://www.saitama-arena.co.jp/access/) |
| miyako-messe | latitude | 35.012936 | [근거1](https://www.miyakomesse.jp/access/) |
| miyako-messe | longitude | 135.7809608 | [근거1](https://www.miyakomesse.jp/access/) |
| belluna-dome | latitude | 35.7685488 | [근거1](https://www.seibulions.jp/stadium/access/) |
| belluna-dome | longitude | 139.4205084 | [근거1](https://www.seibulions.jp/stadium/access/) |
| axes-sapporo | latitude | 43.0384178 | [근거1](https://www.axes.or.jp/access.html) |
| axes-sapporo | longitude | 141.4500115 | [근거1](https://www.axes.or.jp/access.html) |
| nippon-budokan | latitude | 35.69333 | [근거1](https://www.nipponbudokan.or.jp/about/access) |
| nippon-budokan | longitude | 139.7497076 | [근거1](https://www.nipponbudokan.or.jp/about/access) |
| makuhari-messe | latitude | 35.6476856 | [근거1](https://www.m-messe.co.jp/en/access/) |
| makuhari-messe | longitude | 140.0355286 | [근거1](https://www.m-messe.co.jp/en/access/) |
| yume-messe-miyagi | latitude | 38.2747802 | [근거1](https://www.yumemesse.or.jp/access/) |
| yume-messe-miyagi | longitude | 140.9955052 | [근거1](https://www.yumemesse.or.jp/access/) |
| tokyo-garden-theater | latitude | 35.6377592 | [근거1](https://www.shopping-sumitomo-rd.com/tokyo_garden_theater/access/) |
| tokyo-garden-theater | longitude | 139.7920197 | [근거1](https://www.shopping-sumitomo-rd.com/tokyo_garden_theater/access/) |
| tokyo-big-sight | latitude | 35.6321364 | [근거1](https://www.bigsight.jp/english/visitor/access/) |
| tokyo-big-sight | longitude | 139.7974687 | [근거1](https://www.bigsight.jp/english/visitor/access/) |
| kitakyushu-messe | latitude | 33.889633 | [근거1](https://hello-kitakyushu.or.jp/access) |
| kitakyushu-messe | longitude | 130.885349 | [근거1](https://hello-kitakyushu.or.jp/access) |
| yoyogi-national-gymnasium | latitude | 35.667776 | [근거1](https://www.jpnsport.go.jp/yoyogi/access.html) |
| yoyogi-national-gymnasium | longitude | 139.700154 | [근거1](https://www.jpnsport.go.jp/yoyogi/access.html) |
| cheongju-univ-seogwoo-gymnasium | latitude | 36.6623391 | [근거1](https://cjyu.cheongju.go.kr/home/sub.do?code1=apply1&menukey=7104&mode=view&sn=1388) |
| cheongju-univ-seogwoo-gymnasium | longitude | 127.5026768 | [근거1](https://cjyu.cheongju.go.kr/home/sub.do?code1=apply1&menukey=7104&mode=view&sn=1388) |
| cheongju-univ-seogwoo-gymnasium | officialUrl | https://www.cju.ac.kr/culturegym/index.do | [근거1](https://www.cju.ac.kr/culturegym/index.do) |
| jeonju-indoor-gymnasium | officialUrl | https://www.jbsports.or.kr/site/menu/MENU_000000000000059 | [근거1](https://www.jbsports.or.kr/site/menu/MENU_000000000000059) |

| 회차/대상 | 생성 항목 | 입력값 | 공식 근거 |
|---|---|---|---|
| playx4-2026:사전등록 일반 4일권 | eventTicketType | 사전등록 일반 4일권: {"KRW":3000} / 일반 참가자 사전등록, 4일 무제한 입장. | [근거1](https://www.playx4.or.kr/b2c/member/guide.php) |
| playx4-2026:사전등록 코스어 4일권 | eventTicketType | 사전등록 코스어 4일권: {"KRW":3000} / 코스어 사전등록 필수. 라운지는 선착순 이용, 현장등록 불가. | [근거1](https://www.playx4.or.kr/b2c/member/guide.php) |
| playx4-2026:현장등록 성인 1일권 | eventTicketType | 현장등록 성인 1일권: {"KRW":10000} / 현장 결제 당일 입장권. | [근거1](https://www.playx4.or.kr/b2c/member/guide.php) |
| playx4-2026:현장등록 초·중·고등학생 1일권 | eventTicketType | 현장등록 초·중·고등학생 1일권: {"KRW":6000} / 해당 증빙서류 지참. | [근거1](https://www.playx4.or.kr/b2c/member/guide.php) |
| playx4-2026:무료입장 대상자 4일권 | eventTicketType | 무료입장 대상자 4일권: {"KRW":0} / 미취학아동·만65세 이상·국가유공자·장애인 및 동반1인. 증빙 지참, 장애인 동반1인은 동행 및 사전등록 필수. | [근거1](https://www.playx4.or.kr/b2c/member/guide.php) |
| playx4-2026:히어로 리스펙트 4일권 | eventTicketType | 히어로 리스펙트 4일권: {"KRW":0} / 현역 군인·현직 경찰관·소방관. 공식 안내에 따른 증빙 지참. | [근거1](https://www.playx4.or.kr/b2c/member/guide.php) |
| wonder-festival-2027-winter:우선 입장권 | eventTicketType | 우선 입장권: {"JPY":7500} / ja: 優先入場券 | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:2일 패스 (일본 국내) | eventTicketType | 2일 패스 (일본 국내): {"JPY":5000} / ja: ワンフェス2DAYSパス | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:사전 일반 입장권 (일본 국내) | eventTicketType | 사전 일반 입장권 (일본 국내): {"JPY":3500} / ja: 前売り入場券 一般 | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:사전 T셔츠 포함 입장권 | eventTicketType | 사전 T셔츠 포함 입장권: {"JPY":7000} / ja: 一般限定Tシャツ付き | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:사전 U22 할인 입장권 | eventTicketType | 사전 U22 할인 입장권: {"JPY":2200} / ja: U22割 | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:사전 오후 할인 입장권 | eventTicketType | 사전 오후 할인 입장권: {"JPY":2300} / ja: 前売り入場券 午後割 | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:14시 입장권 | eventTicketType | 14시 입장권: {"JPY":1500} / ja: ふらっとチケット14 | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:당일 입장권 | eventTicketType | 당일 입장권: {"JPY":4000} / ja: 当日券 | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:2일 패스 (해외 거주자) | eventTicketType | 2일 패스 (해외 거주자): {"JPY":5200} / ja: ワンフェス2DAYSパス | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:사전 일반 입장권 (해외 거주자) | eventTicketType | 사전 일반 입장권 (해외 거주자): {"JPY":3700} / ja: 前売り入場券 | [근거1](https://wonfes.jp/specialsite/ticket/) |
| hololive-super-expo-2027:EXPO 현장 입장권 | eventTicketType | EXPO 현장 입장권: {"JPY":6600} / en: Venue Ticket | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-8th-fes-2027:일반 지정석 | eventTicketType | 일반 지정석: {"JPY":11000} / en: General Reserved Tickets | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-8th-fes-2027:여성 전용 구역 | eventTicketType | 여성 전용 구역: {"JPY":11000} / en: Women-Only Area Tickets | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-8th-fes-2027:패밀리 2인권 | eventTicketType | 패밀리 2인권: {"JPY":22000} / en: Family Combi Tickets | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| comiket-108:오전 입장 리스트밴드 | eventTicketType | 오전 입장 리스트밴드: {"JPY":1210} / ja: 午前入場 | [근거1](https://www.comiket.co.jp/info-a/C108/images/C108chart.png) [근거2](https://www.comiket.co.jp/info-a/C108/C108EntryTicket4.html) |
| comiket-108:오후 입장 리스트밴드 (전문점) | eventTicketType | 오후 입장 리스트밴드 (전문점): {"JPY":440} / ja: 午後入場 | [근거1](https://www.comiket.co.jp/info-a/C108/images/C108chart.png) [근거2](https://www.comiket.co.jp/info-a/C108/C108EntryTicket4.html) |
| comiket-108:오후 입장 리스트밴드 (당일 현장) | eventTicketType | 오후 입장 리스트밴드 (당일 현장): {"JPY":1000} / ja: 午後入場 | [근거1](https://www.comiket.co.jp/info-a/C108/images/C108chart.png) [근거2](https://www.comiket.co.jp/info-a/C108/C108EntryTicket4.html) |
| wonder-festival-2027-winter:ローチケ:DOMESTIC | eventTicketChannel | ローチケ / DOMESTIC / http://l-tike.com/event/wf/ | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:ローソンチケット (海外在住者向け):OVERSEAS | eventTicketChannel | ローソンチケット (海外在住者向け) / OVERSEAS / https://l-tike.com/st1/wf-inbound | [근거1](https://wonfes.jp/specialsite/ticket/) |
| playx4-2026:네이버 예약:DOMESTIC | eventTicketChannel | 네이버 예약 / DOMESTIC / 개별 URL 미확인 | [근거1](https://www.playx4.or.kr/b2c/member/guide.php) |
| wonder-festival-2027-winter:LOTTERY_OPEN:2026-11-27T03:00:00.000Z | eventSchedule | 우선 입장권 해양당 VISA 선행 추첨 / LOTTERY_OPEN / 2026-11-27T12:00:00+09:00 ~ 2026-11-30T23:59:00+09:00 / Asia/Tokyo | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:LOTTERY_OPEN:2026-12-04T03:00:00.000Z | eventSchedule | 우선 입장권 일반 추첨 / LOTTERY_OPEN / 2026-12-04T12:00:00+09:00 ~ 2026-12-14T23:59:00+09:00 / Asia/Tokyo | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:TICKET_OPEN:2026-12-18T03:00:00.000Z | eventSchedule | 2일 패스·사전 1차·해외 거주자 판매 시작 / TICKET_OPEN / 2026-12-18T12:00:00+09:00 ~ 종료 미확인 / Asia/Tokyo | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:TICKET_CLOSE:2027-02-12T14:59:00.000Z | eventSchedule | 2일 패스·사전 판매 종료 / TICKET_CLOSE / 2027-02-12T23:59:00+09:00 ~ 종료 미확인 / Asia/Tokyo | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:TICKET_OPEN:2026-12-21T03:00:00.000Z | eventSchedule | 사전 입장권 2차 / TICKET_OPEN / 2026-12-21T12:00:00+09:00 ~ 종료 미확인 / Asia/Tokyo | [근거1](https://wonfes.jp/specialsite/ticket/) |
| wonder-festival-2027-winter:TICKET_OPEN:2027-01-08T03:00:00.000Z | eventSchedule | 사전 입장권 3차·오후·14시권 판매 시작 / TICKET_OPEN / 2027-01-08T12:00:00+09:00 ~ 종료 미확인 / Asia/Tokyo | [근거1](https://wonfes.jp/specialsite/ticket/) |
| hololive-super-expo-2027:LOTTERY_OPEN:2026-11-20T11:00:00.000Z | eventSchedule | 1차 선행 추첨 / LOTTERY_OPEN / 2026-11-20T20:00:00+09:00 ~ 2026-11-29T23:59:00+09:00 / Asia/Tokyo | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-super-expo-2027:LOTTERY_OPEN:2026-12-10T03:00:00.000Z | eventSchedule | 2차 선행 추첨 / LOTTERY_OPEN / 2026-12-10T12:00:00+09:00 ~ 2026-12-20T23:59:00+09:00 / Asia/Tokyo | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-super-expo-2027:LOTTERY_OPEN:2027-01-07T03:00:00.000Z | eventSchedule | 3차 선행 추첨 / LOTTERY_OPEN / 2027-01-07T12:00:00+09:00 ~ 2027-01-13T23:59:00+09:00 / Asia/Tokyo | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-super-expo-2027:TICKET_OPEN:2027-02-06T03:00:00.000Z | eventSchedule | 일반 판매 시작 / TICKET_OPEN / 2027-02-06T12:00:00+09:00 ~ 종료 미확인 / Asia/Tokyo | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-8th-fes-2027:LOTTERY_OPEN:2026-11-20T11:00:00.000Z | eventSchedule | 1차 선행 추첨 / LOTTERY_OPEN / 2026-11-20T20:00:00+09:00 ~ 2026-11-29T23:59:00+09:00 / Asia/Tokyo | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-8th-fes-2027:LOTTERY_OPEN:2026-12-10T03:00:00.000Z | eventSchedule | 2차 선행 추첨 / LOTTERY_OPEN / 2026-12-10T12:00:00+09:00 ~ 2026-12-20T23:59:00+09:00 / Asia/Tokyo | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-8th-fes-2027:LOTTERY_OPEN:2027-01-07T03:00:00.000Z | eventSchedule | 3차 선행 추첨 / LOTTERY_OPEN / 2027-01-07T12:00:00+09:00 ~ 2027-01-13T23:59:00+09:00 / Asia/Tokyo | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-8th-fes-2027:TICKET_OPEN:2027-02-06T03:00:00.000Z | eventSchedule | 일반 판매 시작 / TICKET_OPEN / 2027-02-06T12:00:00+09:00 ~ 종료 미확인 / Asia/Tokyo | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-8th-fes-2027:TICKET_OPEN:2026-11-20T11:00:00.000Z | eventSchedule | 스트리밍 티켓 판매 / TICKET_OPEN / 2026-11-20T20:00:00+09:00 ~ 2027-04-14T20:00:00+09:00 / Asia/Tokyo | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-8th-fes-2027:EVENT_START:2027-03-12T08:00:00.000Z | eventSchedule | STAGE1 입장 시작 / EVENT_START / 2027-03-12T17:00:00+09:00 ~ 종료 미확인 / Asia/Tokyo | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-8th-fes-2027:EVENT_START:2027-03-13T02:30:00.000Z | eventSchedule | Dreams STAGE 입장 시작 / EVENT_START / 2027-03-13T11:30:00+09:00 ~ 종료 미확인 / Asia/Tokyo | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-8th-fes-2027:EVENT_START:2027-03-13T08:00:00.000Z | eventSchedule | STAGE2 입장 시작 / EVENT_START / 2027-03-13T17:00:00+09:00 ~ 종료 미확인 / Asia/Tokyo | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| hololive-8th-fes-2027:EVENT_START:2027-03-14T02:30:00.000Z | eventSchedule | STAGE3 입장 시작 / EVENT_START / 2027-03-14T11:30:00+09:00 ~ 종료 미확인 / Asia/Tokyo | [근거1](https://hololivesuperexpo.hololivepro.com/2027/en/ticket/) |
| comiket-108:TICKET_OPEN:2026-07-10T15:00:00.000Z | eventSchedule | 오전·오후 리스트밴드 전문점 판매 시작 / TICKET_OPEN / 2026-07-11T00:00:00+09:00 ~ 종료 미확인 / Asia/Tokyo / 종일 | [근거1](https://www.comiket.co.jp/info-a/C108/C108EntryTicket4.html) |
| playx4-2026:TICKET_OPEN:2026-03-31T15:00:00.000Z | eventSchedule | 사전등록 / TICKET_OPEN / 2026-04-01T00:00:00+09:00 ~ 2026-05-16T00:00:00+09:00 / Asia/Seoul / 종일 | [근거1](https://www.playx4.or.kr/b2c/member/guide.php) |
| comiket-108:https://www.comiket.co.jp/info-a/C108/C108EntryTicket4.html | eventUrl | TICKET: https://www.comiket.co.jp/info-a/C108/C108EntryTicket4.html | [근거1](https://www.comiket.co.jp/info-a/C108/C108EntryTicket4.html) |
| playx4-2026:https://www.playx4.or.kr/b2c/member/guide.php | eventUrl | TICKET: https://www.playx4.or.kr/b2c/member/guide.php | [근거1](https://www.playx4.or.kr/b2c/member/guide.php) |
| illustar-fes-11:일러스타 멤버스 + 얼리 입장권 [토] | eventTicketType | 일러스타 멤버스 + 얼리 입장권 [토]: {"KRW":20000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/EPQ6RDQ2) |
| illustar-fes-11:일러스타 멤버스 + 얼리 입장권 [일] | eventTicketType | 일러스타 멤버스 + 얼리 입장권 [일]: {"KRW":20000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/EPQ6RDQ2) |
| illustar-fes-11:얼리(선행) 입장권 [토] | eventTicketType | 얼리(선행) 입장권 [토]: {"KRW":17000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/EPQ6RDQ2) |
| illustar-fes-11:얼리(선행) 입장권 [일] | eventTicketType | 얼리(선행) 입장권 [일]: {"KRW":17000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/EPQ6RDQ2) |
| illustar-fes-11:일반 입장권 [토] | eventTicketType | 일반 입장권 [토]: {"KRW":10000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/EPQ6RDQ2) |
| illustar-fes-11:일반 입장권 [일] | eventTicketType | 일반 입장권 [일]: {"KRW":10000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/EPQ6RDQ2) |
| illustar-fes-12:일러스타 멤버스 + 얼리 입장권 [토] | eventTicketType | 일러스타 멤버스 + 얼리 입장권 [토]: {"KRW":22000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/LqANbYAp) |
| illustar-fes-12:일러스타 멤버스 + 얼리 입장권 [일] | eventTicketType | 일러스타 멤버스 + 얼리 입장권 [일]: {"KRW":22000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/LqANbYAp) |
| illustar-fes-12:얼리(선행) 입장권 [토] | eventTicketType | 얼리(선행) 입장권 [토]: {"KRW":17000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/LqANbYAp) |
| illustar-fes-12:얼리(선행) 입장권 [일] | eventTicketType | 얼리(선행) 입장권 [일]: {"KRW":17000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/LqANbYAp) |
| illustar-fes-12:일반 입장권 [토] | eventTicketType | 일반 입장권 [토]: {"KRW":10000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/LqANbYAp) |
| illustar-fes-12:일반 입장권 [일] | eventTicketType | 일반 입장권 [일]: {"KRW":10000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/LqANbYAp) |
| illustar-fes-13:일러스타 멤버스 + 얼리 입장권 [토] | eventTicketType | 일러스타 멤버스 + 얼리 입장권 [토]: {"KRW":22000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/0JAP4rAP) |
| illustar-fes-13:일러스타 멤버스 + 얼리 입장권 [일] | eventTicketType | 일러스타 멤버스 + 얼리 입장권 [일]: {"KRW":20000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/0JAP4rAP) |
| illustar-fes-13:얼리(선행) 입장권 [토] | eventTicketType | 얼리(선행) 입장권 [토]: {"KRW":17000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/0JAP4rAP) |
| illustar-fes-13:얼리(선행) 입장권 [일] | eventTicketType | 얼리(선행) 입장권 [일]: {"KRW":15000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/0JAP4rAP) |
| illustar-fes-13:일반 입장권 [토] | eventTicketType | 일반 입장권 [토]: {"KRW":10000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/0JAP4rAP) |
| illustar-fes-13:일반 입장권 [일] | eventTicketType | 일반 입장권 [일]: {"KRW":8000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/0JAP4rAP) |
| illustar-fes-15:일러스타 멤버스 + 얼리 입장권 [토] | eventTicketType | 일러스타 멤버스 + 얼리 입장권 [토]: {"KRW":20000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/vonDwg5m) |
| illustar-fes-15:일러스타 멤버스 + 얼리 입장권 [일] | eventTicketType | 일러스타 멤버스 + 얼리 입장권 [일]: {"KRW":20000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/vonDwg5m) |
| illustar-fes-15:얼리(선행) 입장권 [토] | eventTicketType | 얼리(선행) 입장권 [토]: {"KRW":15000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/vonDwg5m) |
| illustar-fes-15:얼리(선행) 입장권 [일] | eventTicketType | 얼리(선행) 입장권 [일]: {"KRW":15000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/vonDwg5m) |
| illustar-fes-15:일반 입장권 [토] | eventTicketType | 일반 입장권 [토]: {"KRW":8000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/vonDwg5m) |
| illustar-fes-15:일반 입장권 [일] | eventTicketType | 일반 입장권 [일]: {"KRW":8000} / 해당 요일 1일권. 2026-11-29 공식 판매 화면 표시 금액(할인 표시가 있으면 할인 적용 금액). 멤버스 정가 22,000원, 얼리 정가 17,000원, 일반 정가 10,000원. | [근거1](https://illustar.net/performance-list/vonDwg5m) |
| illustar-fes-14:일러스타 멤버스 + 얼리 입장권 [토] | eventTicketType | 일러스타 멤버스 + 얼리 입장권 [토]: {"KRW":22000} | [근거1](https://illustar.net/performance-list/mEQ8Nzne) |
| illustar-fes-14:일러스타 멤버스 + 얼리 입장권 [일] | eventTicketType | 일러스타 멤버스 + 얼리 입장권 [일]: {"KRW":22000} | [근거1](https://illustar.net/performance-list/mEQ8Nzne) |
| illustar-fes-11:일러스타 공식 예매:DOMESTIC | eventTicketChannel | 일러스타 공식 예매 / DOMESTIC / https://illustar.net/performance-list/EPQ6RDQ2 | [근거1](https://illustar.net/performance-list/EPQ6RDQ2) |
| illustar-fes-12:일러스타 공식 예매:DOMESTIC | eventTicketChannel | 일러스타 공식 예매 / DOMESTIC / https://illustar.net/performance-list/LqANbYAp | [근거1](https://illustar.net/performance-list/LqANbYAp) |
| illustar-fes-13:일러스타 공식 예매:DOMESTIC | eventTicketChannel | 일러스타 공식 예매 / DOMESTIC / https://illustar.net/performance-list/0JAP4rAP | [근거1](https://illustar.net/performance-list/0JAP4rAP) |
| illustar-fes-15:일러스타 공식 예매:DOMESTIC | eventTicketChannel | 일러스타 공식 예매 / DOMESTIC / https://illustar.net/performance-list/vonDwg5m | [근거1](https://illustar.net/performance-list/vonDwg5m) |
| illustar-fes-14:일러스타 공식 예매:DOMESTIC | eventTicketChannel | 일러스타 공식 예매 / DOMESTIC / https://illustar.net/performance-list/mEQ8Nzne | [근거1](https://illustar.net/performance-list/mEQ8Nzne) |
| illustar-fes-11:https://illustar.net/performance-list/EPQ6RDQ2 | eventUrl | TICKET: https://illustar.net/performance-list/EPQ6RDQ2 | [근거1](https://illustar.net/performance-list/EPQ6RDQ2) |
| illustar-fes-12:https://illustar.net/performance-list/LqANbYAp | eventUrl | TICKET: https://illustar.net/performance-list/LqANbYAp | [근거1](https://illustar.net/performance-list/LqANbYAp) |
| illustar-fes-13:https://illustar.net/performance-list/0JAP4rAP | eventUrl | TICKET: https://illustar.net/performance-list/0JAP4rAP | [근거1](https://illustar.net/performance-list/0JAP4rAP) |
| illustar-fes-15:https://illustar.net/performance-list/vonDwg5m | eventUrl | TICKET: https://illustar.net/performance-list/vonDwg5m | [근거1](https://illustar.net/performance-list/vonDwg5m) |
| illustar-fes-14:https://illustar.net/performance-list/mEQ8Nzne | eventUrl | TICKET: https://illustar.net/performance-list/mEQ8Nzne | [근거1](https://illustar.net/performance-list/mEQ8Nzne) |

