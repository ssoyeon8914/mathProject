// 최고관리자 비상 계정·세션 비밀값 만들기 (Cloudflare Secret에 넣을 값)
//   node scripts/auth-admin.mjs users 아이디   비밀번호를 두 번 입력 → USERS에 넣을 JSON 출력
//   node scripts/auth-admin.mjs secret          SESSION_SECRET에 넣을 임의 값 출력
// 비밀번호 원문은 어디에도 저장하지 않는다. 출력값은 Cloudflare에만 넣고 저장소에 올리지 않는다.
import readline from "node:readline";
import { ID_RULE, hashPassword, passwordProblem } from "../server/util.js";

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

const [cmd, id] = process.argv.slice(2);
if (cmd === "secret") {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  console.log(Buffer.from(bytes).toString("base64url"));
} else if (cmd === "users" && id && ID_RULE.test(id)) {
  const pw1 = await askHidden("비밀번호: ");
  const pw2 = await askHidden("비밀번호 확인: ");
  const problem = passwordProblem(pw1);
  if (pw1 !== pw2) throw new Error("두 비밀번호가 달라요.");
  if (problem) throw new Error(problem);
  console.log(JSON.stringify({ [id]: await hashPassword(pw1) }));
  console.log("↑ 이 값을 Cloudflare Secret USERS에 넣고 다시 배포하세요(운영·미리보기 각각).");
} else {
  console.log("사용법: node scripts/auth-admin.mjs users 아이디 | secret");
  process.exit(1);
}
