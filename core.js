/* ============ State, auth helpers, UI kit ============ */
let S = null;                          // all workspace data
let session = null;                    // {accountId}
const ui = {tab:{}, f:{}, calMonth:null, calDay:null, open:{}};
const NAV = [
  ["home","Home","⌂"],["checkins","Check-ins","✎"],["goals","Goals","◎"],["meetings","Meetings","☷"],["actions","Action Items","☑"],
  ["reports","Reports","▤"],["team","Team Directory","☺"],["projects","Projects","▣"],["recognition","Recognition","★"],["settings","Settings","⚙"]
];
const save = () => store.set("wr2_state", S);
const P = id => S.people.find(p => p.id === id);
const PR = id => S.projects.find(p => p.id === id);
const G = id => S.goals.find(g => g.id === id);
const TM = id => S.teams.find(t => t.id === id);
const MT = id => S.meetings.find(m => m.id === id);
const account = () => session && S.accounts.find(a => a.id === session.accountId);
const me = () => { const a = account(); return a ? P(a.personId) : null; };
const isAdmin = () => { const a = account(); return !!a && a.perm === "admin"; };
const first = id => (P(id) ? P(id).name.split(" ")[0] : "Someone");
const initials = n => n.split(" ").map(x => x[0]).slice(0,2).join("");
const avatar = (id, cls="") => { const p = P(id); return p ? `<span class="avatar ${cls}" style="background:${p.color}" title="${esc(p.name)}" aria-label="${esc(p.name)}">${esc(initials(p.name))}</span>` : ""; };
const avatars = ids => `<span class="avs">${ids.slice(0,5).map(i => avatar(i,"sm")).join("")}${ids.length>5?`<span class="avatar sm" style="background:var(--stone2)">+${ids.length-5}</span>`:""}</span>`;
const pers = id => `<span class="row" style="gap:8px">${avatar(id,"sm")}<span>${esc(P(id)?.name || "Unassigned")}</span></span>`;

function log(text, link, byId){ S.activity.unshift({id:uid("ac"), at:Date.now(), by:byId || me().id, text, link}); S.activity = S.activity.slice(0,80); }
function notify(userId, text, link){ if(!userId || (me() && userId === me().id)) return; S.notifications.unshift({id:uid("n"), userId, text, link, at:Date.now(), read:false}); }

/* ---------- small components ---------- */
const STATUS = {"On track":["ok","✓"],"At risk":["warn","▲"],"Blocked":["bad","⛔"],"Complete":["done","◆"]};
const statusChip = s => { const [c,i] = STATUS[s] || ["off","●"]; return `<span class="chip ${c}"><span aria-hidden="true">${i}</span>${esc(s)}</span>`; };
const PRIO = {High:["bad","▲"],Medium:["warn","●"],Low:["off","▽"]};
const prioChip = p => { const [c,i] = PRIO[p] || ["off","●"]; return `<span class="chip ${c}"><span aria-hidden="true">${i}</span>${esc(p)}</span>`; };
const availChip = a => `<span class="chip ${a==="Available"?"ok":a==="Out of office"?"off":a==="Focus time"?"lav":"warn"}"><span aria-hidden="true">${a==="Available"?"●":a==="Out of office"?"✕":a==="Focus time"?"◐":"◔"}</span>${esc(a)}</span>`;
const dueChip = (due, done) => { if(!due) return ""; const n = diffDays(due, T0); const late = !done && n < 0; return `<span class="chip ${late?"bad":n<=2&&!done?"warn":"off"}">${late?"⏰ Overdue · ":"📅 "}${esc(fmtDate(due))}</span>`; };
const prog = (pct, st) => `<div class="prog ${({"On track":"ok","At risk":"warn","Blocked":"bad","Complete":"done"})[st]||""}" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress ${Math.round(pct)} percent"><i style="width:${Math.max(2,Math.min(100,pct))}%"></i></div>`;
const empty = (title, text, btn="") => `<div class="empty"><div class="ill" aria-hidden="true"></div><h3>${esc(title)}</h3><p>${esc(text)}</p>${btn}</div>`;
const divider = () => `<div class="contour-div" aria-hidden="true"></div>`;
const hlText = (t, q) => { const s = esc(t); if(!q) return s; const re = new RegExp("(" + q.trim().split(/\s+/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|") + ")", "gi"); return s.replace(re, "<mark>$1</mark>"); };
function goalProgress(g){
  const kids = S.goals.filter(x => x.parentId === g.id);
  if(g.metric){ const {start, current, target} = g.metric; if(target === start) return 100; return Math.max(0, Math.min(100, (current-start)/(target-start)*100)); }
  if(kids.length) return kids.reduce((a,k) => a + goalProgress(k), 0) / kids.length;
  return g.status === "Complete" ? 100 : 0;
}
const metricText = g => g.metric ? (g.metric.unit==="%" ? `${g.metric.current}% of ${g.metric.target}%` : `${g.metric.current} of ${g.metric.target} ${g.metric.unit}`) : (S.goals.some(x => x.parentId === g.id) ? `${S.goals.filter(x => x.parentId===g.id).length} sub-goals` : "No metric yet");

/* ---------- toast + modal + forms ---------- */
function toast(msg, undo){
  const el = document.createElement("div"); el.className = "toast";
  el.innerHTML = `<span>${esc(msg)}</span>${undo?`<button type="button">Undo</button>`:""}`;
  if(undo) $("button", el).onclick = () => { undo(); el.remove(); };
  $("#toasts").appendChild(el); setTimeout(() => el.remove(), 6000);
}
let modalStack = [];
function openModal(html, {wide=false, onMount, label="Dialog"}={}){
  const opener = document.activeElement;
  const o = document.createElement("div"); o.className = "overlay";
  o.innerHTML = `<div class="modal ${wide?"wide":""}" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`;
  const close = () => { o.remove(); modalStack = modalStack.filter(x => x !== close); document.removeEventListener("keydown", onKey); if(opener && opener.focus && document.contains(opener)) opener.focus(); };
  const onKey = e => { if(e.key === "Escape" && modalStack[modalStack.length-1] === close) close(); };
  document.addEventListener("keydown", onKey); modalStack.push(close);
  o.addEventListener("mousedown", e => { if(e.target === o) close(); });
  document.body.appendChild(o);
  $$("[data-close]", o).forEach(b => b.addEventListener("click", close));
  onMount && onMount(o, close);
  const f = $("input:not([type=hidden]),select,textarea,button", $(".modal", o)); f && f.focus();
  return close;
}
function fieldHtml(f){
  const id = "ff_" + f.name, v = f.value ?? "";
  const hint = f.hint ? `<span class="hint">${esc(f.hint)}</span>` : "";
  const err = `<span class="err" id="${id}_e" role="alert"></span>`;
  const label = txt => `<span>${esc(f.label)}${f.required?" *":""}</span>`;
  let ctl = "";
  if(f.type === "textarea") ctl = `<textarea id="${id}" name="${f.name}" rows="${f.rows||3}" ${f.placeholder?`placeholder="${esc(f.placeholder)}"`:""}>${esc(v)}</textarea>`;
  else if(f.type === "select") ctl = `<select id="${id}" name="${f.name}">${(f.options||[]).map(o => { const [val,lab] = Array.isArray(o) ? o : [o,o]; return `<option value="${esc(val)}" ${String(val)===String(v)?"selected":""}>${esc(lab)}</option>`; }).join("")}</select>`;
  else if(f.type === "multi") ctl = `<div class="checks" role="group" aria-label="${esc(f.label)}">${(f.options||[]).map(([val,lab]) => `<label><input type="checkbox" name="${f.name}" value="${esc(val)}" ${(v||[]).includes(val)?"checked":""}>${esc(lab)}</label>`).join("")}</div>`;
  else if(f.type === "radio") ctl = `<div class="checks" role="radiogroup" aria-label="${esc(f.label)}">${(f.options||[]).map(([val,lab]) => `<label><input type="radio" name="${f.name}" value="${esc(val)}" ${String(val)===String(v)?"checked":""}>${esc(lab)}</label>`).join("")}</div>`;
  else if(f.type === "mood") ctl = `<div class="mood" role="radiogroup" aria-label="Mood">${MOODS.map(([n,e,l]) => `<label><input class="sr" type="radio" name="${f.name}" value="${n}" ${+v===n?"checked":""}><span class="em" aria-hidden="true">${e}</span><span>${l}</span></label>`).join("")}</div>`;
  else ctl = `<input id="${id}" name="${f.name}" type="${f.type||"text"}" value="${esc(v)}" ${f.placeholder?`placeholder="${esc(f.placeholder)}"`:""} ${f.min!==undefined?`min="${f.min}"`:""} ${f.step?`step="${f.step}"`:""} ${f.type==="password"?'autocomplete="new-password"':""}>`;
  return `<label class="f ${f.full?"full":""}" ${["multi","radio","mood"].includes(f.type)?'for=""':`for="${id}"`}>${label()}${ctl}${hint}${err}</label>`;
}
function formValues(root, fields){
  const out = {};
  fields.forEach(f => {
    if(f.type === "multi") out[f.name] = $$(`[name="${f.name}"]:checked`, root).map(x => x.value);
    else if(f.type === "radio" || f.type === "mood") { const c = $(`[name="${f.name}"]:checked`, root); out[f.name] = c ? c.value : ""; }
    else { const el = $(`[name="${f.name}"]`, root); out[f.name] = el ? el.value.trim() : ""; }
  });
  return out;
}
function formModal({title, fields, submit="Save", intro="", wide=false, onSubmit, extra=""}){
  return openModal(`<h2>${esc(title)}</h2>${intro?`<p class="muted small" style="margin-top:-6px">${intro}</p>`:""}<form novalidate><div class="fgrid">${fields.map(fieldHtml).join("")}</div>${extra}<div class="mfoot"><button type="button" class="btn" data-close>Cancel</button><button type="submit" class="btn primary">${esc(submit)}</button></div></form>`,
    {wide, label:title, onMount:(o, close) => {
      $("form", o).addEventListener("submit", e => {
        e.preventDefault();
        const vals = formValues(o, fields); let bad = null;
        fields.forEach(f => { const el = $("#ff_"+f.name+"_e", o); if(el) el.textContent = ""; });
        for(const f of fields){ if(f.required && (!vals[f.name] || (Array.isArray(vals[f.name]) && !vals[f.name].length))){ const el = $("#ff_"+f.name+"_e", o); if(el) el.textContent = `${f.label} is required.`; bad = bad || f; }
          if(f.validate){ const m = f.validate(vals[f.name], vals); if(m){ const el = $("#ff_"+f.name+"_e", o); if(el) el.textContent = m; bad = bad || f; } } }
        if(bad){ const el = $("[name="+bad.name+"]", o); el && el.focus(); return; }
        if(onSubmit(vals, close) !== false) close();
      });
    }});
}
function confirmDialog(title, text, okLabel, onOk, danger=true){
  openModal(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="mfoot"><button class="btn" data-close>Cancel</button><button class="btn ${danger?"danger":"primary"}" id="okbtn">${esc(okLabel)}</button></div>`,
    {label:title, onMount:(o, close) => $("#okbtn", o).onclick = () => { close(); onOk(); }});
}
const adminOnly = () => { toast("Only workspace admins can do this."); return false; };

/* ---------- tabs + filter binding ---------- */
const tabOf = (page, def) => ui.tab[page] || def;
const tabsHtml = (page, items, def) => `<div class="tabs" role="tablist">${items.map(([id,label,n]) => `<button role="tab" aria-selected="${tabOf(page,def)===id}" data-act="tab" data-page="${page}" data-id="${id}">${esc(label)}${n!==undefined?`<span class="n">${n}</span>`:""}</button>`).join("")}</div>`;
const fget = (page, k, d="") => (ui.f[page] && ui.f[page][k] !== undefined) ? ui.f[page][k] : d;
const sel = (page, k, label, options, all="All") => `<label class="sr" for="f_${page}_${k}">${esc(label)}</label><select id="f_${page}_${k}" data-f="${page}.${k}"><option value="">${esc(all)} ${esc(label.toLowerCase())}</option>${options.map(o => { const [v,l] = Array.isArray(o) ? o : [o,o]; return `<option value="${esc(v)}" ${String(fget(page,k))===String(v)?"selected":""}>${esc(l)}</option>`; }).join("")}</select>`;
const search = (page, ph) => `<label class="sr" for="f_${page}_q">${esc(ph)}</label><input type="search" id="f_${page}_q" data-f="${page}.q" value="${esc(fget(page,"q"))}" placeholder="${esc(ph)}">`;
const personOpts = () => S.people.map(p => [p.id, p.name]);

/* ---------- charts (SVG, no libraries) ---------- */
function barsH(rows, {max, color="#7C8DEB", w=520, row=30, fmt=v=>v}={}){
  max = max || Math.max(1, ...rows.map(r => r.v));
  const h = rows.length*row + 6, lw = 120;
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Bar chart">${rows.map((r,i) => `<text x="0" y="${i*row+19}" font-size="13" fill="#1E293B">${esc(r.label)}</text><rect x="${lw}" y="${i*row+6}" width="${w-lw-40}" height="14" rx="7" fill="#EFEBE3"/><rect x="${lw}" y="${i*row+6}" width="${Math.max(4,(w-lw-40)*r.v/max)}" height="14" rx="7" fill="${r.color||color}"/><text x="${w-34}" y="${i*row+19}" font-size="13" font-weight="700" fill="#1E293B">${fmt(r.v)}</text>`).join("")}</svg>`;
}
function lineChart(series, labels, {w=560, h=190, max=100, unit="%"}={}){
  const pl = 34, pr = 26, pt = 12, pb = 28, W = w-pl-pr, H = h-pt-pb;
  const x = i => pl + (labels.length<2 ? 0 : W*i/(labels.length-1)), y = v => pt + H - H*Math.min(v,max)/max;
  const grid = [0,.5,1].map(f => `<line x1="${pl}" x2="${w-pr}" y1="${pt+H-H*f}" y2="${pt+H-H*f}" stroke="#E7E2D9"/><text x="2" y="${pt+H-H*f+4}" font-size="11" fill="#5B6678">${Math.round(max*f)}${unit}</text>`).join("");
  const lines = series.map(s => `<polyline fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round" points="${s.data.map((v,i) => `${x(i)},${y(v)}`).join(" ")}"/>${s.data.map((v,i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="${s.color}"><title>${esc(s.name)} ${esc(labels[i])}: ${Math.round(v*10)/10}${unit}</title></circle>`).join("")}`).join("");
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Line chart">${grid}${lines}${labels.map((l,i) => `<text x="${x(i)}" y="${h-8}" font-size="11" fill="#5B6678" text-anchor="middle">${esc(l)}</text>`).join("")}</svg>`;
}
function stackBars(data, keys, colors, labels, {w=560,h=190}={}){
  const pl = 28, pb = 26, pt = 10, W = w-pl-8, H = h-pt-pb, max = Math.max(1, ...data.map(d => keys.reduce((a,k) => a+d[k], 0)));
  const bw = Math.min(46, W/data.length - 10);
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Stacked bar chart">${data.map((d,i) => { let y0 = pt+H; const x = pl + (W/data.length)*i + (W/data.length-bw)/2;
    return keys.map((k,ki) => { const hh = H*d[k]/max; y0 -= hh; return `<rect x="${x}" y="${y0}" width="${bw}" height="${hh}" fill="${colors[ki]}" rx="3"><title>${esc(labels[ki])}: ${d[k]}</title></rect>`; }).join("") + `<text x="${x+bw/2}" y="${h-8}" font-size="11" text-anchor="middle" fill="#5B6678">${esc(d.label)}</text>`; }).join("")}<text x="2" y="${pt+8}" font-size="11" fill="#5B6678">${max}</text></svg>`;
}
function donut(parts, {size=150}={}){
  const total = parts.reduce((a,p) => a+p.v, 0) || 1, R = 54, C = 2*Math.PI*R; let off = 0;
  return `<svg viewBox="0 0 150 150" width="${size}" height="${size}" role="img" aria-label="Donut chart"><circle cx="75" cy="75" r="${R}" fill="none" stroke="#EFEBE3" stroke-width="20"/>${parts.map(p => { const len = C*p.v/total; const s = `<circle cx="75" cy="75" r="${R}" fill="none" stroke="${p.color}" stroke-width="20" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-off}" transform="rotate(-90 75 75)"><title>${esc(p.label)}: ${p.v}</title></circle>`; off += len; return s; }).join("")}<text x="75" y="81" text-anchor="middle" font-size="24" font-weight="800" fill="#1E293B">${total}</text></svg>`;
}
const legend = items => `<div class="legend">${items.map(i => `<span><i style="background:${i.color}"></i>${esc(i.label)}${i.v!==undefined?` (${i.v})`:""}</span>`).join("")}</div>`;
