/* ============ Shell: layout, router, search, notifications, boot ============ */
var SUBMIT = window.SUBMIT || {};
const seen = {};
const pageId = () => { const h = (location.hash || "").replace("#",""); return NAV.some(n => n[0] === h) ? h : (h === "login" || h === "signup") ? h : "home"; };
const myNotifs = () => S.notifications.filter(n => n.userId === me().id).sort((a,b) => b.at - a.at);

function applyPrefs(){
  const pf = (account() && S.prefs[account().id]) || {};
  document.body.classList.toggle("compact", pf.density === "compact");
  document.body.classList.remove("sz-l","sz-xl","topo-low","topo-high");
  if(pf.size === "l" || pf.size === "xl") document.body.classList.add("sz-" + pf.size);
  if(pf.topo === "low" || pf.topo === "high") document.body.classList.add("topo-" + pf.topo);
}
function sideHtml(cur){
  const m = me(), openActs = S.actions.filter(a => a.status === "Open" && a.ownerId === m.id).length;
  return `<div class="brand"><span class="logo"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12 19 6"/></svg></span>WorkRadar</div>
  <nav class="nav" aria-label="Main">${NAV.map(([id,l,ic]) => `<a href="#${id}" ${cur===id?'aria-current="page"':""}><span class="ic" aria-hidden="true">${ic}</span>${l}${id==="actions"&&openActs?`<span class="count">${openActs}</span>`:""}</a>`).join("")}</nav>
  <div class="tiny muted" style="padding:12px 12px 2px;font-weight:700;letter-spacing:.06em">MY TEAMS</div><div class="nav">${(m.teams||[]).map(t => `<a href="#team" data-act="myteam" data-id="${t}"><span class="ic" aria-hidden="true">●</span>${esc(TM(t)?.name||"")}</a>`).join("") || `<span class="tiny muted" style="padding:0 12px">No teams yet</span>`}<a href="#team" data-act="invite"><span class="ic" aria-hidden="true">＋</span>Invite people</a></div>
  <div class="sidefoot"><div class="row" style="gap:10px">${avatar(m.id)}<div class="grow" style="min-width:0"><b style="color:var(--text)">${esc(m.name)}</b><div class="tiny">${esc(m.role)}${isAdmin()?" · Admin":""}</div></div></div>
  <div class="row" style="margin-top:8px;gap:6px"><button class="btn sm grow" data-act="switchAcc">Switch account</button><button class="btn sm" data-act="signout">Sign out</button></div></div>`;
}
function topHtml(){
  const unread = myNotifs().filter(n => !n.read).length;
  return `<button class="iconbtn menubtn" data-act="menu" aria-label="Open menu">☰</button>
  <button class="gsearch" data-act="gsearch" aria-label="Search everything"><span aria-hidden="true">🔍</span><span>Search people, goals, meetings…</span><kbd>Ctrl K</kbd></button><span class="grow"></span>
  <div style="position:relative"><button class="iconbtn" data-act="notifs" aria-label="Notifications, ${unread} unread" aria-haspopup="true">🔔${unread?`<span class="dot">${unread}</span>`:""}</button><div id="notifpop"></div></div>
  <button class="iconbtn" data-act="goto" data-to="settings" aria-label="Settings and profile" style="padding:0">${avatar(me().id,"sm")}</button>`;
}
function render(){
  if(!S){ return; }
  if(!session || !account()){ session = null; renderLogin(pageId() === "signup" ? "signup" : "signin"); return; }
  if(["login","signup"].includes(pageId())){ location.hash = "home"; return; }
  const cur = pageId(), shell = $(".shell");
  document.body.dataset.page = cur; applyPrefs();
  if(!shell){ $("#app").innerHTML = `<a class="sr" href="#main" style="position:absolute">Skip to content</a><div class="shell"><aside class="side" id="side" aria-label="Sidebar"></aside><div><header class="top" id="top"></header><main class="main" id="main" tabindex="-1"></main></div></div>`; }
  $("#side").innerHTML = sideHtml(cur); $("#top").innerHTML = topHtml(); $("#side").classList.remove("open");
  const main = $("#main"), draw = () => { try { main.innerHTML = PAGES[cur](); } catch(e){ console.error(e); main.innerHTML = `<div class="card">${empty("Something went wrong","This page could not be shown. Try reloading.", `<button class="btn" onclick="location.reload()">Reload</button>`)}</div>`; } };
  if(!seen[cur]){ seen[cur] = 1; main.innerHTML = `<div class="skel" style="height:54px;width:40%"></div><div class="grid g3" style="margin-top:20px"><div class="skel" style="height:150px"></div><div class="skel" style="height:150px"></div><div class="skel" style="height:150px"></div></div>`; setTimeout(() => { if(pageId() === cur){ draw(); main.dataset.ready = "1"; } }, 280); }
  else { const ae = document.activeElement, id = ae && ae.id, st = ae && ae.selectionStart; draw(); main.dataset.ready = "1"; if(id){ const n = document.getElementById(id); if(n){ n.focus(); try { if(st != null) n.setSelectionRange(st, st); } catch(e){} } } }
}
window.addEventListener("hashchange", () => { render(); const m = $("#main"); if(m && session) window.scrollTo(0,0); });

/* ---------- notifications ---------- */
function toggleNotifs(){
  const pop = $("#notifpop"); if(pop.innerHTML){ pop.innerHTML = ""; return; }
  const list = myNotifs();
  pop.innerHTML = `<div class="pop" role="dialog" aria-label="Notifications"><div class="row" style="padding:6px 10px"><b class="grow">Notifications</b>${list.some(n=>!n.read)?`<button class="btn sm ghost" data-act="readAll">Mark all read</button>`:""}</div>${list.length ? list.slice(0,12).map(n => `<button class="it ${n.read?"":"unread"}" data-act="openNotif" data-id="${n.id}"><span aria-hidden="true">${n.read?"○":"●"}</span><span><span>${esc(n.text)}</span><br><span class="tiny muted">${timeAgo(n.at)}</span></span></button>`).join("") : `<div class="empty" style="padding:22px"><h3>All caught up</h3><p>New notifications appear here.</p></div>`}</div>`;
}
ACT.notifs = () => toggleNotifs();
ACT.readAll = () => { myNotifs().forEach(n => n.read = true); save(); render(); setTimeout(() => toggleNotifs(), 0); };
ACT.openNotif = el => { const n = S.notifications.find(x => x.id === el.dataset.id); n.read = true; save(); location.hash = n.link || "home"; render(); };
ACT.myteam = el => { ui.tab.team = "teams"; };
ACT.invite = () => openModal(`<h2>Invite people</h2><p>${isAdmin() ? "Add an associate from the Team Directory, or share this workspace and ask them to use <b>Create an account</b> on the sign-in screen." : "Ask them to open this workspace and choose <b>Create an account</b>. Your team lead can then assign their role."}</p><p class="small muted">Accounts live in this browser only, so this prototype can't email invitations.</p><div class="mfoot"><button class="btn" data-close>Close</button>${isAdmin()?`<button class="btn primary" id="inv">Add associate</button>`:""}</div>`, {label:"Invite people", onMount:(o,close) => { const b = $("#inv", o); if(b) b.onclick = () => { close(); ACT.newPerson(); }; }});
ACT.menu = () => $("#side").classList.toggle("open");
ACT.goto = el => { location.hash = el.dataset.to; };
ACT.switchAcc = () => { session = null; store.del("wr2_session"); location.hash = "login"; render(); };
ACT.tab = el => { ui.tab[el.dataset.page] = el.dataset.id; render(); };
ACT.setf = el => { const [p,k] = el.dataset.k.split("."); (ui.f[p] = ui.f[p] || {})[k] = el.dataset.v; render(); };

/* ---------- global search ---------- */
function globalSearch(){
  openModal(`<label class="sr" for="gsq">Search</label><input id="gsq" type="search" placeholder="Search people, goals, action items, meetings, projects…" autocomplete="off" style="font-size:17px"><div id="gsr" style="margin-top:10px;max-height:56vh;overflow:auto"></div>`, {wide:true, label:"Global search", onMount:(o, close) => {
    const inp = $("#gsq", o), out = $("#gsr", o);
    const go = (page) => { close(); location.hash = page; render(); };
    const run = () => { const q = inp.value.trim().toLowerCase(); if(!q){ out.innerHTML = `<p class="muted small">Type to search across the workspace.</p>`; return; }
      const sec = [
        ["People", S.people.filter(p => (p.name+" "+p.role+" "+p.responsibilities.join(" ")).toLowerCase().includes(q)).map(p => ({t:p.name, s:p.role, page:"team", id:p.id}))],
        ["Goals", S.goals.filter(g => g.title.toLowerCase().includes(q)).map(g => ({t:g.title, s:g.status, page:"goals"}))],
        ["Action items", S.actions.filter(a => a.title.toLowerCase().includes(q)).map(a => ({t:a.title, s:`${first(a.ownerId)} · ${a.status}`, page:"actions"}))],
        ["Meetings", S.meetings.filter(m => canSeeMeeting(m) && (m.title+" "+m.notes).toLowerCase().includes(q)).map(m => ({t:m.title, s:relDay(m.date), page:"meetings"}))],
        ["Calendar", (S.integrations.gcal ? S.calendar : []).filter(e => e.title.toLowerCase().includes(q)).map(e => ({t:e.title, s:`${relDay(e.date)} · Google Calendar (sample)`, page:"meetings"}))],
        ["Projects", S.projects.filter(p => (p.name+" "+p.desc).toLowerCase().includes(q)).map(p => ({t:p.name, s:p.status, page:"projects"}))],
        ["Check-ins", S.checkins.filter(c => visibleCheckin(c) && (c.priorities.join(" ")+c.completed.join(" ")+c.blockers.map(b=>b.text).join(" ")).toLowerCase().includes(q)).slice(0,4).map(c => ({t:c.priorities[0]||"Check-in", s:`${first(c.authorId)} · ${relDay(c.date)}`, page:"checkins"}))]
      ].filter(([,l]) => l.length);
      out.innerHTML = sec.length ? sec.map(([n,l]) => `<h3 style="margin:10px 0 4px">${n}</h3><ul class="list">${l.slice(0,5).map((r,i) => `<li><button class="pop it" style="position:static;box-shadow:none;border:0;width:100%;padding:10px;max-height:none;display:flex;justify-content:space-between" data-go="${r.page}" data-id="${r.id||""}"><span>${hlText(r.t,q)}</span><span class="tiny muted">${esc(r.s)}</span></button></li>`).join("")}</ul>`).join("") : empty("No results",`Nothing matched “${inp.value.trim()}”. Check the spelling or try a shorter word.`);
      $$("[data-go]", out).forEach(b => b.onclick = () => { const pid = b.dataset.id; go(b.dataset.go); if(pid) setTimeout(() => ACT.openPerson({dataset:{id:pid}}), 350); });
    };
    inp.addEventListener("input", run); run();
  }});
}
ACT.gsearch = globalSearch;

/* ---------- global events ---------- */
document.addEventListener("click", e => {
  const pop = $("#notifpop"); if(pop && pop.innerHTML && !e.target.closest("#notifpop") && !e.target.closest('[data-act="notifs"]')) pop.innerHTML = "";
  const side = $("#side"); if(side && side.classList.contains("open") && !e.target.closest("#side") && !e.target.closest('[data-act="menu"]')) side.classList.remove("open");
  const a = e.target.closest("[data-act]"); if(!a) return;
  const fn = ACT[a.dataset.act]; if(fn){ if(a.tagName === "A") e.preventDefault(); fn(a, e); }
});
document.addEventListener("keydown", e => {
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && session){ e.preventDefault(); if(!$(".overlay")) globalSearch(); return; }
  if(e.key === "Escape"){ const pop = $("#notifpop"); if(pop && pop.innerHTML){ pop.innerHTML = ""; $('[data-act="notifs"]')?.focus(); } }
  if((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches('[role=button][data-act]')){ e.preventDefault(); ACT[e.target.dataset.act]?.(e.target, e); }
});
document.addEventListener("input", e => { const f = e.target.dataset && e.target.dataset.f; if(f && e.target.type === "search"){ const [p,k] = f.split("."); (ui.f[p] = ui.f[p] || {})[k] = e.target.value; render(); } });
document.addEventListener("change", e => {
  const t = e.target, f = t.dataset && t.dataset.f;
  if(f && t.type !== "search"){ const [p,k] = f.split("."); (ui.f[p] = ui.f[p] || {})[k] = t.value; render(); const n = document.getElementById(t.id); n && n.focus(); }
  if(t.dataset && t.dataset.pref){ const pf = S.prefs[account().id] = S.prefs[account().id] || {}; pf[t.dataset.pref] = t.checked; save(); toast("Preference saved."); }
  if(t.dataset && t.dataset.prefSel){ const pf = S.prefs[account().id] = S.prefs[account().id] || {}; pf[t.dataset.prefSel] = t.value; save(); applyPrefs(); toast("Appearance updated."); }
  if(t.dataset && t.dataset.actChange === "avail"){ me().availability = t.value; log(`is now ${t.value.toLowerCase()}`, "team"); save(); render(); toast("Availability updated."); }
});
document.addEventListener("submit", e => { const f = e.target.closest("form[data-act-submit]"); if(f){ e.preventDefault(); SUBMIT[f.dataset.actSubmit]?.(f); } });

/* ---------- boot ---------- */
(async function boot(){
  initTopo();
  S = store.get("wr2_state", null);
  if(!S || S.v !== 2){ S = seedState(); await seedAccounts(); save(); }
  if(!S.calendar || !S.slack){ const f = seedState(); S.calendar = f.calendar; S.slack = f.slack; S.integrations = {...f.integrations}; save(); }
  if(S.slack && S.slack.workspace === "Airtribe Community"){ S.slack.workspace = "Team Workspace"; S.slack.channels.forEach(c => { if(c.name === "airtribe-help") c.name = "help"; }); save(); }
  session = store.get("wr2_session", null);
  if(session && !S.accounts.some(a => a.id === session.accountId)) session = null;
  if(!location.hash || (session && ["#login","#signup"].includes(location.hash))) location.hash = session ? "home" : "login";
  render();
  window.__ready = true;
})();
