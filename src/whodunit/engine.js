/* ===== MurdokuEngine: seeded murder-mystery logic grids (no DOM) =====
   MurdokuEngine.generate(level) -> puzzle, the same for everyone. Levels 1-200:
   5x5 for 1-50, 6x6 for 51-130, 7x7 for 131-200.
   Rules: one character at most per row and per column (N characters on an NxN grid, so exactly one each),
   characters stand only on open tiles, and the victim is alone in a room with exactly one suspect: the killer.
   Each puzzle is built solution-first, then clues are added until a backtracking solver proves the answer
   is the only one, then any clue that is not needed is pruned. */
var MurdokuEngine=(function(){
'use strict';
var BLOCK=['table','shelf','plant','statue'],STAND=['rug','bed','chair','window'];
var LEVELS=200;
function rng(seed){var s=seed>>>0;return function(){s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function ri(r,n){return Math.floor(r()*n);}
function shuf(a,r){for(var i=a.length-1;i>0;i--){var j=ri(r,i+1),t=a[i];a[i]=a[j];a[j]=t;}return a;}
function sizeFor(L){return L<=50?5:L<=130?6:7;}
function tierFor(L){return L<=50?0:L<=100?1:L<=150?2:3;}
var TIERS=['Easy','Medium','Hard','Master'];

/* ---------- rooms: K contiguous regions grown from spread-out seeds ---------- */
function partition(N,K,r){
  for(var at=0;at<200;at++){var g=new Array(N*N).fill(-1),sz=[],fr=[],i,k;
    var seeds=[];for(k=0;k<K;k++){var best=-1,bd=-1;for(var t=0;t<12;t++){var c=ri(r,N*N);if(g[c]>=0)continue;var d=99;seeds.forEach(function(s){d=Math.min(d,Math.abs((s/N|0)-(c/N|0))+Math.abs(s%N-c%N));});if(d>bd){bd=d;best=c;}}
      if(best<0)break;seeds.push(best);g[best]=k;sz.push(1);}
    if(seeds.length<K)continue;
    var left=N*N-K,guard=0;
    while(left>0&&guard++<5000){/* grow the smallest rooms more often, so sizes stay even-ish */
      var order=[];for(k=0;k<K;k++)order.push(k);order.sort(function(a,b){return (sz[a]+r()*3)-(sz[b]+r()*3);});
      var grown=false;for(var oi=0;oi<K&&!grown;oi++){k=order[oi];var cand=[];
        for(i=0;i<N*N;i++)if(g[i]===k){var y=i/N|0,x=i%N;[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var yy=y+d[0],xx=x+d[1];if(yy>=0&&yy<N&&xx>=0&&xx<N&&g[yy*N+xx]<0)cand.push(yy*N+xx);});}
        if(cand.length){var c2=cand[ri(r,cand.length)];g[c2]=k;sz[k]++;left--;grown=true;}}
      if(!grown)break;}
    if(left>0)continue;
    var mn=Math.min.apply(null,sz);if(mn<3)continue;
    return g;}
  return null;}

/* ---------- solver: counts solutions (stops at `limit`) ---------- */
function solve(P,clues,limit,wantSol,cap){
  var N=P.N,NC=N,cells=N*N,room=P.room,K=P.K,V=P.victim,i,c;
  limit=limit||2;cap=cap||400000;
  /* unary filters -> candidate cells per character */
  var cand=[];for(c=0;c<NC;c++){var a=[];for(i=0;i<cells;i++)if(!P.blocked[i])a.push(i);cand.push(a);}
  var bins=[],roomMax=new Array(K).fill(99),roomExact=new Array(K).fill(-1),alone=[];
  clues.forEach(function(q){
    switch(q.t){
      case 'in':cand[q.a]=cand[q.a].filter(function(i){return room[i]===q.r;});break;
      case 'notin':cand[q.a]=cand[q.a].filter(function(i){return room[i]!==q.r;});break;
      case 'on':cand[q.a]=cand[q.a].filter(function(i){return P.prop[i]===q.p;});break;
      case 'adj':cand[q.a]=cand[q.a].filter(function(i){return P.adj[i][q.p];});break;
      case 'row':cand[q.a]=cand[q.a].filter(function(i){return (i/N|0)===q.k;});break;
      case 'col':cand[q.a]=cand[q.a].filter(function(i){return i%N===q.k;});break;
      case 'edge':cand[q.a]=cand[q.a].filter(function(i){return P.edge[i];});break;
      case 'notedge':cand[q.a]=cand[q.a].filter(function(i){return !P.edge[i];});break;
      case 'empty':roomMax[q.r]=0;break;
      case 'count':roomMax[q.r]=Math.min(roomMax[q.r],q.k);roomExact[q.r]=q.k;break;
      case 'alone':alone.push(q.a);break;
      default:bins.push(q);}
  });
  for(c=0;c<NC;c++)if(!cand[c].length)return {n:0};
  var pos=new Array(NC).fill(-1),rowU=0,colU=0,rc=new Array(K).fill(0),isAlone=new Array(NC).fill(false);alone.forEach(function(a){isAlone[a]=true;});
  var binOf=[];for(c=0;c<NC;c++)binOf.push([]);bins.forEach(function(q){binOf[q.a].push(q);binOf[q.b].push(q);});
  function binOK(q){var pa=pos[q.a],pb=pos[q.b];if(pa<0||pb<0)return true;
    switch(q.t){case 'above':return (pa/N|0)<(pb/N|0);case 'left':return pa%N<pb%N;case 'same':return room[pa]===room[pb];case 'diff':return room[pa]!==room[pb];}return true;}
  var count=0,first=null,nodes=0,FULL=(1<<N)-1,ra=new Array(K).fill(0);
  function ok(ch,cell){var rm=room[cell];
    if(rc[rm]+1>roomMax[rm])return false;
    if(rc[rm]>=2&&(pos[V]>=0&&room[pos[V]]===rm))return false;      /* victim's room holds exactly 2 */
    if(ch===V&&rc[rm]>=2)return false;
    if(ra[rm]||(isAlone[ch]&&rc[rm]))return false;
    return true;}
  function rec(placed){
    if(count>=limit||nodes>cap)return;nodes++;
    if(placed===NC){
      for(var k=0;k<K;k++)if(roomExact[k]>=0&&rc[k]!==roomExact[k])return;
      if(rc[room[pos[V]]]!==2)return;
      count++;if(wantSol&&!first)first=pos.slice();return;}
    /* most-constrained character next; relation clues with someone already placed become row/column/room limits */
    var bc=-1,bl=null,bn=1e9,rCov=rowU,cCov=colU,rL=[],cL=[];for(var z=0;z<N;z++){rL.push([]);cL.push([]);}
    for(var ch=0;ch<NC;ch++){if(pos[ch]>=0)continue;var L=[],cl=cand[ch],rlo=0,rhi=N-1,clo=0,chi=N-1,rm=-1>>>0,bl2=binOf[ch];
      for(var u=0;u<bl2.length;u++){var qq=bl2[u],oth=qq.a===ch?qq.b:qq.a,po=pos[oth];if(po<0)continue;var oy=po/N|0,ox=po%N;
        switch(qq.t){case 'above':if(qq.a===ch){if(oy-1<rhi)rhi=oy-1;}else if(oy+1>rlo)rlo=oy+1;break;
          case 'left':if(qq.a===ch){if(ox-1<chi)chi=ox-1;}else if(ox+1>clo)clo=ox+1;break;
          case 'same':rm&=1<<room[po];break;case 'diff':rm&=~(1<<room[po]);break;}}
      for(var t=0;t<cl.length;t++){var ce=cl[t],y=ce/N|0,x=ce%N;if(y<rlo||y>rhi||x<clo||x>chi||rowU>>y&1||colU>>x&1||!(rm>>room[ce]&1))continue;if(!ok(ch,ce))continue;
        L.push(ce);rCov|=1<<y;cCov|=1<<x;rL[y].push(ch*64+ce);cL[x].push(ch*64+ce);}
      if(L.length<bn){bn=L.length;bc=ch;bl=L;if(!bn)return;}}
    /* every free row and column still needs somebody who can reach it */
    if(rCov!==FULL||cCov!==FULL)return;
    /* branch on whichever is tightest: one person's cells, or the options for one row or column */
    var opts=null,on=bn;
    for(z=0;z<N;z++){if(!(rowU>>z&1)&&rL[z].length<on){on=rL[z].length;opts=rL[z];}if(!(colU>>z&1)&&cL[z].length<on){on=cL[z].length;opts=cL[z];}}
    if(!opts){opts=bl.map(function(ce){return bc*64+ce;});}
    for(var q=0;q<opts.length;q++){var pc=opts[q]>>6,cc=opts[q]&63,yy=cc/N|0,xx=cc%N;pos[pc]=cc;rowU|=1<<yy;colU|=1<<xx;rc[room[cc]]++;if(isAlone[pc])ra[room[cc]]++;
      rec(placed+1);
      pos[pc]=-1;rowU&=~(1<<yy);colU&=~(1<<xx);rc[room[cc]]--;if(isAlone[pc])ra[room[cc]]--;if(count>=limit)return;}
  }
  rec(0);
  return {n:count,sol:first,nodes:nodes,cut:nodes>cap};}

/* ---------- every true statement about the solution ---------- */
function cluePool(P){var N=P.N,S=P.sol,out=[],V=P.victim,Kl=P.killer,room=P.room;
  function R(i){return room[S[i]];}
  for(var a=0;a<N;a++){var ce=S[a],y=ce/N|0,x=ce%N;
    if(!(a===Kl&&R(a)===R(V)))out.push({t:'in',a:a,r:R(a)});
    for(var k=0;k<P.K;k++)if(k!==R(a))out.push({t:'notin',a:a,r:k});
    if(P.prop[ce])out.push({t:'on',a:a,p:P.prop[ce]});
    BLOCK.concat(['window']).forEach(function(p){if(P.adj[ce][p])out.push({t:'adj',a:a,p:p});});
    out.push({t:'row',a:a,k:y});out.push({t:'col',a:a,k:x});
    out.push({t:P.edge[ce]?'edge':'notedge',a:a});
    if(a!==V){var n=0;for(var b=0;b<N;b++)if(R(b)===R(a))n++;if(n===1)out.push({t:'alone',a:a});}
    for(var b2=0;b2<N;b2++){if(b2===a)continue;var cb=S[b2];
      if((ce/N|0)<(cb/N|0))out.push({t:'above',a:a,b:b2});
      if(ce%N<cb%N)out.push({t:'left',a:a,b:b2});
      if(a<b2){if(R(a)===R(b2)){if(a!==V&&b2!==V)out.push({t:'same',a:a,b:b2});}else out.push({t:'diff',a:a,b:b2});}}}
  for(var k2=0;k2<P.K;k2++){var c=0;for(var j=0;j<N;j++)if(R(j)===k2)c++;
    if(!c)out.push({t:'empty',r:k2});else if(k2!==R(V))out.push({t:'count',r:k2,k:c});}
  return out;}
/* how much each kind of clue gives away: easy levels lean on the strong ones */
var STRONG={in:3,on:3,row:2.4,col:2.4,alone:2,count:1.6,empty:1.6,same:1.2,edge:1,adj:1.2,notedge:.8,notin:.6,above:.7,left:.7,diff:.6};

function generate(level){
  level=Math.max(1,Math.min(LEVELS,level|0));
  var N=sizeFor(level),d=(level-1)/(LEVELS-1),r=rng(level*2654435761^0x5bd1e995);
  for(var attempt=0;attempt<60;attempt++){
    var K=N===5?(level<=20?3:3+ri(r,2)):(N===6?4+ri(r,2):4+ri(r,2));
    var room=partition(N,K,r);if(!room)continue;
    /* solution: one per row and column, with exactly two people in one room (victim + killer) */
    var perm=null,S=null,pair=null;
    for(var t=0;t<80&&!pair;t++){perm=shuf(Array.from({length:N},function(_,i){return i;}),r);var cells=perm.map(function(x,y){return y*N+x;});
      var by={};cells.forEach(function(c){(by[room[c]]=by[room[c]]||[]).push(c);});
      var twos=Object.keys(by).filter(function(k){return by[k].length===2;});if(twos.length){pair=by[twos[ri(r,twos.length)]];S=cells;}}
    if(!pair)continue;
    var V=N-1,killer=ri(r,N-1),sol=new Array(N),rest=S.filter(function(c){return pair.indexOf(c)<0;});shuf(rest,r);
    var vi=ri(r,2);sol[V]=pair[vi];sol[killer]=pair[1-vi];var o=0;for(var a=0;a<N-1;a++)if(a!==killer)sol[a]=rest[o++];
    /* furniture: blocked pieces on empty tiles, standable pieces anywhere open */
    var blocked=new Array(N*N).fill(0),prop=new Array(N*N).fill(''),occ={};sol.forEach(function(c){occ[c]=1;});
    var free=shuf(Array.from({length:N*N},function(_,i){return i;}).filter(function(i){return !occ[i];}),r);
    var nb=Math.round(N*N*(0.12+0.1*d)+ri(r,2)),bi;
    for(bi=0;bi<nb&&bi<free.length;bi++){blocked[free[bi]]=1;prop[free[bi]]=BLOCK[ri(r,BLOCK.length)];}
    var open=shuf(Array.from({length:N*N},function(_,i){return i;}).filter(function(i){return !blocked[i];}),r);
    var ns=Math.round(N*N*(0.22+0.06*r()));
    for(var si=0,put=0;si<open.length&&put<ns;si++){var c=open[si],y=c/N|0,x=c%N,ed=y===0||x===0||y===N-1||x===N-1;
      var ty=ed&&r()<.45?'window':['rug','rug','bed','chair','chair'][ri(r,5)];prop[c]=ty;put++;}
    var edge=[],adj=[];for(var i=0;i<N*N;i++){var yy=i/N|0,xx=i%N;edge.push(yy===0||xx===0||yy===N-1||xx===N-1);var m={};
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(dd){var Y=yy+dd[0],X=xx+dd[1];if(Y>=0&&Y<N&&X>=0&&X<N&&prop[Y*N+X]&&(blocked[Y*N+X]||prop[Y*N+X]==='window'))m[prop[Y*N+X]]=1;});adj.push(m);}
    /* window side for drawing: which outer wall it sits on */
    var wside={};for(i=0;i<N*N;i++)if(prop[i]==='window'){var y2=i/N|0,x2=i%N,sides=[];if(y2===0)sides.push('n');if(y2===N-1)sides.push('s');if(x2===0)sides.push('w');if(x2===N-1)sides.push('e');wside[i]=sides[ri(r,sides.length)];}
    /* doorways between neighbouring rooms (drawing only) */
    var walls={};for(i=0;i<N*N;i++){var y3=i/N|0,x3=i%N;if(x3<N-1&&room[i]!==room[i+1]){var kk=Math.min(room[i],room[i+1])+'-'+Math.max(room[i],room[i+1]);(walls[kk]=walls[kk]||[]).push(i+'e');}
      if(y3<N-1&&room[i]!==room[i+N]){var k3=Math.min(room[i],room[i+N])+'-'+Math.max(room[i],room[i+N]);(walls[k3]=walls[k3]||[]).push(i+'s');}}
    var doors={};Object.keys(walls).sort().forEach(function(k){var w=walls[k];doors[w[ri(r,w.length)]]=1;});
    var P={level:level,N:N,K:K,room:room,blocked:blocked,prop:prop,edge:edge,adj:adj,wside:wside,doors:doors,sol:sol,victim:V,killer:killer,
      tier:tierFor(level),tierName:TIERS[tierFor(level)],
      /* which names/art to use from a theme's cast: suspects are picked from 8, the victim from 3 */
      cast:shuf([0,1,2,3,4,5,6,7],r).slice(0,N-1),victimPick:ri(r,3),roomNames:shuf([0,1,2,3,4,5,6,7],r).slice(0,K)};
    /* clues: weighted order, add until unique, then prune */
    var pool=cluePool(P),strong=1-d*0.85;
    pool.forEach(function(q){var w=STRONG[q.t]||1;q._w=r()*Math.pow(w,strong*2.2)*(q.t==='row'||q.t==='col'?(d<.25?.3:d<.5?.12:.03):1);});
    pool.sort(function(a,b){return b._w-a._w;});
    var chosen=[],res=null,spent=0,CAP=8000,BUDGET=20000;
    for(var pi=0;pi<pool.length;pi++){chosen.push(pool[pi]);if(chosen.length<Math.max(2,N-2)||(chosen.length%2&&pi<pool.length-1))continue;res=solve(P,chosen,2,false,CAP);spent+=res.nodes;if(res.n===1&&!res.cut)break;}
    if(!res||res.n!==1)continue;
    /* prune: drop each clue the answer doesn't need (strongest first on hard levels, so what's left is subtle) */
    var ord=chosen.slice();if(d>.3)ord.sort(function(a,b){return (STRONG[b.t]||1)-(STRONG[a.t]||1);});else shuf(ord,r);
    ord.forEach(function(q){if(spent>BUDGET)return;var trial=chosen.filter(function(x){return x!==q;});var s=solve(P,trial,2,false,CAP);spent+=s.nodes;if(s.n===1&&!s.cut)chosen=trial;});
    chosen.forEach(function(q){delete q._w;});
    /* order: by character, then the room notes */
    chosen.sort(function(a,b){var A=a.a==null?99:a.a,B=b.a==null?99:b.a;return A-B;});
    P.clues=chosen;P.attempts=attempt+1;
    return P;}
  throw new Error('MurdokuEngine: no puzzle for level '+level);}

/* ---------- checking a player's board ---------- */
function check(P,place){/* place: array of cell index per character (or -1) */
  var N=P.N,i,bad={};
  for(i=0;i<N;i++)for(var j=i+1;j<N;j++){var a=place[i],b=place[j];if(a<0||b<0)continue;if((a/N|0)===(b/N|0)||a%N===b%N){bad[i]=1;bad[j]=1;}}
  var full=place.every(function(c){return c>=0;}),solved=full&&place.every(function(c,k){return c===P.sol[k];});
  return {bad:bad,full:full,solved:solved};}

/* ---------- plain-English clues (a theme can pass its own names) ---------- */
var DEF={chars:function(i){return 'Person '+(i+1);},rooms:function(k){return 'Room '+(k+1);},
  props:{table:'a table',shelf:'a bookshelf',plant:'a potted plant',statue:'a statue',rug:'a rug',bed:'a bed',chair:'a chair',window:'a window'}};
var ORD=['first','second','third','fourth','fifth','sixth','seventh'];
function clueText(q,nm){nm=nm||DEF;var A=q.a!=null?nm.chars(q.a):'',B=q.b!=null?nm.chars(q.b):'',Rm=q.r!=null?nm.rooms(q.r):'',pr=function(p){return (nm.props||DEF.props)[p]||p;};
  switch(q.t){
    case 'in':return A+' was in the '+Rm+'.';
    case 'notin':return A+' was not in the '+Rm+'.';
    case 'on':return {rug:A+' was standing on '+pr('rug')+'.',bed:A+' was sitting on '+pr('bed')+'.',chair:A+' was sitting in '+pr('chair')+'.',window:A+' was standing at '+pr('window')+'.'}[q.p];
    case 'adj':return A+' was right beside '+pr(q.p)+'.';
    case 'row':return A+' was in the '+ORD[q.k]+' row from the top.';
    case 'col':return A+' was in the '+ORD[q.k]+' column from the left.';
    case 'edge':return A+' was up against an outer wall.';
    case 'notedge':return A+' was not touching any outer wall.';
    case 'alone':return A+' was alone in their room.';
    case 'above':return A+' was somewhere north of '+B+'.';
    case 'left':return A+' was somewhere west of '+B+'.';
    case 'same':return A+' and '+B+' were in the same room.';
    case 'diff':return A+' and '+B+' were in different rooms.';
    case 'empty':return 'Nobody was in the '+Rm+'.';
    case 'count':return 'Exactly '+q.k+' people were in the '+Rm+'.';}
  return '';}

/* ---------- quick self-test: every level builds, is unique, and is fast ---------- */
function validate(from,to,log){from=from||1;to=to||LEVELS;var worst=0,fails=[],tot=0,now=(typeof performance!=='undefined'?function(){return performance.now();}:Date.now);
  for(var L=from;L<=to;L++){var t0=now(),P=generate(L),dt=now()-t0;tot+=dt;worst=Math.max(worst,dt);
    var s=solve(P,P.clues,3,true),ok=s.n===1&&!s.cut&&s.sol.every(function(c,i){return c===P.sol[i];});
    var room=P.room,vr=room[P.sol[P.victim]],inV=P.sol.filter(function(c){return room[c]===vr;}).length;
    if(!ok||inV!==2||dt>50)fails.push({level:L,unique:ok,ms:+dt.toFixed(1),victimRoom:inV});
    if(log)log(L,dt,P);}
  return {levels:to-from+1,fails:fails,worstMs:+worst.toFixed(1),avgMs:+(tot/(to-from+1)).toFixed(2)};}

return {LEVELS:LEVELS,TIERS:TIERS,BLOCK:BLOCK,STAND:STAND,sizeFor:sizeFor,tierFor:tierFor,generate:generate,solve:solve,check:check,clueText:clueText,validate:validate,rng:rng};
})();
if(typeof module!=='undefined')module.exports=MurdokuEngine;
