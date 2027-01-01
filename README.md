# 수학탐험

초등학생을 위한 학년·유형별 수학 문제 풀이 웹 앱입니다.

## 기능

- 2022 개정 교육과정 4개 영역(수와 연산 · 변화와 관계 · 도형과 측정 · 자료와 가능성), 1~6학년 36개 유형
- 사칙연산·분수·소수 · 규칙·비와 비율 · 도형·측정·시간 · 그래프·평균·가능성 · 문장제
- 난이도(쉬움/보통/어려움) · 문제 수 · 제한 시간 모드
- 숫자 키패드 · 분수 분자/분모 입력 · 즉시 채점과 짧은 해설
- 오답 노트 · 최근 성적(로컬 저장)
- 게스트 ID 자동 발급 · 이름(닉네임) 간단 로그인
- 진도·약한 유형 대시보드

## 시작하기

```bash
npm install
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 을 엽니다.

## 스크립트

| 명령 | 설명 |
|------|------|
| `npm run dev` | 개발 서버 |
| `npm run build` | 정적 빌드 (`out/` 폴더 생성) |
| `npm test` | 문제 생성·채점·성적·인증 단위 테스트 |
| `npm run lint` | ESLint 검사 |

## 배포

- **방식**: Cloudflare Pages 정적 배포. `next.config.ts`의 `output: "export"`로 `next build` 결과가 `out/` 폴더에 정적 파일로 생성되며, 운영 환경에 Next 서버가 없습니다. 그래서 `npm run start`는 쓰지 않습니다.
- **Cloudflare Pages 설정**: 빌드 명령 `npm run build`, 출력 폴더 `out`, Node 버전은 `.node-version`(22)을 따릅니다.
- **흐름**: PR을 올리면 미리보기 배포가, master에 머지하면 운영 배포가 자동으로 실행됩니다.
- **CI**: PR과 master 푸시 때 GitHub Actions(`.github/workflows/ci.yml`)가 린트(경고 0), 타입 검사, 테스트, 빌드를 실행합니다.
- **데이터**: 서버·DB 없이 브라우저 저장소(localStorage·sessionStorage)에만 저장합니다. 기기나 브라우저를 바꾸면 기록이 이어지지 않습니다.

## 구조

- `app/` — 페이지 (홈, 풀이, 결과, 오답노트, 성적, 프로필, 진도)
- `components/` — UI 컴포넌트
- `lib/curriculum/` — 학년·유형 메타데이터
- `lib/problems/` — 문제 생성기 · 채점
- `lib/dashboard.ts` — 진도·약한 유형 집계
- `lib/storage.ts` — 로컬 스토리지
- `types/` — 공통 타입
- `docs/` — 프로젝트 문서

## 문서

- [작업계획서](docs/작업계획서.md) — 목표, 범위, 일정, 구현 체크리스트
- [인증설계](docs/인증설계.md) — 게스트 ID · 이름 로그인
