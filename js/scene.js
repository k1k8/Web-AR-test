import * as THREE from 'three';
import {paintCard} from './cards.js';
export function createPresentation(anchor){const group=new THREE.Group();group.position.z=.075;group.visible=false;anchor.add(group);let dynamic=new THREE.Group();group.add(dynamic);let titleMesh,messageMesh,frame,videoMesh;const cardMeshes=new Map();let winning=false;const sparks=new THREE.Group();group.add(sparks);for(let i=0;i<20;i++){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.011+(i%3)*.004),new THREE.MeshBasicMaterial({color:i%2?0xffe5a5:0xd8a446}));sparks.add(m);}sparks.visible=false;
function plane(w,h,color,z){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,toneMapped:false}));m.position.z=z;return m;}
function textPlane(w,h,y,z){const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*h/w);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false}));mesh.position.set(0,y,z);mesh.userData={canvas,tex,last:''};group.add(mesh);return mesh;}
function text(mesh,value,size=60){if(mesh.userData.last===value)return;mesh.userData.last=value;const {canvas,tex}=mesh.userData;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#f6e1b3';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`bold ${size}px serif`;ctx.fillText(value,canvas.width/2,canvas.height/2,canvas.width-40);tex.needsUpdate=true;}
frame=plane(.96,.92,0xd8b36d,0);group.add(frame);group.add(plane(.94,.90,0x80251e,.003));const table=plane(.90,.70,0x281e18,.006);group.add(table);titleMesh=textPlane(.90,.09,.395,.012);messageMesh=textPlane(.89,.085,-.396,.012);
function dispose(obj){obj.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of (Array.isArray(o.material)?o.material:[o.material])){m.map?.dispose();m.dispose();}}});obj.removeFromParent();}
function clear(){for(const o of [...dynamic.children])dispose(o);cardMeshes.clear();videoMesh=null;group.visible=false;winning=false;frame.material.color.setHex(0xd8b36d);sparks.visible=false;}
function start(game){clear();table.material.color.setHex(game.id?0x293d31:0x281e18);group.visible=true;group.scale.setScalar(.92);sparks.visible=game.name==='遊戯を抽選中…';text(titleMesh,game.name);text(messageMesh,'遊戯を抽選中…',48);}
function setVideo(video){if(videoMesh)return;const tex=new THREE.VideoTexture(video);tex.colorSpace=THREE.SRGBColorSpace;const ratio=video.videoWidth/video.videoHeight||16/9;const w=Math.min(.85,.63*ratio),h=w/ratio;videoMesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));videoMesh.position.z=.018;dynamic.add(videoMesh);}
function updateCards(data){
 const wanted=new Set(data.cards.map(c=>c.key));for(const [key,mesh] of cardMeshes)if(!wanted.has(key)){dispose(mesh);cardMeshes.delete(key);}
 if(data.win!==winning){winning=data.win;frame.material.color.setHex(winning?0xffe39b:0xd8b36d);sparks.visible=winning;if(winning)for(let i=0;i<sparks.children.length;i++){const a=i*2.399;const m=sparks.children[i];m.position.set(Math.cos(a)*.43,Math.sin(a)*.33,.12);m.scale.setScalar(.6+i%3*.2);}}
 for(const c of data.cards){let mesh=cardMeshes.get(c.key);if(!mesh){
  const faceCanvas=document.createElement('canvas'),backCanvas=document.createElement('canvas');for(const canvas of [faceCanvas,backCanvas]){canvas.width=192;canvas.height=272;}
  const faceTex=new THREE.CanvasTexture(faceCanvas),backTex=new THREE.CanvasTexture(backCanvas);faceTex.colorSpace=backTex.colorSpace=THREE.SRGBColorSpace;paintCard(backCanvas.getContext('2d'),'',false,'');
  const edge=()=>new THREE.MeshBasicMaterial({color:0xd3b37b,toneMapped:false});
  const surface=map=>new THREE.MeshBasicMaterial({map,toneMapped:false,transparent:true,alphaTest:.25});
  mesh=new THREE.Mesh(new THREE.BoxGeometry(.19,.27,.008),[edge(),edge(),edge(),edge(),surface(faceTex),surface(backTex)]);mesh.userData={faceCanvas,faceTex,key:''};dynamic.add(mesh);cardMeshes.set(c.key,mesh);
 }
 const key=c.label+c.color;if(mesh.userData.key!==key){paintCard(mesh.userData.faceCanvas.getContext('2d'),c.label,true,c.color);mesh.userData.faceTex.needsUpdate=true;mesh.userData.key=key;}
 mesh.position.set(c.x,c.y,.055+(c.lift||0));mesh.rotation.set(0,c.turn,c.tilt||0);mesh.scale.setScalar(c.scale);
 }
}
return {start,clear,setVideo,updateCards,message:s=>text(messageMesh,s,45),animate:p=>{group.scale.setScalar(.92+.08*p);sparks.children.forEach((m,i)=>{const a=i*2.399+p*2.4,r=.12+.46*p;m.position.set(Math.cos(a)*r,Math.sin(a)*r*.9,.09+.025*Math.sin(i+p*8));m.scale.setScalar(.4+Math.sin(Math.PI*p)*1.2);m.rotation.z=a;});},dispose:()=>{clear();dispose(group);}};}
