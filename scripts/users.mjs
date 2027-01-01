// 수학탐험 사용자 관리 (터미널) — duoringo tools/user.sh와 같은 명령
//
// 일반 사용자: 앱의 프로필 › 사용자 관리와 같은 목록(KV)을 바꾼다. 재배포 없이 바로 적용된다.
//   node scripts/users.mjs add 아이디 [메모]    추가 (임시 비밀번호가 한 번만 나옴)
//   node scripts/users.mjs reset 아이디         비밀번호 재발급 (그 계정은 모든 기기에서 로그아웃)
//   node scripts/users.mjs remove 아이디        삭제 (학습 기록은 남음)
//   node scripts/users.mjs list                 관리자와 일반 사용자 목록
//
// 관리자(비상) 계정: Cloudflare Secret USERS. 해시만 scripts/users.local.json(git 제외)에 두고 push로 올린다.
//   node scripts/users.mjs admin add 아이디 [--gen]    추가·비밀번호 변경 (--gen: 임시 비밀번호 자동 생성)
//   node scripts/users.mjs admin remove 아이디         삭제
//   node scripts/users.mjs admin push [--new-secret]   운영에 반영. 다음 배포부터 적용된다
//                                                      (--new-secret: 서명값도 바꿔 모두 다시 로그인)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { spawnSync } from "node:child_process";
import { changeUser, listUsers } from "../server/accounts.js";
import { ID_RULE, MAX_USERS, RESERVED_IDS, hashPassword, passwordProblem, tempPassword } from "../server/util.js";

const DIR = path.dirname(new URL(import.meta.url).pathname);
const FILE = path.join(DIR, "users.local.json");
const SECRET_FLAG = path.join(DIR, ".session_secret_set");
const PROJECT = "math-project";

const load = () => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {});
function save(users) {
  const sorted = Object.fromEntries(Object.entries(users).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(FILE, JSON.stringify(sorted, null, 2) + "\n", { mode: 0o600 });
}

function askHidden(prompt) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.includes(prompt)) rl.output.write(prompt);
    };
    rl.question(prompt, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

function wrangler(args, input) {
  const r = spawnSync("npx", ["-y", "wrangler@latest", ...args], {
    input,
    encoding: "utf8",
    env: { ...process.env, WRANGLER_HIDE_BANNER: "true" },
  });
  if (r.status !== 0) {
    console.error((r.stdout || "").slice(-800), (r.stderr || "").slice(-800));
    process.exit(1);
  }
  return r.stdout;
}
const secretPut = (name, value) => wrangler(["pages", "secret", "put", name, "--project-name", PROJECT], value);

/** 서버의 env.PROGRESS와 같은 모양으로 운영 KV를 다룬다. KV_LOCAL_DIR을 주면 그 폴더의 시험용 KV를 쓴다 */
function remoteKv() {
  const toml = fs.readFileSync(path.join(DIR, "..", "wrangler.toml"), "utf8");
  const namespace = toml.match(/binding = "PROGRESS"\s+id = "([0-9a-f]+)"/)[1];
  const local = process.env.KV_LOCAL_DIR;
  const kv = (...args) => wrangler(["kv", "key", ...args, "--namespace-id", namespace, ...(local ? ["--local", "--persist-to", local] : ["--remote"])]);
  const list = async ({ prefix }) => ({ keys: JSON.parse(kv("list", "--prefix", prefix)) });
  return {
    list,
    // 없는 키와 조회 실패를 헷갈리지 않게, 있는지 먼저 본다
    get: async (key) => ((await list({ prefix: key })).keys.some((k) => k.name === key) ? JSON.parse(kv("get", key)) : null),
    put: async (key, value, { metadata } = {}) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "math-user-"));
      const file = path.join(dir, "value");
      try {
        fs.writeFileSync(file, value, { mode: 0o600 });
        kv("put", key, "--path", file, "--metadata", JSON.stringify(metadata ?? {}));
      } finally {
        fs.rmSync(dir, { recursive: true });
      }
    },
    delete: async (key) => void kv("delete", key),
  };
}

const USAGE = "사용법: node scripts/users.mjs add 아이디 [메모] | reset 아이디 | remove 아이디 | list\n관리자: node scripts/users.mjs admin add 아이디 [--gen] | admin remove 아이디 | admin push [--new-secret]";
const argv = process.argv.slice(2);
if (argv[0] === "admin") await manageAdmins(argv.slice(1));
else await manageUsers(argv);

async function manageUsers([cmd, id, ...note]) {
  const env = { USERS: JSON.stringify(load()), PROGRESS: remoteKv() };
  if (cmd === "list") {
    for (const u of await listUsers(env)) console.log([u.id, u.admin ? "관리자" : "일반", u.note, u.lastLogin ? `최근 로그인 ${u.lastLogin.slice(0, 10)}` : ""].filter(Boolean).join(" · "));
    return;
  }
  if (!["add", "reset", "remove"].includes(cmd) || !id) {
    console.log(USAGE);
    process.exit(1);
  }
  const result = await (await changeUser(env, { action: cmd, id, note: note.join(" ") }, "terminal")).json();
  if (!result.ok) {
    console.log(result.error);
    process.exit(1);
  }
  if (cmd === "remove") console.log(`삭제: ${id}. 1분쯤 안에 로그인이 풀려요. 학습 기록은 남아요.`);
  else console.log(`${cmd === "add" ? "추가" : "재발급"}: ${id}\n임시 비밀번호: ${result.password}   (다시 볼 수 없어요)\n재배포 없이 바로 로그인할 수 있어요.`);
}

async function manageAdmins([cmd, id, ...flags]) {
  const users = load();

  if (cmd === "add" || cmd === "remove") {
    if (!id || !ID_RULE.test(id) || RESERVED_IDS.has(id)) {
      console.log("아이디는 영문 소문자·숫자·._- 3~32자로 정하세요(admin 등 일부는 쓸 수 없어요).");
      process.exit(1);
    }
    if (cmd === "remove") {
      if (!(id in users)) throw new Error("없는 아이디예요.");
      delete users[id];
      save(users);
      console.log(`삭제: ${id}. 이제 admin push 하세요.`);
    } else {
      if (!(id in users) && Object.keys(users).length >= MAX_USERS) throw new Error(`계정은 ${MAX_USERS}명까지예요.`);
      let pw;
      if (flags.includes("--gen")) {
        pw = tempPassword();
        console.log(`${id} 임시 비밀번호: ${pw}   (다시 볼 수 없어요. 본인에게 따로 전달하세요)`);
      } else {
        pw = await askHidden(`${id} 비밀번호(10자 이상, 영문·숫자·기호): `);
        const problem = passwordProblem(pw);
        if (problem) throw new Error(problem);
        if (pw !== (await askHidden("한 번 더: "))) throw new Error("두 입력이 달라요.");
      }
      users[id] = await hashPassword(pw);
      save(users);
      console.log(`저장: ${id}. 이 계정은 관리자예요. 이제 admin push 하세요.`);
    }
  } else if (cmd === "push") {
    if (Object.keys(users).length === 0) throw new Error("계정이 없어요. 먼저 admin add 하세요.");
    secretPut("USERS", JSON.stringify(users));
    if (!fs.existsSync(SECRET_FLAG) || [id, ...flags].includes("--new-secret")) {
      secretPut("SESSION_SECRET", Buffer.from(crypto.getRandomValues(new Uint8Array(48))).toString("base64url"));
      fs.writeFileSync(SECRET_FLAG, "1\n");
    }
    console.log(`Cloudflare(운영) USERS 반영: ${Object.keys(users).length}명.`);
    console.log("이미 배포된 사이트에는 다음 배포부터 적용돼요: Cloudflare Deployments에서 최근 배포를 Retry 하거나 master에 새로 머지하세요.");
  } else {
    console.log(USAGE);
    process.exit(1);
  }
}
