(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.KiteMultiplayer=factory()})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
class KiteMultiplayerClient{
 constructor(url){this.url=url;this.ws=null;this.playerId=null;this.sequence=0;this.clientTick=0;this.handlers={};this.remote=new Map()}
 connect(){this.ws=new WebSocket(this.url);this.ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(error){this.emit("error",{code:"bad_json",message:error.message});return}if(m.type==="join_ack"){this.playerId=m.player_id;this.emit("join",m)}if(m.type==="state_snapshot")this.emit("snapshot",m);if(m.type==="clash_result")this.emit("clash",m.clash_result);if(m.type==="input_ack")this.emit("ack",m);if(m.type==="error")this.emit("error",m)};return this}
 on(type,fn){(this.handlers[type]||(this.handlers[type]=[])).push(fn);return this}
 emit(type,data){(this.handlers[type]||[]).forEach(fn=>fn(data))}
 sendInput({spool_pos,pull_action=false,slack_state=0,yaw=0,pitch=.7,timestamp=Date.now()}={}){this.clientTick++;this.sequence++;this.ws.send(JSON.stringify({type:"input",client_sequence:this.sequence,client_tick:this.clientTick,timestamp,spool_pos,pull_action:pull_action?1:0,slack_state,yaw,pitch}))}
 requestClash(player_a,player_b){this.ws.send(JSON.stringify({type:"clash_candidate",player_a,player_b,client_tick:this.clientTick}))}
 ping(){this.ws.send(JSON.stringify({type:"ping",timestamp:Date.now()}))}
 close(){this.ws&&this.ws.close()}
}
class RemoteKiteInterpolator{
 constructor(){this.samples=new Map()}
 push(playerId,state,timestamp=Date.now()){let a=this.samples.get(playerId)||[];a.push({state,timestamp});if(a.length>8)a.shift();this.samples.set(playerId,a)}
 sample(playerId,now=Date.now()){const a=this.samples.get(playerId)||[];if(!a.length)return null;if(a.length===1)return a[0].state;let older=a[0],newer=a[1];for(let i=1;i<a.length;i++){older=a[i-1];newer=a[i];if(newer.timestamp>=now-80)break}const u=Math.max(0,Math.min(1,(now-80-older.timestamp)/(newer.timestamp-older.timestamp||1))),mix=(k)=>older.state[k]+(newer.state[k]-older.state[k])*u,mixVec=(k)=>({x:older.state[k].x+(newer.state[k].x-older.state[k].x)*u,y:older.state[k].y+(newer.state[k].y-older.state[k].y)*u,z:older.state[k].z+(newer.state[k].z-older.state[k].z)*u});return{kite_pos:mixVec("kite_pos"),yaw:mix("yaw"),pitch:mix("pitch"),spool_pos:mixVec("spool_pos"),slack_state:mix("slack_state")}}
}
return{KiteMultiplayerClient,RemoteKiteInterpolator};
});
