// 수학탐험 관리자(비상) 계정 관리 (Cloudflare Secret USERS) — duoringo tools/users.py 방식
// 여기 넣은 계정은 모두 관리자다. 일반 사용자는 앱의 프로필 › 사용자 관리에서 만든다(배포 불필요).
// 비밀번호 원문은 저장하지 않는다. 해시만 scripts/users.local.json(git 제외)에 두고, push로 Cloudflare에 올린다.
//
//   node scripts/users.mjs add 아이디          비밀번호를 두 번 입력해 추가·변경
//   node scripts/users.mjs add 아이디 --gen    12자 임시 비밀번호를 만들어 한 번만 보여 줌
//   node scripts/users.mjs remove 아이디       계정 삭제
//   node scripts/users.mjs list                아이디 목록
//   node scripts/users.mjs push                Cloudflare(운영)에 USERS 반영. SESSION_SECRET이 없으면 같이 만든다
//   node scripts/users.mjs push --new-secret   SESSION_SECRET도 새로 만든다(모두 다시 로그인)
//
// 바꾼 뒤에는 push 해야 반영된다. 비밀번호를 바꾸거나 계정을 빼면 그 사람의 로그인은 바로 끊긴다.
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { spawnSync } from "node:child_process";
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

function secretPut(name, value) {
  const r = spawnSync("npx", ["-y", "wrangler@latest", "pages", "secret", "put", name, "--project-name", PROJECT], {
    input: value,
    encoding: "utf8",
    env: { ...process.env, WRANGLER_HIDE_BANNER: "true" },
  });
  if (r.status !== 0) {
    console.error((r.stdout || "").slice(-800), (r.stderr || "").slice(-800));
    process.exit(1);
  }
}

const [cmd, id, ...flags] = process.argv.slice(2);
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
    console.log(`삭제: ${id}. 이제 push 하세요.`);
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
    console.log(`저장: ${id}. 이 계정은 관리자예요. 이제 push 하세요.`);
  }
} else if (cmd === "list") {
  console.log(Object.keys(users).join("\n") || "(계정 없음)");
} else if (cmd === "push") {
  if (Object.keys(users).length === 0) throw new Error("계정이 없어요. 먼저 add 하세요.");
  secretPut("USERS", JSON.stringify(users));
  if (!fs.existsSync(SECRET_FLAG) || [id, ...flags].includes("--new-secret")) {
    secretPut("SESSION_SECRET", Buffer.from(crypto.getRandomValues(new Uint8Array(48))).toString("base64url"));
    fs.writeFileSync(SECRET_FLAG, "1\n");
  }
  console.log(`Cloudflare(운영) USERS 반영: ${Object.keys(users).length}명.`);
  console.log("이미 배포된 사이트에는 다음 배포부터 적용돼요: Cloudflare Deployments에서 최근 배포를 Retry 하거나 master에 새로 머지하세요.");
} else {
  console.log("사용법: node scripts/users.mjs add 아이디 [--gen] | remove 아이디 | list | push [--new-secret]");
  process.exit(1);
}
