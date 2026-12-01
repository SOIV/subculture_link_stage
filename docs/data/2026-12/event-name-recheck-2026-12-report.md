# 행사 이름 재확인·정리 (2026-12-01)

오너 결정(2026-12-01)에 따라 보류 후보 3건을 다시 확인하고, 행사·시리즈 이름 행의 표기와 출처를 정리해 운영 DB에 적용했다. 기준은 [12. 데이터 이름·언어·출처 기준](../../plan/12-data-naming-locale-source-standard.md) §2·§3·§7에 반영했다.

근거 파일(scls-platform, 기계용):

- `docs/data/event-name-recheck-2026-12-audit.json` — 전체 감사·결정 초안
- `docs/data/event-name-recheck-2026-12-apply-audit.json` — 적용 기록
- `docs/data/event-name-recheck-2026-12-public-api-audit.json` — 운영 API 확인

## 1. 보류 3건 재확인 — 여전히 미확정

세 건 모두 DB에 아무것도 만들지 않았다.

| 후보 | 왜 보류인가 | 확인한 URL |
|---|---|---|
| ComicSphere 2027 | 티켓의 "3.14 (토) / 3.15 (일)"이 실제 요일(2027-03-14 일, 03-15 월)과 안 맞음. 지도에 시설명·주소 없음, 공지 비어 있음. 운영 DB에 시리즈도 없음. 표기(ComicSphre / COMIC SPHRE)는 임의로 고치지 않음 | https://www.comicsphere.kr/ · https://www.comicsphere.kr/tickets · https://www.comicsphere.kr/map · https://www.comicsphere.kr/notice |
| 니코니코 초회의 2027 | 주최 발표는 "2027년 4월"까지만. 날짜·장소 미발표라 2026년 값을 복사하지 않음. 운영 DB에 시리즈 없음 | https://dwango.co.jp/news/5114875097382912/ · https://chokaigi.jp/ · https://chokaigi.jp/2026/about/ |
| 플레이엑스포(PlayX4) 2027 | 공식 개요·공지와 경기도 기사에 2027 개최 언급만 있고 날짜·장소 없음 | https://www.playx4.or.kr/ · https://www.playx4.or.kr/b2c/playx4/page1.php · https://www.playx4.or.kr/b2c/board/notice.php · https://gnews.gg.go.kr/news/news_detail.do?number=202605281007375514C076&s_code=C076 |

## 2. 이름 정리 적용 결과

| 항목 | 값 |
|---|---|
| 검토 범위 | 시리즈 16 · 회차 130 · 이름 행 438 |
| 바뀐 행 / 칸 | **63행 · 114칸** (OFFICIAL 20 · HUMAN 43) |
| 제목 문자열 변경 | 8행 (아래 표) |
| 새 행 · 삭제 · 원문 언어 변경 | 0 · 0 · 0 |
| 계획 해시 | `70d3eb13910b0c8cefc8506ad49cb03b71acb126dad4c3ce8cbb11f38c7b66b6` (검토 해시 = 적용 해시) |
| 적용 방식 | Serializable 트랜잭션, 조건부 갱신 |
| 적용 후 확인 | 트랜잭션 안 재계획 0건, 커밋 후 읽기 전용 재계획 0건, 별도 dry run 0건. 전후 스냅샷 차이 = 검토한 63행·114칸 그대로, 예상 밖 변경 0 |
| 자동 번역 표시 제거 | 56행 |

### 제목이 바뀐 8행 (모두 ko)

| 종류 | slug | 전 | 후 | 출처 |
|---|---|---|---|---|
| 회차 | g-star-2024 | G-STAR 2024 | 지스타(G-STAR) 2024 | HUMAN |
| 회차 | g-star-2025 | G-STAR 2025 | 지스타(G-STAR) 2025 | HUMAN |
| 회차 | g-star-2026 | 지스타 2026 | 지스타(G-STAR) 2026 | HUMAN |
| 회차 | playx4-2024 | 2024 플레이엑스포 | 플레이엑스포(PlayX4) 2024 | HUMAN |
| 회차 | playx4-2025 | 2025 플레이엑스포 | 플레이엑스포(PlayX4) 2025 | HUMAN |
| 회차 | playx4-2026 | 2026 플레이엑스포 | 플레이엑스포(PlayX4) 2026 | HUMAN |
| 시리즈 | playx4 | 플레이엑스포 (PlayX4) | 플레이엑스포(PlayX4) | OFFICIAL |
| 시리즈 | ffxiv-orchestra-concert | FINAL FANTASY XIV ORCHESTRA CONCERT | 파이널판타지14 오케스트라 콘서트 | OFFICIAL |

FFXIV 오케스트라 시리즈 ko는 오너가 OFFICIAL을 명시 지정했다. 같은 행의 설명은 우리 요약이며 그대로 두었다(예외로 기록).

나머지 55행은 제목을 바꾸지 않고 출처·상태·`sourceLocale`만 고쳤다. 코믹마켓·원더페스티벌·도쿄 게임쇼·파이널판타지14 팬페스티벌·애니메 재팬 등 익숙한 한국어 이름은 그대로 두고 HUMAN으로 재분류했다.

## 3. 운영 공개 API 확인

`https://scls-api.fly.dev`, `locale=ko`로 **11곳 확인, 11곳 통과**. 모두 `machineTranslated=false`.

- 시리즈: g-star, playx4, ffxiv-orchestra-concert, anime-japan
- 회차: g-star-2024·2025·2026, playx4-2024·2025·2026, comiket-107

## 4. 남은 보류

- **FFXIV 오케스트라 콘서트 2027 서울** — 회차 이름의 공식 근거를 못 찾아 그대로 둠(확인 필요).
- **근거 미확보 번역 135행** — 공식 근거가 없거나 설명이 기계 번역이라 바꾸지 않음. 시리즈별로 코믹월드 72, 일러스타 페스 30, 쁘띠 일러스타 20, FFXIV 팬페스티벌 4, 플레이엑스포 4, 원더페스티벌 2, FFXIV 오케스트라 2, 코미티아 1. 원더페스티벌 2025 코리아 ja 제목(ワンダーフェスティバル2025コリア)도 오너 지시로 보존하되 공식 근거가 없어 여기 포함.
- 보류 후보 3건(§1) — 공식 발표가 나오면 다시 확인.
