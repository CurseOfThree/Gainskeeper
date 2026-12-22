/* ---------- plan view ---------- */
const MAIN={'back squat':'squat','bench press':'bench','deadlift':'deadlift','overhead press':'ohp'};
function myRM(key){ const r=(S.profile.rm1||{})[key]; return r&&r.kg>0?r.kg:null; }
function estRM(key,hist){ const h=(hist||L.buildHist(S.sessions))[key]; if(!h||!h.length) return null; return Math.max(...h.slice(0,6).map(x=>x.e1)); }
function pctBase(e,wk,hist){ const mine=myRM(e.key); if(mine) return {kg:mine,src:'your 1RM'}; const m=MAIN[e.key]; const rm=(wk&&wk.rm)||{}; if(m&&rm[m]) return {kg:rm[m],src:'program 1RM'}; const est=estRM(e.key,hist); if(est) return {kg:est,src:'estimated 1RM'}; return null; }
function pctLoad(e,wk,hist){ if(!e||!e.pct) return null; const b=pctBase(e,wk,hist); if(!b) return null; const step=stepGuess(e.key); const kg=roundU(Math.max(step,Math.round(b.kg*e.pct/100/step)*step),step,e.key); return {kg,src:b.src,base:b.kg}; }
function loadText(e,wk){
  if(e.pct){ const pl=pctLoad(e,wk); return e.pct+'% of 1RM'+(pl?' · '+fw(pl.kg,e.key)+' <span class="tiny">('+pl.src+')</span>':' · add your 1RM in Progress'); }
  if(e.kg!=null) return fw(e.kg,e.key)+''+(e.per?' '+e.per:'');
  if(e.rpe!=null) return 'RPE '+e.rpe+(e.guess!=null?' (sheet says '+fk(e.guess)+')':'');
  return e.raw?esc(e.raw):'';
}
function viewPlan(){
  const t=S.ui.planTab; let h='<div class="sub" role="tablist">'+[['program','Program'],['import','Add program'],['settings','Settings']].map(x=>'<button class="chip" role="tab" data-act="plantab" data-v="'+x[0]+'" aria-pressed="'+(t===x[0])+'">'+x[1]+'</button>').join('')+'</div>';
  if(t==='program') h+=planProgram(); else if(t==='import') h+=planImport(); else h+=planSettings();
  return h;
}
function planProgram(){
  if(!S.programs.length) return '<div class="card"><p class="muted">No programs yet. Use Add program.</p></div>';
  const pid=S.ui.bpid||S.profile.activePid||S.programs[0].id; const prog=S.programs.find(p=>p.id===pid)||S.programs[0]; const isAct=prog.id===S.profile.activePid;
  let w=S.ui.bw; if(w==null||w>=prog.weeks.length) w=isAct?Math.min(S.profile.ptr.w,prog.weeks.length-1):0; let d=S.ui.bd||0;
  const wk=prog.weeks[w]; if(!wk) return '<div class="card"><p class="muted">This program is empty.</p></div>'; if(d>=wk.days.length) d=0; const day=wk.days[d];
  let h='';
  if(S.programs.length>1) h+='<div class="card"><span class="lbl">Programs</span><div class="chips">'+S.programs.map(p=>'<button class="chip" data-act="pickprog" data-id="'+esc(p.id)+'" aria-pressed="'+(p.id===prog.id)+'">'+esc(p.name)+(p.id===S.profile.activePid?' (active)':'')+'</button>').join('')+'</div></div>';
  h+='<div class="card">'+(S.ui.renaming===prog.id?'<label class="lbl" for="pgname">Program name</label><div class="row"><input class="grow" id="pgname" maxlength="60" value="'+esc(prog.name)+'"><button class="btn pri" data-act="saveprogname" data-id="'+esc(prog.id)+'">Save</button><button class="btn" data-act="cancelrename">Cancel</button></div>':'<div class="row between"><h2>'+esc(prog.name)+'</h2><div class="row" style="flex-wrap:nowrap;gap:6px">'+(isAct?'<span class="tag g">Active</span>':'')+'<button class="btn sm ghost" data-act="renameprog" data-id="'+esc(prog.id)+'">Rename</button></div></div>')+'<p class="small muted">'+prog.weeks.length+' weeks · '+wk.days.length+' days a week</p>';
  h+='<span class="lbl" style="margin-top:12px">Week</span><div class="chips">'+prog.weeks.map((x,i)=>'<button class="chip" style="min-width:44px;padding:7px 8px" data-act="bweek" data-v="'+i+'" aria-pressed="'+(i===w)+'">'+(i+1)+'</button>').join('')+'</div>';
  h+='<span class="lbl" style="margin-top:12px">Day</span><div class="chips">'+wk.days.map((x,i)=>'<button class="chip" data-act="bday" data-v="'+i+'" aria-pressed="'+(i===d)+'">'+esc(x.name)+'</button>').join('')+'</div></div>';
  const rm=wk.rm||{};
  h+='<div class="card"><div class="row between"><h3>'+esc(day.name)+'</h3><span class="tag">Week '+(w+1)+'</span></div>'+(Object.keys(rm).length?'<p class="tiny muted" style="margin-top:4px">Block 1RMs: '+Object.keys(rm).map(k=>k+' '+fw(rm[k])).join(', ')+'</p>':'');
  h+=day.ex.map(e=>{ const m=MAIN[e.key]; const pct=(m&&e.kg&&rm[m])?' · '+Math.round(e.kg/rm[m]*100)+'%':''; return '<div class="li"><div class="grow">'+(e.ss?'<span class="ss">'+e.ss+'</span>':'')+'<span class="exn">'+esc(e.name)+'</span>'+(e.note?'<div class="hint">'+esc(e.note)+'</div>':'')+'</div><div class="num small" style="text-align:right">'+e.sets+' × '+esc(e.repsText)+'<div class="muted">'+loadText(e)+pct+'</div></div></div>'; }).join('');
  h+='<div class="row" style="margin-top:12px">';
  if(isAct) h+='<button class="btn pri grow" data-act="startprog" data-w="'+w+'" data-d="'+d+'">Start this day</button><button class="btn" data-act="setptr" data-w="'+w+'" data-d="'+d+'">Make next</button>';
  else h+='<button class="btn pri grow" data-act="useprog" data-id="'+esc(prog.id)+'">Use this program</button>';
  h+='</div><p class="tiny muted" style="margin-top:8px">Loads come from the sheet and are only starting points. Some sheet numbers mix kg and pounds, so check them and your logged weights take over once you have history. Pull-up and band loads are left blank.</p></div>';
  h+='<div class="card">'+ask('dp'+prog.id,'Delete this program','delProg',prog.id)+'</div>';
  return h;
}
function impPreview(){
  const r=S.ui.imp.res; if(!r) return ''; if(!r.prog) return '<div class="err" role="alert">'+r.warn.map(esc).join('<br>')+'</div>';
  const p=r.prog; const days=p.weeks.map(w=>w.days.length); const first=p.weeks[0]; const exN=p.weeks.reduce((a,w)=>a+w.days.reduce((b,d)=>b+d.ex.length,0),0);
  let h='<div class="card"><h3>Preview</h3><label class="lbl" for="impname" style="margin-top:8px">Name</label><input id="impname" data-in="impname" value="'+esc(r.name||p.name)+'">';
  h+='<p class="small muted" style="margin:8px 0">'+p.weeks.length+' weeks · '+Math.max(...days)+' days a week · '+exN+' exercise entries</p>';
  if(r.warn&&r.warn.length) h+='<div class="notice" style="margin-bottom:8px">'+r.warn.slice(0,6).map(esc).join('<br>')+'</div>';
  if(first) h+=first.days.map(d=>'<div class="li"><div><b>'+esc(d.name)+'</b><div class="hint">'+d.ex.map(e=>esc(e.name)).join(', ')+'</div></div></div>').join('');
  h+='<div class="row" style="margin-top:12px"><button class="btn pri grow" data-act="impsave" data-a="1">Save and make active</button><button class="btn" data-act="impsave" data-a="0">Save only</button></div></div>';
  return h;
}
function planImport(){
  const im=S.ui.imp; const can=!!apiKey();
  let h='<div class="card"><h2>Add a program</h2><p class="small muted" style="margin:4px 0 10px">Paste it as text, or upload an Excel, CSV, JSON, text or PDF file, or a photo of a sheet. Photos and scanned PDFs are read on this phone. For messy layouts, add a Claude key in Settings and use Ask Claude.</p>';
  h+='<label class="lbl" for="imptext">Program text</label><textarea id="imptext" data-in="imptext" placeholder="week,day,exercise,sets,reps,load,rpe,note">'+esc(im.text)+'</textarea>';
  h+='<div class="row" style="margin-top:10px"><label class="btn sm" style="display:inline-flex;align-items:center">Upload file<input type="file" class="sr" id="impfile" data-in="impfile" accept=".txt,.csv,.json,.md,.xlsx,.xls,.pdf,text/*,application/json,application/pdf'+((can||(window.GK_OCR&&GK_OCR.available()))?',image/*':'')+'"></label><span class="tiny muted">'+esc([im.note||'',im.images.length?im.images.length+' photo'+(im.images.length>1?'s':'')+' attached':''].filter(Boolean).join(' · '))+'</span></div>'+(im.sheets&&im.sheets.length>1?'<span class="lbl" style="margin-top:10px">Sheet</span><div class="chips">'+im.sheets.map((n,i)=>'<button class="chip" data-act="impsheet" data-v="'+i+'" aria-pressed="'+(im.sheet===i)+'">'+esc(n)+'</button>').join('')+'</div>':'');
  h+='<div class="row" style="margin-top:10px"><button class="btn pri grow" data-act="impread">Read it</button>'+(can?'<button class="btn grow" data-act="impclaude"'+(im.busy?' disabled':'')+'>'+(im.busy?'Claude is reading, this can take a minute or two...':'Ask Claude to read it')+'</button>':'')+'</div>';
  if(im.err) h+='<div class="err" role="alert" style="margin-top:10px">'+esc(im.err)+'</div>';
  h+='<p class="tiny muted" style="margin-top:10px">Excel and PDF files are read on this phone and turned into text you can check and edit before reading it. Messy layouts often need Ask Claude.</p></div>';
  h+='<div class="card"><h3>Built in</h3><p class="small muted" style="margin:4px 0 8px">Barry P9, the 12 week program from the PDF, already typed in. It starts at week 7 when saved as active.</p><button class="btn sm" data-act="loadp9">Preview Barry P9</button></div>';
  h+=impPreview();
  h+='<div class="card"><details><summary>Formats it understands</summary><div class="small stack" style="margin-top:8px"><p><b>CSV</b> with a header row. Columns: week, day, exercise, sets, reps, load, rpe, note. Reps can be a range such as 8-10. Load can be 80, 80kg or 175lb.</p><p><b>JSON</b> as {"name":"...","weeks":[{"days":[{"name":"Day 1","exercises":[{"name":"Squat","sets":3,"reps":"5","load":"100kg"}]}]}]}</p><p><b>Short text format</b> (what the built-in program uses):</p><pre class="small scroll" style="margin:0;padding:8px;background:var(--raised);border:1px solid var(--line);border-radius:8px">NAME My program\nBLOCK 1 | squat=140 bench=100 | weeks=4\nDAY Lower\nSQUAT | 3x5;100 | 3x5;102.5 | 3x5;105 | 3x3;110\nA) LUNGES | 3x10EL;10kg\nDAY Upper\nBENCH | 3x5;80</pre><p class="muted">A row with one cell repeats across the block. Put A) or B) in front of a name for supersets.</p></div></details></div>';
  return h;
}
function planSettings(){
  const p=S.profile; const dn=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']; const eqn=[['bb','Barbell'],['db','Dumbbells'],['mach','Machines'],['cable','Cables'],['kb','Kettlebells']];
  let h='<div class="card"><h3>Weekly target</h3><div class="chips" style="margin-top:8px">'+[2,3,4,5,6].map(n=>'<button class="chip" data-act="settarget" data-v="'+n+'" aria-pressed="'+(p.target===n)+'">'+n+' sessions</button>').join('')+'</div>';
  h+='<span class="lbl" style="margin-top:14px">Planned days</span><div class="chips">'+dn.map((n,i)=>'<button class="chip" data-act="setday" data-v="'+i+'" aria-pressed="'+((p.days||[]).includes(i))+'">'+n+'</button>').join('')+'</div></div>';
  h+='<div class="card"><h3>Your exercises</h3><p class="small muted" style="margin:4px 0 8px">Add movements that are not in the list. Off the book sessions can pick them for the muscle group you choose, and they show up when you add an exercise.</p>'+((p.customEx||[]).length?(p.customEx||[]).map(c=>{ const t=L.TAGS.find(x=>x[0]===c.t)||['','','']; return '<div class="li"><div class="grow"><b>'+esc(c.n)+'</b><div class="hint">'+esc(t[1]+': '+t[2])+' · '+esc((EQN.find(x=>x[0]===c.q)||['','Bodyweight'])[1])+'</div></div><button class="btn sm ghost" data-act="cxdel" data-v="'+esc(c.n)+'">Remove</button></div>'; }).join(''):'')+'<label class="lbl" for="cxn" style="margin-top:8px">Name</label><input id="cxn" autocomplete="off" placeholder="For example Landmine Row"><div class="grid2" style="margin-top:8px"><div><label class="lbl" for="cxt">Muscle group</label><select id="cxt">'+typeOptions('hpull')+'</select></div><div><label class="lbl" for="cxq">Equipment</label><select id="cxq">'+eqOptions('db')+'</select></div></div><button class="btn" style="margin-top:10px" data-act="cxadd">Add exercise</button></div>';
  h+='<div class="card"><h3>Equipment for random sessions</h3><p class="small muted" style="margin:4px 0 8px">Bodyweight is always on.</p><div class="chips">'+eqn.map(x=>'<button class="chip" data-act="seteq" data-v="'+x[0]+'" aria-pressed="'+(p.eq[x[0]]!==false)+'">'+x[1]+'</button>').join('')+'</div></div>';
  h+='<div class="card"><h3>Warm-up</h3><p class="small muted" style="margin:4px 0 8px">A short dynamic warm-up built from the muscles in each session, shown at the top of your workout.</p><div class="chips"><button class="chip" data-act="wuon" aria-pressed="'+(p.wuOn!==false)+'">'+(p.wuOn!==false?'On':'Off')+'</button>'+[['quick','Quick (about 4 min)'],['std','Standard (about 7)'],['full','Full (about 10)']].map(x=>'<button class="chip" data-act="wulen" data-v="'+x[0]+'" aria-pressed="'+((p.wu||'std')===x[0])+'">'+x[1]+'</button>').join('')+'</div></div>';
  h+='<div class="card"><h3>Progression suggestions</h3><p class="small muted" style="margin:4px 0 8px">For off-book sessions only. When you hit the top of the rep range on every set, it suggests a small load jump (about 2.5%). Otherwise it suggests the same load and one more rep. Your program keeps its own progression.</p><button class="chip" data-act="setprog" aria-pressed="'+(p.prog!==false)+'">'+(p.prog!==false?'On':'Off')+'</button></div>';
  h+='<div class="card"><h3>Claude key (optional)</h3><p class="small muted" style="margin:4px 0 8px">Lets the app send a program file or photo to Claude to read when plain parsing fails. Get a key at console.anthropic.com. It is stored only on this phone, is not included in backups, and each import costs a few cents on your Anthropic account. The file or photo is sent to Anthropic when you use it.</p><label class="lbl" for="apikey">API key</label><input id="apikey" data-in="apikey" type="password" autocomplete="off" placeholder="'+(apiKey()?'Saved on this phone (paste to replace)':'sk-ant-...')+'">'+(apiKey()?'<div class="row" style="margin-top:10px"><button class="btn sm" data-act="clearkey">Remove key</button></div>':'')+'</div>';
  if(window.GK_UPDATE&&GK_UPDATE.available()){ const us=lsGet(LS_UPD)||{}; h+='<div class="card"><h3>App updates</h3><p class="small muted" style="margin:4px 0 8px">The app checks for a new build every few hours and shows a banner when one is ready. You are on build '+(us.cur||'?')+(us.checked?', last checked '+new Date(us.checked).toLocaleString('en-AU',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):'')+'.'+(us.err?' Last check failed: '+esc(us.err):'')+'</p><button class="btn sm" data-act="updcheck">Check now</button></div>'; }
  h+='<div class="card"><h3>Your data</h3><p class="small muted" style="margin:4px 0 8px" id="sync2">'+esc(syncText())+'.</p><div class="row">'+(S.cap.downloads?'<button class="btn sm" data-act="exportjson">Back up (JSON)</button><button class="btn sm" data-act="exportcsv">Sessions (CSV)</button>':'<span class="small muted">Backups are not available here.</span>')+'</div>'+(window.GK_BACKUP&&GK_BACKUP.available()?(function(){ const b=bkInfo(); return '<p class="small" style="margin:12px 0 6px"><b>Automatic backups</b> are saved after each workout (and at least weekly) to '+esc(b.file?b.file.replace(/\/[^/]*$/,''):'Documents/Gainskeeper')+' on this phone. The newest 8 are kept.</p><p class="tiny muted">'+(b.auto?'Last: '+new Date(b.auto).toLocaleString('en-AU',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):'None yet')+(b.err?' · Last attempt failed: '+esc(b.err):'')+'</p><button class="btn sm" data-act="backupnow">Back up now</button>'; })():'')+'<label class="lbl" style="margin-top:12px" for="restore">Restore from a backup file</label><input type="file" id="restore" data-in="restore" accept=".json,application/json"></div>';
  return h;
}
/* ---------- progress view ---------- */
function sortedSessions(){ return [...S.sessions].sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.start||0)-(a.start||0)); }
function sessRow(s,prs){
  const sets=(s.ex||[]).reduce((a,e)=>a+(e.sets||[]).length,0); const n=prs.filter(p=>p.type==='pr'||p.type==='weight').length;
  return '<button type="button" class="li sessrow" data-act="opensess" data-id="'+esc(s.id)+'"><div class="grow"><b>'+esc(s.title)+'</b><div class="hint num">'+fdate(s.date)+' · '+sets+' sets · '+fvol(L.sessionVolume(s))+''+(s.dur?' · '+Math.max(1,Math.round(s.dur/60))+' min':'')+'</div></div>'+(n?'<span class="tag y num">'+n+' PR'+(n>1?'s':'')+'</span>':'')+'<span class="chev" aria-hidden="true">›</span></button>';
}
function prMap(){ const m={}; S.sessions.forEach(s=>{ m[s.id]=L.prsFor(s,S.sessions); }); return m; }
function viewHistory(){
  const pm=prMap(); const all=sortedSessions(); const q=S.ui.histQ||'';
  const keys={}; S.sessions.forEach(s=>(s.ex||[]).forEach(e=>{ keys[e.key]=keys[e.key]||{name:e.name,n:0}; keys[e.key].n++; }));
  const top=Object.entries(keys).sort((a,b)=>b[1].n-a[1].n).slice(0,8);
  const list=q==='pr'?all.filter(s=>pm[s.id].some(p=>p.type==='pr'||p.type==='weight')):q?all.filter(s=>(s.ex||[]).some(e=>e.key===q)):all;
  let h='<div class="row" style="margin-bottom:10px"><button class="btn sm" data-act="histback">‹ Progress</button></div><div class="card"><h2>Session history</h2><p class="small muted" style="margin:4px 0 8px">'+all.length+' sessions logged. Tap one to see every set and what it beat.</p><div class="chips"><button class="chip" data-act="histq" data-v="" aria-pressed="'+(!q)+'">All</button><button class="chip" data-act="histq" data-v="pr" aria-pressed="'+(q==='pr')+'">With PRs</button>'+top.map(([k,v])=>'<button class="chip" data-act="histq" data-v="'+esc(k)+'" aria-pressed="'+(q===k)+'">'+esc(v.name)+'</button>').join('')+'</div></div>';
  if(!list.length) return h+'<div class="card"><p class="muted">Nothing matches that yet.</p></div>';
  let cur='';
  list.forEach(s=>{ const m=L.parseYmd(s.date).toLocaleDateString('en-AU',{month:'long',year:'numeric'}); if(m!==cur){ if(cur) h+='</div>'; cur=m; h+='<div class="card"><h3>'+esc(m)+'</h3>'; } h+=sessRow(s,pm[s.id]); });
  return h+'</div>';
}
function viewSession(){
  const s=S.sessions.find(x=>x.id===S.ui.sess); if(!s){ S.ui.sess=null; return viewProgress(); }
  const prs=L.prsFor(s,S.sessions); const best=prs.filter(p=>p.type==='pr'||p.type==='weight'); const base=prs.filter(p=>p.type==='baseline');
  const sets=(s.ex||[]).reduce((a,e)=>a+(e.sets||[]).length,0);
  let h='<div class="row" style="margin-bottom:10px"><button class="btn sm" data-act="closesess">‹ Back</button></div>';
  h+='<div class="card"><h2>'+esc(s.title)+'</h2><p class="small muted" style="margin:2px 0 10px">'+esc(L.parseYmd(s.date).toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long',year:'numeric'}))+'</p><div class="kv"><div><b class="num">'+(s.dur?Math.max(1,Math.round(s.dur/60)):'-')+'</b><span>minutes</span></div><div><b class="num">'+sets+'</b><span>sets</span></div><div><b class="num">'+fvol0(L.sessionVolume(s))+'</b><span>kg moved</span></div></div>'+(s.hr?'<p class="small muted num" style="margin:10px 0 0">Heart rate from your watch: average '+s.hr.avg+' bpm, peak '+s.hr.max+' bpm.</p>':'')+'</div>';
  if(best.length) h+='<div class="card" style="border-color:var(--yellow)"><h3>Highlights</h3>'+best.map(p=>'<div class="li"><span><span class="tag y">'+(p.type==='pr'?'PR':'Heaviest')+'</span> '+esc(p.name)+'</span><span class="num small">'+(p.type==='pr'?fw0(p.e1,p.key)+' est. 1RM (was '+Math.round(toU(p.prev,p.key))+')':fw(p.kg,p.key)+' (was '+dU(p.prev,p.key)+')')+'</span></div>').join('')+'</div>';
  if(base.length) h+='<div class="card"><h3>First logged</h3>'+base.map(p=>'<div class="li"><span>'+esc(p.name)+'</span><span class="num small muted">'+fw0(p.e1,p.key)+' est. 1RM</span></div>').join('')+'</div>';
  const prKeys=new Set(best.map(p=>p.key));
  h+='<div class="card"><h3>Exercises</h3>'+(s.ex||[]).map(e=>{ const ds=(e.sets||[]); const e1=Math.max(0,...ds.filter(x=>+x.kg>0&&+x.reps>0).map(x=>L.e1rm(+x.kg,+x.reps)));
    return '<div class="sessex"><div class="row between"><b>'+(prKeys.has(e.key)?'<span class="tag y">PR</span> ':'')+esc(e.name)+'</b>'+(e1?'<span class="tiny muted num">est. 1RM '+fw0(e1,e.key)+'</span>':'')+'</div><div class="setchips num">'+ds.map((x,i)=>'<span>'+(i+1)+'. '+(+x.kg>0?fw(x.kg,e.key)+' × ':'')+(x.reps||'-')+'</span>').join('')+'</div>'+(e.note?'<p class="tiny muted">'+esc(e.note)+'</p>':'')+'</div>'; }).join('')+'</div>';
  if(s.notes) h+='<div class="card"><h3>Notes</h3><p class="small" style="white-space:pre-wrap">'+esc(s.notes)+'</p></div>';
  h+='<div class="row"><button class="btn grow" data-act="editsess" data-id="'+esc(s.id)+'">Edit this session</button></div>';
  return h;
}
function rmCard(hist,rm){
  const names={'back squat':'Back Squat','bench press':'Bench Press','deadlift':'Deadlift','overhead press':'Overhead Press'};
  const keys=Object.keys(names); Object.keys(S.profile.rm1||{}).forEach(k=>{ if(!keys.includes(k)) keys.push(k); });
  Object.keys(hist).sort((a,b)=>hist[b].length-hist[a].length).forEach(k=>{ if(keys.length<8&&!keys.includes(k)&&hist[k].some(x=>x.e1>0)) keys.push(k); });
  let h='<div class="card"><h3>1RMs</h3><p class="small muted" style="margin:2px 0 8px">Enter a 1RM you have tested (or your coach gave you) and programs written in percentages use it. Your estimate from logged sets stays separate, next to it.</p>';
  h+=keys.map(k=>{ const nm=(hist[k]&&hist[k][0].name)||names[k]||((S.profile.rm1[k]||{}).name)||k; const est=estRM(k,hist); const mine=myRM(k); const m=MAIN[k]; const prg=m&&rm[m];
    return '<div class="li rmrow"><div class="grow"><b>'+esc(nm)+'</b><div class="hint num">'+(est?'Est. '+fw0(est,k):'No estimate yet')+(prg?' · program '+fw(prg,k):'')+((S.profile.rm1[k]||{}).d?' · yours set '+fdate(S.profile.rm1[k].d):'')+'</div></div><input class="rmin num" inputmode="decimal" data-in="rm1" data-k="'+esc(k)+'" data-n="'+esc(nm)+'" aria-label="Your 1RM for '+esc(nm)+' in '+U(k)+'" placeholder="'+U(k)+'" value="'+esc(mine?dU(mine,k):'')+'"></div>'; }).join('');
  return h+'<p class="tiny muted" style="margin-top:8px">Leave a box empty to use the program\'s block 1RM or, failing that, your estimate.</p></div>';
}
let PCT_LOADING=false;
function ageGroup(a){ a=+a; if(!(a>0)) return 'open'; return a<=18?'sub-junior':a<=23?'junior':a<=39?'open':a<=49?'masters 1':a<=59?'masters 2':a<=69?'masters 3':'masters 4'; }
function standingCard(hist){
  const f=S.profile.fuel, sx=f.sex==='f'?'F':'M'; const bw=typeof avgW==='function'?avgW():null;
  const lifts=[['back squat','Squat','s'],['bench press','Bench','b'],['deadlift','Deadlift','d']].map(x=>{ const mine=myRM(x[0]); const est=estRM(x[0],hist); return {k:x[0],n:x[1],c:x[2],v:mine||est,src:mine?'yours':est?'est':null}; });
  let h='<div class="card"><h3>Where you would stand</h3>';
  if(!bw||lifts.every(l=>!l.v)) return h+'<p class="small muted" style="margin-top:6px">Log a weigh-in on Fuel and some squat, bench or deadlift sets (or enter your 1RMs above) to see how you compare with competitive lifters.</p></div>';
  const P=window.GK_PCT; if(!P){ if(!PCT_LOADING){ PCT_LOADING=true; loadLib('pct').then(()=>render()).catch(()=>{}); } return h+'<p class="small muted" style="margin-top:6px">Loading the comparison data…</p></div>'; }
  const wc=P.wc[sx].find(w=>bw<=w); const wcName=wc>=999?P.wc[sx][P.wc[sx].length-2]+'+ kg':wc+' kg';
  let ag=ageGroup(f.age); let row=P.t[sx+'|'+wc+'|'+ag]; if(!row){ ag='open'; row=P.t[sx+'|'+wc+'|open']; } if(!row) return h+'<p class="small muted">No comparison data for that class.</p></div>';
  const cuts=c=>P.p.map((p,i)=>({p,v:row[c][i]})); const fmtP=r=>!r?'-':r.lt?'under '+r.p:r.gt?'over '+r.p:String(r.p);
  const total=lifts.every(l=>l.v)?lifts.reduce((a,l)=>a+l.v,0):null; const tp=total?L.pctOf(cuts('t'),total):null; const ds=total?L.dots(total,bw,f.sex):null;
  if(total) h+='<p style="margin:6px 0 2px">Your total of <b class="num">'+Math.round(total)+' kg</b> would beat about <b class="num">'+fmtP(tp)+'%</b> of raw lifters in the <b>'+wcName+'</b> class, '+esc(ag)+' ('+row.n.toLocaleString('en-AU')+' lifters).</p><p class="small muted num" style="margin:0 0 6px">DOTS score '+ds+'</p>';
  h+='<div class="kv">'+lifts.map(l=>'<div><b class="num">'+(l.v?fmtP(L.pctOf(cuts(l.c),l.v)):'-')+'</b><span>'+l.n+(l.v?' '+Math.round(l.v)+' kg'+(l.src==='est'?' est.':''):'')+'</span></div>').join('')+'</div>';
  return h+'<p class="tiny muted" style="margin-top:8px">Percentiles of best meet results from OpenPowerlifting (public domain, data to '+P.date.slice(0,7)+'), raw full-power meets. Your numbers use your entered 1RMs, or estimates from logged sets. Meet lifts have strict depth and judging, so gym numbers usually read a little high. For fun, not a prediction.</p></div>';
}
function bestsCard(hist){
  const keys=Object.keys(hist).filter(k=>hist[k].some(x=>x.e1>0)).sort((a,b)=>hist[b].length-hist[a].length).slice(0,8); if(!keys.length) return '';
  return '<div class="card"><h3>Personal bests</h3><p class="tiny muted" style="margin:2px 0 6px">Your most-trained lifts. Est. 1RM uses the Epley formula.</p>'+keys.map(k=>{ const h=hist[k]; const b=h.reduce((m,x)=>x.e1>m.e1?x:m,h[0]); const hv=h.reduce((m,x)=>x.topKg>m.topKg?x:m,h[0]);
    return '<div class="li"><div class="grow"><b>'+esc(h[0].name)+'</b><div class="hint num">Heaviest '+fw(hv.topKg,k)+' · '+fdate(hv.date)+'</div></div><span class="num small" style="text-align:right">'+fw0(b.e1,k)+'<br><span class="tiny muted">est. 1RM · '+fdate(b.date)+'</span></span></div>'; }).join('')+'</div>';
}
function viewProgress(){
  if(S.ui.sess) return viewSession(); if(S.ui.histAll) return viewHistory();
  const hist=L.buildHist(S.sessions); const keys=Object.keys(hist).sort((a,b)=>hist[b].length-hist[a].length);
  const now=new Date(); const wc=L.weekCounts(S.sessions,now,12); const cut=L.ymd(L.addDays(now,-30)); const recent=S.sessions.filter(s=>s.date>=cut);
  const prog=activeProg(); const rmw=prog&&prog.weeks[Math.min(S.profile.ptr.w,prog.weeks.length-1)]; const rm=(rmw&&rmw.rm)||{};
  let h=rmCard(hist,rm)+standingCard(hist), tail='';
  if(S.sessions.length){ const pm={}; const rs=sortedSessions().slice(0,5); rs.forEach(s=>{ pm[s.id]=L.prsFor(s,S.sessions); });
    h+='<div class="card"><h3>Session history</h3>'+rs.map(s=>sessRow(s,pm[s.id])).join('')+'<button class="btn sm" style="margin-top:10px" data-act="histall">See all '+S.sessions.length+' sessions</button></div>'; h+=bestsCard(hist); }
  tail+='<div class="card"><h3>Consistency</h3>'+bars(wc,S.profile.target)+'<p class="tiny muted">Dashed line is your weekly target. Green weeks counted toward your streak.</p></div>';
  tail+='<div class="card"><div class="kv"><div><b class="num">'+S.sessions.length+'</b><span>sessions</span></div><div><b class="num">'+recent.length+'</b><span>last 30 days</span></div><div><b class="num">'+Math.round(recent.reduce((a,s)=>a+L.sessionVolume(s),0)/1000*10)/10+'</b><span>tonnes, 30 days</span></div></div></div>';
  const rs=L.recStats(S.profile.rec||{},new Date(),7);
  tail+='<div class="card"><h3>Recovery</h3>'+(rs.seen?'<div class="kv" style="margin-top:8px"><div><b class="num">'+(rs.sleep?rs.sleep.toFixed(1):'-')+'</b><span>avg sleep hrs, 7 days</span></div><div><b class="num">'+(rs.feel?rs.feel.toFixed(1):'-')+'</b><span>avg feel (1 to 5)</span></div><div><b class="num">'+rs.low+'</b><span>low days of '+rs.seen+'</span></div></div><div class="kv" style="margin-top:8px"><div><b class="num">'+(rs.mood?rs.mood.toFixed(1):'-')+'</b><span>avg mood</span></div><div><b class="num">'+(rs.sore?rs.sore.toFixed(1):'-')+'</b><span>avg soreness</span></div><div><b class="num">'+(rs.str?rs.str.toFixed(1):'-')+'</b><span>avg strength</span></div></div>':'<p class="small muted" style="margin-top:6px">Answer the check-in on Train to start building this picture.</p>')+'</div>';
  tail+='<div class="card"><h3>Cardio, weekly</h3>'+bars(L.cardioWeeks(S.profile.cardio,now,12),150)+'<p class="tiny muted">Moderate minutes, hard minutes counted double. Dashed line is 150.</p></div>';
  if(!keys.length){ h+='<div class="card"><p class="muted">Log a session and your lifts show up here, with a chart for each.</p></div>'; return h+tail; }
  const key=(S.ui.progKey&&hist[S.ui.progKey])?S.ui.progKey:keys[0]; const x=[...hist[key]].sort((a,b)=>a.date<b.date?-1:1);
  const pts=x.map(y=>({x:L.parseYmd(y.date).getTime(),y:Math.round(toU(y.e1,key)*10)/10})); const best=Math.max(...x.map(y=>y.e1)); const first=x[0].e1;
  h+='<div class="card"><label class="lbl" for="pk">Exercise</label><select id="pk" data-in="progkey">'+keys.map(k=>'<option value="'+esc(k)+'"'+(k===key?' selected':'')+'>'+esc(hist[k][0].name)+' ('+hist[k].length+')</option>').join('')+'</select><div class="row" style="margin-top:8px;gap:8px"><span class="tiny muted">Show in</span>'+unitSw(key,hist[key][0].name)+'</div>';
  h+='<div style="margin-top:12px">'+chart(pts,{best:true,label:'Estimated one rep max over time'})+'</div><p class="tiny muted">Estimated one rep max, from weight × (1 + reps ÷ 30). It is a guide, and is less reliable above about 10 reps.</p>';
  h+='<div class="kv" style="margin-top:10px"><div><b class="num">'+Math.round(toU(best,key))+'</b><span>best est. 1RM ('+U(key)+')</span></div><div><b class="num">'+dU(Math.max(...x.map(y=>y.topKg)),key)+'</b><span>heaviest '+U(key)+'</span></div><div><b class="num">'+(x.length>1?(best>=first?'+':'')+Math.round((best-first)/first*100)+'%':'-')+'</b><span>since first</span></div></div>';
  h+=[...x].reverse().slice(0,8).map(y=>'<div class="li"><span>'+fdate(y.date)+'</span><span class="num small">'+y.sets.map(s=>dU(s.kg,key)+'×'+s.reps).join(', ')+'</span></div>').join('')+'</div>';
  return h+tail;
}

const MFIELDS=[['waist','Waist'],['chest','Chest'],['arm','Arm'],['thigh','Thigh']];
function measCard(){
  const ms=[...(S.profile.meas||[])].sort((a,b)=>a.d<b.d?-1:1); const m=S.ui.ms;
  let h='<div class="card"><h3>Measurements</h3><p class="small muted" style="margin:4px 0 8px">Every few weeks, same spot, same time of day. Useful in a recomp when the scale hides what is changing.</p>';
  if(ms.length){ h+='<div class="kv">'+MFIELDS.map(f=>{ const v=ms.filter(x=>x[f[0]]>0); if(!v.length) return '<div><b class="num">-</b><span>'+f[1]+'</span></div>'; const last=v[v.length-1][f[0]],first=v[0][f[0]]; const dd=Math.round((last-first)*10)/10; return '<div><b class="num">'+last+'</b><span>'+f[1]+' cm'+(v.length>1?' ('+(dd>0?'+':'')+dd+')':'')+'</span></div>'; }).join('')+'</div>'; }
  h+='<div class="grid2" style="margin-top:12px">'+MFIELDS.map(f=>'<div><label class="lbl" for="m'+f[0]+'">'+f[1]+' (cm)</label><input id="m'+f[0]+'" type="number" inputmode="decimal" data-in="ms" data-k="'+f[0]+'" value="'+esc(m[f[0]])+'"></div>').join('')+'<div><label class="lbl" for="mdate">Date</label><input id="mdate" type="date" data-in="ms" data-k="d" max="'+today()+'" value="'+esc(m.d||today())+'"></div></div><button class="btn pri" style="width:100%;margin-top:10px" data-act="msadd">Save measurements</button>';
  h+=[...ms].reverse().slice(0,5).map(x=>'<div class="li"><div class="grow"><b>'+fdate(x.d)+'</b><div class="hint num">'+MFIELDS.filter(f=>x[f[0]]>0).map(f=>f[1]+' '+x[f[0]]).join(' · ')+'</div></div><button class="btn sm ghost" data-act="msdel" data-id="'+esc(x.id)+'">Delete</button></div>').join('');
  return h+'</div>';
}
/* ---------- first-run setup ---------- */
function viewSetup(){
  const p=S.profile; const dn=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']; const eqn=[['bb','Barbell'],['db','Dumbbells'],['mach','Machines'],['cable','Cables'],['kb','Kettlebells']];
  let h='<div style="padding:12px 0 24px"><div class="brand" style="margin:8px 0 4px"><div><h1 style="margin:0">Gainskeeper</h1></div></div>'+quoteHTML()+'<div class="knurl" style="margin:12px 0"></div>';
  h+='<div class="card"><h2>Set up</h2><p class="small muted" style="margin:4px 0 10px">Everything stays on this phone. You can change any of this later in Plan, Settings.</p>';
  h+='<label class="lbl" for="sname">What should I call you?</label><input id="sname" data-in="setname" type="text" autocomplete="off" maxlength="30" value="'+esc(p.name||'')+'" placeholder="Name">';
  h+='<span class="lbl" style="margin-top:14px">Used for calorie and protein estimates</span><div class="chips">'+[['m','Male'],['f','Female']].map(x=>'<button class="chip" data-act="fsex" data-v="'+x[0]+'" aria-pressed="'+(p.fuel.sex===x[0])+'">'+x[1]+'</button>').join('')+'</div>';
  h+='<span class="lbl" style="margin-top:14px">Sessions a week</span><div class="chips">'+[2,3,4,5,6].map(n=>'<button class="chip" data-act="settarget" data-v="'+n+'" aria-pressed="'+(p.target===n)+'">'+n+'</button>').join('')+'</div>';
  h+='<span class="lbl" style="margin-top:14px">Planned days</span><div class="chips">'+dn.map((n,i)=>'<button class="chip" data-act="setday" data-v="'+i+'" aria-pressed="'+((p.days||[]).includes(i))+'">'+n+'</button>').join('')+'</div>';
  h+='<span class="lbl" style="margin-top:14px">Equipment for random sessions</span><div class="chips">'+eqn.map(x=>'<button class="chip" data-act="seteq" data-v="'+x[0]+'" aria-pressed="'+(p.eq[x[0]]!==false)+'">'+x[1]+'</button>').join('')+'</div>';
  h+='<p class="tiny muted" style="margin-top:12px">Already have a backup from another phone? Finish here, then restore it in Plan, Settings.</p>';
  h+='<button class="btn pri" style="width:100%;margin-top:14px" data-act="setupdone">Start</button></div></div>';
  return h;
}
