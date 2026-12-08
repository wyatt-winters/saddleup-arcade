/* ===== Gulch Mystery UI: lobby, board, notes, dialogs; solo host or a live online table ===== */
(function(){'use strict';
var G=GM,$=function(i){return document.getElementById(i);};
function q(ev,n){try{if(window.suQ)suQ(ev,n);}catch(e){}}
function lsg(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function lss(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var tT=0;function toast(m,ms){var t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tT);tT=setTimeout(function(){t.classList.remove('on');},ms||2600);}
var NS=G.NS,NW=G.NW,NR=G.NR,NC=G.NC;
var ARTB='https://saddleup-arcade.vercel.app/art/gulch/classic/';/* painted Classic art, used in every skin until a skin has its own */
function cimg(c){var k=G.cat(c),C=G.card(c);return ARTB+(k===0?'sus_':k===1?'wpn_':'room_')+C.id+'.webp';}
function pawn(s){var S=G.SUS[s];return '<span class="pw" style="--pc:'+S.c+';background-image:url('+cimg(s)+')" title="'+esc(S.n)+'"></span>';}
function cardHTML(c,cls){var k=G.cat(c),C=G.card(c);return '<span class="cd k'+k+(cls?' '+cls:'')+'"><i class="ci" style="background-image:url('+cimg(c)+')"></i>'+esc(C.n)+'</span>';}
function bigCard(c){var k=G.cat(c),C=G.card(c);return '<div class="bc flip k'+k+'"><i class="ci" style="background-image:url('+cimg(c)+')"></i>'+esc(C.n)+'</div>';}

/* ---------- skin palettes ---------- */
var PAL={anime:['#6b4a2a','#3b2414','#1f1209','#4a2a14','#d6b07a','#c49a62','#8a4f24','#5e3216','#2a1708'],
  xmas:['#14532d','#0b3320','#05200f','#7f1d1d','#eef2f7','#dde5ee','#9f1239','#6b0f28','#3f1d0b'],
  beach:['#0e7490','#0b4f63','#05323f','#0e7490','#f5deb3','#ecd09a','#0f766e','#115e59','#1e3a3a'],
  comic:['#1e3a8a','#172554','#0b1230','#111827','#fef3c7','#fde68a','#dc2626','#991b1b','#111111'],
  wasteland:['#3f3a2a','#2a2618','#15130b','#3b2f1a','#a89b78','#968866','#5b4a2a','#3d3019','#1b160c'],
  vegas:['#3b0764','#240343','#12011f','#701a75','#3b2a52','#33244a','#9d174d','#6b0f3a','#0f0718'],
  pirate:['#1e3a5f','#13263f','#0a1424','#5b3a1a','#d9c08a','#c9ad72','#6b4423','#4a2d14','#21150a'],
  goofy:['#7c3aed','#5b21b6','#3b0f80','#db2777','#fde7f3','#fbcfe8','#f59e0b','#d97706','#4c1d95'],
  real:['#1f2937','#111827','#030712','#374151','#bfa47a','#ad9168','#6b4b2e','#4b3320','#1c130b'],
  badlands:['#7c2d12','#4a1a0a','#2a0e05','#5a2410','#d9a066','#c78d54','#8b3a1a','#5e2410','#2a1208'],
  arcane:['#3f2d14','#2a1d0c','#170f05','#3a2a12','#efe2c2','#e2d2ab','#6a5228','#4b3a1b','#2a1d0c']};
function THK(){var d=document.documentElement,k=d.getAttribute('data-season')||d.getAttribute('data-skin')||'anime';return PAL[k]?k:'anime';}
function applyTheme(){var p=PAL[THK()],f=$('felt').style;['--f1','--f2','--f3','--rim','--street','--street2','--room','--room2','--wall'].forEach(function(v,i){f.setProperty(v,p[i]);});}
try{new MutationObserver(function(){applyTheme();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-skin','data-season']});}catch(e){}

/* ---------- state ---------- */
var pref=lsg('su_gm_pref')||{sus:2,nAi:3,lvl:'normal',nTot:4};
var GID=null,MODE=null,HOST=null,L=null,ME={id:'me',name:'You'},PUB=null,HAND=[],SIZES=[],marks={},seenSug={},K=null,animBusy=false,pend=null,lastSeq=0,started=false,hostId=null;
function myIdx(){if(!PUB)return -1;for(var i=0;i<PUB.players.length;i++)if(PUB.players[i].id===ME.id)return i;return -1;}
function isMyTurn(){return PUB&&PUB.players[PUB.turn]&&PUB.players[PUB.turn].id===ME.id&&PUB.phase!=='over';}

/* ---------- lobby ---------- */
function seg(id,key,num){var el=$(id);[].forEach.call(el.children,function(b){b.classList.toggle('on',String(pref[key])===b.getAttribute('data-v'));b.onclick=function(){pref[key]=num?+b.getAttribute('data-v'):b.getAttribute('data-v');lss('su_gm_pref',pref);seg(id,key,num);};});}
function drawWho(){$('who').innerHTML=G.SUS.map(function(S,i){return '<button type="button" data-i="'+i+'" class="'+(pref.sus===i?'on':'')+'">'+pawn(i)+'<span>'+esc(S.n)+'<small>'+esc(S.d)+'</small></span></button>';}).join('');
  [].forEach.call($('who').children,function(b){b.onclick=function(){pref.sus=+b.getAttribute('data-i');lss('su_gm_pref',pref);drawWho();};});}
function showLobby(){stopAll();$('lobby').classList.remove('hide');$('game').classList.add('hide');$('room').classList.add('hide');[].forEach.call($('lobby').querySelectorAll('.lbox'),function(b,i){if(i===0)b.classList.remove('hide');});closeDlg();}
$('bSolo').onclick=function(){startSolo();};
$('bOnline').onclick=function(){goOnline();};
$('bRules').onclick=function(){rulesDlg();};
$('bLeave').onclick=function(){showLobby();};
$('bQuit').onclick=function(){if(PUB&&PUB.phase!=='over'&&!confirmLeave())return;showLobby();};
function confirmLeave(){return window.confirm?window.confirm('Leave this game?'):true;}
$('bStart').onclick=function(){if(!L||!L.isHost())return;startOnline();};

function stopAll(){GID=null;if(HOST){clearTimeout(HOST.aiT);clearTimeout(HOST.askT);}HOST=null;if(L){try{L.stop();}catch(e){}L=null;}MODE=null;PUB=null;HAND=[];started=false;lastSeq=0;}
function resetKnow(n){marks={};seenSug={};K={n:n,yes:{},no:{}};}/* yes[c]=holder, no[h+':'+c]=1 */

/* ---------- solo ---------- */
function startSolo(){stopAll();MODE='solo';ME={id:'me',name:'You'};
  var n=1+pref.nAi,sus=[pref.sus],pool=[0,1,2,3,4,5].filter(function(s){return s!==pref.sus;});
  pool.sort(function(){return Math.random()-.5;});for(var i=0;i<pref.nAi;i++)sus.push(pool[i]);
  var players=sus.map(function(s,i){return i===0?{id:'me',name:G.SUS[s].n+' (you)',sus:s}:{id:'ai'+i,name:G.SUS[s].n,ai:true,sus:s,level:pref.lvl};});
  players.sort(function(a,b){return a.sus-b.sus;});
  resetKnow(n);openGame();
  HOST=new G.Host({players:players,emit:function(e,d,to){if(to==null||to===ME.id)onEvt(e,d);}});HOST.start();q('open');}

/* ---------- online ---------- */
function goOnline(){stopAll();MODE='online';$('room').classList.remove('hide');$('lobby').children[0].classList.add('hide');
  if(typeof Live==='undefined'){$('roomSt').textContent='Online play is not available right now.';return;}
  L=Live.create({game:'gulch',maxSeats:6});ME={id:L.me.id,name:L.me.name};
  L.on('status',function(s){$('roomSt').textContent=s==='live'?(L.isHost()?'You are the host. Start when everyone is in.':'Waiting for the host to start…'):s==='error'?'Could not connect. Try again in a moment.':'Connecting…';drawRoom();});
  L.on('roster',function(){drawRoom();if(HOST&&started){HOST.publish();}});
  L.on('host',function(h){if(started&&!HOST&&h){toast('The host left, so the game ended.',4000);setTimeout(function(){goOnline();},1500);}else drawRoom();});
  L.on('msg:st',function(d,from){if(HOST)return;hostId=from;if(!started){started=true;openGame();}onEvt('st',d);});
  L.on('msg:pv',function(d){if(d&&d.to===ME.id)onEvt(d.e,d.d);});
  L.on('msg:act',function(a,from){if(HOST)HOST.act(from,a);});
  L.on('msg:lobby',function(){});
  L.start();drawRoom();seg('nTot','nTot',true);}
function drawRoom(){if(!L)return;var r=L.roster()||[];if(L.status==='live')$('roomSt').textContent=L.isHost()?'You are the host. Start when everyone is in.':'Waiting for the host to start\u2026';$('tblN').textContent=L.table?'#'+L.table:'';
  $('roster').innerHTML=r.map(function(p,i){return '<div>'+pawn(i%6)+esc(p.name)+(p.isMe?' (you)':'')+'<em>'+(p.isHost?'host':'')+'</em></div>';}).join('')||'<div>Just you so far</div>';
  $('bStart').classList.toggle('hide',!L.isHost());}
function startOnline(){var r=(L.roster()||[]).slice(0,6),tot=Math.max(r.length,pref.nTot||4),players=[];
  r.forEach(function(p,i){players.push({id:p.id,name:p.name,sus:i});});
  for(var i=r.length;i<tot;i++)players.push({id:'ai'+i,name:G.SUS[i].n,ai:true,sus:i,level:'normal'});
  started=true;resetKnow(players.length);openGame();
  HOST=new G.Host({players:players,emit:function(e,d,to){if(to==null){L.send(e,d);onEvt(e,d);}else if(to===ME.id)onEvt(e,d);else L.send('pv',{to:to,e:e,d:d});}});
  HOST.start();q('open');}
function send(a){if(HOST){if(!HOST.act(ME.id,a))toast('You can’t do that right now.');}else if(L)L.send('act',a);}

/* ---------- events from the host ---------- */
function onEvt(e,d){
  if(e==='hand'){if(d.gid!==GID){GID=d.gid;lastSeq=0;PUB=null;resetKnow((d.sizes||[]).length);closeDlg();}HAND=d.hand.slice();SIZES=d.sizes||[];if(!K)resetKnow(SIZES.length);HAND.forEach(function(c){K.yes[c]='me';});drawSide();return;}
  if(e==='seen'){if(PUB)K.yes[d.c]=d.by;pend=function(){dlg('<h2>'+esc(PUB.players[d.by].name)+' shows you a card</h2><p>Only you can see this. It’s now marked in your notes.</p><div class="big3">'+bigCard(d.c)+'</div><div class="lbtns"><button class="go" type="button" data-x="1">Got it</button></div>');};flushPend();drawSide();return;}
  if(e==='gave'){toast('You showed '+G.cardName(d.c)+' to '+(PUB?PUB.players[d.to].name:'them')+'.');return;}
  if(e==='ask'){askDlg(d);return;}
  if(e==='st'){if(d.gid!==GID){GID=d.gid;lastSeq=0;PUB=null;HAND=[];resetKnow(d.players.length);closeDlg();}if(d.seq<=lastSeq)return;lastSeq=d.seq;var prev=PUB;PUB=d;if(!K)resetKnow(d.players.length);learn(d);
    if(animBusy){}else if(prev&&d.last&&JSON.stringify(d.last)!==JSON.stringify(prev.last)&&d.last.path&&d.last.path.length){animMove(d.last,function(){draw();});}else draw();
    if(d.phase==='over'&&(!prev||prev.phase!=='over'))setTimeout(overDlg,600);
    if(prev&&prev.turn!==d.turn&&isMyTurn())toast('Your turn, detective.');}}
function learn(d){var s=d.sug;if(!s||seenSug[s.id+':'+s.passed.length])return;seenSug[s.id+':'+s.passed.length]=1;var cs=[s.s,s.w,NS+NW+s.r];
  s.passed.forEach(function(j){cs.forEach(function(c){K.no[j+':'+c]=1;});});}
function flushPend(){if(!pend||animBusy)return;var f=pend;pend=null;f();}

/* ---------- board ---------- */
var U=20,tokEl={};
function boardSize(){var b=$('game'),col=b.querySelector('.bcol'),w=col.clientWidth||600,vh=window.innerHeight||800;var s=Math.min(w,Math.max(320,vh-36));return Math.floor(s/G.W)*G.W;}
function openGame(){$('lobby').classList.add('hide');$('game').classList.remove('hide');buildBoard();}
function buildBoard(){var sz=boardSize();U=sz/G.W;var B=$('board');B.style.width=sz+'px';B.style.height=sz+'px';B.style.setProperty('--u',U+'px');var h='';
  var st={};G.START.forEach(function(p){st[G.ci(p[0],p[1])]=1;});
  for(var c=0;c<G.W*G.H;c++){if(G.CELL[c]>=0)continue;var x=c%G.W,y=c/G.W|0;h+='<div class="hc'+((x+y)%2?' alt':'')+(G.DOOR[c]?' dr':'')+(st[c]?' st':'')+'" data-c="'+c+'" style="left:'+x*U+'px;top:'+y*U+'px;width:'+U+'px;height:'+U+'px"></div>';}
  G.ROOMS.forEach(function(r,i){var tn=r.tun?'<span class="tn" style="'+(r.x?'left':'right')+':4px;bottom:3px" title="Mine tunnel to the '+esc(G.ROOMS[G.RI[r.tun]].n)+'">⛏️</span>':'';
    h+='<div class="rm" data-r="'+i+'" style="left:'+(r.x*U+1)+'px;top:'+(r.y*U+1)+'px;width:'+(r.w*U-2)+'px;height:'+(r.h*U-2)+'px;background-image:url('+cimg(G.NS+G.NW+i)+')">'+tn+'<span class="rn">'+esc(r.n)+'</span><span class="rc" id="rc'+i+'"></span></div>';});
  G.SUS.forEach(function(S,i){h+='<div class="tk" id="tk'+i+'" style="width:'+U+'px;height:'+U+'px">'+pawn(i)+'</div>';});
  B.innerHTML=h;tokEl={};G.SUS.forEach(function(S,i){tokEl[i]=$('tk'+i);});
  B.onclick=function(ev){var t=ev.target.closest('.ok');if(!t||!isMyTurn()||PUB.phase!=='move')return;if(t.hasAttribute('data-r'))send({t:'move',r:+t.getAttribute('data-r')});else send({t:'move',c:+t.getAttribute('data-c')});};
  if(PUB)draw();}
var rz=0;addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(function(){if(!$('game').classList.contains('hide'))buildBoard();},150);});
function place(i,c){var e=tokEl[i];if(!e)return;e.style.display='';e.style.left=(c%G.W)*U+'px';e.style.top=(c/G.W|0)*U+'px';}
function draw(){if(!PUB)return;var B=$('board');
  [].forEach.call(B.querySelectorAll('.ok'),function(e){e.classList.remove('ok');});
  G.ROOMS.forEach(function(r,i){var h='';PUB.tok.forEach(function(t,s){if(t.r===i)h+=pawn(s);});PUB.wpn.forEach(function(ri,w){if(ri===i)h+='<span class="wp" title="'+esc(G.WEA[w].n)+'" style="background-image:url('+cimg(G.NS+w)+')"></span>';});$('rc'+i).innerHTML=h;});
  PUB.tok.forEach(function(t,s){if(t.c!==undefined)place(s,t.c);else if(tokEl[s])tokEl[s].style.display='none';if(tokEl[s])tokEl[s].classList.toggle('cur',PUB.players[PUB.turn]&&PUB.players[PUB.turn].sus===s);});
  if(isMyTurn()&&PUB.phase==='move'&&PUB.reach){PUB.reach.cells.forEach(function(c){var e=B.querySelector('.hc[data-c="'+c+'"]');if(e)e.classList.add('ok');});PUB.reach.rooms.forEach(function(r){var e=B.querySelector('.rm[data-r="'+r+'"]');if(e)e.classList.add('ok');});}
  drawSide();}
function animMove(m,done){animBusy=true;var e=tokEl[m.sus];if(!e){animBusy=false;done();return;}
  if(m.from.c===undefined){var r=G.ROOMS[m.from.r];e.style.transition='none';e.style.display='';e.style.left=(r.x+r.w/2-0.5)*U+'px';e.style.top=(r.y+r.h/2-0.5)*U+'px';void e.offsetWidth;e.style.transition='';}
  var i=0;(function step(){if(i>=m.path.length){if(m.to.r!==undefined){var rr=G.ROOMS[m.to.r];e.style.left=(rr.x+rr.w/2-0.5)*U+'px';e.style.top=(rr.y+rr.h/2-0.5)*U+'px';}
      setTimeout(function(){animBusy=false;done();flushPend();},m.to.r!==undefined?200:60);return;}
    place(m.sus,m.path[i++]);setTimeout(step,150);})();}

/* ---------- side panel ---------- */
var PH={roll:'Roll the dice, take a tunnel, or accuse.',move:'Walk to a green square or into a building.',sug:'You’re in a building: make a suggestion.',after:'Accuse if you’re sure, or end your turn.',end:'Accuse if you’re sure, or end your turn.',disprove:'Waiting for someone to show a card…',over:'Case closed.'};
function drawSide(){if(!PUB)return;var cp=PUB.players[PUB.turn],mine=isMyTurn(),mi=myIdx(),me=mi>=0?PUB.players[mi]:null;
  var who=cp?pawn(cp.sus)+'<div>'+(mine?'Your turn':esc(cp.name)+'’s turn')+'<small>'+(mine?PH[PUB.phase]||'':PUB.phase==='disprove'&&PUB.sug&&PUB.sug.asking===mi?'You must show a card.':PUB.phase==='over'?'Case closed.':cp.ai?'The AI detective is thinking…':'Waiting for them…')+'</small></div>':'';
  if(me&&me.out&&PUB.phase!=='over')who+='<div style="margin-left:auto;color:#fca5a5;font-size:12px">You’re out</div>';
  $('turn').innerHTML=who;
  var a='';if(mine){var ph=PUB.phase;
    if(ph==='roll'){a+='<button class="p" type="button" data-a="roll">🎲 Roll dice</button>';if(PUB.tun>=0)a+='<button type="button" data-a="tunnel">⛏️ Tunnel to '+esc(G.ROOMS[PUB.tun].n)+'</button>';if(PUB.canSug)a+='<button type="button" data-a="sug">🗣️ Suggest here</button>';}
    if(ph==='move')a+='<button type="button" data-a="end">Stay put, end turn</button>';
    if(ph==='sug')a+='<button class="p" type="button" data-a="sug">🗣️ Make a suggestion</button><button type="button" data-a="end">End turn</button>';
    if(ph==='after'||ph==='end')a+='<button class="p" type="button" data-a="end">End turn</button>';
    if(['roll','move','sug','after','end'].indexOf(ph)>=0)a+='<button class="a" type="button" data-a="acc">⚖️ Accuse</button>';}
  if(PUB.phase==='over')a='<button class="p" type="button" data-a="again">Play again</button><button type="button" data-a="lobby">Lobby</button>';
  $('acts').innerHTML=a;[].forEach.call($('acts').children,function(b){b.onclick=function(){act(b.getAttribute('data-a'));};});
  $('dice').innerHTML=PUB.dice&&(PUB.phase==='move')?PUB.dice.map(function(v){return '<b class="roll">'+['','⚀','⚁','⚂','⚃','⚄','⚅'][v]+'</b>';}).join(''):'';
  $('hand').innerHTML=HAND.length?HAND.map(function(c){return cardHTML(c);}).join(''):'<span style="color:#94a3b8;font-size:12px">'+(mi<0?'You’re watching this game.':'Dealing…')+'</span>';
  drawNotes();
  var lg=$('log');lg.innerHTML=PUB.log.map(function(l){return '<div class="'+l.c+'">'+esc(l.t)+'</div>';}).join('');lg.scrollTop=lg.scrollHeight;}
function act(a){if(a==='roll')send({t:'roll'});else if(a==='tunnel')send({t:'tunnel'});else if(a==='end')send({t:'end'});else if(a==='sug')sugDlg();else if(a==='acc')accDlg();
  else if(a==='again'){if(MODE==='solo')startSolo();else if(HOST)startOnline();else toast('Waiting for the host to start a new game.');}else if(a==='lobby')showLobby();}

/* ---------- notes ---------- */
function auto(c,j){var mi=myIdx();if(j===mi)return HAND.indexOf(c)>=0?'y':(HAND.length?'n':'');var y=K.yes[c];if(y!==undefined){var yi=y==='me'?mi:y;return yi===j?'y':'n';}if(K.no[j+':'+c])return 'n';return '';}
function known(c){return K&&K.yes[c]!==undefined;}
function drawNotes(){if(!PUB)return;var P=PUB.players,mi=myIdx(),h='<table><tr><th></th>'+P.map(function(p,j){return '<th title="'+esc(p.name)+'">'+pawn(p.sus)+(j===mi?'<br>you':'')+'</th>';}).join('')+'</tr>';
  [['Suspects',0,NS],['Weapons',NS,NS+NW],['Rooms',NS+NW,NC]].forEach(function(g){h+='<tr class="hd"><td colspan="'+(P.length+1)+'">'+g[0]+'</td></tr>';
    for(var c=g[1];c<g[2];c++){var C=G.card(c);h+='<tr><td class="nm'+(known(c)?' gone':'')+'"><i class="ci k'+G.cat(c)+'" style="background-image:url('+cimg(c)+')"></i>'+esc(C.n)+'</td>';
      P.forEach(function(p,j){var m=marks[c+':'+j],v=m||auto(c,j);h+='<td><button type="button" data-k="'+c+':'+j+'" class="'+(v||'')+(m?'':' auto')+'">'+(v==='y'?'✓':v==='n'?'✕':v==='q'?'?':'')+'</button></td>';});h+='</tr>';}});
  $('notes').innerHTML=h+'</table>';
  [].forEach.call($('notes').querySelectorAll('button'),function(b){b.onclick=function(){var k=b.getAttribute('data-k'),cur=marks[k]||'',nx={'':'y',y:'n',n:'q',q:''}[cur];if(nx)marks[k]=nx;else delete marks[k];drawNotes();};});}

/* ---------- dialogs ---------- */
function dlg(html,wire){var d=$('dlg');$('dbox').innerHTML=html;d.classList.remove('hide');try{var fr=$('felt').getBoundingClientRect(),vh=window.innerHeight||800,bx=$('dbox'),bh=bx.offsetHeight,top=Math.max(8,Math.min(fr.height-bh-8,-fr.top+(vh-bh)/2));bx.style.marginTop=top+'px';}catch(e){}[].forEach.call($('dbox').querySelectorAll('[data-x]'),function(b){b.onclick=function(){closeDlg();};});if(wire)wire($('dbox'));}
function closeDlg(){$('dlg').classList.add('hide');}
function pickGrid(id,from,to,sel){var h='<div class="pick" id="'+id+'">';for(var c=from;c<to;c++){var C=G.card(c),mine=HAND.indexOf(c)>=0;h+='<button type="button" data-c="'+c+'" class="k'+G.cat(c)+' '+(sel===c?'on':'')+(mine?' mine':known(c)?' no':'')+'"><i class="ci" style="background-image:url('+cimg(c)+')"></i>'+esc(C.n)+'</button>';}return h+'</div>';}
function wirePick(box,id,cb){[].forEach.call(box.querySelector('#'+id).children,function(b){b.onclick=function(){[].forEach.call(b.parentNode.children,function(x){x.classList.remove('on');});b.classList.add('on');cb(+b.getAttribute('data-c'));};});}
function sugDlg(){var me=PUB.players[myIdx()],r=PUB.tok[me.sus].r;if(r===undefined)return;var s=-1,w=-1;
  dlg('<h2>Suggestion in the '+esc(G.ROOMS[r].n)+'</h2><p>Who did it, and with what? Green outline = your own card, faded = already accounted for.</p>'+pickGrid('ps',0,NS,-1)+pickGrid('pw',NS,NS+NW,-1)+'<div class="lbtns"><button class="go" type="button" id="dOk" disabled>Suggest it</button><button class="go gh" type="button" data-x="1">Cancel</button></div>',
    function(b){function ok(){b.querySelector('#dOk').disabled=!(s>=0&&w>=0);}wirePick(b,'ps',function(c){s=c;ok();});wirePick(b,'pw',function(c){w=c;ok();});b.querySelector('#dOk').onclick=function(){closeDlg();send({t:'suggest',s:s,w:w});};});}
function accDlg(){var s=-1,w=-1,r=-1;
  dlg('<h2>⚖️ Make an accusation</h2><p>Name the suspect, the weapon and the room in the case file. <b>If you’re wrong, you’re out of the game.</b></p>'+pickGrid('as',0,NS,-1)+pickGrid('aw',NS,NS+NW,-1)+pickGrid('ar',NS+NW,NC,-1)+'<div class="lbtns"><button class="go red" type="button" id="dOk" disabled>Open the case file</button><button class="go gh" type="button" data-x="1">Cancel</button></div>',
    function(b){function ok(){b.querySelector('#dOk').disabled=!(s>=0&&w>=0&&r>=0);}wirePick(b,'as',function(c){s=c;ok();});wirePick(b,'aw',function(c){w=c;ok();});wirePick(b,'ar',function(c){r=c-NS-NW;ok();});
      b.querySelector('#dOk').onclick=function(){closeDlg();send({t:'accuse',s:s,w:w,r:r});};});}
function askDlg(d){var by=PUB?PUB.players[d.by].name:'A detective';
  dlg('<h2>Show '+esc(by)+' a card</h2><p>'+esc(by)+' suggested '+esc(G.SUS[d.s].n)+' with the '+esc(G.WEA[d.w-NS].n)+' in the '+esc(G.ROOMS[d.r].n)+'. You hold '+(d.cards.length>1?'some':'one')+' of those. Pick one to show; only they will see it.</p><div class="big3" id="sh">'+d.cards.map(function(c){return '<button type="button" data-c="'+c+'" style="background:none;padding:0">'+bigCard(c)+'</button>';}).join('')+'</div>',
    function(b){[].forEach.call(b.querySelector('#sh').children,function(x){x.onclick=function(){closeDlg();send({t:'show',c:+x.getAttribute('data-c')});};});});}
function overDlg(){if(!PUB||PUB.phase!=='over')return;var w=PUB.winner>=0?PUB.players[PUB.winner]:null,mine=w&&w.id===ME.id,env=PUB.env||[];
  if(mine)q('win');
  dlg('<h2>'+(mine?'🌟 You cracked the case!':w?esc(w.name)+' cracked the case':'The case went cold')+'</h2><p>The case file held:</p><div class="big3">'+env.map(bigCard).join('')+'</div><div class="lbtns"><button class="go" type="button" id="dAg">Play again</button><button class="go gh" type="button" data-x="1">Look at the board</button></div>',
    function(b){b.querySelector('#dAg').onclick=function(){closeDlg();act('again');};});}
function rulesDlg(){dlg('<h2>How to play</h2><p>Somebody shot the mine owner. The case file holds <b>one suspect, one weapon and one room</b>; all the other cards are dealt to the detectives.</p><p>🎲 <b>Move:</b> roll two dice and walk up to that many squares along the street, or take a ⛏️ mine tunnel between corner buildings. Green squares and buildings show where you can go.</p><p>🗣️ <b>Suggest:</b> when you walk into a building, name a suspect and a weapon in that room. Going around the table, the first detective who holds any of those cards must secretly show you one.</p><p>📝 <b>Notes:</b> your notes fill in what you learn: ✓ holds the card, ✕ doesn’t. Tap a box to add your own marks (✓, ✕, ?).</p><p>⚖️ <b>Accuse:</b> when you’re sure, accuse on your turn. Right and you win; wrong and you’re out, but you still show cards.</p><div class="lbtns"><button class="go" type="button" data-x="1">Got it</button></div>');}

/* ---------- boot ---------- */
applyTheme();drawWho();seg('nAi','nAi',true);seg('lvl','lvl',false);seg('nTot','nTot',true);
window.__gm_dbg={host:function(){return HOST;},pub:function(){return PUB;},send:send,solo:startSolo};
})();
