// 로그인 전·비밀번호 변경 화면 (서버가 바로 만든다. 앱과 같은 주황 색)
import { esc } from "./util.js";

const CSS = `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:16px;background:linear-gradient(180deg,#dff2ff,#fff8ee);color:#26283b;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}
form,.card{width:min(100%,360px);background:#fff;border-radius:24px;padding:26px;box-shadow:0 4px 0 #d0ebff}
.logo{width:44px;height:44px;border-radius:14px;background:#d9480f;color:#fff;display:grid;place-items:center;font-size:22px;font-weight:800;margin-bottom:12px}
h1{font-size:21px;margin:0 0 4px}p{margin:0 0 16px;color:#4f5163;font-size:14px}label{display:block;font-size:14px;font-weight:700;margin:12px 0 6px}label small{font-weight:400;color:#4f5163}
input{width:100%;height:44px;border:2px solid #d0ebff;border-radius:12px;padding:0 12px;font:inherit}input:focus{outline:3px solid #26283b;outline-offset:1px}
button{width:100%;height:48px;margin-top:18px;border:0;border-radius:16px;background:#d9480f;color:#fff;font:inherit;font-weight:800;cursor:pointer;box-shadow:0 5px 0 #a8380a}
.msg{margin:12px 0 0;padding:9px 12px;border-radius:12px;font-size:14px}.err{background:#fff0f0;color:#b02525}.ok{background:#e6fcf5;color:#087f5b}
.links{margin-top:16px;font-size:14px;text-align:center;color:#4f5163}.links a{color:#c2410c}`;

const WARN = `<div class="msg err" id="warn" role="status" hidden></div>
<script>
const w=document.getElementById("warn");
function check(e){const v=[...document.querySelectorAll("input")].map(i=>i.value).join("");const caps=e&&e.getModifierState&&e.getModifierState("CapsLock");
const m=/[\\u3131-\\u318E\\uAC00-\\uD7A3]/.test(v)?"한글이 입력되고 있어요. 한/영 전환을 확인하세요.":caps?"Caps Lock이 켜져 있어요.":"";w.textContent=m;w.hidden=!m}
document.addEventListener("input",check);document.addEventListener("keyup",check);
</script>`;

function shell(title, body, status = 200) {
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#d9480f"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png"><title>${esc(title)} | 수학탐험</title><style>${CSS}</style></head><body>${body}</body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY" } });
}
const box = (kind, m) => (m ? `<div class="msg ${kind}" role="${kind === "err" ? "alert" : "status"}">${esc(m)}</div>` : "");

export function loginPage({ next = "/", error = "", notice = "", status = 401 } = {}) {
  return shell("로그인", `<form method="post" action="/_auth/login"><div class="logo">수</div><h1>수학탐험</h1><p>받은 보호자 계정으로 로그인하세요. 한 번 로그인하면 이 기기에서 오래 유지돼요.</p>
<input type="hidden" name="next" value="${esc(next)}">
<label for="id">아이디</label><input id="id" name="id" autocomplete="username" autocapitalize="off" spellcheck="false" required autofocus>
<label for="pw">비밀번호</label><input id="pw" name="pw" type="password" autocomplete="current-password" required>
${box("ok", notice)}${box("err", error)}${WARN}<button type="submit">로그인</button>
<div class="links">계정은 관리자에게 받아요.</div></form>`, status);
}

export function passwordPage({ forced = false, error = "", emergency = false, status = 200 } = {}) {
  if (emergency) return shell("비밀번호 변경", `<div class="card"><div class="logo">수</div><h1>비밀번호 변경</h1><p>최고관리자 비상 계정은 웹에서 바꿀 수 없어요. <code>node scripts/auth-admin.mjs users 아이디</code>로 새 값을 만들어 Cloudflare Secret USERS를 바꾼 뒤 다시 배포하세요.</p><div class="links"><a href="/">돌아가기</a></div></div>`);
  return shell("비밀번호 변경", `<form method="post" action="/_auth/password"><div class="logo">수</div><h1>비밀번호 변경</h1><p>${forced ? "처음 로그인했어요. 초기 비밀번호를 새 비밀번호로 바꿔야 쓸 수 있어요." : "새 비밀번호로 바꾸면 다시 로그인해야 해요."}</p>
<label for="cur">${forced ? "초기 비밀번호" : "현재 비밀번호"}</label><input id="cur" name="current" type="password" autocomplete="current-password" required autofocus>
<label for="pw1">새 비밀번호 <small>10자 이상, 영문·숫자·기호</small></label><input id="pw1" name="pw1" type="password" autocomplete="new-password" minlength="10" required>
<label for="pw2">새 비밀번호 확인</label><input id="pw2" name="pw2" type="password" autocomplete="new-password" minlength="10" required>
${box("err", error)}${WARN}<button type="submit">바꾸기</button>${forced ? "" : `<div class="links"><a href="/profile">돌아가기</a></div>`}</form>`, status);
}

export function notConfiguredPage() {
  return shell("준비 중", `<div class="card"><div class="logo">수</div><h1>로그인 설정이 아직 없어요</h1><p>관리자가 Cloudflare에 SESSION_SECRET과 DB(또는 USERS)를 설정하면 쓸 수 있어요.</p></div>`, 503);
}
