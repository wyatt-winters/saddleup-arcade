/* ===== Sugar Rush: match-3 engine (board, matches, specials, combos, gravity, levels) =====
   Pure logic, no DOM. The UI plays back the step list each move returns. */
var M3=(function(){'use strict';
function rng(seed){var s=seed>>>0||1;return function(){s=(s+0x6D2B79F5)>>>0;var t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
var NC=6;/* candy colors */
var PTS=60;

/* ---------- levels ---------- */
/* column ranges keep every column one solid strip, so gravity and refills always work */
var SHAPES=[
  function(w,h){return null;},
  function(w,h){return [[1,h-1],[0,h],[0,h],[0,h],[0,h],[0,h],[0,h],[1,h-1],[1,h-1]].slice(0,w);},/* soft corners */
  function(w,h){var o=[];for(var x=0;x<w;x++){var d=Math.min(x,w-1-x);o.push([Math.max(0,2-d),h-Math.max(0,2-d)]);}return o;},/* octagon */
  function(w,h){var o=[];for(var x=0;x<w;x++)o.push(x<2||x>=w-2?[2,h]:[0,h]);return o;},/* towers in the middle */
  function(w,h){var o=[];for(var x=0;x<w;x++)o.push(x===0||x===w-1?[0,h-3]:[0,h]);return o;},/* short sides */
  function(w,h){var o=[];for(var x=0;x<w;x++){var d=Math.abs(x-(w-1)/2);o.push([d>2.5?2:0,h-(d>2.5?2:0)]);}return o;}];
var GOALS=['score','jelly','collect'];
var CAL=/*CAL*/{"1":{"t":63600,"c":[],"m":28},"2":{"t":69500,"c":[65],"m":27},"3":{"t":80300,"c":[],"m":32},"4":{"t":95600,"c":[],"m":32},"5":{"t":71800,"c":[62],"m":26},"6":{"t":63900,"c":[],"m":26},"7":{"t":153800,"c":[],"m":31},"8":{"t":78500,"c":[80],"m":26},"9":{"t":38700,"c":[],"m":30},"10":{"t":46700,"c":[],"m":30},"11":{"t":23200,"c":[],"m":27},"12":{"t":40200,"c":[],"m":31},"13":{"t":39700,"c":[],"m":32},"14":{"t":38400,"c":[44,40],"m":26},"15":{"t":41000,"c":[],"m":30},"16":{"t":34200,"c":[],"m":29},"17":{"t":35300,"c":[],"m":26},"18":{"t":22900,"c":[],"m":25},"19":{"t":38600,"c":[],"m":31},"20":{"t":30000,"c":[],"m":26},"21":{"t":33800,"c":[],"m":26},"22":{"t":24700,"c":[32,31],"m":27},"23":{"t":20000,"c":[31,27],"m":25},"24":{"t":32000,"c":[],"m":30},"25":{"t":44500,"c":[],"m":31},"26":{"t":24700,"c":[35,32],"m":25},"27":{"t":29000,"c":[],"m":30},"28":{"t":31400,"c":[],"m":28},"29":{"t":23900,"c":[],"m":25},"30":{"t":47000,"c":[],"m":30},"31":{"t":29200,"c":[43,36],"m":26},"32":{"t":27200,"c":[37,31],"m":25},"33":{"t":29100,"c":[],"m":29},"34":{"t":31700,"c":[38,37],"m":24},"35":{"t":42700,"c":[],"m":24},"36":{"t":20000,"c":[],"m":24},"37":{"t":32900,"c":[],"m":31},"38":{"t":24200,"c":[32,31],"m":24},"39":{"t":24900,"c":[],"m":28},"40":{"t":32300,"c":[41,43,42],"m":23},"41":{"t":11700,"c":[],"m":24},"42":{"t":10800,"c":[],"m":25},"43":{"t":17300,"c":[18,19,16],"m":23},"44":{"t":14100,"c":[19,20,17],"m":25},"45":{"t":18800,"c":[],"m":22},"46":{"t":12500,"c":[],"m":44},"47":{"t":11700,"c":[14,14,13],"m":22},"48":{"t":10600,"c":[],"m":39},"49":{"t":16000,"c":[],"m":43},"50":{"t":15300,"c":[17,18,18],"m":22},"51":{"t":12200,"c":[],"m":23},"52":{"t":12700,"c":[17,16,15],"m":23},"53":{"t":12200,"c":[],"m":23},"54":{"t":15600,"c":[],"m":23},"55":{"t":12500,"c":[16,14,18],"m":22},"56":{"t":12500,"c":[],"m":21},"57":{"t":12600,"c":[],"m":50},"58":{"t":10900,"c":[17,14,15],"m":22},"59":{"t":13500,"c":[],"m":22},"60":{"t":15500,"c":[],"m":23},"61":{"t":14000,"c":[],"m":50},"62":{"t":9900,"c":[13,13,15],"m":21},"63":{"t":11400,"c":[],"m":21},"64":{"t":15400,"c":[],"m":50},"65":{"t":11400,"c":[14,17,17],"m":21},"66":{"t":11800,"c":[],"m":21},"67":{"t":12200,"c":[15,12,13],"m":23},"68":{"t":11300,"c":[],"m":22},"69":{"t":13800,"c":[],"m":51},"70":{"t":18100,"c":[19,20,20],"m":23},"71":{"t":9900,"c":[],"m":21},"72":{"t":13700,"c":[],"m":50},"73":{"t":15100,"c":[],"m":48},"74":{"t":14100,"c":[],"m":21},"75":{"t":16700,"c":[],"m":50},"76":{"t":13900,"c":[],"m":49},"77":{"t":12500,"c":[15,19,13],"m":22},"78":{"t":11300,"c":[],"m":49},"79":{"t":12400,"c":[],"m":48},"80":{"t":11600,"c":[17,15,14],"m":21},"81":{"t":9900,"c":[],"m":47},"82":{"t":12100,"c":[17,17,17],"m":22},"83":{"t":12100,"c":[],"m":21},"84":{"t":16500,"c":[],"m":47},"85":{"t":14100,"c":[],"m":48},"86":{"t":12000,"c":[],"m":21},"87":{"t":13700,"c":[],"m":50},"88":{"t":11000,"c":[],"m":48},"89":{"t":9900,"c":[],"m":21},"90":{"t":10400,"c":[],"m":20},"91":{"t":16100,"c":[],"m":48},"92":{"t":11700,"c":[13,14,13],"m":19},"93":{"t":10500,"c":[],"m":46},"94":{"t":10800,"c":[13,13,13],"m":19},"95":{"t":11900,"c":[],"m":20},"96":{"t":9500,"c":[],"m":20},"97":{"t":12800,"c":[],"m":48},"98":{"t":10700,"c":[],"m":19},"99":{"t":11300,"c":[],"m":19},"100":{"t":13900,"c":[14,16,15],"m":18},"101":{"t":10900,"c":[],"m":20},"102":{"t":11900,"c":[],"m":46},"103":{"t":8600,"c":[14,9,10],"m":18},"104":{"t":8500,"c":[10,12,12],"m":18},"105":{"t":13500,"c":[],"m":20},"106":{"t":11200,"c":[12,13,13],"m":18},"107":{"t":12600,"c":[17,17,14],"m":20},"108":{"t":11300,"c":[],"m":20},"109":{"t":14600,"c":[],"m":47},"110":{"t":11900,"c":[15,17,13],"m":18},"111":{"t":10800,"c":[],"m":47},"112":{"t":14700,"c":[],"m":46},"113":{"t":9300,"c":[],"m":19},"114":{"t":9500,"c":[],"m":19},"115":{"t":10500,"c":[],"m":47},"116":{"t":9600,"c":[],"m":17},"117":{"t":8100,"c":[],"m":18},"118":{"t":8900,"c":[],"m":45},"119":{"t":8800,"c":[12,11,12],"m":16},"120":{"t":13200,"c":[],"m":44},"121":{"t":6500,"c":[11,10,10],"m":17},"122":{"t":8700,"c":[],"m":16},"123":{"t":10700,"c":[],"m":44},"124":{"t":7500,"c":[11,12,12],"m":17},"125":{"t":7200,"c":[12,9,10],"m":18},"126":{"t":13200,"c":[],"m":45},"127":{"t":11400,"c":[],"m":45},"128":{"t":8600,"c":[],"m":18},"129":{"t":10000,"c":[],"m":18},"130":{"t":12500,"c":[],"m":46},"131":{"t":12000,"c":[],"m":18},"132":{"t":11200,"c":[],"m":44},"133":{"t":6600,"c":[9,10,10],"m":16},"134":{"t":10400,"c":[15,13,12],"m":19},"135":{"t":9200,"c":[],"m":16},"136":{"t":8000,"c":[10,9,9],"m":17},"137":{"t":9000,"c":[11,9,10],"m":16},"138":{"t":8200,"c":[],"m":44},"139":{"t":9300,"c":[12,12,12],"m":18},"140":{"t":11500,"c":[],"m":18},"141":{"t":9600,"c":[],"m":16},"142":{"t":12500,"c":[],"m":44},"143":{"t":12900,"c":[17,14,15],"m":19},"144":{"t":14300,"c":[],"m":45},"145":{"t":9900,"c":[15,13,12],"m":17},"146":{"t":10200,"c":[12,12,12],"m":16},"147":{"t":13400,"c":[],"m":46},"148":{"t":9900,"c":[12,11,13],"m":16},"149":{"t":9300,"c":[],"m":19},"150":{"t":11400,"c":[],"m":18}}/*CAL*/;/* tuned targets per level, from the balancing run */
function level(n){var r=rng(n*7919+13);n=Math.max(1,n|0);
  var w=n<6?7:n%7===0?9:8,h=n<6?7:n%5===0?9:8;
  var colors=n<=8?4:n<=40?5:6;
  var goal=n===1?'score':n===2?'collect':n===3?'jelly':GOALS[(n+Math.floor(r()*2))%3];
  var shp=n<6?0:Math.floor(r()*SHAPES.length);var cols=SHAPES[shp](w,h);if(!cols){cols=[];for(var x=0;x<w;x++)cols.push([0,h]);}
  var mask=[];for(var y=0;y<h;y++)for(var x2=0;x2<w;x2++)mask.push(y>=cols[x2][0]&&y<cols[x2][1]?1:0);
  var moves=Math.max(14,Math.round(26-Math.min(10,n/12)+(goal==='jelly'?4:0)+r()*3));
  var L={n:n,w:w,h:h,mask:mask,colors:colors,moves:moves,goal:goal,seed:n*104729+7,jelly:[],collect:[],target:0};
  if(goal==='jelly'){var j=[],band=Math.min(4,2+Math.floor(n/25));
    for(var y2=0;y2<h;y2++)for(var x3=0;x3<w;x3++){var i=y2*w+x3;if(!mask[i])continue;var inC=Math.abs(x3-(w-1)/2)<band&&Math.abs(y2-(h-1)/2)<band;if(inC||(n>30&&(x3+y2)%4===0))j.push(i);}
    L.jelly=j;L.jdouble=n>45?j.filter(function(_,k){return k%3===0;}):[];}
  if(goal==='collect'){var k=n<10?1:n<40?2:3,pool=[];for(var c=0;c<colors;c++)pool.push(c);for(var q=0;q<k;q++){var c2=pool.splice(Math.floor(r()*pool.length),1)[0];L.collect.push({c:c2,n:0});}}
  var cal=CAL&&CAL[n];
  if(cal){L.target=cal.t;if(L.collect.length)L.collect.forEach(function(x,i){x.n=cal.c[i]||12;});if(cal.m)L.moves=cal.m;}
  else{L.target=Math.round((1800+moves*190)*(colors===4?1.25:colors===5?1:0.85)/100)*100;L.collect.forEach(function(x){x.n=Math.round(moves*(colors===4?1.3:colors===5?1:0.8));});}
  L.stars=[L.target,Math.round(L.target*1.6/100)*100,Math.round(L.target*2.3/100)*100];
  return L;}

/* ---------- board ---------- */
function Board(L,seed){var me=this;me.L=L;me.w=L.w;me.h=L.h;me.mask=L.mask;me.r=rng(seed||L.seed);me.nid=1;
  me.cells=[];me.jelly=[];for(var i=0;i<L.w*L.h;i++){me.cells.push(null);me.jelly.push(0);}
  L.jelly.forEach(function(i){me.jelly[i]=1;});(L.jdouble||[]).forEach(function(i){me.jelly[i]=2;});
  me.score=0;me.moves=L.moves;me.got={};L.collect.forEach(function(x){me.got[x.c]=0;});me.done=false;
  me.fill();}
Board.prototype.ok=function(i){return i>=0&&i<this.mask.length&&this.mask[i]===1;};
Board.prototype.xy=function(i){return [i%this.w,(i/this.w)|0];};
Board.prototype.at=function(x,y){if(x<0||y<0||x>=this.w||y>=this.h)return -1;var i=y*this.w+x;return this.mask[i]?i:-1;};
Board.prototype.mk=function(c,sp){return {id:this.nid++,c:c,sp:sp||''};};
Board.prototype.rc=function(){return Math.floor(this.r()*this.L.colors);};
Board.prototype.fill=function(){var me=this,tries=0;
  do{for(var y=0;y<me.h;y++)for(var x=0;x<me.w;x++){var i=y*me.w+x;if(!me.mask[i]){me.cells[i]=null;continue;}
      var c,g=0;do{c=me.rc();g++;}while(g<30&&((x>1&&me.col(x-1,y)===c&&me.col(x-2,y)===c)||(y>1&&me.col(x,y-1)===c&&me.col(x,y-2)===c)));
      me.cells[i]=me.mk(c);}}while(!me.anyMove()&&++tries<50);};
Board.prototype.col=function(x,y){var i=this.at(x,y);if(i<0)return -9;var c=this.cells[i];return c&&c.sp!=='b'?c.c:-9;};
Board.prototype.adj=function(a,b){var p=this.xy(a),q=this.xy(b);return Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])===1;};
/* all runs of 3+ */
Board.prototype.runs=function(){var me=this,out=[];
  for(var y=0;y<me.h;y++){var x=0;while(x<me.w){var c=me.col(x,y),e=x+1;if(c<0){x++;continue;}while(e<me.w&&me.col(e,y)===c)e++;if(e-x>=3){var cs=[];for(var k=x;k<e;k++)cs.push(y*me.w+k);out.push({d:'h',c:c,cs:cs});}x=e;}}
  for(var x2=0;x2<me.w;x2++){var y2=0;while(y2<me.h){var c2=me.col(x2,y2),e2=y2+1;if(c2<0){y2++;continue;}while(e2<me.h&&me.col(x2,e2)===c2)e2++;if(e2-y2>=3){var cs2=[];for(var k2=y2;k2<e2;k2++)cs2.push(k2*me.w+x2);out.push({d:'v',c:c2,cs:cs2});}y2=e2;}}
  return out;};
/* join runs that share a candy into one group, and pick the special it makes */
Board.prototype.groups=function(prefer){var R=this.runs(),G=[];
  R.forEach(function(r){var hit=G.filter(function(g){return g.c===r.c&&r.cs.some(function(i){return g.set[i];});});
    var g=hit[0]||{c:r.c,set:{},runs:[]};if(!hit[0])G.push(g);hit.slice(1).forEach(function(o){Object.keys(o.set).forEach(function(i){g.set[i]=1;});g.runs=g.runs.concat(o.runs);G.splice(G.indexOf(o),1);});
    r.cs.forEach(function(i){g.set[i]=1;});g.runs.push(r);});
  G.forEach(function(g){g.cs=Object.keys(g.set).map(Number);var mx=0,hh=0,vv=0;g.runs.forEach(function(r){mx=Math.max(mx,r.cs.length);if(r.d==='h')hh=1;else vv=1;});
    var lenH=0;g.runs.forEach(function(r){if(r.d==='h')lenH=Math.max(lenH,r.cs.length);});
    g.make=mx>=5?'b':hh&&vv?'w':mx===4?(lenH===4?'v':'h'):'';
    var at=-1;(prefer||[]).forEach(function(p){if(at<0&&g.set[p])at=p;});
    if(at<0){if(hh&&vv){var cnt={};g.runs.forEach(function(r){r.cs.forEach(function(i){cnt[i]=(cnt[i]||0)+1;});});Object.keys(cnt).forEach(function(i){if(cnt[i]>1)at=+i;});}
      if(at<0){var lr=g.runs.reduce(function(a,b){return b.cs.length>a.cs.length?b:a;});at=lr.cs[Math.floor(lr.cs.length/2)];}}
    g.at=at;});
  return G;};
Board.prototype.hasMatchAt=function(i){var me=this,p=me.xy(i),c=me.col(p[0],p[1]);if(c<0)return false;
  function run(dx,dy){var n=0,x=p[0]+dx,y=p[1]+dy;while(me.col(x,y)===c){n++;x+=dx;y+=dy;}return n;}
  return run(1,0)+run(-1,0)>=2||run(0,1)+run(0,-1)>=2;};
Board.prototype.swapCells=function(a,b){var t=this.cells[a];this.cells[a]=this.cells[b];this.cells[b]=t;};
Board.prototype.isSwap=function(a,b){var me=this;if(!me.ok(a)||!me.ok(b)||!me.adj(a,b))return false;var A=me.cells[a],B=me.cells[b];if(!A||!B)return false;
  if(A.sp==='b'||B.sp==='b')return true;if(A.sp&&B.sp)return true;
  me.swapCells(a,b);var m=me.hasMatchAt(a)||me.hasMatchAt(b);me.swapCells(a,b);return m;};
Board.prototype.allMoves=function(){var me=this,o=[];for(var i=0;i<me.cells.length;i++){if(!me.ok(i))continue;var p=me.xy(i),r=me.at(p[0]+1,p[1]),d=me.at(p[0],p[1]+1);
  if(r>=0&&me.isSwap(i,r))o.push([i,r]);if(d>=0&&me.isSwap(i,d))o.push([i,d]);}return o;};
Board.prototype.anyMove=function(){var me=this;for(var i=0;i<me.cells.length;i++){if(!me.ok(i))continue;var p=me.xy(i),r=me.at(p[0]+1,p[1]),d=me.at(p[0],p[1]+1);if((r>=0&&me.isSwap(i,r))||(d>=0&&me.isSwap(i,d)))return true;}return false;};
Board.prototype.hint=function(){var m=this.allMoves();if(!m.length)return null;var me=this,best=m[0],bs=-1;
  m.forEach(function(mv){var A=me.cells[mv[0]],B=me.cells[mv[1]],s=(A.sp?3:0)+(B.sp?3:0);if(s>bs){bs=s;best=mv;}});return best;};

/* ---------- clearing ---------- */
/* clear a set of cells; specials inside go off and widen the set. Returns the step for the UI. */
Board.prototype.blast=function(seed,mult,keep,fxIn){var me=this,Q=seed.slice(),hit={},fx=fxIn||[],guard=0;keep=keep||{};
  while(Q.length&&guard++<500){var i=Q.shift();if(hit[i]||!me.ok(i)||!me.cells[i])continue;hit[i]=1;var c=me.cells[i];if(keep[i])continue;
    if(c.sp==='h'||c.sp==='v'){var p=me.xy(i);fx.push({t:'line',i:i,d:c.sp,c:c.c});if(c.sp==='h')for(var x=0;x<me.w;x++)Q.push(me.at(x,p[1]));else for(var y=0;y<me.h;y++)Q.push(me.at(p[0],y));}
    else if(c.sp==='w'){var p2=me.xy(i);fx.push({t:'boom',i:i,r:1,c:c.c});for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++)Q.push(me.at(p2[0]+dx,p2[1]+dy));}
    else if(c.sp==='b'){var tc=me.common();fx.push({t:'bomb',i:i,c:tc,to:[]});var last=fx[fx.length-1];for(var k=0;k<me.cells.length;k++){var o=me.cells[k];if(o&&o.c===tc&&o.sp!=='b'){Q.push(k);last.to.push(k);}}}}
  var out=[];Object.keys(hit).forEach(function(k){k=+k;if(keep[k])return;var c=me.cells[k];if(!c)return;out.push({i:k,id:c.id,c:c.c,sp:c.sp});
    if(me.got[c.c]!==undefined&&c.sp!=='b')me.got[c.c]++;if(me.jelly[k]>0)me.jelly[k]--;me.cells[k]=null;});
  var pts=out.length*PTS*mult;me.score+=pts;return {cl:out,fx:fx,pts:pts};};
Board.prototype.common=function(){var n={},best=0,bc=0;this.cells.forEach(function(c){if(c&&c.sp!=='b'){n[c.c]=(n[c.c]||0)+1;if(n[c.c]>best){best=n[c.c];bc=c.c;}}});return bc;};
/* gravity + refill, as a list of moves for the UI */
Board.prototype.fall=function(){var me=this,mv=[],sp=[];
  for(var x=0;x<me.w;x++){var ys=[];for(var y=0;y<me.h;y++)if(me.mask[y*me.w+x])ys.push(y);if(!ys.length)continue;
    var wr=ys.length-1;for(var k=ys.length-1;k>=0;k--){var i=ys[k]*me.w+x,c=me.cells[i];if(c){var to=ys[wr]*me.w+x;if(to!==i){me.cells[to]=c;me.cells[i]=null;mv.push({id:c.id,from:i,to:to,d:ys[wr]-ys[k]});}wr--;}}
    var nNew=wr+1;for(var k2=wr;k2>=0;k2--){var t=ys[k2]*me.w+x,nc=me.mk(me.rc());me.cells[t]=nc;sp.push({id:nc.id,c:nc.c,sp:'',to:t,above:nNew-k2,d:ys[k2]-ys[0]+nNew-k2+1});}}
  return {mv:mv,sp:sp};};
/* resolve every match on the board until it settles; steps are pushed to S */
Board.prototype.settle=function(S,prefer,casc){var me=this;casc=casc||1;
  for(var loop=0;loop<60;loop++){var G=me.groups(loop===0?prefer:null);if(!G.length)break;
    var seed=[],made=[],keep={};G.forEach(function(g){g.cs.forEach(function(i){seed.push(i);});});
    var res=me.blast(seed,casc,{},[]);
    G.forEach(function(g){if(!g.make)return;var i=g.at;if(me.cells[i])return;var nc=me.mk(g.make==='b'?-1:g.c,g.make);me.cells[i]=nc;made.push({i:i,id:nc.id,c:nc.c,sp:nc.sp});me.score+=g.make==='b'?200:g.make==='w'?120:60;});
    S.push({t:'clear',cl:res.cl,fx:res.fx,made:made,pts:res.pts,casc:casc});
    var f=me.fall();S.push({t:'fall',mv:f.mv,sp:f.sp});casc++;}
  if(!me.anyMove()){me.shuffle();S.push({t:'shuffle',cells:me.snapshot()});}
  return casc;};
Board.prototype.shuffle=function(){var me=this,tries=0;do{var list=[];me.cells.forEach(function(c,i){if(c)list.push(c);});
    for(var k=list.length-1;k>0;k--){var j=Math.floor(me.r()*(k+1)),t=list[k];list[k]=list[j];list[j]=t;}
    var n=0;for(var i=0;i<me.cells.length;i++)if(me.cells[i])me.cells[i]=list[n++];}
  while((me.runs().length||!me.anyMove())&&++tries<80);if(!me.anyMove()||me.runs().length){var keep=me.cells.map(function(c){return c&&c.sp?c:null;});me.fill();keep.forEach(function(c,i){if(c)me.cells[i]=c;});}};
Board.prototype.snapshot=function(){return this.cells.map(function(c){return c?{id:c.id,c:c.c,sp:c.sp}:null;});};
/* a player's move: returns the steps to animate, or null if the swap doesn't work */
Board.prototype.swap=function(a,b){var me=this;if(me.done||me.moves<=0||!me.isSwap(a,b))return null;var S=[];me.moves--;
  var A=me.cells[a],B=me.cells[b];S.push({t:'swap',a:a,b:b,ia:A.id,ib:B.id});me.swapCells(a,b);
  if(A.sp&&B.sp||A.sp==='b'||B.sp==='b'){me.combo(S,b,a);me.settle(S,null,2);}
  else me.settle(S,[b,a],1);
  me.check();return S;};
/* two specials swapped together */
Board.prototype.combo=function(S,ia,ib){var me=this,A=me.cells[ia],B=me.cells[ib],fx=[],seed=[];
  var sa=A.sp,sb=B.sp,p=me.xy(ia),x,y,k;
  function row(yy){for(var xx=0;xx<me.w;xx++)seed.push(me.at(xx,yy));}function colm(xx){for(var yy=0;yy<me.h;yy++)seed.push(me.at(xx,yy));}
  var L=function(s){return s==='h'||s==='v';};
  if(sa==='b'&&sb==='b'){fx.push({t:'nova',i:ia});for(k=0;k<me.cells.length;k++)if(me.cells[k])seed.push(k);me.cells[ia].sp='';me.cells[ib].sp='';}
  else if(sa==='b'||sb==='b'){var bi=sa==='b'?ia:ib,oi=sa==='b'?ib:ia,O=me.cells[oi],tc=O.c,to=[];
    for(k=0;k<me.cells.length;k++){var c=me.cells[k];if(c&&c.c===tc&&c.sp!=='b'){to.push(k);if(O.sp==='h'||O.sp==='v'){c.sp=me.r()<.5?'h':'v';}else if(O.sp==='w')c.sp='w';}}
    fx.push({t:'bomb',i:bi,c:tc,to:to,make:O.sp||''});me.cells[bi].sp='';seed=to.concat([bi]);}
  else if(L(sa)&&L(sb)){A.sp='';B.sp='';fx.push({t:'line',i:ia,d:'h',c:A.c},{t:'line',i:ia,d:'v',c:A.c});row(p[1]);colm(p[0]);seed.push(ib);}
  else if((L(sa)&&sb==='w')||(sa==='w'&&L(sb))){A.sp='';B.sp='';for(k=-1;k<=1;k++){row(p[1]+k);colm(p[0]+k);}fx.push({t:'cross',i:ia,c:A.c});}
  else if(sa==='w'&&sb==='w'){A.sp='';B.sp='';fx.push({t:'boom',i:ia,r:2,c:A.c});for(y=-2;y<=2;y++)for(x=-2;x<=2;x++)seed.push(me.at(p[0]+x,p[1]+y));seed.push(ib);}
  var res=me.blast(seed.filter(function(i){return i>=0;}),2,{},fx);S.push({t:'clear',cl:res.cl,fx:res.fx,made:[],pts:res.pts,casc:1,combo:1});
  var f=me.fall();S.push({t:'fall',mv:f.mv,sp:f.sp});};
Board.prototype.goalLeft=function(){var me=this,L=me.L;
  if(L.goal==='jelly'){var n=0;me.jelly.forEach(function(j){n+=j;});return n;}
  if(L.goal==='collect'){var t=0;L.collect.forEach(function(x){t+=Math.max(0,x.n-(me.got[x.c]||0));});return t;}
  return Math.max(0,L.target-me.score);};
Board.prototype.won=function(){return this.goalLeft()===0&&this.score>=(this.L.goal==='score'?this.L.target:0);};
Board.prototype.check=function(){if(this.moves<=0||(this.L.goal!=='score'&&this.won()))this.done=true;};
Board.prototype.stars=function(){var s=this.L.stars,n=0;for(var k=0;k<3;k++)if(this.score>=s[k])n=k+1;return this.won()?Math.max(1,n):0;};
/* the finale: leftover moves become lines that go off, then every special left fires */
Board.prototype.finale=function(){var me=this,S=[];
  while(me.moves>0){me.moves--;var pool=[];me.cells.forEach(function(c,i){if(c&&!c.sp)pool.push(i);});if(!pool.length)break;var i=pool[Math.floor(me.r()*pool.length)];
    me.cells[i].sp=me.r()<.5?'h':'v';S.push({t:'mark',i:i,id:me.cells[i].id,sp:me.cells[i].sp,moves:me.moves});
    var res=me.blast([i],1,{},[]);me.score+=600;S.push({t:'clear',cl:res.cl,fx:res.fx,made:[],pts:res.pts+600,casc:1});var f=me.fall();S.push({t:'fall',mv:f.mv,sp:f.sp});me.settle(S,null,2);}
  for(var g=0;g<20;g++){var sp=[];me.cells.forEach(function(c,i){if(c&&c.sp)sp.push(i);});if(!sp.length)break;var r2=me.blast(sp,1,{},[]);S.push({t:'clear',cl:r2.cl,fx:r2.fx,made:[],pts:r2.pts,casc:1});var f2=me.fall();S.push({t:'fall',mv:f2.mv,sp:f2.sp});me.settle(S,null,2);}
  return S;};
return {level:level,Board:Board,rng:rng,NC:NC,setCal:function(c){CAL=c;}};
})();
if(typeof module!=='undefined')module.exports=M3;
