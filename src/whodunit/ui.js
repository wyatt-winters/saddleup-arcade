/* ===== Whodunit UI: draws a MurdokuEngine puzzle, handles taps, saves, case files and the reveal ===== */
(function(){'use strict';
var E=MurdokuEngine,$=function(i){return document.getElementById(i);};
function q(ev,n){try{if(window.suQ)suQ(ev,n);}catch(e){}}
function lsg(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function lss(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function fmt(t){t=Math.max(0,Math.floor(t));var m=Math.floor(t/60),s=t%60;return m+':'+(s<10?'0':'')+s;}

/* ---------- theme ---------- */
function THK(){var d=document.documentElement,k=d.getAttribute('data-season')||d.getAttribute('data-skin')||'anime';return MDT[k]?k:'anime';}
var TK=THK(),T=MDT[TK];
function applyTheme(){TK=THK();T=MDT[TK];var f=$('felt').style,c=T.c;
  f.setProperty('--f1',c.felt[0]);f.setProperty('--f2',c.felt[1]);f.setProperty('--f3',c.felt[2]);f.setProperty('--rim',c.rim);
  f.setProperty('--paper',c.paper);f.setProperty('--ink',c.ink);f.setProperty('--wallc',c.wall);f.setProperty('--acc',c.acc);f.setProperty('--rugc',c.rug);}
try{new MutationObserver(function(){if(THK()!==TK){applyTheme();if(P)render();}}).observe(document.documentElement,{attributes:true,attributeFilter:['data-skin','data-season']});}catch(e){}

/* ---------- names for the puzzle in play ---------- */
var winT=null,P=null,S=null,prog=lsg('su_md_prog')||{d:{},cur:1,auto:true},armed=null,undo=[],tick=null,vis=true,lastT=0;
if(prog.auto===undefined)prog.auto=true;
function cName(i){return i===P.victim?T.v[P.victimPick][0]:T.s[P.cast[i]][0];}
function cGlyph(i){return i===P.victim?T.v[P.victimPick][1]:T.s[P.cast[i]][1];}
/* painted art for skins that have it (art/whodunit/<skin>/), emoji otherwise */
var WDART={classic:1,xmas:1,beach:1,comic:1,wasteland:1,vegas:1,pirate:1};
function artDir(){var k=TK==='anime'?'classic':TK;return WDART[k]?k:'';}
function artUrl(f){var d=artDir();return d?'https://saddleup-arcade.vercel.app/art/whodunit/'+d+'/'+f+'.webp?v=1':'';}
function cFile(i){return i===P.victim?'wd_v'+(P.victimPick+1):'wd_s'+(P.cast[i]+1);}
function cArt(i){var u=artUrl(cFile(i));return u?'<img class="ci" src="'+u+'" alt="" draggable="false">':cGlyph(i);}
function pArt(pr,mini){var u=artUrl('wd_'+pr);return u?'<img class="pi'+(mini?' mini':'')+'" src="'+u+'" alt="" draggable="false">':'<span class="pr'+(mini?' mini':'')+'">'+(T.g[pr]||'▪')+'</span>';}
function cCol(i){return i===P.victim?'#26262c':MD_TOK[P.cast[i]];}
function rName(k){return T.r[P.roomNames[k]];}
function rCol(k){return T.c.rooms[P.roomNames[k]];}
var NM={chars:function(i){return cName(i);},rooms:function(k){return rName(k);},props:null};
function clueTxt(qq){NM.props=T.p;return E.clueText(qq,NM);}

/* ---------- tutorial: a small hand-made case that teaches each rule ---------- */
function tutPuzzle(){var N=4,room=[0,0,1,1,0,0,1,1,2,2,2,2,2,2,2,2],blocked=new Array(16).fill(0),prop=new Array(16).fill('');
  blocked[5]=1;prop[5]='table';blocked[10]=1;prop[10]='plant';prop[13]='rug';prop[8]='chair';prop[3]='window';
  var adj=[],edge=[];for(var i=0;i<16;i++){var y=i/N|0,x=i%N,m={};edge.push(!y||!x||y===N-1||x===N-1);
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var Y=y+d[0],X=x+d[1];if(Y>=0&&Y<N&&X>=0&&X<N){var j=Y*N+X;if(prop[j]&&(blocked[j]||prop[j]==='window'))m[prop[j]]=1;}});adj.push(m);}
  return {level:0,tut:1,N:4,K:3,room:room,blocked:blocked,prop:prop,adj:adj,edge:edge,wside:{3:'n'},doors:{'5e':1,'5s':1,'7s':1},sol:[6,8,13,3],victim:3,killer:0,
    tier:0,tierName:'Tutorial',cast:[0,1,2],victimPick:0,roomNames:[2,6,0],
    clues:[{t:'on',a:2,p:'rug'},{t:'on',a:1,p:'chair'},{t:'empty',r:0},{t:'on',a:3,p:'window'}]};}
var TUT=null;/* {step} while the tutorial runs */
function tutSteps(){var J=cName(0),B=cName(1),D=cName(2),V=cName(3);return [
  {t:'<b>Welcome, detective.</b> '+esc(V)+' has been found dead. Your job: work out where all '+P.N+' people were standing, and the killer reveals themselves.',next:1},
  {t:'<b>Rule 1:</b> every <b>row</b> and every <b>column</b> holds exactly one person. So once someone is placed, nobody else can share their row or column.',next:1,hl:{cells:[0,1,2,3,4,8,12]}},
  {t:'<b>Rule 2:</b> nobody can stand on blocked furniture like a '+esc(T.p.table.replace(/^an? /,''))+' or a '+esc(T.p.plant.replace(/^an? /,''))+'. Rugs, chairs, beds and windows are fine to stand on.',next:1,hl:{cells:[5,10]}},
  {t:'<b>Rule 3:</b> the victim was alone in a room with <b>exactly one suspect</b>. That suspect is the killer. Every other room holds nobody, or suspects only.',next:1},
  {t:'Read <b>'+esc(D)+'</b>\'s statement: they were on '+esc(T.p.rug)+'. There is only one. <b>Tap '+esc(D)+'\'s face</b> in the statements, then <b>tap the rug</b>.',hl:{cells:[13],face:2,clue:0},done:function(){return S.pl[2]===13;}},
  {t:'Nice. See the faint <b>✕</b> marks? <b>Auto-X</b> crossed out '+esc(D)+'\'s row and column for you. Tap any empty square once to cross it out yourself; tap it again to pick who stood there.',next:1},
  {t:'<b>'+esc(B)+'</b> was sitting in '+esc(T.p.chair)+'. There is only one open chair. Place '+esc(B)+' there.',hl:{cells:[8],face:1,clue:1},done:function(){return S.pl[1]===8;}},
  {t:'The notes say <b>nobody was in the '+esc(rName(0))+'</b>, and it is already crossed out. Now <b>'+esc(V)+'</b> was standing at '+esc(T.p.window)+'. Windows sit in the outer wall. Place the victim there.',hl:{cells:[3],face:3,clue:3},done:function(){return S.pl[3]===3;}},
  {t:'One person is left: <b>'+esc(J)+'</b>. Only one square fits every rule, and it puts them alone in the '+esc(rName(1))+' with the victim. Place '+esc(J)+' to close the case.',hl:{cells:[6],face:0},done:function(){return S.pl[0]===6;}}
];}
function startTut(){if(S&&!S.tut)saveS();stop();P=tutPuzzle();S={lvl:0,tut:1,pl:[-1,-1,-1,-1],x:{},n:{},memo:'',t:0,done:0,st:{},hints:0};TUT={step:0};armed=null;undo=[];closePicker();clearTimeout(winT);$('sheet').classList.add('hide');$('lsheet').classList.add('hide');render();layout();clock();}
function tutAdvance(){var st=tutSteps()[TUT.step];if(st&&st.done&&st.done()){TUT.step++;render();}}
function endTut(go){TUT=null;prog.tut=1;saveProg();load(go||prog.cur||1);}

/* ---------- saving ---------- */
function key(L){return 'su_md_lv_'+L;}
function saveS(){if(S&&!S.tut)lss(key(S.lvl),{pl:S.pl,x:S.x,n:S.n,memo:S.memo,t:Math.round(S.t),done:S.done,st:S.st,hints:S.hints});}
function saveProg(){lss('su_md_prog',prog);}
var cache={};function puzzle(L){return cache[L]||(cache[L]=E.generate(L));}
function load(L){TUT=null;if(S)saveS();stop();L=Math.max(1,Math.min(E.LEVELS,L|0));P=puzzle(L);prog.cur=L;saveProg();
  var sv=lsg(key(L));S={lvl:L,pl:new Array(P.N).fill(-1),x:{},n:{},memo:'',t:0,done:0,st:{},hints:0};
  if(sv&&sv.pl&&sv.pl.length===P.N){S.pl=sv.pl;S.x=sv.x||{};S.t=sv.t||0;S.done=sv.done||0;S.st=sv.st||{};S.hints=sv.hints||0;S.n=sv.n||{};S.memo=sv.memo||'';}
  armed=null;undo=[];closePicker();clearTimeout(winT);$('sheet').classList.add('hide');render();layout();clock();}

/* ---------- drawing ---------- */
var grid=$('grid'),walls=$('walls'),rl=$('rlabels'),C=58;
/* how much screen is really left below the board, even inside the arcade's nested frames */
function screenBox(){var w=window,top=0,h=window.innerHeight,W=window.innerWidth;
  try{var el=$('gwrap');top=el.getBoundingClientRect().top+(w.scrollY||0);
    while(w.frameElement&&w.parent&&w.parent!==w){var fr=w.frameElement.getBoundingClientRect();w=w.parent;top+=fr.top+(w.scrollY||0);}
    h=w.innerHeight;W=Math.min(W,w.innerWidth);top-=(w.scrollY||0)?0:0;}catch(e){}
  return {h:h,top:top,w:W};}
function layout(){if(!P)return;var felt=$('felt'),fw=felt.clientWidth-28,wide=window.innerWidth>900;
  var sideW=wide?Math.round(Math.max(340,Math.min(520,fw*.27))):0;felt.style.setProperty('--sidew',sideW+'px');
  var sb=screenBox(),availW=wide?fw-sideW-26:fw-4,availH=wide?sb.h-Math.max(0,Math.min(sb.top,sb.h*.45))-64:availW;
  if(availH<260)availH=Math.max(260,sb.h*.6);
  C=Math.floor(Math.min((availW-18)/P.N,(availH-18)/P.N,170));C=Math.max(38,C);grid.style.setProperty('--c',C+'px');
  var bw=C*P.N+18;$('case').style.maxWidth=wide?Math.max(bw,420)+'px':'';
  felt.classList.toggle('bigc',C>=64);felt.style.setProperty('--cs',Math.min(1.35,Math.max(1,C/80)).toFixed(2));drawWalls();
  var gh=$('gwrap').offsetHeight+$('case').offsetHeight+10;$('clues').style.maxHeight=wide?Math.max(200,gh-60-(document.querySelector('.memo')?document.querySelector('.memo').offsetHeight:0))+'px':'none';}
window.addEventListener('resize',layout);
function render(){var N=P.N,h='',i;applyTheme();
  grid.style.gridTemplateColumns='repeat('+N+',var(--c))';
  var at={},res=E.check(P,S.pl),killerShow=S.done;S.pl.forEach(function(c,k){if(c>=0)at[c]=k;});
  var rowHas={},colHas={};S.pl.forEach(function(c){if(c>=0){rowHas[c/N|0]=1;colHas[c%N]=1;}});
  var vr=S.done?P.room[P.sol[P.victim]]:-1;
  for(i=0;i<N*N;i++){var y=i/N|0,x=i%N,pr=P.prop[i],cls='cell'+(P.blocked[i]?' blk':'')+(pr==='rug'?' rug':'')+(armed!==null&&!P.blocked[i]?' armed':'')+(vr>=0&&P.room[i]===vr?' vroom':'');
    var inner='';
    if(P.blocked[i]){cls+=' f'+(P.roomNames[P.room[i]]%4);}
    if(P.blocked[i])inner=pr==='table'&&!artDir()?'<span class="tbl" style="--tb:'+(T.c.tbl||'#8b5a2b')+'"><i></i></span>':pArt(pr);
    else{var tk=at[i];cls+=' f'+(P.roomNames[P.room[i]]%4);
      if((pr==='bed'||pr==='chair'))inner+=pArt(pr,tk!=null);
      if(tk!=null){inner+='<div class="tok'+(tk===P.victim?' vic':'')+(res.bad[tk]?' bad':'')+'" style="--tc:'+cCol(tk)+'" title="'+esc(cName(tk))+'">'+cArt(tk)+(killerShow&&tk===P.killer?'<span class="kn">🔪</span>':'')+'<b class="tn">'+esc(cName(tk).split(' ').slice(-1)[0])+'</b></div>';}
      else{var nl=S.n[i];if(nl&&nl.length)inner+='<div class="nts">'+nl.map(function(k){return '<i style="--tc:'+cCol(k)+'" title="'+esc(cName(k))+'">'+(artDir()?cArt(k):'<b>'+esc(cName(k).charAt(0))+'</b>')+'</i>';}).join('')+'</div>';}
      if(tk==null&&S.x[i])inner+='<span class="xm">✕</span>';
      else if(tk==null&&prog.auto&&(rowHas[y]||colHas[x]))inner+='<span class="xm auto">✕</span>';}
    h+='<div class="'+cls+'" data-i="'+i+'" style="--rc:'+rCol(P.room[i])+'" title="'+esc(rName(P.room[i])+(pr?' · '+T.p[pr]:''))+'">'+inner+'</div>';}
  grid.innerHTML=h;drawWalls();if(TUT)setTimeout(layout,0);
  /* the case card */
  if(TUT){var stp=tutSteps(),cur=stp[Math.min(TUT.step,stp.length-1)];
    $('case').innerHTML='<div class="coach"><div class="cn">'+(TUT.step+1)+'/'+stp.length+'</div><div class="ct">'+cur.t+'</div><div class="cb">'+(cur.next?'<button type="button" class="cnext" id="cNext">Next ▸</button>':'')+'<button type="button" class="cskip" id="cSkip">Skip tutorial</button></div></div>';
    $('case').classList.add('tutc');}
  else{$('case').classList.remove('tutc');
  $('case').innerHTML='<div class="vt">'+cArt(P.victim)+'</div><div><b>'+esc(cName(P.victim))+'</b> was found dead at '+esc(T.place)+'.<small>'+(S.done?'Case closed: '+esc(cName(P.killer))+' did it.':'Who was alone with them? Place all '+P.N+' people to find out.')+'</small></div>';}
  $('sub2').textContent=P.tut?'Tutorial · '+N+'×'+N:'Case #'+P.level+' · '+P.tierName+' · '+N+'×'+N;
  var hl=TUT&&tutSteps()[TUT.step]&&tutSteps()[TUT.step].hl;
  if(hl){(hl.cells||[]).forEach(function(c){var el=grid.querySelector('.cell[data-i="'+c+'"]');if(el)el.classList.add('hl');});}
  $('legend').innerHTML=Array.from({length:P.K},function(_,k){return '<span><i style="background:'+rCol(k)+'"></i>'+esc(rName(k))+'</span>';}).join('');
  $('bAuto').classList.toggle('on',!!prog.auto);$('bHint').disabled=!!S.done;$('bUndo').disabled=!undo.length||!!S.done;
  $('tip').textContent=notesMode?'Notes mode: tap a square to mark who might have stood there. Tap ✏️ Notes again to go back.':armed!==null?'Now tap a square for '+cName(armed)+'.':'Tap a square to cross it out, tap again to put someone there. Or tap a face in the statements, then a square.';
  renderClues(res);
  if(hl){if(hl.face!=null){var f=$('clues').querySelector('.fc[data-c="'+hl.face+'"]');if(f)f.classList.add('hl');}if(hl.clue!=null){var l=$('clues').querySelector('li[data-q="'+hl.clue+'"]');if(l)l.classList.add('hl');}}}
function drawWalls(){if(!P)return;var N=P.N,W=N*C,s='',i,wc=(getComputedStyle($('felt')).getPropertyValue('--wallc')||'#3a2412').trim(),ww=Math.max(5,C*.13);
  walls.setAttribute('width',W);walls.setAttribute('height',W);walls.setAttribute('viewBox','0 0 '+W+' '+W);
  function ln(x1,y1,x2,y2){s+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+wc+'" stroke-width="'+ww+'" stroke-linecap="round"/><line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="rgba(255,255,255,.22)" stroke-width="'+Math.max(1,ww*.22)+'" stroke-linecap="round" transform="translate(-'+(ww*.18)+',-'+(ww*.18)+')"/>';}
  function seg(x1,y1,x2,y2,door){if(!door){ln(x1,y1,x2,y2);return;}
    var gx=(x2-x1)*.22,gy=(y2-y1)*.22;ln(x1,y1,x1+gx,y1+gy);ln(x2-gx,y2-gy,x2,y2);
    /* the doorway: a gap with a worn threshold */
    var tx=Math.min(x1+gx,x2-gx),ty=Math.min(y1+gy,y2-gy),tw=Math.abs((x2-gx)-(x1+gx)),th=Math.abs((y2-gy)-(y1+gy)),tk=ww*.55;
    s+='<rect x="'+(tw?tx:tx-tk/2)+'" y="'+(th?ty:ty-tk/2)+'" width="'+(tw||tk)+'" height="'+(th||tk)+'" rx="2" fill="rgba(120,80,40,.35)"/>';}
  for(i=0;i<N*N;i++){var y=i/N|0,x=i%N;
    if(x<N-1&&P.room[i]!==P.room[i+1])seg((x+1)*C,y*C,(x+1)*C,(y+1)*C,P.doors[i+'e']);
    if(y<N-1&&P.room[i]!==P.room[i+N])seg(x*C,(y+1)*C,(x+1)*C,(y+1)*C,P.doors[i+'s']);}
  /* windows sit in the outer wall */
  Object.keys(P.wside).forEach(function(k){var i2=+k,y2=i2/N|0,x2=i2%N,sd=P.wside[k],a=C*.18,b=C*.64,r;
    if(sd==='n')r=[x2*C+a,-8,b,8];else if(sd==='s')r=[x2*C+a,W,b,8];else if(sd==='w')r=[-8,y2*C+a,8,b];else r=[W,y2*C+a,8,b];
    var hz=sd==='n'||sd==='s';
    s+='<rect x="'+r[0]+'" y="'+r[1]+'" width="'+r[2]+'" height="'+r[3]+'" rx="1.5" fill="#7dd3fc" stroke="#f1e2c0" stroke-width="2"/>'+
      '<line x1="'+(hz?r[0]+r[2]/2:r[0])+'" y1="'+(hz?r[1]:r[1]+r[3]/2)+'" x2="'+(hz?r[0]+r[2]/2:r[0]+r[2])+'" y2="'+(hz?r[1]+r[3]:r[1]+r[3]/2)+'" stroke="#f1e2c0" stroke-width="2"/>'+
      '<line x1="'+(r[0]+2)+'" y1="'+(r[1]+2)+'" x2="'+(r[0]+(hz?r[2]*.3:r[2]-2))+'" y2="'+(r[1]+(hz?2:r[3]*.3))+'" stroke="rgba(255,255,255,.8)" stroke-width="1.5"/>';
    /* a little patch of daylight on the floor */
    var cx2=x2*C,cy2=y2*C;s+='<rect x="'+(cx2+3)+'" y="'+(cy2+3)+'" width="'+(C-6)+'" height="'+(C-6)+'" rx="6" fill="url(#sun'+sd+')"/>';});
  s='<defs>'+['n','s','e','w'].map(function(d){var g={n:'x1="0" y1="0" x2="0" y2="1"',s:'x1="0" y1="1" x2="0" y2="0"',w:'x1="0" y1="0" x2="1" y2="0"',e:'x1="1" y1="0" x2="0" y2="0"'}[d];return '<linearGradient id="sun'+d+'" '+g+'><stop offset="0" stop-color="#fff7c2" stop-opacity=".55"/><stop offset="1" stop-color="#fff7c2" stop-opacity="0"/></linearGradient>';}).join('')+'</defs>'+s;
  walls.innerHTML=s;walls.style.width=W+'px';walls.style.height=W+'px';
  /* room names on the board */
  var seen={},lh='';for(i=0;i<N*N;i++){var k=P.room[i];if(seen[k])continue;seen[k]=1;var y3=i/N|0,x3=i%N,run=1;while(x3+run<N&&P.room[i+run]===k)run++;
    lh+='<span style="left:'+(x3*C+5)+'px;top:'+(y3*C+4)+'px;max-width:'+(run*C-12)+'px;--rc:'+rCol(k)+'">'+esc(rName(k))+'</span>';}
  rl.innerHTML=lh;}

/* ---------- statements ---------- */
function holds(qq){var N=P.N,pl=S.pl,a=qq.a!=null?pl[qq.a]:0,b=qq.b!=null?pl[qq.b]:0;if(a<0||b<0)return null;var rm=P.room;
  function cnt(k){var n=0;pl.forEach(function(c){if(c>=0&&rm[c]===k)n++;});return n;}
  switch(qq.t){case 'in':return rm[a]===qq.r;case 'notin':return rm[a]!==qq.r;case 'on':return P.prop[a]===qq.p;case 'adj':return !!P.adj[a][qq.p];
    case 'row':return (a/N|0)===qq.k;case 'col':return a%N===qq.k;case 'edge':return P.edge[a];case 'notedge':return !P.edge[a];
    case 'alone':return cnt(rm[a])===1;case 'above':return (a/N|0)<(b/N|0);case 'left':return a%N<b%N;case 'same':return rm[a]===rm[b];case 'diff':return rm[a]!==rm[b];
    case 'empty':return pl.every(function(c){return c>=0;})?cnt(qq.r)===0:null;case 'count':return pl.every(function(c){return c>=0;})?cnt(qq.r)===qq.k:null;}return null;}
function renderClues(res){var h='',full=res.full&&!S.done,order=[P.victim];for(var i=0;i<P.N;i++)if(i!==P.victim)order.push(i);
  function li(qi){var qq=P.clues[qi],bad=full&&holds(qq)===false;return '<li data-q="'+qi+'" class="'+(S.st[qi]?'st':'')+'"'+(bad?' style="color:#b91c1c;font-weight:800"':'')+'>'+esc(clueTxt(qq))+(bad?' ✗':'')+'</li>';}
  order.forEach(function(c){var L=[];P.clues.forEach(function(qq,qi){if(qq.a===c)L.push(qi);});
    h+='<div class="who'+(armed===c?' armed':'')+'"><div class="fc'+(c===P.victim?' vic':'')+(S.pl[c]>=0?' on':'')+'" data-c="'+c+'" style="--tc:'+cCol(c)+'" title="Pick up '+esc(cName(c))+'">'+cArt(c)+'</div><div><div class="nm">'+esc(cName(c))+(c===P.victim?'<em>Victim</em>':'')+(S.done&&c===P.killer?'<em>Killer</em>':'')+'</div><ul>'+(L.length?L.map(li).join(''):'<li class="none">No statement.</li>')+'</ul></div></div>';});
  var G=[];P.clues.forEach(function(qq,qi){if(qq.a==null)G.push(qi);});
  if(G.length)h+='<div class="who notes"><div class="fc">🕵️</div><div><div class="nm">Detective\'s notes</div><ul>'+G.map(li).join('')+'</ul></div></div>';
  $('clues').innerHTML=h;var mp=$('memo');if(mp&&document.activeElement!==mp)mp.value=S.memo||'';}
$('case').addEventListener('click',function(e){if(e.target.id==='cNext'&&TUT){TUT.step++;render();}else if(e.target.id==='cSkip')endTut();});
var memoT=null;$('memo').addEventListener('input',function(){S.memo=this.value.slice(0,4000);clearTimeout(memoT);memoT=setTimeout(saveS,400);});
$('clues').addEventListener('click',function(e){var f=e.target.closest('.fc[data-c]');if(f&&!S.done){var c=+f.getAttribute('data-c');armed=armed===c?null:c;closePicker();render();return;}
  var l=e.target.closest('li[data-q]');if(l){var qi=+l.getAttribute('data-q');if(S.st[qi])delete S.st[qi];else S.st[qi]=1;saveS();l.classList.toggle('st',!!S.st[qi]);}});

/* ---------- moves ---------- */
function snap(){undo.push(JSON.stringify({pl:S.pl,x:S.x,n:S.n}));if(undo.length>200)undo.shift();}
function placeAt(c,cell){snap();for(var k=0;k<P.N;k++)if(S.pl[k]===cell)S.pl[k]=-1;S.pl[c]=cell;delete S.x[cell];start();sfx('place');after();}
function clearAt(cell){snap();for(var k=0;k<P.N;k++)if(S.pl[k]===cell)S.pl[k]=-1;delete S.x[cell];sfx('tick');after();}
function crossAt(cell){snap();S.x[cell]=1;start();sfx('tick');after();}
function after(){saveS();if(TUT)tutAdvance();var r=E.check(P,S.pl);render();
  if(r.solved)win();else if(r.full){var bad=Object.keys(r.bad).length;toast(bad?'Two people share a row or column.':'Everyone is placed, but the story doesn\'t fit. Check the red statements.');sfx('no');}}
grid.addEventListener('click',function(e){var el=e.target.closest('.cell');if(!el||!P||S.done)return;var i=+el.getAttribute('data-i');
  if(P.blocked[i]){toast('Nobody can stand on '+T.p[P.prop[i]]+'.');return;}
  if(armed!==null){var c=armed;armed=null;placeAt(c,i);return;}
  if(notesMode){openPicker(i,el,true);return;}
  var occ=S.pl.indexOf(i);
  if(occ>=0||S.x[i])openPicker(i,el);else crossAt(i);});
grid.addEventListener('contextmenu',function(e){var el=e.target.closest('.cell');if(!el||S.done)return;e.preventDefault();var i=+el.getAttribute('data-i');if(S.pl.indexOf(i)>=0||S.x[i])clearAt(i);});

/* quick picker */
var pk=$('picker'),pkCell=-1;
var pkNotes=false;
function openPicker(i,el,notes){pkCell=i;pkNotes=!!notes;var cur=S.n[i]||[],h='<div class="ph">'+(notes?'✏️ Notes: who <b>might</b> have been here?':'Who was standing here?')+'</div>',order=[];for(var k=0;k<P.N;k++)if(k!==P.victim)order.push(k);order.push(P.victim);
  order.forEach(function(k){h+='<button type="button" data-c="'+k+'" class="'+(notes?(cur.indexOf(k)>=0?'non':''):(S.pl[k]>=0&&S.pl[k]!==i?'used':''))+'"><i style="--tc:'+cCol(k)+(k===P.victim?';box-shadow:0 0 0 2px #dc2626':'')+'">'+cArt(k)+'</i>'+esc(cName(k))+'</button>';});
  h+=notes?'<button type="button" class="wide" data-a="nclear">Clear notes here</button><button type="button" class="wide" data-a="ndone">Done</button>':'<button type="button" class="wide" data-a="x">✕ Cross it out</button><button type="button" class="wide" data-a="note">✏️ Add notes</button><button type="button" class="wide" data-a="clear">Clear the square</button>';
  pk.innerHTML=h;pk.classList.remove('hide');
  var fr=$('felt').getBoundingClientRect(),r=el.getBoundingClientRect(),w=pk.offsetWidth,hh=pk.offsetHeight;
  var x=Math.min(Math.max(6,r.left-fr.left+r.width/2-w/2),fr.width-w-6),y=r.bottom-fr.top+6;if(y+hh>fr.height-6)y=Math.max(6,r.top-fr.top-hh-6);
  pk.style.left=x+'px';pk.style.top=y+'px';}
function closePicker(){pk.classList.add('hide');pkCell=-1;}
pk.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var i=pkCell;
  if(pkNotes){var a=b.getAttribute('data-a');if(a==='ndone'){closePicker();return;}snap();
    if(a==='nclear')delete S.n[i];else{var k=+b.getAttribute('data-c'),L=(S.n[i]||[]).slice(),j=L.indexOf(k);if(j>=0)L.splice(j,1);else{L.push(k);L.sort(function(x,y){return x-y;});}if(L.length)S.n[i]=L;else delete S.n[i];b.classList.toggle('non',j<0);}
    saveS();sfx('tick');render();if(a==='nclear'){closePicker();}return;}
  if(b.getAttribute('data-a')==='note'){closePicker();var el2=grid.querySelector('.cell[data-i="'+i+'"]');if(el2)openPicker(i,el2,true);return;}
  closePicker();
  if(b.hasAttribute('data-c'))placeAt(+b.getAttribute('data-c'),i);else if(b.getAttribute('data-a')==='x'){snap();for(var k=0;k<P.N;k++)if(S.pl[k]===i)S.pl[k]=-1;S.x[i]=1;sfx('tick');after();}else clearAt(i);});
document.addEventListener('pointerdown',function(e){if(!pk.classList.contains('hide')&&!e.target.closest('#picker')&&!e.target.closest('.cell'))closePicker();});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){closePicker();if(armed!==null){armed=null;render();}}
  if((e.key==='z'||e.key==='Z')&&(e.ctrlKey||e.metaKey)){e.preventDefault();doUndo();}});

/* ---------- buttons ---------- */
function doUndo(){if(!undo.length||S.done)return;var u=JSON.parse(undo.pop());S.pl=u.pl;S.x=u.x;S.n=u.n||{};saveS();render();}
$('bUndo').onclick=doUndo;
$('bAuto').onclick=function(){prog.auto=!prog.auto;saveProg();render();toast(prog.auto?'Auto-X on: rows and columns cross out for you':'Auto-X off');};
$('bReset').onclick=function(){if(S.done){S.done=0;S.t=0;S.hints=0;}snap();S.pl=new Array(P.N).fill(-1);S.x={};S.n={};S.st={};armed=null;saveS();render();};
$('bHint').onclick=function(){if(S.done)return;if(S.tut){toast('Follow the coach above the board.');return;}var wrong=[];for(var k=0;k<P.N;k++)if(S.pl[k]!==P.sol[k])wrong.push(k);if(!wrong.length)return;
  var c=wrong[Math.floor(Math.random()*wrong.length)];S.t+=30;S.hints++;toast(cName(c)+' goes here (+30 seconds)');placeAt(c,P.sol[c]);clock();};

/* ---------- clock ---------- */
function clock(){$('clock').textContent=fmt(S?S.t:0);}
function start(){if(tick||!S||S.done)return;lastT=Date.now();tick=setInterval(function(){if(!vis||document.hidden){lastT=Date.now();return;}var n=Date.now();S.t+=(n-lastT)/1000;lastT=n;clock();if(Math.floor(S.t)%5===0)saveS();},250);}
function stop(){clearInterval(tick);tick=null;}
window.addEventListener('message',function(e){var d=e.data;if(d&&d.arcade==='visible'){vis=!!d.on;lastT=Date.now();}});
document.addEventListener('visibilitychange',function(){lastT=Date.now();});

/* ---------- the reveal ---------- */
function win(){if(S.tut){S.done=1;TUT=null;render();sfx('win');prog.tut=1;saveProg();
    winT=setTimeout(function(){$('ovT').textContent=cName(P.killer)+' did it!';$('ovTime').textContent='Tutorial done';
      $('ovP').innerHTML='<b>'+esc(cName(P.killer))+'</b> was the only suspect alone with <b>'+esc(cName(P.victim))+'</b>. That\'s the whole game: read the statements, cross out what can\'t work, and the killer falls out.';
      $('sP').textContent=Object.keys(prog.d).length;$('sTier').textContent='–';$('sB').textContent='–';$('bNext').textContent='Start Case #'+(prog.cur||1);showSheet('sheet');},1500);return;}
  S.done=1;S.t=Math.round(S.t);stop();saveS();armed=null;
  var L=P.level,first=!prog.d[L];var tt=Math.max(1,S.t);if(!prog.d[L]||tt<prog.d[L])prog.d[L]=tt;saveProg();q('win',1);if(P.tier>=2)q('hard',1);
  render();clock();sfx('win');
  winT=setTimeout(function(){var tierDone=0,lo=[1,51,101,151][P.tier];for(var k=lo;k<lo+50;k++)if(prog.d[k])tierDone++;
    $('ovT').textContent=cName(P.killer)+' did it!';$('ovTime').textContent=fmt(S.t);
    $('ovP').innerHTML='Solved. <b>'+esc(cName(P.killer))+'</b> was alone with <b>'+esc(cName(P.victim))+'</b> in the <b>'+esc(rName(P.room[P.sol[P.victim]]))+'</b>.<br>Case #'+L+' · '+P.tierName+(S.hints?' · '+S.hints+' hint'+(S.hints>1?'s':''):' · no hints')+(first?'':' · replay');
    $('sP').textContent=Object.keys(prog.d).length;$('sTier').textContent=tierDone+'/50';$('sB').textContent=fmt(prog.d[L]);
    $('bNext').textContent=L<E.LEVELS?'Next case: #'+(L+1):'Back to case files';showSheet('sheet');},1500);}
$('bNext').onclick=function(){$('sheet').classList.add('hide');if(P.tut){endTut();return;}if(P.level<E.LEVELS)load(P.level+1);else openLevels();};
$('bClose').onclick=function(){$('sheet').classList.add('hide');};

/* ---------- case files ---------- */
var lvTier=0;
function showSheet(id){var sh=$(id);sh.classList.remove('hide');var bx=sh.querySelector('.box');try{bx.scrollIntoView({block:'nearest',behavior:'smooth'});}catch(e){}}
function openLevels(){lvTier=E.tierFor(P?P.level:prog.cur||1);drawLevels();showSheet('lsheet');}
function drawLevels(){var tot=Object.keys(prog.d).length,lo=[1,51,101,151];
  $('lsum').innerHTML='<b>'+tot+'</b> of 200 cases solved. Cases 1–50 are 5×5, 51–130 are 6×6 and 131–200 are 7×7.';
  $('tiers').innerHTML=E.TIERS.map(function(n,t){var d=0;for(var k=lo[t];k<lo[t]+50;k++)if(prog.d[k])d++;return '<button type="button" data-t="'+t+'" class="'+(t===lvTier?'on':'')+'">'+n+'<small>'+d+'/50</small></button>';}).join('');
  var h='';for(var L=lo[lvTier];L<lo[lvTier]+50;L++){var dn=prog.d[L],sv=!dn&&lsg(key(L)),ip=sv&&sv.pl&&sv.pl.some(function(c){return c>=0;});
    h+='<button type="button" data-l="'+L+'" class="'+(dn?'done':'')+(P&&P.level===L?' cur':'')+(ip?' prog':'')+'" title="Case #'+L+' · '+E.sizeFor(L)+'×'+E.sizeFor(L)+(dn?' · best '+fmt(dn):'')+'">'+L+(dn?'<small>'+fmt(dn)+'</small>':'')+'</button>';}
  $('lgrid').innerHTML=h;}
$('tiers').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;lvTier=+b.getAttribute('data-t');drawLevels();});
$('lgrid').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;$('lsheet').classList.add('hide');load(+b.getAttribute('data-l'));});
var notesMode=false;$('bNotes').onclick=function(){notesMode=!notesMode;armed=null;closePicker();$('bNotes').classList.toggle('on',notesMode);render();toast(notesMode?'Notes on: tap a square to mark who might have been there':'Notes off');};
$('bLevels').onclick=openLevels;$('bTut').onclick=startTut;$('bLClose').onclick=function(){$('lsheet').classList.add('hide');};

/* ---------- sound ---------- */
var AC=null;function ac(){if(window.__suMute)return null;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();}catch(e){return null;}return AC;}
function vol(){try{return window.__suVol?__suVol.get():1;}catch(e){return 1;}}
function tone(f,t0,d,type,g){var a=ac();if(!a)return;var o=a.createOscillator(),gn=a.createGain(),t=a.currentTime+t0;o.type=type||'triangle';o.frequency.setValueAtTime(f,t);
  gn.gain.setValueAtTime(0.0001,t);gn.gain.exponentialRampToValueAtTime((g||.12)*vol()+.0001,t+.015);gn.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(gn);gn.connect(a.destination);o.start(t);o.stop(t+d+.05);}
function sfx(k){if(k==='place'){tone(660,0,.12);tone(990,.05,.14);}else if(k==='tick')tone(320,0,.06,'square',.05);else if(k==='no'){tone(220,0,.18,'sawtooth',.06);tone(180,.12,.22,'sawtooth',.06);}
  else if(k==='win'){tone(196,0,.5,'sawtooth',.05);tone(185,.22,.5,'sawtooth',.05);[523,659,784,1047].forEach(function(f,i){tone(f,.7+i*.12,.35,'triangle',.13);});tone(1319,1.25,.7,'triangle',.12);tone(784,1.25,.7,'sine',.08);}}

var tT=null;function toast(m){var t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tT);tT=setTimeout(function(){t.classList.remove('on');},2200);}
window.addEventListener('pagehide',function(){if(S)saveS();});
applyTheme();if(!prog.tut)startTut();else load(prog.cur||1);setTimeout(layout,60);setTimeout(layout,500);try{document.fonts.ready.then(layout);}catch(e){}
window.__md_dbg={tut:startTut,tstep:function(){return TUT&&TUT.step;},P:function(){return P;},S:function(){return S;},load:load,solve:function(skip){S.pl=P.sol.slice();if(skip!=null)S.pl[skip]=-1;saveS();after();},place:placeAt,theme:function(){return TK;}};
})();
