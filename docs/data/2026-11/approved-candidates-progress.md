# 승인 후보 2차 입력 — 완료 및 중단 기록

**2026-11-29 재개 후 적용·운영 검증 완료.** 승인 회차 11개·시리즈 6개·장소 1곳을 새로 만들었고 기존 수정·삭제는 0건이다. 재실행 dry run도 전부 0건이다. 최신 결과는 [완료 보고서](approved-candidates-2026-11-report.md)와 감사 결과 (`scls-platform/docs/data/approved-candidates-2026-11-audit.json`)를 기준으로 한다. WIP는 같은 브랜치의 완료 커밋으로 정리했으며 푸시하지 않았다.

아래는 **적용 전 중단 시점의 기록**이다. 과거 해시·스냅샷을 바로 적용하지 않도록 보관하며, 재개 순서는 이미 수행했다.

2026-11-29 한국 시간. 오너가 잠자리에 들어 코디네이터가 중단을 지시했다. **운영 DB 적용(`--apply`)은 한 번도 실행하지 않았다.** 진행 중이던 읽기 전용 조회만 마쳤다. 푸시하지 않았다.

## 현재 브랜치와 기준

- 브랜치: `SOIV/seed-approved-candidates`.
- `git fetch origin main`으로 최신 main이 `c4156e73f33d03453e4c82cbc73d69b79c4b68c3`임을 확인한 뒤 이 기준에서 새 브랜치를 만들었다.
- 현재 WIP 커밋에는 코드·공식 근거 seed·안전 테스트·dry run 계획·이 메모만 있다. 기존 운영 데이터는 건드리지 않았다.
- 작업 범위: 오너가 고른 확정 후보 11개 전부, 새 시리즈 6개, 필요한 장소만 새로 생성. 니코니코 초회의 제외.

## 만든 파일

- `apps/api/src/scripts/seed-data/approved-candidates-2026-11.ts`: 값별 근거 URL과 새 시리즈·장소·회차 정의.
- `apps/api/src/scripts/lib/approved-candidates-plan.ts`: 생성 전용 계획 작성, 기존 시리즈·장소 재사용, 기존 회차 건너뜀, 근거·기간·참조 검증, 안정적인 계획 해시.
- `apps/api/src/scripts/seed-approved-candidates.ts`: 기본 dry run. `--apply --expect-plan=<검토한 SHA256>`만 적용 허용. 적용 시 serializable 트랜잭션 안에서 계획 재조회·해시 비교 후 `createMany`만 수행하며 UPDATE/DELETE/upsert 없음.
- `apps/api/src/scripts/lib/approved-candidates-plan.test.ts`: 안전성 테스트 8개.
- `apps/api/package.json`, `README.md`: `seed:approved-candidates` 명령 추가.
- `docs/data/approved-candidates-2026-11-plan.json`: 이번 읽기 전용 dry run의 계획. **재개 후에는 이 과거 해시를 곧바로 적용하지 말고 새 dry run·대조를 먼저 한다.**

## 확인한 운영 현황과 dry run 결과

운영 API의 기존 시리즈 10개·회차 38개·장소 52곳을 확인했다. 공개 행사 목록만 사용하지 않고 시리즈별 과거 회차와 상세 응답도 읽었다. 기존 응답과 DB 행을 적용 전 비교용으로 로컬에 보관했으나, 내일 적용 직전에는 새로 스냅샷을 잡는 것이 좋다.

타입 검사와 안전 테스트 **8개 통과**. 이미 **dry run까지 실행했다**. 중단 시점은 dry run 전이 아니라 **dry run 완료·적용 전**이다.

| 계획 | 수 |
|---|---:|
| 새 장소 | 1 |
| 새 시리즈 | 6 |
| 새 회차 | 11 |
| 새 일정 | 17 |
| 새 행사-태그 연결 | 32 |
| 새 행사 URL | 14 |
| 새 다국어 행 | 53 |
| 기존 레코드 수정 | 0 |
| 삭제 | 0 |

dry run SHA256: `ac323abb06a5444e77d43a7b4967c053d1fee5ce0c5866351abbe0de36a7376c`.

재사용 대상은 기존 `illustar-fes` 시리즈와 `tokyo-big-sight`, `makuhari-messe`, `kintex` 장소다. 다른 기존 회차에 자식 행을 추가하는 계획도 없다. 적용했다면 예상 총수는 시리즈 **16**, 회차 **49**, 장소 **53**이다.

## 새 시리즈 계획 — 모두 ACTIVE

| slug | 표시 이름 |
|---|---|
| `comitia` | COMITIA / コミティア |
| `wonder-festival` | Wonder Festival / ワンダーフェスティバル |
| `comic1` | COMIC1 |
| `ffxiv-fan-festival` | 파이널판타지14 팬페스티벌 |
| `ffxiv-orchestra-concert` | FINAL FANTASY XIV ORCHESTRA CONCERT |
| `hololive-super-expo` | hololive SUPER EXPO |

소개는 공식 소개를 요약한 한국어 문장이다. 라틴 문자 공식 브랜드는 번역하지 않고 그대로 사용한다. 한국 FF14 팬페스티벌 시리즈·회차의 공식 영문·일문 이름을 확보하지 못해 해당 번역 행은 만들지 않았다. 새 평화의전당 장소의 일본어 이름도 비웠다.

## 장소 확인

새 장소 `kyunghee-university-peace-hall`: 경희대학교 평화의전당. 공식 경희대 평화의전당 접근 안내(`https://com.khu.ac.kr/khugpp/user/contents/view.do?menuNo=6900007`)에서 서울캠퍼스 주소 **서울특별시 동대문구 경희대로 26**과 시설 안내를 확인했다. 영문 `Kyung Hee University Peace Hall`은 SQUARE ENIX 공식 투어 페이지에 있다. 좌표는 추측하지 않고 비웠다. 장소 모델에는 상태 칸이 없다.

기존 도쿄 빅사이트·마쿠하리 멧세·킨텍스는 운영 DB/API에서 존재를 확인했으며 이름·주소·공식 URL 등 기존 칸을 수정하지 않는다.

## 회차별 확인 상태 — 모두 CONFIRMED로 생성 예정

| slug | 기간(현지) | 장소 | 확인한 근거와 주의점 |
|---|---|---|---|
| `comitia-158` | 2026-12-13 11:00~16:00 | 도쿄 빅사이트 | 공식 158 안내, 동 1·2·3·7·8홀 |
| `illustar-fes-15` | 2027-02-13~14, 매일 10:00~17:00 | 킨텍스 | 공식 공지·메인 공개 API·회차 공개 상세 API로 이름·날짜·시각·장소 확인. 홀은 넣지 않음 |
| `wonder-festival-2027-winter` | 2027-02-13~14, 매일 10:00~17:00 | 마쿠하리 멧세 | 공식 특설 사이트, 국제전시장 1~8홀, 2/13 일부 홀 미개방 |
| `hololive-super-expo-2027` | 2027-03-12~14 | 마쿠하리 멧세 | COVER 공식 개요, 4~6홀·이벤트홀, 12·13일 09~19시 / 14일 09~18시 |
| `hololive-8th-fes-2027` | 2027-03-12~14 | 마쿠하리 멧세 | COVER 공식 개요, 1~3홀, 공연 시작 4개 확인, 종료 시각 미공개 |
| `ffxiv-fan-festival-2027-seoul` | 2027-03-13~14 | 킨텍스 제2전시장 9홀 | 액토즈 공식 보도자료의 날짜 + 공식 개최 안내 영상·ZDNet 보도로 장소 대조. 운영 시각 비움 |
| `comitia-159` | 2027-03-14 11:00~16:00 | 도쿄 빅사이트 | 공식 159 참가 안내, 서 1~4홀 |
| `comic1-30` | 2027-05-02 11:00~15:00(예정) | 도쿄 빅사이트 | 공식 참가·일반 안내, 남홀, 시각은 주최가 예정으로 표기 |
| `illustar-fes-16` | 2027-05-15~16 | **NULL** | 오너가 승인한 후보 날짜와 게임조선의 공식 발표 인용 기사. 직접 읽은 회차별 공식 공지는 아직 없음. `lastVerifiedAt`은 비워 두도록 `verified: false` |
| `comitia-160` | 2027-05-23 | 도쿄 빅사이트 | 공식 개최 일정, 동 4~8홀. 운영 시각 비움 |
| `ffxiv-orchestra-concert-2027-seoul` | 2027-06-19~20 | 경희대 평화의전당 | SQUARE ENIX 공식 투어. 19일 19:30, 20일 14:30 개연, 종료 시각 미공개 |

hololive 두 회차는 동일한 `hololive-super-expo` 시리즈에 연결했다. 양쪽 한국어 설명에 같은 기간·장소 단지의 연계 행사이며 홀·권종·입장이 별도라고 적었다. 일러스타 15·16은 기존 시리즈를 참조한다.

시각이 불명확한 회차는 현지 종일 기간(마지막 날 다음 날 00:00 종료)을 사용한다. hololive fes와 오케스트라는 회차의 날짜 범위 외에 공연별 시작 6개를 추가 일정으로 만들며 이 6개 일정의 `endsAt`은 NULL이다. 넓은 날짜 범위를 실제 공연 종료 시각으로 오인하지 않도록 설명을 적었다.

## 공식 출처 조사 중 발견한 점과 남은 조회

1. **일러스타 15의 공식 상세 API 날짜 오기:** `https://api.illustar.net/v1/event/info/detail/vonDwg5m`의 `event_date`는 “2026년 2월 13, 14일”로 잘못 적혀 있다. 같은 공식 `https://api.illustar.net/v1/main`은 `2027-02-13 10:00:00`~`2027-02-14 17:00:00`을, 공식 공지 `https://illustar.net/notice/Wb5O42ne`는 2027년을 명시한다. seed의 연도는 메인·공지로, 장소·영문 이름은 상세로 확인해 구분했다. 상세의 오기를 그대로 가져오지 않았다.
2. **일러스타 16의 직접 공식 게시물:** 게임조선(`https://www.gamechosun.co.kr/webzine/article/view.php?from=main&no=226428`)이 공식 계정의 2027 상반기 발표를 인용한다. SNS 미러 검색으로 같은 발표가 존재한다는 단서는 찾았지만 미러 내용을 입력 출처로 사용하지 않았다. 정확한 공식 X 게시물 URL까지는 확보하지 못했다. 필요하면 재개 후 이 조회를 마무리하고, 직접 공식 확인 전에는 현재처럼 `verified: false`를 유지한다. 장소는 오너 지시대로 끝까지 NULL.
3. FF14 팬페스티벌 공식 영상은 웹 추출 도구에서 본문 접근이 안 됐다. 공식 영상 URL과 액토즈 공식 날짜 공지는 확보했고 장소는 기존 후보 조사와 ZDNet 기사로 대조했다. 원문을 추가 확인하고 싶으면 이 부분도 재개 시 확인 가능하다.
4. 티켓 권종·가격·판매 일정 행은 이번 행사 등록 seed에 넣지 않았다. 원더페스·hololive 공식 티켓 안내 URL은 새 행사 링크로 연결했다. 공식 페이지에 이미 공개된 정보는 추후 별도 보완 가능하며 미확인 가격을 추측한 것은 없다.
5. foundedYear, 평화의전당 좌표, 공식 근거가 없는 언어 이름, 알려지지 않은 종료·입장 시각은 비워 둔다.

모든 직접 근거 URL은 seed 데이터의 `SOURCE`와 각 `Sourced` 값에 있다. 새 행사별 코드값(국가·태그·시간대)은 공식 날짜·장소·행사 성격을 구조화했다.

## 재개 순서

1. 이 메모와 seed 데이터의 위 주의점을 읽는다. 사용자가 재개를 지시하기 전에는 적용하지 않는다.
2. git 상태와 최신 main을 확인한다. 기존 작업을 덮어쓰지 말고 필요한 경우 WIP를 새 main에 정리한다.
3. 남은 원문 확인이 필요하면 수행하고, 변경한 값은 근거 URL을 갱신한다.
4. API 타입 검사와 `src/scripts/lib/approved-candidates-plan.test.ts`의 테스트를 실행한다. 코드 변경이 없고 기존 결과에 모순이 없으면 불필요하게 전체 테스트를 반복할 필요는 없다.
5. 기존 운영 API 응답·DB 행을 새로 읽어 비교 기준을 확보하고 **새 dry run을 실행·검토**한다. 새 시리즈 6·회차 11·장소 1인지, 기존 수정·삭제 0인지 확인한다. 기존 추가 입력이 있었다면 개수를 재검토한다.
6. 그때만 `--apply --expect-plan=<새로 검토한 해시>`를 실행한다. 하나라도 UPDATE/DELETE가 계획에 있으면 적용하지 않고 보고한다.
7. 운영 API에서 6개 새 시리즈·11개 새 회차·1개 새 장소와 세부 FK·상태·시각·태그를 확인하고, 기존 모든 행과 기존 38개 회차 응답이 동일한지 비교한다. 기존 `illustar-fes`는 새 회차 연결로 `eventCount`·`nextEvent` 같은 **계산 요약**은 달라지는 것이 정상이며 기존 필드는 그대로여야 한다.
8. 다시 dry run하여 생성 0인지 확인하고 결과 보고서·감사 JSON을 남긴 뒤 완료 커밋을 만든다. 푸시하지 않는다.

## 로컬 도구·조회 파일 참고

기존 컴퓨터의 설정만 사용했고 비밀값을 출력하거나 복사하지 않았다. API seed 진입점은 `pnpm --filter @scls/api seed:approved-candidates`다. 작업 트리에 의존성을 설치하지 않고 기존 main의 `D:\5. Development\A. Project\scls-platform\apps\api\node_modules\.bin\tsx.cmd`와 `tsc.cmd`, `vitest.cmd`를 사용했다. DB 환경 파일은 기존 `D:\5. Development\A. Project\scls-platform\packages\db\.env`를 Node `--env-file=<기존 경로>`로만 넘겼다. 파일 내용은 출력 금지다.

이번 로컬 조회 파일은 `C:\Users\cho02\AppData\Roaming\orca\chat-scratch\ccc2c5e85ba96be2e1183b74ea756362`의 `phase2-public-before.json`, `phase2-db-before.json`, `phase2-dry-run.txt`에 있다. DB 스냅샷은 커밋하지 않았다. 없어졌거나 오래됐으면 새로 읽는다. 공식 일러스타 API 응답의 `data`는 zlib 바이트 객체라 읽기 전용으로 inflate해 확인했다. `/main/schedule`은 과거 개발용처럼 보이는 값이 있어 입력 근거로 쓰지 않았다.

**중단 당시에는 적용 전이었다. 이후 재개 지시에 따라 새 스냅샷·새 dry run 검토, 적용, 사후 대조, 완료 커밋 정리까지 마쳤다.**
