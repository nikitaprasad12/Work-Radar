/* ============ Core helpers + sample data ============ */
const mem = {};
const store = {
  get(k, d){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch(e){ return k in mem ? mem[k] : d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){ mem[k] = v; } },
  del(k){ try { localStorage.removeItem(k); } catch(e){} delete mem[k]; }
};
const $ = (s, e=document) => e.querySelector(s);
const $$ = (s, e=document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = p => p + Math.random().toString(36).slice(2, 8);
const TODAY = new Date(); TODAY.setHours(0,0,0,0);
const iso = d => { const x = new Date(d); return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0"); };
const dAdd = n => { const d = new Date(TODAY); d.setDate(d.getDate()+n); return iso(d); };
const parseD = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
const diffDays = (a, b) => Math.round((parseD(a) - parseD(b)) / 864e5);
const T0 = iso(TODAY);
const fmtDate = (s, o) => parseD(s).toLocaleDateString([], o || {day:"numeric", month:"short"});
const relDay = s => { const n = diffDays(s, T0); return n===0 ? "Today" : n===1 ? "Tomorrow" : n===-1 ? "Yesterday" : n<0 ? `${-n} days ago` : `In ${n} days`; };
const timeAgo = ts => { const m = Math.round((Date.now()-ts)/60000); if(m<1) return "just now"; if(m<60) return m+" min ago"; const h = Math.round(m/60); if(h<24) return h+" h ago"; const d = Math.round(h/24); return d===1 ? "yesterday" : d+" days ago"; };
const AGO = (days, hours=0) => Date.now() - days*864e5 - hours*36e5;

const ROLES = {
  "Team Lead": "Sets team priorities, facilitates planning and reviews, resolves escalations, coaches associates, and monitors team health.",
  "Project Manager": "Maintains project plans, milestones, dependencies, and delivery status.",
  "Product Manager": "Defines product priorities, maintains the roadmap, and connects user needs to team goals.",
  "UX/UI Designer": "Researches user needs, creates flows and prototypes, and documents design decisions.",
  "Frontend Developer": "Builds accessible interface components and connects them to product data.",
  "Backend Developer": "Owns APIs, services, data models, and system reliability.",
  "QA Engineer": "Plans testing, tracks defects, and confirms release readiness.",
  "Data Analyst": "Defines metrics, prepares reports, and highlights trends.",
  "Marketing Associate": "Coordinates campaigns, content, launch plans, and performance tracking.",
  "Customer Success Associate": "Gathers customer feedback, manages follow-ups, and flags recurring issues.",
  "Operations Associate": "Improves team processes, maintains documentation, and coordinates logistics.",
  "People & Culture Associate": "Supports onboarding, recognition, well-being, and team rituals."
};
const AVAIL = ["Available","In a meeting","Focus time","Out of office"];
const VALUES = ["Helpful work","Collaboration","Customer first","Ownership","Craft","Milestone"];
const MOODS = [[1,"😟","Struggling"],[2,"😕","Low"],[3,"😐","Okay"],[4,"🙂","Good"],[5,"😄","Great"]];
const PALETTE = ["#C9C2F5","#BFE0F8","#CDEEDD","#FBD9C2","#E7D3F5","#F9E3A8","#BDE8E4","#F7C9D4"];

const TEMPLATES = [
  {id:"t1", name:"Weekly planning", mins:60, agenda:["Review last week's goals","Top priorities this week","Risks and blockers","Who needs help?","Confirm owners and action items"], notes:"Decisions:\n\nPriorities this week:\n"},
  {id:"t2", name:"Daily stand-up", mins:15, agenda:["Yesterday","Today","Blockers"], notes:"Quick notes:\n"},
  {id:"t3", name:"Project review", mins:45, agenda:["Status and milestones","Risks and dependencies","Decisions needed","Next steps"], notes:"Status:\n\nDecisions:\n"},
  {id:"t4", name:"One-to-one", mins:30, agenda:["How are you doing?","Wins since last time","Challenges and support","Growth and feedback","Follow-ups"], notes:"Private notes:\n"},
  {id:"t5", name:"Retrospective", mins:60, agenda:["What went well","What could be better","Ideas to try","Pick actions"], notes:"Went well:\n\nTo improve:\n\nTry next:\n"},
  {id:"t6", name:"Cross-functional sync", mins:30, agenda:["Updates by function","Dependencies","Decisions","Next steps"], notes:"Updates:\n\nDependencies:\n"}
];

/* Sample data modelled on the user's Google Calendar and Slack screenshots (no real connection). Senders are generic roles, not real people. */
function SAMPLE_CAL(){
  const y = TODAY.getFullYear();
  return [
    {id:"ge1", title:"Hazrat Ali's Birthday", date:`${y}-12-23`, allDay:true, kind:"holiday"},
    {id:"ge2", title:"Christmas Eve", date:`${y}-12-24`, allDay:true, kind:"holiday"},
    {id:"ge3", title:"Christmas", date:`${y}-12-25`, allDay:true, kind:"holiday"},
    {id:"ge4", title:"New Year's Day", date:`${y+1}-01-01`, allDay:true, kind:"holiday"},
    {id:"ge5", title:"Capstone Q&A (Zoom)", date:dAdd(1), start:"19:00", end:"20:00", allDay:false, kind:"session"},
    {id:"ge6", title:"Live session: Product case practice", date:dAdd(3), start:"20:00", end:"21:30", allDay:false, kind:"session"},
    {id:"ge7", title:"Mentor 1:1", date:dAdd(5), start:"11:30", end:"12:00", allDay:false, kind:"meeting"}
  ];
}
function SAMPLE_SLACK(){
  return {
    workspace:"Team Workspace",
    catchUp:16, threads:2, huddles:0, todos:0,
    dms:[{id:"d1", from:"Mentor (sample)", unread:2, text:"Can you share your draft before tomorrow's session?"}],
    channels:[
      {id:"s1", name:"pml-announcements-c42", private:true, unread:9, members:175, messages:[
        {id:"m1", by:"Programs team", at:"Yesterday 7:55 PM", text:"Hey folks, we're starting the session in 5 mins. Get ready to join us! Joining link in the pinned post. @channel"},
        {id:"m2", by:"Programs team", at:"Yesterday 8:00 PM", text:"Here we go! Session is live. Joining link below. @channel"},
        {id:"m3", by:"Programs team", at:"Today 9:55 AM", text:"Hey folks, we're starting the session in 5 mins. Get ready to join us! @channel"}]},
      {id:"s2", name:"pml-announcements-c43", private:true, unread:9, members:160, messages:[
        {id:"m4", by:"Programs team", at:"Today 9:30 AM", text:"Reminder: submit your case assignment before the deadline. @channel"}]},
      {id:"s3", name:"lounge", private:false, unread:9, members:900, messages:[
        {id:"m5", by:"Community member", at:"Today 8:10 AM", text:"Anyone up for a mock interview swap this weekend?"}]},
      {id:"s4", name:"announcements", private:false, unread:9, members:900, messages:[
        {id:"m6", by:"Programs team", at:"Yesterday 6:00 PM", text:"New live session added to the calendar. Check the schedule. @channel"}]},
      {id:"s5", name:"pmlc43-g4-archit", private:true, unread:9, members:8, messages:[
        {id:"m7", by:"Group mentor", at:"Today 10:05 AM", text:"Group 4: please post your problem statement and funnel breakdown here."}]},
      {id:"s6", name:"product-builder-prompts", private:false, unread:4, members:420, messages:[
        {id:"m8", by:"Community member", at:"Today 7:45 AM", text:"Sharing a prompt that turns raw notes into a PRD outline."}]},
      {id:"s7", name:"help", private:false, unread:0, members:900, messages:[
        {id:"m9", by:"Support", at:"Yesterday 4:20 PM", text:"Recordings are uploaded within 2 hours of each live session."}]}
    ]
  };
}
function seedState(){
  const r = rng(2026);
  const person = (id, name, role, mgr, av, email, joinedDays, skills, bio, teams) => ({id, name, role, title:role, responsibilities:[ROLES[role]], managerId:mgr, availability:av, email, joined:dAdd(-joinedDays), skills, bio, teams, color:PALETTE[(+id.slice(1)) % PALETTE.length]});
  const people = [
    person("p1","Nikita Prasad","Team Lead",null,"Available","nikita@workradar.demo",900,["Planning","Coaching","Escalations"],"Leads the team and the workspace. Loves clear priorities and calm retros.",["tm1","tm2","tm3"]),
    person("p2","Aarav Mehta","Project Manager","p1","In a meeting","aarav@workradar.demo",700,["Delivery","Risk management"],"Keeps plans honest and dependencies visible.",["tm1"]),
    person("p3","Priya Nair","Product Manager","p1","Available","priya@workradar.demo",650,["Roadmap","Discovery"],"Connects customer problems to team goals.",["tm1","tm2","tm3"]),
    person("p4","Ishaan Kapoor","UX/UI Designer","p3","Focus time","ishaan@workradar.demo",500,["Prototyping","Research"],"Designs flows that feel obvious.",["tm1","tm3"]),
    person("p5","Sneha Rao","Frontend Developer","p2","Available","sneha@workradar.demo",420,["Accessibility","Performance"],"Builds fast, accessible interfaces.",["tm1"]),
    person("p6","Rohan Das","Backend Developer","p2","Available","rohan@workradar.demo",610,["APIs","Reliability"],"Owns services and the data model.",["tm1","tm2"]),
    person("p7","Meera Iyer","QA Engineer","p2","Out of office","meera@workradar.demo",380,["Test planning","Accessibility testing"],"Finds the bugs before customers do.",["tm1"]),
    person("p8","Kabir Shah","Data Analyst","p1","Available","kabir@workradar.demo",300,["Metrics","SQL"],"Turns product data into decisions.",["tm2"]),
    person("p9","Ananya Sen","Marketing Associate","p1","In a meeting","ananya@workradar.demo",260,["Campaigns","Content"],"Tells the product story.",["tm3"]),
    person("p10","Dev Malhotra","Customer Success Associate","p1","Available","dev@workradar.demo",340,["Customer calls","Feedback synthesis"],"Voice of the customer.",["tm2","tm3"]),
    person("p11","Tanvi Joshi","Operations Associate","p1","Available","tanvi@workradar.demo",450,["Process design","Documentation"],"Makes the team's everyday work smoother.",["tm3"]),
    person("p12","Zoya Khan","People & Culture Associate","p1","Focus time","zoya@workradar.demo",200,["Onboarding","Team rituals"],"Looks after how the team feels about work.",["tm3"])
  ];
  const teams = [
    {id:"tm1", name:"Mobile App 2.0 squad", desc:"Builds and ships the new mobile app."},
    {id:"tm2", name:"Insights squad", desc:"Metrics, reports and customer feedback."},
    {id:"tm3", name:"Launch squad", desc:"Onboarding, campaigns and go-to-market."}
  ];
  const projects = [
    {id:"pr1", name:"Mobile App 2.0", ownerId:"p2", status:"On track", due:dAdd(58), goalId:"g2", team:"tm1", desc:"Rebuilt mobile app with faster load times and a new onboarding.",
      milestones:[{id:"m1",title:"Design freeze",due:dAdd(-12),done:true},{id:"m2",title:"Beta build",due:dAdd(10),done:false},{id:"m3",title:"Release candidate",due:dAdd(35),done:false},{id:"m4",title:"Public launch",due:dAdd(58),done:false}],
      risks:[{id:"r1",text:"Payment SDK upgrade may slip by a week",level:"Medium"}], deps:["Insights squad: tracking events for the new onboarding","Launch squad: final screenshots for store listing"],
      updates:[{id:uid("u"),by:"p2",at:AGO(1),text:"Beta build scope agreed. Performance work is the main remaining item."},{id:uid("u"),by:"p5",at:AGO(3),text:"Home screen load time down to 2.6s on mid-range devices."}]},
    {id:"pr2", name:"Customer Insights Dashboard", ownerId:"p8", status:"At risk", due:dAdd(40), goalId:"g4", team:"tm2", desc:"Self-serve retention and feedback dashboard for the team.",
      milestones:[{id:"m5",title:"Metric definitions signed off",due:dAdd(-6),done:true},{id:"m6",title:"Data pipeline ready",due:dAdd(7),done:false},{id:"m7",title:"Dashboard v1",due:dAdd(28),done:false}],
      risks:[{id:"r2",text:"Event tracking gaps for the onboarding flow",level:"High"},{id:"r3",text:"API rate limits slow the nightly load",level:"Medium"}], deps:["Mobile App 2.0: new tracking events"],
      updates:[{id:uid("u"),by:"p8",at:AGO(2),text:"Pipeline is two days behind because of missing events. Asked Rohan for help."}]},
    {id:"pr3", name:"Onboarding Revamp", ownerId:"p11", status:"On track", due:dAdd(24), goalId:"g7", team:"tm3", desc:"Better first-week experience for customers and new teammates.",
      milestones:[{id:"m8",title:"Audit current flow",due:dAdd(-20),done:true},{id:"m9",title:"New checklist live",due:dAdd(6),done:false},{id:"m10",title:"Measure completion",due:dAdd(24),done:false}],
      risks:[], deps:["UX/UI: final illustrations"], updates:[{id:uid("u"),by:"p11",at:AGO(2),text:"New checklist copy reviewed with Customer Success."}]},
    {id:"pr4", name:"Q1 Launch Campaign", ownerId:"p9", status:"Blocked", due:dAdd(45), goalId:"g6", team:"tm3", desc:"Campaign plan and assets for the Mobile App 2.0 launch.",
      milestones:[{id:"m11",title:"Messaging approved",due:dAdd(-4),done:true},{id:"m12",title:"Campaign assets",due:dAdd(14),done:false},{id:"m13",title:"Launch week plan",due:dAdd(38),done:false}],
      risks:[{id:"r4",text:"No final app screenshots until design freeze is exported",level:"High"}], deps:["UX/UI: final app screenshots","Mobile App 2.0: confirmed launch date"],
      updates:[{id:uid("u"),by:"p9",at:AGO(1),text:"Waiting on final screenshots from design to finish store and ad assets."}]}
  ];
  const goals = [
    {id:"g1", title:"Delight customers with a faster, simpler app", type:"team", ownerId:"p1", parentId:null, due:dAdd(75), status:"On track", projectId:null, metric:null, updates:[{at:AGO(5),by:"p1",note:"Quarter focus confirmed in planning."}]},
    {id:"g2", title:"Ship Mobile App 2.0 by end of quarter", type:"team", ownerId:"p2", parentId:"g1", due:dAdd(58), status:"On track", projectId:"pr1", metric:{unit:"milestones",start:0,current:1,target:4}, updates:[{at:AGO(12),by:"p2",note:"Design freeze done. 1 of 4 milestones complete."}]},
    {id:"g3", title:"Cut median app load time below 2.0 seconds", type:"individual", ownerId:"p5", parentId:"g1", due:dAdd(40), status:"On track", projectId:"pr1", metric:{unit:"s",start:3.4,current:2.6,target:2.0,lower:true}, updates:[{at:AGO(3),by:"p5",note:"Lazy-loaded the home feed. 2.6s on mid-range phones."}]},
    {id:"g4", title:"Raise 30-day retention from 38% to 45%", type:"team", ownerId:"p8", parentId:"g1", due:dAdd(60), status:"At risk", projectId:"pr2", metric:{unit:"%",start:38,current:40,target:45}, updates:[{at:AGO(2),by:"p8",note:"Retention up 2 points. Tracking gaps make the next reading uncertain."}]},
    {id:"g5", title:"Grow qualified signups by 25%", type:"team", ownerId:"p9", parentId:null, due:dAdd(70), status:"At risk", projectId:null, metric:null, updates:[]},
    {id:"g6", title:"Launch the Q1 campaign on time", type:"individual", ownerId:"p9", parentId:"g5", due:dAdd(45), status:"Blocked", projectId:"pr4", metric:{unit:"%",start:0,current:25,target:100}, updates:[{at:AGO(1),by:"p9",note:"Blocked on final screenshots from design."}]},
    {id:"g7", title:"Lift onboarding completion from 62% to 80%", type:"individual", ownerId:"p11", parentId:"g5", due:dAdd(24), status:"On track", projectId:"pr3", metric:{unit:"%",start:62,current:71,target:80}, updates:[{at:AGO(2),by:"p11",note:"Completion at 71% after the checklist test."}]},
    {id:"g8", title:"Audit accessibility of the top 10 screens", type:"individual", ownerId:"p7", parentId:"g2", due:dAdd(21), status:"On track", projectId:"pr1", metric:{unit:"screens",start:0,current:4,target:10}, updates:[{at:AGO(4),by:"p7",note:"4 of 10 screens audited. Contrast issues logged."}]},
    {id:"g9", title:"Reply to customers within 4 hours", type:"individual", ownerId:"p10", parentId:null, due:dAdd(30), status:"On track", projectId:null, metric:{unit:"h",start:7,current:5.2,target:4,lower:true}, updates:[{at:AGO(6),by:"p10",note:"First-response time down to 5.2 hours."}]},
    {id:"g10", title:"Run a monthly recognition ritual", type:"individual", ownerId:"p12", parentId:null, due:dAdd(-3), status:"Complete", projectId:null, metric:{unit:"sessions",start:0,current:3,target:3}, updates:[{at:AGO(3),by:"p12",note:"Third monthly celebration held."}]}
  ];
  const actions = [];
  const act = (id, title, owner, due, prio, status, src, goalId, projectId, extra={}) => actions.push({id, title, ownerId:owner, due, priority:prio, status, source:src, goalId, projectId, createdAt:AGO(extra.age||3), completedAt:status==="Completed" ? AGO(extra.done||1) : null, createdBy:extra.by||"p1"});
  act("a1","Send final design-freeze screenshots to Ananya","p4",dAdd(1),"High","Open",{type:"meeting",id:"mt1"},"g6","pr4",{age:1});
  act("a2","Add missing onboarding tracking events","p6",dAdd(3),"High","Open",{type:"meeting",id:"mt1"},"g4","pr2",{age:1});
  act("a3","Draft test plan for beta build","p7",dAdd(6),"Medium","Open",{type:"meeting",id:"mt1"},"g2","pr1",{age:1});
  act("a4","Confirm launch date with leadership","p1",dAdd(2),"High","Open",{type:"checkin",id:"c-ananya"},"g6","pr4",{age:1});
  act("a5","Write the cross-team dependency note","p2",dAdd(-1),"Medium","Open",{type:"meeting",id:"mt1"},"g2","pr1",{age:2});
  act("a6","Review checklist copy with Customer Success","p11",dAdd(4),"Low","Open",{type:"manual"},"g7","pr3",{age:2});
  act("a7","Pair with Sneha on the performance profile","p6",dAdd(5),"Medium","Open",{type:"checkin",id:"c-sneha"},"g3","pr1",{age:1});
  act("a8","Share the retention dip analysis","p8",dAdd(2),"Medium","Open",{type:"manual"},"g4","pr2",{age:2});
  act("a9","Book two test devices for Android 11","p11",dAdd(3),"Medium","Open",{type:"checkin",id:"c-meera"},"g8","pr1",{age:2});
  act("a10","Plan the next monthly recognition session","p12",dAdd(12),"Low","Open",{type:"manual"},null,null,{age:4});
  act("a11","Summarise top 5 customer feedback themes","p10",dAdd(7),"Medium","Open",{type:"manual"},"g9",null,{age:4});
  act("a12","Update the roadmap with the beta date","p3",dAdd(8),"Medium","Open",{type:"meeting",id:"mt6"},"g2","pr1",{age:6});
  const doneTitles = [["Publish the sprint 14 retro notes","p11"],["Fix contrast on mandate screen","p5"],["Define retention metric","p8"],["Interview 5 customers","p10"],["Approve campaign messaging","p3"],["Set up staging data refresh","p6"],["Create regression checklist","p7"],["Share design-freeze announcement","p4"],["Draft onboarding checklist","p11"],["Book the team offsite room","p12"],["Compile Q4 report","p8"],["Review API error budget","p6"],["Update support macros","p10"],["Prepare beta invite list","p9"],["Close out sprint 13 tickets","p2"],["Write the OKR summary","p1"]];
  doneTitles.forEach(([t,o], i) => act("ad"+i, t, o, dAdd(-(i*3+2)), ["High","Medium","Low"][i%3], "Completed", {type:i%2?"manual":"meeting",id:"mt6"}, null, null, {age:i*3+8, done:i*3+3}));

  const meetings = [
    {id:"mt1", title:"Weekly planning", templateId:"t1", date:dAdd(-1), start:"10:00", end:"11:00", facilitatorId:"p1", attendees:["p1","p2","p3","p4","p5","p6","p7","p8","p9","p10","p11","p12"], projectId:null, goalId:"g1",
      agenda:[["Review last week's goals",true],["Top priorities this week",true],["Risks and blockers",true],["Who needs help?",true],["Confirm owners and action items",true]].map(([t,d])=>({id:uid("ag"),title:t,done:d})),
      notes:"Decisions:\n- Beta build scope is frozen.\n- Campaign waits for final screenshots.\n\nPriorities this week:\n- Tracking events for onboarding\n- Android 11 test devices\n- Launch date confirmation", actionIds:["a1","a2","a3","a5"]},
    {id:"mt2", title:"Daily stand-up", templateId:"t2", date:T0, start:"09:30", end:"09:45", facilitatorId:"p2", attendees:["p1","p2","p4","p5","p6","p7"], projectId:"pr1", goalId:null, agenda:TEMPLATES[1].agenda.map(t=>({id:uid("ag"),title:t,done:false})), notes:"Quick notes:\n", actionIds:[]},
    {id:"mt3", title:"Mobile App 2.0 project review", templateId:"t3", date:T0, start:"14:00", end:"14:45", facilitatorId:"p2", attendees:["p1","p2","p3","p4","p5","p6","p7"], projectId:"pr1", goalId:"g2", agenda:TEMPLATES[2].agenda.map(t=>({id:uid("ag"),title:t,done:false})), notes:"Status:\n\nDecisions:\n", actionIds:[]},
    {id:"mt4", title:"One-to-one: Nikita and Sneha", templateId:"t4", date:dAdd(1), start:"11:00", end:"11:30", facilitatorId:"p1", attendees:["p1","p5"], projectId:null, goalId:"g3", agenda:TEMPLATES[3].agenda.map(t=>({id:uid("ag"),title:t,done:false})), notes:"Private notes:\n", actionIds:[]},
    {id:"mt5", title:"Cross-functional sync: launch", templateId:"t6", date:dAdd(3), start:"15:00", end:"15:30", facilitatorId:"p9", attendees:["p1","p3","p4","p9","p10","p11"], projectId:"pr4", goalId:"g6", agenda:TEMPLATES[5].agenda.map(t=>({id:uid("ag"),title:t,done:false})), notes:"Updates:\n\nDependencies:\n", actionIds:[]},
    {id:"mt6", title:"Retrospective: sprint 14", templateId:"t5", date:dAdd(-8), start:"16:00", end:"17:00", facilitatorId:"p12", attendees:["p1","p2","p3","p4","p5","p6","p7","p8"], projectId:"pr1", goalId:null,
      agenda:TEMPLATES[4].agenda.map(t=>({id:uid("ag"),title:t,done:true})), notes:"Went well:\n- Faster reviews between design and frontend\n- Clear release checklist\n\nTo improve:\n- Dependencies surfaced late\n- Too many meetings on Mondays\n\nTry next:\n- Dependency check in Wednesday stand-up", actionIds:["a12"]}
  ];
  /* check-ins: eight weeks of history, last two weeks written by hand */
  const checkins = [];
  const mk = (id, a, d, kind, mood, pri, done, bl, help, vis) => checkins.push({id, authorId:a, date:d, kind, mood, priorities:pri, completed:done, blockers:bl.map(t=>({text:t,resolved:false})), help, visibility:vis, comments:[], reactions:{}});
  mk("c-ananya","p9",dAdd(0),"daily",3,["Finish store listing copy","Confirm launch week plan"],["Approved campaign messaging"],["Final app screenshots are not ready, so ad assets cannot be finished"],"Can design export the screenshots by Friday?","team");
  mk("c-sneha","p5",dAdd(0),"daily",4,["Profile the home feed","Fix focus order on mandate screen"],["Lazy-loaded feed images"],[],"Would like a pairing session on the performance profile.","team");
  mk("c-meera","p7",dAdd(-1),"daily",3,["Audit screens 5 to 7","Draft beta test plan"],["Audited 4 of 10 screens"],["Need two Android 11 test devices"],"","team");
  mk("c-rohan","p6",dAdd(-1),"daily",4,["Add onboarding events","Review rate limits"],["Closed 3 API bugs"],["Nightly load is slow because of API rate limits"],"","team");
  mk("c-nikita","p1",dAdd(-1),"weekly",4,["Confirm launch date","Coach Ananya on prioritising"],["Held weekly planning","Agreed beta scope"],[],"","team");
  mk("c-kabir","p8",dAdd(-2),"daily",3,["Retention readout","Pipeline fixes"],["Metric definitions signed off"],["Missing tracking events for onboarding"],"Need Rohan's help with events.","team");
  mk("c-ishaan","p4",dAdd(-2),"daily",4,["Export final screens","Document design decisions"],["Finished design freeze"],[],"","team");
  mk("c-priya","p3",dAdd(-2),"daily",5,["Roadmap update","Customer calls"],["Aligned beta date with Aarav"],[],"","team");
  mk("c-zoya","p12",dAdd(-3),"weekly",5,["Plan next recognition session"],["Held the monthly celebration"],[],"","team");
  mk("c-dev","p10",dAdd(-3),"daily",4,["Feedback themes"],["Replied to 18 customers"],[],"","lead");
  mk("c-tanvi","p11",dAdd(-3),"daily",4,["Review checklist copy"],["Published sprint 14 retro notes"],[],"","team");
  mk("c-aarav","p2",dAdd(-3),"daily",4,["Dependency note","Beta scope"],["Published project plan"],["Dependencies are discovered late"],"","team");
  const lines = [["Roadmap work","Customer calls"],["Sprint tasks","Code reviews"],["Planning","Documentation"]];
  for(let wk = 1; wk <= 7; wk++) people.forEach((p, i) => {
    const part = 0.55 + wk * 0.0 + (7-wk)*0.0; // fixed baseline, rising toward now
    const chance = 0.5 + (7-wk) * -0.0 + (8-wk) * 0.0 + 0.04*(8-wk===0?0:(8-wk)) ;
    if(r() < Math.min(.95, .42 + (8-wk)*0.07) ){
      const day = -(wk*7) - Math.floor(r()*4) + 4;
      if(day >= -3) return;
      const m = Math.min(5, Math.max(2, Math.round(2.6 + (8-wk)*0.18 + r()*1.4)));
      const bl = r() < Math.max(.12, .5 - (8-wk)*.05) ? ["Waiting on another team"] : [];
      mk("ch"+wk+"_"+i, p.id, dAdd(day), "weekly", m, lines[(i+wk)%3], ["Shipped planned items"], bl, "", "team");
      if(bl.length && wk > 1) checkins[checkins.length-1].blockers[0].resolved = true;
    }
  });
  checkins[0].comments = [{id:uid("cm"),by:"p1",at:AGO(0,2),text:"Thanks for flagging. I'll ask Ishaan today and confirm the date."}];
  checkins[0].reactions = {"🙌":["p4"]}; checkins[1].reactions = {"👍":["p1","p6"]};
  const kudos = [
    {id:"k1",from:"p1",to:"p4",value:"Craft",msg:"The design freeze was clean and well documented. It saved everyone time.",at:AGO(1),reactions:{"🎉":["p5","p2"]}},
    {id:"k2",from:"p5",to:"p6",value:"Helpful work",msg:"Thanks for jumping on the API bug so quickly.",at:AGO(2),reactions:{"👏":["p1"]}},
    {id:"k3",from:"p10",to:"p3",value:"Customer first",msg:"Your customer interview notes made our feedback themes much clearer.",at:AGO(4),reactions:{}},
    {id:"k4",from:"p12",to:"p11",value:"Ownership",msg:"You kept the retro notes and follow-ups in order again.",at:AGO(5),reactions:{"🎉":["p1"]}},
    {id:"k5",from:"p2",to:"p7",value:"Collaboration",msg:"Great teamwork on the beta test plan with Sneha.",at:AGO(6),reactions:{}},
    {id:"k6",from:"p9",to:"p10",value:"Helpful work",msg:"Your feedback quotes made the campaign copy sharper.",at:AGO(9),reactions:{}},
    {id:"k7",from:"p1",to:"p2",value:"Milestone",msg:"Design freeze delivered on time. Thank you for keeping the plan clear.",at:AGO(12),reactions:{"🎉":["p3","p4","p5"]}},
    {id:"k8",from:"p3",to:"p8",value:"Ownership",msg:"Thanks for owning the metric definitions end to end.",at:AGO(15),reactions:{}}
  ];
  const activity = [
    {id:uid("ac"),at:AGO(0,1),by:"p9",text:"posted a check-in and flagged a blocker",link:"checkins"},
    {id:uid("ac"),at:AGO(0,3),by:"p5",text:"updated the goal “Cut median app load time below 2.0 seconds”",link:"goals"},
    {id:uid("ac"),at:AGO(1),by:"p1",text:"gave kudos to Ishaan Kapoor",link:"recognition"},
    {id:uid("ac"),at:AGO(1,2),by:"p2",text:"added notes to “Weekly planning” and created 4 action items",link:"meetings"},
    {id:uid("ac"),at:AGO(2),by:"p8",text:"marked Customer Insights Dashboard as At risk",link:"projects"},
    {id:uid("ac"),at:AGO(3),by:"p4",text:"completed the milestone “Design freeze”",link:"projects"}
  ];
  const notifications = [
    {id:uid("n"),userId:"p1",text:"Ananya Sen flagged a blocker in a check-in",link:"checkins",at:AGO(0,1),read:false},
    {id:uid("n"),userId:"p1",text:"Customer Insights Dashboard is At risk",link:"projects",at:AGO(2),read:false},
    {id:uid("n"),userId:"p1",text:"Action item “Write the cross-team dependency note” is overdue",link:"actions",at:AGO(0,5),read:false},
    {id:uid("n"),userId:"p5",text:"Nikita Prasad reacted to your check-in",link:"checkins",at:AGO(0,2),read:false},
    {id:uid("n"),userId:"p4",text:"Nikita Prasad gave you kudos for Craft",link:"recognition",at:AGO(1),read:false},
    {id:uid("n"),userId:"p4",text:"New action item: Send final design-freeze screenshots to Ananya",link:"actions",at:AGO(1),read:false}
  ];
  return {v:2, people, teams, projects, goals, actions, meetings, checkins, kudos, activity, notifications,
    workspace:{name:"WorkRadar HQ", timezone:"Asia/Kolkata", mission:"See what matters, who owns it, what is blocked, and what happens next.", checkinDay:"Friday"},
    integrations:{gcal:true, slack:true, github:false},
    calendar:SAMPLE_CAL(), slack:SAMPLE_SLACK(),
    prefs:{}, accounts:[]};
}
