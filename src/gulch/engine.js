/* ===== Gulch Mystery: rules, board, AI detectives and the game host =====
   An original western whodunit board game. 6 suspects, 6 weapons, 9 rooms; one of each is sealed in the case file.
   The host owns the truth (case file + every hand). In solo play the host runs in this page; online, the table host's
   browser runs it and everyone else sends actions. */
var GM=(function(){'use strict';
var SUS=[
  {id:'ruby',n:'Ruby Belle',c:'#dc2626',e:'💃',d:'Saloon singer'},
  {id:'buck',n:'Colonel Buckshot',c:'#eab308',e:'🎖️',d:'Retired cavalryman'},
  {id:'doc',n:'Doc Holloway',c:'#16a34a',e:'🩺',d:'Town doctor'},
  {id:'lacey',n:'Widow Lacey',c:'#e2e8f0',e:'🖤',d:'Rich widow'},
  {id:'silas',n:'Parson Silas',c:'#7c3aed',e:'📖',d:'Traveling preacher'},
  {id:'kate',n:'Bluebonnet Kate',c:'#2563eb',e:'🌼',d:'Trick rider'}];
var WEA=[
  {id:'colt',n:'Six-Shooter',e:'🔫'},{id:'rope',n:'Lasso',e:'➰'},{id:'knife',n:'Bowie Knife',e:'🔪'},
  {id:'snake',n:'Rattlesnake',e:'🐍'},{id:'tnt',n:'Dynamite',e:'🧨'},{id:'whisky',n:'Poisoned Whiskey',e:'🥃'}];
/* board: 22 x 22. Rooms are rectangles; doors are the hallway squares you step in from. */
var W=22,H=22;
var ROOMS=[
  {id:'saloon',n:'Saloon',e:'🍺',x:0,y:0,w:6,h:6,doors:[[6,3],[3,6]],tun:'under'},
  {id:'bank',n:'Bank',e:'🏦',x:8,y:0,w:6,h:5,doors:[[7,2],[10,5],[14,2]]},
  {id:'jail',n:'Jailhouse',e:'⛓️',x:16,y:0,w:6,h:6,doors:[[15,4],[18,6]],tun:'livery'},
  {id:'store',n:'General Store',e:'🧺',x:0,y:8,w:5,h:6,doors:[[5,10],[2,7],[2,14]]},
  {id:'hall',n:'Town Hall',e:'🏛️',x:8,y:8,w:6,h:6,doors:[[10,7],[14,11],[7,11],[11,14]]},
  {id:'hotel',n:'Hotel',e:'🛎️',x:17,y:8,w:5,h:6,doors:[[16,10],[19,7],[19,14]]},
  {id:'livery',n:'Livery Stable',e:'🐎',x:0,y:16,w:6,h:6,doors:[[6,18],[3,15]],tun:'jail'},
  {id:'church',n:'Church',e:'⛪',x:8,y:17,w:6,h:5,doors:[[10,16],[14,19],[7,19]]},
  {id:'under',n:'Undertaker',e:'⚰️',x:16,y:16,w:6,h:6,doors:[[15,18],[18,15]],tun:'saloon'}];
var START=[[7,0],[15,0],[21,7],[21,15],[0,15],[0,7]];/* one per suspect, same order as SUS */
var NS=SUS.length,NW=WEA.length,NR=ROOMS.length,NC=NS+NW+NR;/* card ids: 0-5 suspects, 6-11 weapons, 12-20 rooms */
function cat(c){return c<NS?0:c<NS+NW?1:2;}
function card(c){var k=cat(c);return k===0?SUS[c]:k===1?WEA[c-NS]:ROOMS[c-NS-NW];}
function cardName(c){return card(c).n;}
var RI={};ROOMS.forEach(function(r,i){RI[r.id]=i;});
/* cell grid: -1 hallway, 0..8 room index */
var CELL=[];for(var y=0;y<H;y++)for(var x=0;x<W;x++){var v=-1;ROOMS.forEach(function(r,i){if(x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)v=i;});CELL.push(v);}
function ci(x,y){return y*W+x;}
var DOOR={};/* hall cell -> [room indexes] */
ROOMS.forEach(function(r,i){r.doors.forEach(function(d){var k=ci(d[0],d[1]);(DOOR[k]=DOOR[k]||[]).push(i);});});
function nb(c){var x=c%W,y=c/W|0,o=[];if(x>0)o.push(c-1);if(x<W-1)o.push(c+1);if(y>0)o.push(c-W);if(y<H-1)o.push(c+W);return o.filter(function(k){return CELL[k]<0;});}
/* where a token can go with n steps. pos: {c:cell} or {r:room}. blocked: set of hall cells with other tokens.
   Returns {cells:{cell:path}, rooms:{room:path}} with paths as lists of cells (rooms entered from the last cell). */
function reach(pos,n,blocked){var out={cells:{},rooms:{}},q=[],seen={};
  function push(c,path){if(seen[c]!==undefined&&seen[c]<=path.length)return;seen[c]=path.length;q.push([c,path]);}
  if(pos.r!==undefined){ROOMS[pos.r].doors.forEach(function(d){var k=ci(d[0],d[1]);if(!blocked[k])push(k,[k]);});}
  else push(pos.c,[]);
  while(q.length){var it=q.shift(),c=it[0],p=it[1];
    if(p.length>0&&p.length<=n&&!blocked[c])if(!out.cells[c]||out.cells[c].length>p.length)out.cells[c]=p;
    if(DOOR[c]&&p.length<n)DOOR[c].forEach(function(r){if(pos.r===r)return;if(!out.rooms[r]||out.rooms[r].length>p.length+1)out.rooms[r]=p.concat([c]);});
    if(p.length>=n)continue;nb(c).forEach(function(k){if(blocked[k])return;push(k,p.concat([k]));});}
  if(pos.c!==undefined)delete out.cells[pos.c];
  return out;}
/* shortest hallway distance from a position to a room (ignores other tokens); used by the AI */
var DIST=null;
function distTo(pos,r){if(!DIST){DIST=[];for(var i=0;i<NR;i++){var d={},q=[];ROOMS[i].doors.forEach(function(dd){var k=ci(dd[0],dd[1]);d[k]=1;q.push(k);});
      while(q.length){var c=q.shift();nb(c).forEach(function(k){if(d[k]===undefined){d[k]=d[c]+1;q.push(k);}});}DIST.push(d);}}
  if(pos.r!==undefined){if(pos.r===r)return 0;if(ROOMS[pos.r].tun===ROOMS[r].id)return 1;var b=99;ROOMS[pos.r].doors.forEach(function(dd){var k=ci(dd[0],dd[1]);b=Math.min(b,(DIST[r][k]||99)+1);});return b;}
  return DIST[r][pos.c]!==undefined?DIST[r][pos.c]:99;}
function shuffle(a,rnd){for(var i=a.length-1;i>0;i--){var j=Math.floor(rnd()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}

/* ---------- knowledge: what one detective knows about who holds each card ----------
   K[h][c]: 1 holds, 0 doesn't, undefined unknown. Holders 0..n-1 are players, n is the case file. */
function Know(n,sizes,full){this.n=n;this.sizes=sizes;this.full=full;this.K=[];for(var h=0;h<=n;h++)this.K.push({});this.cons=[];}
Know.prototype.set=function(h,c,v){var k=this.K[h];if(k[c]===v)return false;if(k[c]!==undefined&&k[c]!==v)return false;k[c]=v;return true;};
Know.prototype.has=function(h,c){this.set(h,c,1);this.run();};
Know.prototype.not=function(h,cs){var me=this;cs.forEach(function(c){me.set(h,c,0);});this.run();};
Know.prototype.oneOf=function(h,cs){this.cons.push({h:h,cs:cs.slice()});this.run();};
Know.prototype.holder=function(c){for(var h=0;h<=this.n;h++)if(this.K[h][c]===1)return h;return -1;};
Know.prototype.run=function(){var me=this,ch=true,guard=0;
  while(ch&&guard++<60){ch=false;
    for(var c=0;c<NC;c++){var y=-1,unk=[];for(var h=0;h<=me.n;h++){var v=me.K[h][c];if(v===1)y=h;else if(v===undefined)unk.push(h);}
      if(y>=0){unk.forEach(function(h){if(me.set(h,c,0))ch=true;});}
      else if(unk.length===1){if(me.set(unk[0],c,1))ch=true;}}
    /* the case file holds exactly one card of each kind */
    [[0,NS],[NS,NS+NW],[NS+NW,NC]].forEach(function(rg){var y=-1,unk=[];for(var c=rg[0];c<rg[1];c++){var v=me.K[me.n][c];if(v===1)y=c;else if(v===undefined)unk.push(c);}
      if(y>=0)unk.forEach(function(c){if(me.set(me.n,c,0))ch=true;});else if(unk.length===1)if(me.set(me.n,unk[0],1))ch=true;});
    if(!me.full)continue;
    for(var h=0;h<me.n;h++){var yes=0,unk2=[];for(var c2=0;c2<NC;c2++){var v2=me.K[h][c2];if(v2===1)yes++;else if(v2===undefined)unk2.push(c2);}
      if(yes===me.sizes[h])unk2.forEach(function(c){if(me.set(h,c,0))ch=true;});
      else if(unk2.length&&yes+unk2.length===me.sizes[h])unk2.forEach(function(c){if(me.set(h,c,1))ch=true;});}
    me.cons=me.cons.filter(function(k){if(k.cs.some(function(c){return me.K[k.h][c]===1;}))return false;
      var left=k.cs.filter(function(c){return me.K[k.h][c]!==0;});if(left.length===1){if(me.set(k.h,left[0],1))ch=true;return false;}return true;});}
};
Know.prototype.env=function(){var me=this,out=[-1,-1,-1];for(var c=0;c<NC;c++)if(me.K[me.n][c]===1)out[cat(c)]=c;return out;};
/* cards that might still be in the case file */
Know.prototype.open=function(k){var me=this,o=[];var rg=[[0,NS],[NS,NS+NW],[NS+NW,NC]][k];for(var c=rg[0];c<rg[1];c++)if(me.K[me.n][c]!==0)o.push(c);return o;};

/* ---------- the host: runs the whole game ---------- */
function Host(opt){
  /* opt: {players:[{id,name,ai,sus,level}], rnd, emit(evt,data,toId|null)} */
  var me=this,rnd=opt.rnd||Math.random;me.emit=opt.emit;me.rnd=rnd;
  var P=me.P=opt.players.map(function(p,i){return {id:p.id,name:p.name,ai:!!p.ai,sus:p.sus,level:p.level||'normal',hand:[],out:false,seat:i};});
  var deck={s:shuffle(SUS.map(function(_,i){return i;}),rnd),w:shuffle(WEA.map(function(_,i){return NS+i;}),rnd),r:shuffle(ROOMS.map(function(_,i){return NS+NW+i;}),rnd)};
  me.env=[deck.s[0],deck.w[0],deck.r[0]];
  var rest=shuffle(deck.s.slice(1).concat(deck.w.slice(1),deck.r.slice(1)),rnd);
  rest.forEach(function(c,i){P[i%P.length].hand.push(c);});
  P.forEach(function(p){p.hand.sort(function(a,b){return a-b;});});
  var sizes=P.map(function(p){return p.hand.length;});
  P.forEach(function(p,i){if(p.ai){p.K=new Know(P.length,sizes,p.level!=='easy');p.hand.forEach(function(c){p.K.has(i,c);});for(var c=0;c<NC;c++)if(p.hand.indexOf(c)<0)p.K.set(i,c,0);p.K.run();p.shown={};}});
  /* tokens: every suspect has a token even if nobody plays them */
  me.tok=SUS.map(function(_,i){return {c:ci(START[i][0],START[i][1])};});
  me.wpn=shuffle(ROOMS.map(function(_,i){return i;}),rnd).slice(0,NW);/* weapon -> room */
  me.gid=Math.floor(rnd()*1e9).toString(36)+Date.now().toString(36);me.turn=0;me.phase='roll';me.dice=null;me.reachable=null;me.sug=null;me.log=[];me.seq=0;me.winner=-1;me.dragged={};me.moved=false;
  /* the player whose suspect is Ruby Belle goes first, like the classic */
  var first=0,best=99;P.forEach(function(p,i){if(p.sus<best){best=p.sus;first=i;}});me.turn=first;
  me.say(P[me.turn].name+' goes first.');
}
Host.prototype.say=function(t,cls){this.log.push({t:t,c:cls||''});if(this.log.length>80)this.log.shift();};
Host.prototype.cur=function(){return this.P[this.turn];};
Host.prototype.blocked=function(skip){var b={};this.tok.forEach(function(t,i){if(i!==skip&&t.c!==undefined)b[t.c]=1;});return b;};
Host.prototype.pub=function(){var me=this;return {gid:me.gid,seq:++me.seq,players:me.P.map(function(p){return {id:p.id,name:p.name,ai:p.ai,sus:p.sus,out:p.out,n:p.hand.length};}),
  tok:me.tok,wpn:me.wpn,turn:me.turn,phase:me.phase,dice:me.dice,reach:me.reachable?{cells:Object.keys(me.reachable.cells).map(Number),rooms:Object.keys(me.reachable.rooms).map(Number)}:null,
  sug:me.sug,log:me.log.slice(-40),winner:me.winner,env:me.phase==='over'?me.env:null,canSug:me.canSuggest(),tun:me.tunnel(),last:me.lastMove||null};};
Host.prototype.publish=function(){this.emit('st',this.pub(),null);};
Host.prototype.start=function(){var me=this;me.P.forEach(function(p){if(!p.ai)me.emit('hand',{gid:me.gid,hand:p.hand,sizes:me.P.map(function(q){return q.hand.length;})},p.id);});me.publish();me.kick();};
Host.prototype.inRoom=function(i){var t=this.tok[this.P[i].sus];return t.r;};
Host.prototype.canSuggest=function(){if(this.phase!=='roll'&&this.phase!=='sug')return false;var p=this.cur();if(p.out)return false;var r=this.tok[p.sus].r;if(r===undefined)return false;return this.phase==='sug'||!!this.dragged[p.sus];};
Host.prototype.tunnel=function(){if(this.phase!=='roll')return -1;var r=this.tok[this.cur().sus].r;if(r===undefined||!ROOMS[r].tun)return -1;return RI[ROOMS[r].tun];};
/* every action comes through here: from the UI (solo or host) or from the network */
Host.prototype.act=function(pid,a){var me=this;if(me.phase==='over')return false;
  if(a.t==='show'){if(me.phase!=='disprove'||!me.sug||me.P[me.sug.asking].id!==pid)return false;return me.showCard(a.c);}
  var p=me.cur();if(p.id!==pid)return false;var t=me.tok[p.sus];
  if(a.t==='roll'){if(me.phase!=='roll')return false;var d1=1+Math.floor(me.rnd()*6),d2=1+Math.floor(me.rnd()*6);me.dice=[d1,d2];
    me.reachable=reach(t,d1+d2,me.blocked(p.sus));me.phase='move';me.say(p.name+' rolled '+(d1+d2)+'.');me.publish();me.kick();return true;}
  if(a.t==='tunnel'){var to=me.tunnel();if(to<0)return false;me.moveTo(p,{r:to},[]);me.say(p.name+' took the mine tunnel to the '+ROOMS[to].n+'.');me.enterRoom(p);return true;}
  if(a.t==='move'){if(me.phase!=='move')return false;var R=me.reachable,path;
    if(a.r!==undefined){path=R.rooms[a.r];if(!path)return false;me.moveTo(p,{r:a.r},path);me.say(p.name+' walked into the '+ROOMS[a.r].n+'.');me.enterRoom(p);return true;}
    path=R.cells[a.c];if(!path)return false;me.moveTo(p,{c:a.c},path);me.phase='end';me.reachable=null;me.publish();me.kick();return true;}
  if(a.t==='suggest'){if(!me.canSuggest())return false;return me.suggest(p,a.s,a.w);}
  if(a.t==='accuse'){if(['roll','move','sug','after','end'].indexOf(me.phase)<0)return false;return me.accuse(p,a.s,a.w,a.r);}
  if(a.t==='end'){if(['move','sug','after','end'].indexOf(me.phase)<0)return false;me.next();return true;}
  return false;};
Host.prototype.moveTo=function(p,pos,path){var t=this.tok[p.sus];this.lastMove={sus:p.sus,from:JSON.parse(JSON.stringify(t)),path:path,to:pos};this.tok[p.sus]=pos;this.dragged[p.sus]=false;};
Host.prototype.enterRoom=function(p){this.reachable=null;this.phase='sug';this.publish();this.kick();};
Host.prototype.suggest=function(p,s,w){var me=this,t=me.tok[p.sus],r=t.r,i=me.turn;
  if(!(s>=0&&s<NS&&w>=NS&&w<NS+NW))return false;
  /* the named suspect and weapon are hauled into the room */
  if(s!==p.sus){me.lastMove={sus:s,from:JSON.parse(JSON.stringify(me.tok[s])),path:[],to:{r:r},drag:1};me.tok[s]={r:r};me.dragged[s]=true;}
  me.wpn[w-NS]=r;me.dragged[p.sus]=false;
  var rc=NS+NW+r,cs=[s,w,rc];
  me.say(p.name+' suggests '+SUS[s].n+' with the '+WEA[w-NS].n+' in the '+ROOMS[r].n+'.','sug');
  me.sug={id:(me.sugN=(me.sugN||0)+1),by:i,s:s,w:w,r:r,passed:[],asking:-1,showedBy:-1};
  /* everyone notes who couldn't help; AI detectives update their notes */
  for(var k=1;k<me.P.length;k++){var j=(i+k)%me.P.length,q=me.P[j],m=q.hand.filter(function(c){return cs.indexOf(c)>=0;});
    if(!m.length){me.sug.passed.push(j);me.say(q.name+' can\'t disprove it.','pass');me.P.forEach(function(o){if(o.ai)o.K.not(j,cs);});continue;}
    me.sug.asking=j;
    if(q.ai){var pick=me.aiShow(q,m,i);me.phase='disprove';me.publish();me.reveal(j,pick);return true;}
    me.phase='disprove';me.emit('ask',{cards:m,by:i,s:s,w:w,r:r},q.id);me.say(q.name+' is choosing a card to show…','wait');me.publish();
    clearTimeout(me.askT);me.askT=setTimeout(function(){if(me.phase==='disprove'&&me.sug&&me.sug.asking===j)me.showCard(m[0]);},45000);
    return true;}
  me.say('Nobody could disprove it!','big');
  var asker=me.P[i];if(asker.ai){cs.forEach(function(c){if(asker.hand.indexOf(c)<0)asker.K.has(asker.K.n,c);});}
  me.phase='after';me.publish();me.kick();return true;};
Host.prototype.aiShow=function(q,m,to){var prev=q.shown[to]||[];var re=m.filter(function(c){return prev.indexOf(c)>=0;});var pick=re.length?re[0]:m[Math.floor(this.rnd()*m.length)];
  if(prev.indexOf(pick)<0)prev.push(pick);q.shown[to]=prev;return pick;};
Host.prototype.showCard=function(c){var me=this,j=me.sug.asking,q=me.P[j],cs=[me.sug.s,me.sug.w,NS+NW+me.sug.r];if(cs.indexOf(c)<0||q.hand.indexOf(c)<0)return false;clearTimeout(me.askT);me.reveal(j,c);return true;};
Host.prototype.reveal=function(j,c){var me=this,i=me.sug.by,a=me.P[i],q=me.P[j],cs=[me.sug.s,me.sug.w,NS+NW+me.sug.r];
  me.sug.showedBy=j;me.say(q.name+' showed '+a.name+' a card.','show');
  if(a.ai)a.K.has(j,c);else me.emit('seen',{c:c,by:j},a.id);
  me.P.forEach(function(o,oi){if(o.ai&&oi!==i&&oi!==j)o.K.oneOf(j,cs);});
  if(!q.ai)me.emit('gave',{c:c,to:i},q.id);
  me.phase='after';me.publish();me.kick();};
Host.prototype.accuse=function(p,s,w,r){var me=this,ok=s===me.env[0]&&w===me.env[1]&&NS+NW+r===me.env[2];
  me.say(p.name+' accuses '+SUS[s].n+' with the '+WEA[w-NS].n+' in the '+ROOMS[r].n+'…','acc');
  if(ok){me.winner=me.turn;me.phase='over';me.say(p.name+' cracked the case!','win');me.publish();return true;}
  p.out=true;me.say('Wrong! '+p.name+' is out of the game, but still shows cards.','lose');
  var left=me.P.filter(function(q){return !q.out;});
  if(left.length===1){me.winner=me.P.indexOf(left[0]);me.phase='over';me.say(left[0].name+' is the last detective standing and wins!','win');me.publish();return true;}
  if(!left.length){me.phase='over';me.say('Nobody solved it.','lose');me.publish();return true;}
  me.next();return true;};
Host.prototype.next=function(){var me=this;me.dice=null;me.reachable=null;me.sug=null;me.lastMove=null;
  for(var k=1;k<=me.P.length;k++){var j=(me.turn+k)%me.P.length;if(!me.P[j].out){me.turn=j;break;}}
  me.phase='roll';me.say(me.cur().name+'’s turn.','turn');me.publish();me.kick();};
/* ---------- AI detectives ---------- */
Host.prototype.kick=function(){var me=this;clearTimeout(me.aiT);if(me.phase==='over'||me.phase==='disprove')return;var p=me.cur();if(!p.ai)return;
  var lm=me.lastMove,extra=lm&&lm.path?lm.path.length*150:0;me.aiT=setTimeout(function(){me.aiStep();},(me.phase==='move'?1100:900)+extra);};
Host.prototype.aiStep=function(){var me=this,p=me.cur(),i=me.turn,K=p.K,t=me.tok[p.sus];if(!p.ai||me.phase==='over')return;
  var env=K.env();
  if(env[0]>=0&&env[1]>=0&&env[2]>=0&&['roll','sug','after','end','move'].indexOf(me.phase)>=0){me.act(p.id,{t:'accuse',s:env[0],w:env[1],r:env[2]-NS-NW});return;}
  /* rooms worth visiting: still possibly the murder room */
  var want=K.open(2).map(function(c){return c-NS-NW;});if(!want.length)want=ROOMS.map(function(_,k){return k;});
  if(me.phase==='roll'){
    if(me.canSuggest()&&want.indexOf(t.r)>=0){me.aiSuggest(p);return;}
    var tn=me.tunnel();if(tn>=0&&want.indexOf(tn)>=0&&want.indexOf(t.r)<0){me.act(p.id,{t:'tunnel'});return;}
    me.act(p.id,{t:'roll'});return;}
  if(me.phase==='move'){var R=me.reachable,best=null,bd=1e9;
    var rs=Object.keys(R.rooms).map(Number),wr=rs.filter(function(r){return want.indexOf(r)>=0;});
    if(wr.length){me.act(p.id,{t:'move',r:wr[Math.floor(me.rnd()*wr.length)]});return;}
    if(rs.length&&me.rnd()<0.35){me.act(p.id,{t:'move',r:rs[0]});return;}
    Object.keys(R.cells).map(Number).forEach(function(c){var d=1e9;want.forEach(function(r){d=Math.min(d,distTo({c:c},r));});if(d<bd){bd=d;best=c;}});
    if(best===null){me.act(p.id,{t:'end'});return;}me.act(p.id,{t:'move',c:best});return;}
  if(me.phase==='sug'){me.aiSuggest(p);return;}
  me.act(p.id,{t:'end'});};
Host.prototype.aiSuggest=function(p){var me=this,K=p.K;
  function pick(k){var o=K.open(k);var own=[],rg=[[0,NS],[NS,NS+NW]][k];for(var c=rg[0];c<rg[1];c++)if(p.hand.indexOf(c)>=0)own.push(c);
    if(o.length===1&&me.rnd()<0.5&&own.length)return own[Math.floor(me.rnd()*own.length)];/* probe with a card it holds */
    var unk=o.filter(function(c){return K.holder(c)<0;});var pool=unk.length?unk:o.length?o:own;return pool[Math.floor(me.rnd()*pool.length)];}
  me.act(p.id,{t:'suggest',s:pick(0),w:pick(1)});};
return {SUS:SUS,WEA:WEA,ROOMS:ROOMS,W:W,H:H,CELL:CELL,DOOR:DOOR,START:START,NS:NS,NW:NW,NR:NR,NC:NC,cat:cat,card:card,cardName:cardName,ci:ci,reach:reach,Host:Host,Know:Know,RI:RI};
})();
if(typeof module!=='undefined')module.exports=GM;
