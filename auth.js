/* ============ Multi-user sign-in (accounts live in this browser) ============ */
const DEMO_PW = "workradar";
async function sha(s){
  try { if(window.crypto && crypto.subtle){ const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2,"0")).join(""); } } catch(e){}
  let h = 5381; for(const c of s) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return "x" + h;
}
async function makeAccount(personId, email, pw, perm){
  const salt = uid("s");
  return {id:uid("acc"), personId, email:email.toLowerCase(), perm, salt, hash: await sha(salt + pw)};
}
async function seedAccounts(){
  S.accounts = [];
  for(const p of S.people) S.accounts.push(await makeAccount(p.id, p.email, DEMO_PW, p.id === "p1" ? "admin" : "member"));
}
let failures = 0, lockUntil = 0;
async function tryLogin(email, pw){
  if(Date.now() < lockUntil) return {error:`Too many attempts. Try again in ${Math.ceil((lockUntil-Date.now())/1000)} seconds.`};
  const a = S.accounts.find(x => x.email === email.trim().toLowerCase());
  const ok = a && (await sha(a.salt + pw)) === a.hash;
  if(!ok){ failures++; if(failures >= 5){ lockUntil = Date.now() + 30000; failures = 0; } return {error:"Email or password is incorrect."}; }
  failures = 0; session = {accountId:a.id}; store.set("wr2_session", session); return {ok:true};
}
function logout(){ session = null; store.del("wr2_session"); location.hash = "login"; render(); }

function renderLogin(mode="signin"){
  document.body.dataset.page = "login";
  const roles = Object.keys(ROLES).filter(r => r !== "Team Lead");
  $("#app").innerHTML = `<div class="login"><section class="art" aria-hidden="false">
      <div class="row" style="color:#fff"><span class="logo"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12 19 6"/></svg></span><b style="font-size:22px">WorkRadar</b></div>
      <div><div class="eb">Team workspace</div><h1>What matters now? Who owns it? What is blocked?</h1><p class="muted" style="max-width:480px;font-size:18px">One calm place for check-ins, goals, meetings and follow-ups, so your team always knows what happens next.</p></div>
      <div class="small muted">Led by Nikita Prasad · Team Lead and workspace admin</div></section>
    <section class="form"><div><h2 style="font-size:26px">${mode==="signin"?"Welcome back":"Create your account"}</h2><p class="muted" style="margin:4px 0 0">${mode==="signin"?"Sign in to your workspace.":"Join the team workspace. An admin can change your role later."}</p></div>
    ${mode==="signin" ? `<form id="lf" novalidate class="stack"><label class="f"><span>Email</span><input id="le" type="email" autocomplete="username" required placeholder="you@workradar.demo"></label><label class="f"><span>Password</span><input id="lp" type="password" autocomplete="current-password" required></label><div class="err" id="lerr" role="alert"></div><button class="btn primary" type="submit" style="justify-content:center">Sign in</button></form>
      <div class="muted small">New here? <a href="#signup" id="tosignup">Create an account</a></div>
      <div class="sect" style="margin:6px 0 0"><h3>Demo accounts</h3><span class="tiny muted">Password for all: <b>${DEMO_PW}</b></span></div>
      <div class="demoacc">${S.people.map(p => `<button type="button" data-demo="${esc(p.email)}">${avatar(p.id)}<span><b>${esc(p.name)}</b><br><span class="tiny muted">${esc(p.role)}${p.id==="p1"?" · Admin":""}</span></span></button>`).join("")}</div>
      <div class="ob"><b>Prototype note:</b> accounts and data are saved only in this browser. Passwords are hashed, but this is not a replacement for a real server login.</div>`
    : `<form id="sf" novalidate class="stack"><label class="f"><span>Full name *</span><input id="sn" type="text" autocomplete="name"></label><label class="f"><span>Work email *</span><input id="se" type="email" autocomplete="username"></label><label class="f"><span>Job role *</span><select id="sr">${roles.map(r => `<option>${esc(r)}</option>`).join("")}</select></label><label class="f"><span>Password *</span><input id="sp" type="password" autocomplete="new-password"><span class="hint">At least 8 characters.</span></label><div class="err" id="serr" role="alert"></div><button class="btn primary" type="submit" style="justify-content:center">Create account</button></form>
      <div class="muted small">Already have an account? <a href="#login" id="tosignin">Sign in</a></div>`}
    </section></div>`;
  if(mode === "signin"){
    $("#lf").addEventListener("submit", async e => { e.preventDefault(); const r = await tryLogin($("#le").value, $("#lp").value); if(r.error){ $("#lerr").textContent = r.error; $("#lp").value = ""; $("#lp").focus(); } else { location.hash = "home"; render(); } });
    $$("[data-demo]").forEach(b => b.onclick = async () => { const r = await tryLogin(b.dataset.demo, DEMO_PW); if(r.ok){ location.hash = "home"; render(); } });
    $("#tosignup").onclick = e => { e.preventDefault(); renderLogin("signup"); };
  } else {
    $("#tosignin").onclick = e => { e.preventDefault(); renderLogin("signin"); };
    $("#sf").addEventListener("submit", async e => {
      e.preventDefault(); const name = $("#sn").value.trim(), email = $("#se").value.trim().toLowerCase(), pw = $("#sp").value, role = $("#sr").value, er = $("#serr");
      if(name.length < 2) return er.textContent = "Enter your full name.";
      if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return er.textContent = "Enter a valid email address.";
      if(S.accounts.some(a => a.email === email)) return er.textContent = "An account with this email already exists. Sign in instead.";
      if(pw.length < 8) return er.textContent = "Password must be at least 8 characters.";
      const pid = uid("p"); S.people.push({id:pid, name, role, title:role, responsibilities:[ROLES[role]], managerId:"p1", availability:"Available", email, joined:T0, skills:[], bio:"New to the team.", teams:[], color:PALETTE[S.people.length % PALETTE.length]});
      S.accounts.push(await makeAccount(pid, email, pw, "member"));
      S.notifications.unshift({id:uid("n"), userId:"p1", text:`${name} joined the workspace as ${role}`, link:"team", at:Date.now(), read:false});
      S.notifications.unshift({id:uid("n"), userId:pid, text:"Welcome to WorkRadar! Start with your first check-in.", link:"checkins", at:Date.now(), read:false});
      S.activity.unshift({id:uid("ac"), at:Date.now(), by:pid, text:"joined the team", link:"team"});
      save(); const r = await tryLogin(email, pw); if(r.ok){ location.hash = "home"; render(); }
    });
  }
}
