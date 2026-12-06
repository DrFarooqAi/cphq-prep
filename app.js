(function(){
"use strict";
var DOMAINS={
  QL:{n:"Quality Leadership and Integration",w:19},
  PI:{n:"Performance and Process Improvement",w:27},
  PH:{n:"Population Health and Care Transitions",w:11},
  DA:{n:"Health Data Analytics",w:26},
  PS:{n:"Patient Safety",w:18},
  QR:{n:"Quality Review and Accountability",w:16},
  RA:{n:"Regulatory and Accreditation",w:8}
};
// Interleave domains so the free questions cover every domain
var byD={};window.QB.forEach(function(q){(byD[q.d]=byD[q.d]||[]).push(q);});
var Q=[],more=true;for(var r=0;more;r++){more=false;Object.keys(DOMAINS).forEach(function(k){if(byD[k]&&byD[k][r]){Q.push(byD[k][r]);more=true;}});}
Q.forEach(function(q,i){q.id=i+1;});

var L="ABCDEFGH";
var PASS=70, SEC_PER_Q=180*60/125;

// ---------- unlock settings ----------
var FREE=25;              // questions 1..25 are open to everyone
var BLOCK=25;             // each code opens the next 25 questions
var CONTACT="Dr. Farooq"; // who students ask for the code
var CONTACT_URL="https://www.linkedin.com/in/dr-muhammadfarooq/";       // optional link shown in the lock message, e.g. your LinkedIn profile URL
// One code per block, stored as a short fingerprint so it is not readable in the page.
// To change a code: open the site, press F12 → Console, type  cphqHash("NEWCODE")  and paste the result here.
var CODES=["038dda5f","fd26e828","03df4ece","fd18e212"]; // 26-50, 51-75, 76-100, 101-125
function cphqHash(c){var x=5381;c=String(c).trim().toUpperCase();for(var i=0;i<c.length;i++){x=(Math.imul(x,33)^c.charCodeAt(i))>>>0;}return ("0000000"+x.toString(16)).slice(-8);}
window.cphqHash=cphqHash;
function openUpTo(){return Math.min(Q.length,FREE+level*BLOCK);}
function isLocked(q){return q.id>openUpTo();}
function lockHTML(x){
  var a=openUpTo()+1,b=Math.min(Q.length,a+BLOCK-1);
  var who=CONTACT_URL?'<a href="'+esc(CONTACT_URL)+'" target="_blank" rel="noopener">'+esc(CONTACT)+'</a>':'<b>'+esc(CONTACT)+'</b>';
  return '<div style="text-align:center;padding:10px 4px"><div style="font-size:34px">🔒</div><h2 style="margin:6px 0">Unlock questions '+a+'–'+b+'</h2>'+
  '<p class="muted" style="max-width:520px;margin:0 auto 14px">You have completed the open questions. To unlock the next '+(b-a+1)+', get your access code from '+who+' and enter it below.</p>'+
  '<form id="'+x+'Form" style="display:flex;gap:8px;max-width:440px;margin:0 auto;flex-wrap:wrap"><input id="'+x+'Code" autocomplete="off" required placeholder="Enter code" style="flex:1;min-width:200px;font:inherit;border:1px solid var(--line);border-radius:10px;padding:9px 12px;text-transform:uppercase"><button class="btn primary" type="submit">Unlock</button></form>'+
  '<p class="muted" id="'+x+'Msg" style="margin-top:10px">Free · one code for each set of '+BLOCK+' questions</p></div>';
}
function bindLock(x){
  var f=$(x+"Form");if(!f)return;
  f.onsubmit=function(e){e.preventDefault();var v=$(x+"Code").value;
    if(cphqHash(v)!==CODES[level]){$(x+"Msg").innerHTML='<span class="fail">That code is not valid for this set. Please check it with '+esc(CONTACT)+'.</span>';return;}
    level++;save("level",level);updStats();fillCounts();renderStudy();};
}
// ---------- storage (local only) ----------
function load(k,d){try{var v=localStorage.getItem("cphq_"+k);return v?JSON.parse(v):d;}catch(e){return d;}}
function save(k,v){try{localStorage.setItem("cphq_"+k,JSON.stringify(v));}catch(e){}}
var level=Math.min(4,load("level",0)), rev=load("rev",[]), notes=load("notes",{}), seen=load("seen",{}), hist=load("hist",[]);

// ---------- helpers ----------
function $(id){return document.getElementById(id);}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
var perms={};
function perm(q){if(!perms[q.id])perms[q.id]=shuffle(q.o.map(function(_,i){return i;}));return perms[q.id];}
function domainOptions(sel,withAll){
  var h=withAll?'<option value="ALL">All domains ('+Q.length+')</option>':"";
  Object.keys(DOMAINS).forEach(function(k){var c=Q.filter(function(q){return q.d===k;}).length;h+='<option value="'+k+'">'+DOMAINS[k].n+' ('+c+')</option>';});
  sel.innerHTML=h;
}
function fmt(s){s=Math.max(0,Math.round(s));var m=Math.floor(s/60),x=s%60;return (m<10?"0":"")+m+":"+(x<10?"0":"")+x;}

function updStats(){
$("stats").innerHTML='<span class="pill"><b>'+Q.length+'</b> original questions</span>'+'<span class="pill"><b>'+openUpTo()+'</b> unlocked</span>'+'<span class="pill"><b>7</b> exam domains</span><span class="pill">Pass mark <b>'+PASS+'%</b></span>';
}
updStats();

// ---------- mode switching ----------
var modeBtns=document.querySelectorAll(".mode");
function setMode(m){
  modeBtns.forEach(function(b){b.classList.toggle("active",b.dataset.mode===m);});
  ["study","exam","progress"].forEach(function(s){$(s).classList.toggle("hidden",s!==m);});
  if(m==="progress")renderProgress();
}
modeBtns.forEach(function(b){b.onclick=function(){if(exam&&exam.running&&b.dataset.mode!=="exam"&&!confirmLeave())return;setMode(b.dataset.mode);};});
function confirmLeave(){return true;} // exam keeps running in background; timer continues

// ---------- STUDY ----------
var st={list:[],i:0,revOnly:false,picked:null,shown:false};
domainOptions($("sDomain"),true);
function buildStudy(keepId){
  var d=$("sDomain").value;
  st.list=Q.filter(function(q){return (d==="ALL"||q.d===d)&&(!st.revOnly||rev.indexOf(q.id)>=0);});
  st.i=0;
  if(keepId){var k=st.list.findIndex(function(q){return q.id===keepId;});if(k>=0)st.i=k;}
  renderStudy();
}
function renderStudy(){
  $("revCount").textContent=rev.length;
  $("sRevOnly").classList.toggle("on",st.revOnly);
  var n=st.list.length;
  if(!n){$("sCard").innerHTML='<p class="muted">'+(st.revOnly?'Your revision list is empty for this filter. Tap ☆ on any question to add it.':'No questions in this filter.')+'</p>';$("sPos").textContent="";$("sBar").style.width="0";return;}
  var q=st.list[st.i], p=perm(q), inRev=rev.indexOf(q.id)>=0;
  $("sPos").textContent=(st.i+1)+" / "+n;
  $("sBar").style.width=((st.i+1)/n*100)+"%";
  $("sJump").max=n;
  if(isLocked(q)){$("sCard").innerHTML=lockHTML("s");bindLock("s");return;}
  var h='<div class="qmeta"><span class="qnum">Q'+q.id+'</span><span class="tag">'+DOMAINS[q.d].n+'</span><span class="tag t2">'+esc(q.t)+'</span>'+
    '<span style="flex:1"></span><button class="btn ghost'+(inRev?' on':'')+'" id="sRev">'+(inRev?'★ In revision':'☆ Add to revision')+'</button></div>';
  h+='<div class="qtext">'+esc(q.q)+'</div><div class="opts">';
  p.forEach(function(oi,pos){
    var cls="opt";
    if(st.shown){if(oi===q.a)cls+=" right";else if(oi===st.picked)cls+=" wrong";}
    else if(oi===st.picked)cls+=" sel";
    h+='<button class="'+cls+'" data-oi="'+oi+'"'+(st.shown?' disabled':'')+'><span class="k">'+L[pos]+'</span><span>'+esc(q.o[oi])+'</span></button>';
  });
  h+='</div>';
  if(!st.shown){
    h+='<div class="nav"><span class="muted">'+(st.picked===null?'Pick an answer, or reveal it directly.':'Answer selected.')+'</span><button class="btn primary" id="sShow">Show Answer &amp; Explanation</button></div>';
  }else{
    var ap=p.indexOf(q.a);
    var verdict=st.picked===null?'':(st.picked===q.a?' <span class="pass">· You got it right ✓</span>':' <span class="fail">· Your answer was '+L[p.indexOf(st.picked)]+'</span>');
    h+='<div class="reveal"><div class="answer">Correct answer: '+L[ap]+'. '+esc(q.o[q.a])+verdict+'</div>';
    if(q.tip)h+='<div class="tip">💡 <b>Memory tip:</b> '+esc(q.tip)+'</div>';
    h+='<p>'+esc(q.e)+'</p>';
    h+='<details><summary>Why are the other options wrong?</summary><ul>';
    p.forEach(function(oi,pos){if(oi!==q.a)h+='<li><b>'+L[pos]+'.</b> '+esc(q.w&&q.w[oi]?q.w[oi]:"Not the best answer.")+'</li>';});
    h+='</ul></details></div>';
  }
  h+='<details'+(notes[q.id]?' open':'')+'><summary>✎ My hint / note</summary><textarea id="sNote" placeholder="Write your own hint for this question. It is saved in this browser only.">'+esc(notes[q.id]||"")+'</textarea></details>';
  $("sCard").innerHTML=h;
  $("sCard").querySelectorAll(".opt").forEach(function(b){b.onclick=function(){st.picked=+b.dataset.oi;renderStudy();};});
  if($("sShow"))$("sShow").onclick=function(){st.shown=true;if(st.picked!==null){seen[q.id]=(st.picked===q.a);save("seen",seen);}renderStudy();};
  $("sRev").onclick=function(){var k=rev.indexOf(q.id);if(k>=0)rev.splice(k,1);else rev.push(q.id);save("rev",rev);if(st.revOnly)buildStudy();else renderStudy();};
  $("sNote").oninput=function(){var v=this.value.trim();if(v)notes[q.id]=this.value;else delete notes[q.id];save("notes",notes);};
}
function go(i){if(!st.list.length)return;st.i=(i+st.list.length)%st.list.length;st.picked=null;st.shown=false;renderStudy();window.scrollTo({top:$("study").offsetTop-10,behavior:"smooth"});}
$("sPrev").onclick=function(){go(st.i-1);};
$("sNext").onclick=function(){go(st.i+1);};
$("sShuffle").onclick=function(){st.list=shuffle(st.list);perms={};go(0);};
$("sGo").onclick=function(){var v=parseInt($("sJump").value,10);if(v>=1&&v<=st.list.length)go(v-1);};
$("sDomain").onchange=function(){st.picked=null;st.shown=false;buildStudy();};
$("sRevOnly").onclick=function(){st.revOnly=!st.revOnly;st.picked=null;st.shown=false;buildStudy();};
document.addEventListener("keydown",function(e){
  if(e.target.tagName==="TEXTAREA"||e.target.tagName==="INPUT"||e.target.tagName==="SELECT")return;
  var studyOn=!$("study").classList.contains("hidden"), examOn=exam&&exam.running&&!$("exam").classList.contains("hidden");
  if(e.key==="ArrowRight"){if(studyOn)go(st.i+1);else if(examOn)eGo(exam.i+1);}
  else if(e.key==="ArrowLeft"){if(studyOn)go(st.i-1);else if(examOn)eGo(exam.i-1);}
  else if(/^[a-dA-D]$/.test(e.key)){
    var pos=L.indexOf(e.key.toUpperCase());
    if(studyOn&&!st.shown){var q=st.list[st.i];if(q){st.picked=perm(q)[pos];renderStudy();}}
    else if(examOn){var eq=exam.qs[exam.i];exam.ans[exam.i]=perm(eq)[pos];renderExam();}
  }
});
buildStudy();

// ---------- EXAM ----------
var exam=null, tick=null;
domainOptions($("eDomain"),true);
function examPool(){var d=$("eDomain").value;return Q.filter(function(q){return (d==="ALL"||q.d===d)&&!isLocked(q);});}
function fillCounts(){
  var n=examPool().length;if(!n){$("eCount").innerHTML='<option value="0">0 questions</option>';$("eStart").disabled=true;updInfo();return;}$("eStart").disabled=false;var opts=[10,25,50,100].filter(function(c){return c<n;});
  var h=opts.map(function(c){return '<option value="'+c+'">'+c+' questions</option>';}).join("");
  h+='<option value="'+n+'" selected>'+n+' questions (all)</option>';
  $("eCount").innerHTML=h;updInfo();
}
function updInfo(){var c=+$("eCount").value;$("eInfo").textContent=c+" questions · "+Math.max(1,Math.round(c*SEC_PER_Q/60))+" minutes · "+PASS+"% to pass"+(openUpTo()>=Q.length?"":" · Uses your "+openUpTo()+" unlocked questions");
  $("eLock").innerHTML=openUpTo()>=Q.length?"":lockHTML("e");bindLock("e");}
$("eDomain").onchange=fillCounts;$("eCount").onchange=updInfo;fillCounts();

function stratified(pool,c){
  if($("eDomain").value!=="ALL"||c>=pool.length)return shuffle(pool).slice(0,c);
  // keep roughly the official domain mix
  var out=[],keys=Object.keys(DOMAINS),tot=125;
  keys.forEach(function(k){var take=Math.round(c*DOMAINS[k].w/tot);out=out.concat(shuffle(pool.filter(function(q){return q.d===k;})).slice(0,take));});
  var rest=shuffle(pool.filter(function(q){return out.indexOf(q)<0;}));
  while(out.length<c&&rest.length)out.push(rest.pop());
  return shuffle(out.slice(0,c));
}
$("eStart").onclick=function(){
  var c=+$("eCount").value, qs=stratified(examPool(),c);
  perms={};
  exam={qs:qs,ans:qs.map(function(){return null;}),flag:qs.map(function(){return false;}),i:0,running:true,limit:Math.round(c*SEC_PER_Q),start:Date.now(),domain:$("eDomain").value};
  $("eSetup").classList.add("hidden");$("eResult").classList.add("hidden");$("eRun").classList.remove("hidden");
  clearInterval(tick);tick=setInterval(updTimer,1000);updTimer();renderExam();
};
function remaining(){return exam.limit-(Date.now()-exam.start)/1000;}
function updTimer(){
  if(!exam||!exam.running)return;
  var r=remaining();$("eTimer").textContent=fmt(r);$("eTimer").classList.toggle("low",r<300);
  if(r<=0)finish(true);
}
function renderExam(){
  var q=exam.qs[exam.i],p=perm(q),n=exam.qs.length,a=exam.ans.filter(function(x){return x!==null;}).length;
  $("eAnswered").textContent=a;$("eLeft").textContent=n-a;
  var h='<div class="qmeta"><span class="qnum">Question '+(exam.i+1)+' of '+n+'</span><span class="tag">'+DOMAINS[q.d].n+'</span></div><div class="qtext">'+esc(q.q)+'</div><div class="opts">';
  p.forEach(function(oi,pos){h+='<button class="opt'+(exam.ans[exam.i]===oi?' sel':'')+'" data-oi="'+oi+'"><span class="k">'+L[pos]+'</span><span>'+esc(q.o[oi])+'</span></button>';});
  $("eCard").innerHTML=h+'</div>';
  $("eCard").querySelectorAll(".opt").forEach(function(b){b.onclick=function(){exam.ans[exam.i]=+b.dataset.oi;renderExam();};});
  $("eFlag").classList.toggle("on",exam.flag[exam.i]);
  $("ePrev").disabled=exam.i===0;
  $("eNext").textContent=exam.i===n-1?"Review & Submit":"Next →";
  var ph="";exam.qs.forEach(function(_,k){ph+='<button data-k="'+k+'" class="'+(exam.ans[k]!==null?'ans ':'')+(exam.flag[k]?'flag ':'')+(k===exam.i?'cur':'')+'">'+(k+1)+'</button>';});
  $("ePalette").innerHTML=ph;
  $("ePalette").querySelectorAll("button").forEach(function(b){b.onclick=function(){eGo(+b.dataset.k);};});
}
function eGo(i){if(i<0||i>=exam.qs.length)return;exam.i=i;renderExam();}
$("ePrev").onclick=function(){eGo(exam.i-1);};
$("eNext").onclick=function(){if(exam.i===exam.qs.length-1)$("eSubmit").focus();else eGo(exam.i+1);};
$("eFlag").onclick=function(){exam.flag[exam.i]=!exam.flag[exam.i];renderExam();};
$("eSubmit").onclick=function(){
  var un=exam.ans.filter(function(x){return x===null;}).length;
  var b=$("eSubmit");
  if(un&&!b.dataset.sure){b.dataset.sure="1";b.textContent="Submit anyway? ("+un+" blank)";setTimeout(function(){delete b.dataset.sure;b.textContent="Submit Exam";},5000);return;}
  delete b.dataset.sure;b.textContent="Submit Exam";finish(false);
};
function finish(timeUp){
  exam.running=false;clearInterval(tick);
  var n=exam.qs.length,right=0,by={};
  exam.qs.forEach(function(q,k){var ok=exam.ans[k]===q.a;if(ok)right++;by[q.d]=by[q.d]||{r:0,t:0};by[q.d].t++;if(ok)by[q.d].r++;});
  var pct=Math.round(right/n*100),used=Math.min(exam.limit,Math.round((Date.now()-exam.start)/1000));
  hist.unshift({date:new Date().toISOString(),n:n,right:right,pct:pct,domain:exam.domain,secs:used,by:by});hist=hist.slice(0,50);save("hist",hist);
  var passed=pct>=PASS;
  var h='<div class="card"><p class="muted" style="margin:0">'+(timeUp?'⏰ Time is up. Your exam was submitted automatically.':'Exam submitted.')+'</p>'+
    '<p class="score '+(passed?'pass':'fail')+'">'+pct+'%</p><p style="margin-top:0"><b>'+(passed?'Pass — well done!':'Not yet — keep practising, you are building the skill.')+'</b></p>'+
    '<div class="grid2"><div class="kpi"><span class="muted">Correct</span><b class="pass">'+right+'</b></div><div class="kpi"><span class="muted">Incorrect / blank</span><b class="fail">'+(n-right)+'</b></div><div class="kpi"><span class="muted">Total</span><b>'+n+'</b></div><div class="kpi"><span class="muted">Time used</span><b>'+fmt(used)+'</b></div></div>'+
    '<h3>Score by domain</h3><table><tr><th>Domain</th><th>Score</th><th></th></tr>';
  Object.keys(DOMAINS).forEach(function(k){if(!by[k])return;var p2=Math.round(by[k].r/by[k].t*100);h+='<tr><td>'+DOMAINS[k].n+'</td><td>'+by[k].r+'/'+by[k].t+' ('+p2+'%)</td><td style="width:35%"><div class="bar"><i style="width:'+p2+'%"></i></div></td></tr>';});
  h+='</table><div class="nav"><div class="grp"><button class="btn primary" id="rRetry">Retry Exam</button><button class="btn" id="rStudy">Back to Study Mode</button><button class="btn" id="rWrong">Add missed questions to revision</button></div></div></div>';
  h+='<div class="card"><h3 style="margin-top:0">Review your answers</h3><div class="toolbar"><select id="rFilter"><option value="all">All questions</option><option value="wrong" selected>Incorrect or blank only</option><option value="flag">Flagged only</option></select></div><div id="rList"></div></div>';
  $("eRun").classList.add("hidden");$("eResult").innerHTML=h;$("eResult").classList.remove("hidden");
  $("rRetry").onclick=function(){$("eResult").classList.add("hidden");$("eSetup").classList.remove("hidden");};
  $("rStudy").onclick=function(){setMode("study");};
  $("rWrong").onclick=function(){var c=0;exam.qs.forEach(function(q,k){if(exam.ans[k]!==q.a&&rev.indexOf(q.id)<0){rev.push(q.id);c++;}});save("rev",rev);renderStudy();this.textContent=c+" added to revision ✓";this.disabled=true;};
  $("rFilter").onchange=renderReview;renderReview();
  window.scrollTo({top:$("exam").offsetTop-10,behavior:"smooth"});
}
function renderReview(){
  var f=$("rFilter").value,h="";
  exam.qs.forEach(function(q,k){
    var ok=exam.ans[k]===q.a;
    if(f==="wrong"&&ok)return;if(f==="flag"&&!exam.flag[k])return;
    var p=perm(q);
    h+='<div style="border-top:1px solid var(--line);padding:14px 0"><div class="qmeta"><span class="qnum">Q'+(k+1)+'</span><span class="tag">'+DOMAINS[q.d].n+'</span>'+(ok?'<span class="pass">✓ Correct</span>':'<span class="fail">✗ '+(exam.ans[k]===null?'Not answered':'Incorrect')+'</span>')+(exam.flag[k]?' <span class="muted">⚑ flagged</span>':'')+'</div><div class="qtext" style="font-size:16px">'+esc(q.q)+'</div><div class="opts">';
    p.forEach(function(oi,pos){var c="opt";if(oi===q.a)c+=" right";else if(oi===exam.ans[k])c+=" wrong";h+='<button class="'+c+'" disabled><span class="k">'+L[pos]+'</span><span>'+esc(q.o[oi])+'</span></button>';});
    h+='</div>'+(q.tip?'<div class="tip">💡 '+esc(q.tip)+'</div>':'')+'<p>'+esc(q.e)+'</p></div>';
  });
  $("rList").innerHTML=h||'<p class="muted">Nothing to show for this filter. 🎉</p>';
}

// ---------- PROGRESS ----------
function renderProgress(){
  var att=Object.keys(seen).length,ok=Object.keys(seen).filter(function(k){return seen[k];}).length;
  var h='<h2 style="margin-top:0">My Progress</h2><p class="muted">Saved only in this browser on this device.</p><div class="grid2">'+
    '<div class="kpi"><span class="muted">Study questions answered</span><b>'+att+' / '+Q.length+'</b></div>'+
    '<div class="kpi"><span class="muted">Study accuracy</span><b>'+(att?Math.round(ok/att*100)+'%':'–')+'</b></div>'+
    '<div class="kpi"><span class="muted">Mock exams taken</span><b>'+hist.length+'</b></div>'+
    '<div class="kpi"><span class="muted">Best exam score</span><b>'+(hist.length?Math.max.apply(null,hist.map(function(x){return x.pct;}))+'%':'–')+'</b></div></div>';
  // domain accuracy across all exams
  var agg={};hist.forEach(function(x){Object.keys(x.by).forEach(function(k){agg[k]=agg[k]||{r:0,t:0};agg[k].r+=x.by[k].r;agg[k].t+=x.by[k].t;});});
  if(hist.length){
    h+='<h3>Domain strength (all mock exams)</h3><table><tr><th>Domain</th><th>Accuracy</th><th></th></tr>';
    Object.keys(DOMAINS).forEach(function(k){if(!agg[k])return;var p=Math.round(agg[k].r/agg[k].t*100);h+='<tr><td>'+DOMAINS[k].n+(p<PASS?' <span class="fail">· focus here</span>':'')+'</td><td>'+p+'%</td><td style="width:35%"><div class="bar"><i style="width:'+p+'%"></i></div></td></tr>';});
    h+='</table><h3>Exam history</h3><table><tr><th>Date</th><th>Focus</th><th>Score</th><th>Time</th></tr>';
    hist.forEach(function(x){h+='<tr><td>'+new Date(x.date).toLocaleString()+'</td><td>'+(x.domain==="ALL"?"All domains":DOMAINS[x.domain].n)+'</td><td class="'+(x.pct>=PASS?'pass':'fail')+'">'+x.right+'/'+x.n+' ('+x.pct+'%)</td><td>'+fmt(x.secs)+'</td></tr>';});
    h+='</table>';
  }else h+='<p class="muted" style="margin-top:16px">Take a mock exam to see your domain strengths here.</p>';
  h+='<div class="nav"><span></span><button class="btn" id="pReset">Reset all my progress</button></div>';
  $("pBody").innerHTML=h;
  $("pReset").onclick=function(){if(!this.dataset.sure){this.dataset.sure="1";this.textContent="Click again to delete all saved progress";return;}rev=[];notes={};seen={};hist=[];["rev","notes","seen","hist"].forEach(function(k){localStorage.removeItem("cphq_"+k);});renderProgress();renderStudy();};
}
})();
