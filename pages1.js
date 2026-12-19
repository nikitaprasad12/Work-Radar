/* ============ Pages: Home, Check-ins, Goals ============ */
const PAGES = {}, ACT = {};
const pageHead = (title, sub, actions="") => `<div class="pagehead"><div class="grow"><div class="eyebrow">${String(Math.max(1,NAV.findIndex(n => n[0]===pageId())+1)).padStart(2,"0")} · ${esc(title.toUpperCase())}</div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div><div class="row wrap">${actions}</div></div>${divider()}`;
const weekAgo = () => dAdd(-7);
const visibleCheckin = c => c.visibility === "team" || c.authorId === me().id || (c.visibility === "lead" && isAdmin());
const visChip = v => v === "team" ? `<span class="chip off">🌐 Team</span>` : v === "lead" ? `<span class="chip lav">🔒 Lead only</span>` : `<span class="chip off">👤 Private</span>`;
const moodChip = m => { const x = MOODS.find(a => a[0] === +m) || MOODS[2]; return `<span class="chip ${m>=4?"ok":m===3?"off":"warn"}"><span aria-hidden="true">${x[1]}</span>${x[2]}</span>`; };
const isOpenAct = a => a.status === "Open";
const overdueAct = a => isOpenAct(a) && a.due < T0;

/* ---------- Home ---------- */
PAGES.home = () => {
  const m = me(), scope = fget("home","scope", isAdmin() ? "team" : "me");
  const inScope = id => scope === "team" || id === m.id;
  const open = S.actions.filter(a => isOpenAct(a) && inScope(a.ownerId));
  const prioRank = {High:0, Medium:1, Low:2};
  const urgent = [...open].sort((a,b) => (a.due<T0?0:1)-(b.due<T0?0:1) || prioRank[a.priority]-prioRank[b.priority] || a.due.localeCompare(b.due));
  const atRiskGoals = S.goals.filter(g => ["At risk","Blocked"].includes(g.status) && inScope(g.ownerId));
  const week = S.checkins.filter(c => c.date >= weekAgo() && visibleCheckin(c));
  const blockers = S.checkins.filter(c => c.date >= dAdd(-14) && visibleCheckin(c)).flatMap(c => c.blockers.filter(b => !b.resolved).map(b => ({c, b})));
  const projBlocked = S.projects.filter(p => ["Blocked","At risk"].includes(p.status));
  const upcoming = S.meetings.filter(x => x.date >= T0).sort((a,b) => (a.date+a.start).localeCompare(b.date+b.start));
  const myMeetings = upcoming.filter(x => scope === "team" || x.attendees.includes(m.id));
  const participation = new Set(week.map(c => c.authorId)).size, pPct = Math.round(participation / S.people.length * 100);
  const avgMood = week.length ? (week.reduce((a,c) => a + c.mood, 0) / week.length) : 0;
  const todayCi = S.checkins.some(c => c.authorId === m.id && c.date === T0);
  const owners = S.people.map(p => ({p, n:S.actions.filter(a => isOpenAct(a) && a.ownerId === p.id).length, hi:S.actions.filter(a => isOpenAct(a) && a.ownerId === p.id && a.priority==="High").length})).filter(x => x.n).sort((a,b) => b.hi-a.hi || b.n-a.n).slice(0,5);
  const next = myMeetings[0];
  const nextAct = [...open].sort((a,b) => a.due.localeCompare(b.due)).filter(a => a.due >= T0)[0];
  const matters = [...urgent.slice(0,3).map(a => ({t:a.title, meta:`${a.priority} · ${relDay(a.due)}`, id:a.ownerId, late:a.due<T0, link:"actions"})), ...atRiskGoals.slice(0,2).map(g => ({t:g.title, meta:`Goal · ${g.status}`, id:g.ownerId, late:false, link:"goals"}))].slice(0,5);
  const hr = new Date().getHours();
  return `
  <div class="tiny muted" style="font-weight:700;letter-spacing:.08em">${new Date().toLocaleDateString([], {weekday:"short", day:"numeric", month:"short"}).toUpperCase()} · WORKRADAR HQ</div>
  <h1 class="headline">${(() => { const nb = blockers.length, nr = S.goals.filter(g => ["At risk","Blocked"].includes(g.status)).length; return nr || nb ? `Your team is <em>at risk</em>: ${nr} goal${nr===1?"":"s"} need${nr===1?"s":""} attention and ${nb} blocker${nb===1?" is":"s are"} open.` : `Your team is <em class="ok">on track</em>: nothing is blocked.`; })()}</h1>
  <div class="sumstrip"><span class="ai">AI</span><span class="tag">Today's summary</span><span class="grow">${esc(urgent[0] ? `${urgent[0].title} is the most urgent item, owned by ${first(urgent[0].ownerId)}.` : "No urgent items.")}${blockers[0] ? ` ${esc(first(blockers[0].c.authorId))} is blocked: ${esc(blockers[0].b.text)}.` : ""}</span><span class="tiny muted">Written from the data on this page</span></div>
  <section class="card hero"><div class="row wrap"><div class="grow"><div class="tiny muted" style="font-weight:700;letter-spacing:.08em">${new Date().toLocaleDateString([], {weekday:"long", day:"numeric", month:"long"}).toUpperCase()}</div>
    <h1>${hr<12?"Good morning":hr<17?"Good afternoon":"Good evening"}, ${esc(first(m.id))}</h1><p class="muted" style="margin:4px 0 12px">${isAdmin() ? "Here is where your team stands today." : "Here is what needs you today."}</p>
    <div class="row wrap gap8"><button class="btn primary" data-act="newCheckin">✎ ${todayCi?"Add another check-in":"Submit check-in"}</button><button class="btn" data-act="newGoal">◎ New goal</button><button class="btn" data-act="newMeeting">☷ New meeting</button><button class="btn" data-act="newAction">☑ Action item</button>${isAdmin()?`<button class="btn" data-act="newPerson">☺ Add associate</button>`:""}</div></div>
    <div class="tabs" role="tablist" aria-label="Scope" style="margin:0"><button role="tab" aria-selected="${scope==="me"}" data-act="setf" data-k="home.scope" data-v="me">Me</button><button role="tab" aria-selected="${scope==="team"}" data-act="setf" data-k="home.scope" data-v="team">Team</button></div></div></section>
  ${!todayCi ? `<div class="card flat" style="margin-top:14px;border-color:#B6C4F5;background:var(--blue-100)"><div class="row wrap"><span aria-hidden="true" style="font-size:22px">✎</span><div class="grow"><b>You haven't checked in today.</b><div class="small muted">It takes a minute and helps the team see what you need.</div></div><button class="btn primary sm" data-act="newCheckin">Check in</button></div></div>` : ""}
  <h2 class="sect">The four questions</h2>
  <div class="grid g4">
    <section class="card ans t-white" aria-labelledby="q1"><h3 id="q1">What matters now</h3>${matters.length ? `<ul class="list">${matters.map(x => `<li><a href="#${x.link}" style="text-decoration:none;color:inherit" class="small"><b>${esc(x.t)}</b><br><span class="${x.late?"err":"muted"}">${x.late?"⏰ Overdue · ":""}${esc(x.meta)}</span></a></li>`).join("")}</ul>` : `<p class="muted small">Nothing urgent. Nice work.</p>`}</section>
    <section class="card ans t-tint" aria-labelledby="q2"><h3 id="q2">Who owns it</h3>${owners.length ? `<ul class="list">${owners.map(o => `<li class="row small" style="gap:10px">${avatar(o.p.id,"sm")}<span class="grow"><b>${esc(o.p.name)}</b></span><span class="chip ${o.hi?"bad":"off"}">${o.n} open${o.hi?` · ${o.hi} high`:""}</span></li>`).join("")}</ul>` : `<p class="muted small">No open items.</p>`}</section>
    <section class="card ans t-dark" aria-labelledby="q3"><h3 id="q3">What is blocked</h3>${(blockers.length || projBlocked.length) ? `<ul class="list small">${blockers.slice(0,3).map(({c,b}) => `<li><a href="#checkins" style="text-decoration:none;color:inherit"><b>${esc(first(c.authorId))}:</b> ${esc(b.text)}</a></li>`).join("")}${projBlocked.slice(0,2).map(p => `<li><a href="#projects" style="text-decoration:none;color:inherit"><b>${esc(p.name)}</b> ${statusChip(p.status)}</a></li>`).join("")}</ul>` : `<p class="muted small">Nothing is blocked.</p>`}</section>
    <section class="card ans t-blue" aria-labelledby="q4"><h3 id="q4">What happens next</h3><ul class="list small">${next ? `<li><b>${esc(next.title)}</b><br><span class="muted">${esc(relDay(next.date))} · ${esc(next.start)}</span></li>` : ""}${nextAct ? `<li><b>${esc(nextAct.title)}</b><br><span class="muted">${esc(first(nextAct.ownerId))} · due ${esc(relDay(nextAct.due).toLowerCase())}</span></li>` : ""}${!next && !nextAct ? `<li class="muted">Nothing scheduled.</li>` : ""}</ul></section>
  </div>
  ${S.integrations.slack ? slackTile() : ""}
  <div class="grid g32" style="margin-top:16px"><div class="stack">
    <section class="card ta"><header><h2>${scope==="me"?"Your priorities":"Team priorities"}</h2><a class="right small" href="#actions">All action items</a></header>
      ${urgent.length ? `<ul class="list">${urgent.slice(0,5).map(a => `<li class="item"><button class="btn sm ghost" data-act="toggleAction" data-id="${a.id}" aria-label="Mark ${esc(a.title)} complete" style="min-height:36px;width:36px;padding:0;border:2px solid #B6C4F5;border-radius:50%"></button><div class="grow"><div class="t">${esc(a.title)}</div><div class="tiny muted">${esc(P(a.ownerId)?.name||"")} ${a.goalId?"· "+esc(G(a.goalId)?.title.slice(0,40)):""}</div></div>${prioChip(a.priority)}${dueChip(a.due)}</li>`).join("")}</ul>` : empty("You're all caught up","No open action items right now.", `<button class="btn" data-act="newAction">Add an action item</button>`)}</section>
    <section class="card tb"><header><h2>Upcoming meetings</h2><a class="right small" href="#meetings">Calendar</a></header>
      ${myMeetings.length ? `<ul class="list">${myMeetings.slice(0,4).map(x => `<li class="item click" data-act="openMeeting" data-id="${x.id}"><div class="chip lav">${esc(relDay(x.date))}</div><div class="grow"><div class="t">${esc(x.title)}</div><div class="tiny muted">${esc(x.start)}–${esc(x.end)} · led by ${esc(P(x.facilitatorId)?.name)}</div></div>${avatars(x.attendees)}</li>`).join("")}</ul>` : empty("No meetings coming up","Create an agenda from a template.", `<button class="btn" data-act="newMeeting">New meeting</button>`)}</section>
  </div><div class="stack">
    <section class="card"><header><h2>Team signals</h2></header><div class="grid" style="grid-template-columns:1fr 1fr;gap:12px">
      <div class="card kpi t-blue"><div><b>${pPct}%</b><span>check-in participation, 7 days</span></div></div>
      <div class="card kpi t-dark"><div><b>${avgMood ? avgMood.toFixed(1) : "-"}</b><span>average mood out of 5</span></div></div>
      <div class="card kpi t-tint"><div><b>${blockers.length}</b><span>open blockers</span></div></div>
      <div class="card kpi"><div><b>${S.actions.filter(overdueAct).length}</b><span>overdue action items</span></div></div></div>
      <p class="small muted" style="margin:10px 0 0">${S.goals.filter(g => ["At risk","Blocked"].includes(g.status)).length} goals need attention.</p></section>
    <section class="card td"><header><h2>Recent updates</h2></header>${S.activity.length ? `<ul class="list">${S.activity.slice(0,6).map(a => `<li class="row small" style="align-items:flex-start;gap:10px">${avatar(a.by,"sm")}<a href="#${a.link||"home"}" style="text-decoration:none;color:inherit" class="grow"><b>${esc(first(a.by))}</b> ${esc(a.text)}<div class="tiny muted">${timeAgo(a.at)}</div></a></li>`).join("")}</ul>` : empty("No activity yet","Updates from the team show up here.")}</section>
  </div></div>`;
};

/* ---------- Check-ins ---------- */
PAGES.checkins = () => {
  const tab = tabOf("checkins","feed"), q = fget("checkins","q").toLowerCase(), who = fget("checkins","who"), kind = fget("checkins","kind"), bl = fget("checkins","bl");
  let list = S.checkins.filter(visibleCheckin).sort((a,b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  if(tab === "mine") list = list.filter(c => c.authorId === me().id);
  if(who) list = list.filter(c => c.authorId === who);
  if(kind) list = list.filter(c => c.kind === kind);
  if(bl === "yes") list = list.filter(c => c.blockers.some(b => !b.resolved));
  if(q) list = list.filter(c => (c.priorities.join(" ")+c.completed.join(" ")+c.blockers.map(b=>b.text).join(" ")+c.help+P(c.authorId).name).toLowerCase().includes(q));
  const recent = list.slice(0, 30);
  const wk = new Set(S.checkins.filter(c => c.date >= weekAgo()).map(c => c.authorId));
  const body = tab === "participation" ? `<div class="grid g2"><section class="card ta"><header><h2>Checked in this week</h2><span class="chip ok right">${wk.size} of ${S.people.length}</span></header><ul class="list">${S.people.filter(p => wk.has(p.id)).map(p => `<li class="item">${avatar(p.id)}<div class="grow"><b>${esc(p.name)}</b><div class="tiny muted">${esc(p.role)}</div></div><span class="chip ok">✓ Done</span></li>`).join("") || `<li class="muted">No one yet.</li>`}</ul></section>
      <section class="card tb"><header><h2>Still waiting</h2><span class="chip warn right">${S.people.length-wk.size}</span></header><ul class="list">${S.people.filter(p => !wk.has(p.id)).map(p => `<li class="item">${avatar(p.id)}<div class="grow"><b>${esc(p.name)}</b><div class="tiny muted">${esc(p.role)} · ${esc(p.availability)}</div></div><span class="chip warn">Waiting</span></li>`).join("") || `<li class="muted">Everyone has checked in. 🎉</li>`}</ul></section></div>`
    : (recent.length ? `<div class="stack">${recent.map(checkinCard).join("")}</div>` : `<div class="card tc">${empty("No check-ins match","Try clearing filters, or share your own update.", `<button class="btn primary" data-act="newCheckin">Submit check-in</button>`)}</div>`);
  return pageHead("Check-ins","Share what you're working on, how you feel, and where you need help.", `<button class="btn primary" data-act="newCheckin">✎ New check-in</button>`)
    + tabsHtml("checkins",[["feed","Team feed"],["mine","My check-ins"],["participation","Participation"]],"feed")
    + (tab==="participation" ? "" : `<div class="filters">${search("checkins","Search check-ins")}${sel("checkins","who","People",personOpts())}${sel("checkins","kind","Type",[["daily","Daily"],["weekly","Weekly"]])}${sel("checkins","bl","Blockers",[["yes","Has open blockers"]],"Any")}</div>`) + body;
};
function checkinCard(c){
  const mine = c.authorId === me().id, canResolve = mine || isAdmin();
  const li = arr => arr.length ? `<ul style="margin:4px 0 0;padding-left:18px">${arr.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<div class="muted small">None</div>`;
  const EM = ["👍","🙌","❤️","🎉"];
  return `<article class="card ${["ta","tb","tc","td"][c.id.length%4]}" aria-label="Check-in by ${esc(P(c.authorId).name)}"><header>${avatar(c.authorId)}<div class="grow"><b>${esc(P(c.authorId).name)}</b><div class="tiny muted">${esc(P(c.authorId).role)} · ${esc(relDay(c.date))}</div></div><span class="chip lav">${c.kind==="daily"?"Daily":"Weekly"}</span>${moodChip(c.mood)}${visChip(c.visibility)}</header>
    <div class="grid g3" style="gap:14px"><div><h3>Top priorities</h3>${li(c.priorities)}</div><div><h3>Completed</h3>${li(c.completed)}</div><div><h3>Blockers</h3>${c.blockers.length ? c.blockers.map((b,i) => `<div class="row small" style="margin-top:4px;align-items:flex-start"><span class="chip ${b.resolved?"ok":"bad"}">${b.resolved?"✓ Resolved":"⛔ Blocker"}</span><span class="grow">${esc(b.text)}</span>${canResolve&&!b.resolved?`<button class="btn sm" data-act="resolveBlocker" data-id="${c.id}" data-i="${i}">Resolve</button>`:""}</div>`).join("") : `<div class="muted small">None</div>`}</div></div>
    ${c.help ? `<div class="ob" style="margin-top:12px"><b>Needs help:</b> ${esc(c.help)} ${isAdmin()||!mine?`<button class="btn sm" style="margin-left:8px" data-act="newAction" data-src="checkin:${c.id}">Create action item</button>`:""}</div>` : ""}
    <div class="row wrap" style="margin-top:12px;gap:6px">${EM.map(e => { const n = (c.reactions[e]||[]).length, on = (c.reactions[e]||[]).includes(me().id); return `<button class="btn sm ${on?"":"ghost"}" style="${on?"background:var(--lav-100);border-color:#B9B0F0":""}" data-act="react" data-kind="checkin" data-id="${c.id}" data-e="${e}" aria-pressed="${on}" aria-label="React ${e}">${e}${n?` ${n}`:""}</button>`; }).join("")}</div>
    ${c.comments.length ? `<ul class="list" style="margin-top:10px">${c.comments.map(cm => `<li class="row small" style="align-items:flex-start;gap:8px">${avatar(cm.by,"sm")}<div class="quote grow"><b>${esc(first(cm.by))}</b> <span class="tiny muted">${timeAgo(cm.at)}</span><br>${esc(cm.text)}</div></li>`).join("")}</ul>` : ""}
    <form class="row" style="margin-top:10px" data-act-submit="comment" data-id="${c.id}"><label class="sr" for="cm_${c.id}">Add a comment</label><input type="text" id="cm_${c.id}" placeholder="Add a comment" autocomplete="off"><button class="btn sm" type="submit">Comment</button></form></article>`;
}
ACT.newCheckin = () => formModal({title:"New check-in", submit:"Share check-in", wide:true, intro:"One item per line. Share only what you're comfortable with.", fields:[
  {name:"kind",label:"Type",type:"radio",options:[["daily","Daily"],["weekly","Weekly"]],value:"daily"},
  {name:"mood",label:"How are you feeling?",type:"mood",value:4,required:true,full:true},
  {name:"priorities",label:"Top priorities",type:"textarea",placeholder:"One priority per line",required:true,full:true},
  {name:"completed",label:"Completed work",type:"textarea",placeholder:"What did you finish?",full:true},
  {name:"blockers",label:"Blockers",type:"textarea",placeholder:"Anything slowing you down?",full:true},
  {name:"help",label:"Request for help",type:"text",full:true,placeholder:"Who or what would help?"},
  {name:"visibility",label:"Who can see this?",type:"radio",options:[["team","🌐 Team"],["lead","🔒 Team lead only"],["private","👤 Only me"]],value:"team",full:true}],
  onSubmit:v => { const lines = t => t.split("\n").map(x => x.trim()).filter(Boolean);
    const c = {id:uid("c"), authorId:me().id, date:T0, kind:v.kind, mood:+v.mood, priorities:lines(v.priorities), completed:lines(v.completed), blockers:lines(v.blockers).map(t => ({text:t,resolved:false})), help:v.help, visibility:v.visibility, comments:[], reactions:{}};
    S.checkins.unshift(c); log("posted a check-in" + (c.blockers.length ? " and flagged a blocker" : ""), "checkins");
    if(v.visibility !== "private" && (c.blockers.length || c.help)) S.people.filter(p => p.id === "p1").forEach(p => notify(p.id, `${me().name} ${c.blockers.length ? "flagged a blocker" : "asked for help"} in a check-in`, "checkins"));
    save(); render(); toast("Check-in shared. Thank you!"); }});
ACT.resolveBlocker = el => { const c = S.checkins.find(x => x.id === el.dataset.id); c.blockers[+el.dataset.i].resolved = true; log("resolved a blocker", "checkins"); save(); render(); toast("Blocker marked as resolved.", () => { c.blockers[+el.dataset.i].resolved = false; save(); render(); }); };
ACT.react = el => { const {kind, id, e} = el.dataset; const obj = kind === "kudos" ? S.kudos.find(x => x.id === id) : S.checkins.find(x => x.id === id); const arr = obj.reactions[e] = obj.reactions[e] || []; const i = arr.indexOf(me().id); if(i >= 0) arr.splice(i,1); else { arr.push(me().id); const to = kind==="kudos" ? obj.to : obj.authorId; notify(to, `${me().name} reacted ${e} to your ${kind==="kudos"?"kudos":"check-in"}`, kind==="kudos"?"recognition":"checkins"); } save(); render(); };
SUBMIT = window.SUBMIT || {};
SUBMIT.comment = (form) => { const id = form.dataset.id, inp = $("input", form), t = inp.value.trim(); if(!t) return; const c = S.checkins.find(x => x.id === id); c.comments.push({id:uid("cm"), by:me().id, at:Date.now(), text:t}); notify(c.authorId, `${me().name} commented on your check-in`, "checkins"); log("commented on a check-in", "checkins"); save(); render(); toast("Comment added."); };

/* ---------- Goals ---------- */
PAGES.goals = () => {
  const tab = tabOf("goals","tree"), q = fget("goals","q").toLowerCase(), st = fget("goals","st"), ow = fget("goals","ow"), ty = fget("goals","ty");
  const match = g => (!q || g.title.toLowerCase().includes(q)) && (!st || g.status === st) && (!ow || g.ownerId === ow) && (!ty || g.type === ty);
  const anyMatch = g => match(g) || S.goals.filter(x => x.parentId === g.id).some(anyMatch);
  const counts = s => S.goals.filter(g => g.status === s).length;
  const node = g => { const kids = S.goals.filter(x => x.parentId === g.id).filter(anyMatch); return `<div><div class="card gcard ${["ta","tb","tc","td"][g.id.length%4]}">${goalRow(g)}</div>${kids.length ? `<div class="kids">${kids.map(node).join("")}</div>` : ""}</div>`; };
  const roots = S.goals.filter(g => !g.parentId && anyMatch(g));
  const flat = S.goals.filter(match);
  return pageHead("Goals","Team and individual goals with owners, measurable outcomes and clear status.", `<button class="btn primary" data-act="newGoal">◎ New goal</button>`)
    + `<div class="row wrap" style="margin-bottom:6px">${["On track","At risk","Blocked","Complete"].map(s => `<span class="row" style="gap:6px">${statusChip(s)}<b>${counts(s)}</b></span>`).join("")}</div>`
    + tabsHtml("goals",[["tree","Nested view"],["list","List"]],"tree")
    + `<div class="filters">${search("goals","Search goals")}${sel("goals","st","Status",["On track","At risk","Blocked","Complete"])}${sel("goals","ow","Owner",personOpts())}${sel("goals","ty","Type",[["team","Team"],["individual","Individual"]])}</div>`
    + (tab === "tree" ? (roots.length ? `<div class="tree">${roots.map(node).join("")}</div>` : `<div class="card">${empty("No goals match","Clear the filters or create a new goal.", `<button class="btn primary" data-act="newGoal">New goal</button>`)}</div>`)
      : (flat.length ? `<div class="card flat tblwrap"><table class="t"><thead><tr><th>Goal</th><th>Owner</th><th>Status</th><th>Progress</th><th>Due</th></tr></thead><tbody>${flat.map(g => `<tr><td><button class="btn ghost" style="font-weight:700;white-space:normal;text-align:left" data-act="openGoal" data-id="${g.id}">${esc(g.title)}</button></td><td>${pers(g.ownerId)}</td><td>${statusChip(g.status)}</td><td style="min-width:120px">${prog(goalProgress(g), g.status)}</td><td>${esc(fmtDate(g.due))}</td></tr>`).join("")}</tbody></table></div>` : `<div class="card">${empty("No goals match","Clear the filters or create a new goal.")}</div>`));
};
function goalRow(g){
  const pct = goalProgress(g), pr = g.projectId && PR(g.projectId), canEdit = isAdmin() || g.ownerId === me().id;
  return `<div class="row wrap" style="align-items:flex-start"><div class="grow"><div class="row wrap" style="gap:8px"><span class="chip ${g.type==="team"?"lav":"peach"}">${g.type==="team"?"Team":"Individual"}</span>${statusChip(g.status)}${dueChip(g.due, g.status==="Complete")}</div>
    <h3 style="font-size:16.5px;margin:8px 0 2px"><button class="btn ghost" style="font-weight:700;padding:0;min-height:30px;white-space:normal;text-align:left" data-act="openGoal" data-id="${g.id}">${esc(g.title)}</button></h3>
    <div class="small muted">${esc(metricText(g))}${pr?` · Project: <a href="#projects">${esc(pr.name)}</a>`:""}</div></div>
    <div class="row" style="gap:10px">${avatar(g.ownerId)}<span class="small"><b>${esc(first(g.ownerId))}</b></span></div></div>
    <div class="row" style="margin-top:10px;gap:12px"><div class="grow">${prog(pct, g.status)}</div><b class="small">${Math.round(pct)}%</b>${canEdit?`<button class="btn sm" data-act="goalUpdate" data-id="${g.id}">Add update</button><button class="btn sm" data-act="editGoal" data-id="${g.id}">Edit</button>`:""}<button class="btn sm ghost" data-act="newGoal" data-parent="${g.id}" aria-label="Add sub-goal under ${esc(g.title)}">＋ Sub-goal</button></div>`;
}
function goalFields(g={}){
  return [{name:"title",label:"Goal title",required:true,full:true,value:g.title,placeholder:"What outcome do you want?"},
    {name:"type",label:"Type",type:"select",options:[["team","Team goal"],["individual","Individual goal"]],value:g.type||"team"},
    {name:"ownerId",label:"Owner",type:"select",options:personOpts(),value:g.ownerId||me().id},
    {name:"parentId",label:"Parent goal",type:"select",options:[["","None (top-level)"],...S.goals.filter(x => x.id !== g.id).map(x => [x.id, x.title])],value:g.parentId||"",full:true},
    {name:"unit",label:"Measure (unit)",value:g.metric?.unit||"",placeholder:"% , s , screens",hint:"Leave blank for no metric."},
    {name:"start",label:"Starting value",type:"number",step:"any",value:g.metric?.start??""},
    {name:"current",label:"Current value",type:"number",step:"any",value:g.metric?.current??""},
    {name:"target",label:"Target value",type:"number",step:"any",value:g.metric?.target??""},
    {name:"due",label:"Target date",type:"date",required:true,value:g.due||dAdd(30)},
    {name:"status",label:"Status",type:"select",options:["On track","At risk","Blocked","Complete"],value:g.status||"On track"},
    {name:"projectId",label:"Linked project",type:"select",options:[["","None"],...S.projects.map(p => [p.id,p.name])],value:g.projectId||"",full:true}];
}
function applyGoal(g, v){
  g.title = v.title; g.type = v.type; g.ownerId = v.ownerId; g.parentId = v.parentId || null; g.due = v.due; g.status = v.status; g.projectId = v.projectId || null;
  const has = v.unit && v.target !== "";
  g.metric = has ? {unit:v.unit, start:+(v.start||0), current:+(v.current===""?v.start||0:v.current), target:+v.target, lower:+v.target < +(v.start||0)} : null;
}
const goalValidate = {validate:(val, all) => (all.start !== "" && all.target !== "" && !all.unit) ? "Add a unit for the measure." : ""};
ACT.newGoal = el => formModal({title:"New goal", submit:"Create goal", wide:true, fields:(() => { const f = goalFields({parentId:el&&el.dataset?el.dataset.parent:""}); f[0].validate = (x,all) => (all.start!==""&&all.target!==""&&!all.unit)?"Add a unit for the measure below.":""; return f; })(), onSubmit:v => { const g = {id:uid("g"), updates:[{at:Date.now(), by:me().id, note:"Goal created."}]}; applyGoal(g, v); S.goals.push(g); notify(g.ownerId, `${me().name} assigned you the goal “${g.title}”`, "goals"); log(`created the goal “${g.title}”`, "goals"); save(); render(); toast("Goal created."); }});
ACT.editGoal = el => { const g = G(el.dataset.id); formModal({title:"Edit goal", wide:true, fields:goalFields(g), onSubmit:v => { applyGoal(g, v); log(`edited the goal “${g.title}”`, "goals"); save(); render(); toast("Goal saved."); }, extra:`<div class="row" style="margin-top:10px"><button type="button" class="btn danger sm" id="delgoal">Delete goal</button></div>`});
  setTimeout(() => { const b = $("#delgoal"); if(b) b.onclick = () => { $$(".overlay").forEach(o => o.remove()); confirmDialog("Delete this goal?", "Sub-goals will move to the top level. This cannot be undone.", "Delete goal", () => { S.goals.forEach(x => { if(x.parentId === g.id) x.parentId = null; }); S.goals = S.goals.filter(x => x.id !== g.id); save(); render(); toast("Goal deleted."); }); }; }, 30); };
ACT.goalUpdate = el => { const g = G(el.dataset.id); formModal({title:"Progress update", submit:"Post update", intro:esc(g.title), fields:[
  ...(g.metric ? [{name:"current",label:`Current value (${g.metric.unit})`,type:"number",step:"any",value:g.metric.current,required:true}] : []),
  {name:"status",label:"Status",type:"select",options:["On track","At risk","Blocked","Complete"],value:g.status},
  {name:"note",label:"What changed?",type:"textarea",required:true,full:true}],
  onSubmit:v => { const old = {status:g.status, cur:g.metric?.current}; if(g.metric) g.metric.current = +v.current; g.status = v.status; g.updates.unshift({at:Date.now(), by:me().id, note:v.note}); log(`updated the goal “${g.title}”${old.status!==v.status?` to ${v.status}`:""}`, "goals"); if(g.ownerId !== me().id) notify(g.ownerId, `${me().name} posted an update on “${g.title}”`, "goals"); if(["At risk","Blocked"].includes(v.status) && old.status !== v.status) notify("p1", `Goal “${g.title}” is now ${v.status}`, "goals"); save(); render(); toast("Update posted."); }}); };
ACT.openGoal = el => { const g = G(el.dataset.id), kids = S.goals.filter(x => x.parentId === g.id), acts = S.actions.filter(a => a.goalId === g.id), pr = g.projectId && PR(g.projectId);
  openModal(`<h2>${esc(g.title)}</h2><div class="row wrap gap8">${statusChip(g.status)}<span class="chip lav">${g.type==="team"?"Team":"Individual"}</span>${dueChip(g.due, g.status==="Complete")}</div>
    <div class="row" style="margin:14px 0"><div class="grow">${prog(goalProgress(g), g.status)}</div><b>${Math.round(goalProgress(g))}%</b></div><p class="small muted">${esc(metricText(g))} · Owner: <b>${esc(P(g.ownerId).name)}</b>${pr?` · Project: ${esc(pr.name)}`:""}${g.parentId?` · Part of “${esc(G(g.parentId)?.title)}”`:""}</p>
    ${kids.length ? `<h3>Sub-goals</h3><ul class="list" style="margin:6px 0 12px">${kids.map(k => `<li class="item">${statusChip(k.status)}<span class="grow">${esc(k.title)}</span><b class="small">${Math.round(goalProgress(k))}%</b></li>`).join("")}</ul>` : ""}
    ${acts.length ? `<h3>Linked action items</h3><ul class="list" style="margin:6px 0 12px">${acts.map(a => `<li class="item"><span class="grow">${esc(a.title)}</span>${esc(first(a.ownerId))} ${a.status==="Completed"?'<span class="chip done">◆ Completed</span>':dueChip(a.due)}</li>`).join("")}</ul>` : ""}
    <h3>Updates</h3>${g.updates.length ? `<ul class="list" style="margin-top:6px">${g.updates.map(u => `<li class="row small" style="align-items:flex-start;gap:8px">${avatar(u.by,"sm")}<div class="quote grow"><b>${esc(first(u.by))}</b> <span class="tiny muted">${timeAgo(u.at)}</span><br>${esc(u.note)}</div></li>`).join("")}</ul>` : `<p class="muted small">No updates yet.</p>`}
    <div class="mfoot"><button class="btn" data-close>Close</button>${(isAdmin()||g.ownerId===me().id)?`<button class="btn primary" id="gu">Add update</button>`:""}</div>`, {label:g.title, onMount:(o, close) => { const b = $("#gu", o); if(b) b.onclick = () => { close(); ACT.goalUpdate({dataset:{id:g.id}}); }; }}); };

/* ---------- Slack digest (sample data) ---------- */
function slackTile(){
  const sl = S.slack, unreadDm = sl.dms.reduce((a,d) => a + d.unread, 0), top = sl.channels.filter(c => c.unread).slice(0,5);
  return `<section class="card" style="margin-top:16px"><header><h2>Slack · ${esc(sl.workspace)}</h2><span class="chip lav right">Sample data</span></header>
    <div class="grid g4" style="gap:10px"><div class="card kpi t-dark"><div><b>${sl.catchUp}</b><span>Catch up, new</span></div></div><div class="card kpi t-blue"><div><b>${sl.threads}</b><span>Threads, new</span></div></div><div class="card kpi t-tint"><div><b>${unreadDm}</b><span>Unread DMs</span></div></div><div class="card kpi"><div><b>${sl.huddles}</b><span>Huddles live</span></div></div></div>
    <ul class="list" style="margin-top:12px">${top.map(c => `<li class="item click" tabindex="0" role="button" data-act="openSlack" data-id="${c.id}"><span aria-hidden="true">${c.private?"🔒":"#"}</span><div class="grow"><div class="t">${esc(c.name)}</div><div class="tiny muted">${esc(c.messages[c.messages.length-1].text.slice(0,80))}</div></div><span class="chip lav">${c.unread>=9?"9+":c.unread}</span></li>`).join("")}</ul>
    <div class="row" style="margin-top:10px"><button class="btn sm" data-act="openSlack">Open all channels</button><span class="tiny muted">Turn off in Settings → Integrations</span></div></section>`;
}
ACT.openSlack = el => { const sl = S.slack, cur = (el && el.dataset && el.dataset.id) || sl.channels[0].id;
  const draw = id => { const c = sl.channels.find(x => x.id === id);
    return `<h2>Slack · ${esc(sl.workspace)} <span class="chip lav">Sample data</span></h2><div class="grid" style="grid-template-columns:230px 1fr;gap:16px"><div><h3>Channels</h3><ul class="list">${sl.channels.map(x => `<li><button class="btn sm ${x.id===id?"primary":"ghost"}" style="width:100%;justify-content:flex-start" data-ch="${x.id}">${x.private?"🔒":"#"} ${esc(x.name)}${x.unread?` <span class="chip lav" style="margin-left:auto">${x.unread>=9?"9+":x.unread}</span>`:""}</button></li>`).join("")}</ul><h3 style="margin-top:12px">Direct messages</h3><ul class="list small">${sl.dms.map(d => `<li><b>${esc(d.from)}</b> <span class="chip lav">${d.unread}</span><div class="muted">${esc(d.text)}</div></li>`).join("")}</ul></div>
    <div><h3>${c.private?"🔒":"#"} ${esc(c.name)} <span class="tiny muted">· ${c.members} members</span></h3><ul class="list">${c.messages.map(m => `<li class="item" style="align-items:flex-start"><div class="grow"><div class="small"><b>${esc(m.by)}</b> <span class="tiny muted">${esc(m.at)}</span></div><div>${esc(m.text)}</div></div><button class="btn sm" data-todo="${m.id}">Create action item</button></li>`).join("")}</ul></div></div><div class="mfoot"><button class="btn" data-close>Close</button></div>`; };
  openModal(draw(cur), {wide:true, label:"Slack digest", onMount:(o, close) => { let id = cur; const bind = () => { $$("[data-ch]", o).forEach(b => b.onclick = () => { id = b.dataset.ch; const c = sl.channels.find(x => x.id === id); if(c.unread){ sl.catchUp = Math.max(0, sl.catchUp - c.unread); c.unread = 0; save(); } $(".modal", o).innerHTML = draw(id); $$("[data-close]", o).forEach(x => x.onclick = close); bind(); });
      $$("[data-todo]", o).forEach(b => b.onclick = () => { const m = sl.channels.flatMap(c => c.messages).find(x => x.id === b.dataset.todo); close(); ACT.newAction({dataset:{title:"Follow up: " + m.text.replace(/@channel/g,"").trim().slice(0,70)}}); }); }; bind(); }}); };
