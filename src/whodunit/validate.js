/* node validate.js  -> builds levels 1-200, checks each has exactly one answer and builds in under 50 ms */
var E=require('./engine.js');
var byN={},cl={};
var R=E.validate(1,200,function(L,dt,P){var b=byN[P.N]=byN[P.N]||{n:0,ms:0,worst:0,clues:0};b.n++;b.ms+=dt;b.worst=Math.max(b.worst,dt);b.clues+=P.clues.length;P.clues.forEach(function(q){cl[q.t]=(cl[q.t]||0)+1;});});
/* determinism: build again and compare */
var same=true;for(var L=1;L<=200;L+=7){if(JSON.stringify(E.generate(L))!==JSON.stringify(E.generate(L)))same=false;}
/* distinct: no two levels share a solution layout + clue set */
var seen={},dup=0;for(L=1;L<=200;L++){var P=E.generate(L),k=P.N+'|'+P.room.join('')+'|'+P.sol.join(',');if(seen[k])dup++;seen[k]=1;}
Object.keys(byN).forEach(function(n){var b=byN[n];console.log(n+'x'+n+': '+b.n+' levels, avg '+(b.ms/b.n).toFixed(1)+'ms, worst '+b.worst.toFixed(1)+'ms, avg clues '+(b.clues/b.n).toFixed(1));});
console.log('clue types used:',JSON.stringify(cl));
console.log('levels:',R.levels,'| unique & valid:',R.levels-R.fails.length,'| worst',R.worstMs+'ms','| avg',R.avgMs+'ms','| deterministic:',same,'| duplicate boards:',dup);
if(R.fails.length){console.log('FAILS',JSON.stringify(R.fails.slice(0,20)));process.exit(1);}
console.log('PASS');
