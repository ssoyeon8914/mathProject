# 수학탐험

초등학생부터 고등학생까지 학년·유형별로 수학 문제를 풀고 바로 채점받는 웹 앱입니다.

## 기능

- **유형**: 2022 개정 교육과정 4개 영역(수와 연산 · 변화와 관계 · 도형과 측정 · 자료와 가능성). 초등 1~6학년 41개 + 중1~중3 34개(중1 11개 · 중2 11개 · 중3 12개) + 고1~고3 33개(학년마다 11개, 목록은 작업계획서 6장)
- **탐험 지도 홈**: 단원을 정거장으로 잇고 별 0~3개로 숙련도 표시, "오늘의 탐험"으로 바로 시작. 중고등은 같은 데이터를 기술 트리로 보여 주고 앞 단원을 안 했으면 잠금
- **풀이·피드백**: 칸으로 나눈 진행 막대, 내 답·정답 나란히, 단계별 풀이, 가분수 정답의 대분수 표시
- **입력**: 숫자 자판(소수점·음수), 분수 모양 입력(대분수 칸), 1~2학년 보기 3개 고르기, 글자 보기(시각·사분면·부등식의 해 등), 중고등 식 자판(x·y·괄호·제곱)과 식 채점(값을 넣어 같은 식인지 판단)
- **그림 풀이·소리**: 저학년 덧셈·뺄셈 사과, 곱셈 묶음, 분수 막대, 일차방정식 저울, 시계·자·수 모형·○ 그래프·그림그래프·막대·꺾은선·띠그래프·히스토그램·회전판·좌표평면·포물선·원·상자그림·산점도·각과 삼각형 그림. 🔊 문제 읽어 주기(브라우저 음성)
- **성장**: 맞힌 문제마다 간식, 연속 출석 보너스, 레벨과 꾸미기 아이템, 수학 친구 "콩이"와 옷장. 중고등은 홈·풀이·결과에서 캐릭터 대신 XP·레벨로 표시
- **기록**: 오답 노트, 최근 성적, 진도 대시보드(아이의 학년 기준), 제한 시간 모드, 풀던 세트 이어 풀기(홈의 "이어 풀기" 버튼, 앱을 닫아도 그 기기에 남음)
- **로그인·프로필**: 관리자가 발급한 보호자 계정으로 로그인(허락한 사람만 사용), 계정 안에 아이 프로필 여러 명(이름·기본 학년). 같은 계정으로 로그인한 기기끼리 프로필·기록 동기화
- **화면**: 휴대폰·태블릿 세로는 1단, 태블릿 가로·웹(폭 1024px부터)은 2단(홈: 지도와 설정, 풀이: 문제와 자판), 휴대폰 하단 탭 메뉴, 한글 글꼴, 학년에 따른 화면 색(초등 주황 · 중고등 남색)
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
| `npm run dev:pages` | 빌드 결과 + 로그인(Functions)으로 배포와 같은 흐름 확인 (`npm run build` 먼저, 관리자 tester · 일반 minsu / local-dev-pass1) |
| `npm run build` | 정적 빌드 (`out/` 폴더 생성) |
| `npm test` | 문제 생성·채점(식 포함)·성적·인증·지도·성장·소리 읽기 단위 테스트 |
| `npm run lint` | ESLint 검사 |

## 로컬에서 화면 확인하기

| 보려는 것 | 명령 | 주소 | 로그인 |
|---|---|---|---|
| 화면·배치(코드를 고치면 바로 반영) | `npm run dev -- -p 3217` | http://localhost:3217 | 없음 |
| 로그인·동기화까지 배포와 같은 흐름 | `npm run build` 후 `PORT=8799 npm run dev:pages` | http://127.0.0.1:8799 | 관리자 `tester` · 일반 `minsu` / `local-dev-pass1` |

- 포트 번호는 비어 있는 것으로 바꿔도 됩니다. 기본값(3000, 8788)은 다른 프로젝트의 개발 서버와 겹치기 쉬워 따로 지정합니다. 사용 중인지는 `lsof -iTCP:8799 -sTCP:LISTEN`으로 봅니다(아무것도 안 나오면 비어 있음).
- `dev:pages`는 `out/`의 빌드 결과를 보여 주므로 코드를 고치면 다시 빌드합니다. 시험 계정은 로컬 전용이고, 동기화 기록과 추가한 사용자는 서버를 끄면 지워집니다.
- 끌 때는 터미널에서 `Ctrl+C`를 누릅니다.

**기기별 크기**: 크롬에서 `Cmd+Option+I` → `Cmd+Shift+M`을 누르고 크기를 넣습니다. 휴대폰 390×844, 태블릿 세로 820×1180, 태블릿 가로 1180×820, 웹 1440×900. 스크롤을 끝까지 내려 바탕·잘림도 봅니다.

**로그인이 안 될 때**

| 증상 | 원인 | 조치 |
|---|---|---|
| 시험 계정이 맞지 않는다고 나옴 | 그 포트에 다른 프로젝트 서버가 떠 있음 | 화면 제목이 "수학탐험"인지 보고, 아니면 `PORT`를 바꿔 실행 |
| "허용되지 않은 요청"(403) | `localhost`로 접속함 | `127.0.0.1`로 접속 |

## 배포

- **방식**: Cloudflare Pages 정적 배포. `next.config.ts`의 `output: "export"`로 `next build` 결과가 `out/` 폴더에 정적 파일로 생성되며, 운영 환경에 Next 서버가 없습니다. 그래서 `npm run start`는 쓰지 않습니다.
- **Cloudflare Pages 설정**: 빌드 명령 `npm run build`, 출력 폴더 `out`, Node 버전은 `.node-version`(22)을 따릅니다.
- **흐름**: PR을 올리면 미리보기 배포가, master에 머지하면 운영 배포가 자동으로 실행됩니다.
- **CI**: PR과 master 푸시 때 GitHub Actions(`.github/workflows/ci.yml`)가 린트(경고 0), 타입 검사, 테스트, 빌드를 실행합니다.
- **데이터**: 브라우저 저장소에 먼저 저장하고, 로그인 계정마다 Cloudflare KV(바인딩 `PROGRESS`)의 기록과 합칩니다. 연결은 `wrangler.toml`에 있어 배포할 때 자동으로 됩니다.
- **PWA**: `app/manifest.ts`(앱 정보) · `public/icons/`(아이콘) · `public/sw.js`(서비스 워커: 빌드 파일은 캐시 우선, 나머지는 네트워크 우선이라 온라인이면 늘 새 배포를 봄) · `public/_headers`(Cloudflare 응답 헤더: `sw.js`는 저장하지 않음). 서비스 워커는 배포된 빌드에서만 등록되고 개발 서버(`npm run dev`)에서는 등록되지 않습니다. 동작을 바꾸면 `sw.js`의 `CACHE_VERSION`을 올립니다.

## 로그인 · 동기화 (Cloudflare Pages Functions)

정해 둔 5명 이내만 쓰도록 사이트 전체에 로그인을 둡니다. 관리자 계정은 Cloudflare Secret `USERS`, 일반 계정은 KV에 두고, 아이 프로필(이름·기본 학년)과 기록은 기기에 저장한 뒤 계정마다 KV와 동기화합니다. 자세한 내용은 [인증설계](docs/인증설계_v2.3_20270102.md).

| 경로 | 역할 |
|---|---|
| `functions/_middleware.js` | 모든 요청의 로그인 확인(설정이 없으면 503) |
| `server/` | 로그인(`auth.js`), 계정·사용자 관리(`accounts.js`), 내 계정 API(`api.js`), 기록 동기화(`progress.js`), 로그인 화면(`pages.js`), 해시·세션 쿠키(`util.js`) |
| `public/_routes.json` | 빌드 파일·아이콘·서비스 워커는 Functions를 거치지 않게(무료 요청 한도 절약) |
| `scripts/users.mjs` | 사용자 추가·재발급·삭제·목록, 관리자 계정 관리(`admin …`) |
| `wrangler.toml` | 운영 배포에 KV `PROGRESS` 연결 |
| `scripts/dev-server.mjs` | `npm run dev:pages` 로컬 실행 |

**일반 사용자**: 화면과 명령어 어느 쪽으로 해도 같은 목록(KV)이 바뀌고, 재배포 없이 바로 적용됩니다. 임시 비밀번호는 한 번만 보입니다.

- 화면: 관리자로 로그인 → 프로필 › **사용자 관리**
- 명령어(wrangler 로그인 필요):

```bash
node scripts/users.mjs add 아이디 [메모]
node scripts/users.mjs reset 아이디        # 비밀번호 재발급
node scripts/users.mjs remove 아이디
node scripts/users.mjs list                # 관리자·일반 모두
```

**관리자(비상) 계정**: 명령어로만 바꿉니다. 비밀번호 해시는 `scripts/users.local.json`에만 남고 git에서 빠집니다.

```bash
node scripts/users.mjs admin add 아이디          # 비밀번호 두 번 입력 (같은 아이디면 변경)
node scripts/users.mjs admin add 아이디 --gen    # 임시 비밀번호를 만들어 한 번만 보여 줌
node scripts/users.mjs admin remove 아이디
node scripts/users.mjs admin push                # 운영 환경 Secret USERS 반영(처음엔 SESSION_SECRET도 만듦)
```

`admin push` 뒤에는 Cloudflare → Deployments에서 최근 운영 배포를 Retry 하거나 master에 새로 머지해야 적용됩니다. 비밀번호를 바꾸거나 계정을 빼면 그 사람의 로그인은 바로 끊깁니다. PR 미리보기 배포는 Secret이 운영 환경에만 있어 503이 정상입니다.

## 구조

- `app/` — 페이지 (홈, 풀이, 결과, 오답노트, 성적, 프로필, 진도, 옷장)
- `components/` — UI 컴포넌트 (탐험 지도 `AdventureMap`, 그림 풀이 `ProblemVisual`, 식 자판 `ExpressionKeypad`, 캐릭터 `Kongi` 등)
- `lib/curriculum/` — 학년·유형 메타데이터 (정거장 기호, 앞 단원)
- `lib/problems/` — 문제 생성기(초등 · 초3~6 추가 모양 `generators-upper.ts` · `generators-secondary.ts`·`generators-middle.ts` 중학 · `generators-ninth.ts` 중3 · `generators-high*.ts` 고1~고3, 고등 추가 모양은 `generators-high-shapes.ts`) · 채점 · 식 파서(`expression.ts`)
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

- [작업계획서](docs/작업계획서_v2.2_20270102.md) — 목표, 범위, 단계(UI 개편·중고등 확장 포함), 테스트, 다음 액션
- [인증설계](docs/인증설계_v2.3_20270102.md) — 로그인 계정 · 아이 프로필 · 기록 동기화 · 계정 관리 · Cloudflare 설정
