(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.KiteReferee=factory()})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const Q=1000,EPS=1e-4;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const finite=v=>Number.isFinite(v);
const v3=v=>({x:v.x||0,y:v.y||0,z:v.z||0});
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const len=(a)=>Math.hypot(a.x,a.y,a.z);
const q=v=>Math.round(v*Q);
const hash=(s)=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const vecHash=(v)=>hash(`${q(v.x)},${q(v.y)},${q(v.z)}`);
function segmentDistanceSq(a,b,c,d){
 const u=sub(b,a),v=sub(d,c),w=sub(a,c);
 const aa=dot(u,u),bb=dot(u,v),cc=dot(v,v),dd=dot(u,w),ee=dot(v,w),D=aa*cc-bb*bb;
 let sc=D<EPS?0:clamp((bb*ee-cc*dd)/D,0,1),tc=D<EPS?clamp(ee/cc,0,1):clamp((aa*ee-bb*dd)/D,0,1);
 const p={x:a.x+u.x*sc,y:a.y+u.y*sc,z:a.z+u.z*sc},r={x:c.x+v.x*tc,y:c.y+v.y*tc,z:c.z+v.z*tc};
 return {distanceSq:(p.x-r.x)**2+(p.y-r.y)**2+(p.z-r.z)**2,point:{x:(p.x+r.x)/2,y:(p.y+r.y)/2,z:(p.z+r.z)/2}};
}
function detectIntersection(pointsA,pointsB,threshold=.45){
 let best={distanceSq:Infinity,point:null};
 for(let i=0;i<pointsA.length-1;i++)for(let j=0;j<pointsB.length-1;j++){
  const hit=segmentDistanceSq(pointsA[i],pointsA[i+1],pointsB[j],pointsB[j+1]);
  if(hit.distanceSq<best.distanceSq)best=hit;
 }
 return best.distanceSq<=threshold*threshold?best:null;
}
function buildString(snapshot){
 const anchor=v3(snapshot.spool_pos),length=clamp(snapshot.length||22,8,150),yaw=snapshot.yaw||0,pitch=snapshot.pitch||.7;
 const dir={x:-Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)};
 const kite={x:anchor.x+dir.x*length,y:anchor.y+dir.y*length,z:anchor.z+dir.z*length};
 const points=[];for(let i=0;i<=16;i++){const u=i/16,q={x:anchor.x+(kite.x-anchor.x)*u,y:anchor.y+(kite.y-anchor.y)*u,z:anchor.z+(kite.z-anchor.z)*u};q.y-=Math.sin(u*Math.PI)*(snapshot.slack_state||0)*1.6;points.push(q)}
 return {points,kite_pos:kite};
}
class KiteReferee{
 constructor({matchSeed=1,serverTick=0}={}){this.matchSeed=matchSeed;this.serverTick=serverTick;this.serverSequence=0;this.players=new Map();this.cooldowns=new Map();this.lastInput=new Map();this.active=true}
 addPlayer(id,{durability=3,latency_ms=0}={}){this.players.set(id,{id,durability,latency_ms,state:{length:22,slack_state:0,pull_action:false,yaw:0,pitch:.7,spool_pos:{x:0,y:0,z:0}},snapshots:new Map(),lastSeq:-1,lastTick:-1,rate:[]})}
 validateInput(id,input){
  const p=this.players.get(id);if(!p||!this.active)return{ok:false,reason:"invalid_match"};
  if(!input||!Number.isInteger(input.client_sequence)||input.client_sequence<=p.lastSeq)return{ok:false,reason:"bad_sequence"};
  if(!Number.isInteger(input.client_tick)||input.client_tick<0)return{ok:false,reason:"bad_tick"};
  if(!Number.isFinite(input.timestamp)||Math.abs(Date.now()-input.timestamp)>5000)return{ok:false,reason:"bad_timestamp"};
  const s=input.spool_pos;if(!s||![s.x,s.y,s.z].every(finite)||Math.hypot(s.x,s.y,s.z)>400)return{ok:false,reason:"bad_position"};
   if(p.lastTick>=0&&Math.hypot(s.x-p.state.spool_pos.x,s.y-p.state.spool_pos.y,s.z-p.state.spool_pos.z)>15)return{ok:false,reason:"bad_movement"};
  if(!finite(input.yaw)||!finite(input.pitch)||Math.abs(input.yaw)>Math.PI*2||input.pitch<-.2||input.pitch>1.55)return{ok:false,reason:"bad_steering"};
  if(![0,1].includes(input.pull_action)||!finite(input.slack_state)||input.slack_state<0||input.slack_state>1)return{ok:false,reason:"bad_action"};
  const now=Date.now();p.rate=p.rate.filter(t=>now-t<1000);if(p.rate.length>=30)return{ok:false,reason:"rate_limit"};p.rate.push(now);
  return{ok:true};
 }
 applyInput(id,input){
  const check=this.validateInput(id,input);if(!check.ok)return check;
  const p=this.players.get(id),dt=Math.max(.016,Math.min(.1,(input.client_tick-p.lastTick)/60||.016));
  p.state.length=clamp(p.state.length+(input.slack_state*18-input.pull_action*16)*dt,8,150);
  p.state={...p.state,length:p.state.length,slack_state:input.slack_state,pull_action:!!input.pull_action,yaw:input.yaw,pitch:input.pitch,spool_pos:v3(input.spool_pos)};
  p.lastSeq=input.client_sequence;p.lastTick=input.client_tick;
  const snapshot={...p.state,client_sequence:input.client_sequence,server_sequence:++this.serverSequence,client_tick:input.client_tick,server_tick:this.serverTick,timestamp:input.timestamp};
  snapshot.string=buildString(snapshot);snapshot.kite_pos=snapshot.string.kite_pos;snapshot.string_points=snapshot.string.points;p.snapshots.set(this.serverTick,snapshot);while(p.snapshots.size>180)p.snapshots.delete(p.snapshots.keys().next().value);
  return{ok:true,server_tick:this.serverTick,server_sequence:snapshot.server_sequence,snapshot};
 }
 snapshotAt(id,tick){const p=this.players.get(id);if(!p)return null;let best=null;for(const [t,s]of p.snapshots)if(t<=tick&&(!best||t>best.tick))best={tick:t,s};return best&&best.s}
 resolveClash({match_id="default",tick,player_a,player_b}={}){
  const a=this.players.get(player_a),b=this.players.get(player_b);if(!a||!b)return{ok:false,reason:"invalid_players"};
  const pair=[player_a,player_b].sort().join(":");if(tick<this.cooldowns.get(pair)||0)return{ok:false,reason:"cooldown"};
  const rewindA=Math.min(12,Math.ceil(a.latency_ms/2/16.67)),rewindB=Math.min(12,Math.ceil(b.latency_ms/2/16.67));
  const sa=this.snapshotAt(player_a,tick-rewindA),sb=this.snapshotAt(player_b,tick-rewindB);
  if(!sa||!sb)return{ok:false,reason:"missing_snapshot"};
  const hit=detectIntersection(sa.string.points,sb.string.points);if(!hit)return{ok:false,reason:"no_intersection"};
  const score=(p,s,opponent)=>{const tension=clamp(s.length/150+(s.pull_action?.35:0)+(1-s.slack_state)*.25,0,1);const angle=clamp(Math.abs(s.yaw-opponent.yaw)/Math.PI,0,1);return p.durability*(.72+s.pull_action*.32)*(1-s.slack_state*.28)*(1+tension*.35)*(1+angle*.18)};
  const saScore=score(a,sa,sb),sbScore=score(b,sb,sa),diff=Math.abs(saScore-sbScore);
  let loser=saScore<sbScore?player_a:player_b,reason="lower_cut_score";
  if(diff<.025){const h=hash(`${this.matchSeed}:${tick}:${player_a}:${player_b}:${vecHash(hit.point)}`);loser=h&1?player_a:player_b;reason="deterministic_tie_break"}
  const event_id=hash(`${match_id}:${tick}:${player_a}:${player_b}:${vecHash(hit.point)}:${loser}`).toString(16);
  this.cooldowns.set(pair,tick+45);
  return{ok:true,clash_result:{clash_id:event_id,tick,hit_point_3d:hit.point,loser_id:loser,reason,cut_score:{[player_a]:saScore,[player_b]:sbScore},cooldown_until_tick:tick+45}};
 }
 tick(){this.serverTick++}
}
return{KiteReferee,detectIntersection,buildString,segmentDistanceSq,quantize:q};
});
