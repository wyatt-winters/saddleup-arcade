/* ===== Sugar Rush UI: level map, board, animation playback, dialogs ===== */
(function(){'use strict';
var $=function(i){return document.getElementById(i);};
function q(ev,n){try{if(window.suQ)suQ(ev,n);}catch(e){}}
function lsg(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function lss(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
var NL=150,SAVE=lsg('su_sugar')||{best:{},top:{}};SAVE.best=SAVE.best||{};SAVE.top=SAVE.top||{};
function unlocked(){var n=1;while(n<NL&&SAVE.best[n])n++;return n;}
function wait(ms){return new Promise(function(r){setTimeout(r,ms);});}

/* ---------- sound ---------- */
var AC=null;function ac(){if(window.__suMute)return null;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();}catch(e){return null;}return AC;}
function vol(){try{return window.__suVol?__suVol.get():1;}catch(e){return 1;}}
function tone(f,t0,d,type,g,f2){var a=ac();if(!a)return;var o=a.createOscillator(),gn=a.createGain(),t=a.currentTime+t0;o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  gn.gain.setValueAtTime(0.0001,t);gn.gain.exponentialRampToValueAtTime((g||.1)*vol()+.0001,t+.012);gn.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(gn);gn.connect(a.destination);o.start(t);o.stop(t+d+.05);}
var SCALE=[523,587,659,784,880,1047,1175,1319,1568];
function sfx(k,n){n=n||1;if(k==='pop'){var f=SCALE[Math.min(SCALE.length-1,n-1)];tone(f,0,.12,'triangle',.11,f*1.5);tone(f*2,.02,.08,'sine',.05);}
  else if(k==='swap')tone(420,0,.08,'sine',.06,560);else if(k==='no'){tone(260,0,.12,'square',.04,200);tone(200,.1,.14,'square',.04,150);}
  else if(k==='line'){tone(900,0,.3,'sawtooth',.05,2400);}else if(k==='boom'){tone(140,0,.35,'sine',.18,50);tone(600,0,.2,'triangle',.05,200);}
  else if(k==='bomb'){[0,1,2,3,4].forEach(function(i){tone(700+i*180,i*.05,.2,'triangle',.06);});}
  else if(k==='make'){tone(784,0,.12,'triangle',.08);tone(1175,.08,.18,'triangle',.08);}
  else if(k==='win'){[523,659,784,1047,1319].forEach(function(f,i){tone(f,i*.11,.4,'triangle',.1);});}
  else if(k==='lose'){[392,330,262].forEach(function(f,i){tone(f,i*.18,.35,'triangle',.08);});}
  else if(k==='star')tone(1320,0,.25,'triangle',.09,1760);}

/* ---------- candy art (original) ---------- */
var CC=[['#ff4d6d','#b5172f','#ffd0d9'],['#ff9f1c','#c2600a','#ffe2b8'],['#ffe14d','#c99a00','#fff6c4'],['#5be37a','#16994a','#d6ffe0'],['#4cc3ff','#1567c9','#d4f1ff'],['#c77dff','#7b2cbf','#f1dcff']];
var SHAPE=[
  'M50 18c18 0 32 14 32 32s-14 32-32 32-32-14-32-32 14-32 32-32z',/* cherry drop */
  'M24 22h52a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8V30a8 8 0 0 1 8-8z',/* caramel block */
  'M50 12l10.6 22.4 24.6 3.2-18 17 4.5 24.4L50 67.4 28.3 79l4.5-24.4-18-17 24.6-3.2z',/* star chew */
  'M50 16c20 0 33 16 33 34 0 20-15 34-33 34S17 70 17 50c0-18 13-34 33-34z',/* lime gem */
  'M50 16c16 0 30 18 30 40 0 14-12 24-30 24S20 70 20 56c0-22 14-40 30-40z',/* gumdrop */
  'M50 82C30 68 16 56 16 40c0-12 9-20 19-20 7 0 12 4 15 9 3-5 8-9 15-9 10 0 19 8 19 20 0 16-14 28-34 42z'];/* heart bonbon */
var DECO=[
  '<path d="M50 18c0-6 4-10 10-12" stroke="#2f7d32" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="62" cy="9" rx="6" ry="3" fill="#43a047" transform="rotate(-20 62 9)"/>',
  '<path d="M30 40c8-6 16 6 24 0s16 6 24 0M30 54c8-6 16 6 24 0s16 6 24 0" stroke="rgba(255,255,255,.45)" stroke-width="3" fill="none" stroke-linecap="round"/>',
  '<circle cx="50" cy="48" r="7" fill="rgba(255,255,255,.35)"/>',
  '<path d="M50 50L50 20M50 50L76 40M50 50L74 66M50 50L50 82M50 50L26 66M50 50L24 40" stroke="rgba(255,255,255,.5)" stroke-width="2.5"/><circle cx="50" cy="50" r="22" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="2.5"/>',
  '<g fill="rgba(255,255,255,.75)"><circle cx="38" cy="44" r="2"/><circle cx="56" cy="36" r="2"/><circle cx="62" cy="56" r="2"/><circle cx="44" cy="62" r="2"/><circle cx="50" cy="50" r="2"/></g>',
  '<path d="M34 34c4-4 10-4 12 2" stroke="rgba(255,255,255,.6)" stroke-width="3" fill="none" stroke-linecap="round"/>'];
function defs(){var h='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>';
  CC.forEach(function(c,i){h+='<radialGradient id="g'+i+'" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="'+c[2]+'"/><stop offset=".35" stop-color="'+c[0]+'"/><stop offset="1" stop-color="'+c[1]+'"/></radialGradient><clipPath id="k'+i+'"><path d="'+SHAPE[i]+'"/></clipPath>';});
  h+='<radialGradient id="gb" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#ffe4fb"/><stop offset="1" stop-color="#c084fc"/></radialGradient>';
  CC.forEach(function(_,i){h+='<mask id="am'+i+'" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><image href="'+SART+'candy_'+i+'.webp" x="4" y="4" width="92" height="92"/></mask>';});
  h+='<linearGradient id="gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".55"/></linearGradient>';
  return h+'</defs></svg>';}
var SART='https://saddleup-arcade.vercel.app/art/sugar/',ARTON=true;/* painted candies; the drawn ones below are the fallback */
function candySVG(c,sp){if(ARTON)return candyArt(c,sp);return candyDrawn(c,sp);}
function candyArt(c,sp){if(sp==='b')return '<svg viewBox="0 0 100 100"><image href="'+SART+'rainbow.webp" x="2" y="2" width="96" height="96"/></svg>';
  if(sp==='w')return '<svg viewBox="0 0 100 100"><image href="'+SART+'wrapped_'+c+'.webp" x="-6" y="-6" width="112" height="112"/></svg>';
  var h='<svg viewBox="0 0 100 100"><image href="'+SART+'candy_'+c+'.webp" x="4" y="4" width="92" height="92"/>';
  if(sp==='h'||sp==='v'){h+='<g mask="url(#am'+c+')">';for(var s=0;s<5;s++){var p=14+s*16;h+=sp==='h'?'<rect x="0" y="'+p+'" width="100" height="6.5" fill="url(#gw)"/>':'<rect x="'+p+'" y="0" width="6.5" height="100" fill="url(#gw)"/>';}h+='</g>';}
  return h+'</svg>';}
function candyDrawn(c,sp){var h='<svg viewBox="0 0 100 100">';
  if(sp==='b'){h+='<circle cx="50" cy="50" r="34" fill="url(#gb)"/>';var cols=['#ff4d6d','#ff9f1c','#ffe14d','#5be37a','#4cc3ff','#c77dff'];
    for(var k=0;k<6;k++)h+='<path d="M50 50 L'+(50+34*Math.cos(k*Math.PI/3))+' '+(50+34*Math.sin(k*Math.PI/3))+' A34 34 0 0 1 '+(50+34*Math.cos((k+1)*Math.PI/3))+' '+(50+34*Math.sin((k+1)*Math.PI/3))+'Z" fill="'+cols[k]+'" opacity=".78"/>';
    h+='<circle cx="50" cy="50" r="34" fill="none" stroke="#fff" stroke-width="3"/><circle cx="50" cy="50" r="12" fill="#fff"/><path d="M50 40l3 6.5 7 .7-5.3 4.6 1.6 6.9L50 55l-6.3 3.7 1.6-6.9L40 47.2l7-.7z" fill="#f472b6"/><ellipse cx="38" cy="32" rx="9" ry="5" fill="#fff" opacity=".6" transform="rotate(-30 38 32)"/></svg>';return h;}
  if(sp==='w')h+='<path d="M16 50L4 36v28zM84 50l12-14v28z" fill="'+CC[c][0]+'" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>';
  h+='<path d="'+SHAPE[c]+'" fill="url(#g'+c+')" stroke="'+CC[c][1]+'" stroke-width="2.5"/>'+DECO[c];
  if(sp==='h'||sp==='v'){h+='<g clip-path="url(#k'+c+')">';for(var s=0;s<4;s++){var p=18+s*18;h+=sp==='h'?'<rect x="0" y="'+p+'" width="100" height="7" fill="url(#gw)"/>':'<rect x="'+p+'" y="0" width="7" height="100" fill="url(#gw)"/>';}h+='</g>';}
  if(sp==='w')h+='<path d="'+SHAPE[c]+'" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="6 5" opacity=".9"/>';
  h+='<ellipse cx="38" cy="32" rx="9" ry="5" fill="#fff" opacity=".55" transform="rotate(-30 38 32)"/></svg>';return h;}

/* ---------- skins: felt colors ---------- */
var PAL={anime:['#ff8fc8','#b64fd6','#4a1a7a','#7a2f8a','#2b0f45'],xmas:['#ff9aa8','#c8102e','#4a0716','#14532d','#2a0610'],beach:['#7dd3fc','#06b6d4','#0e4f6b','#f59e0b','#083344'],comic:['#fde047','#f43f5e','#7c1d3a','#111827','#111827'],
  wasteland:['#d6b98c','#8c6b3f','#3b2a16','#5b4a2a','#21170b'],vegas:['#f0abfc','#a21caf','#3b0764','#facc15','#2e0538'],pirate:['#7dd3fc','#1e40af','#0b1f4d','#b45309','#0a1430'],goofy:['#fbcfe8','#a78bfa','#5b21b6','#f472b6','#3b0f70'],
  real:['#fbcfe8','#9d174d','#3f0a22','#e5e7eb','#2a0716'],badlands:['#fdba74','#c2410c','#4a1606','#7c2d12','#2a0e05'],arcane:['#f5e6c4','#b08a4a','#4a361a','#6b5226','#2a1d0c']};
function applyTheme(){var d=document.documentElement,k=d.getAttribute('data-season')||d.getAttribute('data-skin')||'anime';var p=PAL[k]||PAL.anime,f=$('felt').style;['--f1','--f2','--f3','--rim','--brd'].forEach(function(v,i){f.setProperty(v,p[i]);});}
try{new MutationObserver(applyTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-skin','data-season']});}catch(e){}

/* ---------- level map ---------- */
var WORLDS=[['Gumdrop Gulch','#f472b6'],['Taffy Trail','#fb923c'],['Licorice Ridge','#a78bfa'],['Caramel Canyon','#f59e0b'],['Peppermint Pass','#ef4444'],['Lollipop Lake','#38bdf8'],['Fudge Flats','#a16207'],['Marshmallow Mesa','#e879f9'],['Sherbet Springs','#34d399'],['Rock Candy Ranch','#60a5fa']];
function drawMap(){var u=unlocked(),tot=0,h='',PER=15;for(var n=1;n<=NL;n++)tot+=SAVE.best[n]||0;
  for(var w=0;w<NL/PER;w++){var W=WORLDS[w%WORLDS.length],a=w*PER+1,b=a+PER-1,ws=0,open=a<=u;for(var k=a;k<=b;k++)ws+=SAVE.best[k]||0;
    var pts=[];for(var k2=0;k2<PER;k2++){var row=Math.floor(k2/5),col=k2%5;if(row%2)col=4-col;pts.push([10+col*20,16+row*33]);}
    var d='M'+pts[0][0]+' '+pts[0][1];for(var p=1;p<pts.length;p++){var A=pts[p-1],B2=pts[p];if(A[1]===B2[1])d+=' L'+B2[0]+' '+B2[1];else{var cx=A[0]<50?A[0]-9:A[0]+9;d+=' C'+cx+' '+A[1]+' '+cx+' '+B2[1]+' '+B2[0]+' '+B2[1];}}
    h+='<section class="wld'+(open?'':' wlk')+'" style="--wc:'+W[1]+';--wb:url('+SART+'world_'+((w%10)+1)+'.webp)"><div class="wh"><b>'+W[0]+'</b><span>'+(open?'⭐ '+ws+' / '+PER*3:'🔒 Levels '+a+'–'+b)+'</span></div><div class="wpath"><svg viewBox="0 0 100 82" preserveAspectRatio="none"><path d="'+d+'" class="pr1"/><path d="'+d+'" class="pr2"/></svg>';
    pts.forEach(function(pp,k3){var n2=a+k3,st=SAVE.best[n2]||0,lock=n2>u,L=lock?null:M3.level(n2);
      h+='<button type="button" class="lv'+(lock?' lock':'')+(n2===u?' cur':'')+(st===3?' gold':'')+'" data-n="'+n2+'" style="left:'+pp[0]+'%;top:'+(pp[1]/82*100)+'%"'+(lock?' disabled':'')+'>'+(L?'<span class="gi">'+(L.goal==='jelly'?'🍯':L.goal==='collect'?'🍬':'')+'</span>':'')+'<span class="ln">'+n2+'</span><span class="ls">'+(lock?'':[0,1,2].map(function(k){return k<st?'★':'<i>★</i>';}).join(''))+'</span></button>';});
    h+='</div></section>';}
  $('mgrid').innerHTML=h;$('mstars').textContent='⭐ '+tot+' / '+NL*3;
  [].forEach.call($('mgrid').querySelectorAll('.lv:not(.lock)'),function(b){b.onclick=function(){intro(+b.getAttribute('data-n'));};});
  var cur=$('mgrid').querySelector('.cur');if(cur&&cur.scrollIntoView)try{setTimeout(function(){cur.scrollIntoView({block:'center',behavior:'smooth'});},60);}catch(e){}}
function goalText(L){return L.goal==='jelly'?'Clear all the syrup':L.goal==='collect'?'Collect the candies':'Reach '+L.target.toLocaleString()+' points';}
function goalIcons(L,B){if(L.goal==='jelly')return '<span class="gk"><span class="jl"></span><b>'+(B?B.jl:L.jelly.length+(L.jdouble||[]).length)+'</b></span>';
  if(L.goal==='collect')return L.collect.map(function(x){var left=B?Math.max(0,x.n-(B.got[x.c]||0)):x.n;return '<span class="gk'+(left===0?' done':'')+'" data-gc="'+x.c+'">'+candySVG(x.c,'')+'<b>'+(left===0?'✓':left)+'</b></span>';}).join('');
  return '<span class="gk">⭐<b>'+L.target.toLocaleString()+'</b></span>';}
function intro(n){var L=M3.level(n);sfx('swap');
  dlg('<h2>Level '+n+'</h2><p>'+goalText(L)+' in '+L.moves+' moves.</p><div class="gl">'+(L.goal==='jelly'?'<span><span class="jl" style="width:26px;height:26px;border-radius:7px;background:linear-gradient(180deg,rgba(255,255,255,.7),rgba(255,160,210,.95));box-shadow:inset 0 0 0 2px #fff"></span>Syrup tiles</span>':L.goal==='collect'?L.collect.map(function(x){return '<span>'+candySVG(x.c,'')+'× '+x.n+'</span>';}).join(''):'<span>⭐ '+L.target.toLocaleString()+'</span>')+'</div><div class="btns"><button class="go gr" type="button" id="dPlay">Play</button><button class="go gh" type="button" data-x="1">Back</button></div>',
    function(b){b.querySelector('#dPlay').onclick=function(){closeDlg();start(n);};});}

/* ---------- game state ---------- */
var warned=false,GEN=0,B=null,LV=null,U=48,TE={},busy=false,sel=-1,lastAct=0,hintT=0,view={score:0,got:{},jelly:[],moves:0};
function start(n){GEN++;busy=false;$('fxl').innerHTML='';LV=M3.level(n);B=new M3.Board(LV,LV.seed+(SAVE.top[n]?Math.floor(Math.random()*1e6):0));
  view={score:0,got:{},jelly:B.jelly.slice(),moves:B.moves};shown=0;warned=false;LV.collect.forEach(function(x){view.got[x.c]=0;});
  $('map').classList.add('hide');$('play').classList.remove('hide');$('felt').classList.add('playing');sel=-1;busy=false;$('hand').style.display='none';layout();renderAll(true);hud();q('open');lastAct=Date.now();setTimeout(tutorial,700);}
function layout(){var w=LV.w,h=LV.h,wrap=$('bwrap'),avW=Math.min((wrap.clientWidth||600)-24,820),avH=Math.max(300,(window.innerHeight||800)-250);U=Math.floor(Math.min(avW/w,avH/h,92));
  var bd=$('board');bd.style.width=U*w+'px';bd.style.height=U*h+'px';
  var c='';for(var i=0;i<w*h;i++){if(!LV.mask[i])continue;var x=i%w,y=(i/w)|0;c+='<div class="cl'+((x+y)%2?' alt':'')+'" style="left:'+x*U+'px;top:'+y*U+'px;width:'+U+'px;height:'+U+'px" id="cl'+i+'">'+(view.jelly[i]?'<div class="jy'+(view.jelly[i]>1?' j2':'')+'"></div>':'')+'</div>';}
  $('cells').innerHTML=c;}
function pos(i){return [(i%LV.w)*U,((i/LV.w)|0)*U];}
function tileEl(cell,i,cls){var e=document.createElement('div');e.className='sgt'+(cell.sp?' sp-'+cell.sp:'')+(cls?' '+cls:'');e.style.width=e.style.height=U+'px';e.innerHTML=candySVG(cell.c,cell.sp);
  var p=pos(i);e.style.transform='translate('+p[0]+'px,'+p[1]+'px)';e.dataset.i=i;return e;}
function renderAll(fresh){var T=$('tiles');T.innerHTML='';TE={};B.cells.forEach(function(c,i){if(!c)return;var e=tileEl(c,i,fresh?'new':'');T.appendChild(e);TE[c.id]=e;});}
function move(e,i,ms){var p=pos(i);e.dataset.i=i;e.style.transitionDuration=(ms||180)+'ms';e.style.transform='translate('+p[0]+'px,'+p[1]+'px)';}
var shown=0,rollT=0;function rollScore(){cancelAnimationFrame(rollT);(function tick(){var d=view.score-shown;if(Math.abs(d)<1)shown=view.score;else shown+=Math.ceil(Math.abs(d)*.18)*Math.sign(d);$('hSc').textContent=Math.round(shown).toLocaleString();if(shown!==view.score)rollT=requestAnimationFrame(tick);})();}
function hud(){$('hLv').textContent='Level '+LV.n;$('hMv').textContent=view.moves;$('hMv').parentNode.classList.toggle('low',view.moves<=5);
  rollScore();var top=LV.stars[2]*1.05,pc=Math.min(100,view.score/top*100);$('hBar').style.width=pc+'%';
  [1,2,3].forEach(function(k){var e=$('st'+k);e.style.left=(LV.stars[k-1]/top*100)+'%';var on=view.score>=LV.stars[k-1];if(on&&!e.classList.contains('on'))sfx('star');e.classList.toggle('on',on);});
  var jl=0;view.jelly.forEach(function(j){jl+=j;});$('hGoal').innerHTML=goalIcons(LV,{got:view.got,jl:jl});}
var resized=0;addEventListener('resize',function(){clearTimeout(resized);resized=setTimeout(function(){if(B&&!busy){layout();renderAll(false);}},150);});

/* ---------- input ---------- */
var down=null;
function cellAt(ev){var r=$('board').getBoundingClientRect(),x=Math.floor((ev.clientX-r.left)/U),y=Math.floor((ev.clientY-r.top)/U);if(x<0||y<0||x>=LV.w||y>=LV.h)return -1;var i=y*LV.w+x;return LV.mask[i]?i:-1;}
$('board').addEventListener('pointerdown',function(ev){if(busy||!B||B.done)return;var i=cellAt(ev);if(i<0)return;down={i:i,x:ev.clientX,y:ev.clientY,moved:false};try{$('board').setPointerCapture(ev.pointerId);}catch(e){}ac();});
$('board').addEventListener('pointermove',function(ev){if(!down||down.moved||busy)return;var dx=ev.clientX-down.x,dy=ev.clientY-down.y;if(Math.max(Math.abs(dx),Math.abs(dy))<U*.35)return;down.moved=true;
  var x=down.i%LV.w,y=(down.i/LV.w)|0;if(Math.abs(dx)>Math.abs(dy))x+=dx>0?1:-1;else y+=dy>0?1:-1;if(x<0||y<0||x>=LV.w||y>=LV.h)return;var j=y*LV.w+x;if(!LV.mask[j])return;clearSel();act(down.i,j);});
$('board').addEventListener('pointerup',function(ev){if(!down)return;var d=down;down=null;if(d.moved||busy)return;
  if(sel<0){setSel(d.i);return;}if(sel===d.i){clearSel();return;}var a=sel;clearSel();if(B.adj(a,d.i))act(a,d.i);else setSel(d.i);});
function setSel(i){clearSel();sel=i;var c=B.cells[i];if(c&&TE[c.id])TE[c.id].classList.add('sel');}
function clearSel(){if(sel>=0){var c=B.cells[sel];if(c&&TE[c.id])TE[c.id].classList.remove('sel');}sel=-1;}
function clearHint(){[].forEach.call(document.querySelectorAll('.sgt.hint'),function(e){e.classList.remove('hint');});}
setInterval(function(){if(!B||busy||B.done||$('play').classList.contains('hide'))return;if(Date.now()-lastAct>7000&&!document.querySelector('.sgt.hint'))showHint();},1000);
function showHint(){var h=B.hint();if(!h)return;h.forEach(function(i){var c=B.cells[i];if(c&&TE[c.id])TE[c.id].classList.add('hint');});}

/* ---------- a move ---------- */
async function act(a,b){if(busy)return;lastAct=Date.now();clearHint();$('hand').style.display='none';var A=B.cells[a],Bc=B.cells[b];if(!A||!Bc)return;
  var S=B.swap(a,b),g=GEN;busy=true;
  if(!S){sfx('no');var ea=TE[A.id],eb=TE[Bc.id];move(ea,b,160);move(eb,a,160);await wait(170);move(ea,a,160);move(eb,b,160);await wait(170);busy=false;return;}
  view.moves=B.moves;hud();if(view.moves===5&&!warned&&!B.done){warned=true;burst('5 moves left!');}await play(S);if(g!==GEN)return;
  if(B.done){if(B.won())await finish(true);else await finish(false);}
  busy=false;lastAct=Date.now();}
var WORDS=['','','','Sweet as pie!','Yee-haw!','Sugar storm!','Jackpot!','Candy cyclone!'];
async function play(S){var casc=0,g=GEN;
  for(var k=0;k<S.length;k++){if(g!==GEN)return;var s=S[k];
    if(s.t==='swap'){sfx('swap');var ea=TE[s.ia],eb=TE[s.ib];move(ea,s.b,170);move(eb,s.a,170);await wait(180);}
    else if(s.t==='clear'){casc=Math.max(casc,s.casc);await doClear(s);}
    else if(s.t==='fall'){await doFall(s);}
    else if(s.t==='shuffle'){burst('Shuffle!');await wait(300);renderAll(true);await wait(350);}
    else if(s.t==='mark'){var e=TE[s.id];if(e){e.className='sgt sp-'+s.sp;e.innerHTML=candySVG(B.cells[s.i]?B.cells[s.i].c:0,s.sp);}view.moves=s.moves;hud();sfx('make');await wait(120);}}
  if(g===GEN&&casc>=3)burst(WORDS[Math.min(WORDS.length-1,casc)]);}
function fxAt(cls,i,css){var e=document.createElement('div');e.className=cls;var p=pos(i);Object.keys(css||{}).forEach(function(k){e.style.setProperty(k,css[k]);});e.style.left=(p[0]+U/2)+'px';e.style.top=(p[1]+U/2)+'px';$('fxl').appendChild(e);setTimeout(function(){e.remove();},900);return e;}
async function doClear(s){var hasFx=s.fx.length,flown=0;
  s.fx.forEach(function(f){var col=f.c>=0&&CC[f.c]?CC[f.c][0]:'#f9a8d4',p=pos(f.i);
    if(f.t==='line'){sfx('line');var e=document.createElement('div');e.className='beam'+(f.d==='v'?' v':'');e.style.setProperty('--bc',col);
      if(f.d==='h'){e.style.left='0';e.style.width=LV.w*U+'px';e.style.top=(p[1]+U*.3)+'px';e.style.height=U*.4+'px';}else{e.style.top='0';e.style.height=LV.h*U+'px';e.style.left=(p[0]+U*.3)+'px';e.style.width=U*.4+'px';}
      $('fxl').appendChild(e);setTimeout(function(){e.remove();},500);}
    else if(f.t==='boom'||f.t==='cross'||f.t==='nova'){sfx('boom');var r=(f.t==='nova'?Math.max(LV.w,LV.h):f.r===2||f.t==='cross'?2.6:1.6)*U;var e2=document.createElement('div');e2.className='ring';e2.style.setProperty('--bc',col);e2.style.left=(p[0]+U/2-r)+'px';e2.style.top=(p[1]+U/2-r)+'px';e2.style.width=e2.style.height=2*r+'px';$('fxl').appendChild(e2);setTimeout(function(){e2.remove();},600);
      if(f.t==='cross'){['h','v'].forEach(function(d){for(var o=-1;o<=1;o++){var e3=document.createElement('div');e3.className='beam'+(d==='v'?' v':'');e3.style.setProperty('--bc',col);if(d==='h'){e3.style.left='0';e3.style.width=LV.w*U+'px';e3.style.top=(p[1]+o*U+U*.3)+'px';e3.style.height=U*.4+'px';}else{e3.style.top='0';e3.style.height=LV.h*U+'px';e3.style.left=(p[0]+o*U+U*.3)+'px';e3.style.width=U*.4+'px';}$('fxl').appendChild(e3);(function(x){setTimeout(function(){x.remove();},500);})(e3);}});}}
    else if(f.t==='bomb'){sfx('bomb');(f.to||[]).forEach(function(t){var q2=pos(t),dx=q2[0]-p[0],dy=q2[1]-p[1],z=document.createElement('div');z.className='zap';z.style.setProperty('--bc',CC[f.c]?CC[f.c][0]:'#fff');z.style.left=(p[0]+U/2)+'px';z.style.top=(p[1]+U/2)+'px';z.style.width=Math.hypot(dx,dy)+'px';z.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';$('fxl').appendChild(z);setTimeout(function(){z.remove();},500);});}});
  if(hasFx)await wait(140);if(s.fx.length>=2||s.cl.length>=14||s.combo){var bd=$('board');bd.classList.remove('shake');void bd.offsetWidth;bd.classList.add('shake');}
  if(!hasFx)sfx('pop',s.casc);
  var cx=0,cy=0;s.cl.forEach(function(c){var e=TE[c.id];if(e){e.classList.add('pop');(function(x){setTimeout(function(){x.remove();},260);})(e);delete TE[c.id];}
    var p=pos(c.i);cx+=p[0];cy+=p[1];if(view.jelly[c.i]>0){view.jelly[c.i]--;var cl=$('cl'+c.i),jy=cl&&cl.querySelector('.jy');if(jy){if(view.jelly[c.i]===0)jy.classList.add('gone');else jy.classList.remove('j2');}for(var z=0;z<3;z++){var an=Math.random()*6.28,dd=U*(.3+Math.random()*.5);fxAt('spark',c.i,{'--bc':'#f9a8d4','--dx':Math.cos(an)*dd+'px','--dy':Math.sin(an)*dd+'px'});}}
    if(view.got[c.c]!==undefined&&c.sp!=='b'){view.got[c.c]++;if(flown<10){flown++;fly(c);}}
    if(Math.random()<.5){var col=CC[c.c]?CC[c.c][0]:'#fff';for(var k=0;k<2;k++){var a=Math.random()*6.28,d=U*(.4+Math.random()*.6);fxAt('spark',c.i,{'--bc':col,'--dx':Math.cos(a)*d+'px','--dy':Math.sin(a)*d+'px'});}}});
  if(s.cl.length){var e=document.createElement('div');e.className='pts';e.textContent='+'+s.pts.toLocaleString();e.style.left=(cx/s.cl.length+U/2)+'px';e.style.top=(cy/s.cl.length+U/2)+'px';$('fxl').appendChild(e);setTimeout(function(){e.remove();},950);}
  view.score+=s.pts;
  (s.made||[]).forEach(function(m){var cell={c:m.c,sp:m.sp},e2=tileEl(cell,m.i,'new made');$('tiles').appendChild(e2);TE[m.id]=e2;var rg=fxAt('ring',m.i,{'--bc':m.c>=0&&CC[m.c]?CC[m.c][0]:'#f0abfc'});rg.style.left=(pos(m.i)[0]-U*.2)+'px';rg.style.top=(pos(m.i)[1]-U*.2)+'px';rg.style.width=rg.style.height=U*1.4+'px';tip(m.sp);});if((s.made||[]).length)sfx('make');
  hud();await wait(230);}
async function doFall(s){var mx=0,T=$('tiles');
  s.mv.forEach(function(m){var e=TE[m.id];if(!e)return;var ms=120+m.d*55;mx=Math.max(mx,ms);e.style.transitionTimingFunction='cubic-bezier(.45,.05,.6,1.25)';move(e,m.to,ms);});
  s.sp.forEach(function(n){var cell=B.findById?null:null;var e=tileEl({c:n.c,sp:n.sp},n.to,'');var p=pos(n.to);e.style.transition='none';e.style.transform='translate('+p[0]+'px,'+(p[1]-n.d*U)+'px)';T.appendChild(e);TE[n.id]=e;});
  void T.offsetWidth;
  s.sp.forEach(function(n){var e=TE[n.id];var ms=140+n.d*55;mx=Math.max(mx,ms);e.style.transition='';e.style.transitionTimingFunction='cubic-bezier(.45,.05,.6,1.25)';move(e,n.to,ms);});
  await wait(mx+20);s.mv.concat(s.sp).forEach(function(m){var e=TE[m.id];if(e){e.classList.remove('land');void e.offsetWidth;e.classList.add('land');}});}
function fly(c){try{var gk=$('hGoal').querySelector('[data-gc="'+c.c+'"]');if(!gk)return;var br=$('board').getBoundingClientRect(),gr=gk.getBoundingClientRect(),p=pos(c.i),e=document.createElement('div');e.className='flyc';e.innerHTML=candySVG(c.c,'');
  var x0=br.left+p[0],y0=br.top+p[1],x1=gr.left+gr.width/2-U*.35,y1=gr.top+gr.height/2-U*.35;e.style.cssText='position:fixed;left:0;top:0;width:'+U*.7+'px;height:'+U*.7+'px;z-index:50;pointer-events:none';document.body.appendChild(e);
  var an=e.animate([{transform:'translate('+x0+'px,'+y0+'px) scale(1)',opacity:1},{transform:'translate('+((x0+x1)/2)+'px,'+(Math.min(y0,y1)-60)+'px) scale(.9)',opacity:1},{transform:'translate('+x1+'px,'+y1+'px) scale(.45)',opacity:.9}],{duration:620+Math.random()*200,easing:'cubic-bezier(.5,0,.6,1)'});
  an.onfinish=function(){e.remove();gk.classList.remove('bump');void gk.offsetWidth;gk.classList.add('bump');sfx('star');};}catch(x){}}
var TIPS={h:['Stripe!','It clears its whole row. Swap it or match it to fire it.'],v:['Stripe!','It clears its whole column. Swap it or match it to fire it.'],w:['Wrapper!','It blasts the 3\u00d73 around it. Match it to set it off.'],b:['Rainbow Pop!','Swap it with any candy to clear every candy of that color.']};
function tip(sp){var k=sp==='v'?'h':sp;SAVE.tips=SAVE.tips||{};if(SAVE.tips[k]||!TIPS[sp])return;SAVE.tips[k]=1;lss('su_sugar',SAVE);var t=$('tip');t.innerHTML=candySVG(sp==='b'?0:3,sp)+'<div><b>'+TIPS[sp][0]+'</b>'+TIPS[sp][1]+'</div>';t.classList.add('on');clearTimeout(tipT);tipT=setTimeout(function(){t.classList.remove('on');},4200);}
var tipT=0;
function tutorial(){if(LV.n!==1||SAVE.best[1])return;var h=B.hint();if(!h)return;var a=pos(h[0]),b=pos(h[1]),hd=$('hand');hd.style.display='block';hd.style.setProperty('--x0',(a[0]+U*.45)+'px');hd.style.setProperty('--y0',(a[1]+U*.45)+'px');hd.style.setProperty('--x1',(b[0]+U*.45)+'px');hd.style.setProperty('--y1',(b[1]+U*.45)+'px');h.forEach(function(i){var c=B.cells[i];if(c&&TE[c.id])TE[c.id].classList.add('hint');});}
function confetti(){var cols=['#f472b6','#fde047','#4cc3ff','#5be37a','#c77dff','#ff9f1c'],f=$('felt');for(var k=0;k<90;k++){var e=document.createElement('i');e.className='conf';e.style.left=Math.random()*100+'%';e.style.background=cols[k%cols.length];e.style.setProperty('--r',(Math.random()*720-360)+'deg');e.style.setProperty('--dx',(Math.random()*160-80)+'px');e.style.animationDuration=(1.6+Math.random()*1.4)+'s';e.style.animationDelay=(Math.random()*.6)+'s';f.appendChild(e);(function(x){setTimeout(function(){x.remove();},3800);})(e);}}
function burst(t){var b=$('burst');b.textContent=t;b.classList.remove('on');void b.offsetWidth;b.classList.add('on');}

/* ---------- end of a level ---------- */
async function finish(won){var g=GEN;if(won){burst('Level clear!');sfx('win');await wait(900);if(g!==GEN)return;var F=B.finale();if(F.length){burst('Bonus rush!');await play(F);}if(g!==GEN)return;
    view.score=B.score;hud();var st=B.stars(),n=LV.n,first=!SAVE.best[n];SAVE.best[n]=Math.max(SAVE.best[n]||0,st);SAVE.top[n]=Math.max(SAVE.top[n]||0,B.score);lss('su_sugar',SAVE);q('win');if(st===3)q('star3');
    confetti();await wait(300);
    dlg('<h2>'+(st===3?'Sugar-perfect!':st===2?'Sweet work!':'Level clear!')+'</h2><div class="stars">'+[0,1,2].map(function(k){return '<svg viewBox="0 0 24 24" class="'+(k<st?'on':'')+'" style="animation-delay:'+(k*.25)+'s"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21l1.5-7L2 9.3l7-.8z" fill="#fde047" stroke="#b45309" stroke-width="1"/></svg>';}).join('')+'</div><div class="sgbig" id="dSc">0</div><p>'+(first?'Level '+(n+1)+' unlocked.':'Best: '+SAVE.top[n].toLocaleString())+'</p><div class="btns">'+(n<NL?'<button class="go gr" type="button" id="dNext">Next level</button>':'')+'<button class="go gh" type="button" id="dAgain">Replay</button><button class="go gh" type="button" id="dMap">Levels</button></div>',
      function(b){var fin=B.score,t0=performance.now();(function cu(t){var p=Math.min(1,(t-t0)/900),v=Math.round(fin*(1-Math.pow(1-p,3)));var el=b.querySelector('#dSc');if(el)el.textContent=v.toLocaleString();if(p<1)requestAnimationFrame(cu);})(t0);[1,2,3].forEach(function(k){if(k<=st)setTimeout(function(){sfx('star');},k*250);});var nx=b.querySelector('#dNext');if(nx)nx.onclick=function(){closeDlg();intro(n+1);};b.querySelector('#dAgain').onclick=function(){closeDlg();start(n);};b.querySelector('#dMap').onclick=function(){closeDlg();toMap();};});}
  else{sfx('lose');await wait(400);var left=B.goalLeft();
    dlg('<h2>Out of moves</h2><p>'+(LV.goal==='jelly'?left+' syrup left to clear.':LV.goal==='collect'?left+' candies left to collect.':'You needed '+LV.target.toLocaleString()+' points; you got '+B.score.toLocaleString()+'.')+'</p><div class="btns"><button class="go" type="button" id="dRetry">Try again</button><button class="go gh" type="button" id="dMap">Levels</button></div>',
      function(b){b.querySelector('#dRetry').onclick=function(){closeDlg();start(LV.n);};b.querySelector('#dMap').onclick=function(){closeDlg();toMap();};});}}
function toMap(){GEN++;$('felt').classList.remove('playing');$('play').classList.add('hide');$('map').classList.remove('hide');B=null;drawMap();}
$('bBack').onclick=function(){GEN++;busy=false;toMap();};
$('bRestart').onclick=function(){if(!LV)return;start(LV.n);};
$('bHint').onclick=function(){if(busy||!B)return;clearHint();showHint();lastAct=Date.now();};
$('bHelp').onclick=function(){howDlg();};

/* ---------- dialogs ---------- */
function dlg(html,wire){var d=$('dlg');$('dbox').innerHTML=html;d.classList.remove('hide');try{var fr=$('felt').getBoundingClientRect(),vh=window.innerHeight||800,bx=$('dbox'),bh=bx.offsetHeight;bx.style.marginTop=Math.max(10,Math.min(fr.height-bh-10,-fr.top+(vh-bh)/2))+'px';}catch(e){}
  [].forEach.call($('dbox').querySelectorAll('[data-x]'),function(b){b.onclick=closeDlg;});if(wire)wire($('dbox'));}
function closeDlg(){$('dlg').classList.add('hide');}
function howDlg(){dlg('<h2>How to play</h2><div class="howg">'+candySVG(0,'')+'<div><b>Match 3</b> or more by swapping two neighbors.</div>'+candySVG(4,'h')+'<div><b>Match 4</b> in a line: a <b>Stripe</b> that clears its whole row or column.</div>'+candySVG(1,'w')+'<div><b>L or T shape</b>: a <b>Wrapper</b> that blasts the 3×3 around it.</div>'+candySVG(0,'b')+'<div><b>Match 5</b> in a line: a <b>Rainbow Pop</b>. Swap it with a candy to clear every candy of that color.</div></div><p>Swap two specials together for a bigger blast. Leftover moves turn into bonus Stripes when you win.</p><div class="btns"><button class="go gr" type="button" data-x="1">Let’s go</button></div>');}

/* ---------- boot ---------- */
document.body.insertAdjacentHTML('afterbegin',defs());(function(){var im=new Image();im.onerror=function(){ARTON=false;if(B)renderAll(false);drawMap();};im.src=SART+'candy_0.webp';['candy_1','candy_2','candy_3','candy_4','candy_5','rainbow','syrup','bg_play'].forEach(function(n){var x=new Image();x.src=SART+n+'.webp';});})();applyTheme();drawMap();
window.__sg_dbg={start:start,board:function(){return B;},act:act,map:toMap};
})();
