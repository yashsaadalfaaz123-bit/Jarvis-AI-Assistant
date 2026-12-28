"use strict";
const http=require("http"),fs=require("fs"),path=require("path"),crypto=require("crypto"),WebSocket=require("ws");
const {KiteReferee}=require("./kite_referee");
const port=Number(process.env.PORT)||8080,serverTick=()=>Date.now();
const referee=new KiteReferee({matchSeed:crypto.randomBytes(8).readUInt32LE(0)});
const staticFiles={"/":"g.html","/g.html":"g.html","/kite3d.js":"kite3d.js","/kite_multiplayer.js":"kite_multiplayer.js","/kite_referee.js":"kite_referee.js"};
const httpServer=http.createServer((req,res)=>{const file=staticFiles[req.url.split("?")[0]];if(!file){res.writeHead(404);return res.end("Not found")}const full=path.join(__dirname,file);res.writeHead(200,{"Content-Type":file.endsWith(".html")?"text/html":"application/javascript"});fs.createReadStream(full).pipe(res)});
const wss=new WebSocket.Server({server:httpServer}),clients=new Map(),tick=()=>referee.tick();
setInterval(tick,16);
function broadcast(message){const data=JSON.stringify(message);for(const ws of clients.keys())if(ws.readyState===WebSocket.OPEN)ws.send(data)}
function send(ws,message){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(message))}
wss.on("connection",ws=>{const id=crypto.randomUUID();clients.set(ws,{id,match_id:"default"});referee.addPlayer(id,{durability:3,latency_ms:80});send(ws,{type:"join_ack",player_id:id,server_tick:referee.serverTick});
 ws.on("message",raw=>{let m;try{m=JSON.parse(raw)}catch(error){send(ws,{type:"error",code:"bad_json",message:error.message});return}if(m.type==="input"){const r=referee.applyInput(id,m);send(ws,{type:"input_ack",ok:r.ok,reason:r.reason,server_tick:r.server_tick,server_sequence:r.server_sequence});if(r.ok)broadcast({type:"state_snapshot",server_tick:r.server_tick,players:{[id]:r.snapshot}})}else if(m.type==="clash_candidate"&&(m.player_a===id||m.player_b===id)){const r=referee.resolveClash({match_id:"default",tick:referee.serverTick,player_a:m.player_a,player_b:m.player_b});if(r.ok)broadcast({type:"clash_result",clash_result:r.clash_result})}else if(m.type==="ping"){send(ws,{type:"pong",timestamp:m.timestamp,server_timestamp:Date.now()})}});
 ws.on("close",()=>clients.delete(ws));
});
httpServer.listen(port,()=>console.log(`Kite server: http://localhost:${port}`));
