import {defaultInterviewProfile,openInterviewReception,speakInterviewText} from './reception.js';
import {prepareMeeting} from './meeting.js';
import {createMotion,createCrowd,turnAngle,damp} from './motion.js';
import {buildInteriorKit} from './interview-room.js';
import {enrichCity} from './city-detail.js';
import {shrineIds,names,mantras,artwork,importDialog,showDarshan} from './temple-art.js';
import * as T from './vendor/three/three.module.js';
const map=document.getElementById('map'), host=document.createElement('div');host.id='threeworld';map.prepend(host);
const scene=new T.Scene();scene.background=new T.Color(0xb4d6ed);scene.fog=new T.FogExp2(0xb4d6ed,.0035);
const camera=new T.PerspectiveCamera(55,1,.1,250),renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1.5),2.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;host.append(renderer.domElement);
scene.add(new T.HemisphereLight(0xe5f3ff,0x536b43,2));const sun=new T.DirectionalLight(0xffe6bf,3);sun.position.set(-35,65,25);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);sun.shadow.normalBias=.035;sun.shadow.bias=-.00015;Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,far:160});scene.add(sun);
function mesh(g,c,x,y,z,parent=scene){let m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.75}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function box(w,h,d,c,x,y,z,p){return mesh(new T.BoxGeometry(w,h,d),c,x,y,z,p)}
box(240,.5,260,0x76965e,0,-.3,0);box(12,.08,220,0x454e54,0,0,0);for(let z=-65;z<70;z+=6)box(.15,.025,2,0xe9d8a2,0,.06,z);for(let x of [-8,8])box(3,.18,145,0xb9b9ad,x,.05,0);
const positions=[], buildings=[];let palette=[0x6d6a9e,0x557c96,0x4b887d,0x9a7159,0x8a9a62,0x856a8d,0x998264,0x9d8849];
function sign(text){let c=document.createElement('canvas');c.width=2048;c.height=512;let a=c.getContext('2d');a.scale(4,4);a.fillStyle='#172b35';a.fillRect(0,0,512,128);a.fillStyle='#fff';a.font='bold 38px system-ui';a.textAlign='center';a.fillText(text,256,78);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();let m=new T.Mesh(new T.PlaneGeometry(8,2),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}));return m}
zones.forEach((b,i)=>{let x=i%2?32:-32,z=-78+Math.floor(i/2)*52,h=10+(i%3)*3;positions.push(new T.Vector3(x>0?22:-22,0,z));let group=new T.Group();group.position.set(x,0,z);scene.add(group);box(17,.3,22,0xb8b7a6,0,.12,0,group);box(14,h,17,palette[i],0,h/2,0,group);box(15,.6,18,0x34444a,0,h+.3,0,group);for(let y=3;y<h-1;y+=3)for(let j=-6;j<=6;j+=3){box(.12,1.8,1.9,0x8cc1d3,-7.05,y,j,group);box(.12,1.8,1.9,0x8cc1d3,7.05,y,j,group);box(1.9,1.8,.12,0x8cc1d3,j,y,8.55,group);box(1.9,1.8,.12,0x8cc1d3,j,y,-8.55,group)}let side=x>0?-1:1;for(let k of [-1,1])box(.08,3.2,.13,0x233e48,side*7.12,1.6,k*1.5,group);box(.08,.13,3.1,0x233e48,side*7.12,3.2,0,group);for(let k of [-1,1]){box(.6,h+1,.6,0xe8dfce,k*6.8,h/2,k*8,group);box(.6,h+1,.6,0xe8dfce,k*6.8,h/2,-k*8,group)}for(let y=2.5;y<h;y+=3)box(14.5,.18,17.5,0xe2ded4,0,y,0,group);if(i===4||i===6){let roof=mesh(new T.CylinderGeometry(0,12,4,4),i===4?0x466b62:0x6d5145,0,h+2,0,group);roof.rotation.y=Math.PI/4;box(5,.35,5,0xf2e2c5,side*8,4.2,0,group);for(let k of [-1,1])box(.35,4,.35,0xe5e6df,side*10,2,k*2.3,group)}else if(i===0){for(let k of [-1,1]){box(.35,h,.35,0x48d6ff,side*7.3,h/2,k*5,group).material.emissive.setHex(0x146a99)}box(5,1,8,0x28384b,side*8,4,0,group)}else{box(5,.35,8,0xc9d7d8,side*8,4,0,group);for(let k of [-1,1])box(.4,4,.4,0xe5e6df,side*10,2,k*3.5,group)}let label=sign(i===4?'Language Café':b[0]);label.position.set(side*7.2,4.5,0);label.rotation.y=side*Math.PI/2;group.add(label);buildings.push(group)});
for(let i=0;i<42;i++){let x=(i%2?1:-1)*(34+(i%3)*5),z=-65+(i*17)%130;mesh(new T.CylinderGeometry(.25,.4,3,8),0x72533d,x,1.5,z);mesh(new T.IcosahedronGeometry(2.5,1),0x416f42,x,4,z)}
for(let z=-60;z<65;z+=15)for(let x of [-6.5,6.5]){box(.16,5,.16,0x34454c,x,2.5,z);box(.7,.2,.7,0xffe3a3,x,5,z)}
const avatar=new T.Group();scene.add(avatar);box(.8,1,.45,0x254e73,0,1.25,0,avatar);mesh(new T.SphereGeometry(.34,20,16),0xc28d66,0,2.05,0,avatar);mesh(new T.SphereGeometry(.35,16,12,0,Math.PI*2,0,Math.PI*.55),0x28282a,0,2.13,0,avatar);let legs=[box(.27,.8,.3,0x26343d,-.22,.4,0,avatar),box(.27,.8,.3,0x26343d,.22,.4,0,avatar)];for(let x of [-.55,.55])box(.23,.85,.25,0x254e73,x,1.25,0,avatar);
function applyLook(){let a=s.avatarLook;if(!a)return;avatar.children[0].material.color.set(a.outfit);avatar.children[1].material.color.set(a.skin);avatar.children[2].material.color.set(a.hair);avatar.children[2].scale.set(1,a.hairstyle==='Long'?1.8:a.hairstyle==='Bun'?1.35:1,1);avatar.children[0].scale.x=a.bodytype==='Feminine'?.85:1;avatar.children.slice(5,7).forEach(m=>m.material.color.set(a.outfit))}window.addEventListener('avatarlook',applyLook);applyLook();const hud=document.createElement('div');hud.className='worldhud';hud.innerHTML='<div id="nearby">Explore the city</div><button id="enter3d">Enter building</button><button id="view3d">Camera</button><button id="quality3d">HD · On</button><div class="dpad"><button aria-label="Walk forward" data-k="w">▲</button><button aria-label="Walk left" data-k="a">◀</button><button aria-label="Walk backward" data-k="s">▼</button><button aria-label="Walk right" data-k="d">▶</button></div>';host.append(hud);const keys={};let yaw=0,pitch=.38,overview=false,target=null,nearest=0,riding=false;avatar.position.set(0,0,5);camera.position.set(0,3+Math.sin(pitch)*15,21);camera.lookAt(0,2,5);function enter(){if(avatar.position.distanceTo(positions[nearest])<8){target=null;enterLobby(nearest)}else target=positions[nearest].clone()}document.getElementById('enter3d').onclick=enter;document.getElementById('view3d').onclick=()=>overview=!overview;let hd=true;document.getElementById('quality3d').onclick=e=>{hd=!hd;renderer.setPixelRatio(hd?Math.min(Math.max(devicePixelRatio,1.5),2.5):1);e.target.textContent=hd?'HD · On':'Performance';};window.addEventListener('keydown',e=>{if(meetingMode||document.getElementById('world').hidden||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;let k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','e'].includes(k)){e.preventDefault();e.stopImmediatePropagation();keys[k]=true;target=null;routeQueue.length=0;if(k==='e'&&!document.getElementById('enter3d').hidden)document.getElementById('enter3d').click()}},true);window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);window.addEventListener('blur',()=>Object.keys(keys).forEach(k=>keys[k]=false));hud.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{if(meetingMode)return;b.setPointerCapture(e.pointerId);keys[b.dataset.k]=true;target=null;routeQueue.length=0};b.onpointerup=b.onpointercancel=()=>keys[b.dataset.k]=false});
let drag=null,moved=false;renderer.domElement.style.touchAction='none';renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};moved=false;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>2)moved=true;yaw-=dx*.008;pitch=T.MathUtils.clamp(pitch+dy*.006,.05,1.2);drag={x:e.clientX,y:e.clientY}});renderer.domElement.addEventListener('pointercancel',()=>drag=null);let ray=new T.Raycaster();renderer.domElement.addEventListener('pointerup',e=>{drag=null;if(moved||lobbyIndex!==null)return;let r=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);let hit=ray.intersectObjects(buildings,true)[0];if(hit){let o=hit.object;while(o.parent&&!buildings.includes(o))o=o.parent;let i=buildings.indexOf(o);if(i>=0){routeQueue.length=0;target=positions[i].clone()}}});
const shrine=new T.Group();scene.add(shrine);shrine.position.set(-55,0,80);
const ivory=0xf5eee1,saffron=0xe58c38,gold=0xc99b45;
box(43,.5,38,ivory,0,.25,0,shrine);for(let j=0;j<8;j++)box(26,.25*(j+1),1.5,ivory,0,.125*(j+1),25-j*1.5,shrine);box(43,2,38,ivory,0,1,0,shrine);
for(let x of [-13,13]){box(3,9,3,ivory,x,4.5,16,shrine);for(let j=0;j<8;j++)box(3.3,.18,3.3,gold,x,1+j,16,shrine);for(let j=0;j<4;j++)box(4-j*.7,.7,4-j*.7,ivory,x,9+j*.7,16,shrine)}
box(29,1.2,3,ivory,0,9,16,shrine);box(29,.25,3.2,saffron,0,9.7,16,shrine);for(let j=0;j<13;j++)mesh(new T.TorusGeometry(.42,.09,8,16),gold,-12+j*2,9,17.6,shrine);
let shrineSign=sign('The Divine Temple');shrineSign.position.set(0,10.5,17.6);shrine.add(shrineSign);
let bell=mesh(new T.CylinderGeometry(.45,.85,1,32),gold,0,7.6,16,shrine);mesh(new T.SphereGeometry(.18,12,10),gold,0,6.95,16,shrine);
const deitySpots=[],artPanels=new Map(),textureLoader=new T.TextureLoader();
function applyArtwork(id,data){return new Promise(resolve=>{let m=artPanels.get(id);if(!m||!data){resolve();return}textureLoader.load(data,tex=>{tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());let old=m.material.map;m.material.map=tex;m.material.color.setHex(0xffffff);m.material.needsUpdate=true;m.visible=true;if(old)old.dispose();resolve()},undefined,()=>resolve())})}
names.forEach((name,i)=>{let x=i===0?0:i<5?-16:16,z=i===0?-14:-12+((i-1)%4)*7;let g=new T.Group();g.position.set(x,0,z);shrine.add(g);if(i!==0)g.rotation.y=i<5?Math.PI/2:-Math.PI/2;box(6,.6,5,ivory,0,2.3,0,g);box(6,5,.5,0x39312b,0,4.5,-2.2,g);for(let k of [-1,1]){mesh(new T.CylinderGeometry(.3,.45,5,24),ivory,k*2.6,4.5,-1.6,g);for(let j=0;j<8;j++)mesh(new T.TorusGeometry(.39,.045,8,24),gold,k*2.6,2.4+j*.55,-1.6,g).rotation.x=Math.PI/2}mesh(new T.TorusGeometry(2.6,.32,12,48,Math.PI),ivory,0,6.4,-1.6,g);let label=sign(name);label.scale.set(.65,.65,.65);label.position.set(0,7.8,0);g.add(label);let plaque=sign(mantras[i]);plaque.scale.set(.7,.48,.65);plaque.position.set(0,2.33,2.53);g.add(plaque);let panel=new T.Mesh(new T.PlaneGeometry(3.75,5),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,side:T.FrontSide}));panel.position.set(0,5.08,-1.91);panel.visible=false;g.add(panel);artPanels.set(shrineIds[i],panel);artwork(shrineIds[i]).then(data=>applyArtwork(shrineIds[i],data)).catch(()=>{});for(let j=0;j<15;j++)mesh(new T.SphereGeometry(.11,10,8),j%2?0xf4ad27:0xc83759,-2.2+j*.31,2.66,1.8,g);let yaw=g.rotation.y;deitySpots.push({name,id:shrineIds[i],x:x-55,z:z+80,viewX:x-55+Math.sin(yaw)*5,viewZ:z+80+Math.cos(yaw)*5})});
for(let i=0;i<24;i++){let x=i%2?23:-23,z=-18+(i*7)%40;mesh(new T.CylinderGeometry(.25,.4,3.5,12),0x77563e,x,1.75,z,shrine);mesh(new T.SphereGeometry(2.1,16,12),0x548747,x,4,z,shrine);for(let j=0;j<4;j++)mesh(new T.SphereGeometry(.32,10,8),[0xf3c24e,0xe88fa0,0xffffff][j%3],x+(j-2)*.6,.35,z+2,shrine)}
const butterflies=[];for(let i=0;i<10;i++){let g=new T.Group();shrine.add(g);let wings=[-1,1].map(k=>{let m=mesh(new T.SphereGeometry(.25,10,8),i%2?0xe9a54b:0xc48cda,k*.22,0,0,g);m.scale.set(1,.18,.7);return m});butterflies.push({g,wings,i})}
const devotees=[];for(let i=0;i<8;i++){let g=new T.Group();shrine.add(g);g.position.set(-6+i%4*4,2,-2+Math.floor(i/4)*5);box(.65,.85,.4,i%2?0xe7a353:ivory,0,1.2,0,g);mesh(new T.SphereGeometry(.28,16,12),0xc58d65,0,1.85,0,g);let arms=[-1,1].map(k=>box(.18,.75,.2,0xc58d65,k*.45,1.35,0,g));devotees.push({g,arms,i})}
for(let i=0;i<3;i++){let g=new T.Group();shrine.add(g);g.position.set(24,0,-10+i*7);mesh(new T.SphereGeometry(.6,16,12),0xc8b59c,0,.9,0,g).scale.set(1,1,1.7);mesh(new T.SphereGeometry(.35,16,12),0xc8b59c,0,1.4,.8,g);for(let x of [-.35,.35])for(let z of [-.5,.5])box(.12,.8,.12,0x9c8064,x,.4,z,g)}
const moon=mesh(new T.SphereGeometry(5,48,32),0xe9e7db,90,90,-100);moon.material.emissive.setHex(0xaaa99e);moon.visible=false;const clouds=[];for(let i=0;i<9;i++){let g=new T.Group();scene.add(g);g.position.set(-95+i*24,45+i%3*7,-85+(i*31)%170);for(let j=0;j<5;j++){let m=mesh(new T.SphereGeometry(1,16,12),0xf5f5f2,j*3,Math.sin(j)*1.5,0,g);m.scale.set(5,2.2,3.5);m.castShadow=false}clouds.push(g)}
const grassGeo=new T.ConeGeometry(.12,.65,3),grassMat=new T.MeshStandardMaterial({color:0x54883d});const grass=new T.InstancedMesh(grassGeo,grassMat,6500);let dummy=new T.Object3D();for(let i=0;i<6500;i++){let x=Math.sin(i*127.1)*102,z=Math.sin(i*311.7)*108;if(Math.abs(x)<12||buildings.some(b=>Math.abs(x-b.position.x)<10&&Math.abs(z-b.position.z)<12)||(x>49&&x<96&&z>7&&z<65)||Math.abs(x+83)<8){dummy.scale.setScalar(0)}else dummy.scale.setScalar(.5+(i%7)*.12);dummy.position.set(x,.25,z);dummy.rotation.y=i;dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix)}scene.add(grass);
const lake=mesh(new T.CylinderGeometry(1,1,.12,80),0x399eb8,72,.08,35);lake.scale.set(19,1,24);lake.material.roughness=.18;lake.material.metalness=.25;
const river=box(13,.12,220,0x398fae,-83,.08,0);river.material.roughness=.2;box(19,.4,7,0xb99469,-83,.35,0);
function tree(x,z){mesh(new T.CylinderGeometry(.24,.4,3.4,10),0x72533d,x,1.7,z);for(let j=0;j<3;j++)mesh(new T.SphereGeometry(1.8,10,8),j%2?0x679c48:0x397849,x+Math.sin(j*2)*1.2,4+j*.6,z+Math.cos(j*2))}
for(let i=0;i<32;i++){let a=i*Math.PI*2/32;tree(72+Math.cos(a)*25,35+Math.sin(a)*31);let p=mesh(new T.CylinderGeometry(1.8,1.8,.07,12),0xd2b995,72+Math.cos(a)*24,.06,35+Math.sin(a)*30);p.scale.z=2}
for(let z of [-52,0,52]){box(40,.07,4,0xd2b995,0,.07,z);for(let x of [-18,18]){tree(x,z+5);box(3,.25,1,0x9b7149,x,1,z-4);for(let k of [-1,1])box(.2,1,.8,0x454b48,x+k,.5,z-4);for(let j=0;j<5;j++)mesh(new T.SphereGeometry(.35,8,6),[0xf1c04f,0xe888a0,0xe8eee0][j%3],x+j*.65, .4,z+2)}}
const people=[];for(let i=0;i<14;i++){let g=new T.Group();scene.add(g);let skin=[0xc38f6b,0x8e6248,0xe0b28d][i%3];let torso=mesh(new T.CapsuleGeometry(.31,.4,6,16),palette[i%8],0,1.2,0,g);torso.scale.set(1,1,.7);let head=mesh(new T.SphereGeometry(.26,20,16),skin,0,1.85,0,g);head.scale.set(.88,1.07,.92);mesh(new T.SphereGeometry(.265,16,12,0,Math.PI*2,0,Math.PI*.52),0x342c29,0,1.91,0,g);for(let k of [-1,1])mesh(new T.SphereGeometry(.025,8,6),0x272727,k*.08,1.89,.22,g);let l=[-1,1].map(k=>{let leg=new T.Group();g.add(leg);leg.position.set(k*.16,.76,0);box(.23,.72,.24,0x303c49,0,-.35,0,leg);box(.25,.13,.38,0x252a2e,0,-.7,.07,leg);return leg});let arms=[-1,1].map(k=>{let arm=new T.Group();arm.position.set(k*.35,1.44,0);g.add(arm);mesh(new T.CapsuleGeometry(.085,.35,6,10),palette[i%8],0,-.23,0,arm);mesh(new T.SphereGeometry(.09,10,8),skin,0,-.48,0,arm);return arm});people.push({g,l,arms,torso,head,i})}
const scooter=new T.Group();avatar.add(scooter);box(.65,.25,1.8,0x277b91,0,.42,0,scooter);box(.12,1.3,.12,0x45555b,0,.95,.75,scooter);box(.8,.1,.12,0x26343d,0,1.55,.75,scooter);for(let z of [-.8,.8]){let w=mesh(new T.CylinderGeometry(.35,.35,.18,24),0x22282c,0,.35,z,scooter);w.rotation.z=Math.PI/2}scooter.visible=false;
let extra=document.createElement('div');extra.className='world-options';extra.style.cssText='pointer-events:auto;display:flex;gap:6px;flex-wrap:wrap';extra.innerHTML='<button id="ride">Ride scooter</button><select id="skytime" aria-label="Time of day"><option>Early morning</option><option selected>Morning</option><option>Noon</option><option>Evening</option><option>Night</option></select>';hud.append(extra);document.getElementById('ride').onclick=e=>{riding=!riding;scooter.visible=riding;e.target.textContent=riding?'Park scooter':'Ride scooter'};document.getElementById('skytime').onchange=e=>{let i=e.target.selectedIndex;moon.visible=i===4;clouds.forEach(g=>g.visible=i!==4);scene.background.set([0xf3c6a6,0xb4d6ed,0x9ed5ff,0xe6a084,0x152743][i]);scene.fog.color.copy(scene.background);sun.intensity=[1.8,3,3.5,1.7,.18][i];sun.color.set([0xffc38b,0xffe6bf,0xffffff,0xffa16b,0x94b8ff][i]);sun.position.set([-65,-35,0,65,-20][i],[18,65,95,18,45][i],25);scene.children.find(o=>o.isHemisphereLight).intensity=i===4?.45:1.8};
const interiorKit=buildInteriorKit(T,scene,mesh,box,sign);
const interviewDeskX=-8;
const usesKeyboardMovement=matchMedia('(hover: hover) and (pointer: fine)');let meetingMode=false,meetingPanel=[],meetingUI=null,meetingArrival=false;let lobbyIndex=null,lobbyGroup=null,returnPosition=null;function enterLobby(i){if(lobbyIndex!==null)return;lobbyIndex=i;returnPosition=avatar.position.clone();lobbyGroup=new T.Group();scene.children.forEach(o=>{if(o!==avatar&&!o.isLight){o.userData.outdoorVisibility=o.visible;o.visible=false}});scene.add(lobbyGroup);let g=lobbyGroup;box(32,.3,32,0xc9b8a2,0,-.15,0,g);box(32,7,.4,0xece6d9,0,3.5,-16,g);for(let x of [-16,16])box(.4,7,32,0xe3ded4,x,3.5,0,g);for(let x of [-10,10]){box(5,.8,1.5,0x557b70,x,.4,-4,g);box(5,.8,.3,0x557b70,x,1,-4.7,g);box(1,1,1,0x987451,x,.5,-8,g);mesh(new T.SphereGeometry(1.2,16,12),0x4e8650,x,2,-8,g)}const desk=new T.Group();
desk.position.x=isInterviewLobby(i)?interviewDeskX:0;
g.add(desk);
box(7,1.3,2,0x967654,0,.65,-7,desk);
interiorKit.reception(desk,i);for(let x of [-10,10]){box(3,.18,1.6,0xb48b63,x,.85,-1.5,g);for(let k of [-1,1])for(let j of [-1,1])box(.15,.8,.15,0x4d5555,x+k*1.3,.4,-1.5+j*.65,g)}box(3,4,.2,0x778995,0,2,-15.7,g);let label=sign(isInterviewLobby(i)?'Interview room':'Lift · Training floor');label.position.set(0,5,-15.5);g.add(label);if(i===4){for(let x of [-8,8]){mesh(new T.CylinderGeometry(1.7,1.7,.15,24),0xb68d63,x,1.1,5,g);mesh(new T.CylinderGeometry(.2,.3,1.1,12),0x474b48,x,.55,5,g);for(let k of [-2,2])box(1,.6,1,0x8a6350,x+k,.3,5,g)}}avatar.position.set(0,0,10);motion.reset();target=null;routeQueue.length=0;overview=false;yaw=0;riding=false;scooter.visible=false;document.getElementById('ride').textContent='Ride scooter';const action=document.getElementById('enter3d');
const exit=document.createElement('button');
exit.id='lobbyexit';
exit.textContent='Exit lobby';
exit.onclick=leaveLobby;
hud.append(exit);
if(isInterviewLobby(i)){
  cityTools.open=false;
  document.getElementById('world').classList.add('in-interview-lobby');
  action.onclick=useInterviewLobbyAction;
  updateInterviewLobbyAction();
}else{
  action.textContent=i===4?'Visit café counter':'Take lift';
  action.onclick=()=>{
    if(avatar.position.z>=-10)return;
    leaveLobby();
    openZone(i);
  };
  const greet=document.createElement('button');
  greet.id='receptionTalk';
  greet.textContent='Talk to receptionist';
  greet.onclick=()=>{
    speakInterviewText('Welcome to '+zones[i][0]+'. Please proceed to the lift when you are ready.');
  };
  extra.append(greet);
}
}

const cityTools=document.createElement('details');
cityTools.className='city-tools';
cityTools.innerHTML='<summary>City tools</summary><div class="city-tool-list"></div>';
const toolList=cityTools.querySelector('.city-tool-list');
toolList.append(document.getElementById('view3d'),document.getElementById('quality3d'),extra);
const worldElement=document.getElementById('world');
for(const group of worldElement.querySelectorAll(':scope > .actions'))toolList.append(group);
const avatarButton=worldElement.querySelector(':scope > button');
if(avatarButton)toolList.append(avatarButton);
toolList.addEventListener('click',event=>{
  if(event.target.closest('button:not(#quality3d):not(#view3d)'))cityTools.open=false;
});
cityTools.addEventListener('toggle',()=>{
  if(cityTools.open)worldElement.querySelector('.map-toggle[aria-expanded="true"]')?.click();
});
worldElement.addEventListener('click',event=>{
  if(event.target.closest('.map-toggle[aria-expanded="true"]'))cityTools.open=false;
});
hud.append(cityTools);

function isInterviewLobby(zone){
  return zone===0||zone===3;
}

function interviewLobbyAction(){
  if(meetingMode)return null;
  const {x,z}=avatar.position;
  if(z<-10&&Math.abs(x)<6)return 'start';
  if(Math.hypot(x-interviewDeskX,z+5)<5)return 'customize';
  return null;
}

function updateInterviewLobbyAction(){
  const action=document.getElementById('enter3d');
  const nearby=document.getElementById('nearby');
  const interaction=interviewLobbyAction();
  action.hidden=!interaction;
  if(meetingMode)return;

  const label=interaction==='start'?'Start interview':'Customize interview';
  const status=interaction==='start'?'Interview room · 3 questions':
    interaction==='customize'?'Reception · Optional setup':
    usesKeyboardMovement.matches?'WASD to move · Room ahead · Setup at left desk':
    'Interview room straight ahead · Optional setup at left desk';
  if(action.textContent!==label)action.textContent=label;
  if(nearby.textContent!==status)nearby.textContent=status;
}

function useInterviewLobbyAction(){
  const interaction=interviewLobbyAction();
  if(interaction==='start'){
    startMeeting(defaultInterviewProfile(lobbyIndex));
  }else if(interaction==='customize'){
    document.getElementById('enter3d').focus({preventScroll:true});
    openMeetingSetup(lobbyIndex);
  }
}
function leaveLobby(){if(lobbyIndex===null)return;meetingMode=false;meetingArrival=false;document.getElementById('world').classList.remove('in-panel-interview','in-interview-lobby');meetingUI?.remove();meetingUI=null;window.speechSynthesis?.cancel();document.getElementById('receptionTalk')?.remove();scene.remove(lobbyGroup);scene.children.forEach(o=>{if('outdoorVisibility'in o.userData){o.visible=o.userData.outdoorVisibility;delete o.userData.outdoorVisibility}});avatar.position.copy(returnPosition);motion.reset();routeQueue.length=0;lobbyIndex=null;target=null;document.getElementById('lobbyexit')?.remove();document.getElementById('enter3d').textContent='Enter building';document.getElementById('enter3d').onclick=enter}
function openMeetingSetup(zone){
  if(meetingMode||document.querySelector('dialog[open]'))return;
  openInterviewReception({
    zone,
    previous:s.lastInterviewSetup,
    onStart(profile){s.lastInterviewSetup=profile;save();startMeeting(profile)},
    onTraining(){leaveLobby();openZone(zone)}
  });
}
function startMeeting(profile){meetingMode=true;meetingArrival=true;scene.remove(lobbyGroup);lobbyGroup=new T.Group();scene.add(lobbyGroup);meetingPanel=interiorKit.meeting(lobbyGroup);document.getElementById('receptionTalk')?.remove();avatar.position.set(0,0,10);motion.reset();Object.keys(keys).forEach(k=>keys[k]=false);target=new T.Vector3(0,0,1.1);routeQueue.length=0;overview=false;yaw=0;emote='Walk';em.value='Walk';meetingUI=document.createElement('div');meetingUI.className='meeting-ui';meetingUI.innerHTML='<div class="meeting-content"><p role="status">Alex, Jordan and Sam are waiting. Taking your seat…</p><button class="secondary">Exit interview</button></div>';
const returnToReception=()=>{let i=lobbyIndex;leaveLobby();enterLobby(i)};
meetingUI.querySelector('button').onclick=returnToReception;document.getElementById('world').append(meetingUI);document.getElementById('world').classList.add('in-panel-interview');
meetingUI.begin=()=>prepareMeeting(meetingUI,profile,(answers)=>{
  s.panelSessions=(s.panelSessions||[]).concat({profile,answers,date:new Date().toISOString()});
  save();
},returnToReception);
}
let fluteCtx=null,fluteGain=null,fluteTimer=null,fluteOn=false,fluteMuted=false;function templeMusic(active){if(active===fluteOn)return;fluteOn=active;if(!fluteCtx)return;fluteGain.gain.setTargetAtTime(active&&!fluteMuted?.045:0,fluteCtx.currentTime,.7)}function initFlute(){if(fluteCtx){fluteCtx.resume();return}try{fluteCtx=new (window.AudioContext||window.webkitAudioContext)();fluteGain=fluteCtx.createGain();fluteGain.gain.value=0;fluteGain.connect(fluteCtx.destination);let melody=[261.63,293.66,329.63,392,440,392,329.63,293.66,261.63,0,329.63,392,523.25,440,392,329.63,293.66,0],i=0;fluteTimer=setInterval(()=>{if(!fluteOn||fluteMuted||document.hidden)return;let f=melody[i++%melody.length];if(!f)return;let t=fluteCtx.currentTime,o=fluteCtx.createOscillator(),g=fluteCtx.createGain(),v=fluteCtx.createOscillator(),vg=fluteCtx.createGain();o.setPeriodicWave(fluteCtx.createPeriodicWave(new Float32Array([0,0,0,0,0]),new Float32Array([0,1,.16,.06,.025])));o.frequency.value=f;v.frequency.value=5;vg.gain.value=2;v.connect(vg);vg.connect(o.frequency);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5,t+.12);g.gain.exponentialRampToValueAtTime(.001,t+.95);o.connect(g);g.connect(fluteGain);o.start(t);v.start(t);o.stop(t+1);v.stop(t+1)},1050);fluteGain.gain.setTargetAtTime(fluteOn?.045:0,fluteCtx.currentTime,.7)}catch{}}document.addEventListener('pointerdown',initFlute,{once:true});document.addEventListener('keydown',initFlute,{once:true});let emote='Walk',emoteUntil=0;let em=document.createElement('select');em.setAttribute('aria-label','Character action');['Walk','Run','Sit','Eat','Say hi','Say bye','Dance','Pray'].forEach(v=>em.add(new Option(v,v)));extra.append(em);em.onchange=()=>{if(meetingMode){em.value=emote;return}emote=em.value;emoteUntil=performance.now()+3000;target=null;routeQueue.length=0;motion.reset()};let templeButton=document.createElement('button');templeButton.textContent='Visit The Divine Temple';extra.append(templeButton);document.addEventListener('templetravel',()=>templeButton.click());templeButton.onclick=()=>{if(lobbyIndex!==null)leaveLobby();riding=false;scooter.visible=false;document.getElementById('ride').textContent='Ride scooter';avatar.position.set(-55,0,107);motion.reset();routeQueue.length=0;target=null;yaw=0};let devotion=document.createElement('div');devotion.style.cssText='display:none;pointer-events:auto;gap:5px;flex-wrap:wrap';devotion.innerHTML='<button id="ringbell">Ring bell</button><button id="darshan">Darshan</button><button id="templesit">Sit & reflect</button><button id="chantopen">Chant</button><button id="flutemute">Flute: on</button><button id="setupart">Import shrine artwork</button>';extra.append(devotion);document.getElementById('setupart').onclick=()=>importDialog(applyArtwork);document.getElementById('flutemute').onclick=e=>{fluteMuted=!fluteMuted;e.target.textContent=fluteMuted?'Flute: off':'Flute: on';if(fluteGain)fluteGain.gain.setTargetAtTime(fluteOn&&!fluteMuted?.045:0,fluteCtx.currentTime,.5)};document.getElementById('ringbell').onclick=()=>{try{let ac=new (window.AudioContext||window.webkitAudioContext)();[440,660,1100,1760].forEach((f,i)=>{let o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(.12/(i+1),ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+2);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+2)});setTimeout(()=>ac.close(),2300)}catch{}bell.rotation.z=.2;setTimeout(()=>bell.rotation.z=0,350)};document.getElementById('darshan').onclick=()=>{let d=deitySpots.reduce((a,b)=>Math.hypot(b.x-avatar.position.x,b.z-avatar.position.z)<Math.hypot(a.x-avatar.position.x,a.z-avatar.position.z)?b:a);avatar.position.set(d.viewX,2,d.viewZ);target=null;emote='Pray';em.value='Pray';emoteUntil=performance.now()+3000;showDarshan(d.id)};document.getElementById('templesit').onclick=()=>{emote='Sit';em.value='Sit';target=null};document.getElementById('chantopen').onclick=()=>{let u=new SpeechSynthesisUtterance('Hare Krishna Hare Krishna Krishna Krishna Hare Hare, Hare Rama Hare Rama Rama Rama Hare Hare');u.lang='hi-IN';u.rate=.7;speechSynthesis.speak(u)};const motion=createMotion(T),crowd=createCrowd(T,people);let gait={weight:0,phase:0,actual:0};let routeQueue=[];const city=enrichCity(T,scene,renderer,buildings,positions,avatar,lake,river,d=>{if(lobbyIndex!==null)leaveLobby();overview=false;routeQueue=[];let x=avatar.position.x,z=avatar.position.z;if(z>58&&x<-28){routeQueue.push(new T.Vector3(-55,0,107),new T.Vector3(0,0,107))}else if(x>40){routeQueue.push(new T.Vector3(14,0,z))}else routeQueue.push(new T.Vector3(0,0,z));if(d.name==='The Divine Temple'){routeQueue.push(new T.Vector3(0,0,107),new T.Vector3(-55,0,107))}else{routeQueue.push(new T.Vector3(0,0,d.z),new T.Vector3(d.x,0,d.z))}target=routeQueue.shift()});let last=performance.now();function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;if(document.getElementById('world').hidden){templeMusic(false);return;}let w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio())){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}let v=new T.Vector3((keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),0,(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0));v.applyAxisAngle(new T.Vector3(0,1,0),yaw);let speed=riding?24:emote==='Run'?17:10;let modal=!!document.querySelector('dialog[open]');if(modal||meetingMode&&!meetingArrival){v.set(0,0,0);motion.reset()}else if(target){v.copy(target).sub(avatar.position);v.y=0;let distance=v.length();if(distance<.25){target=routeQueue.shift()||null;v.set(0,0,0);if(!target)motion.reset();if(meetingMode&&meetingArrival){meetingArrival=false;avatar.position.set(0,0,.8);avatar.rotation.y=Math.PI;emote='Sit';em.value='Sit';meetingUI?.begin?.()}}else{speed=Math.min(speed,Math.max(.8,distance*5));v.normalize()}}if(v.lengthSq()>.0001){v.normalize();if(emote==='Sit'||emote==='Pray'){emote='Walk';em.value='Walk'}}function allowed(next){if(lobbyIndex!==null){
  const deskX=isInterviewLobby(lobbyIndex)?interviewDeskX:0;
  const hitsDesk=Math.abs(next.x-deskX)<3.75&&next.z>-8.3&&next.z<-5.7;
  return Math.abs(next.x)<=14&&Math.abs(next.z)<=14&&(meetingMode||!hitsDesk);
}return Math.abs(next.x)<=105&&Math.abs(next.z)<=110&&!buildings.some(b=>Math.abs(next.x-b.position.x)<8&&Math.abs(next.z-b.position.z)<9)&&!(Math.pow((next.x-72)/19,2)+Math.pow((next.z-35)/24,2)<1)&&!(Math.abs(next.x+83)<6.5&&Math.abs(next.z)>3.5)&&!deitySpots.some(d=>Math.abs(next.x-d.x)<3.3&&Math.abs(next.z-d.z)<3.3)&&!people.some(({g})=>{let d=Math.hypot(next.x-g.position.x,next.z-g.position.z),before=Math.hypot(avatar.position.x-g.position.x,avatar.position.z-g.position.z);return d<.65&&d<before-.001})}gait=motion.update(avatar.position,v,speed,dt,allowed);if(gait.actual>.05)avatar.rotation.y=turnAngle(avatar.rotation.y,Math.atan2(gait.delta.x,gait.delta.z),dt,13);legs.forEach((l,i)=>{let angle=riding?0:Math.sin(gait.phase+i*Math.PI)*.52*gait.weight;l.rotation.x=angle;l.position.y=.8-.4*Math.cos(angle);l.position.z=-.4*Math.sin(angle)});nearest=positions.reduce((a,p,i)=>p.distanceTo(avatar.position)<positions[a].distanceTo(avatar.position)?i:a,0);if(lobbyIndex===null){
  const action=document.getElementById('enter3d');
  action.hidden=avatar.position.distanceTo(positions[nearest])>=8;
  action.textContent='Enter building';
  action.onclick=enter;
  document.getElementById('nearby').textContent=(action.hidden?'Nearest: ':'E · Enter ')+zones[nearest][0];
}else if(isInterviewLobby(lobbyIndex)){
  updateInterviewLobbyAction();
}else{
  document.getElementById('enter3d').hidden=avatar.position.z>=-10;
  document.getElementById('nearby').textContent=zones[lobbyIndex][0]+' · Reception';
  const greet=document.getElementById('receptionTalk');
  if(greet)greet.hidden=Math.hypot(avatar.position.x,avatar.position.z+5)>8;
}let inTemple=lobbyIndex===null&&Math.abs(avatar.position.x+55)<26&&avatar.position.z>58;devotion.style.display=inTemple?'flex':'none';templeMusic(inTemple&&!document.hidden);if(inTemple&&riding){riding=false;scooter.visible=false;document.getElementById('ride').textContent='Ride scooter'}if(inTemple){let d=deitySpots.reduce((a,b)=>Math.hypot(b.x-avatar.position.x,b.z-avatar.position.z)<Math.hypot(a.x-avatar.position.x,a.z-avatar.position.z)?b:a);document.getElementById('nearby').textContent='The Divine Temple · Near '+d.name}let floor=inTemple?(avatar.position.z>99?Math.max(0,Math.min(2,(107-avatar.position.z)*.25)):2):0;avatar.position.y=floor+(riding?0:Math.abs(Math.sin(gait.phase))*.035*gait.weight);let arms=avatar.children.slice(5,7);arms.forEach((m,i)=>{m.rotation.x=riding?-.55:-Math.sin(gait.phase+i*Math.PI)*.35*gait.weight;m.rotation.z=0});if(emote==='Sit'){avatar.position.y=meetingMode?floor-.05:floor-.55;legs.forEach(l=>{l.rotation.x=-1.4;l.position.y=.4;l.position.z=0})}if(['Say hi','Say bye','Dance','Eat','Pray'].includes(emote)){if(arms[0])arms[0].rotation.z=emote==='Pray'?.9:1.8+Math.sin(now*.008)*.3;if(arms[1])arms[1].rotation.z=emote==='Pray'?-.9:emote==='Dance'?-1.8:0;if(emote==='Eat'&&arms[0])arms[0].rotation.x=-1.4;if(now>emoteUntil&&emote!=='Dance'){emote='Walk';em.value='Walk'}}butterflies.forEach(({g,wings,i})=>{g.position.set(Math.sin(now*.001+i)*22,3+Math.sin(now*.003+i),Math.cos(now*.001+i)*18);wings.forEach((w,j)=>w.rotation.z=Math.sin(now*.025)*(j?1:-1))});devotees.forEach(({g,arms,i})=>{g.rotation.y=Math.sin(now*.001+i)*.4;arms.forEach((a,j)=>a.rotation.z=(j?1:-1)*(1.5+Math.sin(now*.004+i)*.4))});let p=avatar.position;camera.position.lerp(meetingMode&&!meetingArrival?new T.Vector3(0,3.3,5.8):overview?new T.Vector3(48,85,80):new T.Vector3(p.x+Math.sin(yaw)*16,p.y+3+Math.sin(pitch)*15,p.z+Math.cos(yaw)*16),damp(dt,8));camera.lookAt(meetingMode&&!meetingArrival?new T.Vector3(0,1.65,-2.8):overview?new T.Vector3(0,0,0):new T.Vector3(p.x,p.y+2,p.z));clouds.forEach((g,i)=>{g.position.x=-100+((now*.001+i*24)%200)});crowd(dt,avatar,lobbyIndex!==null);city.update(now,lobbyIndex!==null,moon.visible);renderer.render(scene,camera)}requestAnimationFrame(frame);map.classList.add('has3d');