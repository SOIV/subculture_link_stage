# 승인 후보 11개 — 2차 입력 완료

2026-11-29 한국 시간. 브랜치 `SOIV/seed-approved-candidates`, 기준 main `c4156e73f33d03453e4c82cbc73d69b79c4b68c3`. 중단했던 WIP를 같은 브랜치에서 재개하고, 새로운 운영 스냅샷·dry run을 검토한 뒤 생성만 수행했다. 이 보고서를 포함한 HEAD가 WIP를 정리한 완료 커밋이며 푸시하지 않았다.

시리즈 **6개**, 장소 **1곳**, 회차 **11개**를 만들었다. 기존 레코드 수정·삭제는 **0건**이다. 값별 근거는 seed 데이터 (`scls-platform/apps/api/src/scripts/seed-data/approved-candidates-2026-11.ts`), 검토한 전체 계획은 plan JSON (`scls-platform/docs/data/approved-candidates-2026-11-plan.json`), 전후 대조 결과는 audit JSON (`scls-platform/docs/data/approved-candidates-2026-11-audit.json`)에 남겼다. 비밀값과 원본 DB 스냅샷은 커밋하지 않았다.

## 생성한 시리즈

모두 `ACTIVE`. 소개는 공식 소개를 한국어로 요약했다. 공식 라틴 문자 브랜드는 그대로 사용했고, 확인하지 못한 번역은 만들지 않았다.

| slug | 이름 | 공식 근거 |
|---|---|---|
| `comitia` | COMITIA / コミティア | [공식 소개](https://www.comitia.co.jp/html/about.html) |
| `wonder-festival` | Wonder Festival / ワンダーフェスティバル | [공식 소개](https://wonfes.jp/knowledge/about/), [공식 영문 안내](https://wonfes.jp/specialsite/en/) |
| `comic1` | COMIC1 | [공식 안내](https://www.comic1.jp/entry.htm) |
| `ffxiv-fan-festival` | 파이널판타지14 팬페스티벌 | [액토즈 공식 발표](https://www.actoz.com/publicize/press/1135) |
| `ffxiv-orchestra-concert` | FINAL FANTASY XIV ORCHESTRA CONCERT | [SQUARE ENIX 공식 투어](https://www.jp.square-enix.com/music/sem/page/ff14/concert/2027/en/) |
| `hololive-super-expo` | hololive SUPER EXPO | [공식 사이트](https://hololivesuperexpo.hololivepro.com/), [COVER 공식 개최 안내](https://hololive.hololivepro.com/en/events/hololivesuperexpo2027/) |

## 장소와 태그

새 장소는 `kyunghee-university-peace-hall`(경희대학교 평화의전당) 1곳이다. 장소 모델에는 상태 필드가 없다. 주소 **서울특별시 동대문구 경희대로 26**과 공식 URL은 [경희대 안내](https://com.khu.ac.kr/khugpp/user/contents/view.do?menuNo=6900007), 영문 이름 `Kyung Hee University Peace Hall`은 [SQUARE ENIX](https://www.jp.square-enix.com/music/sem/page/ff14/concert/2027/en/)를 근거로 했다. 좌표·일본어 이름은 비웠다.

기존 `tokyo-big-sight`, `makuhari-messe`, `kintex`를 재사용했다. 태그도 기존 것을 재사용했으며 새 태그는 만들지 않았다. 동인·창작 마켓, 전시, 팬 행사, 음악 공연 등 행사 성격과 기존 분류에 맞춰 연결하고 부모 태그를 포함했다.

## 생성한 회차

모두 `CONFIRMED`. 기간·시각은 개최지 현지 기준(모두 UTC+9)이다. 종일 일정의 DB 종료는 마지막 날 다음 날 00:00인 배타적 경계다.

| slug | 행사 | 기간·확인한 시각 | 시리즈 / 장소 | 출처 |
|---|---|---|---|---|
| `comitia-158` | COMITIA158 | 2026-12-13 11:00~16:00 | `comitia` / `tokyo-big-sight` 동 1·2·3·7·8홀 | [공식 안내](https://www.comitia.co.jp/html/158.html) |
| `illustar-fes-15` | 일러스타 페스 15 | 2027-02-13~14, 매일 10:00~17:00 | 기존 `illustar-fes` / `kintex` | [공식 공지](https://illustar.net/notice/Wb5O42ne), [공식 메인 API](https://api.illustar.net/v1/main), [공식 상세 API](https://api.illustar.net/v1/event/info/detail/vonDwg5m) |
| `wonder-festival-2027-winter` | Wonder Festival 2027 [Winter] | 2027-02-13~14, 매일 10:00~17:00 | `wonder-festival` / `makuhari-messe` 1~8홀 | [공식 특설](https://wonfes.jp/specialsite/), [영문](https://wonfes.jp/specialsite/en/); 13일 일부 홀 미개방 설명 포함 |
| `hololive-super-expo-2027` | hololive SUPER EXPO 2027 | 2027-03-12~14, 12·13일 09:00~19:00 / 14일 09:00~18:00 | `hololive-super-expo` / `makuhari-messe` 4~6홀·이벤트홀 | [COVER 공식 안내](https://hololive.hololivepro.com/en/events/hololivesuperexpo2027/) |
| `hololive-8th-fes-2027` | hololive 8th fes. | 2027-03-12~14 종일 범위 + 공연 시작 4개 | 같은 `hololive-super-expo` / `makuhari-messe` 1~3홀 | [COVER 공식 안내](https://hololive.hololivepro.com/en/events/hololivesuperexpo2027/) |
| `ffxiv-fan-festival-2027-seoul` | 파이널판타지14 팬페스티벌 2027 in 서울 | 2027-03-13~14 종일 | `ffxiv-fan-festival` / `kintex` 제2전시장 9홀 | [액토즈 공식 날짜 발표](https://www.actoz.com/publicize/press/1135), [공식 개최 영상](https://www.youtube.com/watch?v=IFTIZAOqb7Y), [장소 대조: ZDNet](https://zdnet.co.kr/view/?no=20260601151559) |
| `comitia-159` | COMITIA159 | 2027-03-14 11:00~16:00 | `comitia` / `tokyo-big-sight` 서 1~4홀 | [공식 참가 안내](https://www.comitia.co.jp/html/entry159.html) |
| `comic1-30` | COMIC1☆30 | 2027-05-02 11:00~15:00(주최 측 예정 시각) | `comic1` / `tokyo-big-sight` 남홀 | [공식 참가 안내](https://www.comic1.jp/entry.htm), [일반 안내](https://www.comic1.jp/popular.htm) |
| `illustar-fes-16` | 일러스타 페스 16 | 2027-05-15~16 종일 | 기존 `illustar-fes` / **NULL** | [공식 발표를 인용한 게임조선](https://www.gamechosun.co.kr/webzine/article/view.php?from=main&no=226428); 직접 공식 게시물 미확보로 `lastVerifiedAt` NULL |
| `comitia-160` | COMITIA160 | 2027-05-23 종일 | `comitia` / `tokyo-big-sight` 동 4~8홀 | [공식 개최 일정](https://www.comitia.co.jp/html/schedule.html) |
| `ffxiv-orchestra-concert-2027-seoul` | FF14 오케스트라 콘서트 2027 서울 | 2027-06-19~20 종일 범위 + 19일 19:30 / 20일 14:30 개연 | `ffxiv-orchestra-concert` / `kyunghee-university-peace-hall` | [SQUARE ENIX 공식 투어](https://www.jp.square-enix.com/music/sem/page/ff14/concert/2027/en/) |

hololive 두 회차의 설명에는 같은 기간·장소 단지의 연계 행사이며 홀·권종·입장이 별도라는 점을 각각 적었다. 공연별 추가 시작 일정은 3월 12일 18:30 STAGE1, 13일 13:00 Dreams STAGE·18:30 STAGE2, 14일 13:00 STAGE3이다. 이 4개와 FF14 오케스트라 2개는 종료 시각을 NULL로 두었다.

## 비운 값과 출처의 한계

- 일러스타 16: 직접 공식 SNS 게시물 URL을 재검색했으나 확보하지 못했다. 오너가 승인한 후보와 공식 발표를 인용한 공신력 있는 기사의 날짜를 사용하고 `verified: false`, `lastVerifiedAt: null`을 유지했다. 장소는 지시대로 NULL, 운영 시각·공식 영문·일문 이름도 비웠다. SNS 미러나 일정 모음 사이트를 입력 근거로 삼지 않았다.
- 일러스타 15: 공식 상세 API의 날짜 연도에 2026이라는 오기가 있다. 공식 메인 API와 공식 공지가 명시한 2027년을 사용하고, 이름·장소는 상세 API로 확인했다. 홀 정보는 입력하지 않았다.
- FF14 팬페스티벌: 공식 개최 영상은 웹 본문 추출이 불가능했다. 날짜는 액토즈 공식 발표, 킨텍스 제2전시장 9홀은 공식 발표를 보도한 ZDNet 기사로 대조했다. 운영 시각·공식 영문·일문 이름은 확보하지 못해 비웠다.
- COMITIA160의 운영 시각, 공연별 종료 시각, 시리즈 창설 연도, 새 장소 좌표·일본어 이름 등 확인하지 못한 값은 비웠다.
- 이번 seed는 행사 등록 범위로 티켓 종류·가격·판매 일정 행을 만들지 않았다. 공개된 정보가 없다는 뜻은 아니며 별도 보완할 수 있다. 원더페스·hololive의 공식 티켓 안내 링크 3개는 넣었다. FF14 오케스트라의 2027년 1월 판매 예정은 설명에만 적고 정확한 예매 시작 일정은 만들지 않았다.
- 날짜 미정인 니코니코 초회의 2027은 제외했다.

## Dry run·적용 결과

재개 후 main을 다시 fetch했으며 기준 커밋은 동일했다. 운영 공개 API와 DB를 새로 읽고 **새 dry run**을 실행했다. 검토한 SHA256은 `ac323abb06a5444e77d43a7b4967c053d1fee5ce0c5866351abbe0de36a7376c`다.

| 행 종류 | 검토 계획 | 적용 후 실제 증가 |
|---|---:|---:|
| 장소 | 1 | 1 |
| 시리즈 | 6 | 6 |
| 회차 | 11 | 11 |
| 일정 | 17 | 17 |
| 행사-태그 연결 | 32 | 32 |
| 행사 URL | 14 | 14 |
| 다국어 행 | 53 | 53 |
| 기존 레코드 수정 / 삭제 | 0 / 0 | 0 / 0 |

기본 명령은 `pnpm --filter @scls/api seed:approved-candidates`이며 읽기만 한다. 검토 후 `--apply --expect-plan=<SHA256>`로 실행했다. Serializable 트랜잭션 안에서 계획을 다시 만들고 해시가 같은지 확인한 뒤 `createMany`만 수행했다. **`APPLIED: one create-only transaction committed.`**로 성공했다. UPDATE·DELETE·upsert는 사용하지 않았다.

적용 뒤 같은 seed의 dry run은 생성·수정·삭제 전부 **0건**이다. 이때 해시는 `a9f3099a2c3c9356cbc0f8e0d1e01cfca6890f1da39f5b596465a00ae1d8aedb`다. 새 회차가 이미 존재하면 자식 행까지 전부 건너뛰므로 다시 실행해도 기존 데이터에 추가 쓰기를 하지 않는다.

## 운영 검증

- 공개 API `https://scls-api.fly.dev/v1`에서 전체 시리즈·장소와 시리즈별 과거 회차·모든 회차 상세를 다시 조회했다. 시리즈 **10→16**, 회차 **38→49**, 장소 **52→53**이다.
- 새 시리즈 6개의 `ACTIVE`, 회차 11개의 `CONFIRMED`, 제목·소개·공식 URL·시리즈/장소 FK·기간·일정 17개·태그 수·링크를 확인했다. 일러스타 16의 장소는 NULL이다. hololive 두 회차는 동일한 새 시리즈에 연결됐다.
- 기존 DB 장소 52·시리즈 10·회차 38개와 그 티켓·일정·링크·태그, 기존 일반 번역 300개·자식 번역 137개를 전후 대조했다. `updatedAt`을 포함해 수정·삭제 0건이다. 새 행의 모든 명시 필드도 검토한 계획과 일치한다.
- 기존 공개 회차 상세 38개·장소 52개는 내용이 보존됐다. 기존 시리즈 9개의 목록/상세는 동일하며, `illustar-fes`만 새 회차 연결에 따른 계산 요약 `eventCount` **4→6**, `nextEvent` **NULL→illustar-fes-15**가 바뀌었다. 해당 시리즈의 저장된 필드는 그대로다.
- 비교 한계: 적용 전 스냅샷을 PowerShell로 직렬화해 `.000Z`가 `Z`로 바뀌었으므로 같은 UTC 시각으로 정규화했다. 공개 API가 행사-태그 관계를 정렬하지 않아 기존 회차 16개의 태그 배열 순서가 달랐고, 태그 구성은 집합으로 대조해 동일함을 확인했다. 다른 배열의 순서는 그대로 비교했다. 따라서 응답의 바이트 단위 일치를 주장하지 않는다.
- 안전성 테스트 **8개 통과**, API 타입 검사 통과. 이 코드 검증은 중단 전에 완료됐으며 재개 후 seed 코드의 변경 없이 새 dry run·실제 적용·전체 전후 대조를 수행했다.

승인된 11개는 모두 입력했다. 남은 작업은 위의 미확인 값과 선택적인 티켓 세부 보완이며 이번 승인 범위의 미입력 회차는 없다.
