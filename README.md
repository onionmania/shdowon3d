# 시흥도원초 3D

학교를 3D로 걸어 다니고, 방 번호로 30명까지 모여 노는 웹페이지.

- `public/` 화면. 빌드 없이 그대로 열린다.
- `src/server.js` Cloudflare Workers 서버. 방(Durable Object `Room`)은 위치만 나누고 저장하지 않는다. `Store`는 선생님 설정과 복도 작품을 보관한다.
- 선생님 암호는 Cloudflare의 비밀 값 `TEACHER_KEY`에 넣는다. 코드에는 넣지 않는다.
- 시험: `npm install` 뒤 `npm run dev`. 올리기: 저장소에 올리면 Cloudflare가 자동으로 반영한다.
- 동네(신천동): `public/js/town.js`가 `public/js/townmap.js`의 지도 자료로 짓는다. 구역이나 건물 규칙을 바꾸려면 `tools/town`에서 `python3 gen.py`(shapely 필요)를 다시 돌린다.
- 지도 자료 © OpenStreetMap 기여자, [ODbL](https://www.openstreetmap.org/copyright). 자료에 없는 건물은 어림으로 채웠고, 가게 이름은 `public/js/signs.js`에서 고친다. 이름을 모르는 곳은 업종만 적었다.

## 동네 간판 고치기

가게 이름은 `public/js/signs.js`에 한 줄에 하나씩 적혀 있습니다. `[동쪽 m, 북쪽 m, '이름', 종류, 바탕색, 글자색]` 순서이고, 가장 가까운 건물의 길 쪽 벽에 붙습니다. 2026년 6월 카카오맵 로드뷰에서 눈으로 읽은 이름이며, 상표 그림은 쓰지 않았습니다. 아이들이 쓰는 화면이라 술집, 성인 PC방, 복권 가게는 일부러 뺐습니다. 이름을 모르는 가게에는 업종 이름만 적은 간판이 붙습니다.

## 둘러보기 전용 주소 (GitHub Pages)

`gh-pages` 브랜치는 `public/` 폴더를 그대로 옮긴 것이다. 여기서는 함께하기와 선생님 도구가 숨겨진다. 고친 뒤에는 `git subtree push --prefix public origin gh-pages` 로 다시 올린다.
