# 수학탐험

초등학생부터 중학생까지 학년·유형별로 수학 문제를 풀고 바로 채점받는 웹 앱입니다.

## 기능

- **유형**: 2022 개정 교육과정 4개 영역(수와 연산 · 변화와 관계 · 도형과 측정 · 자료와 가능성). 초등 1~6학년 36개 + 중1·중2 5개(정수의 계산 · 문자와 식 · 일차방정식 · 연립일차방정식 · 일차함수)
- **탐험 지도 홈**: 단원을 정거장으로 잇고 별 0~3개로 숙련도 표시, "오늘의 탐험"으로 바로 시작. 중고등은 같은 데이터를 기술 트리로 보여 주고 앞 단원을 안 했으면 잠금
- **풀이·피드백**: 칸으로 나눈 진행 막대, 내 답·정답 나란히, 단계별 풀이, 가분수 정답의 대분수 표시
- **입력**: 숫자 자판(소수점·음수), 분수 모양 입력(대분수 칸), 1~2학년 보기 3개 고르기, 중고등 식 자판(x·y·괄호·제곱)과 식 채점(값을 넣어 같은 식인지 판단)
- **그림 풀이·소리**: 저학년 덧셈·뺄셈 사과, 곱셈 묶음, 분수 막대, 일차방정식 저울 그림. 🔊 문제 읽어 주기(브라우저 음성)
- **성장**: 맞힌 문제마다 간식, 연속 출석 보너스, 레벨과 꾸미기 아이템, 수학 친구 "콩이"와 옷장. 중고등은 홈·풀이·결과에서 캐릭터 대신 XP·레벨로 표시
- **기록**: 오답 노트, 최근 성적, 진도 대시보드(아이의 학년 기준), 제한 시간 모드, 풀던 세트 이어 풀기
- **로그인·프로필**: 관리자가 발급한 보호자 계정으로 로그인(허락한 사람만 사용), 계정 안에 아이 프로필 여러 명(이름·기본 학년). 같은 계정으로 로그인한 기기끼리 프로필·기록 동기화
- **화면**: 휴대폰 하단 탭 메뉴, 한글 글꼴, 학년에 따른 화면 색(초등 주황 · 중고등 남색)
- **앱 설치(PWA)**: 홈 화면에 설치(홈 배너·프로필의 "앱으로 설치하기", 아이폰은 공유 → 홈 화면에 추가), 오프라인에서도 풀기, 설치해서 쓰면 기록 보존 요청

## 시작하기

```bash
npm install
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 을 엽니다.

## 스크립트

| 명령 | 설명 |
|------|------|
| `npm run dev` | 개발 서버 (로그인 없이 기기 저장 모드) |
| `npm run dev:pages` | 빌드 결과 + 로그인(Functions)으로 배포와 같은 흐름 확인 (`npm run build` 먼저, tester / local-dev-pass1) |
| `npm run build` | 정적 빌드 (`out/` 폴더 생성) |
| `npm test` | 문제 생성·채점(식 포함)·성적·인증·지도·성장·소리 읽기 단위 테스트 |
| `npm run lint` | ESLint 검사 |

## 배포

- **방식**: Cloudflare Pages 정적 배포. `next.config.ts`의 `output: "export"`로 `next build` 결과가 `out/` 폴더에 정적 파일로 생성되며, 운영 환경에 Next 서버가 없습니다. 그래서 `npm run start`는 쓰지 않습니다.
- **Cloudflare Pages 설정**: 빌드 명령 `npm run build`, 출력 폴더 `out`, Node 버전은 `.node-version`(22)을 따릅니다.
- **흐름**: PR을 올리면 미리보기 배포가, master에 머지하면 운영 배포가 자동으로 실행됩니다.
- **CI**: PR과 master 푸시 때 GitHub Actions(`.github/workflows/ci.yml`)가 린트(경고 0), 타입 검사, 테스트, 빌드를 실행합니다.
- **데이터**: 브라우저 저장소에 먼저 저장하고, 로그인 계정마다 Cloudflare KV(바인딩 `PROGRESS`)의 기록과 합칩니다. KV를 연결하지 않으면 기기 저장만 합니다. 켜는 방법은 인증설계의 "동기화 켜기"를 봅니다.
- **PWA**: `app/manifest.ts`(앱 정보) · `public/icons/`(아이콘) · `public/sw.js`(서비스 워커: 빌드 파일은 캐시 우선, 나머지는 네트워크 우선이라 온라인이면 늘 새 배포를 봄) · `public/_headers`(Cloudflare 응답 헤더: `sw.js`는 저장하지 않음). 서비스 워커는 배포된 빌드에서만 등록되고 개발 서버(`npm run dev`)에서는 등록되지 않습니다. 동작을 바꾸면 `sw.js`의 `CACHE_VERSION`을 올립니다.

## 로그인 · 동기화 (Cloudflare Pages Functions)

정해 둔 5명 이내만 쓰도록 사이트 전체에 로그인을 둡니다. 계정은 Cloudflare Secret `USERS` 하나에 두고, 아이 프로필(이름·기본 학년)과 기록은 기기에 저장한 뒤 계정마다 KV와 동기화합니다. 자세한 내용은 [인증설계](docs/인증설계_v2.2_20270102.md).

| 경로 | 역할 |
|---|---|
| `functions/_middleware.js` | 모든 요청의 로그인 확인(설정이 없으면 503) |
| `server/` | 로그인(`auth.js`), 내 계정 API(`api.js`), 기록 동기화(`progress.js`), 로그인 화면(`pages.js`), 해시·세션 쿠키(`util.js`) |
| `public/_routes.json` | 빌드 파일·아이콘·서비스 워커는 Functions를 거치지 않게(무료 요청 한도 절약) |
| `scripts/users.mjs` | 계정 추가·삭제·목록, Cloudflare에 반영(`push`) |
| `scripts/dev-server.mjs` | `npm run dev:pages` 로컬 실행 |

**계정 관리** (터미널, wrangler 로그인 필요. 비밀번호 해시는 `scripts/users.local.json`에만 남고 git에서 빠집니다)

```bash
node scripts/users.mjs add 아이디          # 비밀번호 두 번 입력 (같은 아이디면 변경)
node scripts/users.mjs add 아이디 --gen    # 임시 비밀번호를 만들어 한 번만 보여 줌
node scripts/users.mjs remove 아이디
node scripts/users.mjs list
node scripts/users.mjs push                # 운영 환경 Secret USERS 반영(처음엔 SESSION_SECRET도 만듦)
```

`push` 뒤에는 Cloudflare → Deployments에서 최근 운영 배포를 Retry 하거나 master에 새로 머지해야 적용됩니다. 비밀번호를 바꾸거나 계정을 빼면 그 사람의 로그인은 바로 끊깁니다. PR 미리보기 배포는 Secret이 운영 환경에만 있어 503이 정상입니다.

## 구조

- `app/` — 페이지 (홈, 풀이, 결과, 오답노트, 성적, 프로필, 진도, 옷장)
- `components/` — UI 컴포넌트 (탐험 지도 `AdventureMap`, 그림 풀이 `ProblemVisual`, 식 자판 `ExpressionKeypad`, 캐릭터 `Kongi` 등)
- `lib/curriculum/` — 학년·유형 메타데이터 (정거장 기호, 앞 단원)
- `lib/problems/` — 문제 생성기(초등 · `generators-secondary.ts` 중학) · 채점 · 식 파서(`expression.ts`)
- `lib/adventure.ts` — 탐험 지도·기술 트리(별, 지금 여기, 잠금)
- `lib/growth.ts` — 간식·레벨·아이템
- `lib/dashboard.ts` — 진도·약한 유형 집계
- `lib/account.ts` — 로그인 계정 확인·아이 프로필(서버 / 인터넷 없음 / 기기 저장 모드)
- `lib/sync.ts`, `lib/merge.js` — 기기 간 동기화(받기·올리기 / 합치기 규칙, 서버와 같이 씀)
- `lib/storage.ts`, `lib/quiz-state.ts` — 로컬 저장(성적·오답·설정 / 풀이 중 상태)
- `lib/speech.ts` — 문제 읽어 주기 문장 변환
- `lib/theme.ts` — 학년에 따른 화면 색
- `types/` — 공통 타입
- `docs/` — 프로젝트 문서

## 문서

- [작업계획서](docs/작업계획서_v2.1_20270102.md) — 목표, 범위, 단계(UI 개편·중학 확장 포함), 테스트, 다음 액션
- [인증설계](docs/인증설계_v2.2_20270102.md) — 로그인 계정 · 아이 프로필 · 기록 동기화 · 계정 관리 · Cloudflare 설정
