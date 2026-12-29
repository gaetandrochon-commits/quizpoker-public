/* ===== MA VILLE : la 3D (chargée à l'ouverture de l'onglet Ville par table.js, en module) =====
   Lit l'état dans les globales de table.js : MVS (argent, ver, rec, vut), mvE() (terrains + lots), mvAchetables(), MV_* (carte, prix).
   Modèles : Kenney (CC0) dans monde/k/ du dépôt public. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.186.0/+esm';
import {GLTFLoader} from 'https://cdn.jsdelivr.net/npm/three@0.186.0/examples/jsm/loaders/GLTFLoader.js/+esm';
import {clone as skClone} from 'https://cdn.jsdelivr.net/npm/three@0.186.0/examples/jsm/utils/SkeletonUtils.js/+esm';
import {MapControls} from 'https://cdn.jsdelivr.net/npm/three@0.186.0/examples/jsm/controls/MapControls.js/+esm';
{
const BASE=(window.MV_BASE||(typeof PUB_BASE!=='undefined'?PUB_BASE:''))+'monde/k/';
const BIGC='ZJK4567890',casL=c=>c==='0'?10:c==='K'?9:+c;
const N=MV_N,HALF=N*4,H0=MV_N0*4,OF=MV_O,bio=mvBio,rnd=mvRnd;
const BH={N:[3.2,5],M:[1.3,2.2],F:[.35,.3],L:[.5,.5],C:[.2,0],V:[.2,0],P:[.22,.05],B:[.08,.04],H:[.2,0],D:[.4,.45],K:[1.6,1.4],I:[-2.5,0],A:[-2.5,0],E:[.5,.6],J:[.35,.35],G:[2.4,1.6],'~':[-2.5,.3]};
const nz=(x,z)=>(Math.sin(x*.37+z*.21)*Math.cos(z*.43-x*.17)+.5*Math.sin(x*.91+1.3)*Math.sin(z*.77+.4)+.25*Math.sin(x*1.9+z*2.3))/1.75;
const ss=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t)};
function field(x,z,k){const fx=(x+HALF)/8-.5,fz=(z+HALF)/8-.5,i0=Math.floor(fx),j0=Math.floor(fz),tx=ss(.38,.62,fx-i0),tz=ss(.38,.62,fz-j0),v=(i,j)=>BH[bio(i,j)][k];
 return(v(i0,j0)*(1-tx)+v(i0+1,j0)*tx)*(1-tz)+(v(i0,j0+1)*(1-tx)+v(i0+1,j0+1)*tx)*tz}
function H(x,z){const pi=Math.floor((x+HALF)/8),pj=Math.floor((z+HALF)/8),b=bio(pi,pj);let h=field(x,z,0)+field(x,z,1)*nz(x,z);
 if(b==='K')h=Math.round(h/.7)*.7;
 const cx=-HALF+pi*8+4,cz=-HALF+pj*8+4;
 const isl=(ci,cj,rr,top)=>{const r=Math.hypot(x-(-HALF+ci*8),z-(-HALF+cj*8));return r<rr?Math.max(h,Math.min(top,(rr-r)*1.6)-(top>2.5&&r<1.2?(1.2-r)*2:0)):h};
 if(b==='I')h=isl(10+OF,11+OF,7.5,4.2);
 if(b==='A'){const r=Math.hypot(x-cx,z-cz)/(1+.28*nz(x*1.3+pi,z*1.3+pj));if(r<3.9)h=Math.max(h,Math.min(1.25+.45*nz(x*2.1,z*2.1),(3.9-r)*1.1))}
 if(b==='E')h+=.6*Math.sin(x*.5+z*.2)+.3*Math.sin(z*.8);
 if(b==='L'){const r=Math.hypot(x-cx,z-cz);h=Math.min(h,-.6+r*.45)}
 if(b==='D')h+=.25*Math.sin(x*.9+z*.3);
 /* côte de plage moins rectangulaire (son ask 12:27) : le sable déborde par endroits dans la mer (échantillon décalé par un bruit lent) → anses et pointes ; ne retire jamais de terre */
 if(b==='~'||b==='B'){const X=x+4.5*nz(x*.17+3.1,z*.15-1.7),Z=z+4.5*nz(z*.16+5.3,x*.18+.9);const bw=bio(Math.floor((X+HALF)/8),Math.floor((Z+HALF)/8));if(bw==='B'||(b==='~'&&'PCVHFJD'.includes(bw))){const h2=Math.min(.1,field(X,Z,0)+field(X,Z,1)*nz(X,Z));if(h2>h)h=h2}}
 return h}
const C=h=>new THREE.Color(h);
/* transitions douces entre paysages (son ask 11:53 : plage / forêt / montagne trop nettes) : près d'une frontière, couleur = moyenne de points voisins décalés par un bruit → bord irrégulier et fondu */
function tcolDoux(x,z,h){const bo=b=>bio(Math.floor((b[0]+HALF)/8),Math.floor((b[1]+HALF)/8)),b0=bo([x,z]),D=2.2;let diff=false;for(const [dx,dz] of [[D,0],[-D,0],[0,D],[0,-D]]){const b=bo([x+dx,z+dz]);if(b!==b0&&b!=='~'){diff=true;break}}
 if(!diff||h<.15)return tcol(x,z,h);const c=new THREE.Color(0,0,0);let n=0;const j=nz(x*1.7,z*1.7)*1.1;for(const dx of [-D,0,D])for(const dz of [-D,0,D]){const t=tcol(x+dx*.8+j,z+dz*.8-j,h);c.r+=t.r;c.g+=t.g;c.b+=t.b;n++}c.r/=n;c.g/=n;c.b/=n;return c}
function tcol(x,z,h){const pi=Math.floor((x+HALF)/8),pj=Math.floor((z+HALF)/8),b=bio(pi,pj);
 if(b==='L'&&h<-.15)return C(0x3a8fae);if(h<-.7)return C(0x2f7b96);if(h<-.03)return C(0x4fb8c4);if(h<.12&&'B~AI'.includes(b))return C(0xd4c08e);
 if(b==='N'||b==='M'){if(h>4.6)return C(0xf3f6f9);if(h>2.6)return C(0x8e9196);return C(b==='N'?0x6f9a5a:0x7aa65a)}
 if(b==='K'){const k=Math.round(h/.7)%3;return C([0xc4673a,0xdb8b53,0xb0532f][Math.abs(k)])}
 if(b==='G')return C(h>3.4?0xffffff:h>1.6?0xdfeaf2:0xb9d3e3);if(b==='E')return C(h>.9?0xf0cf8a:0xe2bb72);if(b==='J'&&h>.16)return C(0x2f7a3a);
 if(b==='D')return C(0xe6c785);if(b==='I')return C(h>3.2?0x5b4038:h>.5?0x6e7a52:0xead9a6);if(b==='A')return C(h>.45?0x5fb04f:0xf0e0b0);
 if(b==='B'||h<.16)return C(0xead9a6);if(b==='C'||b==='H')return C(0x9fae8e);if(b==='F')return C(0x5e9a4a);if(b==='P')return C(0x8fbf5a);return C(0x84b956)}
const M=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,flatShading:true,roughness:.8},o));
const mesh=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o};
function palm(x=0,z=0){const g=new THREE.Group();const t=mesh(new THREE.CylinderGeometry(.06,.1,1.6,6),M(0x8b6a43),0,.8,0);t.rotation.z=.15;g.add(t);for(let k=0;k<5;k++){const l=mesh(new THREE.BoxGeometry(.9,.04,.25),M(0x4f9a3a),0,1.6,0);l.rotation.y=k*1.256;l.rotation.z=-.35;l.translateX(.4);g.add(l)}g.position.set(x,0,z);return g}
const G={
 enseigne(txt,w,h,fs,col){const cv=document.createElement('canvas');cv.width=512;cv.height=Math.round(512*h/w);const x=cv.getContext('2d');x.fillStyle='#14080c';x.fillRect(0,0,cv.width,cv.height);x.strokeStyle=col;x.lineWidth=8;x.strokeRect(6,6,cv.width-12,cv.height-12);
  x.font='bold '+fs+'px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=col;x.shadowColor=col;x.shadowBlur=16;x.fillText(txt,256,cv.height/2+4);const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
  const nm=new THREE.MeshStandardMaterial({map:tx,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.6});return[mesh(new THREE.BoxGeometry(w,h,.06),nm),nm]},
 tripot(){const g=G.cabane();g.scale.setScalar(1.15);const [sg,nm]=G.enseigne('POKER',.9,.28,120,'#7dff9a');sg.position.set(0,.95,.55);g.add(sg);g.add(mesh(new THREE.CylinderGeometry(.28,.28,.05,12),M(0x1f7a3d),.85,.4,.5));g.add(mesh(new THREE.CylinderGeometry(.05,.05,.38,6),M(0x5a3820),.85,.2,.5));g.userData.neon=nm;return g},
 salle(){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(1.8,1.15,1.5),M(0x6e1628),0,.58,0));g.add(mesh(new THREE.BoxGeometry(1.88,.1,1.58),M(0xd9a93a,{metalness:.8,roughness:.3}),0,1.18,0));
  for(let k=0;k<3;k++)g.add(mesh(new THREE.BoxGeometry(.32,.4,.02),M(0x2a3f66,{emissive:0xffc860,emissiveIntensity:.3}),-.55+k*.55,.55,.76));g.add(mesh(new THREE.BoxGeometry(.5,.08,.5),M(0xb3122e),0,.04,1));
  const [sg,nm]=G.enseigne('POKER ROOM',1.5,.34,80,'#ff5a7a');sg.position.set(0,1.42,.6);g.add(sg);g.userData.neon=nm;return g},
 casino(L=9){const T=L<=4?3:L<=6?4:5,g=new THREE.Group(),GOLD=M(0xd9a93a,{metalness:.85,roughness:.25}),CR=M(0xf4ead2),WH=M(0xffffff),RED=M(0xb3122e);
  g.add(mesh(new THREE.BoxGeometry(6.6,.12,6.6),M(0xe3dccd),0,.06,0));g.add(mesh(new THREE.BoxGeometry(6.7,.05,.25),GOLD,0,.13,3.25));
  g.add(mesh(new THREE.BoxGeometry(4.6,1.7,2.6),CR,0,.97,-1.3));g.add(mesh(new THREE.BoxGeometry(4.75,.14,2.75),GOLD,0,1.85,-1.3));g.add(mesh(new THREE.BoxGeometry(4.75,.1,2.75),GOLD,0,.2,-1.3));
  for(let k=0;k<7;k++)for(const y of [.65,1.35])g.add(mesh(new THREE.BoxGeometry(.32,.42,.02),M(0x2a3f66,{emissive:0xffc860,emissiveIntensity:0}),-1.8+k*.6,y,-.01));
  if(T>=4)for(const x of [-2.7,2.7]){g.add(mesh(new THREE.CylinderGeometry(.62,.7,2.9,10),CR,x,1.55,-1.3));g.add(mesh(new THREE.CylinderGeometry(.68,.68,.12,10),GOLD,x,3.02,-1.3));const d=mesh(new THREE.SphereGeometry(.6,12,8,0,Math.PI*2,0,Math.PI/2),GOLD,x,3.05,-1.3);g.add(d);g.add(mesh(new THREE.ConeGeometry(.08,.5,6),GOLD,x,3.85,-1.3))}
  if(T>=5){g.add(mesh(new THREE.CylinderGeometry(1.15,1.2,.6,16),CR,0,2.2,-1.3));const dm=mesh(new THREE.SphereGeometry(1.15,18,10,0,Math.PI*2,0,Math.PI/2),GOLD,0,2.48,-1.3);g.add(dm);
  {const sh=new THREE.Shape();sh.moveTo(0,.55);sh.bezierCurveTo(.15,.3,.45,.15,.45,-.08);sh.bezierCurveTo(.45,-.3,.2,-.38,.05,-.22);sh.lineTo(.15,-.5);sh.lineTo(-.15,-.5);sh.lineTo(-.05,-.22);sh.bezierCurveTo(-.2,-.38,-.45,-.3,-.45,-.08);sh.bezierCurveTo(-.45,.15,-.15,.3,0,.55);
   const sp=mesh(new THREE.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:false}),M(0x1b1b22,{metalness:.5,roughness:.3}),0,4.15,-1.36);g.add(sp);g.userData.rot={isObject3D:false};g.userData.spade=sp}}
  for(let k=0;k<6;k++)g.add(mesh(new THREE.CylinderGeometry(.09,.09,1.4,8),WH,-1.5+k*.6,.82,.15));g.add(mesh(new THREE.BoxGeometry(3.7,.22,.5),CR,0,1.6,.1));
  {const cv=document.createElement('canvas');cv.width=512;cv.height=128;const x=cv.getContext('2d');x.fillStyle='#14080c';x.fillRect(0,0,512,128);x.strokeStyle='#f2c14e';x.lineWidth=8;x.strokeRect(6,6,500,116);
   x.font='bold 84px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#ffd86b';x.shadowColor='#ff3355';x.shadowBlur=18;x.fillText(T>=5?'♠ CASINO ♥':'CASINO',256,68);
   const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;const nm=new THREE.MeshStandardMaterial({map:tx,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.6});const sg=mesh(new THREE.BoxGeometry(2.6,.65,.08),nm,0,2.05,.2);g.add(sg);g.userData.neon=nm}
  g.add(mesh(new THREE.BoxGeometry(.9,.02,2.9),RED,0,.13,1.6));
  g.add(mesh(new THREE.CylinderGeometry(.95,1.05,.3,18),M(0xd8d2c4),0,.27,2.05));const wa=mesh(new THREE.CylinderGeometry(.85,.85,.05,18),M(0x45b8e0,{roughness:.1,metalness:.2}),0,.4,2.05);g.add(wa);
  g.add(mesh(new THREE.CylinderGeometry(.12,.18,.6,8),CR,0,.65,2.05));g.add(mesh(new THREE.SphereGeometry(.2,10,8),GOLD,0,1.0,2.05));
  if(T>=4)for(const [x,z,c] of [[2.2,2.2,0xb3122e],[2.45,2.0,0x1b1b22],[-2.3,2.1,0x2a6fd6],[-2.05,2.35,0xb3122e]])for(let k=0;k<5;k++){const ch=mesh(new THREE.CylinderGeometry(.2,.2,.07,14),M(c),x,.16+k*.075,z);g.add(ch);g.add(mesh(new THREE.CylinderGeometry(.205,.205,.02,14),WH,x,.16+k*.075,z))}
  for(const [x,z] of (T>=4?[[-3,3],[3,3],[-3,-0.1],[3,-0.1],[-1.2,3],[1.2,3]]:[[-3,3],[3,3]])){const pm=palm(x,z);pm.position.y=.12;pm.scale.setScalar(.9);g.add(pm)}
  for(const x of [-2,-1,1,2])g.add(mesh(new THREE.CylinderGeometry(.03,.03,.9,6),M(0x2b2f36),x,.57,2.9));
  {const nt=L===6?1:L===8||L===9?2:L>=10?4:0,hh=L>=10?8.5:L===9?7:5.5;if(nt){const cv=document.createElement('canvas');cv.width=64;cv.height=256;const x=cv.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,64,256);const e=document.createElement('canvas');e.width=64;e.height=256;const y=e.getContext('2d');y.fillStyle='#000';y.fillRect(0,0,64,256);
   for(let r=0;r<16;r++)for(let q=0;q<4;q++){x.fillStyle='#35507a';x.fillRect(5+q*15,6+r*15.5,9,10);if((r*7+q*3)%5<3){y.fillStyle='#ffd27a';y.fillRect(5+q*15,6+r*15.5,9,10)}}
   const tx=new THREE.CanvasTexture(cv),te=new THREE.CanvasTexture(e);tx.colorSpace=te.colorSpace=THREE.SRGBColorSpace;const wm=new THREE.MeshStandardMaterial({color:0xf4ead2,map:tx,emissive:0xffffff,emissiveMap:te,emissiveIntensity:0,roughness:.6});g.userData.win=wm;
   const pos=nt===1?[[0,-3.1]]:nt===2?[[-2.2,-3.05],[2.2,-3.05]]:[[-2.6,-3.05],[2.6,-3.05],[-.9,-3.15],[.9,-3.15]];
   pos.forEach(([px,pz],i)=>{const h=hh+(nt===4&&i>1?1.5:0),tw=mesh(new THREE.BoxGeometry(1.3,h,1),[CR,CR,GOLD,CR,wm,wm],px,h/2+.12,pz);g.add(tw);g.add(mesh(new THREE.BoxGeometry(1.45,.18,1.15),GOLD,px,h+.2,pz));if(L>=9)g.add(mesh(new THREE.ConeGeometry(.12,.8,6),GOLD,px,h+.7,pz))})}}
  if(L<=5)g.scale.setScalar(L<=4?.72:.88);return g},
 vente(txt){const g=new THREE.Group(),W=M(0x8a5a36);for(const x of [-.55,.55])g.add(mesh(new THREE.CylinderGeometry(.05,.06,1.5,6),W,x,.75,0));
  const cv=document.createElement('canvas');cv.width=256;cv.height=160;const c=cv.getContext('2d');c.fillStyle='#fbf7ee';c.fillRect(0,0,256,160);c.fillStyle='#c8302c';c.fillRect(0,0,256,70);c.strokeStyle='#5a3820';c.lineWidth=8;c.strokeRect(4,4,248,152);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.font='900 38px system-ui,Arial';c.fillText('À VENDRE',128,38);c.fillStyle='#1b2433';c.font='800 '+(txt.length>8?34:42)+'px system-ui,Arial';c.fillText(txt,128,114);
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;const fm=new THREE.MeshStandardMaterial({map:tx,roughness:.8});
  g.add(mesh(new THREE.BoxGeometry(1.6,1,.06),[W,W,W,W,fm,W],0,1.25,.06));g.scale.setScalar(1.25);return g},
 groupe(){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(1.5,.08,.9),M(0x4a4f57),0,.04,0));
  g.add(mesh(new THREE.BoxGeometry(1.3,.62,.78),M(0xe0a62a,{roughness:.5}),0,.39,0));
  for(const x of [-.45,-.3,-.15])g.add(mesh(new THREE.BoxGeometry(.06,.4,.02),M(0x2b2f36),x,.42,.4));
  g.add(mesh(new THREE.BoxGeometry(.3,.22,.02),M(0x1d2a38),.35,.48,.4));g.add(mesh(new THREE.BoxGeometry(.05,.05,.02),M(0x5bd35b,{emissive:0x3fbf3f,emissiveIntensity:1.2}),.28,.53,.415));
  const ex=mesh(new THREE.CylinderGeometry(.045,.045,.45,8),M(0x6b6f76,{metalness:.6,roughness:.4}),.45,.9,-.2);g.add(ex);g.add(mesh(new THREE.CylinderGeometry(.06,.045,.06,8),M(0x3a3d42),.45,1.13,-.2));
  g.add(mesh(new THREE.CylinderGeometry(.18,.18,.7,10),M(0xb8322a),-.95,.27,0).rotateX(Math.PI/2));
  return g},
 eolienne(){const g=new THREE.Group(),w=G.eol();w.scale.setScalar(1.05);g.add(w);g.add(mesh(new THREE.CylinderGeometry(.5,.55,.08,10),M(0x9aa3ad),0,.04,0));g.userData.rot=w.userData.rot;return g},
 serres(){const g=new THREE.Group(),V=M(0xbfe6f2,{transparent:true,opacity:.55,roughness:.1,metalness:.1}),F=M(0xf2f2f2);g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0x7a5a3a),0,.025,0));
  for(const z of [-.5,.5]){const b=mesh(new THREE.BoxGeometry(1.7,.42,.7),V,0,.26,z);g.add(b);const r=mesh(new THREE.CylinderGeometry(.35,.35,1.7,4,1,false,0,Math.PI),V,0,.47,z);r.rotation.z=Math.PI/2;r.rotation.x=Math.PI/2;g.add(r);
   for(const x of [-.85,-.42,0,.42,.85])g.add(mesh(new THREE.BoxGeometry(.03,.8,.72),F,x,.42,z));for(let k=0;k<6;k++)g.add(mesh(new THREE.BoxGeometry(.18,.12,.5),M(0x3f9a3a),-.72+k*.29,.1,z))}return g},
 centrale(){const g=new THREE.Group(),C=M(0xd8d6d0),pts=[];for(let i=0;i<=10;i++){const y=i/10*2.6,r=.62-.28*Math.sin(i/10*Math.PI*.85);pts.push(new THREE.Vector2(r,y))}const lg=new THREE.LatheGeometry(pts,16);
  g.add(mesh(new THREE.BoxGeometry(1.95,.06,1.95),M(0x8f949a),0,.03,0));for(const [x,z] of [[-.45,-.3],[.5,.2]]){const t=mesh(lg,C,x,.06,z);g.add(t);for(let k=0;k<3;k++){const s=mesh(new THREE.IcosahedronGeometry(.32+k*.08,0),M(0xffffff,{transparent:true,opacity:.75-k*.15,roughness:1}),x+k*.12,2.85+k*.35,z);g.add(s)}}
  g.add(mesh(new THREE.BoxGeometry(.7,.5,.5),M(0x6f7a85),.15,.3,.7));return g},
 solaire(){const g=new THREE.Group(),P=M(0x1d3557,{metalness:.4,roughness:.25}),F=M(0xc9ced6);g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0x9cc15a),0,.025,0));
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){const x=-.6+i*.6,z=-.4+j*.8;const pn=new THREE.Group();pn.add(mesh(new THREE.BoxGeometry(.52,.03,.62),P,0,0,0));pn.add(mesh(new THREE.BoxGeometry(.56,.02,.66),F,0,-.02,0));pn.rotation.x=-.5;pn.position.set(x,.38,z);g.add(pn);g.add(mesh(new THREE.CylinderGeometry(.025,.025,.36,5),F,x,.18,z+.12))}return g},
 statue(){const g=new THREE.Group(),S=M(0xd8d3c8),B=M(0xb08a3e,{metalness:.7,roughness:.35}),W=M(0xffffff);g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0x9cc15a),0,.025,0));g.add(mesh(new THREE.CylinderGeometry(.9,.95,.08,20),S,0,.09,0));
  g.add(mesh(new THREE.BoxGeometry(.7,.6,.7),S,0,.43,0));g.add(mesh(new THREE.BoxGeometry(.78,.06,.78),S,0,.76,0));
  g.add(mesh(new THREE.CylinderGeometry(.1,.12,.5,8),B,-.08,1.05,0));g.add(mesh(new THREE.CylinderGeometry(.1,.12,.5,8),B,.08,1.05,0));g.add(mesh(new THREE.CylinderGeometry(.2,.17,.62,10),B,0,1.6,0));g.add(mesh(new THREE.SphereGeometry(.14,12,10),B,0,2.04,0));
  const ar=mesh(new THREE.CylinderGeometry(.05,.05,.5,6),B,.28,1.85,.05);ar.rotation.z=-1.1;g.add(ar);for(const [x,r] of [[.5,-.2],[.56,.15]]){const c=mesh(new THREE.BoxGeometry(.16,.22,.015),W,x,2.06,.06);c.rotation.z=r;g.add(c)}
  const ar2=mesh(new THREE.CylinderGeometry(.05,.05,.45,6),B,-.24,1.5,0);ar2.rotation.z=.25;g.add(ar2);
  for(const [x,z] of [[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]])g.add(mesh(new THREE.IcosahedronGeometry(.18,0),M(0x3e8f3a),x,.2,z));return g},
 jeton(){const g=new THREE.Group(),R=M(0xc8203c,{roughness:.4}),W=M(0xffffff);g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0xd9d2c3),0,.025,0));g.add(mesh(new THREE.BoxGeometry(1.1,.25,.5),M(0x2b2f36),0,.17,0));
  const c=new THREE.Group();c.position.set(0,1.15,0);{const d=mesh(new THREE.CylinderGeometry(.85,.85,.18,32),R,0,0,0);d.rotation.x=Math.PI/2;c.add(d)}
  for(let k=0;k<8;k++){const a=k/8*Math.PI*2,b=mesh(new THREE.BoxGeometry(.28,.2,.19),W,Math.cos(a)*.72,Math.sin(a)*.72,0);b.rotation.z=a;c.add(b)}
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.5,.035,6,32),W);c.add(ring);const sp=mesh(new THREE.CylinderGeometry(.28,.28,.2,24),W,0,0,0);sp.rotation.x=Math.PI/2;c.add(sp);
  g.add(c);g.userData.rot=c;return g},
 asgeant(){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0xd9d2c3),0,.025,0));g.add(mesh(new THREE.BoxGeometry(1.3,.3,.6),M(0x2b2f36),0,.18,0));
  const cv=document.createElement('canvas');cv.width=200;cv.height=280;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,200,280);x.strokeStyle='#c9a44a';x.lineWidth=8;x.strokeRect(6,6,188,268);x.fillStyle='#111';x.font='bold 44px Georgia';x.fillText('A',18,54);x.font='150px Georgia';x.textAlign='center';x.textBaseline='middle';x.fillText('♠',100,150);
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;const F=new THREE.MeshStandardMaterial({map:tx,roughness:.5}),E=M(0xf4f0e6);const cd=mesh(new THREE.BoxGeometry(1.1,1.55,.06),[E,E,E,E,F,F],0,1.15,0);cd.rotation.x=-.12;g.add(cd);return g},
 fontaine(){const g=new THREE.Group(),S=M(0xd8d3c8);g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0x9cc15a),0,.025,0));g.add(mesh(new THREE.CylinderGeometry(.85,.9,.25,20),S,0,.15,0));g.add(mesh(new THREE.CylinderGeometry(.75,.75,.05,20),M(0x45b8e0,{roughness:.1}),0,.27,0));
  g.add(mesh(new THREE.CylinderGeometry(.08,.12,.6,8),S,0,.55,0));g.add(mesh(new THREE.CylinderGeometry(.35,.2,.12,14),S,0,.85,0));g.add(mesh(new THREE.SphereGeometry(.12,10,8),M(0x8fd6f0,{transparent:true,opacity:.8}),0,.98,0));return g},
 jardin(){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0x6fbf4e),0,.025,0));const C=[0xe84a5f,0xf2b84b,0xffffff,0x9b59b6,0xff8ac0];
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){if((i===1||i===2)&&(j===1||j===2))continue;g.add(mesh(new THREE.IcosahedronGeometry(.13,0),M(C[(i*3+j)%5]),-.66+i*.44,.13,-.66+j*.44))}
  g.add(mesh(new THREE.BoxGeometry(.5,.08,.16),M(0x8a5a36),0,.12,0));return g},
 manoir(){const g=new THREE.Group(),W=M(0xf5f1e8),R=M(0x3b4552),GO=M(0xd9a93a,{metalness:.7,roughness:.3});g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0x6fbf4e),0,.025,0));
  g.add(mesh(new THREE.BoxGeometry(1.5,.9,.8),W,0,.5,-.3));const rf=mesh(new THREE.ConeGeometry(1.05,.45,4),R,0,1.17,-.3);rf.rotation.y=Math.PI/4;rf.scale.set(1,1,.6);g.add(rf);
  for(const x of [-.45,-.15,.15,.45])g.add(mesh(new THREE.CylinderGeometry(.04,.04,.85,8),W,x,.47,.15));g.add(mesh(new THREE.BoxGeometry(1.1,.06,.2),W,0,.92,.15));
  for(let k=0;k<4;k++)for(const y of [.35,.7])g.add(mesh(new THREE.BoxGeometry(.16,.18,.02),M(0x2a3f66,{emissive:0xffc860,emissiveIntensity:0}),-.5+k*.33,y,.11));
  g.add(mesh(new THREE.BoxGeometry(.8,.03,.4),M(0x45b8e0,{roughness:.1}),.4,.06,.65));g.add(mesh(new THREE.SphereGeometry(.07,8,6),GO,0,1.42,-.3));return g},
 residence(){const g=new THREE.Group(),Gl=M(0x7fb3d5,{metalness:.6,roughness:.15}),W=M(0xf4f4f4),GO=M(0xd9a93a,{metalness:.8,roughness:.25});g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0xd9d2c3),0,.025,0));
  g.add(mesh(new THREE.BoxGeometry(1.2,4.6,1.2),Gl,0,2.35,0));for(let k=1;k<11;k++)g.add(mesh(new THREE.BoxGeometry(1.32,.05,1.32),W,0,k*.42,0));g.add(mesh(new THREE.BoxGeometry(1.3,.12,1.3),GO,0,4.7,0));g.add(mesh(new THREE.CylinderGeometry(.03,.03,.7,6),GO,.3,5.1,.3));
  g.add(mesh(new THREE.BoxGeometry(.6,.03,.3),M(0x45b8e0,{roughness:.1}),.5,.06,.8));return g},
 hotel(){const g=new THREE.Group(),W=M(0xf2ede4),GO=M(0xd9a93a,{metalness:.8,roughness:.25});g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0xd9d2c3),0,.025,0));
  g.add(mesh(new THREE.BoxGeometry(1.7,3.4,.9),W,0,1.75,-.4));for(let r=0;r<8;r++)for(let k=0;k<6;k++)g.add(mesh(new THREE.BoxGeometry(.18,.22,.02),M(0x2a3f66,{emissive:0xffc860,emissiveIntensity:0}),-.65+k*.26,.5+r*.38,.06));
  const [sg,nm]=G.enseigne('HÔTEL ★★★★★',1.6,.3,70,'#f2c14e');sg.position.set(0,3.25,.08);g.add(sg);g.userData.neon=nm;g.add(mesh(new THREE.BoxGeometry(1,.03,.5),M(0x45b8e0,{roughness:.1}),0,.06,.6));g.add(mesh(new THREE.BoxGeometry(1.8,.08,1),GO,0,3.5,-.4));return g},
 resto(){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0xcfc6b5),0,.025,0));g.add(mesh(new THREE.BoxGeometry(1.2,.7,.8),M(0x2b2f36),0,.4,-.45));g.add(mesh(new THREE.BoxGeometry(1.3,.08,.9),M(0xd9a93a,{metalness:.7,roughness:.3}),0,.79,-.45));
  const [sg,nm]=G.enseigne('RESTAURANT',1,.22,70,'#ffffff');sg.position.set(0,.62,-.04);g.add(sg);g.userData.neon=nm;
  for(const [x,z] of [[-.55,.35],[0,.55],[.55,.35]]){g.add(mesh(new THREE.CylinderGeometry(.18,.18,.03,12),M(0xffffff),x,.32,z));g.add(mesh(new THREE.CylinderGeometry(.02,.02,.6,6),M(0x8a8a8a),x,.32,z));g.add(mesh(new THREE.ConeGeometry(.32,.18,10),M(0xb3122e),x,.66,z))}return g},
 golf(){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0x5fb346),0,.025,0));const gr=mesh(new THREE.CylinderGeometry(.6,.6,.03,20),M(0x7ed957),-.2,.06,-.2);gr.scale.set(1.2,1,.9);g.add(gr);
  g.add(mesh(new THREE.CylinderGeometry(.3,.3,.02,14),M(0xe8d9a8),.5,.055,.45));g.add(mesh(new THREE.CylinderGeometry(.015,.015,.6,6),M(0xffffff),-.2,.36,-.2));const f=mesh(new THREE.BoxGeometry(.2,.12,.01),M(0xe8283c),-.1,.6,-.2);g.add(f);
  g.add(mesh(new THREE.BoxGeometry(.3,.2,.2),M(0xffffff),.6,.15,-.6));return g},
 plage(){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0xf0dca0),0,.025,0));g.add(mesh(new THREE.BoxGeometry(1,.04,.6),M(0x3cc0e6,{roughness:.1}),0,.06,-.4));
  for(const x of [-.6,-.2,.2,.6]){g.add(mesh(new THREE.BoxGeometry(.18,.04,.4),M(0xffffff),x,.1,.45));g.add(mesh(new THREE.CylinderGeometry(.015,.015,.5,6),M(0x8a5a36),x,.3,.75));g.add(mesh(new THREE.ConeGeometry(.22,.12,8),M(x<0?0xf2b84b:0x2a6fd6),x,.58,.75))}
  g.add(mesh(new THREE.BoxGeometry(.5,.35,.3),M(0xffffff),.6,.2,-.6));return g},
 marina(){const g=new THREE.Group(),Wd=M(0x9b7148);g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0x2f9fc8,{roughness:.2}),0,.02,0));g.add(mesh(new THREE.BoxGeometry(1.9,.06,.2),Wd,0,.1,-.85));
  for(const x of [-.6,0,.6]){g.add(mesh(new THREE.BoxGeometry(.1,.06,1.2),Wd,x,.1,-.2));for(const sd of [-1,1]){const b=new THREE.Group();b.add(mesh(new THREE.BoxGeometry(.18,.1,.5),M(0xffffff),0,.08,0));b.add(mesh(new THREE.BoxGeometry(.12,.08,.22),M(0x2b2f36),0,.17,-.02));b.position.set(x+sd*.17,0,.05+(sd>0?.25:-.15));g.add(b)}}return g},
 heliport(){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(0xb8bcc2),0,.025,0));g.add(mesh(new THREE.BoxGeometry(1.3,1.2,1.3),M(0x3b4552),0,.62,0));
  const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');x.fillStyle='#2b2f36';x.fillRect(0,0,128,128);x.strokeStyle='#f2c14e';x.lineWidth=6;x.beginPath();x.arc(64,64,52,0,7);x.stroke();x.fillStyle='#fff';x.font='bold 70px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('H',64,68);
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;const pad=mesh(new THREE.CylinderGeometry(.75,.75,.06,24),[M(0x2b2f36),new THREE.MeshStandardMaterial({map:tx}),M(0x2b2f36)],0,1.25,0);g.add(pad);
  const h=new THREE.Group();h.add(mesh(new THREE.SphereGeometry(.18,10,8),M(0xd94f3d),0,0,0));h.add(mesh(new THREE.BoxGeometry(.06,.06,.45),M(0xd94f3d),0,.03,-.3));const r=new THREE.Group();r.add(mesh(new THREE.BoxGeometry(.9,.05,.015),M(0x222222)));r.add(mesh(new THREE.BoxGeometry(.05,.9,.015),M(0x222222)));r.rotation.x=-Math.PI/2;r.position.y=.2;h.add(r);h.position.set(.15,1.48,0);g.add(h);g.userData.rot=r;return g},
 sol(c){return mesh(new THREE.BoxGeometry(1.95,.05,1.95),M(c||0x9cc15a),0,.025,0)},
 toit(w,d,c,y){const r=mesh(new THREE.CylinderGeometry(.01,w*.75,.5,4,1),M(c),0,y+.25,0);r.rotation.y=Math.PI/4;r.scale.set(1,1,d/w);return r},
 bat(w,h,d,c,x=0,z=0){return mesh(new THREE.BoxGeometry(w,h,d),M(c),x,h/2+.05,z)},
 fen(g,w,h,d,n,rows,y0=.2){const F=M(0x2b4a6b,{roughness:.2});for(let r=0;r<rows;r++)for(let i=0;i<n;i++)g.add(mesh(new THREE.BoxGeometry(.13,.15,.02),F,-w/2+w*(i+.5)/n,y0+r*.3,d/2+.01))},
 marche(){const g=new THREE.Group();g.add(G.sol(0xd8cbb0));const C=[0xe84a5f,0xf2b84b,0x2f9e6a,0x3d7fd9];for(let i=0;i<4;i++){const x=-.5+(i%2)*1,z=-.45+Math.floor(i/2)*.9;g.add(mesh(new THREE.BoxGeometry(.7,.3,.4),M(0x8a5a3a),x,.2,z));const a=mesh(new THREE.BoxGeometry(.8,.04,.55),M(C[i]),x,.62,z);a.rotation.x=.25;g.add(a);for(const s of[-1,1])g.add(mesh(new THREE.BoxGeometry(.04,.6,.04),M(0x6b4a2a),x+s*.36,.35,z+.2))}return g},
 ecole(){const g=new THREE.Group();g.add(G.sol());g.add(G.bat(1.6,.7,.9,0xf0c75e,0,-.3));G.fen(g,1.6,.7,.3,5,2,.25);g.children.slice(-10).forEach(f=>f.position.z+=-.3);g.add(mesh(new THREE.BoxGeometry(1.7,.08,1),M(0xa8322d),0,.8,-.3));g.add(mesh(new THREE.BoxGeometry(.03,1.1,.03),M(0xdddddd),.75,.6,.6));g.add(mesh(new THREE.BoxGeometry(.3,.18,.02),M(0x3d7fd9),.6,1.05,.6));g.add(mesh(new THREE.BoxGeometry(.9,.02,.5),M(0xc2a07a),-.3,.06,.55));return g},
 caserne(){const g=new THREE.Group();g.add(G.sol(0xb8bcc2));g.add(G.bat(1.6,.8,1.2,0xc0392b,0,-.2));for(const x of[-.45,.15])g.add(mesh(new THREE.BoxGeometry(.5,.55,.02),M(0xe8e8e8),x,.33,.41));g.add(G.bat(.35,1.3,.35,0xa8322d,.6,-.4));g.add(mesh(new THREE.BoxGeometry(.6,.25,.3),M(0xe23b2e),-.45,.18,.7));return g},
 hopital(){const g=new THREE.Group();g.add(G.sol(0xb8bcc2));g.add(G.bat(1.7,1.2,1.1,0xf4f4f2,0,-.2));const F=M(0x6aa6c9,{roughness:.2});for(let r=0;r<3;r++)for(let i=0;i<6;i++)if(!(r===2&&(i===2||i===3)))g.add(mesh(new THREE.BoxGeometry(.14,.14,.02),F,-.72+i*.29,.3+r*.32,.36));const R=M(0xe0312b);g.add(mesh(new THREE.BoxGeometry(.4,.12,.03),R,0,.95,.37));g.add(mesh(new THREE.BoxGeometry(.12,.4,.03),R,0,.95,.37));g.add(mesh(new THREE.CylinderGeometry(.3,.3,.02,16),M(0x3b4552),.3,1.27,-.3));return g},
 mairie(){const g=new THREE.Group();g.add(G.sol(0xd8d3c8));g.add(G.bat(1.6,.9,1,0xefe6d2,0,-.3));for(let i=0;i<5;i++)g.add(mesh(new THREE.CylinderGeometry(.06,.06,.75,8),M(0xffffff),-.6+i*.3,.45,.3));g.add(mesh(new THREE.BoxGeometry(1.6,.1,.3),M(0xefe6d2),0,.88,.3));const t=mesh(new THREE.CylinderGeometry(.01,.95,.35,4,1),M(0x3b4552),0,1.15,-.15);t.rotation.y=Math.PI/4;t.scale.set(1,1,.6);g.add(t);g.add(G.bat(.35,.5,.35,0xefe6d2,0,-.3).translateY(.9));g.add(mesh(new THREE.CylinderGeometry(.12,.12,.03,16),M(0xffffff),0,1.25,-.11).rotateX(Math.PI/2));g.add(mesh(new THREE.BoxGeometry(.03,.9,.03),M(0xdddddd),.85,.5,.75));g.add(mesh(new THREE.BoxGeometry(.3,.18,.02),M(0x2a4fb0),.7,.88,.75));return g},
 gare(){const g=new THREE.Group();g.add(G.sol(0xb8bcc2));g.add(G.bat(1.7,.6,.7,0xd9c3a0,0,-.5));g.add(mesh(new THREE.BoxGeometry(1.8,.06,.9),M(0x7a4a3a),0,.7,-.45));g.add(G.bat(.4,.9,.4,0xd9c3a0,0,-.5));g.add(mesh(new THREE.CylinderGeometry(.12,.12,.03,16),M(0xffffff),0,.82,-.29).rotateX(Math.PI/2));for(const z of[.35,.65])g.add(mesh(new THREE.BoxGeometry(1.95,.03,.05),M(0x666666,{metalness:.6}),0,.07,z));g.add(mesh(new THREE.BoxGeometry(1.1,.35,.28),M(0x2a7fc0),-.2,.25,.5));return g},
 jeux(){const g=new THREE.Group();g.add(G.sol(0x8fc75a));g.add(mesh(new THREE.BoxGeometry(1.3,.03,1.2),M(0xe8c27a),0,.06,0));const R=M(0xe84a5f),Y=M(0xf2b84b),B=M(0x3d7fd9);g.add(mesh(new THREE.BoxGeometry(.3,.5,.3),R,-.35,.3,-.25));const s=mesh(new THREE.BoxGeometry(.2,.04,.7),Y,-.35,.3,.2);s.rotation.x=.6;g.add(s);for(const x of[.2,.6])g.add(mesh(new THREE.BoxGeometry(.04,.6,.04),B,x,.35,.2));g.add(mesh(new THREE.BoxGeometry(.5,.04,.04),B,.4,.65,.2));g.add(mesh(new THREE.BoxGeometry(.12,.03,.1),Y,.4,.3,.2));g.add(mesh(new THREE.CylinderGeometry(.18,.18,.08,12),R,.3,.1,-.35));return g},
 lampe(g,x,z,st,dir=1){const N=M(st===2?0xc9a24a:0x2b2f36,st===2?{metalness:.7,roughness:.3}:{}),L=M(0xfff2b0,{emissive:0xffd77a,emissiveIntensity:1.2}),h=st===0?.95:1.1;g.add(mesh(new THREE.CylinderGeometry(.025,.04,h,8),N,x,.05+h/2,z));g.add(mesh(new THREE.CylinderGeometry(.06,.07,.08,8),N,x,.09,z));
  const ax=x+dir*.18;g.add(mesh(new THREE.BoxGeometry(.2,.025,.025),N,x+dir*.09,.05+h-.02,z));const hd=new THREE.Group();hd.position.set(ax,.05+h-.07,z);
  if(st===0){hd.add(mesh(new THREE.ConeGeometry(.09,.07,8),N,0,.02,0));hd.add(mesh(new THREE.SphereGeometry(.045,8,6),L,0,-.02,0))}
  else{hd.add(mesh(new THREE.BoxGeometry(.1,.14,.1),L,0,-.02,0));hd.add(mesh(new THREE.ConeGeometry(.09,.08,4),N,0,.09,0).rotateY(Math.PI/4));for(const [a,b] of[[-.05,-.05],[.05,-.05],[-.05,.05],[.05,.05]])hd.add(mesh(new THREE.BoxGeometry(.012,.15,.012),N,a,-.02,b))}
  g.add(hd);const pool=new THREE.Mesh(new THREE.CircleGeometry(.32,20),new THREE.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.28,depthWrite:false}));pool.rotation.x=-Math.PI/2;pool.position.set(ax,.075,z);g.add(pool)},
 banc(g,x,z,ry=0){const W=M(0x8a5a3a),N=M(0x2b2f36),b=new THREE.Group();b.add(mesh(new THREE.BoxGeometry(.5,.04,.16),W,0,.2,0));b.add(mesh(new THREE.BoxGeometry(.5,.14,.035),W,0,.3,-.08));for(const a of[-.21,.21])b.add(mesh(new THREE.BoxGeometry(.03,.18,.16),N,a,.11,0));b.position.set(x,0,z);b.rotation.y=ry;g.add(b)},
 bancs(){const g=new THREE.Group();g.add(G.sol(0x8fc75a));g.add(mesh(new THREE.BoxGeometry(1.95,.02,.55),M(0xd8d3c8),0,.06,0));G.banc(g,-.45,.45,Math.PI);G.banc(g,.45,.45,Math.PI);G.lampe(g,-.8,-.4,0,1);G.lampe(g,.8,-.4,0,-1);G.lampe(g,0,.45,0,1);return g},
 allee(){const g=new THREE.Group();g.add(G.sol(0x8fc75a));g.add(mesh(new THREE.BoxGeometry(1.95,.02,.6),M(0xc9b48a),0,.06,0));for(const x of[-.75,-.25,.25,.75])g.add(mesh(new THREE.BoxGeometry(.4,.021,.04),M(0xb39c70),x,.07,0));G.banc(g,-.4,.5,Math.PI);G.banc(g,.4,.5,Math.PI);G.banc(g,0,-.5,0);for(const x of[-.8,.8]){G.lampe(g,x,-.45,1,x<0?1:-1);G.lampe(g,x,.45,1,x<0?1:-1)}const F=[0xe84a5f,0xf2b84b,0xffffff,0xff8ac0];for(let i=0;i<10;i++)g.add(mesh(new THREE.SphereGeometry(.05,6,5),M(F[i%4]),-.9+i*.2,.1,i%2?.82:-.82));return g},
 promenade(){const g=new THREE.Group();g.add(G.sol(0x7cc45a));g.add(mesh(new THREE.BoxGeometry(1.95,.025,.7),M(0xeae3d4),0,.06,0));g.add(mesh(new THREE.BoxGeometry(1.95,.026,.08),M(0xc9a24a,{metalness:.5}),0,.07,0));G.banc(g,-.45,.55,Math.PI);G.banc(g,.45,.55,Math.PI);G.banc(g,-.45,-.55,0);G.banc(g,.45,-.55,0);for(const x of[-.85,0,.85]){G.lampe(g,x,-.42,2,1);G.lampe(g,x,.42,2,-1)}for(const x of[-.85,.85])for(const z of[-.82,.82]){g.add(mesh(new THREE.CylinderGeometry(.09,.07,.14,8),M(0xeae3d4),x,.12,z));g.add(mesh(new THREE.SphereGeometry(.12,8,6),M(0x3f9e4a),x,.27,z))}return g},
 kiosque(){const g=new THREE.Group();g.add(G.sol(0x8fc75a));g.add(mesh(new THREE.CylinderGeometry(.75,.8,.15,8),M(0xd8d3c8),0,.1,0));for(let i=0;i<8;i++){const a=i*Math.PI/4;g.add(mesh(new THREE.CylinderGeometry(.03,.03,.6,6),M(0xffffff),Math.cos(a)*.65,.45,Math.sin(a)*.65))}g.add(mesh(new THREE.ConeGeometry(.85,.45,8),M(0x2f8f6a),0,.98,0));g.add(mesh(new THREE.SphereGeometry(.06,8,6),M(0xd9a93a,{metalness:.7}),0,1.24,0));return g},
 square(){const g=new THREE.Group();g.add(G.sol(0x7cc45a));g.add(mesh(new THREE.BoxGeometry(1.95,.02,.3),M(0xe0d2b0),0,.06,0));g.add(mesh(new THREE.BoxGeometry(.3,.02,1.95),M(0xe0d2b0),0,.06,0));for(const [x,z] of[[-.55,-.55],[.55,.55],[-.6,.5]]){g.add(mesh(new THREE.CylinderGeometry(.05,.06,.35,6),M(0x6b4a2a),x,.22,z));g.add(mesh(new THREE.SphereGeometry(.28,8,6),M(0x3f9e4a),x,.55,z))}g.add(mesh(new THREE.SphereGeometry(.18,8,6),M(0xe84a5f),.55,.15,-.55));return g},
 maisonnette(){const g=new THREE.Group();g.add(G.sol());g.add(G.bat(.8,.5,.7,0xf3e3c3));g.add(mesh(new THREE.BoxGeometry(.16,.3,.02),M(0x7a4a2a),0,.2,.36));for(const x of[-.25,.25])g.add(mesh(new THREE.BoxGeometry(.14,.14,.02),M(0x6aa6c9),x,.35,.36));const r=mesh(new THREE.ConeGeometry(.65,.45,4),M(0xb5523b),0,.78,0);r.rotation.y=Math.PI/4;r.scale.set(1,1,.9);g.add(r);g.add(mesh(new THREE.BoxGeometry(.6,.25,.04),M(0xffffff),0,.18,.75));return g},
 petitImm(){const g=new THREE.Group();g.add(G.sol(0xb8bcc2));g.add(G.bat(1.3,1.2,1,0xe8d7b8));const F=M(0x6aa6c9,{roughness:.2});for(let r=0;r<3;r++)for(let i=0;i<4;i++)g.add(mesh(new THREE.BoxGeometry(.16,.18,.02),F,-.45+i*.3,.3+r*.33,.51));g.add(mesh(new THREE.BoxGeometry(1.4,.06,1.1),M(0x8a5a3a),0,1.28,0));return g},
 centreCom(){const g=new THREE.Group();g.add(G.sol(0xb8bcc2));g.add(G.bat(1.8,.7,1.3,0xe9e4da,0,-.2));g.add(mesh(new THREE.BoxGeometry(1.8,.35,.02),M(0x6aa6c9,{roughness:.1,metalness:.3}),0,.3,.46));g.add(mesh(new THREE.BoxGeometry(.9,.25,.9),M(0x9fd0e6,{roughness:.1}),0,.88,-.2));for(const [x,c] of[[-.6,0xe84a5f],[0,0xf2b84b],[.6,0x3d7fd9]])g.add(mesh(new THREE.BoxGeometry(.45,.1,.03),M(c),x,.6,.47));g.add(mesh(new THREE.BoxGeometry(1.9,.02,.35),M(0x555a63),0,.06,.78));return g},
 lycee(){const g=new THREE.Group();g.add(G.sol());g.add(G.bat(1.8,1.05,.9,0xe8c27a,0,-.35));const F=M(0x2b4a6b,{roughness:.2});for(let r=0;r<3;r++)for(let i=0;i<6;i++)g.add(mesh(new THREE.BoxGeometry(.13,.15,.02),F,-.75+i*.3,.3+r*.3,.11));g.add(mesh(new THREE.BoxGeometry(1.9,.08,1),M(0x7a3a2a),0,1.14,-.35));g.add(mesh(new THREE.BoxGeometry(1.2,.02,.6),M(0xc96b4a),0,.06,.55));for(const x of[-.5,.5])g.add(mesh(new THREE.BoxGeometry(.03,.35,.03),M(0xffffff),x,.24,.55));g.add(mesh(new THREE.BoxGeometry(.03,1.3,.03),M(0xdddddd),.85,.7,.3));g.add(mesh(new THREE.BoxGeometry(.3,.18,.02),M(0x3d7fd9),.7,1.25,.3));return g},
 univ(){const g=new THREE.Group();g.add(G.sol(0x7cc45a));const S=M(0xefe6d2);g.add(G.bat(1.8,.9,.8,0xefe6d2,0,-.5));for(let i=0;i<6;i++)g.add(mesh(new THREE.CylinderGeometry(.06,.06,.8,8),M(0xffffff),-.75+i*.3,.45,-.02));g.add(mesh(new THREE.BoxGeometry(1.85,.12,.3),S,0,.92,-.05));const d=mesh(new THREE.SphereGeometry(.38,16,10,0,Math.PI*2,0,Math.PI/2),M(0x4f8f8a,{metalness:.4,roughness:.4}),0,1.0,-.5);g.add(d);g.add(mesh(new THREE.CylinderGeometry(.4,.4,.15,16),S,0,.98,-.5));g.add(mesh(new THREE.BoxGeometry(.04,.25,.04),M(0xd9a93a,{metalness:.7}),0,1.48,-.5));g.add(mesh(new THREE.BoxGeometry(.3,.02,1),M(0xe0d2b0),0,.06,.5));for(const x of[-.6,.6]){g.add(mesh(new THREE.CylinderGeometry(.05,.06,.3,6),M(0x6b4a2a),x,.2,.55));g.add(mesh(new THREE.SphereGeometry(.25,8,6),M(0x3f9e4a),x,.5,.55))}return g},
 caserne2(){const g=new THREE.Group();g.add(G.sol(0xb8bcc2));g.add(G.bat(1.8,1,1.2,0xa8322d,0,-.25));for(const x of[-.6,0,.6])g.add(mesh(new THREE.BoxGeometry(.48,.6,.02),M(0xe8e8e8),x,.36,.36));g.add(mesh(new THREE.BoxGeometry(1.85,.1,1.25),M(0xf0e6d6),0,1.08,-.25));g.add(G.bat(.4,1.7,.4,0x8f2a24,.7,-.65));g.add(mesh(new THREE.ConeGeometry(.32,.3,4),M(0x3b4552),.7,1.92,-.65).rotateY(Math.PI/4));for(const x of[-.6,.1])g.add(mesh(new THREE.BoxGeometry(.5,.28,.3),M(0xe23b2e),x,.19,.72));return g},
 caserne3(){const g=new THREE.Group();g.add(G.sol(0xb8bcc2));g.add(G.bat(1.85,.75,1.3,0xe23b2e,0,-.25));const V=M(0x9fd0e6,{roughness:.05,metalness:.3});g.add(mesh(new THREE.BoxGeometry(1.4,.9,1),V,-.15,1.25,-.35));g.add(mesh(new THREE.BoxGeometry(1.45,.05,1.05),M(0xffffff),-.15,1.72,-.35));for(const x of[-.65,-.05,.55])g.add(mesh(new THREE.BoxGeometry(.5,.5,.02),M(0xeeeeee,{metalness:.4}),x,.3,.41));g.add(mesh(new THREE.CylinderGeometry(.35,.35,.03,16),M(0x3b4552),-.15,1.76,-.35));g.add(mesh(new THREE.BoxGeometry(.25,.03,.06),M(0xffffff),-.15,1.79,-.35));g.add(G.bat(.3,2.1,.3,0xffffff,.75,-.7));g.add(mesh(new THREE.SphereGeometry(.1,8,6),M(0xff3b30,{emissive:0xff3b30,emissiveIntensity:.8}),.75,2.25,-.7));for(const x of[-.65,-.05,.55])g.add(mesh(new THREE.BoxGeometry(.45,.3,.3),M(0xe23b2e),x,.2,.75));return g},
 cabinet(){const g=new THREE.Group();g.add(G.sol());g.add(G.bat(1,.6,.8,0xf4f4f2,0,-.2));g.add(mesh(new THREE.BoxGeometry(1.1,.08,.9),M(0x5b8fb0),0,.69,-.2));const R=M(0x2fae6a);g.add(mesh(new THREE.BoxGeometry(.3,.1,.03),R,0,.48,.21));g.add(mesh(new THREE.BoxGeometry(.1,.3,.03),R,0,.48,.21));g.add(mesh(new THREE.BoxGeometry(.2,.3,.02),M(0x6aa6c9),0,.2,.21));g.add(mesh(new THREE.BoxGeometry(.6,.02,.5),M(0xd8d3c8),0,.06,.5));return g},
 grandHop(){const g=new THREE.Group();g.add(G.sol(0xb8bcc2));g.add(G.bat(1.8,.6,1.3,0xf4f4f2,0,-.2));const V=M(0x9fd0e6,{roughness:.05,metalness:.3});g.add(mesh(new THREE.BoxGeometry(1.1,1.6,.9),V,-.25,1.4,-.35));for(let r=0;r<5;r++)g.add(mesh(new THREE.BoxGeometry(1.12,.03,.92),M(0xffffff),-.25,.7+r*.32,-.35));const R=M(0xe0312b);g.add(mesh(new THREE.BoxGeometry(.45,.14,.03),R,-.25,1.85,.11));g.add(mesh(new THREE.BoxGeometry(.14,.45,.03),R,-.25,1.85,.11));g.add(mesh(new THREE.CylinderGeometry(.35,.35,.03,16),M(0x3b4552),-.25,2.22,-.35));g.add(mesh(new THREE.BoxGeometry(.5,.3,.3),M(0xffffff),.5,.2,.7));g.add(mesh(new THREE.BoxGeometry(.5,.06,.31),R,.5,.25,.7));return g},
 hotelVille(){const g=new THREE.Group();g.add(G.sol(0xd8d3c8));const S=M(0xefe6d2);g.add(G.bat(1.9,1,1,0xefe6d2,0,-.4));for(let i=0;i<7;i++)g.add(mesh(new THREE.CylinderGeometry(.055,.055,.85,8),M(0xffffff),-.81+i*.27,.48,.2));g.add(mesh(new THREE.BoxGeometry(1.9,.12,.35),S,0,.98,.17));const t=mesh(new THREE.ConeGeometry(.6,.3,4),S,0,1.2,.15);t.rotation.y=Math.PI/4;t.scale.set(1.6,1,.4);g.add(t);g.add(G.bat(.45,1.2,.45,0xefe6d2,0,-.4).translateY(1));g.add(mesh(new THREE.CylinderGeometry(.15,.15,.03,16),M(0xffffff),0,1.75,-.16).rotateX(Math.PI/2));g.add(mesh(new THREE.ConeGeometry(.33,.45,4),M(0x3b4552),0,2.5,-.4).rotateY(Math.PI/4));g.add(mesh(new THREE.SphereGeometry(.05,8,6),M(0xd9a93a,{metalness:.7}),0,2.75,-.4));for(const x of[-.85,.85]){g.add(mesh(new THREE.BoxGeometry(.03,1,.03),M(0xdddddd),x,.55,.8));g.add(mesh(new THREE.BoxGeometry(.3,.18,.02),M(0x2a4fb0),x-.15*Math.sign(x),.95,.8))}return g},
 villaPisc(){const g=new THREE.Group();g.add(G.sol(0x6fbf4e));const W=M(0xf7f5f0),V=M(0x9fd0e6,{roughness:.05,metalness:.3});g.add(G.bat(1.2,.45,.7,0xf7f5f0,-.25,-.45));g.add(G.bat(.8,.4,.6,0xf7f5f0,.2,-.5).translateY(.45));g.add(mesh(new THREE.BoxGeometry(1.1,.3,.02),V,-.25,.3,-.09));g.add(mesh(new THREE.BoxGeometry(.7,.25,.02),V,.2,.72,-.19));g.add(mesh(new THREE.BoxGeometry(1.3,.04,.8),M(0x3b4552),-.25,.5,-.45));g.add(mesh(new THREE.BoxGeometry(.9,.04,.7),M(0x3b4552),.2,.92,-.5));g.add(mesh(new THREE.BoxGeometry(1.7,.04,.75),M(0xe8dcc4),0,.07,.45));g.add(mesh(new THREE.BoxGeometry(1.2,.03,.5),M(0x2fb4e0,{roughness:.1}),-.1,.1,.45));for(const x of[.65,.8])g.add(mesh(new THREE.BoxGeometry(.1,.04,.3),W,x,.12,.45));g.add(mesh(new THREE.CylinderGeometry(.03,.04,.5,6),M(0x8a6a3a),.75,.35,.1));g.add(mesh(new THREE.ConeGeometry(.3,.12,6),M(0x3f9e4a),.75,.62,.1));return g},
 nightclub(){const g=new THREE.Group();g.add(G.sol(0x2b2f36));g.add(G.bat(1.7,.8,1.2,0x1b1b22,0,-.2));const N1=M(0xff3fa4,{emissive:0xff3fa4,emissiveIntensity:1}),N2=M(0x3fd0ff,{emissive:0x3fd0ff,emissiveIntensity:1});g.add(mesh(new THREE.BoxGeometry(1.72,.05,.02),N1,0,.75,.41));g.add(mesh(new THREE.BoxGeometry(1.72,.05,.02),N2,0,.12,.41));g.add(mesh(new THREE.BoxGeometry(.8,.25,.03),N1,0,.5,.42));g.add(mesh(new THREE.BoxGeometry(.3,.35,.02),M(0x000000),0,.22,.42));for(const x of[-.5,.5]){const b=mesh(new THREE.CylinderGeometry(.04,.04,.9,6),N2,x,1.2,-.2);b.rotation.z=x>0?-.4:.4;g.add(b)}g.add(mesh(new THREE.BoxGeometry(.9,.02,.12),M(0xd23c58),0,.06,.7));return g},
 spa(){const g=new THREE.Group();g.add(G.sol(0x7cc45a));g.add(G.bat(1.3,.55,.8,0xeee6d8,-.2,-.5));g.add(mesh(new THREE.BoxGeometry(1.45,.06,.95),M(0x8a6a4a),-.2,.62,-.5));g.add(mesh(new THREE.BoxGeometry(1.2,.25,.02),M(0x9fd0e6,{roughness:.05}),-.2,.3,-.09));g.add(mesh(new THREE.CylinderGeometry(.45,.45,.06,20),M(0xe8dcc4),.2,.08,.45));g.add(mesh(new THREE.CylinderGeometry(.38,.38,.04,20),M(0x5fd4e6,{roughness:.1}),.2,.11,.45));for(const [x,z] of[[-.7,.3],[-.7,.7],[.75,-.2]]){g.add(mesh(new THREE.CylinderGeometry(.03,.04,.55,6),M(0x8a6a3a),x,.3,z));g.add(mesh(new THREE.ConeGeometry(.28,.15,6),M(0x3f9e4a),x,.6,z))}return g},
 tourVerre(){const g=new THREE.Group();g.add(G.sol(0xb8bcc2));const V=M(0x5fa8d3,{roughness:.05,metalness:.6});const t=mesh(new THREE.CylinderGeometry(.6,.7,3.4,6),V,0,1.75,0);g.add(t);for(let i=1;i<12;i++)g.add(mesh(new THREE.CylinderGeometry(.62+.003*(12-i),.62+.003*(12-i),.03,6),M(0xe8eef4),0,.1+i*.28,0));g.add(mesh(new THREE.CylinderGeometry(.3,.5,.3,6),M(0xe8eef4),0,3.6,0));g.add(mesh(new THREE.CylinderGeometry(.02,.02,.6,6),M(0xdddddd),0,4,0));return g},
 tourTors(){const g=new THREE.Group();g.add(G.sol(0xb8bcc2));const V=M(0x9ec9e0,{roughness:.05,metalness:.5}),W=M(0xffffff);for(let i=0;i<16;i++){const s=1-i*.025,f=mesh(new THREE.BoxGeometry(1.1*s,.24,1.1*s),i%2?V:V,0,.17+i*.25,0);f.rotation.y=i*.09;g.add(f);const r=mesh(new THREE.BoxGeometry(1.14*s,.03,1.14*s),W,0,.3+i*.25,0);r.rotation.y=i*.09;g.add(r)}g.add(mesh(new THREE.ConeGeometry(.3,.6,4),M(0xd9a93a,{metalness:.8,roughness:.25}),0,4.4,0));return g},
 spectacle(){const g=new THREE.Group();g.add(G.sol(0xd8d3c8));const W=M(0xf2ede4),GO=M(0xd9a93a,{metalness:.8,roughness:.25});g.add(G.bat(1.8,.9,1.2,0xf2ede4,0,-.3));const d=mesh(new THREE.SphereGeometry(.6,16,10,0,Math.PI*2,0,Math.PI/2),GO,0,.95,-.35);d.scale.set(1.3,.7,1);g.add(d);for(let i=0;i<6;i++)g.add(mesh(new THREE.CylinderGeometry(.05,.05,.8,8),W,-.75+i*.3,.45,.35));g.add(mesh(new THREE.BoxGeometry(1.8,.1,.2),W,0,.9,.35));g.add(mesh(new THREE.BoxGeometry(1.2,.18,.02),M(0xd23c58,{emissive:0xd23c58,emissiveIntensity:.5}),0,.7,.31));g.add(mesh(new THREE.BoxGeometry(1.3,.02,.5),M(0xa8322d),0,.06,.7));return g},
 parking(L=2){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(5.6,.04,1.8),M(L>=2?0x4a4f5a:0x9b927f),0,.02,0));g.add(mesh(new THREE.BoxGeometry(.62,.07,1.8),M(0xcfc8bc),0,.035,0));for(const x of[-.31,.31])g.add(mesh(new THREE.BoxGeometry(.03,.075,1.8),M(0x9c958a),x,.037,0));for(let i=0;i<8;i++)g.add(mesh(new THREE.BoxGeometry(.04,.045,.8),M(0xffffff),-2.45+i*.7,.025,-.45));const C=[0xd94f3d,0xf2f2f2,0x2f6fb3,0xf2b84b,0x2b2f36];for(let i=0;i<5;i++){if(i===2||(L<2&&(i===0||i===4)))continue;const x=-2.1+i*1.4*.75+(i>2?.35:0),c=new THREE.Group();c.add(mesh(new THREE.BoxGeometry(.3,.14,.5),M(C[i],{roughness:.4}),0,.11,0));c.add(mesh(new THREE.BoxGeometry(.26,.12,.26),M(0x26323d,{roughness:.2}),0,.24,.02));c.position.set(x,0,-.45);g.add(c)}return g},
 jardinCas(L){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(5.6,.03,1.8),M(0x6fbf4e),0,.015,0));for(const x of[-2.2,-1.2,1.2,2.2]){g.add(mesh(new THREE.CylinderGeometry(.05,.06,.35,6),M(0x6b4a2a),x,.2,0));g.add(mesh(new THREE.SphereGeometry(.3,8,6),M(0x3f9e4a),x,.55,0))}if(L>=3){g.add(mesh(new THREE.CylinderGeometry(.45,.5,.15,16),M(0xd8d3c8),0,.08,0));g.add(mesh(new THREE.CylinderGeometry(.38,.38,.04,16),M(0x45b8e0,{roughness:.1}),0,.16,0));g.add(mesh(new THREE.CylinderGeometry(.05,.08,.4,8),M(0xd8d3c8),0,.3,0))}const F=[0xe84a5f,0xf2b84b,0xff8ac0,0xffffff];for(let i=0;i<10;i++)g.add(mesh(new THREE.SphereGeometry(.07,6,5),M(F[i%4]),-2.6+i*.55+(i>4?.3:0),.08,.7));return g},
 perso(sd){const g=new THREE.Group(),SK=[0xf1c9a5,0xd9a47c,0xa86f4c,0x6b4430][sd%4],SH=[0x2f6fb3,0xd94f3d,0xf2f2f2,0x3f9e4a,0x2b2f36,0xe0a33a,0x8e5bb5][(sd>>2)%7],PA=[0x26323d,0x3b4552,0x4a5f7a,0x6b5a45][(sd>>3)%4],HA=[0x2b1d14,0x5a3a22,0xc9a24a,0x1b1b1b][(sd>>1)%4];
  const leg=x=>{const p=new THREE.Group();p.position.set(x,.3,0);p.add(mesh(new THREE.BoxGeometry(.07,.3,.08),M(PA),0,-.15,0));p.add(mesh(new THREE.BoxGeometry(.075,.04,.12),M(0x1b1b1b),0,-.29,.02));g.add(p);return p};
  const arm=x=>{const p=new THREE.Group();p.position.set(x,.56,0);p.add(mesh(new THREE.BoxGeometry(.05,.24,.06),M(SH),0,-.11,0));p.add(mesh(new THREE.SphereGeometry(.03,6,5),M(SK),0,-.25,0));g.add(p);return p};
  const lL=leg(-.045),lR=leg(.045),aL=arm(-.13),aR=arm(.13);g.add(mesh(new THREE.BoxGeometry(.2,.28,.12),M(SH),0,.45,0));g.add(mesh(new THREE.CylinderGeometry(.03,.035,.05,6),M(SK),0,.61,0));
  g.add(mesh(new THREE.SphereGeometry(.075,10,8),M(SK),0,.69,0));const hr=mesh(new THREE.SphereGeometry(.08,10,6,0,Math.PI*2,0,Math.PI/2),M(HA),0,.7,-.008);g.add(hr);
  let ph=0;g.userData.marche=d=>{ph+=d*9;const s=Math.sin(ph)*.55;lL.rotation.x=s;lR.rotation.x=-s;aL.rotation.x=-s*.8;aR.rotation.x=s*.8};return g},
 club(){/* niveau 3 : vrai bâtiment plus luxueux que la salle (son ask 13:41 : aperçu identique aux Salles de poker) — 2 étages, colonnes dorées, marquise, tapis rouge */
  const g=new THREE.Group(),GOLD=M(0xd9a93a,{metalness:.85,roughness:.25}),NOIR=M(0x1b1d2a),CR=M(0xf1e6cf),VIT=M(0x2a3f66,{emissive:0xffc860,emissiveIntensity:.35});
  g.add(mesh(new THREE.BoxGeometry(2.5,1.1,1.9),NOIR,0,.55,0));g.add(mesh(new THREE.BoxGeometry(2.6,.1,2.0),GOLD,0,1.12,0));
  g.add(mesh(new THREE.BoxGeometry(2.1,.85,1.55),CR,0,1.6,-.1));g.add(mesh(new THREE.BoxGeometry(2.2,.09,1.65),GOLD,0,2.06,-.1));
  for(let k=0;k<5;k++){g.add(mesh(new THREE.BoxGeometry(.26,.42,.02),VIT,-.9+k*.45,.62,.96));g.add(mesh(new THREE.BoxGeometry(.24,.36,.02),VIT,-.8+k*.4,1.6,.68))}
  g.add(mesh(new THREE.BoxGeometry(1.1,.08,.75),GOLD,0,.98,1.3));for(const x of [-.48,.48])g.add(mesh(new THREE.CylinderGeometry(.05,.05,.95,10),GOLD,x,.48,1.6));
  g.add(mesh(new THREE.BoxGeometry(.55,.03,1.2),M(0xb3122e),0,.02,1.4));
  for(const x of [-1.05,1.05]){g.add(mesh(new THREE.CylinderGeometry(.13,.1,.22,10),GOLD,x,.11,1.2));g.add(mesh(new THREE.SphereGeometry(.2,10,8),M(0x2f7a3a),x,.36,1.2))}
  const [sg,nm]=G.enseigne('POKER CLUB',1.6,.34,80,'#ffd86b');sg.position.set(0,2.32,.4);g.add(sg);g.userData.neon=nm;return g},
 pilotis(){const g=new THREE.Group();for(const [x,z] of [[-.55,-.45],[.55,-.45],[-.55,.45],[.55,.45]])g.add(mesh(new THREE.CylinderGeometry(.07,.07,1.1,5),M(0x6b4a2b),x,.55,z));
  g.add(mesh(new THREE.BoxGeometry(1.5,.08,1.3),M(0x9b7148),0,1.1,0));g.add(mesh(new THREE.BoxGeometry(1.1,.6,.9),M(0xf4ead8),0,1.45,-.05));const r=mesh(new THREE.ConeGeometry(.95,.55,4),M(0x2e8fa8),0,2.02,-.05);r.rotation.y=Math.PI/4;g.add(r);
  g.add(mesh(new THREE.BoxGeometry(.35,.05,.8),M(0x9b7148),.45,.55,.95));const w=mesh(new THREE.CircleGeometry(1.05,14),M(0x37a9cf,{roughness:.2,metalness:.1}),0,.04,0);w.rotation.x=-Math.PI/2;g.add(w);return g},
 pilEau(){/* villa de luxe sur pilotis (son ask 11:59 : plus luxe) : face avant = +z, piscine privée, toit chaume */
  const g=new THREE.Group(),bois=M(0x5a3d24),pont=M(0xa77b4f),mur=M(0xf6f1e7),chaume=M(0x8a6a44),verre=M(0x9fd3e0,{roughness:.1,metalness:.3}),eau=M(0x46c6dc,{roughness:.1,metalness:.1});
  for(const x of [-1.05,0,1.05])for(const z of [-.8,.15,1.05])g.add(mesh(new THREE.CylinderGeometry(.08,.09,1.6,6),bois,x,-.2,z));
  g.add(mesh(new THREE.BoxGeometry(2.5,.1,2.2),pont,0,.62,.1));
  g.add(mesh(new THREE.BoxGeometry(1.8,.75,1.05),mur,0,1.05,-.45));
  g.add(mesh(new THREE.BoxGeometry(1.5,.5,.04),verre,0,1.02,.09));
  const r=mesh(new THREE.ConeGeometry(1.55,.8,4),chaume,0,1.82,-.45);r.rotation.y=Math.PI/4;r.scale.set(1.15,1,.75);g.add(r);
  g.add(mesh(new THREE.BoxGeometry(1.0,.06,.55),eau,.45,.69,.75));g.add(mesh(new THREE.BoxGeometry(1.08,.04,.63),mur,.45,.665,.75));
  for(const x of [-.75,-.4])g.add(mesh(new THREE.BoxGeometry(.25,.06,.55),mur,x,.7,.75));
  g.add(mesh(new THREE.BoxGeometry(.5,.05,.6),pont,0,.6,-1.25));return g},
 pavillon(){/* club du lagon : ponton rectangulaire, restaurant sous grand toit, piscine à débordement (face avant +z) */
  const g=new THREE.Group(),bois=M(0x5a3d24),pont=M(0xa77b4f),mur=M(0xf6f1e7),chaume=M(0x8a6a44),eau=M(0x46c6dc,{roughness:.1,metalness:.1});
  for(const x of [-2.4,-.8,.8,2.4])for(const z of [-1.6,0,1.6])g.add(mesh(new THREE.CylinderGeometry(.1,.11,1.6,6),bois,x,-.2,z));
  g.add(mesh(new THREE.BoxGeometry(5.6,.12,4),pont,0,.62,0));
  g.add(mesh(new THREE.BoxGeometry(3.2,.8,1.6),mur,-.6,1.08,-.9));
  for(const x of [-2.3,-.6,1.1])for(const z of [-1.7,.1])g.add(mesh(new THREE.CylinderGeometry(.06,.06,1.1,6),bois,x,1.2,z));
  const r=mesh(new THREE.ConeGeometry(2.7,1.2,4),chaume,-.6,2.3,-.8);r.rotation.y=Math.PI/4;r.scale.set(1.35,1,.85);g.add(r);
  g.add(mesh(new THREE.BoxGeometry(2.0,.07,1.1),eau,1.5,.7,1.2));g.add(mesh(new THREE.BoxGeometry(2.15,.05,1.25),mur,1.5,.67,1.2));return g},
 parc(){const g=new THREE.Group();const p=mesh(new THREE.BoxGeometry(1.95,.06,1.95),M(0x6fbf4e),0,.03,0);g.add(p);const f=mesh(new THREE.CylinderGeometry(.35,.4,.15,12),M(0xd9dde2),0,.12,0);g.add(f);
  const e=mesh(new THREE.CylinderGeometry(.27,.27,.04,12),M(0x4fb3d9,{roughness:.2}),0,.2,0);g.add(e);g.add(mesh(new THREE.CylinderGeometry(.04,.06,.4,6),M(0xd9dde2),0,.35,0));
  for(const [x,z] of [[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]]){g.add(mesh(new THREE.CylinderGeometry(.04,.05,.3,5),M(0x6b4a2b),x,.2,z));g.add(mesh(new THREE.IcosahedronGeometry(.28,0),M(0x3e8f3a),x,.5,z))}
  for(const [x,z,r] of [[0,-.65,0],[0,.65,0],[-.65,0,1],[.65,0,1]]){const b=mesh(new THREE.BoxGeometry(.3,.06,.08),M(0x8a5a36),x,.12,z);b.rotation.y=r*Math.PI/2;g.add(b)}return g},
 perchee(){const g=new THREE.Group();g.add(mesh(new THREE.CylinderGeometry(.16,.24,2,6),M(0x6b4a2b),0,1,0));g.add(mesh(new THREE.IcosahedronGeometry(.95,0),M(0x3f8a3c),0,2.55,0));
  g.add(mesh(new THREE.BoxGeometry(1.2,.07,1.2),M(0x9b7148),0,1.45,0));g.add(mesh(new THREE.BoxGeometry(.8,.5,.7),M(0xa06a3c),.1,1.74,.1));const r=mesh(new THREE.ConeGeometry(.65,.4,4),M(0x5a3820),.1,2.17,.1);r.rotation.y=Math.PI/4;g.add(r);
  const l=mesh(new THREE.BoxGeometry(.06,1.5,.25),M(0x7a4d28),.62,.72,-.3);l.rotation.z=.25;g.add(l);return g},
 tente(){const g=new THREE.Group();const c=mesh(new THREE.ConeGeometry(.75,1,4),M(0xe0cfa3),0,.5,0);c.rotation.y=Math.PI/4;g.add(c);return g},
 cabane(){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(1.1,.7,.9),M(0x8a5a36),0,.35,0));const r=mesh(new THREE.ConeGeometry(.95,.6,4),M(0x5a3820),0,.98,0);r.rotation.y=Math.PI/4;r.scale.z=.85;g.add(r);g.add(mesh(new THREE.BoxGeometry(.25,.4,.05),M(0x3a2615),0,.2,.46));return g},
 chalet(){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(1.5,.9,1.2),M(0xa06a3c),0,.45,0));const r=mesh(new THREE.CylinderGeometry(0,1.05,.8,4,1),M(0xeef2f5),0,1.3,0);r.rotation.y=Math.PI/4;r.scale.set(1.15,1,.95);g.add(r);g.add(mesh(new THREE.BoxGeometry(1.6,.08,.5),M(0x7a4d28),0,.55,.75));g.add(mesh(new THREE.BoxGeometry(.18,.5,.18),M(0x7d7d7d),.45,1.6,0));return g},
 eol(){const g=new THREE.Group();g.add(mesh(new THREE.CylinderGeometry(.06,.12,3.4,8),M(0xf2f4f6),0,1.7,0));g.add(mesh(new THREE.BoxGeometry(.25,.22,.5),M(0xf2f4f6),0,3.45,0));const r=new THREE.Group();r.position.set(0,3.45,.28);for(let k=0;k<3;k++){const p=new THREE.Group();p.add(mesh(new THREE.BoxGeometry(.1,1.5,.03),M(0xffffff),0,.75,0));p.rotation.z=k*2.094;r.add(p)}g.add(r);g.userData.rot=r;return g},
 ferme(v){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(1.9,.06,1.9),M(0x9cc15a),0,.03,0));for(let r=0;r<4;r++)g.add(mesh(new THREE.BoxGeometry(1.8,.1,.16),M(0x7fa845),0,.08,-.7+r*.47));{const R=M(0xa8322d),W=M(0xf4ead8),bx=.45,bz=.45;g.add(mesh(new THREE.BoxGeometry(.7,.45,.55),R,bx,.3,bz));const rf=mesh(new THREE.CylinderGeometry(.4,.4,.74,3,1),M(0x5a3a2a),bx,.6,bz);rf.rotation.z=Math.PI/2;rf.rotation.y=0;rf.scale.set(1,1,.75);g.add(rf);
  g.add(mesh(new THREE.BoxGeometry(.2,.26,.02),W,bx,.2,bz+.28));g.add(mesh(new THREE.CylinderGeometry(.16,.16,.85,12),M(0xd9dde2),bx-.5,.45,bz-.05));g.add(mesh(new THREE.SphereGeometry(.16,12,8,0,Math.PI*2,0,Math.PI/2),M(0x9aa3ad),bx-.5,.87,bz-.05))}return g},
 phare(){const g=new THREE.Group();for(let k=0;k<5;k++)g.add(mesh(new THREE.CylinderGeometry(.42-k*.05,.47-k*.05,.7,12),M(k%2?0xd23b32:0xf5f5f5),0,.35+k*.7,0));
  g.add(mesh(new THREE.CylinderGeometry(.3,.3,.4,10),M(0xffe08a,{emissive:0xffc94a,emissiveIntensity:.6}),0,3.7,0));g.add(mesh(new THREE.ConeGeometry(.38,.4,10),M(0x2b2f36),0,4.1,0));
  const beam=new THREE.Mesh(new THREE.ConeGeometry(1.6,12,16,1,true),new THREE.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));beam.rotation.z=Math.PI/2;beam.position.x=6;const bg=new THREE.Group();bg.position.y=3.7;bg.add(beam);g.add(bg);g.userData.beam=bg;return g},
 obs(){const g=new THREE.Group();g.add(mesh(new THREE.CylinderGeometry(1,1.1,1.2,14),M(0xe9e4da),0,.6,0));g.add(mesh(new THREE.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2),M(0xcfd6de,{metalness:.5,roughness:.3}),0,1.2,0));const t=mesh(new THREE.CylinderGeometry(.12,.15,1.2,8),M(0x2b2f36),.3,1.9,0);t.rotation.z=-.7;g.add(t);g.scale.setScalar(1.3);return g},
 tour(){const g=new THREE.Group(),gl=M(0x5f93bf,{metalness:.45,roughness:.2,emissive:0x0d2236,emissiveIntensity:.4}),au=M(0xe2b648,{metalness:.8,roughness:.3});
  let y=0;[[3.2,5],[2.6,5],[2.1,4.5],[1.6,4],[1.1,3]].forEach(([w,h])=>{g.add(mesh(new THREE.BoxGeometry(w,h,w),gl,0,y+h/2,0));g.add(mesh(new THREE.BoxGeometry(w+.2,.35,w+.2),au,0,y+h,0));y+=h});
  g.add(mesh(new THREE.ConeGeometry(.5,4,4),au,0,y+2,0));const bc=mesh(new THREE.SphereGeometry(.22,8,6),new THREE.MeshBasicMaterial({color:0xff4030}),0,y+4.1,0);g.add(bc);g.userData.blink=bc;return g},
 oasis(){const g=new THREE.Group();g.add(mesh(new THREE.CylinderGeometry(1.5,1.5,.06,16),M(0x3fb6d6,{roughness:.2}),0,.05,0));[[1.6,.4],[-1.4,.9],[.3,-1.6]].forEach(([x,z])=>g.add(palm(x,z)));return g},
 camp(){const g=new THREE.Group();const tent=(x,z,ry,c,r=.42,l=.85)=>{const t=new THREE.Group(),tri=(w,h)=>{const sh=new THREE.Shape();sh.moveTo(-w,0);sh.lineTo(w,0);sh.lineTo(0,h);sh.closePath();return sh};
  const eg=new THREE.ExtrudeGeometry(tri(r*.9,r*1.25),{depth:l,bevelEnabled:false});eg.translate(0,0,-l/2);t.add(mesh(eg,M(c)));
  const d=mesh(new THREE.ShapeGeometry(tri(r*.38,r*.8)),M(0x2b2622,{side:THREE.DoubleSide}),0,0,l/2+.006);t.add(d);
  for(const sx of [-1,1]){const p=mesh(new THREE.CylinderGeometry(.015,.015,r*1.45,4),M(0x6b4a2b),0,r*.72,sx*(l/2+.02));t.add(p)}
  t.position.set(x,0,z);t.rotation.y=ry;g.add(t)};
 tent(-.5,-.42,.35,0xe07b39);tent(.52,-.38,-.4,0x3f8f5a);tent(-.1,.62,Math.PI-.15,0x3b6fb0,.36,.75);
 for(let a=0;a<7;a++){const an=a/7*Math.PI*2;g.add(mesh(new THREE.DodecahedronGeometry(.055),M(0x8a8a86),.05+Math.cos(an)*.17,.04,.08+Math.sin(an)*.17))}
 for(const r of [.6,-.6]){const lg=mesh(new THREE.CylinderGeometry(.03,.03,.26,5),M(0x5a3a22),.05,.05,.08);lg.rotation.set(Math.PI/2,0,r);g.add(lg)}
 g.add(mesh(new THREE.ConeGeometry(.08,.24,5),M(0xff8a1f,{emissive:0xff6a00,emissiveIntensity:1.4}),.05,.16,.08));g.add(mesh(new THREE.ConeGeometry(.045,.16,5),M(0xffd34a,{emissive:0xffc400,emissiveIntensity:1.6}),.05,.15,.08));
 for(const [x,z,ry] of [[.62,.35,1.2],[-.55,.3,-1.1]]){const b=mesh(new THREE.CylinderGeometry(.06,.06,.5,6),M(0x7a5232),x,.06,z);b.rotation.set(Math.PI/2,0,ry);g.add(b)}
 return g},
 roue(){const g=new THREE.Group(),w=new THREE.Group(),R=3.2;w.position.y=3.9;const st=M(0xe9edf2,{metalness:.4,roughness:.4});
  for(const z of [-.35,.35]){w.add(mesh(new THREE.TorusGeometry(R,.07,6,40),st,0,0,z));for(let k=0;k<12;k++){const sp=mesh(new THREE.CylinderGeometry(.03,.03,R*2,4),st,0,0,z);sp.rotation.z=k*Math.PI/12;w.add(sp)}}
  const cabs=[];for(let k=0;k<12;k++){const a=k*Math.PI/6,c=mesh(new THREE.BoxGeometry(.42,.38,.5),M([0xd94f3d,0xf2b84b,0x2f6fb3,0x4caf7a][k%4]),Math.cos(a)*R,Math.sin(a)*R-.25,0);w.add(c);cabs.push(c)}
  g.add(w);for(const z of [-.6,.6])for(const x of [-1,1]){const l=mesh(new THREE.CylinderGeometry(.07,.1,4.4,6),st,x*1.1,2,z);l.rotation.z=-x*.28;g.add(l)}g.add(mesh(new THREE.BoxGeometry(3,.25,1.8),M(0x5b6470),0,.12,0));g.userData.wheel=w;g.userData.cabs=cabs;return g},
 stade(){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(5.2,.06,3.2),M(0x4caf50),0,.03,0));for(let k=-2;k<=2;k++)g.add(mesh(new THREE.BoxGeometry(.04,.07,3),M(0xffffff),k*1.25,.04,0));
  const sd=new THREE.Mesh(new THREE.CylinderGeometry(4.2,3.6,1.6,28,1,true),M(0xc9ced6,{side:THREE.DoubleSide}));sd.scale.z=.72;sd.position.y=.8;sd.castShadow=true;g.add(sd);
  const rf=new THREE.Mesh(new THREE.CylinderGeometry(4.5,4.3,.15,28,1,true),M(0xd94f3d,{side:THREE.DoubleSide}));rf.scale.z=.74;rf.position.y=1.65;g.add(rf);
  for(const [x,z] of [[-3.8,-2.6],[3.8,-2.6],[-3.8,2.6],[3.8,2.6]]){g.add(mesh(new THREE.CylinderGeometry(.06,.08,3.4,5),M(0x8a8f96),x,1.7,z));g.add(mesh(new THREE.BoxGeometry(.6,.35,.15),M(0xf5f5f5,{emissive:0xfff3c4,emissiveIntensity:.3}),x,3.4,z))}return g},
 chateau(){const g=new THREE.Group(),pi=M(0xc9c1b2),toit=M(0x3d4f7a);g.add(mesh(new THREE.BoxGeometry(3.2,1.6,2.4),pi,0,.8,0));
  for(const [x,z] of [[-1.6,-1.2],[1.6,-1.2],[-1.6,1.2],[1.6,1.2]]){g.add(mesh(new THREE.CylinderGeometry(.45,.5,2.6,10),pi,x,1.3,z));g.add(mesh(new THREE.ConeGeometry(.6,1.2,10),toit,x,3.2,z))}
  g.add(mesh(new THREE.BoxGeometry(1.2,2.6,1.2),pi,0,2.1,0));g.add(mesh(new THREE.ConeGeometry(.95,1.6,4),toit,0,4.2,0));g.add(mesh(new THREE.BoxGeometry(.04,.5,.3),M(0xd94f3d),0,5.2,.15));return g},
 pyra(){const g=new THREE.Group();const p=mesh(new THREE.ConeGeometry(4,4.6,4),M(0xe0c48a),0,2.3,0);p.rotation.y=Math.PI/4;g.add(p);const c=mesh(new THREE.ConeGeometry(.6,.7,4),M(0xf2d27a,{metalness:.6,roughness:.3}),0,4.35,0);c.rotation.y=Math.PI/4;g.add(c);return g},
 ski(){const g=G.chalet();const t1=mesh(new THREE.CylinderGeometry(.06,.08,2.4,5),M(0x8a8f96),1.6,1.2,0),t2=mesh(new THREE.CylinderGeometry(.06,.08,2.4,5),M(0x8a8f96),-2.4,1.2,-2.4);g.add(t1,t2);
  const cab=[];for(let k=0;k<4;k++){const c=mesh(new THREE.BoxGeometry(.25,.25,.25),M(0xd94f3d),0,0,0);g.add(c);cab.push(c)}g.userData.ski={cab,a:new THREE.Vector3(1.6,2.3,0),b:new THREE.Vector3(-2.4,2.3,-2.4)};return g},
 resort(){const g=new THREE.Group();for(const [x,z,h] of [[-1,0,2.2],[1.1,-.4,3],[0,1.3,1.6]])g.add(mesh(new THREE.BoxGeometry(1.6,h,1.2),M(0xf5f3ee),x,h/2,z));g.add(mesh(new THREE.BoxGeometry(2,.05,1),M(0x3fd0ff,{roughness:.1}),-.2,.05,-1.6));return g},
 aero(){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(14,.05,1.6),M(0x3b4049),0,.03,0));for(let k=-6;k<=6;k+=1.5)g.add(mesh(new THREE.BoxGeometry(.6,.06,.08),M(0xffffff),k,.05,0));
  g.add(mesh(new THREE.BoxGeometry(4,1.2,1.6),M(0xdfe6ee,{metalness:.3,roughness:.3}),-2,.6,-2.6));g.add(mesh(new THREE.CylinderGeometry(.25,.3,3,8),M(0xe9edf2),2.5,1.5,-2.6));g.add(mesh(new THREE.CylinderGeometry(.6,.5,.6,8),M(0x5f93bf,{metalness:.5}),2.5,3.2,-2.6));return g},
 avion(){const g=new THREE.Group(),w=M(0xf4f6f8);g.add(mesh(new THREE.CylinderGeometry(.18,.12,2.2,8),w,0,0,0).rotateZ(Math.PI/2));const ai=mesh(new THREE.BoxGeometry(.5,.05,2.4),w,.1,0,0);g.add(ai);g.add(mesh(new THREE.BoxGeometry(.3,.5,.05),M(0xd94f3d),-1,.25,0));return g},
 yacht(){const g=new THREE.Group();const h=mesh(new THREE.BoxGeometry(2.2,.4,.8),M(0xfafafa,{roughness:.3}),0,.15,0);g.add(h);const p=mesh(new THREE.ConeGeometry(.4,.8,4),M(0xfafafa),1.4,.15,0);p.rotation.z=-Math.PI/2;p.rotation.x=Math.PI/4;p.scale.set(1,1,.7);g.add(p);
  g.add(mesh(new THREE.BoxGeometry(1.2,.35,.65),M(0xffffff),-.2,.52,0));g.add(mesh(new THREE.BoxGeometry(1.25,.12,.68),M(0x1d3a5a,{metalness:.5,roughness:.2}),-.2,.55,0));g.add(mesh(new THREE.BoxGeometry(.6,.25,.5),M(0xffffff),-.35,.82,0));return g},
 ballon(c){const g=new THREE.Group();const b=mesh(new THREE.SphereGeometry(1,12,10),M(c,{roughness:.6}),0,1.6,0);b.scale.y=1.15;g.add(b);g.add(mesh(new THREE.CylinderGeometry(.25,.2,.3,6),M(0x8b6a43),0,0,0));return g},
 raff(){const g=new THREE.Group();g.add(mesh(new THREE.CylinderGeometry(.7,.7,1.2,12),M(0xd8dde3,{metalness:.4}),-.4,.6,-.3));g.add(mesh(new THREE.CylinderGeometry(.15,.2,3,8),M(0xb84a3a),.6,1.5,.5));return g}
};
const TR={pin:[new THREE.ConeGeometry(.45,1.3,6).translate(0,1,0),M(0x2f6b3a)],feuil:[new THREE.IcosahedronGeometry(.55,0).translate(0,1,0),M(0x4f8f3a)],tronc:[new THREE.CylinderGeometry(.07,.09,.5,5).translate(0,.25,0),M(0x6b4a2b)],cactus:[new THREE.CylinderGeometry(.13,.15,1,6).translate(0,.5,0),M(0x4e8a3a)],roche:[new THREE.DodecahedronGeometry(.45,0).translate(0,.2,0),M(0x8a8178)],lampP:[new THREE.CylinderGeometry(.03,.045,1.1,6).translate(0,.55,0),M(0x2b2f36)],lampT:[new THREE.SphereGeometry(.08,10,8).translate(0,1.16,0),M(0xfff2b0,{emissive:0xffd77a,emissiveIntensity:1.3})],
 lampP2:[(()=>{const r=.16,arm=()=>new THREE.TorusGeometry(r,.016,6,10,Math.PI/2).rotateZ(Math.PI/2).translate(r,1.3,0),sh=()=>new THREE.ConeGeometry(.085,.08,12,1,true).translate(.2,1.45,0),cap=()=>new THREE.SphereGeometry(.022,6,5).translate(.2,1.5,0);
   return mergeG([new THREE.CylinderGeometry(.075,.09,.12,10).translate(0,.06,0),new THREE.CylinderGeometry(.03,.045,1.32,8).translate(0,.72,0),new THREE.SphereGeometry(.04,8,6).translate(0,1.38,0),arm(),arm().rotateY(Math.PI),sh(),sh().rotateY(Math.PI),cap(),cap().rotateY(Math.PI)])})(),M(0x2e343c,{roughness:.35,metalness:.6,side:THREE.DoubleSide})],
 lampT2:[mergeG([new THREE.SphereGeometry(.05,10,8).scale(1,.7,1).translate(.2,1.4,0),new THREE.SphereGeometry(.05,10,8).scale(1,.7,1).translate(-.2,1.4,0)]),M(0xfff6d0,{emissive:0xffe08a,emissiveIntensity:1.6})],
 lampP3:[mergeG([new THREE.CylinderGeometry(.11,.14,.22,8).translate(0,.11,0),new THREE.CylinderGeometry(.035,.05,1.15,8).translate(0,.78,0),new THREE.ConeGeometry(.15,.12,4).rotateY(Math.PI/4).translate(0,1.62,0),new THREE.SphereGeometry(.03,6,5).translate(0,1.7,0)]),M(0x1f3b31,{roughness:.35,metalness:.6})],
 lampT3:[new THREE.CylinderGeometry(.1,.07,.24,4).rotateY(Math.PI/4).translate(0,1.44,0),M(0xffe9a8,{emissive:0xffc95a,emissiveIntensity:1.8})]};
function mergeG(L){const P=[],N=[];for(const g0 of L){const g=g0.index?g0.toNonIndexed():g0;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g}
const AB='abcdefghijklmnopqrstu'.split(''),LIST={sub:AB.map(c=>'building-type-'+c).concat(['fence-low','fence-1x2','planter','tree-small','tree-large','path-stones-short','driveway-short']),com:'abcdefghijklmn'.split('').map(c=>'building-'+c).concat('abcde'.split('').map(c=>'building-skyscraper-'+c),['detail-parasol-a','detail-parasol-b']),ind:AB.slice(0,20).map(c=>'building-'+c).concat(['chimney-large','detail-tank']),road:['road-straight','road-crossroad','light-square','road-roundabout','road-bend','construction-cone','construction-barrier','construction-light','sign-highway','road-straight-barrier','road-bend-barrier']};
const MOD={},GENS=[];
async function loadAll(prog){const L=new GLTFLoader(),jobs=[];let n=0,tot=0;for(const g of [])for(const c of 'abcdef'){tot++;jobs.push(L.loadAsync(BASE+'gens/character-'+g+'-'+c+'.glb').then(x=>{GENS.push(x)}).catch(e=>console.warn('gens',e)).finally(()=>prog&&prog(++n,tot)))}for(const k in LIST)for(const nm of LIST[k]){tot++;jobs.push(L.loadAsync(BASE+k+'/'+nm+'.glb').then(g=>{let m=null;g.scene.traverse(o=>{if(o.isMesh&&!m)m=o});m.updateWorldMatrix(true,false);const geo=m.geometry.clone().applyMatrix4(m.matrixWorld);geo.computeBoundingBox();MOD[k+'/'+nm]={geo,mat:m.material,bb:geo.boundingBox}}).catch(e=>console.warn(nm,e)).finally(()=>prog&&prog(++n,tot)))}await Promise.all(jobs);try{const C=MOD['road/road-crossroad'],T=MOD['road/road-straight'];if(C&&T){const parts=[[C.geo.toNonIndexed(),z=>z>-.3],[T.geo.toNonIndexed(),z=>z<=-.3]],att={};const names=Object.keys(parts[0][0].attributes).filter(a=>parts[1][0].attributes[a]);names.forEach(a=>att[a]=[]);
 for(const [g,keep] of parts){const P=g.attributes.position;for(let t=0;t<P.count;t+=3){const cz=(P.getZ(t)+P.getZ(t+1)+P.getZ(t+2))/3;if(!keep(cz))continue;for(const a of names){const A=g.attributes[a];for(let v=t;v<t+3;v++)for(let q=0;q<A.itemSize;q++)att[a].push(A.array[v*A.itemSize+q])}}}
 const geo=new THREE.BufferGeometry();names.forEach(a=>geo.setAttribute(a,new THREE.Float32BufferAttribute(att[a],parts[0][0].attributes[a].itemSize)));geo.computeBoundingBox();MOD['road/road-T']={geo,mat:C.mat,bb:geo.boundingBox}}}catch(e){console.warn('roadT',e)}}
function kMesh(k,sc,face){const m=MOD[k];if(!m)return null;const o=new THREE.Mesh(m.geo,m.mat),bb=m.bb,s=sc/Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z);o.scale.setScalar(s);o.position.y=-bb.min.y*s;o.castShadow=o.receiveShadow=true;const g=new THREE.Group();g.add(o);g.rotation.y=face;return g}
function kKey(c,v){switch(c){case'h':return['sub/building-type-'+'abcdegijklnoqt'[v%14],1.9];case'v':return['sub/building-type-'+'bdfhmprsu'[v%9],2.05];case'o':return['com/building-'+'abcdefg'[v%7],1.9];case'm':return['com/building-'+'hijk'[v%4],1.9];
 case'i':return['com/building-'+'hijklmn'[v%7],1.95];case'S':return['com/building-skyscraper-'+'abcde'[v%5],1.95];case'u':return['ind/building-'+'abcdefghijklmnopqrst'[v%20],1.9];case'p':return['com/detail-parasol-'+(v%2?'a':'b'),1.2]}return null}
function proc(c,v){switch(c){case'K':return G.casino(9);case'0':case'4':case'5':case'6':case'7':case'8':case'9':return G.casino(casL(c));case'3':return G.club();case'w':return G.eolienne();case'ε':return G.groupe();case'z':return G.solaire();case'M':return G.manoir();case'P':return G.residence();case'H':return G.hotel();case'D':return G.resto();case'E':return G.golf();case'F':return G.plage();case'B':return G.marina();case'I':return G.heliport();case'κ':return G.villaPisc();case'φ':return G.nightclub();case'χ':return G.spa();case'ψ':return G.tourVerre();case'ω':return G.tourTors();case'τ':return G.spectacle();case'μ':return G.centreCom();case'λ':return G.lycee();case'ν':return G.univ();case'ξ':return G.caserne2();case'ο':return G.caserne3();case'π':return G.cabinet();case'ϰ':return G.hopital();case'ρ':return G.grandHop();case'σ':return G.hotelVille();case'A':return G.marche();case'C':return G.ecole();case'ζ':return G.caserne();case'N':return G.hopital();case'V':return G.mairie();case'η':return G.gare();case'α':return G.jeux();case'β':return G.bancs();case'ϐ':return G.allee();case'ϑ':return G.promenade();case'γ':return G.kiosque();case'δ':return G.square();case'θ':return G.maisonnette();case'ι':return G.petitImm();case's':return G.statue();case'j':return G.jeton();case'd':return G.asgeant();case'l':return G.fontaine();case'r':return G.jardin();case'g':return G.serres();case'q':return G.centrale();case'2':return G.salle();case'1':return G.tripot();case'e':return G.pilotis();case'n':return G.parc();case'a':return G.perchee();case't':return G.tente();case'c':return G.cabane();case'k':return G.chalet();case'O':return G.obs();case'x':return G.oasis();case'y':return G.camp();case'f':return G.ferme(v);case'L':return G.phare();case'T':return G.tour();case'R':return G.roue();case'Z':return G.stade();
 case'Q':return G.chateau();case'X':return G.pyra();case'W':return G.ski();case'U':return G.resort();case'J':return G.aero();case'b':return G.raff();case'Y':return G.yacht();case'G':return G.ballon(0xd94f3d)}return null}
function itemObj(c){const k=kKey(c,3);if(k)return kMesh(k[0],k[1],0)||new THREE.Group();return proc(c,1)||new THREE.Group()}
let gtex=null;function glowTex(){if(gtex)return gtex;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return gtex=new THREE.CanvasTexture(c)}
// ---------- scène (créée une fois) ----------
let walkers=[],RSET=new Set(),gens=[],ren,scene,cam,ctl,sun,hemi,terrain,tGeo,baseCol,tCell,sP,world,wrap,anims=[],cars=[],boats=[],planes=[],balloons=[],labels=[],taps=[],marks=[],running=false,dnMode=1,t=0,tPrev=0,lastN=-1;
function init(el){wrap=el;ren=new THREE.WebGLRenderer({antialias:true});ren.setPixelRatio(Math.min(2,devicePixelRatio));ren.shadowMap.enabled=true;ren.toneMapping=THREE.ACESFilmicToneMapping;el.prepend(ren.domElement);
 scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(38,1,.5,500);scene.fog=new THREE.Fog(0x87c6e8,110,280);
 hemi=new THREE.HemisphereLight(0xdff2ff,0x5a6b3a,1.1);scene.add(hemi);sun=new THREE.DirectionalLight(0xfff2d6,2.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-40,right:40,top:40,bottom:-40,near:1,far:200});sun.shadow.bias=-.0006;scene.add(sun,sun.target);
 ctl=new MapControls(cam,ren.domElement);ctl.enableDamping=true;ctl.maxPolarAngle=1.25;ctl.minDistance=8;ctl.maxDistance=190;ctl.screenSpacePanning=false;
 /* navigation au doigt simplifiée (son ask 2026-12-14) : 1 doigt = glisser, 2 doigts = zoom, pas de rotation */
 ctl.enableRotate=false;ctl.touches={ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_PAN};ctl.mouseButtons={LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN};ctl.zoomToCursor=true;ctl.dampingFactor=.12;
 {let d0=null,n=0;const el=ren.domElement,rc=new THREE.Raycaster(),p=new THREE.Vector2();
  el.addEventListener('pointerdown',e=>{n++;d0=n===1?{x:e.clientX,y:e.clientY,t:performance.now()}:null});
  const fin=()=>{n=Math.max(0,n-1)};el.addEventListener('pointercancel',()=>{fin();d0=null});
  el.addEventListener('pointerup',e=>{fin();if(!d0)return;const dx=e.clientX-d0.x,dy=e.clientY-d0.y,dt=performance.now()-d0.t;d0=null;if(dx*dx+dy*dy>120||dt>600||picks.length||!window.mvTap)return;
   const r=el.getBoundingClientRect();p.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);rc.setFromCamera(p,cam);const h=rc.intersectObjects(taps,true)[0];
   if(h){let o=h.object;while(o&&!o.userData.tap)o=o.parent;if(o){mvTap(o.userData.tap.t,o.userData.tap.k);return}}
   const hw=rc.intersectObjects(world.children,true).find(i=>!i.object.isSprite&&!i.object.isPoints&&i.object.visible!==false&&!(i.object.material&&i.object.material.colorWrite===false))||rc.intersectObject(terrain)[0];if(!hw)return;const px=hw.point.x,pz=hw.point.z,pi=Math.floor((px+HALF)/8),pj=Math.floor((pz+HALF)/8),k=pi+','+pj,E=mvE();
   if(E.own.has(k)){const L=E.lots[k]||[],bg=L.find(c=>c&&BIGC.includes(c));if(bg){mvTap(/\d|K/.test(bg)?'cas':'lot',{k,l:L.indexOf(bg)});return}
    const rd=roadK(k);let best=-1,bd=1.45;for(let l=0;l<9;l++){if(!L[l])continue;const [lx,lz]=lotPos(k,l,rd),d=Math.hypot(lx-px,lz-pz);if(d<bd){bd=d;best=l}}
    if(best>=0)mvTap(/\d/.test(L[best])?'cas':'lot',{k,l:best});return}
   })}
 new ResizeObserver(resize).observe(el);resize();
 const RES=N*12,step=N*8/RES;tGeo=new THREE.BufferGeometry();const tPos=[],tCol=[],VC=[];tCell=[];
 for(let a=0;a<RES;a++)for(let b=0;b<RES;b++){const x0=-HALF+a*step,z0=-HALF+b*step,x1=x0+step,z1=z0+step,p=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>[x,H(x,z),z]);
  for(const tri of [[0,3,1],[1,3,2]]){const cx=(p[tri[0]][0]+p[tri[1]][0]+p[tri[2]][0])/3,cz=(p[tri[0]][2]+p[tri[1]][2]+p[tri[2]][2])/3,ch=(p[tri[0]][1]+p[tri[1]][1]+p[tri[2]][1])/3,c=tcol(cx,cz,ch);
   for(const k of tri){tPos.push(...p[k]);const gi=(a+(k===1||k===2?1:0))*(RES+1)+b+(k>=2?1:0);let v=VC[gi];if(!v)v=VC[gi]=tcolDoux(p[k][0],p[k][2],p[k][1]);tCol.push(v.r,v.g,v.b)}tCell.push(Math.floor((cx+HALF)/8)+','+Math.floor((cz+HALF)/8))}}
 tGeo.setAttribute('position',new THREE.Float32BufferAttribute(tPos,3));baseCol=new Float32Array(tCol);tGeo.setAttribute('color',new THREE.Float32BufferAttribute(tCol,3));tGeo.computeVertexNormals();
 terrain=new THREE.Mesh(tGeo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95}));terrain.receiveShadow=true;terrain.castShadow=true;scene.add(terrain);
 const sGeo=new THREE.PlaneGeometry(320,320,90,90);sGeo.rotateX(-Math.PI/2);sP=sGeo.attributes.position;const sea=new THREE.Mesh(sGeo,new THREE.MeshStandardMaterial({color:0x2f9fc8,transparent:true,opacity:.86,flatShading:true,roughness:.35,metalness:.1}));sea.receiveShadow=true;scene.add(sea);
 /* fond marin au-delà du terrain (son ask 11:47 : l'eau du large était plus claire) : même bleu profond que les fonds proches */
 {let mn=0;for(let i=1;i<tPos.length;i+=3)mn=Math.min(mn,tPos[i]);const bed=new THREE.Mesh(new THREE.PlaneGeometry(600,600).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x2f7b96,roughness:.95}));bed.position.y=mn-.05;scene.add(bed)}
 world=new THREE.Group();scene.add(world)}
function resize(){if(!wrap)return;const w=wrap.clientWidth,h=wrap.clientHeight;if(!w||!h)return;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
const BEND=[Math.PI/2,0,Math.PI,-Math.PI/2];
const roadK=k=>{if(!k||typeof mvE!=='function')return false;const E=mvE();if(!E.own.has(k))return false;const [pi,pj]=k.split(',').map(Number);if(pi<0||pj<0||pi>=N||pj>=N)return false;return bio(pi,pj)!=='~'};
const RY=(x,z)=>Math.max(.21,H(x,z)+.03);
const lotPos=(key,k,road)=>{const [pi,pj]=key.split(',').map(Number),x0=-HALF+pi*8,z0=-HALF+pj*8,li=k%3,lj=Math.floor(k/3);return[x0+1+li*2.1+1.05+(road?0:-.2),z0+1+lj*2.1+1.05+(road?0:-.2),[0,Math.PI/2,Math.PI,-Math.PI/2][(li===0?3:li===2?1:lj===0?2:0)]]};
function porte(x,z,yaw){const g=new THREE.Group(),fr=M(0x3b2a1e),hw=.24,h=.92;g.add(mesh(new THREE.BoxGeometry(.05,h,.07),fr,-hw,h/2,0));g.add(mesh(new THREE.BoxGeometry(.05,h,.07),fr,hw,h/2,0));g.add(mesh(new THREE.BoxGeometry(hw*2+.05,.06,.07),fr,0,h+.03,0));
 g.add(mesh(new THREE.PlaneGeometry(hw*2-.04,h-.02),new THREE.MeshBasicMaterial({color:0x14100c,side:THREE.DoubleSide}),0,h/2,-.01));
 const lf=new THREE.Group();lf.position.set(-hw+.02,0,0);lf.add(mesh(new THREE.BoxGeometry(hw*2-.05,h-.03,.035),M(0x8a5a32),hw-.02,h/2,0));lf.add(mesh(new THREE.SphereGeometry(.018,6,5),M(0xd9b45a,{metalness:.7,roughness:.3}),hw*2-.1,h/2,.03));g.add(lf);g.userData.leaf=lf;
 g.position.set(x,Math.max(.21,H(x,z)),z);g.rotation.y=yaw;g.scale.setScalar(.01);world.add(g);return g}
/* ===== RÉSEAU DE ROUTES FIXE (son ask 2026-12-14 10:50) : routes dessinées sur toute l'île, le long des limites de terrains, virages arrondis, ponts sur l'eau ; lampadaires le long des routes qui bordent ses terrains ===== */
const RNET=[[[9,9],[10,9],[10,10],[9,10],[9,9]],[[7,7],[11,7],[11,11],[7,11],[7,7]],[[9,9],[9,3],[8,3],[8,2],[7,2],[7,1],[3,1],[3,3]],
 [[10,9],[13,9]],[[1,9],[1,13]],[[5,12],[4,12]],[[12,5],[12,7],[13,7],[13,11],[12,11],[12,12],[5,12]],
 [[7,10],[5,10],[5,11],[4,11],[4,12],[3,12],[3,13],[1,13]],[[5,10],[5,7],[3,7],[3,9],[1,9]],[[5,7],[5,5],[6,5],[6,4],[5,4],[5,3],[3,3]],[[7,7],[7,5],[9,5]],[[11,7],[11,5],[12,5]]];
let RCH=[];
const RVX=i=>-HALF+i*8+.15;
const REDG=(()=>{const S=new Set();for(const pl of RNET)for(let s=0;s+1<pl.length;s++){const a=pl[s],b=pl[s+1],n=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]),dx=Math.sign(b[0]-a[0]),dz=Math.sign(b[1]-a[1]);for(let q=0;q<n;q++){const u=[a[0]+dx*q,a[1]+dz*q],v=[u[0]+dx,u[1]+dz];S.add(dz?'v'+u[0]+','+Math.min(u[1],v[1]):'h'+Math.min(u[0],v[0])+','+u[1])}}return S})();
const surRoute=(x,z,m=1.35)=>{const i=Math.round((x+HALF-.15)/8),j=Math.round((z+HALF-.15)/8),fi=Math.floor((x+HALF-.15)/8),fj=Math.floor((z+HALF-.15)/8);return(Math.abs(x-RVX(i))<m&&(REDG.has('v'+i+','+fj)))||(Math.abs(z-RVX(j))<m&&REDG.has('h'+fi+','+j))};
function roadNet(put,glows,own){const g=new THREE.Group(),E=new Map(),ek=(a,b)=>a[0]+','+a[1]+'>'+b[0]+','+b[1],deg=new Map(),dk=v=>v[0]+','+v[1];
 for(const pl of RNET)for(let s=0;s+1<pl.length;s++){let [a,b]=[pl[s],pl[s+1]];const n=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]),dx=Math.sign(b[0]-a[0]),dz=Math.sign(b[1]-a[1]);
  for(let q=0;q<n;q++){const u=[a[0]+dx*q,a[1]+dz*q],v=[u[0]+dx,u[1]+dz];if(E.has(ek(u,v))||E.has(ek(v,u)))continue;E.set(ek(u,v),[u,v]);for(const w of [u,v])deg.set(dk(w),(deg.get(dk(w))||0)+1)}}
 const adj=new Map();for(const [u,v] of E.values()){(adj.get(dk(u))||adj.set(dk(u),[]).get(dk(u))).push(v);(adj.get(dk(v))||adj.set(dk(v),[]).get(dk(v))).push(u)}
 const used=new Set(),ue=(u,v)=>[ek(u,v),ek(v,u)],chains=[];
 const walk=(s,n)=>{const c=[s,n];used.add(ue(s,n)[0]);used.add(ue(s,n)[1]);let p=s,q=n;while(deg.get(dk(q))===2){const nx=adj.get(dk(q)).find(w=>!(w[0]===p[0]&&w[1]===p[1]));if(!nx||used.has(ek(q,nx)))break;used.add(ek(q,nx));used.add(ek(nx,q));c.push(nx);p=q;q=nx}return c};
 for(const [k,d] of deg)if(d!==2)for(const n of adj.get(k)){const s=k.split(',').map(Number);if(!used.has(ek(s,n)))chains.push(walk(s,n))}
 for(const [u,v] of E.values())if(!used.has(ek(u,v)))chains.push(walk(u,v));
 const R=1.3,W=.5,SW=.24,SEA=-.03,PA=[],PS=[],PD=[],PR=[],samp=[];
 const quad=(A,a,b,c,d)=>A.push(...a,...b,...c,...a,...c,...d);
 for(const ch of chains){const P=ch.map(v=>[RVX(v[0]),RVX(v[1])]),pts=[],closed=ch.length>2&&dk(ch[0])===dk(ch[ch.length-1])&&deg.get(dk(ch[0]))===2;
  const add=(x,z)=>{const l=pts[pts.length-1];if(!l||Math.hypot(l[0]-x,l[1]-z)>.05)pts.push([x,z])};
  const corner=(i)=>{const a=P[i-1]||P[P.length-2],b=P[i],c=P[i+1]||P[1],d1=[Math.sign(b[0]-a[0]),Math.sign(b[1]-a[1])],d2=[Math.sign(c[0]-b[0]),Math.sign(c[1]-b[1])];
   if(d1[0]===d2[0]&&d1[1]===d2[1]){add(b[0],b[1]);return}const s=[b[0]-d1[0]*R,b[1]-d1[1]*R],e=[b[0]+d2[0]*R,b[1]+d2[1]*R],o=[s[0]+d2[0]*R,s[1]+d2[1]*R];
   const a0=Math.atan2(s[1]-o[1],s[0]-o[0]),a1=Math.atan2(e[1]-o[1],e[0]-o[0]);let da=a1-a0;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;for(let k=0;k<=8;k++){const t=a0+da*k/8;add(o[0]+Math.cos(t)*R,o[1]+Math.sin(t)*R)}};
  if(closed){corner(0);for(let i=1;i<P.length-1;i++)corner(i);add(pts[0][0],pts[0][1])}else{add(P[0][0],P[0][1]);for(let i=1;i<P.length-1;i++)corner(i);add(P[P.length-1][0],P[P.length-1][1])}
  const S=[];for(let i=0;i+1<pts.length;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1],L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.ceil(L/.3));for(let k=0;k<n;k++)S.push([x0+(x1-x0)*k/n,z0+(z1-z0)*k/n])}S.push(pts[pts.length-1]);
  const T=S.map((p,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return[dx/l,dz/l]});
  const br=S.map(p=>H(p[0],p[1])<SEA),Y=S.map((p,i)=>{const nx=-T[i][1],nz=T[i][0];if(br[i])return .6;return Math.max(.2,H(p[0],p[1]),H(p[0]+nx*.8,p[1]+nz*.8),H(p[0]-nx*.8,p[1]-nz*.8))+.05});
  for(let pass=0;pass<2;pass++){for(let i=1;i<Y.length;i++)Y[i]=Math.max(Y[i],Y[i-1]-.09);for(let i=Y.length-2;i>=0;i--)Y[i]=Math.max(Y[i],Y[i+1]-.09)}
  const end0=deg.get(dk(ch[0]))!==2&&!closed,end1=deg.get(dk(ch[ch.length-1]))!==2&&!closed;let acc=0;const D=S.map((p,i)=>i?(acc+=Math.hypot(p[0]-S[i-1][0],p[1]-S[i-1][1])):0),TOT=acc;
  for(let i=0;i<S.length;i++)samp.push([S[i][0],S[i][1],Y[i],T[i]]);
  RCH.push({a:dk(ch[0]),b:dk(ch[ch.length-1]),S,Y,T,D,L:TOT,closed});
  for(let i=0;i+1<S.length;i++){const f=(j,o,dy=0)=>[S[j][0]-T[j][1]*o,Y[j]+dy,S[j][1]+T[j][0]*o];
   quad(PA,f(i,-W),f(i,W),f(i+1,W),f(i+1,-W));
   const nearJ=(end0&&D[i]<W+.02)||(end1&&TOT-D[i+1]<W+.02);
   if(!nearJ)for(const sg of [1,-1]){const a=W*sg,b=(W+SW)*sg;quad(PS,f(i,a,.05),f(i,b,.05),f(i+1,b,.05),f(i+1,a,.05));quad(PS,f(i,b,.05),f(i,b,-.35),f(i+1,b,-.35),f(i+1,b,.05));quad(PS,f(i,a,.05),f(i+1,a,.05),f(i+1,a,0),f(i,a,0));
    if(br[i]&&br[i+1]){quad(PR,f(i,b,.05),f(i,b,.3),f(i+1,b,.3),f(i+1,b,.05));quad(PR,f(i,b,.3),f(i,b,.3),f(i+1,b,.3),f(i+1,b,.3))}}
   const m=(D[i]+D[i+1])/2;if(m>.9&&TOT-m>.9&&(m%.9)<.45)quad(PD,f(i,-.03,.006),f(i,.03,.006),f(i+1,.03,.006),f(i+1,-.03,.006))}
  for(let i=0;i<S.length;i+=8)if(br[i]&&H(S[i][0],S[i][1])<SEA){const p=new THREE.Mesh(new THREE.BoxGeometry(.35,Y[i]+.55,.35),RM.pil);p.position.set(S[i][0],(Y[i]-.65)/2,S[i][1]);g.add(p)}}
 for(const [k,d] of deg)if(d>2){const v=k.split(',').map(Number),x=RVX(v[0]),z=RVX(v[1]);let y=.2;for(const s of samp)if(Math.abs(s[0]-x)<.05&&Math.abs(s[1]-z)<.05)y=Math.max(y,s[2]);
  quad(PA,[x-W,y+.002,z-W],[x+W,y+.002,z-W],[x+W,y+.002,z+W],[x-W,y+.002,z+W]);const has=a=>(adj.get(k)||[]).some(w=>w[0]-v[0]===a[0]&&w[1]-v[1]===a[1]);
  for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const a=W*sx,b=(W+SW)*sx,c=W*sz,e=(W+SW)*sz;quad(PS,[x+a,y+.05,z+c],[x+b,y+.05,z+c],[x+b,y+.05,z+e],[x+a,y+.05,z+e])}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(!has([dx,dz])){const o=W+SW/2;if(dx)quad(PS,[x+dx*W,y+.05,z-W],[x+dx*(W+SW),y+.05,z-W],[x+dx*(W+SW),y+.05,z+W],[x+dx*W,y+.05,z+W]);else quad(PS,[x-W,y+.05,z+dz*W],[x+W,y+.05,z+dz*W],[x+W,y+.05,z+dz*(W+SW)],[x-W,y+.05,z+dz*(W+SW)])}}
 const mk=(A,mat)=>{if(!A.length)return;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(A,3));geo.computeVertexNormals();const o=new THREE.Mesh(geo,mat);o.receiveShadow=true;g.add(o)};
 mk(PA,RM.asp);mk(PS,RM.sw);mk(PD,RM.dash);mk(PR,RM.rail);world.add(g);
 /* lampadaires : aux 4 coins de chacun de ses terrains quand une route passe par ce coin (comme avant, son ask 11:01) */
 const yAt=(x,z)=>{let b=1e9,y=.2;for(const s of samp){const d=(s[0]-x)**2+(s[1]-z)**2;if(d<b){b=d;y=s[2]}}return y};
 for(const key of own){const [pi,pj]=key.split(',').map(Number);if(bio(pi,pj)==='~')continue;
  for(const [lx,lz] of [[0,0],[1,0],[0,1],[1,1]]){const vk=(pi+lx)+','+(pj+lz);if(!deg.get(vk))continue;const cx=RVX(pi+lx)+(lx?-1:1)*(W+SW+.2),cz=RVX(pj+lz)+(lz?-1:1)*(W+SW+.2);if(H(cx,cz)<SEA)continue;
   const lid=key+'|'+(lx?1:0)+(lz?2:0),y=Math.max(.21,H(cx,cz)+.03);
   const LV=Math.min(3,Math.max(1,((MVS.lampL||{})[lid]||1))),sf=LV===1?'':LV,ry=LV===2?(lx===lz?-Math.PI/4:Math.PI/4):0;put('lampP'+sf,cx,cz,ry,1,y);put('lampT'+sf,cx,cz,ry,1,y);
   if(LV===2){for(const q of [-1,1])glows.push([cx+q*.2*Math.cos(ry),y+1.38,cz-q*.2*Math.sin(ry),0xffe2a0,.9])}else glows.push([cx,y+(LV===3?1.41:1.13),cz,LV===3?0xffc860:0xffd690,LV===3?1.1:.8]);
   const hb=new THREE.Mesh(new THREE.BoxGeometry(.7,1.9,.7),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));hb.position.set(cx,y+.9,cz);hb.userData.tap={t:'lamp',k:lid};world.add(hb);taps.push(hb)}}}
const RM={asp:new THREE.MeshStandardMaterial({color:0x45484e,roughness:.92,side:THREE.DoubleSide}),sw:new THREE.MeshStandardMaterial({color:0xc4bdb0,roughness:.9,side:THREE.DoubleSide}),dash:new THREE.MeshStandardMaterial({color:0xf3efe4,roughness:.7,side:THREE.DoubleSide}),rail:new THREE.MeshStandardMaterial({color:0xe2ddd2,roughness:.6,side:THREE.DoubleSide}),pil:new THREE.MeshStandardMaterial({color:0x9b958a,roughness:.85})};
/* yachts libres (son ask 11:14 : trajectoires trop tracées) : chacun file vers un point de mer au hasard, tourne doucement, évite les côtes */
let LAGC=null;const merOk=(x,z)=>(!LAGC||Math.hypot(x-LAGC[0],z-LAGC[1])>LAGC[2]+4)&&H(x,z)<-.6&&Math.abs(x)<HALF+24&&Math.abs(z)<HALF+24;
function merPt(){for(let k=0;k<300;k++){const x=(Math.random()*2-1)*(HALF+22),z=(Math.random()*2-1)*(HALF+22);if(merOk(x,z))return[x,z]}return[HALF+15,HALF+15]}
function merCible(b){for(let k=0;k<60;k++){const [x,z]=merPt(),d=Math.hypot(x-b.x,z-b.z);if(d<12||d>70)continue;let ok=true;for(let s=1;s<=12&&ok;s++){if(!merOk(b.x+(x-b.x)*s/12,b.z+(z-b.z)*s/12))ok=false}if(ok){b.tx=x;b.tz=z;return}}const [x,z]=merPt();b.tx=x;b.tz=z}
/* pilotis posés SUR L'EAU (son ask 11:45) : emplacements fixes window.MV_PILS [terrain, dx, dz, décalage] ; ponton depuis la plage ; emplacement libre = ponton seul */
function pilotisEau(E,own){const LG=window.MV_LAGON;if(!LG||!own.has(LG.k))return;const [pi,pj]=LG.k.split(',').map(Number),bois=new THREE.MeshStandardMaterial({color:0x8a6440,roughness:.9}),bois2=new THREE.MeshStandardMaterial({color:0x6b4a2b,roughness:.9});
 /* LAGON v4 (son ask 12:08 : v3 trop scolaire/centrée, formes rondes, pontons en « poils ») : passerelle SINUEUSE et asymétrique qui part
    de la plage puis longe la côte vers l'est, une branche plus courte vers l'ouest finit sur le club ; villas ACCOLÉES à la passerelle,
    alternées des deux côtés à intervalles irréguliers, pas de pontons qui dépassent, pas de tache d'eau */
 const x0=-HALF+pi*8+4;let z=-HALF+pj*8+4,zs=null;for(let q=0;q<80;q++){z+=.25;const h=H(x0,z);if(zs===null&&h<.05)zs=z;if(h<-.45)break}if(zs===null)zs=z;
 const Y=.62,V=(x,zz)=>new THREE.Vector3(x0+x,0,z+zz);
 const main=new THREE.CatmullRomCurve3([V(0,zs-z-.3),V(.4,2.5),V(2.8,6),V(7.5,8.2),V(12.5,7.4),V(17,9.6),V(20.5,13.5),V(21,18.5),V(18.5,23)],false,'catmullrom',.5);
 const bran=new THREE.CatmullRomCurve3([V(2.8,6),V(.2,9.8),V(-4.5,11.6),V(-8.5,10.6)],false,'catmullrom',.5);
 LAGC=[x0+5,z+10,16];
 const bois2b=bois2,pieu=(x,zz)=>{if(H(x,zz)>.05)return;const pp=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,1.4,5),bois2b);pp.position.set(x,Y-.7,zz);world.add(pp)};
 const ruban=(cv,w)=>{const L=cv.getLength(),n=Math.max(8,Math.ceil(L/.5));for(let i=0;i<n;i++){const a=cv.getPointAt(i/n),b=cv.getPointAt((i+1)/n),l=a.distanceTo(b),m=new THREE.Mesh(new THREE.BoxGeometry(w,.09,l+.04),bois);m.position.set((a.x+b.x)/2,Y,(a.z+b.z)/2);m.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);m.castShadow=m.receiveShadow=true;world.add(m);if(i%3===0){const t=cv.getTangentAt(i/n);pieu(a.x-t.z*w*.45,a.z+t.x*w*.45);pieu(a.x+t.z*w*.45,a.z-t.x*w*.45)}}};
 ruban(main,.95);ruban(bran,.8);
 {const e=bran.getPointAt(1),t=bran.getTangentAt(1),c=G.pavillon();c.position.set(e.x+t.x*2.2,0,e.z+t.z*2.2);c.rotation.y=Math.atan2(t.x,t.z)+.25;world.add(c)}
 /* emplacements : [courbe, position 0..1, côté] — irréguliers, alternés ; un côté qui touche la plage est retourné */
 const Lm=main.getLength(),Lb=bran.getLength(),SL=[];for(let k=0;k<9;k++)SL.push([main,Math.min(.97,(7.8+k*(Lm-9.8)/8)/Lm),k%2?-1:1]);for(let k=0;k<3;k++)SL.push([bran,Math.min(.9,(5+k*3.2)/Lb),k%2?1:-1]);
 const L=E.lots['~lagon']||[];
 SL.slice(0,LG.n).forEach(([cv,u,sd],l)=>{const a=cv.getPointAt(u),t=cv.getTangentAt(u);let nx=t.z*sd,nz=-t.x*sd,d=1.75;
  if(L[l]!=='e')return;const vx=a.x+nx*d,vz=a.z+nz*d,g=G.pilEau();g.position.set(vx,0,vz);g.rotation.y=Math.atan2(nx,nz);world.add(g);
  const hb=new THREE.Mesh(new THREE.BoxGeometry(2.6,2.4,2.6),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));hb.position.set(vx,1.2,vz);hb.userData.tap={t:'lot',k:{k:'~lagon',l}};world.add(hb);taps.push(hb)})}
function build(){const E=mvE(),own=E.own;
 scene.remove(world);world.traverse(o=>{if(o.isInstancedMesh)o.dispose()});world=new THREE.Group();scene.add(world);anims=[];cars=[];boats=[];planes=[];balloons=[];marks=[];
 labels.forEach(l=>l.el.remove());labels=[];taps=[];
 const resK=k=>{if(typeof window.mvRes!=='function')return false;const [a,b]=k.split(',').map(Number);return window.mvRes(a,b)};const col=tGeo.attributes.color;for(let q=0;q<tCell.length;q++){const lk=!own.has(tCell[q])&&!resK(tCell[q]);for(let v=0;v<3;v++){const i=(q*3+v)*3;let r=baseCol[i],g=baseCol[i+1],b=baseCol[i+2];if(lk){const y=(r+g+b)/3;r=(r*.45+y*.55)*.62;g=(g*.45+y*.55)*.66;b=(b*.45+y*.55)*.74}col.array[i]=r;col.array[i+1]=g;col.array[i+2]=b}}col.needsUpdate=true;
 const isRoad=(pi,pj)=>roadK(pi+','+pj);
 const rond=(vi,vj)=>isRoad(vi-1,vj-1)&&isRoad(vi,vj-1)&&isRoad(vi-1,vj)&&isRoad(vi,vj)&&rnd(vi,vj,77)<.6,ronds=new Set(),RR=[];
 const inst={},glows=[],put=(key,x,z,ry=0,s=1,y=null,dim=false)=>{(inst[key]=inst[key]||[]).push({x,z,ry,s,y:y===null?H(x,z):y,dim})};
 for(let pj=0;pj<N;pj++)for(let pi=0;pi<N;pi++){const b=bio(pi,pj),key=pi+','+pj,lk=!own.has(key)&&!resK(key),x0=-HALF+pi*8,z0=-HALF+pj*8;const lots=E.lots[key]||[];const busy=lots.filter(Boolean).length,urb='CVPBH'.includes(b),road=!lk&&roadK(key);
  const dens={F:34,M:12,N:10,P:3,D:5,K:4,L:8,B:2,V:2,C:2,I:4,A:2,J:44,E:2,G:3}[b]||0;
  for(let n=0;n<dens;n++){const x=x0+.6+rnd(pi,pj,n)*6.8,z=z0+.6+rnd(pj,pi,n+50)*6.8,h=H(x,z);if(h<.1)continue;if(surRoute(x,z))continue;
   if(!lk&&((urb&&busy>1)||lots.some(c=>BIGC.includes(c))||lots[Math.min(2,Math.max(0,Math.floor((z-z0-1)/2.1)))*3+Math.min(2,Math.max(0,Math.floor((x-x0-1)/2.1)))]))continue;
   const sc=.7+rnd(n,pi,pj)*.7;if(b==='D'||b==='E')put('cactus',x,z,0,sc,h,lk);else if(b==='K')put('roche',x,z,rnd(n,1),sc*1.4,h,lk);else if(b==='B'||b==='A'){}else if(b==='N'&&h>4.4){}
   else if(b==='N'||b==='M'||b==='G'||(b==='F'&&rnd(n,9)<.5)){put('pin',x,z,0,sc,h,lk);put('tronc',x,z,0,sc,h,lk)}else{put('feuil',x,z,0,sc,h,lk);put('tronc',x,z,0,sc,h,lk)}}
  if((b==='B'||b==='A')&&!lk)for(let n=0;n<3;n++){const x=x0+1+rnd(pi,n)*6,z=z0+1+rnd(n,pj)*6,h=H(x,z);if(h>.05&&!surRoute(x,z)){const p=palm(x,z);p.position.y=h;world.add(p)}}
  /* ville voisine grisée retirée (2026-12-14) : il veut un départ vide */
  if(road){RR.push([pi,pj]);
   if(false)cars.push(...[0].map(n=>({x0,z0,W:isRoad(pi-1,pj),Nn:isRoad(pi,pj-1),t:rnd(pi,pj,n)*28,v:1.3+rnd(n,pi)*.8,c:[0xd94f3d,0xf2f2f2,0x2f6fb3,0xf2b84b,0x2b2f36][Math.floor(rnd(pj,n)*5)],dir:n?1:-1})))}
  if(own.has(key)&&typeof window.mvNat==='function')for(let k=0;k<9;k++){if(lots[k]||!window.mvNat(key,k))continue;const [cx,cz]=lotPos(key,k,road);
   for(let n=0;n<4;n++){const a=rnd(pi*9+k,pj,n)*6.3,r=n?.35+rnd(k,n,pi)*.45:0,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,h=H(x,z),sc=.75+rnd(n,k,pj)*.5;if(h<.1)continue;
    if(b==='D'||b==='E'||b==='K')put('cactus',x,z,0,sc*.8,h);else if(b==='B'){if(n<2){const pm=palm(x,z);pm.position.y=h;world.add(pm)}}else if('FMNG'.includes(b)||rnd(n,k,9)<.35){put('pin',x,z,0,sc,h);put('tronc',x,z,0,sc,h)}else{put('feuil',x,z,0,sc,h);put('tronc',x,z,0,sc,h)}}}
  for(let k=0;k<9;k++){const c=window.mvEqVis&&lots[k]?mvEqVis(lots[k]):lots[k];if(!c)continue;const big=BIGC.includes(c),[cx,cz,face0]=lotPos(key,k,road),face=face0+((MVS.rot||{})[key+'|'+k]||0)*Math.PI/2,y=big?Math.max(.2,H(cx,cz)):H(cx,cz),v=Math.floor(rnd(cx,cz)*100),kk=kKey(c,v);
   if(kk){put(kk[0],cx,cz,face,kk[1],y);if(c==='b')put('ind/chimney-large',cx+.6,cz-.6,0,1.2,y);
    if((c==='h'||c==='v')&&!road){const fx=Math.sin(face),fz=Math.cos(face),sx=Math.cos(face),sz=-Math.sin(face);
     put('sub/path-stones-short',cx+fx*1.0,cz+fz*1.0,face,.3,y+.01);
     if(v%3===0)put('sub/planter',cx+fx*.85+sx*.6,cz+fz*.85+sz*.6,face,.5,y);
     if(v%2===0){put('sub/fence-1x2',cx-sx*1.0,cz-sz*1.0,face+Math.PI/2,1.3,y);put('sub/fence-1x2',cx+sx*1.0,cz+sz*1.0,face-Math.PI/2,1.3,y)}
     put(v%4<2?'sub/tree-small':'sub/tree-large',cx-fx*.9+sx*.8,cz-fz*.9+sz*.8,0,.42,y)}
    else if((c==='h'||c==='v')&&road)put('sub/driveway-short',cx+Math.sin(face)*1.05,cz+Math.cos(face)*1.05,face,.45,y+.01);
    continue}
   const o=proc(c,v);if(!o)continue;o.position.set(cx,y,cz);o.rotation.y=big||c==='X'?face-face0:face;world.add(o);
   const u=o.userData;if(u.neon){anims.push({neon:u.neon,spade:u.spade});if('K4567890'.includes(c))for(const [dx,dz] of [[-2,2.9],[-1,2.9],[1,2.9],[2,2.9],[0,.4]])glows.push([cx+dx,y+(dz<1?2.1:1.05),cz+dz,0xffd27a,dz<1?3.2:1]);u.rot=null}if(u.win)anims.push({win:u.win});if(u.rot)anims.push(u.rot);if(u.beam)anims.push({beam:u.beam});if(u.blink){anims.push({blink:u.blink});glows.push([cx,y+26.1,cz,0xff4a3a,3])}if(u.wheel)anims.push({wheel:u.wheel,cabs:u.cabs});if(u.ski)anims.push({ski:u.ski});
   if(c==='J'){const pl=G.avion();world.add(pl);planes.push({g:pl,cx,cz,y})}}
  if(!lk&&typeof mvCasK==='function'&&key===mvCasK()){const cc=lots.find(x=>/\d/.test(x||''));const lv=cc?casL(cc):1;if(cc&&!BIGC.includes(cc)){const [,zr2]=lotPos(key,7,road),[,zr0]=lotPos(key,1,road),xm=x0+4+(road?0:-.2);const gj=G.jardinCas(lv);gj.position.set(xm,H(xm,zr0),zr0);gj.rotation.y=Math.PI;world.add(gj);}}
  if(lk&&b==='~')continue}
 /* nuages sur les terres lointaines retirés (2026-12-14 : trop lourd) */
RSET=new Set();RCH=[];roadNet(put,glows,own);
 /* 2 voitures qui roulent sur tout le réseau, au hasard des carrefours (son ask 2026-12-14 17:58 : peu, pour ne pas voir qu'elles tournent en rond) */
 if(RCH.length)[[0xc8463a,1.5],[0xeeeeea,1.8]].forEach(([c,v],n)=>{const ci=Math.floor(Math.random()*RCH.length);cars.push({ch:ci,d:Math.random()*RCH[ci].L,dir:n?1:-1,v,c,yaw:null})});pilotisEau(E,own);
 ronds.forEach(k=>{const [vi,vj]=k.split(',').map(Number),x=-HALF+vi*8,z=-HALF+vj*8;put('road/road-roundabout',x,z,0,2,RY(x,z)+.005);if(rnd(vi,vj,5)<.5)put('road/sign-highway',x+1.4,z+1.4,Math.PI/4,.5,RY(x+1.4,z+1.4))});
 {const rc=(MVS.rec||[]).filter(r=>r.t>Date.now()-5000&&r.l>=0);for(const r of rc){const L=E.lots[r.k]||[],b=bio(...r.k.split(',').map(Number)),rd=roadK(r.k);const [x,z]=lotPos(r.k,r.l,rd),y=H(x,z);
  put('road/construction-barrier',x+1.05,z,0,.4,y);put('road/construction-barrier',x-1.05,z,0,.4,y);put('road/construction-light',x+1.05,z+.5,0,.15,y);
  for(const [dx,dz] of [[.9,.95],[-.9,.95],[.9,-.95],[-.9,-.95],[0,1.05],[0,-1.05]])put('road/construction-cone',x+dx,z+dz,0,.22,y)}}
 for(const key in inst){const L=inst[key];let geo,mat,bb,base=1;if(TR[key])[geo,mat]=TR[key];else{const m=MOD[key];if(!m)continue;geo=m.geo;mat=m.mat;bb=m.bb;base=1/Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z)}
  const im=new THREE.InstancedMesh(geo,mat,L.length);im.castShadow=true;im.receiveShadow=true;const o=new THREE.Object3D(),cc=new THREE.Color();
  L.forEach((p,n)=>{const sc=p.s*base;o.position.set(p.x,p.y-(bb?bb.min.y*sc:0),p.z);o.rotation.set(0,p.ry,0);o.scale.setScalar(sc);o.updateMatrix();im.setMatrixAt(n,o.matrix);if(TR[key]||L.some(q=>q.dim))im.setColorAt(n,cc.setScalar(p.dim?(TR[key]?.45:.5):1))});world.add(im)}
 const gt=glowTex();glows.forEach(([x,y,z,c,sz])=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));sp.position.set(x,y,z);sp.scale.setScalar(sz);world.add(sp);anims.push({glow:sp})});
 cars.forEach(k=>{const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(.5,.18,.28),M(k.c,{roughness:.4}),0,.14,0));g.add(mesh(new THREE.BoxGeometry(.28,.15,.24),M(0x26323d,{roughness:.2}),-.03,.3,0));
  const hl=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,color:0xfff2c0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));hl.position.set(.35,.15,0);hl.scale.setScalar(.6);g.add(hl);k.hl=hl;k.g=g;world.add(g)});
 gens=[];walkers=[];
 /* passants qui sortent de chez eux, vont au casino / à la mairie / à l'hôpital… par les rues, entrent, puis rentrent (son idée 2026-12-14 10:07) */
 {const S=RSET,cells=[...S].map(c=>c.split(',').map(Number)),cw=(gx,gz)=>[-HALF+gx+.5,-HALF+gz+.5],homes=[],dests=[],HAB=typeof MV_HAB!=='undefined'?MV_HAB:{};
  const near=(x,z)=>{let b=null,bd=1e9;for(const c of cells){const [cx,cz]=cw(c[0],c[1]),d=(cx-x)**2+(cz-z)**2;if(d<bd){bd=d;b=c}}return bd<30?b:null};
  if(cells.length)for(const key of own){const L=E.lots[key]||[];if(!roadK(key))continue;for(let l=0;l<9;l++){const c0=L[l];if(!c0)continue;const c=window.mvEqVis?mvEqVis(c0):c0,big=BIGC.includes(c);
   const [x,z,f0]=big?[-HALF+(+key.split(',')[0])*8+4,-HALF+(+key.split(',')[1])*8+4,0]:lotPos(key,l,true),face=f0+((MVS.rot||{})[key+'|'+l]||0)*Math.PI/2,dr=big?2.6:.95,door=[x+Math.sin(face)*dr,z+Math.cos(face)*dr],rc=near(door[0],door[1]);if(!rc)continue;
   const pt={door,rc,cas:/\d|K/.test(c)};if(HAB[c0]||HAB[c])homes.push(pt);else if(!'βϐϑpGrlsjdx'.includes(c0))dests.push(pt)}}
  const path=(a,b)=>{const k0=a.join(','),k1=b.join(','),prev=new Map([[k0,null]]),Q=[a];while(Q.length){const [x,z]=Q.shift(),k=x+','+z;if(k===k1)break;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=(x+dx)+','+(z+dz);if(S.has(n)&&!prev.has(n)){prev.set(n,k);Q.push([x+dx,z+dz])}}}
   if(!prev.has(k1))return null;const out=[];for(let k=k1;k;k=prev.get(k))out.unshift(k.split(',').map(Number));return out};
  const route=(A,B)=>{const P=path(A.rc,B.rc);if(!P)return null;const pts=P.map(c=>cw(c[0],c[1])),o=[];for(let i=0;i<pts.length;i++){const p0=pts[Math.max(0,i-1)],p1=pts[Math.min(pts.length-1,i+1)];let dx=p1[0]-p0[0],dz=p1[1]-p0[1];const l=Math.hypot(dx,dz)||1;o.push([pts[i][0]-dz/l*.36,pts[i][1]+dx/l*.36])}return [A.door,...o,B.door]};
  const casD=dests.filter(d=>d.cas),othD=dests.filter(d=>!d.cas);
  if(false)for(let q=0;q<Math.min(12,homes.length);q++){const h=homes[q%homes.length],o=G.perso(Math.floor(rnd(q,7,3)*1000));o.traverse(m=>{if(m.isMesh)m.castShadow=true});o.visible=false;world.add(o);
   walkers.push({o,h,st:'in',w:rnd(q,5)*60,pts:null,i:0,u:0,v:.7+rnd(q,9)*.35,pick:()=>{const L=casD.length&&(!othD.length||Math.random()<.5)?casD:othD;return L[Math.floor(Math.random()*L.length)]},route})}}
 if(false){let cnt=0;for(const key of own){if(cnt>=40)break;const L=E.lots[key]||[],busy=L.filter(Boolean).length,b=bio(...key.split(',').map(Number));if(busy<2||'NMGI'.includes(b))continue;
   const [pi,pj]=key.split(',').map(Number),nb='CVH'.includes(b)?2:1;for(let q=0;q<nb&&cnt<40;q++){const o=G.perso(Math.floor(rnd(pi,pj,q+11)*1000));o.traverse(m=>{if(m.isMesh)m.castShadow=true});world.add(o);const mx={update:d=>o.userData.marche(d)};mx.update(rnd(pi,pj,q)*2);
    gens.push({o,mx,x0:-HALF+pi*8,z0:-HALF+pj*8,s:rnd(pj,pi,q)*25.2,v:(.55+rnd(q,pi,pj)*.3)*(q%2?1:-1)});cnt++}}}
 for(let n=0;n<Math.min(E.yachts,30);n++){const g=G.yacht();world.add(g);const [x,z]=merPt();const b={g,x,z,h:Math.random()*6.3,v:1+Math.random()*1.3};merCible(b);boats.push(b)}
 /* montgolfières retirées (son ask 11:22 : ça fait cheap) */for(let n=0;n<0;n++){const g=G.ballon([0xd94f3d,0xf2b84b,0x2f6fb3,0x4caf7a,0x9b59b6][n%5]);world.add(g);balloons.push({g,a:rnd(n,4)*6.28,r:10+rnd(n,5)*30,h:12+rnd(n,6)*8,v:.03+rnd(n,8)*.03})}
 for(let n=0;n<7;n++){const g=new THREE.Group();for(let q=0;q<4;q++)g.add(mesh(new THREE.IcosahedronGeometry(1.2+rnd(n,q)*1.1,0),M(0xffffff,{roughness:1}),q*1.5-2.2,rnd(q,n)*.6,rnd(n,q+4)-.5));g.position.set(-70+rnd(n,1)*140,32+rnd(n,2)*6,-50+rnd(n,3)*100);world.add(g);anims.push({cloud:g,v:.25+rnd(n,5)*.3})}
 // terrains à vendre : petits panneaux 3D (son ask 2026-12-14 : plus d'étiquettes), touchés = fiche du terrain ; casino touché = sa fiche
 mvAchetables().forEach(a=>{const [pi,pj]=a.k.split(',').map(Number),x=-HALF+pi*8+4,z=-HALF+pj*8+4,g=G.vente(a.ok&&!a.prix?'OFFERT':mvFmt(a.prix));g.position.set(x,Math.max(0,H(x,z)),z);g.rotation.y=.59;g.userData.tap={t:'ter',k:a.k};{const hb=new THREE.Mesh(new THREE.BoxGeometry(2.2,2.6,1),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));hb.position.y=1.3;g.add(hb)}world.add(g);taps.push(g)});
 {const ck=typeof mvCasK==='function'?mvCasK():null,L=ck&&E.lots[ck];const c=L&&L.find(x=>/\d/.test(x||''));if(c&&typeof mvCasPeut==='function'&&mvCasPeut()){const big=BIGC.includes(c),lv=casL(c);const [x,z]=big?[-HALF+(+ck.split(',')[0])*8+4,-HALF+(+ck.split(',')[1])*8+4]:lotPos(ck,4,roadK(ck));
  const l={x,z,y:H(x,z)+(big?(lv>=10?10.5:lv>=8?8:lv>=6?6.5:3.6):2)};l.el=document.createElement('button');l.el.type='button';l.el.className='mvcup';l.el.dataset.mvcasopen='1';l.el.textContent='⬆';l.el.setAttribute('aria-label','Améliorer le casino');wrap.appendChild(l.el);labels.push(l)}}
 // anneaux dorés sur les achats depuis la dernière visite
 for(const s of (MVS.rec||[]).filter(r=>r.t>Date.now()-5000)){if(!s.k)continue;let x,z,y;if(s.l===-1){[x,z]=[-HALF+(+s.k.split(',')[0])*8+4,-HALF+(+s.k.split(',')[1])*8+4]}else{const lots=E.lots[s.k]||[],busy=lots.filter(Boolean).length,b=bio(...s.k.split(',').map(Number));[x,z]=lotPos(s.k,s.l,roadK(s.k))}y=H(x,z)+.15;
  const r=new THREE.Mesh(new THREE.RingGeometry(s.l===-1?3.6:1.1,s.l===-1?3.9:1.35,40),new THREE.MeshBasicMaterial({color:0xf2b84b,transparent:true,side:THREE.DoubleSide,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.set(x,y,z);world.add(r);marks.push({r,t0:t})}
 {const rr=(MVS.rec||[]).filter(r=>r.t>Date.now()-5000);if(rr.length){clearTimeout(build.tm);build.tm=setTimeout(()=>{if(running&&!picks.length)window.MV3D.refresh(true)},Math.max(...rr.map(r=>r.t))+5500-Date.now())}}
 return E}
function focus(E){let x=0,z=0,n=0;E.own.forEach(k=>{const [i,j]=k.split(',').map(Number);x+=-HALF+i*8+4;z+=-HALF+j*8+4;n++});if(!n){x=-HALF+(6+OF)*8+4;z=x;n=1}else{x/=n;z/=n}
 const d=Math.min(140,30+Math.sqrt(n)*11);ctl.target.set(x,0,z);cam.position.set(x+d*.5,d*.75,z+d*.75);ctl.update()}
const sky=new THREE.Color(),DAY=new THREE.Color(0x87c6e8),NIGHT=new THREE.Color(0x0b1430),SUN=new THREE.Color(0xfff2d6),MOON=new THREE.Color(0x8fa8ff),v3=new THREE.Vector3();
function loop(){if(!running)return;const now=performance.now(),dt=Math.min(.05,(now-tPrev)/1000||0);tPrev=now;t+=dt;
 const dh=new Date(),hh=dh.getHours()+dh.getMinutes()/60,nt=hh<12?1-ss(6,8,hh):ss(19,21,hh);
 sky.copy(DAY).lerp(NIGHT,nt);scene.background=sky;scene.fog.color.copy(sky);sun.color.copy(SUN).lerp(MOON,nt);sun.intensity=2.4-1.9*nt;hemi.intensity=1.1-.75*nt;
 sun.position.set(ctl.target.x+30,45,ctl.target.z+20);sun.target.position.copy(ctl.target);
 for(let i=0;i<sP.count;i++){const x=sP.getX(i),z=sP.getZ(i);sP.setY(i,Math.sin(x*.35+t*1.1)*.035+Math.cos(z*.3+t*.9)*.035-.06)}sP.needsUpdate=true;
 for(const a of anims){if(a.isObject3D)a.rotation.z+=dt*2.2;if(a.beam){a.beam.rotation.y+=dt*1.2;a.beam.children[0].material.opacity=.22*nt}
  if(a.wheel){a.wheel.rotation.z+=dt*.25;for(const c of a.cabs)c.rotation.z=-a.wheel.rotation.z}if(a.blink)a.blink.visible=Math.floor(t*1.5)%2===0;if(a.glow)a.glow.material.opacity=nt*.95;
  if(a.win)a.win.emissiveIntensity=nt*1.3;if(a.neon){a.neon.emissiveIntensity=.5+nt*1.2+.25*Math.sin(t*5)*(nt>.3?1:0);if(a.spade)a.spade.rotation.y+=dt*.8}
  if(a.cloud){a.cloud.position.x+=a.v*dt;if(a.cloud.position.x>80)a.cloud.position.x=-80}
  if(a.ski)a.ski.cab.forEach((c,k)=>{const f=((t*.08+k/4)%1);c.position.lerpVectors(a.ski.a,a.ski.b,f).y-=.25})}
 for(const k of cars){let C=RCH[k.ch];k.d+=k.v*dt*k.dir;
  for(let g=0;g<4&&(k.d<0||k.d>C.L);g++){if(C.closed){k.d=(k.d+C.L)%C.L;break}const ex=k.d>C.L?C.b:C.a,rest=k.d>C.L?k.d-C.L:-k.d,
   opts=RCH.map((h,n)=>n).filter(n=>n!==k.ch&&(RCH[n].a===ex||RCH[n].b===ex)),n=opts.length?opts[Math.floor(Math.random()*opts.length)]:k.ch;
   C=RCH[n];k.ch=n;if(!opts.length){if(ex===C.b){k.dir=-1;k.d=C.L-rest}else{k.dir=1;k.d=rest}}else if(C.a===ex){k.dir=1;k.d=rest}else{k.dir=-1;k.d=C.L-rest}}
  const D=C.D;let lo=0,hi=D.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(D[m]<=k.d)lo=m;else hi=m}const f=Math.min(1,Math.max(0,(k.d-D[lo])/((D[hi]-D[lo])||1)));
  const tx=(C.T[lo][0]+(C.T[hi][0]-C.T[lo][0])*f)*k.dir,tz=(C.T[lo][1]+(C.T[hi][1]-C.T[lo][1])*f)*k.dir,o=.24;
  const x=C.S[lo][0]+(C.S[hi][0]-C.S[lo][0])*f-tz*o,z=C.S[lo][1]+(C.S[hi][1]-C.S[lo][1])*f+tx*o,y=C.Y[lo]+(C.Y[hi]-C.Y[lo])*f;
  const r=Math.atan2(-tz,tx);if(k.yaw===null)k.yaw=r;let dr=r-k.yaw;while(dr>Math.PI)dr-=2*Math.PI;while(dr<-Math.PI)dr+=2*Math.PI;k.yaw+=dr*Math.min(1,dt*8);
  k.g.position.set(x,y,z);k.g.rotation.y=k.yaw;k.hl.material.opacity=nt*.9}
 for(const w of walkers){
  if(w.st==='in'||w.st==='at'){w.w-=dt;if(w.w>0)continue;const dst=w.st==='in'?w.pick():w.h,src=w.st==='in'?w.h:w.cur;const r=dst&&w.route(src,dst);if(!r||r.length<2){w.w=20;continue}
   w.pts=r;w.i=0;w.u=0;w.cur=dst;w.back=w.st==='at';const a=r[0],b=r[1],yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);w.d=porte(a[0]-Math.sin(yaw)*.3,a[1]-Math.cos(yaw)*.3,yaw);w.st='dOut';w.t=0;w.yaw=yaw}
  if(w.st==='dOut'||w.st==='dIn'){w.t+=dt;const D=w.d,t=w.t,out=w.st==='dOut';D.scale.setScalar(Math.min(1,t/.15,Math.max(0,(1.35-t)/.15)));D.userData.leaf.rotation.y=-1.7*Math.min(1,t/.3,Math.max(0,(1.05-t)/.25));
   const A=out?[D.position.x,D.position.z]:w.pts[w.pts.length-1],B=out?w.pts[0]:[D.position.x+Math.sin(w.yaw)*.12,D.position.z+Math.cos(w.yaw)*.12],f=Math.min(1,Math.max(0,(t-(out?.25:0))/.55)),x=A[0]+(B[0]-A[0])*f,z=A[1]+(B[1]-A[1])*f;
   w.o.visible=out?t>.25:t<.62;w.o.position.set(x,Math.max(.21,H(x,z))+.02,z);w.o.rotation.y=w.yaw;if(f>0&&f<1)w.o.userData.marche&&w.o.userData.marche(dt*1.4);
   if(t>=1.35){world.remove(D);w.d=null;if(out)w.st='go';else{w.o.visible=false;w.st=w.back?'in':'at';w.w=w.back?180+Math.random()*420:300+Math.random()*600}}continue}
  const a=w.pts[w.i],b=w.pts[w.i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1])||.01;w.u+=w.v*dt;while(w.u>=L&&w.i<w.pts.length-2){w.u-=Math.hypot(w.pts[w.i+1][0]-w.pts[w.i][0],w.pts[w.i+1][1]-w.pts[w.i][1])||.01;w.i++}
  const A=w.pts[w.i],B=w.pts[w.i+1],LL=Math.hypot(B[0]-A[0],B[1]-A[1])||.01;if(w.i>=w.pts.length-2&&w.u>=LL){const yaw=Math.atan2(B[0]-A[0],B[1]-A[1]);w.yaw=yaw;w.d=porte(B[0]+Math.sin(yaw)*.3,B[1]+Math.cos(yaw)*.3,yaw);w.st='dIn';w.t=0;continue}
  const f=Math.min(1,w.u/LL),x=A[0]+(B[0]-A[0])*f,z=A[1]+(B[1]-A[1])*f;w.o.visible=true;w.o.position.set(x,Math.max(.21,H(x,z))+.02,z);w.o.rotation.y=Math.atan2(B[0]-A[0],B[1]-A[1]);w.o.userData.marche&&w.o.userData.marche(dt*w.v*1.6)}
 for(const g of gens){g.s=((g.s+g.v*dt)%25.2+25.2)%25.2;const side=Math.floor(g.s/6.3),f=g.s%6.3,a=.85,b=7.15;let x,z,r;
  if(side===0){x=g.x0+a+f;z=g.z0+a;r=Math.PI/2}else if(side===1){x=g.x0+b;z=g.z0+a+f;r=0}else if(side===2){x=g.x0+b-f;z=g.z0+b;r=-Math.PI/2}else{x=g.x0+a;z=g.z0+b-f;r=Math.PI}
  if(g.v<0)r+=Math.PI;g.o.position.set(x,Math.max(.21,H(x,z)),z);g.o.rotation.y=r;g.mx.update(dt*Math.abs(g.v)*1.6)}
 for(const b of boats){const dx=b.tx-b.x,dz=b.tz-b.z,d=Math.hypot(dx,dz);if(d<3)merCible(b);let da=Math.atan2(dz,dx)-b.h;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;b.h+=Math.max(-.35*dt,Math.min(.35*dt,da));
  const nx=b.x+Math.cos(b.h)*b.v*dt,nz=b.z+Math.sin(b.h)*b.v*dt;if(H(b.x+Math.cos(b.h)*3,b.z+Math.sin(b.h)*3)>-.35){merCible(b);b.h+=.6*dt}else{b.x=nx;b.z=nz}
  b.g.position.set(b.x,.05+Math.sin(t*2+b.v*9)*.05,b.z);b.g.rotation.y=-b.h}
 for(const p of planes){const a=t*.15,R=26;p.g.position.set(p.cx+Math.cos(a)*R,p.y+9+Math.sin(a*2)*2,p.cz+Math.sin(a)*R*.6);p.g.rotation.y=-a-Math.PI/2}
 for(const b of balloons){b.a+=b.v*dt;b.g.position.set(ctl.target.x*.2+Math.cos(b.a)*b.r,b.h+Math.sin(t*.5+b.r)*.6,ctl.target.z*.2+Math.sin(b.a)*b.r*.7)}
 for(const m of marks){const e=t-m.t0;m.r.material.opacity=e<8?.9*(.6+.4*Math.sin(e*4)):Math.max(0,.9-(e-8)*.3);m.r.scale.setScalar(1+.06*Math.sin(e*4))}
 {const lim=HALF+2,tx=Math.max(-lim,Math.min(lim,ctl.target.x)),tz=Math.max(-lim,Math.min(lim,ctl.target.z));if(tx!==ctl.target.x||tz!==ctl.target.z){cam.position.x+=tx-ctl.target.x;cam.position.z+=tz-ctl.target.z;ctl.target.x=tx;ctl.target.z=tz}}
 ctl.update();ren.render(scene,cam);
 const w=wrap.clientWidth,h=wrap.clientHeight;for(const l of picks){v3.set(l.x,l.y,l.z).project(cam);const vis=v3.z<1&&Math.abs(v3.x)<1.1&&Math.abs(v3.y)<1.1;l.el.style.display=vis?'':'none';if(vis)l.el.style.transform=`translate(${(v3.x+1)/2*w-17}px,${(1-v3.y)/2*h-17}px)`}
 for(const l of labels){v3.set(l.x,l.y,l.z).project(cam);const vis=v3.z<1&&Math.abs(v3.x)<1.1&&Math.abs(v3.y)<1.1;l.el.style.display=vis?'':'none';if(vis)l.el.style.transform=`translate(${(v3.x+1)/2*w}px,${(1-v3.y)/2*h}px) translate(-50%,-50%)`}
 requestAnimationFrame(loop)}
const THUMB={};
function thumb(code){if(window.mvEqVis)code=mvEqVis(code);if(THUMB[code])return THUMB[code];try{const r=thumb.r||(thumb.r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}));r.setSize(120,120);r.toneMapping=THREE.ACESFilmicToneMapping;
 const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x667788,1.6));const dl=new THREE.DirectionalLight(0xffffff,2.2);dl.position.set(5,8,6);sc.add(dl);const c=new THREE.PerspectiveCamera(30,1,.1,300);
 const o=itemObj(code);sc.add(o);const bb=new THREE.Box3().setFromObject(o);if(bb.isEmpty())return'';const sz=bb.getSize(new THREE.Vector3()),ce=bb.getCenter(new THREE.Vector3()),d=Math.max(sz.x,sz.y,sz.z)*2.1+.5;
 c.position.set(ce.x+d*.62,ce.y+d*.5,ce.z+d*.62);c.lookAt(ce);r.render(sc,c);return THUMB[code]=r.domElement.toDataURL('image/png')}catch(e){return''}}
/* vignette « Nouveau terrain » (son ask 15/12 22:31 : visuel fidèle, pas une icône dessinée) : le vrai bout d'île du terrain k, en maquette, avec son panneau À VENDRE */
function thumbTer(k,txt){const ck='ter|'+k+'|'+txt;if(THUMB[ck])return THUMB[ck];try{const r=thumb.r||(thumb.r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}));r.setSize(120,120);r.toneMapping=THREE.ACESFilmicToneMapping;
 const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x667788,1.6));const dl=new THREE.DirectionalLight(0xffffff,2.2);dl.position.set(5,8,6);sc.add(dl);const c=new THREE.PerspectiveCamera(30,1,.1,300);
 const [pi,pj]=k.split(',').map(Number),x0=-HALF+pi*8,z0=-HALF+pj*8,R=16,st=8/R,B=-.9,hh=(x,z)=>Math.max(-.02,H(x,z)),pos=[],col=[],tri=(a,b,d,cl)=>{for(const q of [a,b,d]){pos.push(q[0]-x0-4,q[1],q[2]-z0-4);col.push(...(cl||q[3]))}};
 const P=(x,z)=>{const h=hh(x,z),v=H(x,z)<0?new THREE.Color(0x3aa6c9):tcolDoux(x,z,h);return[x,h,z,[v.r,v.g,v.b]]};
 for(let a=0;a<R;a++)for(let b=0;b<R;b++){const p=[P(x0+a*st,z0+b*st),P(x0+(a+1)*st,z0+b*st),P(x0+(a+1)*st,z0+(b+1)*st),P(x0+a*st,z0+(b+1)*st)];tri(p[0],p[3],p[1]);tri(p[1],p[3],p[2])}
 const S1=[.55,.38,.24],S2=[.45,.3,.19],side=(xa,za,xb,zb,cl)=>{for(let i=0;i<R;i++){const t0=i/R,t1=(i+1)/R,ax=xa+(xb-xa)*t0,az=za+(zb-za)*t0,bx=xa+(xb-xa)*t1,bz=za+(zb-za)*t1,A=[ax,hh(ax,az),az],Bq=[bx,hh(bx,bz),bz],A0=[ax,B,az],B0=[bx,B,bz];tri(A,A0,Bq,cl);tri(Bq,A0,B0,cl)}};
 side(x0,z0+8,x0+8,z0+8,S1);side(x0+8,z0+8,x0+8,z0,S2);side(x0+8,z0,x0,z0,S2);side(x0,z0,x0,z0+8,S1);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
 const o=new THREE.Group();o.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95,side:THREE.DoubleSide})));
 const b=bio(pi,pj),dens=Math.min(10,{F:34,M:12,N:10,P:3,D:5,K:4,L:8,B:2,V:2,C:2,I:4,A:2,J:44,E:2,G:3}[b]||0);let nT=0;
 for(let n=0;n<40&&nT<dens;n++){const x=x0+.6+rnd(pi,pj,n)*6.8,z=z0+.6+rnd(pj,pi,n+50)*6.8,h=H(x,z);if(h<.1||Math.hypot(x-x0-4,z-z0-4)<2)continue;nT++;const s=.7+rnd(n,pi,pj)*.7,add=key=>{const m=new THREE.Mesh(TR[key][0],TR[key][1]);m.position.set(x-x0-4,h,z-z0-4);m.scale.setScalar(s);o.add(m)};
  if(b==='D'||b==='E')add('cactus');else if(b==='K')add('roche');else if(b==='B'||b==='A'){}else if(b==='N'||b==='M'||b==='G'||(b==='F'&&rnd(n,9)<.5)){add('pin');add('tronc')}else{add('feuil');add('tronc')}}
 const v=G.vente(txt);v.position.set(0,Math.max(0,H(x0+4,z0+4)),0);v.rotation.y=.785;v.scale.multiplyScalar(1.3);o.add(v);sc.add(o);
 const ce=new THREE.Vector3(0,-.1,0),d=21;c.position.set(ce.x+d*.62,ce.y+d*.55,ce.z+d*.62);c.lookAt(ce);r.render(sc,c);g.dispose();return THUMB[ck]=r.domElement.toDataURL('image/png')}catch(e){console.warn(e);return''}}
/* ===== CHANTIER (son ask 16/12 01:49) : 3 s d'animation quand un logement est amélioré (ex. tente → cabane) : poussière, échafaudage en bois, 2 ouvriers casqués au marteau, le bâtiment monte puis rebondit. Purement visuel. ===== */
function ouvrier(sd,side){/* v2 (son 02:05 « on dirait des Playmobil ») : proportions d'adulte (petite tête, corps fin), gilet orange à bandes, casque à visière, bottes */
 const g=new THREE.Group(),K=M([0xe0b08a,0xc48a62,0x8d5a3b][sd%3],{roughness:.7}),PA=M(sd%2?0x3a4250:0x5a4a38,{roughness:.9}),SH=M(sd%2?0x8a99a8:0x6f7f8f,{roughness:.85}),VE=M(0xf06a14,{roughness:.6}),RF=M(0xd8dde2,{metalness:.5,roughness:.3}),BT=M(0x3b2a1c,{roughness:.8}),HE=M(sd%2?0xf2f2ee:0xf2c230,{roughness:.45});
 const cap=(r,l,m)=>new THREE.Mesh(new THREE.CapsuleGeometry(r,l,4,8),m);
 const leg=x=>{const p=new THREE.Group();p.position.set(x,.4,0);const a=cap(.028,.3,PA);a.position.y=-.18;p.add(a);p.add(mesh(new THREE.BoxGeometry(.06,.045,.1),BT,0,-.38,.018));g.add(p);return p};
 const lL=leg(-.04),lR=leg(.04);
 const to=cap(.058,.17,SH);to.position.y=.56;g.add(to);g.add(mesh(new THREE.BoxGeometry(.125,.2,.1),VE,0,.565,0));
 for(const y of [.5,.6])g.add(mesh(new THREE.BoxGeometry(.128,.018,.103),RF,0,y,0));
 g.add(mesh(new THREE.BoxGeometry(.13,.03,.11),M(0x4a3520),0,.43,0));
 g.add(mesh(new THREE.CylinderGeometry(.022,.025,.04,8),K,0,.69,0));
 const hd=new THREE.Mesh(new THREE.SphereGeometry(.048,14,12),K);hd.scale.set(.92,1.08,.95);hd.position.y=.74;g.add(hd);
 g.add(mesh(new THREE.SphereGeometry(.054,14,8,0,Math.PI*2,0,Math.PI/2),HE,0,.758,0));{const br=mesh(new THREE.CylinderGeometry(.062,.064,.008,16),HE,0,.76,.012);g.add(br)}
 const arm=x=>{const p=new THREE.Group();p.position.set(x,.655,0);const a=cap(.02,.2,SH);a.position.y=-.12;p.add(a);p.add(mesh(new THREE.SphereGeometry(.022,8,6),K,0,-.25,0));g.add(p);return p};
 const aL=arm(-.083),aR=arm(.083);aL.rotation.z=.08;aR.rotation.z=-.08;
 const hm=new THREE.Group();hm.position.set(0,-.25,0);hm.add(mesh(new THREE.CylinderGeometry(.008,.009,.16,6),M(0x7a4e2c),0,0,.07).rotateX(Math.PI/2));hm.add(mesh(new THREE.BoxGeometry(.028,.028,.07),M(0x55595f,{metalness:.7,roughness:.35}),0,0,.15).rotateY(Math.PI/2));aR.add(hm);
 g.traverse(m=>{if(m.isMesh)m.castShadow=true});
 let ph=sd%7;g.userData.tape=d=>{ph+=d*(7+sd%3);const s=Math.max(0,Math.sin(ph));aR.rotation.x=-.9-s*1.0;aL.rotation.x=-.55;lL.rotation.x=.12;lR.rotation.x=-.12;g.rotation.x=0;to.rotation.x=-s*.06};return g}
function chantier(k,l,D=3.2){try{if(!scene||!world)return;const rd=roadK(k),[cx,cz]=lotPos(k,l,rd),y=H(cx,cz),find=()=>world.children.find(o=>!o.isInstancedMesh&&Math.abs(o.position.x-cx)<.05&&Math.abs(o.position.z-cz)<.05);
 let tg=find();if(!tg)return;const bb=new THREE.Box3().setFromObject(tg),sz=bb.getSize(new THREE.Vector3()),w=Math.max(.9,Math.min(1.8,Math.max(sz.x,sz.z)+.1)),hgt=Math.max(.8,Math.min(2.2,sz.y+.2));
 const S=new THREE.Group();S.position.set(cx,y,cz);scene.add(S);const W=M(0xb98a52,{roughness:.9}),W2=M(0x9a6c3c,{roughness:.9}),h2=w/2;
 S.add(mesh(new THREE.BoxGeometry(w+.3,.04,w+.3),M(0x8a6a48,{roughness:1}),0,.02,0));
 const sc=new THREE.Group();S.add(sc);for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])sc.add(mesh(new THREE.BoxGeometry(.05,hgt,.05),W,a*h2,hgt/2,b*h2));
 for(const yy of [hgt*.45,hgt*.9]){sc.add(mesh(new THREE.BoxGeometry(w+.08,.035,.06),W2,0,yy,h2));sc.add(mesh(new THREE.BoxGeometry(w+.08,.035,.06),W2,0,yy,-h2));sc.add(mesh(new THREE.BoxGeometry(.06,.035,w+.08),W2,h2,yy,0));sc.add(mesh(new THREE.BoxGeometry(.06,.035,w+.08),W2,-h2,yy,0))}
 sc.add(mesh(new THREE.BoxGeometry(w*.9,.03,.22),W,0,hgt*.45,h2+.13));
 {const d=Math.hypot(w,w);const x1=mesh(new THREE.BoxGeometry(.03,d*.62,.03),W2,0,hgt*.45,-h2);x1.rotation.z=Math.atan2(w,hgt*.9)*.0+Math.PI/4;sc.add(x1)}
 sc.add(mesh(new THREE.BoxGeometry(.3,.12,.18),M(0xc98a4a),h2+.35,.06,-h2+.1));sc.add(mesh(new THREE.BoxGeometry(.28,.05,.16),M(0xd7a86a),h2+.36,.15,-h2+.12));
 const o1=ouvrier(3,1),o2=ouvrier(22,-1);o1.position.set(-h2-.3,0,h2*.75);o1.rotation.y=Math.PI/2;o2.position.set(h2*.3,0,h2+.3);o2.rotation.y=Math.PI;/* pas d'ouvriers (son ask 16/12 02:13 : « trop Playmobil ») */;
 const dust=[],DM=new THREE.MeshStandardMaterial({color:0xd9c7a8,transparent:true,opacity:.8,roughness:1});
 const puff=(n,r)=>{for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.07+Math.random()*.07,0),DM.clone());const a=Math.random()*6.28;m.position.set(Math.cos(a)*r*Math.random(),.1,Math.sin(a)*r*Math.random());m.userData.v=[Math.cos(a)*.6,.5+Math.random()*.6,Math.sin(a)*.6];m.userData.t=0;S.add(m);dust.push(m)}};puff(7,w*.55);
 const t0=performance.now();let last=t0,pf=0;const step=now=>{const t=(now-t0)/1000,dt=Math.min(.05,(now-last)/1000);last=now;tg=find()||tg;
  const q=Math.min(1,t/(D-.6));if(t<D-.6){tg.visible=true;tg.scale.set(1,Math.max(.02,q*q*(3-2*q)),1)}
  o1.userData.tape(dt);o2.userData.tape(dt);if(t>pf&&t<D-.8){pf=t+.6;puff(1,w*.5)}
  for(const m of dust){m.userData.t+=dt;m.position.x+=m.userData.v[0]*dt;m.position.y+=m.userData.v[1]*dt;m.position.z+=m.userData.v[2]*dt;m.scale.multiplyScalar(1+dt*.9);m.material.opacity=Math.max(0,.8-m.userData.t*.7)}
  if(t>=D-.6){const e=(t-(D-.6))/.6;sc.position.y=-e*hgt*1.1;sc.visible=e<1;o1.visible=o2.visible=e<.5;const b=1+Math.sin(Math.min(1,e)*Math.PI)*.12;tg.scale.set(b,b,b)}
  if(t<D)requestAnimationFrame(step);else{tg.scale.set(1,1,1);scene.remove(S);S.traverse(m=>{if(m.isMesh&&m.material!==DM&&dust.includes(m)){m.geometry.dispose();m.material.dispose()}})}};requestAnimationFrame(step)}catch(e){console.warn(e)}}
let ready=null,picks=[];function pickOff(){picks.forEach(p=>p.el.remove());picks=[]}
window.MV3D={
 prep(){if(!ready)ready=loadAll(()=>{});return ready},
 async mount(el,prog){if(!ren){init(el);ready=ready||loadAll(prog)}else{el.prepend(ren.domElement);wrap=el;resize()}await ready;const E=build();focus(E);lastN=MVS.ver;running=true;tPrev=performance.now();requestAnimationFrame(loop);try{const K='quizpoker.mvvu',vu=+localStorage.getItem(K)||Date.now();localStorage.setItem(K,Date.now());(MVS.rec||[]).filter(r=>r.t>vu&&r.l>=0&&!String(r.k).startsWith('~')).slice(-3).forEach((r,i)=>setTimeout(()=>chantier(r.k,r.l),900+i*3600))}catch(e){}return E},
 scrL(k,l){const L=mvE().lots[k]||[],[pi,pj]=k.split(',').map(Number),rd=roadK(k);const [x,z]=lotPos(k,l,rd);v3.set(x,H(x,z)+.3,z).project(cam);const r=ren.domElement.getBoundingClientRect();return[r.left+(v3.x+1)/2*r.width,r.top+(1-v3.y)/2*r.height]},
 scr(k){const [i,j]=k.split(',').map(Number),x=-HALF+i*8+4,z=-HALF+j*8+4;v3.set(x,Math.max(0,H(x,z))+1.4,z).project(cam);const r=ren.domElement.getBoundingClientRect();return[r.left+(v3.x+1)/2*r.width,r.top+(1-v3.y)/2*r.height]},
 stop(){running=false;labels.forEach(l=>l.el.remove());labels=[]},
 refresh(force){if(!running||(MVS.ver===lastN&&!force))return;pickOff();build();lastN=MVS.ver},
 pick(T,cb){pickOff();const E=mvE();for(const p of T){const L=E.lots[p.k]||[],b=bio(...p.k.split(',').map(Number)),rd=roadK(p.k);const [x,z]=p.l<0?[-HALF+(+p.k.split(',')[0])*8+4,-HALF+(+p.k.split(',')[1])*8+4]:lotPos(p.k,p.l,rd);const el=document.createElement('button');el.type='button';el.className='mvpk'+(p.occ?' occ':'');el.textContent=p.occ?'↻':'+';el.onclick=e=>{e.stopPropagation();pickOff();cb(p)};wrap.appendChild(el);picks.push({x,z,y:H(x,z)+.3,el})}},
 lotH(k,l){const [x,z]=lotPos(k,l,roadK(k));return H(x,z)}, lotEau(k,l){const [x,z]=lotPos(k,l,roadK(k));let m=H(x,z);for(const r of [1.2,2.3])for(let q=0;q<8;q++){const a=q*Math.PI/4;m=Math.min(m,H(x+Math.cos(a)*r,z+Math.sin(a)*r))}return m}, pickOff,_H:(x,z)=>H(x,z),roadK:k=>roadK(k),_cars:()=>cars.map(k=>[k.g.position.x,k.g.position.z,k.ch,k.dir]),_cam:()=>({cam,ctl}),
 jourNuit(){dnMode=(dnMode+1)%3;return['Auto','Jour','Nuit'][dnMode]},
 recentrer(){focus(mvE())},
 thumb,thumbTer,chantier};
}
