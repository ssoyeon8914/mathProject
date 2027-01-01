-- 수학탐험 보호자 계정·아이 프로필 (Cloudflare D1)
-- 적용: Cloudflare 대시보드 → D1 → (이 앱의 데이터베이스) → Console 에 붙여 넣어 실행

-- 보호자 계정: 관리자가 직접 발급한다(사용 신청 화면 없음)
CREATE TABLE IF NOT EXISTS accounts (
  id            TEXT PRIMARY KEY,               -- 로그인 아이디(영문 소문자·숫자·._- 3~32자)
  name          TEXT NOT NULL,                  -- 보호자 이름(표시용)
  role          TEXT NOT NULL DEFAULT 'parent', -- parent | admin
  status        TEXT NOT NULL DEFAULT 'active', -- active | suspended
  pw_hash       TEXT NOT NULL,
  must_change   INTEGER NOT NULL DEFAULT 1,     -- 초기 비밀번호로 들어오면 변경 강제
  temp_expires  INTEGER,                        -- 초기 비밀번호 만료 시각
  session_ver   INTEGER NOT NULL DEFAULT 1,     -- 올리면 그 계정의 모든 로그인이 끊긴다
  fail_count    INTEGER NOT NULL DEFAULT 0,
  locked_until  INTEGER,
  created_at    INTEGER NOT NULL,
  created_by    TEXT,
  last_login_at INTEGER
);

-- 아이 프로필: 한 보호자 계정에 여러 명. 기본 학년으로 홈·대시보드·화면 색이 정해진다
-- (최고관리자 비상 계정도 아이를 둘 수 있어 account_id는 외래 키로 묶지 않는다)
CREATE TABLE IF NOT EXISTS children (
  id          TEXT PRIMARY KEY,
  account_id  TEXT NOT NULL,
  name        TEXT NOT NULL,
  grade       INTEGER NOT NULL,                 -- 1~6 초등, 7~9 중학교, 10~12 고등학교
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_children_account ON children(account_id, created_at);

CREATE TABLE IF NOT EXISTS audit_log (
  no      INTEGER PRIMARY KEY AUTOINCREMENT,
  at      INTEGER NOT NULL,
  actor   TEXT NOT NULL,
  action  TEXT NOT NULL,
  target  TEXT,
  detail  TEXT
);
CREATE INDEX IF NOT EXISTS idx_audit_at ON audit_log(at);
