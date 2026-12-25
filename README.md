# 시흥도원초 3D

학교를 3D로 걸어 다니고, 방 번호로 30명까지 모여 노는 웹페이지.

- `public/` 화면. 빌드 없이 그대로 열린다.
- `src/server.js` Cloudflare Workers 서버. 방(Durable Object `Room`)은 위치만 나누고 저장하지 않는다. `Store`는 선생님 설정과 복도 작품을 보관한다.
- 선생님 암호는 Cloudflare의 비밀 값 `TEACHER_KEY`에 넣는다. 코드에는 넣지 않는다.
- 시험: `npm install` 뒤 `npm run dev`. 올리기: 저장소에 올리면 Cloudflare가 자동으로 반영한다.
