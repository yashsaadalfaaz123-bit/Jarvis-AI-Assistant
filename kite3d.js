(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.Kite3D=factory()})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
function create({THREE,scene,material=null,scale=1}={}){
 if(!THREE)throw new Error("THREE is required");
 const root=new THREE.Group(),paper=new THREE.BufferGeometry();
 const pos=[0,1.25,0,1.05,0,0,0,-1.15,0,-1.05,0,0,0,0,.16,0,0,-.16];
 const idx=[4,0,1,4,1,2,4,2,3,4,3,0,5,1,0,5,2,1,5,3,2,5,0,3];
 const uv=[.5,1,1,.5,.5,0,0,.5,.5,.5,.5,.5];
 paper.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));paper.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));paper.setIndex(idx);paper.computeVertexNormals();
 const paperMat=new THREE.MeshPhysicalMaterial({color:material&&material.color||0xf4efe6,map:material&&material.map||null,side:THREE.DoubleSide,roughness:.52,metalness:0,transmission:.08,transparent:true,opacity:.94,depthWrite:true});
 if(typeof document!=="undefined"){const canvas=document.createElement("canvas");canvas.width=canvas.height=64;const ctx=canvas.getContext("2d"),image=ctx.createImageData(64,64);for(let i=0;i<image.data.length;i+=4){const n=128+(Math.random()*24|0);image.data[i]=n;image.data[i+1]=n;image.data[i+2]=n;image.data[i+3]=255}ctx.putImageData(image,0,0);const grain=new THREE.CanvasTexture(canvas);grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.repeat.set(4,4);paperMat.normalMap=grain;paperMat.normalScale=new THREE.Vector2(.05,.05)}
 const paperMesh=new THREE.Mesh(paper,paperMat);paperMesh.name="kitePaper";paperMesh.castShadow=true;root.add(paperMesh);
 const fillMat=new THREE.MeshBasicMaterial({color:material&&material.color||0xf4efe6,map:material&&material.map||null,side:THREE.DoubleSide,transparent:true,alphaTest:.04,opacity:.98,depthWrite:true});
 const paperFill=new THREE.Mesh(paper,fillMat);paperFill.name="kitePaperFill";paperFill.position.z=.003;paperFill.renderOrder=1;root.add(paperFill);
 const frameMat=new THREE.MeshStandardMaterial({color:0x9a6438,roughness:.72,metalness:.05});const rods=new THREE.Group();rods.name="kiteRods";
 const rod=(a,b)=>{const dir=new THREE.Vector3().subVectors(b,a),mid=a.clone().add(b).multiplyScalar(.5),m=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,dir.length(),8),frameMat);m.position.copy(mid);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());rods.add(m)};
 rod(new THREE.Vector3(0,1.25,0),new THREE.Vector3(0,-1.15,0));rod(new THREE.Vector3(-1.05,0,0),new THREE.Vector3(1.05,0,0));
 rod(new THREE.Vector3(0,1.25,0),new THREE.Vector3(-1.05,0,0));rod(new THREE.Vector3(0,1.25,0),new THREE.Vector3(1.05,0,0));
 rod(new THREE.Vector3(0,-1.15,0),new THREE.Vector3(-1.05,0,0));rod(new THREE.Vector3(0,-1.15,0),new THREE.Vector3(1.05,0,0));
 root.add(rods);
 const tail=new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({length:14},(_,i)=>new THREE.Vector3(0,-1.15-i*.16,0))),new THREE.LineBasicMaterial({color:0xffd23f,transparent:true,opacity:.85}));tail.name="kiteTail";root.add(tail);
 const stringLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.85}));stringLine.name="kiteString";stringLine.frustumCulled=false;
 const clashGlow=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:0xffd23f,transparent:true,opacity:1}));clashGlow.name="kiteClash";clashGlow.visible=false;
 scene.add(root,stringLine,clashGlow);root.scale.setScalar(scale);
 const api={paperMesh,paperFill,rods,tail,stringLine,clashGlow,base:paper.attributes.position.array.slice(),velocity:new THREE.Vector3(),broken:[]};root.userData.kite3d=api;root.material=material||paperMat;
 return{root,stringLine,api};
}
function setMaterial(root,material){if(!root||!root.userData.kite3d)return;root.material=material;for(const key of["paperMesh","paperFill"]){const m=root.userData.kite3d[key].material;if(material&&material.map){m.map=material.map;m.map.needsUpdate=true}if(material&&material.color)m.color.copy(material.color);m.needsUpdate=true}}
function update(root,{THREE,time=0,wind=1,action={}}={}){if(!root||!root.userData.kite3d)return;const api=root.userData.kite3d,a=api.paperMesh.geometry.attributes.position;
 if(api.clashUntil&&performance.now()>api.clashUntil)api.clashGlow.visible=false;
 const pressure=wind*(.22+(action.pull?0.28:0)+(action.slack?-.12:0));for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),base=api.base[i*3+2],bend=Math.sin(time*2.2+y*3)*pressure*.08;a.setZ(i,base+bend*(1-Math.abs(x)))}a.needsUpdate=true;
 const points=[];for(let i=0;i<14;i++){const u=i/13,x=Math.sin(time*3.1+i*.7)*(.08+u*.12)*wind,y=-1.15-u*.16,z=Math.sin(time*2.4+i*.5)*(.08+u*.15)*wind;points.push(new THREE.Vector3(x,y,z))}api.tail.geometry.setFromPoints(points);
 root.rotation.z+=((action.steer||0)*.28-root.rotation.z)*.12;root.rotation.x+=((action.pitch||0)*.12-root.rotation.x)*.08;
}
function updateString(line,anchor,kitePos,{THREE,wind=1,pull=false,slack=false,time=0}={}){if(!line||!THREE)return;const points=[];for(let i=0;i<=24;i++){const u=i/24,q=anchor.clone().lerp(kitePos,u),sag=Math.sin(u*Math.PI)*(pull?.22:slack?1.15:.55);q.y-=sag*(1-u*.25);q.x+=Math.sin(time*2.1+u*7)*.07*(1-u)*wind;q.z+=Math.cos(time*1.7+u*5)*.07*(1-u)*wind;points.push(q)}line.geometry.setFromPoints(points)}
function showClash(root,hitPoint,{THREE}={}){if(!root||!root.userData.kite3d)return;const api=root.userData.kite3d;if(!THREE)return;const p=hitPoint&&hitPoint.clone?hitPoint:new THREE.Vector3(hitPoint?hitPoint.x:root.position.x,hitPoint?hitPoint.y:root.position.y,hitPoint?hitPoint.z:root.position.z);api.clashGlow.geometry.setFromPoints([p.clone().add(new THREE.Vector3(-.35,.12,0)),p.clone(),p.clone().add(new THREE.Vector3(.35,-.12,0))]);api.clashGlow.visible=true;api.clashUntil=performance.now()+700}
function detach(root,cutPoint,{THREE,scene}={}){if(!root||!root.userData.kite3d)return;const api=root.userData.kite3d,anchor=api.stringLine.geometry.attributes.position&&api.stringLine.geometry.attributes.position.getX?api.stringLine.geometry.attributes.position: null;api.stringLine.visible=false;if(!THREE||!scene)return;const p=cutPoint||root.position,a=new THREE.Vector3(),b=root.position.clone();if(anchor){a.set(anchor.getX(0),anchor.getY(0),anchor.getZ(0))}const lineA=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,p]),new THREE.LineBasicMaterial({color:0xffffff})),lineB=new THREE.Line(new THREE.BufferGeometry().setFromPoints([p,b]),new THREE.LineBasicMaterial({color:0xffffff}));scene.add(lineA,lineB);api.broken.push(lineA,lineB)}
function cloneKite(root,{THREE}={}){if(!root)return null;const c=root.clone(true),paper=c.getObjectByName("kitePaper"),fill=c.getObjectByName("kitePaperFill"),tail=c.getObjectByName("kiteTail");if(!paper||!THREE)return c;
 const geo=paper.geometry.clone();paper.geometry=geo;fill.geometry=geo;paper.material=paper.material.clone();fill.material=fill.material.clone();tail.geometry=tail.geometry.clone();
 const api=c.userData.kite3d||{};c.userData.kite3d={paperMesh:paper,paperFill:fill,rods:c.getObjectByName("kiteRods"),tail,stringLine:api.stringLine||c.getObjectByName("kiteString"),clashGlow:api.clashGlow||c.getObjectByName("kiteClash"),base:geo.attributes.position.array.slice(),velocity:new THREE.Vector3(),broken:[],cutAge:0};return c}
function freeFall(root,dt,{THREE,wind=1,groundY=0}={}){if(!root||!root.userData.kite3d||!THREE)return false;const api=root.userData.kite3d,now=performance.now()*0.001,a=api.paperMesh.geometry.attributes.position;api.cutAge=(api.cutAge||0)+dt;const bend=Math.min(1,api.cutAge*2.8)*(.72+.28*Math.sin(api.cutAge*8));for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),base=api.base[i*3+2],fold=(y+1.15)*.24*bend;a.setZ(i,base+fold*(1-Math.abs(x)*.35));a.setX(i,x+fold*Math.sin(api.cutAge*5+i)*.18)}a.needsUpdate=true;api.paperMesh.geometry.computeVertexNormals();api.velocity.y-=9.8*dt;api.velocity.x+=Math.sin(now)*wind*.08*dt;api.velocity.z+=Math.cos(now*.7)*wind*.06*dt;root.position.addScaledVector(api.velocity,dt);root.rotation.x+=dt*2.4;root.rotation.y+=dt*3.1;root.rotation.z+=dt*1.7;if(root.position.y<=groundY){root.position.y=groundY;api.velocity.set(0,0,0);return true}return false}
return{create,setMaterial,update,updateString,showClash,detach,cloneKite,freeFall};
});
