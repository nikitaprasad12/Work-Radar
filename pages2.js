/* ============ Pages: Meetings, Action Items, Reports ============ */
const mtKey = m => m.date + " " + m.start;
const canSeeMeeting = m => m.templateId !== "t4" || m.attendees.includes(me().id) || isAdmin();

/* ---------- Meetings ---------- */
PAGES.meetings = () => {
  const tab = tabOf("meetings","upcoming"), q = fget("meetings","q").toLowerCase(), tpl = fget("meetings","tpl");
  const all = S.meetings.filter(canSeeMeeting).filter(m => (!q || m.title.toLowerCase().includes(q)) && (!tpl || m.templateId === tpl));
  const up = all.filter(m => m.date >= T0).sort((a,b) => mtKey(a).localeCompare(mtKey(b)));
  const past = all.filter(m => m.date < T0).sort((a,b) => mtKey(b).localeCompare(mtKey(a)));
  const row = m => { const t = TEMPLATES.find(x => x.id === m.templateId); return `<li class="item click" tabindex="0" role="button" data-act="openMeeting" data-id="${m.id}"><div class="chip lav" style="min-width:86px;justify-content:center">${esc(relDay(m.date))}</div><div class="grow"><div class="t">${esc(m.title)}</div><div class="tiny muted">${esc(m.start)}–${esc(m.end)} · ${esc(t?t.name:"Custom")} · led by ${esc(P(m.facilitatorId).name)}</div></div>${avatars(m.attendees)}<span class="chip off">${m.agenda.filter(a=>a.done).length}/${m.agenda.length} agenda</span></li>`; };
  let body;
  if(tab === "calendar") body = calendarView(all);
  else if(tab === "mact"){ const mine = S.actions.filter(a => a.source?.type === "meeting" && (isAdmin() || a.ownerId === me().id) && a.status === "Open"); body = mine.length ? `<div class="card ta"><h2 style="font-size:18px">${isAdmin()?"Action items from meetings":"My action items"}</h2><ul class="list">${mine.map(a => `<li class="item"><button class="check" data-act="toggleAction" data-id="${a.id}" role="checkbox" aria-checked="false" aria-label="Complete: ${esc(a.title)}"></button><div class="grow"><div class="t">${esc(a.title)}</div><div class="tiny muted">${esc(first(a.ownerId))} · ${esc(MT(a.source.id)?.title||"")}</div></div>${prioChip(a.priority)}${dueChip(a.due)}</li>`).join("")}</ul></div>` : `<div class="card">${empty("No open action items","Action items assigned to you during meetings will appear here.")}</div>`; }
  else if(tab === "templates") body = `<div class="grid g3">${TEMPLATES.map((t,i) => `<section class="card ${["ta","tb","tc","td"][i%4]}"><header><h2>${esc(t.name)}</h2><span class="chip off right">${t.mins} min</span></header><ol class="small" style="margin:0 0 12px;padding-left:18px">${t.agenda.map(a => `<li>${esc(a)}</li>`).join("")}</ol><button class="btn sm primary" data-act="newMeeting" data-tpl="${t.id}">Use this template</button></section>`).join("")}<section class="card flat"><header><h2>Customize your own</h2></header><p class="small muted">Create a meeting that fits your needs and edit the agenda yourself.</p><button class="btn sm" data-act="newMeeting">Set up</button></section></div>`;
  else { const list = tab === "history" ? past : up; body = list.length ? `<div class="card ta"><ul class="list">${list.map(row).join("")}</ul></div>` : `<div class="card">${empty(tab==="history"?"No past meetings":"No upcoming meetings", "Create a meeting from a template to get an agenda in seconds.", `<button class="btn primary" data-act="newMeeting">New meeting</button>`)}</div>`; }
  return pageHead("Meetings","Plan with an agenda, capture notes, and turn decisions into action items.", `<button class="btn primary" data-act="newMeeting">☷ New meeting</button>`)
    + tabsHtml("meetings",[["upcoming","Upcoming",up.length],["calendar","My calendar"],["history","All agendas",past.length],["templates","Templates"],["mact","Action items"]],"upcoming")
    + (["upcoming","history"].includes(tab) ? `<div class="filters">${search("meetings","Search meetings")}${sel("meetings","tpl","Template",TEMPLATES.map(t => [t.id,t.name]))}</div>` : "") + body;
};
function calendarView(list){
  const now = new Date(); const base = ui.calMonth || (ui.calMonth = {y:now.getFullYear(), m:now.getMonth()});
  const first = new Date(base.y, base.m, 1), startDow = (first.getDay()+6)%7, days = new Date(base.y, base.m+1, 0).getDate();
  const cells = []; for(let i=0;i<startDow;i++) cells.push(null); for(let d=1; d<=days; d++) cells.push(d);
  const key = d => `${base.y}-${String(base.m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
  const sel = ui.calDay || T0, dayList = list.filter(m => m.date === sel).sort((a,b) => a.start.localeCompare(b.start));
  const gev = S.integrations.gcal ? S.calendar : [], dayG = gev.filter(e => e.date === sel).sort((a,b) => (a.start||"").localeCompare(b.start||""));
  return `${S.integrations.gcal ? `<div class="ob" style="margin-bottom:12px;background:var(--tint)"><b>Google Calendar · sample data.</b> Holidays and live sessions below come from a sample calendar, not a live account.</div>` : `<div class="ob" style="margin-bottom:12px"><b>Google Calendar is off.</b> Turn on the sample data in Settings → Integrations. <button class="btn sm" style="margin-left:8px" data-act="integ" data-k="gcal" data-n="Google Calendar">Turn on</button></div>`}<div class="grid g32"><section class="card ta"><header><button class="btn sm" data-act="calNav" data-d="-1" aria-label="Previous month">‹</button><h2 class="grow" style="text-align:center">${first.toLocaleDateString([], {month:"long", year:"numeric"})}</h2><button class="btn sm" data-act="calNav" data-d="1" aria-label="Next month">›</button></header>
    <div class="cal" role="grid">${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d => `<div class="dow" role="columnheader">${d}</div>`).join("")}${cells.map(d => { if(!d) return `<div></div>`; const k = key(d), n = list.filter(m => m.date === k).length + gev.filter(e => e.date === k).length; return `<button class="day ${k===T0?"today":""} ${k===sel?"sel":""}" data-act="calDay" data-k="${k}" aria-label="${k}, ${n} meetings"><span>${d}</span>${n?`<span class="dots">${"●".repeat(Math.min(n,3))}</span>`:""}</button>`; }).join("")}</div></section>
    <section class="card tb"><header><h2>${esc(relDay(sel))}</h2><span class="tiny muted right">${esc(fmtDate(sel))}</span></header>${(dayList.length || dayG.length) ? `<ul class="list">${dayG.map(e => `<li class="item"><div class="grow"><div class="t">${esc(e.title)}</div><div class="tiny muted">${e.allDay ? "All day" : esc(e.start+"–"+e.end)} · Google Calendar (sample)</div></div><span class="chip ${e.kind==="holiday"?"ok":"lav"}">${e.kind==="holiday"?"Holiday":e.kind==="session"?"Session":"Meeting"}</span></li>`).join("")}${dayList.map(m => `<li class="item click" tabindex="0" role="button" data-act="openMeeting" data-id="${m.id}"><div class="grow"><div class="t">${esc(m.title)}</div><div class="tiny muted">${esc(m.start)}–${esc(m.end)} · ${esc(P(m.facilitatorId).name)}</div></div>${avatars(m.attendees)}</li>`).join("")}</ul>` : empty("Nothing scheduled","Pick another day or add a meeting.", `<button class="btn sm" data-act="newMeeting" data-date="${sel}">Add meeting</button>`)}</section></div>`;
}
ACT.calNav = el => { const b = ui.calMonth, d = new Date(b.y, b.m + (+el.dataset.d), 1); ui.calMonth = {y:d.getFullYear(), m:d.getMonth()}; render(); };
ACT.calDay = el => { ui.calDay = el.dataset.k; render(); };

ACT.newMeeting = el => {
  const d0 = el?.dataset || {}, t0 = TEMPLATES.find(t => t.id === d0.tpl) || TEMPLATES[0];
  formModal({title:"New meeting", submit:"Create meeting", wide:true, fields:[
    {name:"title",label:"Title",required:true,full:true,value:d0.tpl ? t0.name : "",placeholder:"e.g. Weekly planning"},
    {name:"templateId",label:"Agenda template",type:"select",options:TEMPLATES.map(t => [t.id,t.name]),value:t0.id},
    {name:"facilitatorId",label:"Facilitator",type:"select",options:personOpts(),value:me().id},
    {name:"date",label:"Date",type:"date",required:true,value:d0.date||dAdd(1)},
    {name:"start",label:"Start",type:"time",required:true,value:"10:00"},
    {name:"end",label:"End",type:"time",required:true,value:"10:30",validate:(v,all) => v <= all.start ? "End must be after the start time." : ""},
    {name:"attendees",label:"Attendees",type:"multi",options:personOpts(),value:[me().id],full:true,required:true},
    {name:"projectId",label:"Related project",type:"select",options:[["","None"],...S.projects.map(p => [p.id,p.name])]},
    {name:"goalId",label:"Related goal",type:"select",options:[["","None"],...S.goals.map(g => [g.id,g.title.slice(0,50)])]}],
    onSubmit:v => { const t = TEMPLATES.find(x => x.id === v.templateId); const att = [...new Set([...v.attendees, v.facilitatorId])];
      const clash = S.meetings.find(m => m.date === v.date && m.attendees.some(a => att.includes(a)) && m.start < v.end && v.start < m.end);
      const m = {id:uid("mt"), title:v.title, templateId:v.templateId, date:v.date, start:v.start, end:v.end, facilitatorId:v.facilitatorId, attendees:att, projectId:v.projectId||null, goalId:v.goalId||null, agenda:t.agenda.map(a => ({id:uid("ag"),title:a,done:false})), notes:t.notes, actionIds:[]};
      S.meetings.push(m); att.forEach(a => notify(a, `${me().name} invited you to “${m.title}” ${relDay(m.date).toLowerCase()}`, "meetings")); log(`scheduled “${m.title}”`, "meetings"); save(); ui.tab.meetings = "upcoming"; render(); toast(clash ? `Meeting created. Heads up: it overlaps with “${clash.title}”.` : "Meeting created with the agenda from the template."); }});
};
ACT.openMeeting = el => {
  const m = MT(el.dataset.id), t = TEMPLATES.find(x => x.id === m.templateId), canEdit = isAdmin() || m.facilitatorId === me().id || m.attendees.includes(me().id), acts = m.actionIds.map(id => S.actions.find(a => a.id === id)).filter(Boolean);
  const draw = () => `<div class="row wrap" style="align-items:flex-start"><div class="grow"><h2 style="margin:0">${esc(m.title)}</h2><div class="small muted">${esc(fmtDate(m.date))} · ${esc(m.start)}–${esc(m.end)} · ${esc(t?t.name:"Custom")}</div></div>${canEdit?`<button class="btn sm danger" id="mdel">Delete</button>`:""}</div>
    <div class="row wrap" style="margin:10px 0"><span class="small muted">Facilitator</span>${pers(m.facilitatorId)}<span class="grow"></span>${avatars(m.attendees)}</div>
    ${m.projectId||m.goalId ? `<div class="small muted" style="margin-bottom:8px">${m.projectId?`Project: <b>${esc(PR(m.projectId).name)}</b> `:""}${m.goalId?`Goal: <b>${esc(G(m.goalId)?.title||"")}</b>`:""}</div>` : ""}
    <div class="grid g2" style="gap:18px"><div><h3>Agenda</h3><ul class="list">${m.agenda.map(a => `<li class="row" style="gap:8px"><label class="row" style="gap:8px;flex:1"><input type="checkbox" data-ag="${a.id}" ${a.done?"checked":""} ${canEdit?"":"disabled"}> <span style="${a.done?"text-decoration:line-through;color:var(--muted)":""}">${esc(a.title)}</span></label></li>`).join("")}</ul>
      ${canEdit ? `<form class="row" id="agf" style="margin-top:8px"><label class="sr" for="agn">New agenda item</label><input id="agn" placeholder="Add agenda item" autocomplete="off"><button class="btn sm" type="submit">Add</button></form>` : ""}</div>
    <div><h3>Notes</h3><label class="sr" for="mnotes">Meeting notes</label><textarea id="mnotes" rows="8" ${canEdit?"":"readonly"}>${esc(m.notes)}</textarea>${canEdit?`<button class="btn sm" id="savenotes" style="margin-top:6px">Save notes</button>`:""}</div></div>
    <div class="sect"><h3>Action items from this meeting</h3>${canEdit?`<button class="btn sm" id="mact">＋ Add action item</button>`:""}</div>
    ${acts.length ? `<ul class="list">${acts.map(a => `<li class="item"><span class="grow">${esc(a.title)}</span>${esc(first(a.ownerId))} ${a.status==="Completed"?'<span class="chip done">◆ Completed</span>':dueChip(a.due)}</li>`).join("")}</ul>` : `<p class="muted small">No action items yet.</p>`}
    <div class="mfoot"><button class="btn" data-close>Close</button></div>`;
  openModal(draw(), {wide:true, label:m.title, onMount:(o, close) => {
    const bind = () => {
      $$("[data-ag]", o).forEach(c => c.onchange = () => { m.agenda.find(a => a.id === c.dataset.ag).done = c.checked; save(); rerender(); });
      const f = $("#agf", o); if(f) f.onsubmit = e => { e.preventDefault(); const v = $("#agn", o).value.trim(); if(!v) return; m.agenda.push({id:uid("ag"),title:v,done:false}); save(); rerender(); };
      const sn = $("#savenotes", o); if(sn) sn.onclick = () => { m.notes = $("#mnotes", o).value; log(`added notes to “${m.title}”`, "meetings"); save(); toast("Notes saved."); };
      const ma = $("#mact", o); if(ma) ma.onclick = () => { m.notes = $("#mnotes", o).value; close(); ACT.newAction({dataset:{src:"meeting:"+m.id, goal:m.goalId||"", project:m.projectId||""}}); };
      const md = $("#mdel", o); if(md) md.onclick = () => { close(); confirmDialog("Delete this meeting?", "The agenda and notes will be removed.", "Delete meeting", () => { S.meetings = S.meetings.filter(x => x.id !== m.id); save(); render(); toast("Meeting deleted."); }); };
    };
    const rerender = () => { const n = $("#mnotes", o) ? $("#mnotes", o).value : m.notes; m.notes = n; $(".modal", o).innerHTML = draw(); $$("[data-close]", o).forEach(b => b.onclick = close); bind(); };
    bind();
  }});
};

/* ---------- Action items ---------- */
PAGES.actions = () => {
  const tab = tabOf("actions","Open"), q = fget("actions","q").toLowerCase(), ow = fget("actions","ow"), pr = fget("actions","pr"), pj = fget("actions","pj"), gl = fget("actions","gl");
  let list = S.actions.filter(a => (!q || a.title.toLowerCase().includes(q)) && (!ow || a.ownerId === ow) && (!pr || a.priority === pr) && (!pj || a.projectId === pj) && (!gl || a.goalId === gl));
  const nOpen = list.filter(a => a.status === "Open").length, nDone = list.filter(a => a.status === "Completed").length;
  if(tab !== "All") list = list.filter(a => a.status === tab);
  const rank = {High:0, Medium:1, Low:2};
  list.sort((a,b) => tab === "Completed" ? (b.completedAt||0)-(a.completedAt||0) : a.due.localeCompare(b.due) || rank[a.priority]-rank[b.priority]);
  const srcText = a => a.source ? (a.source.type === "meeting" ? "From meeting: " + (MT(a.source.id)?.title||"") : a.source.type === "checkin" ? "From a check-in" : "") : "";
  const row = a => `<li class="item"><button class="check ${a.status==="Completed"?"on":""}" data-act="toggleAction" data-id="${a.id}" role="checkbox" aria-checked="${a.status==="Completed"}" aria-label="${a.status==="Completed"?"Reopen":"Complete"}: ${esc(a.title)}">${a.status==="Completed"?"✓":""}</button><div class="grow"><div class="t" style="${a.status==="Completed"?"text-decoration:line-through;color:var(--muted)":""}">${esc(a.title)}</div><div class="tiny muted">${esc(P(a.ownerId)?.name||"")}${a.goalId&&G(a.goalId)?` · Goal: ${esc(G(a.goalId).title.slice(0,38))}`:""}${a.projectId&&PR(a.projectId)?` · ${esc(PR(a.projectId).name)}`:""}${srcText(a)?` · ${esc(srcText(a))}`:""}</div></div>${prioChip(a.priority)}${a.status==="Completed"?`<span class="chip done">◆ Done</span>`:dueChip(a.due)}<button class="btn sm ghost" data-act="editAction" data-id="${a.id}" aria-label="Edit ${esc(a.title)}">Edit</button></li>`;
  return pageHead("Action items","Every follow-up with one clear owner and a due date.", `<button class="btn primary" data-act="newAction">☑ New action item</button>`)
    + tabsHtml("actions",[["Open","Open",nOpen],["Completed","Completed",nDone],["All","All",nOpen+nDone]],"Open")
    + `<div class="filters">${search("actions","Search action items")}${sel("actions","ow","Owner",personOpts())}${sel("actions","pr","Priority",["High","Medium","Low"])}${sel("actions","pj","Project",S.projects.map(p => [p.id,p.name]))}${sel("actions","gl","Goal",S.goals.map(g => [g.id,g.title.slice(0,46)]))}</div>`
    + (list.length ? `<div class="card ta"><ul class="list">${list.map(row).join("")}</ul></div>` : `<div class="card">${empty(tab==="Completed"?"Nothing completed yet":"No open action items", tab==="Completed"?"Finished items will appear here.":"Add an item or clear your filters.", `<button class="btn primary" data-act="newAction">New action item</button>`)}</div>`);
};
function actionFields(a={}){
  return [{name:"title",label:"What needs to happen?",required:true,full:true,value:a.title},
    {name:"ownerId",label:"Owner",type:"select",options:personOpts(),value:a.ownerId||me().id},
    {name:"due",label:"Due date",type:"date",required:true,value:a.due||dAdd(3)},
    {name:"priority",label:"Priority",type:"select",options:["High","Medium","Low"],value:a.priority||"Medium"},
    {name:"goalId",label:"Linked goal",type:"select",options:[["","None"],...S.goals.map(g => [g.id,g.title.slice(0,46)])],value:a.goalId||""},
    {name:"projectId",label:"Linked project",type:"select",options:[["","None"],...S.projects.map(p => [p.id,p.name])],value:a.projectId||"",full:true}];
}
ACT.newAction = el => { const d = el?.dataset || {}; const f = actionFields({title:d.title, goalId:d.goal, projectId:d.project}); formModal({title:"New action item", submit:"Create action item", fields:f, onSubmit:v => {
  const a = {id:uid("a"), title:v.title, ownerId:v.ownerId, due:v.due, priority:v.priority, status:"Open", goalId:v.goalId||null, projectId:v.projectId||null, source:d.src ? {type:d.src.split(":")[0], id:d.src.split(":")[1]} : null, createdAt:Date.now(), completedAt:null, createdBy:me().id};
  S.actions.push(a); if(a.source?.type === "meeting") MT(a.source.id)?.actionIds.push(a.id);
  notify(a.ownerId, `${me().name} assigned you “${a.title}”`, "actions"); log(`assigned “${a.title}” to ${first(a.ownerId)}`, "actions"); save(); render(); toast(`Action item assigned to ${first(a.ownerId)}.`); }}); };
ACT.editAction = el => { const a = S.actions.find(x => x.id === el.dataset.id); formModal({title:"Edit action item", fields:actionFields(a), extra:`<div class="row" style="margin-top:10px"><button type="button" class="btn danger sm" id="dela">Delete</button></div>`, onSubmit:v => { const was = a.ownerId; Object.assign(a, {title:v.title, ownerId:v.ownerId, due:v.due, priority:v.priority, goalId:v.goalId||null, projectId:v.projectId||null}); if(was !== a.ownerId) notify(a.ownerId, `${me().name} reassigned “${a.title}” to you`, "actions"); save(); render(); toast("Action item saved."); }});
  setTimeout(() => { const b = $("#dela"); if(b) b.onclick = () => { $$(".overlay").forEach(o => o.remove()); confirmDialog("Delete this action item?", "This cannot be undone.", "Delete", () => { S.actions = S.actions.filter(x => x.id !== a.id); S.meetings.forEach(m => m.actionIds = m.actionIds.filter(i => i !== a.id)); save(); render(); toast("Action item deleted."); }); }; }, 30); };
ACT.toggleAction = el => { const a = S.actions.find(x => x.id === el.dataset.id); const was = a.status; a.status = was === "Open" ? "Completed" : "Open"; a.completedAt = a.status === "Completed" ? Date.now() : null; if(a.status === "Completed"){ log(`completed “${a.title}”`, "actions"); if(a.createdBy && a.createdBy !== me().id) notify(a.createdBy, `${me().name} completed “${a.title}”`, "actions"); } save(); render(); toast(a.status === "Completed" ? "Marked complete." : "Reopened.", () => { a.status = was; a.completedAt = was==="Completed" ? Date.now() : null; save(); render(); }); };

/* ---------- Reports ---------- */
PAGES.reportsDash = () => {
  const rng_ = +fget("reports","range","30"), tm = fget("reports","tm"), pj = fget("reports","pj"), ow = fget("reports","ow");
  const since = dAdd(-rng_);
  const inTeam = id => !tm || P(id)?.teams?.includes(tm);
  const people = S.people.filter(p => inTeam(p.id) && (!ow || p.id === ow));
  const ids = new Set(people.map(p => p.id));
  const goals = S.goals.filter(g => ids.has(g.ownerId) && (!pj || g.projectId === pj));
  const actionsA = S.actions.filter(a => ids.has(a.ownerId) && (!pj || a.projectId === pj));
  const cis = S.checkins.filter(c => ids.has(c.authorId) && c.date >= since && c.visibility !== "private" || (ids.has(c.authorId) && c.date >= since && c.authorId === me().id));
  // weekly buckets
  const weeks = Math.max(2, Math.min(8, Math.ceil(rng_/7))), buckets = [];
  for(let i = weeks-1; i >= 0; i--){ const from = dAdd(-(i+1)*7+1), to = dAdd(-i*7); const inw = S.checkins.filter(c => ids.has(c.authorId) && c.date >= from && c.date <= to); buckets.push({label:fmtDate(to).replace(/,? \d{4}$/,""), from, to, part:people.length ? Math.round(new Set(inw.map(c => c.authorId)).size/people.length*100) : 0, mood:inw.length ? inw.reduce((a,c) => a+c.mood,0)/inw.length : 0, done:actionsA.filter(a => a.status==="Completed" && a.completedAt && new Date(a.completedAt).toISOString().slice(0,10) >= from && new Date(a.completedAt).toISOString().slice(0,10) <= to).length, opened:actionsA.filter(a => a.createdAt && new Date(a.createdAt).toISOString().slice(0,10) >= from && new Date(a.createdAt).toISOString().slice(0,10) <= to).length}); }
  const gCount = s => goals.filter(g => g.status === s).length;
  const gParts = [["On track","#7BC8A4"],["At risk","#F2B866"],["Blocked","#E58A8A"],["Complete","#8E9BE8"]].map(([l,c]) => ({label:l, color:c, v:gCount(l)}));
  const open = actionsA.filter(a => a.status === "Open"), od = open.filter(a => a.due < T0);
  const doneIn = actionsA.filter(a => a.status === "Completed" && a.completedAt && new Date(a.completedAt).toISOString().slice(0,10) >= since).length;
  const byOwner = people.map(p => ({label:first(p.id), v:open.filter(a => a.ownerId === p.id).length})).filter(x => x.v).sort((a,b) => b.v-a.v).slice(0,8);
  const blockersN = cis.flatMap(c => c.blockers).filter(b => !b.resolved).length, avgMood = cis.length ? cis.reduce((a,c) => a+c.mood,0)/cis.length : 0;
  const moodDist = MOODS.map(([n,e,l]) => ({label:`${e} ${l}`, v:cis.filter(c => c.mood === n).length, color:["#E58A8A","#F2B866","#C9C2F5","#9ED6F0","#7BC8A4"][n-1]}));
  const projRows = S.projects.filter(p => !pj || p.id === pj).map(p => { const ms = p.milestones, done = ms.filter(m => m.done).length; return `<tr><td><b>${esc(p.name)}</b></td><td>${statusChip(p.status)}</td><td style="min-width:120px">${prog(done/ms.length*100, p.status)}</td><td>${done}/${ms.length}</td><td>${p.risks.length}</td><td>${esc(fmtDate(p.due))}</td></tr>`; }).join("");
  const exportCsv = `<button class="btn" data-act="exportCsv">⧉ Export CSV</button>`;
  const noData = !people.length;
  return pageHead("Reports","How the team is doing across goals, check-ins and follow-ups.", exportCsv)
    + `<div class="filters"><label class="sr" for="f_reports_range">Date range</label><select id="f_reports_range" data-f="reports.range">${[[7,"Last 7 days"],[14,"Last 14 days"],[30,"Last 30 days"],[56,"Last 8 weeks"]].map(([v,l]) => `<option value="${v}" ${rng_===v?"selected":""}>${l}</option>`).join("")}</select>${sel("reports","tm","Team",S.teams.map(t => [t.id,t.name]))}${sel("reports","pj","Project",S.projects.map(p => [p.id,p.name]))}${sel("reports","ow","Person",personOpts())}<button class="btn sm ghost" data-act="clearf" data-page="reports">Clear filters</button></div>`
    + (noData ? `<div class="card">${empty("No data for these filters","Try a different team or person.")}</div>` : `
    <div class="grid g4"><div class="card kpi t-dark"><div><b>${open.length}</b><span>open action items</span></div></div><div class="card kpi t-blue"><div><b>${od.length}</b><span>overdue</span></div></div><div class="card kpi"><div><b>${doneIn}</b><span>completed in range</span></div></div><div class="card kpi t-tint"><div><b>${blockersN}</b><span>open blockers</span></div></div></div>
    <div class="grid g2" style="margin-top:16px">
      <section class="card ta"><header><h2>Goal status</h2></header><div class="row wrap" style="gap:18px">${donut(gParts)}<div class="grow">${legend(gParts)}<p class="small muted" style="margin-top:10px">${gCount("At risk")+gCount("Blocked")} of ${goals.length} goals need attention.</p></div></div></section>
      <section class="card tb"><header><h2>Check-in participation</h2></header>${lineChart([{name:"Participation", color:"#3B5BDB", data:buckets.map(b => b.part)}], buckets.map(b => b.label), {max:100})}</section>
      <section class="card tc"><header><h2>Action items opened and completed</h2></header>${stackBars(buckets.map(b => ({label:b.label, opened:b.opened, done:b.done})), ["opened","done"], ["#BFE0F8","#7BC8A4"], ["Opened","Completed"])}${legend([{label:"Opened",color:"#BFE0F8"},{label:"Completed",color:"#7BC8A4"}])}</section>
      <section class="card td"><header><h2>Open work by owner</h2></header>${byOwner.length ? barsH(byOwner, {color:"#8E9BE8"}) : empty("Nothing open","No open items for these filters.")}</section>
      <section class="card ta"><header><h2>Team mood</h2><span class="chip off right">avg ${avgMood?avgMood.toFixed(1):"-"} / 5</span></header>${cis.length ? `<div class="row wrap" style="gap:18px">${donut(moodDist.filter(x => x.v))}<div class="grow">${legend(moodDist)}</div></div>` : empty("No check-ins in this range","Share a check-in to start the trend.")}</section>
      <section class="card tb"><header><h2>Mood trend</h2></header>${lineChart([{name:"Mood", color:"#E0894F", data:buckets.map(b => b.mood)}], buckets.map(b => b.label), {max:5, unit:""})}</section>
    </div>
    <section class="card tc" style="margin-top:16px"><header><h2>Project health</h2></header><div class="tblwrap"><table class="t"><thead><tr><th>Project</th><th>Status</th><th>Milestones</th><th>Done</th><th>Risks</th><th>Due</th></tr></thead><tbody>${projRows || `<tr><td colspan="6">No projects.</td></tr>`}</tbody></table></div></section>`);
};
ACT.clearf = el => { ui.f[el.dataset.page] = {}; render(); };
ACT.exportCsv = () => {
  const rows = [["Title","Owner","Due","Priority","Status","Goal","Project"], ...S.actions.map(a => [a.title, P(a.ownerId)?.name||"", a.due, a.priority, a.status, G(a.goalId)?.title||"", PR(a.projectId)?.name||""])];
  const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g,'""')}"`).join(",")).join("\n");
  openModal(`<h2>Export action items</h2><p class="small muted">Copy this CSV and paste it into a spreadsheet.</p><label class="sr" for="csvt">CSV</label><textarea id="csvt" rows="10" readonly style="font-family:monospace;font-size:12px">${esc(csv)}</textarea><div class="mfoot"><button class="btn" data-close>Close</button><button class="btn primary" id="csvc">Copy CSV</button></div>`, {wide:true, label:"Export", onMount:o => $("#csvc", o).onclick = async () => { try { await navigator.clipboard.writeText(csv); toast("CSV copied."); } catch(e){ $("#csvt", o).select(); toast("Press Ctrl+C to copy."); } }});
};

const REPORT_LIB = [
  ["retro","Retrospective","Gather what you need for a team or project retro: wins, learnings and blockers.",["MILESTONE","LEARNING","BLOCKED"],"ta"],
  ["help","Who needs help?","See who is asking for help or blocked, and how you might unblock them.",["BLOCKED","HELP"],"tb"],
  ["focus","Weekly focus report","Quickly see what everyone is planning to work on this week.",["FOCUS"],"tc"],
  ["kudos","Celebrations and kudos","See what your team is happy about and who is being thanked.",["CELEBRATE","KUDOS"],"td"],
  ["talk","Feedback and discussion","See check-ins that have comments and need a reply.",["DISCUSS"],"ta"],
  ["progress","Reflect on progress","See the latest goal and project updates from everyone.",["PROGRESS"],"tb"],
  ["care","Self care","See how the team is feeling and what steps can prevent burnout.",["MOOD"],"tc"]
];
const reportsLibrary = () => `<section class="card hero t-dark"><div class="row wrap"><div class="grow"><h2 style="font-size:22px;margin:0 0 6px">Generate reports from your team's activity</h2><p class="muted" style="margin:0 0 12px">As your team uses WorkRadar, reports help you spot trends, reflect, and gather data over a period of time.</p><button class="btn primary" data-act="tab" data-page="reports" data-id="dash">▤ Open the dashboard</button></div></div></section>
  <div class="grid g3" style="margin-top:16px">${REPORT_LIB.map(r => `<section class="card ${r[4]}"><h3 style="font-size:16.5px">${esc(r[1])}</h3><p class="small muted">${esc(r[2])}</p><div class="row wrap" style="gap:6px;margin-bottom:12px">${r[3].map(t => `<span class="chip lav">⚑ ${t}</span>`).join("")}</div><button class="btn sm" data-act="runReport" data-id="${r[0]}">Run this report</button></section>`).join("")}</div>`;
PAGES.reports = () => tabOf("reports","lib") === "dash" ? PAGES.reportsDash().replace(/(<div class="filters">)/, tabsHtml("reports",[["lib","Report library"],["dash","Dashboard"]],"lib")+"$1") : pageHead("Reports","Filter and analyse team data for deeper insight.") + tabsHtml("reports",[["lib","Report library"],["dash","Dashboard"]],"lib") + reportsLibrary();
ACT.runReport = el => {
  const id = el.dataset.id, r = REPORT_LIB.find(x => x[0] === id), since = dAdd(-14), cis = S.checkins.filter(c => visibleCheckin(c) && c.date >= since).sort((a,b) => b.date.localeCompare(a.date));
  let rows = [];
  const li = (who, text, meta) => `<li class="item">${avatar(who,"sm")}<div class="grow"><div class="t">${esc(text)}</div><div class="tiny muted">${esc(P(who)?.name||"")}${meta?" · "+esc(meta):""}</div></div></li>`;
  if(id === "retro"){ rows = [["Milestones and completed goals", [...S.projects.flatMap(p => p.milestones.filter(m => m.done).map(m => li(p.ownerId, m.title, p.name))), ...S.goals.filter(g => g.status==="Complete").map(g => li(g.ownerId, g.title, "Goal complete"))]], ["Learnings from check-ins", cis.flatMap(c => c.completed.map(t => li(c.authorId, t, relDay(c.date)))).slice(0,8)], ["Blocked", cis.flatMap(c => c.blockers.filter(b => !b.resolved).map(b => li(c.authorId, b.text, relDay(c.date))))]]; }
  if(id === "help"){ rows = [["Asking for help", cis.filter(c => c.help).map(c => li(c.authorId, c.help, relDay(c.date)))], ["Open blockers", cis.flatMap(c => c.blockers.filter(b => !b.resolved).map(b => li(c.authorId, b.text, relDay(c.date))))]]; }
  if(id === "focus"){ const wk = dAdd(-7); const seenP = {}; rows = [["Planned this week", cis.filter(c => c.date >= wk).flatMap(c => seenP[c.authorId] ? [] : (seenP[c.authorId] = 1, c.priorities.map(t => li(c.authorId, t, relDay(c.date)))))]]; }
  if(id === "kudos"){ rows = [["Last 30 days", S.kudos.filter(k => k.at >= Date.now()-30*864e5).sort((a,b) => b.at-a.at).map(k => li(k.from, `${k.msg}`, `to ${P(k.to)?.name} · ${k.value}`))]]; }
  if(id === "talk"){ rows = [["Check-ins with comments", cis.filter(c => c.comments.length).map(c => li(c.authorId, c.priorities[0]||"Check-in", `${c.comments.length} comments`))]]; }
  if(id === "progress"){ rows = [["Goal updates", S.goals.flatMap(g => g.updates.filter(u => u.at >= Date.now()-14*864e5).map(u => li(u.by, u.note, g.title)))], ["Project updates", S.projects.flatMap(p => p.updates.filter(u => u.at >= Date.now()-14*864e5).map(u => li(u.by, u.text, p.name)))]]; }
  if(id === "care"){ rows = [["Mood by person (14 days)", S.people.map(p => { const c = cis.filter(x => x.authorId === p.id); if(!c.length) return ""; const avg = c.reduce((a,x) => a+x.mood,0)/c.length; return li(p.id, `Average ${avg.toFixed(1)} / 5 over ${c.length} check-in${c.length>1?"s":""}`, avg < 3 ? "Worth a check-in" : "Doing fine"); })]]; }
  openModal(`<h2>${esc(r[1])}</h2><p class="small muted">Last 14 days. Check-ins marked private are left out.</p>${rows.map(([t,l]) => `<h3 style="margin-top:12px">${esc(t)}</h3>${l.filter(Boolean).length ? `<ul class="list">${l.filter(Boolean).join("")}</ul>` : `<p class="muted small">Nothing to show yet.</p>`}`).join("")}<div class="mfoot"><button class="btn" data-close>Close</button></div>`, {wide:true, label:r[1]});
};
