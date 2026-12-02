# 행사장 지도(2D) 1단계 — API·DB 기록 (2026-12-02)

오너 결정(2026-12-02)으로 [Phase 6 "행사장 지도"](../../plan/11-roadmap-and-success.md)를 앞당겨 최소 기능부터 만든다. 설계 방향은 [§2.2.4 행사장 부스 찾기 연결·행사장 지도](../../plan/02-users-and-scope.md#224-후기-확장-기능)와 [행사장 지도 검토 기록](../../devlog/future-feature-discussions.md#record-5)을 따른다. 시험 대상은 AGF 2026이다.

이 문서는 scls-platform 브랜치 `SOIV/venue-map-stage1`(커밋 `d84e34b`)에서 만든 API·DB 쪽 내용과, AGF 2026 공식 배치도 조사 결과를 적는다. Onstage 화면은 따로 기록한다.

## 1. 이번에 정한 것

| 항목 | 결정 |
|---|---|
| 상태 값 | `NOT_PUBLISHED`(공식 배치도 미공개) · `DRAWING`(공개됨, SCLS 작업 중) · `READY`(완성) · `UPDATING`(공식 배치도가 바뀌어 갱신 중). 검토 기록의 안(`PUBLISHED_PENDING`·`OUTDATED`)은 각각 "공개 대기", "지도를 버림"으로 읽혀 화면 문구에 맞는 이름으로 바꿨다 |
| 좌표계 | 실제 크기 미터(1 = 1m), 원점 왼쪽 위, x 오른쪽, y 아래(SVG와 같음), 소수 둘째 자리(1cm)까지 |
| 도형 | `rect`(x·y·width·height, 선택 rotation: 중심 기준 시계 방향 도) · `polygon`(닫힌 도형, 3점 이상) · `circle`(cx·cy·r) · `line`(열린 선, 2점 이상) |
| 시설 종류 | HALL · WALL · PILLAR · ENTRANCE · EXIT · TOILET · STAIRS · ELEVATOR · ESCALATOR · INFO · FIRST_AID · STAGE · AREA · OTHER. 화면은 모르는 값을 OTHER처럼 그린다 |
| 데이터 구조 | 장소 기본 지도(홀 외곽·벽·기둥·입구·화장실)를 여러 회차가 다시 쓰고, 회차 지도에는 부스와 회차별 시설(무대·대기열)만 얹는다 |
| 부스 카드 | 번호·이름·구역·공식 링크만. 판매 금액·재고·SNS 내용은 보관하지 않는다. 이름은 공식 표기의 원문, 다른 언어는 공식 표기가 있을 때만 |
| 공식 배치도 | 링크와 기준 날짜만 저장. 이미지를 바로 보여 주는 주소(`imageUrl`)는 이용 조건 근거 메모(`termsNote`)가 있어야 넣을 수 있다. 기본은 링크만 |
| 그리는 중 | `NOT_PUBLISHED`·`DRAWING`에서는 저장해 둔 도형·부스가 있어도 공개하지 않는다 |
| 내리기 | 주최측 요청 등으로 내릴 때는 `is_hidden`. 공개 API는 지도가 없는 것과 같게 본다(404) |

## 2. DB (마이그레이션 `20261202090000_add_venue_maps`)

새 표 세 개만 만들고 기존 표·행은 바꾸지 않는다. **운영 DB 적용은 오너 확인 뒤**에 `pnpm --filter @scls/db migrate:deploy`로 한다.

| 표 | 내용 |
|---|---|
| `venue_maps` | 장소(`venues`)별 기본 지도. slug, 관리자용 이름, 범위(bounds_x·bounds_y·width·height, 미터), 시설 목록(JSONB), 근거 메모(관리자 전용) |
| `event_maps` | 회차당 하나. 상태, 기본 지도, 공개 예정일, 기준 공식 배치도(링크·날짜·이미지 주소), 새 공식 배치도(UPDATING), 회차별 시설(JSONB), 내림 여부, 이용 조건 메모·관리자 메모(관리자 전용) |
| `event_map_booths` | 회차 지도 위 부스. 번호(회차 안에서 유일), 원문 이름, 다른 언어 이름(JSONB), 구역, 공식 링크, 도형(JSONB), 표시 순서 |

CHECK 제약으로 상태 값, READY·UPDATING에는 기본 지도와 기준 배치도 링크, DRAWING에는 배치도 링크, UPDATING에는 새 배치도 링크가 꼭 있게 했다.

## 3. 공개 API

- `GET /v1/events/{slug}/venue-map?locale=ko|ja|en` — 상태, `expectedPublishOn`, `layout`, `newLayout`, `updatedAt`, `bounds`, `features`, `booths`. 행사 상세와 같은 공개 범위(끝난·취소 회차 포함). 행사가 없으면 `EVENT_NOT_FOUND`, 지도가 없거나 내린 지도면 `VENUE_MAP_NOT_FOUND`(둘 다 404).
- 캐시: `Cache-Control: public, max-age=300, stale-while-revalidate=3600`과 ETag. 같은 ETag로 다시 물으면 본문 없는 304. 상태 변경은 최대 5분 뒤 반영된다.
- 행사 상세(`GET /v1/events/{slug}`)에 `venueMap: { status, updatedAt } | null`을 더했다. Onstage가 상세 화면에서 지도 전체를 받지 않고 상태 안내만 그리기 위해서다(Onstage 워커 요청).
- 이름표·부스 이름 언어: 이름표는 요청 언어 → en → ko → ja, 부스 이름은 요청 언어 공식 표기 → 원문 → 다른 언어.
- OpenAPI 스펙(ko·ja·en)에 "행사장 지도" 항목을 더했다. API를 먼저 배포한 뒤 Onstage를 배포한다(이전 API에는 이 경로가 없다).

관리자 API는 읽기만 둔다: `/admin/venue-maps`, `/admin/venue-maps/:id`, `/admin/event-maps?status=`, `/admin/events/:id/venue-map`. Backstage 그리기 도구·상태 변경은 다음 단계다.

## 4. 시드(지도 데이터 넣기)

1단계에서는 지도를 JSON 시드로만 넣는다. 기존 시드와 같은 안전 규칙([12번 기준 §6](../../plan/12-data-naming-locale-source-standard.md))을 따른다.

```bash
pnpm --filter @scls/api seed:venue-maps --file=src/scripts/seed-data/venue-maps/<파일>.json --output=<계획.json>   # dry run
pnpm --filter @scls/api seed:venue-maps --file=... --apply --expect-plan=<SHA256>                                  # 검토한 계획만 적용
```

- 형식: `apps/api/src/scripts/seed-data/venue-maps/venue-map-seed.schema.json`(편집기 자동 완성용). 가짜 예시는 같은 폴더 `example-sample-hall.json`이다(가짜 장소라 적용되지 않는다).
- 장소·회차는 만들지 않는다. 없으면 오류로 멈춘다. 회차 장소와 기본 지도 장소가 다르면 오류.
- 이미 있는 지도와 다른 칸, 부스 고치기·지우기는 `existingChanges`로 따로 센다. 기존 값 변경이므로 오너가 계획을 보고 해시로 허락한다.
- 지도 범위 밖 도형, 공개하지 않는 회차, 그리는 중인데 부스가 있는 경우는 경고로 알린다.
- 적용은 serializable 트랜잭션에서 계획을 다시 만들어 해시가 같을 때만 한다.

## 5. AGF 2026 공식 배치도 조사 (2026-12-02 확인)

- **장소 주의**: 작업 지시에는 코엑스로 적혀 있었지만, 공식 행사 개요(<https://www.agfkorea.com/event?idx=1>)는 **KINTEX 제1전시장 1~5홀**, 2026-12-04~06이다. DB의 `agf-2026`도 장소 `kintex`로 들어가 있다. 지도 데이터 작업은 KINTEX 제1전시장 기본 지도부터 그려야 한다.
- **공개 여부: 공개됨.** 공식 사이트 "행사장 배치도" 페이지 <https://www.agfkorea.com/event?idx=3>가 이미지 다섯 장을 보여 준다(페이지 스크립트가 그리는 이미지라 HTML 본문에는 없다).

  | 이미지 | 대체 글 | 최종 수정(서버 Last-Modified) | 크기 |
  |---|---|---|---|
  | <https://www.agfkorea.com/img/floor_1_1.jpg> | 행사장 전체 배치도 | 2026-11-23 | 약 43MB |
  | <https://www.agfkorea.com/img/floor_2.jpg> | 부스 배치도 | 2026-11-10 | 약 5MB |
  | <https://www.agfkorea.com/img/floor_3_1.jpg> | 참가사 리스트 1 | 2026-11-23 | 약 7MB |
  | <https://www.agfkorea.com/img/floor_4_1.jpg> | 참가사 리스트 2(추정) | 2026-11-23 | 약 7MB |
  | <https://www.agfkorea.com/img/floor_5_1.jpg> | 참가사 리스트 3(추정) | 2026-11-23 | 약 2MB |

  배치도는 2026-11-16 공식 SOOP 생방송에서 처음 공개됐다는 보도가 있다([게임메카](https://www.gamemeca.com/en/view.php?gid=1783542), [EBN](https://www.ebn.co.kr/news/articleView.html?idxno=1731800)). 사이트의 "참가사 안내"(<https://www.agfkorea.com/information>)는 조사 시점에 분야별 0건으로 비어 있어, 부스 이름은 위 참가사 리스트 이미지가 공식 근거가 된다.
- **이용 조건**: 공식 사이트에서 이용약관·저작권 정책 페이지를 찾지 못했다. 바닥글에는 "Copyright (c)AGFKorea 2026 All rights reserved"만 있다. 이미지 보관·재게시 허락 근거가 없으므로 **이미지 직접 보관·표시는 하지 않고 링크만**(`imageUrl` 비움) 둔다. 이미지가 매우 커서(전체 배치도 43MB) 바로 띄우는 것도 맞지 않는다.
- robots.txt(<https://www.agfkorea.com/robots.txt>)는 `/exclude`만 막고 나머지는 허용한다. 수집기가 배치도 변경을 감지하려면 위 이미지들의 Last-Modified·크기를 보는 방식이 가볍다(다음 단계).
- 시드에 넣을 값(안): `layout.url = https://www.agfkorea.com/event?idx=3`, `layout.publishedOn = 2026-11-23`(전체 배치도·참가사 리스트 최종 수정일. 부스 배치도 이미지는 2026-11-10), `imageUrl = null`. 기준 날짜를 어느 이미지로 잡을지는 지도 데이터 작업 때 이미지를 보고 정한다.

## 6. 오너 할 일

1. 운영 DB에 마이그레이션 `20261202090000_add_venue_maps` 적용 여부 결정(새 표 3개만 만듦). **마이그레이션보다 API를 먼저 배포하면 지도 경로뿐 아니라 행사 상세(`/v1/events/{slug}`)도 500이 난다**(상세가 `event_maps`를 함께 읽음). 반드시 마이그레이션 → API 배포 순서로.
2. API 배포(main 반영) 뒤 Onstage 배포 순서 유지.
3. AGF 2026 지도 시드(다음 작업)의 dry run 계획과 해시 검토·적용 허락.
4. AGF 공식 배치도 이미지를 SCLS가 보관·표시할지는 주최측 허락이 있을 때만 다시 검토.

## 7. 다음 단계(이번 범위 아님)

- AGF 2026 실제 지도 데이터(KINTEX 제1전시장 기본 지도 + 부스) 시드 작성
- Backstage 지도 목록·상태 변경·그리기 도구, 수집기의 공식 배치도 변경 감지
- 2.5D, QR 내 위치, 성인 서클 표시, 수정 제보 통로
