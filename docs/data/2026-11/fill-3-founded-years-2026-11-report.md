# 3차 후속: 시리즈 창설 연도 6칸

2026-11-29, 브랜치 `SOIV/scls-data-fill-details`. 운영의 6개 NULL `foundedYear`만 보완했다. 새 행·삭제·기존 연도 변경은0이며 미확인으로 남긴 대상은 없다.

| 시리즈 | 입력 연도 | 공식 근거·범위 판단 |
|---|---:|---|
| comic1 | **2007** | [주최 제1회 결과 보고](https://www.comic1.jp/report1.htm)는 2007년6월에 첫 개최를 마쳤다고 기록. [공식 준비회 일기의 2007-04-30 현장 기록](https://comic1.blog.jp/archives/2007-04.html)과 대조. 별도 선행 동인 행사 창설년과 구분 |
| comitia | **1984** | [주최 대표의 30주년 기록](https://www.comitia.co.jp/30th/30th-chronicle-1.html)이 제1회 개최일을 1984-11-18로 명시 |
| ffxiv-fan-festival | **2014** | [공식 2014 FAQ](https://fanfest.finalfantasyxiv.com/2014/na/faq.php)는 최초의 대형 팬페스티벌이며 라스베이거스·런던·도쿄를 포함한 글로벌 행사라고 설명. 현재 이름 `파이널판타지14 팬페스티벌`과 소개에는 한국 한정이 없고 일본·한국 회차가 함께 등록되어 있어 **전체 시리즈 첫해**를 선택. 한국 공식 사이트가 연결되어 있어도 한국 첫 개최년으로 한정하지 않음 |
| ffxiv-orchestra-concert | **2017** | [주최 공식 공지](https://jp.finalfantasyxiv.com/lodestone/topics/detail/9df32c1f0a0448934bfc677854dc89761c1cc25e)가 FFXIV 최초 오케스트라 콘서트와 2017-09-23~24 도쿄 공연을 명시. 지역 제한 없는 시리즈명·소개 및 한·일 등록 회차에 맞춰 **첫 오케스트라 공연 연도**를 선택 |
| hololive-super-expo | **2022** | [COVER 공식 기록](https://note.cover-corp.com/n/n27629242a452)이 SUPER EXPO는2022년 시작했다고 명시. 이름이 `hololive SUPER EXPO`이고 소개도 전시 행사와 동시 개최 fes를 설명하므로 **EXPO 첫해**를 선택. 회사·브랜드 설립년이나 더 이른 단독 fes 연도는 사용하지 않음 |
| wonder-festival | **1985** | [주최 실행위원회 대표 인사](https://wonfes.jp/specialsite/archive/25summer/message/)가 제1회는1985년이라고 명시. **정규 시리즈 제1회** 기준으로1984년 프리이벤트, 1992년 운영 이관, 2025년 한국 첫 개최와 구분 |

시리즈 범위는 적용 전 운영 공개 API의 이름·소개와 등록 회차를 읽어 판단했다. 제목·소개·공식 URL·기타 기존 필드는 변경하지 않았다. Lodestone 근거는 이용자 캐릭터 일기가 아닌 주최 `/topics/detail/` 공식 공지다.

기존 empty-field planner와 SHA256 검토 방식을 재사용했다. seed (`scls-platform/apps/api/src/scripts/seed-fill-3-founded-years.ts`)는 대상6개·`foundedYear`·기존NULL만 허용하며, 적용 시 `WHERE id/slug/foundedYear IS NULL` 조건과 Serializable 트랜잭션으로 동시 변경을 차단한다.

- dry run (`scls-platform/docs/data/fill-3-founded-years-plan.json`): NULL→연도6칸, 생성0·기존값 변경0·삭제0·누락0.
- 검토 SHA256: `ce6a26972e3deb4f88b6dadbb709cfa68cbd4bccd08dfd6ad09bee2ae438db7d`.
- `seed:fill-3-founded-years --apply --expect-plan=<위 해시>`로 적용 완료. 재실행은 보완0건.
- DB/API 감사 (`scls-platform/docs/data/fill-3-founded-years-audit.json`): 9개 관련 테이블의 모든 기존 필드를 전후 대조, 허용된6칸과 해당 시리즈의 자동 `updatedAt` 외 변경0·삭제0·생성0. 공개 API6개 연도 일치.
- 공개 API16시리즈 전수 대조 (`scls-platform/docs/data/fill-3-founded-years-public-api.json`): 새6연도 일치, **다른10개 기존 연도 전부 동일**, 실패0. 시리즈16·회차130·장소54 유지.
- 타입 검사 및 안전성 테스트4파일21개 통과. `git diff --check` 통과. 커밋 제목 `feat(seed): fill six verified series founding years`, 원격 푸시하지 않음.
