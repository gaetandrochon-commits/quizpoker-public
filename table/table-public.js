/* MODULE TABLE (essai) : chargé par index.html depuis le dépôt (table/table.js). Modifier ici = mise à jour sans redéployer. */
/* ----- MOTEUR : lecture des cartes (force de la main, tirages, texture du board) + conditions des règles ----- */
const TB_RG='23456789TJQKA', TB_SUITS='shdc';
const tbRv=c=>TB_RG.indexOf(c[0])+2;
const TB_NIV={PP_SOUS:5,QUATRIEME:8,TROISIEME:10,PP_ENTRE:15,DEUXIEME:20,TOP:30,OVERPAIRE:40,DOUBLE:50,BRELAN:60,QUINTE:70,COULEUR:80,FULL:90,CARRE:100,QF:110};
const TB_NOMR={2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',10:'T',11:'J',12:'Q',13:'K',14:'A'};
function tbStraightIn(set){ // set de rangs (2..14) : y a-t-il 5 rangs consécutifs ?
  const s=new Set(set);if(s.has(14))s.add(1);
  for(let lo=1;lo<=10;lo++){let ok=true;for(let k=0;k<5;k++)if(!s.has(lo+k)){ok=false;break}if(ok)return true}
  return false;
}
function tbWindows(){const w=[];for(let lo=1;lo<=10;lo++)w.push([lo,lo+1,lo+2,lo+3,lo+4].map(x=>x===1?14:x));return w}
function tbBoard(board){
  const r=board.map(tbRv), cnt={};r.forEach(x=>cnt[x]=(cnt[x]||0)+1);
  const sc={};board.forEach(c=>sc[c[1]]=(sc[c[1]]||0)+1);
  const maxS=Math.max(...Object.values(sc)), dist=[...new Set(r)].sort((a,b)=>b-a);
  // quinte possible : 3 rangs différents du board dans une même fenêtre de 5
  const quintePossible=tbWindows().some(w=>dist.filter(x=>w.includes(x)).length>=3);
  const haute=Math.max(...r), boardDouble=dist.length<board.length, boardBrelan=Object.values(cnt).some(n=>n>=3);
  const couleur4=maxS>=4, quinte4=tbWindows().some(w=>dist.filter(x=>w.includes(x)).length>=4);
  const monotone=maxS>=3, tirageCouleur=maxS>=2, sec=!quintePossible&&!tirageCouleur;
  const tex=[];
  tex.push(TB_NOMR[haute]+'-high');
  tex.push(maxS>=4?'4 cartes à la couleur':monotone?(board.length>3?'3 cartes à la couleur':'monotone (3-flush)'):maxS===2?'deux couleurs (flush draw possible)':'arc-en-ciel');
  if(boardBrelan)tex.push('brelan au board');else if(boardDouble)tex.push(board.length>3?'doublette':'doublé');
  if(quintePossible)tex.push('quinte possible (3-straight)');
  tex.push(sec?'board sec':'board à tirages');
  // turn : « bonne turn » pour le bluff = au-dessus des 2 plus petites cartes du flop, jamais sur une doublette
  let turnR=0,bonneTurn=false;
  if(board.length===4){turnR=r[3];const f=r.slice(0,3).sort((a,b)=>a-b);bonneTurn=turnR>f[1]&&!boardDouble}
  const boardDeuxPaires=board.length-dist.length>=2&&!boardBrelan;
  return{couleur4,quinte4,turnR,bonneTurn,boardDeuxPaires,haute,monotone,quintePossible,tirageCouleur,sec,boardDouble,boardBrelan,dist,texte:tex.join(', ')};
}
function tbMain(hole,board){
  const B=tbBoard(board), all=hole.concat(board);
  const h=hole.map(tbRv), br=board.map(tbRv), bcnt={};br.forEach(x=>bcnt[x]=(bcnt[x]||0)+1);
  const allR=all.map(tbRv), acnt={};allR.forEach(x=>acnt[x]=(acnt[x]||0)+1);
  const sc={};all.forEach(c=>sc[c[1]]=(sc[c[1]]||0)+1);
  const flush=Object.values(sc).some(n=>n>=5);
  const straight=tbStraightIn(allR);
  let sf=false;if(flush){const s=Object.keys(sc).find(k=>sc[k]>=5);sf=tbStraightIn(all.filter(c=>c[1]===s).map(tbRv))}
  const pp=h[0]===h[1], hi=Math.max(...h), lo=Math.min(...h), dist=B.dist;
  const vals=Object.values(acnt).sort((a,b)=>b-a);
  let force='rien',niveau=0,paire='',kicker=0,ppBoardDouble=false,txt='';
  const heroIn=r=>h.includes(r);
  if(sf){force='qf';niveau=TB_NIV.QF;txt='Quinte flush'}
  else if(vals[0]===4&&heroIn(+Object.keys(acnt).find(k=>acnt[k]===4))){force='carre';niveau=TB_NIV.CARRE;txt='Carré'}
  else if(vals[0]>=3&&vals[1]>=2&&!B.boardBrelan&&(pp?(bcnt[h[0]]>=1):(bcnt[h[0]]&&bcnt[h[1]]))){force='full';niveau=TB_NIV.FULL;txt='Full'}
  else if(flush){force='couleur';niveau=TB_NIV.COULEUR;txt='Couleur'}
  else if(straight){force='quinte';niveau=TB_NIV.QUINTE;txt='Quinte'}
  else if(pp&&bcnt[h[0]]===1){force='brelan';niveau=TB_NIV.BRELAN;txt='Brelan (set de '+TB_NOMR[h[0]]+')'}
  else if(!pp&&(bcnt[h[0]]===2||bcnt[h[1]]===2)){const r=bcnt[h[0]]===2?h[0]:h[1];force='brelan';niveau=TB_NIV.BRELAN;txt='Brelan de '+TB_NOMR[r]}
  else if(!pp&&bcnt[h[0]]&&bcnt[h[1]]){force='double';niveau=TB_NIV.DOUBLE;txt='Double paire ('+TB_NOMR[hi]+' et '+TB_NOMR[lo]+')'}
  else if(pp){
    force='paire';ppBoardDouble=B.boardDouble;
    const nd=dist.filter(x=>bcnt[x]<2);
    // règle Spin pro : sur un board doublé, la paire du board est la top paire ; une paire en main au-dessus des autres cartes = 2e paire
    if(B.boardDouble&&!B.boardBrelan&&nd.length&&h[0]>nd[0]&&!bcnt[h[0]]){ppBoardDouble=false;paire='2e';niveau=TB_NIV.DEUXIEME;txt='Paire de '+TB_NOMR[h[0]]+TB_NOMR[h[0]]+' en main = 2e paire (la paire du board compte comme 1ère paire)'}
    else if(h[0]>dist[0]){paire='overpaire';niveau=TB_NIV.OVERPAIRE;txt='Overpaire ('+TB_NOMR[h[0]]+TB_NOMR[h[0]]+')'}
    else if(h[0]<dist[dist.length-1]){paire='pp_sous';niveau=TB_NIV.PP_SOUS;txt='Paire de '+TB_NOMR[h[0]]+' en main, sous tout le board'}
    else{paire='pp_entre';niveau=TB_NIV.PP_ENTRE;txt='Paire de '+TB_NOMR[h[0]]+' en main, sous la top carte'}
    if(B.boardDouble&&ppBoardDouble)txt+=' (board doublé)';
  }
  else if(bcnt[h[0]]||bcnt[h[1]]){
    const r=bcnt[h[0]]?h[0]:h[1], k=r===h[0]?h[1]:h[0];
    // règle Spin pro : la paire du board (doublette) compte comme 1ère paire (si vilain a la carte, il a brelan)
    const dbl=B.boardDouble&&!B.boardBrelan, idx=dbl?dist.filter(x=>bcnt[x]<2).indexOf(r)+1:dist.indexOf(r);
    force='paire';kicker=k;paire=['top','2e','3e','4e','5e'][idx];niveau=[TB_NIV.TOP,TB_NIV.DEUXIEME,TB_NIV.TROISIEME,TB_NIV.QUATRIEME,TB_NIV.QUATRIEME][idx];
    txt=['Top paire','2e paire','3e paire','4e paire','5e paire'][idx]+' ('+TB_NOMR[r]+'), kicker '+TB_NOMR[k];
    if(dbl)txt+=' (la paire du board compte comme 1ère paire)';
  }
  else{txt='Hauteur '+(hi===14?'As':TB_NOMR[hi])}
  // tirages (seulement si la main n'est pas déjà quinte / couleur)
  let fd=false,bdfd=false;
  if(niveau<TB_NIV.QUINTE||force==='brelan'||force==='double'){
    for(const s of TB_SUITS){const n=sc[s]||0,inH=hole.filter(c=>c[1]===s).length;
      if(!flush&&n===4&&inH>=1)fd=true;
      if(!flush&&n===3&&inH>=1)bdfd=true;}
  }
  let outs=0;
  if(!straight){for(let x=2;x<=14;x++){if(allR.includes(x))continue;if(tbStraightIn(allR.concat([x])))outs++}}
  // une carte qui ne complète qu'avec les 4 cartes du board ne compte pas (impossible au flop, garde-fou)
  const oesd=outs>=2, gutshot=outs===1;
  const bset=new Set(br);
  const bdsd=!straight&&!oesd&&!gutshot&&tbWindows().some(w=>{const inW=new Set(allR.filter(x=>w.includes(x)));return inW.size>=3&&h.some(x=>w.includes(x)&&!bset.has(x))});
  const oc=h.filter(x=>x>B.haute).length;
  if(fd||board.length>3)bdfd=false;
  const monster=fd&&(oesd||(gutshot&&oc>=1)||oc>=2);
  const m111=bdfd&&bdsd&&oc>=1;
  const tir=[];if(monster)tir.push('monster draw');if(fd)tir.push('flushdraw');if(oesd)tir.push('OESD');if(gutshot)tir.push('gutshot');
  if(!fd&&!oesd&&!gutshot&&niveau===0&&oc)tir.push(oc===2?'2 overcards':'1 overcard');
  if(m111&&niveau===0)tir.push('méthode 1-1-1');
  const texte=txt+(tir.length?' + '+tir.join(', '):'');
  return Object.assign({},B,{force,niveau,paire,kicker,as:h.includes(14),hauteur:hi,fd,oesd,gutshot,tirage:fd||oesd||gutshot,monster,oc,bdfd,bdsd,m111,ppBoardDouble,ppMain:pp,texteMain:texte,texteBoard:B.texte});
}
/* conditions des règles : petit langage sûr (pas d'eval) */
function tbEval(expr,vars){
  const toks=[];const re=/\s*(&&|\|\||==|!=|>=|<=|[()!<>]|'[^']*'|-?\d+(?:\.\d+)?|[A-Za-z_][\w]*)/y;
  let m,i=0;re.lastIndex=0;
  while(re.lastIndex<expr.length){const p=re.lastIndex;m=re.exec(expr);if(!m){if(/^\s*$/.test(expr.slice(p)))break;throw new Error('condition illisible : '+expr)}toks.push(m[1])}
  const peek=()=>toks[i], next=()=>toks[i++];
  const val=t=>{
    if(t==='true')return true;if(t==='false')return false;
    if(/^'/.test(t))return t.slice(1,-1);
    if(/^-?\d/.test(t))return +t;
    if(t in TB_NIV)return TB_NIV[t];
    if(t in vars)return vars[t];
    throw new Error('mot inconnu dans une règle : '+t);
  };
  function prim(){const t=next();if(t==='('){const v=or();next();return v}if(t==='!')return !prim();return val(t)}
  function cmp(){let a=prim();const op=peek();if(['==','!=','>=','<=','>','<'].includes(op)){next();const b=prim();
    return op==='=='?a===b:op==='!='?a!==b:op==='>='?a>=b:op==='<='?a<=b:op==='>'?a>b:a<b}return a}
  function and(){let a=cmp();while(peek()==='&&'){next();const b=cmp();a=a&&b}return a}
  function or(){let a=and();while(peek()==='||'){next();const b=and();a=a||b}return a}
  return !!or();
}
function tbJuge(spot,vars){
  for(const e of spot.exclure||[])if(tbEval(e.si,vars))return{exclu:e.raison};
  const fill0=t=>t.replace(/\{(\w+)\}/g,(_,n)=>n==='haute'?TB_NOMR[vars.haute]:n==='psb'?String(vars.psb).replace('.',','):(vars[n]??''));
  /* « ici 50 % » → « ici 1 BB dans un pot de 2 BB = 50 % » (son signalement 14/12 21:41 : il calculait la part du pot final) */
  const fill=t=>{let x=fill0(t);if(vars.miseBB&&vars.potAvant)x=x.replace(/\(ici (\d+) %\)/g,(m,n)=>`(ici ${String(vars.miseBB).replace('.',',')} BB dans un pot de ${String(vars.potAvant).replace('.',',')} BB = ${n} % du pot)`);return x};
  for(let k=0;k<spot.regles.length;k++){const r=spot.regles[k];if(tbEval(r.si,vars)){
    const o={action:r.action,regle:k,pourquoi:fill(r.pourquoi)};if(r.pqSi){const m=r.pqSi.find(x=>tbEval(x[0],vars));if(m)o.pourquoi=fill(m[1])} /* pqSi : explication selon le cas */if(r.aussi&&(!r.aussiSi||tbEval(r.aussiSi,vars))){if(r.limite)o.limite=1;o.aussi=r.aussi;if(r.aussiPq)o.pourquoi+=' '+fill(r.aussiPq)} // autres réponses acceptées (aussiSi = seulement si)
    if(r.difficile){const ok=tbEval(r.difficile.si,vars);if(ok||r.difficile.sinon)o.dif={action:ok?r.difficile.action:r.difficile.sinon,pourquoi:fill(r.difficile.pourquoi)}}
    return o}}
  return{exclu:'Aucune règle ne couvre ce cas.'};
}
/* ranges préflop : « 22+, A2s+, K9o+, QJ » */
function tbRange(str){
  const set=new Set();const R='23456789TJQKA';
  for(let t of (str||'').split(',')){t=t.trim();if(!t)continue;
    const plus=t.endsWith('+');if(plus)t=t.slice(0,-1);
    const a=t[0],b=t[1],suf=t[2]||'';
    if(a===b){const i=R.indexOf(a);for(let j=i;j<(plus?13:i+1);j++)set.add(R[j]+R[j]);continue}
    const ia=R.indexOf(a),ib=R.indexOf(b);
    for(let j=ib;j<(plus?ia:ib+1);j++){if(suf!=='o')set.add(a+R[j]+'s');if(suf!=='s')set.add(a+R[j]+'o')}
  }
  return set;
}
function tbClasse(c1,c2){const R='23456789TJQKA';let a=c1,b=c2;if(R.indexOf(a[0])<R.indexOf(b[0]))[a,b]=[b,a];
  return a[0]===b[0]?a[0]+b[0]:a[0]+b[0]+(a[1]===b[1]?'s':'o')}
/* ----- TABLE : tirage des donnes, rendu de la table, correction, signalements ----- */
const TBK='quizpoker.table';const TB_VER='14/12 11:50';
let TB=(()=>{try{return JSON.parse(localStorage.getItem(TBK))||{}}catch(e){return{}}})();
TB.f=TB.f||[];if(TB.niv===undefined)TB.niv=TB.dur?2:0;TB.dur=TB.niv===2;if(TB.auto===undefined)TB.auto=true;TB.st=TB.st||{};TB.rep=TB.rep||[];
let TBR=(()=>{try{return JSON.parse(localStorage.getItem(TBK+'.regles'))}catch(e){return null}})();
let tbNote='',tbPli=false,tbFbAnim=false,tbRz=false,tbErr='',tbLoaded=0,tbRepOpen=false,tbMsg='',tbWin=false,tbAnim=false,tbT=null;
const tbSave=()=>{try{localStorage.setItem(TBK,JSON.stringify(TB))}catch(e){}};
async function tbLoad(){
  tbLoaded=Date.now();
  try{
    let j=null;
    if(typeof SY!=='undefined'&&SY.token&&SY.repo){const r=await gh('table/regles.json',{raw:true});if(r)j=await r.json()}
    if(!j){try{const r=await fetch('https://raw.githubusercontent.com/gaetandrochon-commits/quizpoker-public/main/table/regles.json',{cache:'no-store'});if(r.ok)j=await r.json()}catch(e){}}
    if(!j){const r=await fetch('contenu/table.json',{cache:'no-store'});if(r.ok)j=await r.json()}
    if(j&&Array.isArray(j.spots)){TBR=j;tbErr='';if(typeof tbJrInit==='function')tbJrInit();try{localStorage.setItem(TBK+'.regles',JSON.stringify(j))}catch(e){}}
    else if(!TBR)tbErr='Règles introuvables.';
  }catch(e){if(!TBR)tbErr='Règles non chargées : '+e.message}
  if(view==='table')render();
}
const tbRnd=n=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n};
const tbPick=a=>a[tbRnd(a.length)];
const tbR1=x=>Math.round(x*2)/2; // au demi-BB
const tbFmt=x=>(Math.round(x*100)/100).toString().replace('.',',');
function tbDeck(){const d=[];for(const r of TB_RG)for(const s of TB_SUITS)d.push(r+s);for(let i=d.length-1;i>0;i--){const j=tbRnd(i+1);[d[i],d[j]]=[d[j],d[i]]}return d}
const tbRangeCache={};
function tbHole(deck,rangeName){
  const str=(TBR.ranges||{})[rangeName]||TBR.ranges.toutes;
  const set=tbRangeCache[str]||(tbRangeCache[str]=tbRange(str));
  for(let k=0;k<300;k++){const i=tbRnd(deck.length);let j=tbRnd(deck.length-1);if(j>=i)j++;
    if(set.has(tbClasse(deck[i],deck[j]))){const h=[deck[i],deck[j]];[i,j].sort((a,b)=>b-a).forEach(x=>deck.splice(x,1));return h}}
  return deck.splice(0,2);
}
const TB_POS=['BTN','SB','BB'];
/* une donne : sièges, récit préflop, pot, stacks, cartes */
function tbScenario(kind){
  const deck=tbDeck(), P={};TB_POS.forEach(p=>P[p]={pos:p,stack:tbR1(12+tbRnd(27)/2),inv:0,st:'in',act:''}); /* tapis 12-25 BB (son ask 2026-12-14 : plus profonds) */
  const gros=()=>tbRnd(100)<20; /* pots à 6 BB et + : 1 fois sur 5 (son ask) */
  const L=[];let hero,vil,pot,potType='relance',rangeN,adv=1,profil=tbPick(['passif','agressif']),flop=[];
  const pay=(p,x)=>{P[p].inv=x};
  const fold=p=>{P[p].st='fold';L.push(p+' se couche')};
  if(kind==='cbet_ip'||kind==='raise_cbet'){
    const v=gros()?2:tbPick([0,1,3]);
    if(v===0){hero='BTN';vil='BB';L.push('BTN (toi) raise 2 BB');pay('SB',.5);fold('SB');pay('BTN',2);pay('BB',2);L.push('BB call');rangeN='ouvre'}
    else if(v===1){hero='BTN';vil='SB';L.push('BTN (toi) raise 2 BB');pay('BTN',2);pay('SB',2);L.push('SB call');pay('BB',1);fold('BB');rangeN='ouvre'}
    else if(v===2){hero='SB';vil='BB';fold('BTN');L.push('SB (toi) raise 3 BB');L.push('BB call');pay('SB',3);pay('BB',3);rangeN='ouvre'} // jamais de relance de la BB (son ask 15/12 14:51 : l'initiative se lit aux positions, la BB ne l'a jamais)
    else{hero='SB';vil='BB';fold('BTN');L.push('SB (toi) limp');L.push('BB check');pay('SB',1);pay('BB',1);potType='limpe';rangeN='limp'} // il ne limp jamais au BTN (son ask 2026-12-14) : pot limpé = SB limp, BB check, l'initiative va au SB
    if(hero!=='SB'){flop.push(vil+' check');P[vil].act='Check'}
  }else if(kind==='cbet_3w'){ // 3-way : je suis BTN, les 2 blindes checkent
    hero='BTN';vil='SB';
    L.push('BTN (toi) raise 2 BB');L.push('SB call');L.push('BB call');TB_POS.forEach(p=>pay(p,2));rangeN='ouvre'; // jamais de limp au BTN (son ask)
    flop.push('SB check');flop.push('BB check');P.SB.act='Check';P.BB.act='Check';
  }else if(kind==='vs_cbet'){ // vilain a relancé préflop, je call, il CBET
    const v=gros()?3:tbRnd(3);
    if(v===0){hero='BB';vil='BTN';L.push('BTN raise 2 BB');pay('SB',.5);fold('SB');L.push('BB (toi) call');pay('BTN',2);pay('BB',2);rangeN='defend';flop.push('BB (toi) check')}
    else if(v===1){hero='SB';vil='BTN';L.push('BTN raise 2 BB');L.push('SB (toi) call');pay('BTN',2);pay('SB',2);pay('BB',1);fold('BB');rangeN='defend';flop.push('SB (toi) check')}
    else if(v===2){hero='BB';vil='SB';fold('BTN');L.push('SB raise 2 BB');L.push('BB (toi) call');pay('SB',2);pay('BB',2);rangeN='defend'}
    else{hero='BB';vil='SB';fold('BTN');L.push('SB raise 3 BB');L.push('BB (toi) call');pay('SB',3);pay('BB',3);rangeN='defend'} // gros pot sans relance de la BB
  }else if(kind==='vs_donk'){ // j'ai relancé préflop, vilain call puis mise le premier
    const v=gros()?2:tbRnd(2);
    if(v===0){hero='BTN';vil='BB';L.push('BTN (toi) raise 2 BB');pay('SB',.5);fold('SB');pay('BTN',2);pay('BB',2);L.push('BB call');rangeN='ouvre'}
    else if(v===1){hero='BTN';vil='SB';L.push('BTN (toi) raise 2 BB');pay('BTN',2);pay('SB',2);L.push('SB call');pay('BB',1);fold('BB');rangeN='ouvre'}
    else{hero='BTN';vil='BB';L.push('BTN (toi) raise 3 BB');pay('SB',.5);fold('SB');pay('BTN',3);pay('BB',3);L.push('BB call');rangeN='ouvre'} // gros pot sans relance de la BB
  }else{ // donk : je parle en premier, sans être l'agresseur
    adv=tbRnd(2)?1:2;
    if(adv===1){const v=gros()?2:tbRnd(2);
      if(v===0){hero='BB';vil='BTN';L.push('BTN raise 2 BB');pay('SB',.5);fold('SB');L.push('BB (toi) call');pay('BTN',2);pay('BB',2);rangeN='defend'}
      else if(v===1){hero='SB';vil='BTN';L.push('BTN raise 2 BB');L.push('SB (toi) call');pay('BTN',2);pay('SB',2);pay('BB',1);fold('BB');rangeN='defend'}
      else{hero='SB';vil='BTN';L.push('BTN raise 3 BB');L.push('SB (toi) call');pay('BTN',3);pay('SB',3);pay('BB',1);fold('BB');rangeN='defend'} // gros pot sans relance de la BB
    }else{
      vil='BTN';hero=tbRnd(2)?'SB':'BB';
      if(!gros()){potType='limpe';L.push('BTN limp');L.push('SB '+(hero==='SB'?'(toi) ':'')+'complète');L.push('BB '+(hero==='BB'?'(toi) ':'')+'check');TB_POS.forEach(p=>pay(p,1));rangeN=hero==='SB'?'limp':'toutes'}
      else{L.push('BTN raise 2 BB');L.push('SB '+(hero==='SB'?'(toi) ':'')+'call');L.push('BB '+(hero==='BB'?'(toi) ':'')+'call');TB_POS.forEach(p=>pay(p,2));rangeN='defend'}
      if(hero==='BB'){flop.push('SB check');P.SB.act='Check'}
    }
  }
  pot=TB_POS.reduce((a,p)=>a+P[p].inv,0);
  /* réalisme (son ask) : derrière, au moins ~2,5 pots ; les gros pots (6 BB et +) se jouent surtout à 15-25 BB */
  TB_POS.forEach(p=>{if(pot>=6)P[p].stack=Math.max(P[p].stack,tbR1(15+tbRnd(21)/2));P[p].stack=Math.max(P[p].stack,P[p].inv+Math.ceil(pot*2.5))});
  // stacks : contre 1 joueur au donk, on fixe nettement sous ou au-dessus de 2 PSB
  if(kind==='donk'&&adv===1){
    const short=tbRnd(2)===0, psb=short?1.3+tbRnd(7)/10:2.1+tbRnd(30)/10; /* court mais réaliste : 1,3 à 1,9 pot derrière */
    const eff=Math.max(1,tbR1(psb*pot));P[hero].stack=eff+P[hero].inv;P[vil].stack=eff+P[vil].inv+tbR1(tbRnd(12));if(tbRnd(2))[P[hero].stack,P[vil].stack]=[P[vil].stack,P[hero].stack];
  }
  TB_POS.forEach(p=>{P[p].stack=Math.max(P[p].stack,P[p].inv+3)});
  let mise=0;
  if(kind==='vs_cbet'||kind==='vs_donk'){ // sizing de vilain : petit (≤ 1,5 BB) ou gros (≥ 1,51 BB)
    // répartition réaliste : surtout 1 ou 1,5 BB, parfois plus, rarement beaucoup plus
    const t=tbRnd(100);mise=t<32?1:t<62?1.5:t<66?1.25:t<78?2:t<88?tbPick([2.5,3]):Math.max(3.5,tbR1(pot*(0.75+tbRnd(4)/8)));
    P[vil].stack=Math.max(P[vil].stack,P[vil].inv+mise+2);P[hero].stack=Math.max(P[hero].stack,P[hero].inv+mise+1);P[vil].bet=mise;P[vil].act='Mise';
    flop.push(vil+' mise '+tbFmt(mise)+' BB'+(kind==='vs_donk'?' (donkbet)':''));
  }
  const hole=tbHole(deck,rangeN);flop=[...flop];const board=deck.splice(0,3);
  const live=TB_POS.filter(p=>P[p].st!=='fold'&&p!==hero);
  // stack effectif : à 2 = le plus petit ; à 3 = (plus petit + 2e plus petit + 1) / 2
  const st=[hero,...live].map(p=>P[p].stack-P[p].inv).sort((a,b)=>a-b);
  // si c'est moi le plus petit stack : c'est lui le stack effectif (sa règle, 2026-12-13)
  const moi=P[hero].stack-P[hero].inv,effB=st.length>2&&moi>st[0]?(st[0]+st[1]+1)/2:st[0];
  return{kind,P,hero,vil,L,flop,pot,mise,potType,adv:live.length,profil,hole,board,effB,psb:Math.round(effB/pot*10)/10};
}
function tbVars(d){const m=tbMain(d.hole,d.board);return Object.assign(m,{miseBB:d.misePct?d.mise:0,potAvant:d.misePct?d.pot:0,misePct:d.misePct||0,turnNom:m.turnR?TB_NOMR[m.turnR]:'',adv:d.adv,pot:d.potType,profil:d.profil,psb:d.psb,mise:d.mise||0,stackMise:d.mise?Math.round(d.effB/d.mise*10)/10:99})}
const tbRegles=sp=>sp.reglesDe?Object.assign({},sp,{exclure:(TBR.spots.find(x=>x.id===sp.reglesDe)||sp).exclure,regles:(TBR.spots.find(x=>x.id===sp.reglesDe)||sp).regles}):sp;
// spots où je me trompe le plus = tirés plus souvent (taux lissé : (ok+1)/(n+2), poids de 0,5 à 3)
const tbTaux=id=>{const x=TB.st[id]||{ok:0,ko:0};return(x.ok+1)/(x.ok+x.ko+2)};
// erreurs par règle (spot + action + type de main) : TB.rk[spot][n° de règle] = {ok,ko}
/* questions du quiz ratées → leurs spots et règles reviennent plus souvent (lien dans regles.json « questions ») */
function tbQErr(){const o={};if(!TBR||!TBR.questions||typeof S==='undefined')return o;
  Object.entries(TBR.questions).forEach(([id,m])=>{if(id[0]==='_')return;const q=S.questions.find(x=>x.id===id);if(!q)return;const n=(q.ok||0)+(q.ko||0);if(!n)return;
    const e=(q.ko||0)/(n+1);if(!e)return;Object.entries(m).forEach(([sp,rs])=>{const z=o[sp]=o[sp]||{tout:0,r:{}};if(!rs.length)z.tout+=e;else rs.forEach(i=>z.r[i]=(z.r[i]||0)+e)})});return o}
function tbRegleCible(sp){const R=tbRegles(sp).regles,st=(TB.rk||{})[sp.id]||{},qe=tbQErr()[sp.id]||{tout:0,r:{}};
  const w=R.map((r,i)=>{const x=st[i]||{ok:0,ko:0};return .3+4*x.ko/(x.ok+x.ko+1)+3*(qe.r[i]||0)});
  let t=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<w.length;i++){t-=w[i];if(t<=0)return i}return w.length-1}
function tbPickW(a){const qe=tbQErr();const w=a.map(id=>{const z=qe[id];return .5+2.5*(1-tbTaux(id))+(z?1.5*Math.min(1,z.tout+Object.values(z.r).reduce((x,y)=>x+y,0)):0)});let r=Math.random()*w.reduce((x,y)=>x+y,0);for(let i=0;i<a.length;i++){r-=w[i];if(r<=0)return a[i]}return a[a.length-1]}
// main ratée : elle revient quelques donnes plus tard (mêmes cartes)
// la main telle qu'elle a commencé (pour « Rejouer » : on repart du flop)
function tbDebut(d){const c=JSON.parse(JSON.stringify(d));delete c.debut;return c}
function tbFile(d){const k=x=>x.spot+x.hole.join('')+x.board.join('');TB.file=(TB.file||[]).filter(x=>k(x.d)!==k(d));TB.file.push({d:JSON.parse(JSON.stringify(d)),n:3+tbRnd(3)});if(TB.file.length>12)TB.file.shift()}
function tbNew(){
  if(!TBR)return;
  const ids=tbIds();
  if(TB.file&&TB.file.length){TB.file.forEach(x=>x.n--);const i=TB.file.findIndex(x=>x.n<=0&&ids.includes(x.d.spot)&&TBR.spots.some(s=>s.id===x.d.spot));
    if(i>=0){TB.d=TB.file.splice(i,1)[0].d;TB.d.revient=true;TB.d.debut=tbDebut(TB.d);TB.ans=null;tbRepOpen=false;tbMsg='';tbSave();return}}
  const direct=ids.filter(id=>{const s=TBR.spots.find(x=>x.id===id);return !(s&&s.avant&&ids.includes(s.avant))});
  const tDir=ids.filter(id=>{const s=TBR.spots.find(x=>x.id===id);return s&&s.turn&&!direct.includes(id)});
  // équilibre des rues (son choix 2026-12-13) : sur les 40 dernières décisions, autant de turn que de flop.
  // La plupart des turns partent du flop (main qui continue, flop compté) ; si la turn reste en retard, la donne commence directement à la turn.
  const rh=(TB.rh||[]).slice(-40),nF=rh.filter(x=>x==='Flop').length,nT=rh.filter(x=>x==='Turn').length;
  const tDirect=tDir.length&&nF-nT>=3, tViaFlop=tDir.length&&!tDirect&&nT<nF+2&&Math.random()<.4;
  const pid=tbPickW(tDirect||tViaFlop?tDir:direct.length?direct:ids);let spot=TBR.spots.find(s=>s.id===pid)||TBR.spots[0];
  // spot qui suit un autre (1C après 1A) coché seul : je joue quand même ma mise d'abord (non comptée), puis vilain relance
  let apres=null;if(spot.avant&&!spot.turn&&!ids.includes(spot.avant)){apres=spot;spot=TBR.spots.find(s=>s.id===apres.avant)}
  // donne turn avec le Flop coché aussi (son choix 2026-12-13) : je joue d'abord le flop (main qui continue, coup non compté), puis la turn
  let versT=null;if(!tDirect&&spot.turn&&spot.avant&&ids.includes(spot.avant)){versT=spot;spot=TBR.spots.find(s=>s.id===versT.avant)}
  const contT=a=>versT.turn==='barrel'?(a!=='check'&&a!=='tapis'&&a!=='fold'):versT.turn==='vs_barrel'?a==='call':a==='check';
  const target=tbPick(apres?spot.actions.filter(a=>a.id!=='check'):spot.actions).id;let best=null;
  // une fois sur deux : je vise la règle précise (action + type de main) où je me trompe le plus
  // règle à fréquence imposée (champ « freq » dans regles.json, ex. monster draw en 2A : son choix)
  let force=-1;if(!apres&&!versT)(tbRegles(spot).regles||[]).forEach((r,i)=>{if(force<0&&r.freq&&Math.random()<r.freq)force=i});
  const cible=force>=0?force:!apres&&!versT&&Math.random()<.7?tbRegleCible(spot):-1;/* 16/12 22:25 : .5 → .7 (son « focus sur mes erreurs ») */
  // flop : 15 % des donnes sur board monotone (3-flush) pour tester les petits pièges (son choix)
  const piege=!spot.turn&&!apres&&!versT&&Math.random()<.15;
  for(let k=0,K=force>=0?4000:800;k<K;k++){
    const d=spot.turn?tbTurnDirect(spot):tbScenario(spot.scenario);if(!d)continue;const v=tbVars(d);
    if(piege&&k<600&&!v.monotone)continue;
    if(spot.avant){const pre=TBR.spots.find(s=>s.id===spot.avant);const j0=tbJuge(pre,v);if(j0.exclu||j0.action==='check')continue;d.pre=j0.action}
    const j=tbJuge(tbRegles(spot),v);if(j.exclu)continue;
    if(apres){if(j.action==='check'||j.action==='tapis'||tbJuge(tbRegles(apres),v).exclu)continue}
    if(versT){if(!contT(j.action))continue;d.spot=spot.id;d.j=j;best=d;break}
    d.spot=spot.id;d.j=j;
    if(cible>=0?j.regle===cible:j.action===target){best=d;break}
    if(!best)best=d;
  }
  if(!best){tbErr='Impossible de tirer une donne pour '+spot.id;return}
  const d=best;
  if(spot.scenario==='raise_cbet')tbRaise(d,d.pre);
  // coup qui continue : si le spot suivant (ex. 1C après 1A) est aussi coché, vilain relance parfois ma mise
  const nx=versT?null:apres||TBR.spots.find(s=>s.avant===spot.id&&!s.turn&&ids.includes(s.id));
  if(apres)d.sansStat=true;
  if(versT)d.turnPick=versT.id;
  if(nx&&d.j.action!=='check'&&(apres||tbRnd(100)<50+40*(1-tbTaux(nx.id)))){const j2=tbJuge(tbRegles(nx),tbVars(d));if(!j2.exclu)d.suite={spot:nx.id,j:j2}}
  d.debut=tbDebut(d);TB.d=d;TB.ans=null;tbRepOpen=false;tbMsg='';tbSave();
}
// je mise (taille = ma réponse en Difficile, sinon celle de la fiche), vilain relance 3x ou tapis
// ma mise au flop en BB : ma réponse en Difficile (25, 50, 75…), sinon celle de la fiche (« petit » = 25 % RP / 50 % LP)
function tbMaMise(d,act){const f=/^\d+$/.test(act)?act/100:act==='75'?.75:d.potType==='relance'?.25:.5;return Math.max(.5,Math.round(d.pot*f*4)/4)}
function tbRaise(d,act){
  const bet=tbMaMise(d,act);
  const vb=d.P[d.vil].stack-d.P[d.vil].inv, hb=d.P[d.hero].stack-d.P[d.hero].inv;
  d.P[d.hero].bet=Math.min(bet,hb-1);let rz=tbR1(d.P[d.hero].bet*3);
  if(rz>=vb*0.7){rz=vb;d.P[d.vil].act='Tapis'}else d.P[d.vil].act='Raise';
  d.P[d.vil].bet=rz;d.flop=[d.vil+' check',d.hero+' (toi) mise '+tbFmt(d.P[d.hero].bet)+' BB',d.vil+(rz===vb?' tapis ':' raise à ')+tbFmt(rz)+' BB'];
}
// suite du même coup (mêmes cartes) : vilain relance ma mise
function tbSuite(){const d=TB.d,a=TB.ans;if(!d||!a)return false;
  if(!d.suite||a==='check'||a==='tapis'){const nx=tbTurnNext(d,a);return nx?tbVersTurn(d,a,nx):false}
  d.spot=d.suite.spot;d.j=d.suite.j;d.pre=a;delete d.suite;delete d.sansStat;tbRaise(d,a);d.rep=false;
  TB.ans=null;tbRepOpen=false;tbMsg='';tbSave();return true}
/* mode Difficile : tous les boutons, plusieurs réponses justes possibles */
const tbDur=sp=>TB.dur&&sp.difficile;
function tbBonnes0(sp,d){const x=d.j.aussi||[];if(!tbDur(sp))return[d.j.action,...x];if(d.j.dif)return[d.j.dif.action,...x];return[...(sp.difficile.equiv[d.j.action]||[d.j.action]),...x]}
// vilain déjà à tapis : on ne peut plus que payer ou se coucher (tapis / raise = call)
const tbVilAI=d=>d&&d.vil&&d.P[d.vil]&&d.P[d.vil].act==='Tapis';
function tbBonnes(sp,d){const b=tbBonnes0(sp,d);return tbVilAI(d)?[...new Set(b.map(x=>x==='tapis'||x==='raise'?'call':x))]:b}
// mode facile : le bouton Raise affiche ma taille (3x sa mise, au moins 75 % du pot) ou Tapis si mon stack < 5x sa mise (Règles communes)
function tbRaiseLab(d){const m=d.mise||(d.P[d.vil]&&d.P[d.vil].bet)||0;if(!m)return'Raise';const reste=d.P[d.hero].stack-d.P[d.hero].inv;
  if(reste<5*m)return'Tapis';const rz=Math.max(3*m,Math.round(.75*(d.pot+m)*2)/2);return rz>=reste?'Tapis':'Raise '+tbFmt(rz)+' BB'}
function tbRaiseTxt(d){const m=d.mise||(d.P[d.vil]&&d.P[d.vil].bet)||0,reste=d.P[d.hero].stack-d.P[d.hero].inv,l=tbRaiseLab(d);
  return l==='Tapis'?`Tapis : mon stack (${tbFmt(reste)} BB) < 5x sa mise (${tbFmt(5*m)} BB)`:`${l.replace('Raise ','')} = 3x sa mise, au moins 75 % du pot (tapis si mon stack < 5x sa mise)`}
function tbActs(sp,d){let A=tbDur(sp)?sp.difficile.actions:sp.actions;if(!tbDur(sp)&&!tbVilAI(d))A=A.map(a=>a.id==='raise'?Object.assign({},a,{label:tbRaiseLab(d)}):a);return tbVilAI(d)?A.filter(a=>a.id!=='tapis'&&a.id!=='raise').map(a=>a.id==='call'?Object.assign({},a,{label:'Call (vilain à tapis)'}):a):A}
// vue d'ensemble du spot (sur une erreur) : la grille de la fiche, la ligne de la bonne action en évidence
function tbGrille(sp,d,v){const g=(sp.grille||[]).find(x=>tbEval(x.si,v));if(!g)return'';
  return`<div class="tgr"><div class="tgt">${esc(g.titre)}</div>${g.l.map(([a,lab,m])=>`<div class="tgrl${a===d.j.action?' on':''}"><span class="tga a-${esc(a)}">${esc(lab)}</span><span>${esc(m)}</span></div>`).join('')}${sp.grilleNote&&tbDur(sp)?`<div class="tgn">${esc(sp.grilleNote)}</div>`:''}</div>`}
// correction : le spot en une ligne, puis la grille de la fiche ligne par ligne ; ma main en évidence dans sa ligne
// découpe une case de la grille en lignes (· ;) et en éléments (,) ; l'élément qui correspond à ma main est en gras
const tbMots=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z0-9+]+(?:-[a-z0-9]+)*/g)||[];
const TB_VIDE=new Set(['et','ou','de','la','le','les','du','sur','un','une','a','au','en','avec','seul','seulement','je','mon','ma','vs','ici','bb','pot','x']);
const tbVirg=t=>{const o=[];let dep=0,cur='';for(let i=0;i<t.length;i++){const c=t[i];if(c==='(')dep++;if(c===')')dep--;if(c===','&&!dep&&t[i+1]===' '){o.push(cur);cur='';i++;continue}cur+=c}o.push(cur);return o};
function tbSeg(m,pq,mn){const P=new Set(tbMots(pq||'').filter(w=>!TB_VIDE.has(w))),H=new Set(tbMots(mn||'').filter(w=>!TB_VIDE.has(w)));let best=null,bs=0;
  const L=m.split(/ · | ; /).map(x=>{const k=x.match(/^(value|bluff)\s*:\s*/i);const items=tbVirg(k?x.slice(k[0].length):x);
    items.forEach((it,i)=>{if(!pq)return;const w=tbMots(it).filter(x=>!TB_VIDE.has(x));let sc=w.filter(x=>P.has(x)).length+2*w.filter(x=>H.has(x)).length;if(k&&P.has(k[1].toLowerCase()))sc+=.5;if(sc>bs){bs=sc;best=it}});return{k,items}});
  return L.map(({k,items})=>`<div class="tsg">${k?`<i>${esc(k[1][0].toUpperCase()+k[1].slice(1))}</i> `:''}${items.map(it=>it===best?`<b>${esc(it)}</b>`:esc(it)).join(', ')}</div>`).join('')}
function tbVue(sp,d,v){const g=(sp.grille||[]).find(x=>tbEval(x.si,v)),pq=tbPq(sp,d);
  const head=`<div class="tvspot">${esc(tbNomLong(sp))}${g?` · <span>${esc(g.titre)}</span>`:''}</div>`;
  if(!g)return head+`<div class="tpq">${esc(pq)}</div>`;
  return head+`<div class="tgr">${g.l.map(([a,lab,m])=>{const on=a===d.j.action;return`<div class="tgrl${on?' on':''}"><span class="tga a-${esc(a)}">${esc(lab)}</span><div>${tbSeg(m,on?pq:'',on?v.texteMain:'')}${on?`<div class="tmy">Ta main : ${esc(v.texteMain)}<br>${esc(pq)}</div>`:''}</div></div>`}).join('')}${sp.grilleNote&&tbDur(sp)?`<div class="tgn">${esc(sp.grilleNote)}</div>`:''}</div>`}
const tbPq=(sp,d)=>{const t=tbDur(sp)&&d.j.dif?d.j.dif.pourquoi:d.j.pourquoi;return tbVilAI(d)&&['tapis','raise'].includes(tbBonnes0(sp,d)[0])?t+' Vilain est déjà à tapis : je paie (call).':t};
// postflop, l'ordre de parole est SB, BB, BTN : je suis IP si je parle après tous les joueurs encore en jeu
const TB_ORD=['SB','BB','BTN'];
const tbIPp=(d,q)=>TB_POS.filter(p=>p!==q&&d.P[p].st!=='fold').every(p=>TB_ORD.indexOf(p)<TB_ORD.indexOf(q));
const tbIP=d=>tbIPp(d,d.hero);
/* ---- TURN ---- */
// rues cochées (plusieurs possibles : Flop + Turn = la main s'enchaîne du flop à la turn)
function tbRuesDispo(){return[...new Set(TBR.spots.map(s=>s.rue||'Flop'))]}
function tbRuesOn(){const dispo=tbRuesDispo();let r=(TB.rues||[TB.rue||'Flop']).filter(x=>dispo.includes(x));return r.length?r:[dispo[0]]}
function tbPool(){const rs=tbRuesOn();return TBR.spots.filter(s=>rs.includes(s.rue||'Flop')).map(s=>s.id)}
function tbIds(){const pool=tbPool();const ids=(TB.f||[]).filter(x=>pool.includes(x));return ids.length?ids:pool}
const tbJoue=(d,p)=>p+(p===d.hero?' (toi)':'');
// le coup passe à la turn : on solde le flop, on tire la 4e carte, les joueurs avant moi parlent
function tbTurn(d,type,o){
  o=o||{};const live=TB_POS.filter(p=>d.P[p].st!=='fold'),ordre=TB_ORD.filter(p=>live.includes(p)),avant=ordre.slice(0,ordre.indexOf(d.hero));
  if(type==='barrel'){const b=o.bet||Math.max(.5,Math.round(d.pot*.5*4)/4);
    d.flop=[...avant.map(p=>p+' check'),tbJoue(d,d.hero)+' mise '+tbFmt(b)+' BB',...live.filter(p=>p!==d.hero).map(p=>p+' call')];live.forEach(p=>d.P[p].inv+=b)}
  else if(type==='stab'||type==='vs_stab'){d.flop=ordre.map(p=>tbJoue(d,p)+' check')}
  else{d.flop=[...d.flop,tbJoue(d,d.hero)+' call'];d.P[d.hero].inv+=d.mise;d.P[d.vil].inv+=d.mise}
  live.forEach(p=>{d.P[p].bet=0;d.P[p].act=''});
  d.pot=TB_POS.reduce((a,p)=>a+d.P[p].inv,0);
  const used=new Set(d.hole.concat(d.board)),reste=[];for(const r of TB_RG)for(const su of TB_SUITS)if(!used.has(r+su))reste.push(r+su);
  d.board=d.board.slice(0,3).concat([o.carte&&reste.includes(o.carte)?o.carte:tbPick(reste)]);
  d.turn=[];d.mise=0;d.misePct=0;
  if(type==='vs_barrel'||type==='vs_stab'){
    if(ordre.indexOf(d.hero)<ordre.indexOf(d.vil)){d.turn.push(tbJoue(d,d.hero)+' check');d.P[d.hero].act='Check'}
    /* sizings JAMAIS collés aux seuils de ses règles (33/66/75/100 %) : au moins 4 points d'écart (son ask 2026-12-14 11:40, « 66 % pile = piège de tête ») */
    let m=1,pct=50;for(let k=0;k<40;k++){const t=tbRnd(100),c=t<12?25:t<25?45:t<45?50:t<60?58:t<78?86:t<90?92:t<96?115:130;m=Math.max(1,tbR1(d.pot*c/100));pct=Math.round(m/d.pot*100);if(![33,66,75,100].some(x=>Math.abs(pct-x)<8))break}/* marge 8 points (son signalement 14/12 19:12 : 80 % vs seuil 75 % = trop serré) */
    d.mise=m;d.misePct=pct;
    if(d.P[d.vil].stack-d.P[d.vil].inv<m+2)d.P[d.vil].stack=d.P[d.vil].inv+m+2+tbRnd(10);
    if(d.P[d.hero].stack-d.P[d.hero].inv<m+1)d.P[d.hero].stack=d.P[d.hero].inv+m+1+tbRnd(10);
    d.P[d.vil].bet=m;d.P[d.vil].act='Mise';d.turn.push(d.vil+' mise '+tbFmt(m)+' BB ('+tbPctNom(pct)+')');
  }else{avant.forEach(p=>{d.turn.push(p+' check');d.P[p].act='Check'})}
  live.forEach(p=>{if(d.P[p].stack-d.P[p].inv<2)d.P[p].stack=d.P[p].inv+2+tbRnd(8)});
  const st=live.map(p=>d.P[p].stack-d.P[p].inv).sort((a,b)=>a-b);
  const moi=d.P[d.hero].stack-d.P[d.hero].inv;d.effB=st.length>2&&moi>st[0]?(st[0]+st[1]+1)/2:st[0];d.psb=Math.round(d.effB/d.pot*10)/10;
  d.kind=type;d.adv=live.length-1;d.initPerdue=type==='stab'||type==='vs_stab';
  return d;
}
const tbPctNom=p=>({33:'1/3 pot',50:'1/2 pot',66:'2/3 pot',75:'3/4 pot',100:'pot'})[p]||p+' %';
// turn jouée seule : le flop est joué automatiquement (de façon cohérente avec la fiche Flop)
function tbTurnDirect(sp){
  const fl=TBR.spots.find(s=>s.id===sp.avant);
  for(let k=0;k<25;k++){let d,bet=0;
    if(sp.turn==='barrel'){d=tbScenario(tbPick(['cbet_ip','cbet_ip','cbet_3w']));if(fl){const j=tbJuge(tbRegles(fl),tbVars(d));if(j.exclu||j.action==='check')continue;bet=tbMaMise(d,j.action)}}
    else if(sp.turn==='stab'){/* son rappel 15/12 12:06 : après check-check au flop je peux stab QUEL QUE SOIT celui qui avait l'initiative préflop (moi, ou vilain, que je sois OOP ou IP) */d=tbScenario(tbPick(['cbet_ip','donk','vs_cbet']));if(d.kind==='vs_cbet'&&!tbIP(d))continue}
    else if(sp.turn==='vs_stab'){d=tbScenario(tbPick(['cbet_ip','donk']));if(d.adv!==1)continue;if(d.kind==='cbet_ip')d.vil=TB_POS.find(p=>p!==d.hero&&d.P[p].st!=='fold')}
    else{d=tbScenario('vs_cbet');if(fl){const j=tbJuge(tbRegles(fl),tbVars(d));if(j.exclu||j.action!=='call')continue}}
    return tbTurn(d,sp.turn,{bet})}
  return null;
}
// après ma réponse au flop : quel spot turn suit (si la Turn est cochée aussi) ?
function tbTurnNext(d,a){const cur=TBR.spots.find(s=>s.id===d.spot);if(!cur||(cur.rue||'Flop')!=='Flop')return null;
  const ts=d.spot==='1A'?(a==='check'?['stab','vs_stab']:a==='tapis'?[]:['barrel']):d.spot==='2A'?(a==='call'?['vs_barrel']:[]):d.spot==='1B'?(a==='check'?['stab']:[]):[];
  /* 1B (vilain avait l'initiative) : si je check et que ça checke derrière, je peux stab la turn (son rappel 15/12) */
  const ids=tbIds(),c=TBR.spots.filter(s=>ts.includes(s.turn)&&(s.avant===d.spot||(d.spot==='1B'&&s.turn==='stab'))&&ids.includes(s.id));if(!c.length)return null;
  if(d.turnPick&&c.some(s=>s.id===d.turnPick))return TBR.spots.find(s=>s.id===d.turnPick);
  d.turnPick=tbPickW(c.map(s=>s.id));return TBR.spots.find(s=>s.id===d.turnPick)}
function tbVersTurn(d,a,sp){
  for(let k=0;k<40;k++){const c=JSON.parse(JSON.stringify(d));tbTurn(c,sp.turn,{bet:a!=='check'?tbMaMise(c,a):0,carte:k===0&&d.debut?d.debut.turnCarte:null});
    const j=tbJuge(tbRegles(sp),tbVars(c));if(j.exclu)continue;
    if(c.debut)c.debut.turnCarte=c.board[3];c.spot=sp.id;c.j=j;delete c.suite;delete c.sansStat;c.rep=false;TB.d=c;TB.ans=null;tbRepOpen=false;tbMsg='';tbSave();return true}
  return false;
}
/* panneau de correction : se plie (on revoit la table) / se déplie, sans re-rendu (pas de saut) */
function tbPliSet(v){tbPli=v;const f=document.getElementById('tfb');if(f){f.classList.remove('anim');f.classList.toggle('pli',v);if(!v)f.scrollTop=0}}
document.addEventListener('click',ev=>{const f=document.getElementById('tfb');if(!f||view!=='table')return;
  if(ev.target.closest('button,textarea,a,input,summary,details,[data-tb="pli"]'))return;
  if(f.contains(ev.target)){tbPliSet(!tbPli);return}
  if(!tbPli)tbPliSet(true)});
/* ---- rendu ---- */
const TB_SYM={s:'♠',h:'♥',d:'♦',c:'♣'};
const tbCard=(c,cls='')=>`<span class="tc ${cls} s${c[1]}"><b>${c[0]==='T'?'10':c[0]}</b><i>${TB_SYM[c[1]]}</i></span>`;
const tbCarteTxt=c=>(c[0]==='T'?'10':c[0])+TB_SYM[c[1]];
const tbBack=()=>`<span class="tc bk"></span>`;
function tbSeat(d,p,where){
  const s=d.P[p],me=p===d.hero,folded=s.st==='fold',behind=s.stack-s.inv-(s.bet||0);
  const cards=me?`<div class="tcs hero">${d.hole.map(c=>tbCard(c,'big')).join('')}</div>`:(folded?'':`<div class="tcs">${tbBack()}${tbBack()}</div>`);
  const tag=s.act?`<span class="tact ${s.act==='Check'?'ck':s.act==='Mise'?'bt':'rz'}">${s.act}</span>`:folded?`<span class="tact fd">Couché</span>`:'';
  const init=!d.initPerdue&&(['cbet_ip','raise_cbet','cbet_3w','barrel'].includes(d.kind)?d.hero:d.vil)===p;
  const pos=folded?'':`<span class="tpos${tbIPp(d,p)?' ip':''}">${tbIPp(d,p)?'IP':'OOP'}${init?' · init':''}</span>`;
  return`<div class="tseat ${where}${folded?' out':''}${me?' me':''}">${cards}<div class="tpl"><span class="tav">${p}</span>${p==='BTN'?'<span class="tdl">D</span>':''}<span class="tinf"><b>${me?'Toi':(d.vil===p||d.adv===2?'Vilain':'Joueur')}${!me&&p===d.vil&&d.profil?' · '+d.profil:''}${pos}</b><small>${tbFmt(behind)} BB</small></span></div><div class="tactrow">${tag}${!me&&s.bet?`<div class="tbet"><span class="tchip"></span>${tbFmt(s.bet)} BB</div>`:''}</div></div>`;
}
function tbTable(d){
  const i=TB_POS.indexOf(d.hero),left=TB_POS[(i+1)%3],right=TB_POS[(i+2)%3];
  const where={[d.hero]:'sb0',[left]:'sl',[right]:'sr'};
  const bets=TB_POS.filter(p=>d.P[p].bet&&p===d.hero).map(p=>`<div class="tbet ${where[p]}"><span class="tchip"></span>${tbFmt(d.P[p].bet)} BB</div>`).join('');
  return`<div class="ttab"><div class="trail"><div class="tfelt">
    <div class="tpot">Pot ${d.potType==='limpe'?'limpé':'relancé'} <b>${tbFmt(d.pot)} BB</b><span class="teff">Eff. ${tbFmt(d.effB)} BB</span></div>${(()=>{const m=TB_POS.reduce((t,q)=>t+(d.P[q]&&d.P[q].bet||0),0);return m?`<div class="tpot ttot">Pot total <b>${tbFmt(d.pot+m)} BB</b></div>`:''})()}
    <div class="tboard">${d.board.map(c=>tbCard(c)).join('')}</div>
  </div></div>${tbSeat(d,left,'sl')}${tbSeat(d,right,'sr')}${tbSeat(d,d.hero,'sb0')}${bets}</div>`;
}
function rTable(){
  if(!TBR){if(!tbLoaded)tbLoad();return`<div class="card"><h2>Table d'entraînement</h2><p class="muted">${tbErr?esc(tbErr):'Chargement des règles…'}</p></div>`}
  if(Date.now()-tbLoaded>120000)tbLoad();
  if(!TB.d||!TBR.spots.some(s=>s.id===TB.d.spot))tbNew();
  const d=TB.d;if(!d)return`<div class="card"><p>${esc(tbErr)}</p></div>`;
  const spot=TBR.spots.find(s=>s.id===d.spot), on=new Set(TB.f.length?TB.f:TBR.spots.map(s=>s.id));
  const tot=Object.values(TB.st).reduce((a,x)=>({ok:a.ok+x.ok,n:a.n+x.ok+x.ko}),{ok:0,n:0});
  const ans=TB.ans, good=d.j.action, bonnes=tbBonnes(spot,d), A=tbActs(spot,d), gLab=bonnes.map(x=>(A.find(a=>a.id===x)||{label:x}).label).join(' ou ');
  const rues=tbRuesDispo(), ron=tbRuesOn(), on2=new Set(tbIds());
  const fil=`<div class="trues">${['Flop','Turn','River'].map(r=>`<button class="true${ron.includes(r)?' on':''}" data-tb="rue" data-id="${r}"${rues.includes(r)?'':' disabled'}>${r}</button>`).join('')}<button class="tauto tdur${TB.niv?' on n'+TB.niv:''}" data-tb="dur" aria-pressed="${TB.niv>0}">${['Facile','Moyen','Difficile'][TB.niv]}</button><button class="tauto${TB.auto?' on':''}" data-tb="auto" aria-pressed="${TB.auto}">Auto</button><span class="tsc">${tot.n?`${tot.ok}/${tot.n}`:''}</span></div>
  <div class="tfil">${TBR.spots.filter(s=>ron.includes(s.rue||'Flop')).map(s=>`<button class="tchipf${on2.has(s.id)?' on':''}${s.id===d.spot&&!TB.niv?' cur':''}" data-tb="f" data-id="${esc(s.id)}"><b>${esc(s.id)}</b> ${esc(s.nom)}</button>`).join('')}</div>`;
  const recit=`<div class="trec"><span><b>Préflop</b> ${d.L.map(esc).join(' · ')}</span>${d.flop.length?`<span><b>Flop</b> ${d.flop.map(esc).join(' · ')}</span>`:''}${d.board.length>3?`<span><b>Turn</b> ${esc(tbCarteTxt(d.board[3]))}${d.turn&&d.turn.length?' · '+d.turn.map(esc).join(' · '):''}</span>`:''}</div>`;
  const acts=`<div class="tacts${A.length>4?' n7':A.length===4?' n4':''}">${A.map(a=>{let c='';if(ans){if(bonnes.includes(a.id))c=' good';else if(a.id===ans)c=' bad';else c=' dim'}
    return`<button class="tab2${c}" data-tb="ans" data-id="${esc(a.id)}"${ans?' disabled':''}>${esc(a.label)}${a.note?`<small>${esc(a.note)}</small>`:''}</button>`}).join('')}</div>`;
  let fb='';
  if(ans){const v=tbVars(d),ok=bonnes.includes(ans);
    fb=`<div class="tfb ${ok?'ok':'ko'}${ok&&d.j.limite?' lim':''}${tbPli?' pli':''}${tbFbAnim?' anim':''}" id="tfb"><div class="tfh" data-tb="pli">${ok&&d.j.limite?'≈ Cas limite : '+esc(gLab)+', les deux se défendent':ok?'✓ Bonne réponse'+(bonnes.length>1?' ('+esc(gLab)+')':''):'✗ Bonne réponse : '+esc(gLab)}<span class="tpli" aria-hidden="true"></span></div>
    <div class="tfbody">
    ${tbVue(spot,d,v)}
    ${tbEqHtml(d)}
    ${A.some(x=>x.id==='raise')&&!tbVilAI(d)?`<div class="tfl"><span>Mon raise</span><b>${esc(tbRaiseTxt(d))}</b></div>`:''}
    <details class="tdon"><summary>Détail de la donne</summary>
    <div class="tfl"><span>Ma main</span><b>${esc(v.texteMain)}</b></div>
    <div class="tfl"><span>Board</span><b>${esc(v.texteBoard)}</b></div>
    ${d.misePct?`<div class="tfl"><span>Sizing</span><b>Vilain mise ${tbFmt(d.mise)} BB = ${tbPctNom(d.misePct)} (${d.misePct} %)</b></div>`:d.mise?`<div class="tfl"><span>Sizing</span><b>Vilain mise ${tbFmt(d.mise)} BB : ${d.mise<=1.5?'≤ 1,5 BB (petit)':'≥ 1,51 BB (gros)'}</b></div>`:''}
    ${spot.scenario==='donk'?`<div class="tfl"><span>Contexte</span><b>${d.adv===2?`3-way, ${d.potType==='limpe'?'pot limpé':'pot relancé, vilain IP '+d.profil}`:`HU, stack eff. ${tbFmt(d.effB)} BB pour un pot de ${tbFmt(d.pot)} BB = ${tbFmt(d.psb)} PSB`}</b></div>`:''}
    </details>
    <div class="tfs"><span>${esc(spot.source)}</span>${tbCoursId(spot)?`<button class="tlink" data-tb="cours">📖 Cours</button>`:''}${tbRepOpen||d.rep?'':`<button class="tlink" data-tb="rep">⚑ Signaler</button>`}</div>
    ${tbRepOpen?`<div class="trep"><textarea id="tbnote" rows="2" placeholder="Qu’est-ce qui te paraît faux ? (facultatif)">${esc(tbNote)}</textarea><div class="row"><button class="b small main" data-tb="repgo">Envoyer le signalement</button><button class="b small" data-tb="repno">Annuler</button></div></div>`:''}
    ${tbMsg?`<p class="muted" style="margin:8px 0 0">${esc(tbMsg)}</p>`:''}
    </div>
    <div class="row tfbtn">${ok?'':`<button class="b xl" data-tb="rejouer" title="Rejouer cette main">↺ Rejouer</button>`}<button class="b main xl grow" data-tb="next">${(d.suite&&ans!=='check'&&ans!=='tapis')||tbTurnNext(d,ans)?'Suite du coup':'Donne suivante'}</button></div></div>`}
  if(tbWin){fb='';
    var win=`<div class="twin" data-tb="skip"><span class="twc">✓</span><b>${esc((A.find(a=>a.id===ans)||{label:ans}).label)}</b></div>`}
  const dealCls=(tbAnim?' deal':'')+(tbRz?' rz':'');tbAnim=false;tbRz=false;tbFbAnim=false;
  requestAnimationFrame(tbFit);
  return`<div class="tp">${fil}<div class="twrap${dealCls}">${tbTable(d)}${win||''}</div>${recit}${acts}${fb}</div>`;
}
function tbNext(){clearTimeout(tbT);tbWin=false;tbPli=false;const suite=tbSuite();if(!suite){tbNew();tbAnim=true}else tbRz=true;if(view==='table'){tbTop();render();tbTop()}}
// remonte en haut tout de suite et encore après l'affichage (téléphone : la barre d'adresse qui revient décale la page)
function tbTop(){const go=()=>window.scrollTo({top:0,left:0,behavior:'instant'});if(document.activeElement)document.activeElement.blur();go();requestAnimationFrame(go);setTimeout(go,80);setTimeout(go,350)}
/* table à la taille de l'écran : tout (filtres, table, actions) tient sans faire défiler */
// hauteur d'écran stable (100svh = barre d'adresse affichée) : la table ne bouge plus quand on fait défiler
let tbH=0,tbW=0;function tbVh(){if(!tbH||innerWidth!==tbW){const e=document.createElement('div');e.style.cssText='position:fixed;top:0;height:100svh;width:0;visibility:hidden';document.body.appendChild(e);tbH=e.offsetHeight||innerHeight;e.remove();tbW=innerWidth}return tbH}
function tbFit(){const t=document.querySelector('.ttab:not(.rgtpt)');if(!t||!document.querySelector('.tacts'))return;t.style.width='';
  const tp=document.querySelector('.tp'),fb=document.getElementById('tfb'),acts=document.querySelector('.tacts');
  const bottom=acts.getBoundingClientRect().bottom+scrollY, top=tp.getBoundingClientRect().top+scrollY;
  const others=bottom-top-t.offsetHeight, hdr=document.querySelector('header').offsetHeight;
  const avail=tbVh()-hdr-others-14, w=Math.min(t.parentNode.clientWidth,Math.max(240,avail*1.18));
  t.style.width=w+'px';void fb}
addEventListener('resize',()=>{if(view==='table'&&innerWidth!==tbW){tbH=0;tbFit()}}); // seulement si la largeur change (rotation), pas au défilement
// raccourci vers le cours PDF du spot (le coup en cours reste là au retour)
function tbCoursId(sp){if(!sp.cours||typeof S==='undefined')return null;const c=(S.courses||[]).find(x=>x.tag===sp.cours.tag);return c?c.id:null}
/* ---- signalements : gardés sur l'appareil puis envoyés dans le dépôt (table/signalements.json) ---- */
async function tbPushReps(){
  if(!TB.rep.length||typeof SY==='undefined'||!SY.token||!SY.repo)return false;
  try{
    let list=[];const r=await gh('table/signalements.json',{raw:true});if(r)list=await r.json();
    list=list.concat(TB.rep);
    await ghPut('table/signalements.json',new TextEncoder().encode(JSON.stringify(list,null,1)),'Table : signalement');
    TB.rep=[];tbSave();return true;
  }catch(e){return false}
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-tb]');if(!b)return;
  const a=b.dataset.tb;
  if(a==='rue'){const r=b.dataset.id,on=new Set(tbRuesOn());if(on.has(r)){if(on.size>1)on.delete(r)}else on.add(r);TB.rues=['Flop','Turn','River'].filter(x=>on.has(x));TB.rue=TB.rues[0];tbNew();tbSave()}
  else if(a==='f'){const all=tbPool();let on=new Set(tbIds());
    if(on.has(b.dataset.id)){if(on.size>1)on.delete(b.dataset.id)}else on.add(b.dataset.id);
    TB.f=on.size===all.length?[]:[...on];if(TB.d&&!on.has(TB.d.spot))tbNew();tbSave()}
  else if(a==='ans'){if(TB.ans)return;TB.ans=b.dataset.id;const s=TB.d.sansStat?{ok:0,ko:0}:TB.st[TB.d.spot]||(TB.st[TB.d.spot]={ok:0,ko:0});const ok=tbBonnes(TBR.spots.find(x=>x.id===TB.d.spot),TB.d).includes(TB.ans);ok?s.ok++:s.ko++;if(!TB.d.sansStat){(TB.rh=TB.rh||[]).push((TBR.spots.find(x=>x.id===TB.d.spot)||{}).rue||'Flop');if(TB.rh.length>60)TB.rh.splice(0,TB.rh.length-60);tbJour((TBR.spots.find(x=>x.id===TB.d.spot)||{}).rue||'Flop',ok);tbJourSp(TB.d.spot,TB.d.j.regle,ok)}if(!TB.d.sansStat&&TB.d.j.regle!=null){const rk=TB.rk||(TB.rk={}),m=rk[TB.d.spot]||(rk[TB.d.spot]={}),x=m[TB.d.j.regle]||(m[TB.d.j.regle]={ok:0,ko:0});ok?x.ok++:x.ko++}tbSave();
    if(ok&&TB.auto&&!(TB.d&&TB.d.j&&TB.d.j.limite)){tbWin=true;render();clearTimeout(tbT);tbT=setTimeout(tbNext,650);return} // bonne réponse : animation puis main suivante
    if(!ok)tbFile(TB.d.debut||TB.d);tbPli=!ok;tbFbAnim=true;render();return} // mauvaise réponse : panneau plié par défaut (son choix) ; la correction s'ouvre en panneau par-dessus le bas de l'écran : la page ne défile jamais
  else if(a==='next'){tbNext();return}
  else if(a==='rejouer'){clearTimeout(tbT);tbWin=false;if(TB.d.debut){const keep=TB.d.debut;TB.d=JSON.parse(JSON.stringify(keep));TB.d.debut=keep}TB.ans=null;tbPli=false;tbRepOpen=false;tbMsg='';tbAnim=true;tbSave();render();tbTop();return}
  else if(a==='skip'){clearTimeout(tbT);tbWin=false;tbPli=false;tbFbAnim=true}
  else if(a==='pli'){tbPliSet(!tbPli);return} // pause : correction complète
  else if(a==='auto'){TB.auto=!TB.auto;tbSave()}
  else if(a==='dur'){TB.niv=(TB.niv+1)%3;const o=TB.dur;TB.dur=TB.niv===2;if(TB.ans||o!==TB.dur)tbNew();tbSave()}
  else if(a==='cours'){const sp=TBR.spots.find(x=>x.id===TB.d.spot),id=tbCoursId(sp);if(id&&typeof openCours==='function')openCours(id,{t:sp.cours.t||0,l:0});return}
  else if(a==='rep'){tbRepOpen=true;render();const t=document.getElementById('tbnote');if(t)t.focus();return}
  else if(a==='repno'){tbRepOpen=false;tbNote=''}
  else if(a==='repgo'){const d=TB.d,v=tbVars(d);
    TB.rep.push({date:new Date().toISOString(),spot:d.spot,main:d.hole.join(' '),board:d.board.join(' '),lecture:v.texteMain+' | '+v.texteBoard,
      contexte:{hero:d.hero,adv:d.adv,pot:d.potType,profil:d.profil,psb:d.psb,preflop:d.L,flop:d.flop},reponse:TB.ans,attendu:tbBonnes(TBR.spots.find(x=>x.id===d.spot),d).join('|'),mode:['facile','moyen','difficile'][TB.niv],regle:d.j.regle,pourquoi:tbPq(TBR.spots.find(x=>x.id===d.spot),d),
      note:tbNote||(document.getElementById('tbnote')||{}).value||''});tbNote='';
    d.rep=true;tbRepOpen=false;tbMsg='Signalement enregistré, merci.';tbSave();
    tbPushReps().then(ok=>{tbMsg=ok?'Signalement envoyé : on corrigera la règle.':'Signalement gardé sur ce téléphone (envoyé dès que la synchro marche).';if(view==='table')render()});}
  render();
});
/* ---- stats de la Table (affichées dans l'onglet Stats) ---- */
// détail d'un spot : où ça pèche précisément (règle = action + type de main)
function tbDetail(sp){const R=tbRegles(sp).regles,st=((TBA||tbAgg()).rk)[sp.id]||{};
  const L=Object.keys(st).map(i=>({i,r:R[i],x:st[i]})).filter(o=>o.r&&o.x.ok+o.x.ko).map(o=>({...o,n:o.x.ok+o.x.ko,p:Math.round(o.x.ok/(o.x.ok+o.x.ko)*100)})).sort((a,b)=>(+a.i)-(+b.i));
  if(!L.length)return`<p class="muted tdl0">Pas encore de détail : il se remplit au fil des mains.</p>`;
  const lab=id=>((sp.actions.concat((sp.difficile||{}).actions||[])).find(a=>a.id===id)||{label:id}).label;
  return`<div class="tdlist">${L.map(o=>`<div class="tdrow${o.p<90?' ko':''}"><span class="tga a-${esc(o.r.action)}">${esc(lab(o.r.action))}</span><span class="tdtx">${esc(o.r.pourquoi.replace(/\s*\([^)]*\{[^}]*\}[^)]*\)/g,'').replace(/\{[^}]*\}/g,'…'))}</span><b>${o.p} % <small>(${o.x.ok}/${o.n})</small></b></div>`).join('')}</div>`}
// stats : noms du cours en clair, détails ouverts gardés ouverts même si la page se redessine
const tbNomLong=s=>(s.rue||'Flop')+' · '+(s.titre||s.nom);
const tbDetOpen=new Set();
document.addEventListener('toggle',e=>{const t=e.target;if(t.classList&&t.classList.contains('tdet')){t.open?tbDetOpen.add(t.dataset.sp):tbDetOpen.delete(t.dataset.sp)}},true);
/* ---- période des stats (son choix : Auj. / 3 j / 7 j / 30 j) ---- */
const TB_PER=[[1,'Auj.'],[3,'3 j'],[7,'7 j'],[30,'30 j']];
const tbPer=()=>TB_PER.some(x=>x[0]===TB.per)?TB.per:7;
const tbDeb=n=>new Date(Date.now()-(n-1)*864e5).toLocaleDateString('sv-SE');
function tbJourSp(sp,rg,ok){const d=today(),a=TB.js||(TB.js={}),e=(a[d]=a[d]||{}),x=e[sp]=e[sp]||{ok:0,ko:0};ok?x.ok++:x.ko++;
  if(rg!=null){const b=TB.jk||(TB.jk={}),f=(b[d]=b[d]||{}),g=f[sp]=f[sp]||{},y=g[rg]=g[rg]||{ok:0,ko:0};ok?y.ok++:y.ko++}}
function tbAgg(){const d0=tbDeb(tbPer()),st={},rk={};
  Object.entries(TB.js||{}).forEach(([d,e])=>{if(d<d0)return;Object.entries(e).forEach(([sp,x])=>{const y=st[sp]=st[sp]||{ok:0,ko:0};y.ok+=x.ok;y.ko+=x.ko})});
  Object.entries(TB.jk||{}).forEach(([d,e])=>{if(d<d0)return;Object.entries(e).forEach(([sp,m])=>{const g=rk[sp]=rk[sp]||{};Object.entries(m).forEach(([r,x])=>{const y=g[r]=g[r]||{ok:0,ko:0};y.ok+=x.ok;y.ko+=x.ko})})});
  return{st,rk}}
const tbPerBar=()=>`<div class="tper"><span class="muted">Période</span>${TB_PER.map(([n,l])=>`<button class="tperb${tbPer()===n?' on':''}" data-per="${n}">${l}</button>`).join('')}</div>`;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-per]');if(!b)return;TB.per=+b.dataset.per;tbSave();render()});
let TBA=null;
function rTableStats(){
  if(!TBR){if(!tbLoaded)tbLoad().then(()=>{if(TBR&&view==='stats')render()});return''}
  TBA=tbAgg();const ST=TBA.st;
  const L=TBR.spots.map(s=>{const x=ST[s.id]||{ok:0,ko:0},n=x.ok+x.ko;return{s,n,p:n?Math.round(x.ok/n*100):null}}).filter(x=>x.n);
  if(!L.length)return`<div class="card"><h2>Post-flop</h2><p class="muted" style="margin:6px 0 0">Aucune main sur cette période.</p>${tbCourbe('t',TB.jr,'mains')}</div>`;
  const n=L.reduce((a,x)=>a+x.n,0),ok=L.reduce((a,x)=>a+(ST[x.s.id].ok),0);
  const weak=L.filter(x=>x.p<90);
  return`<div class="card"><h2>Post-flop</h2>${window.SGC?'':`<div class="grid" style="margin-top:12px">
  <div><div class="big">${Math.round(ok/n*100)}%</div><span class="muted">réussite</span></div>
  <div><div class="big">${n}</div><span class="muted">mains jouées</span></div>
  <div><div class="big" style="color:${weak.length?'var(--ko)':'var(--ok)'}">${weak.length}</div><span class="muted">spot${weak.length>1?'s':''} à travailler</span></div></div>`}${tbCourbe('t',TB.jr,'mains')}
  <h2 style="margin-top:16px">Par spot</h2><p class="muted" style="margin:2px 0 4px">Dans l'ordre du cours. <b style="color:var(--ko)">En rouge</b> : à travailler (sous l'objectif de 90 %). Touche un spot pour voir le détail.</p>
  ${L.map(x=>{const w=x.p<90;return`<details class="tdet" data-sp="${esc(x.s.id)}"${tbDetOpen.has(x.s.id)?' open':''}><summary><div class="thb"><span class="nm2"${w?' style="color:var(--ko);font-weight:700"':''}>${esc(tbNomLong(x.s))}</span><div class="bar"><i style="width:${x.p}%${w?';background:var(--ko)':''}"></i></div><span class="tpc">${x.p} % <small>(${ST[x.s.id].ok}/${x.n})</small></span></div></summary>${tbDetail(x.s)}</details>`}).join('')}
  ${weak.length?`<button class="b main xl" style="width:100%;margin-top:12px" data-tb="travail">Travailler ${weak.length>1?'ces spots':'ce spot'} à la table</button>`:''}</div>`;
}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-tb="travail"]');if(!b)return;
  const A=tbAgg().st;const weak=TBR.spots.filter(s=>{const x=A[s.id]||{ok:0,ko:0},n=x.ok+x.ko;return n&&x.ok/n<.9});
  if(!weak.length)return;TB.rues=[...new Set(weak.map(s=>s.rue||'Flop'))];TB.rue=TB.rues[0];TB.f=weak.map(s=>s.id);tbNew();tbSave();
  const t=document.querySelector('[data-tab="table"]');if(t)t.click()});
/* ---- onglet Stats simplifié : remplace rStats d'index.html (mise à jour sans redéployer) ---- */
rStats=function(){ // version simplifiée (son choix) : l'essentiel + thèmes à travailler + stats de la Table
  const d0=tbDeb(tbPer()),H=S.hist.filter(h=>h.d>=d0), tot=H.reduce((a,h)=>a+h.total,0), ok=H.reduce((a,h)=>a+h.ok,0), streak=streakDays();
  const th={};H.forEach(h=>Object.entries(h.th||{}).forEach(([t,x])=>{const e=th[t]=th[t]||{ok:0,ko:0};e.ok+=x.ok;e.ko+=x.n-x.ok}));
  const ths=Object.keys(th).filter(t=>th[t].ok+th[t].ko).map(t=>({t,ok:th[t].ok,p:Math.round(th[t].ok/(th[t].ok+th[t].ko)*100),n:th[t].ok+th[t].ko})).sort((a,b)=>{const o=S.tagOrder||[],x=o.indexOf(a.t),y=o.indexOf(b.t);return(x<0?999:x)-(y<0?999:y)});
  return`${tbPerBar()}${typeof rTableStats==='function'?rTableStats():''}<div class="card"><h2>Questions</h2><div class="grid" style="margin-top:12px">
  <div><div class="big">${tot?Math.round(ok/tot*100):0}%</div><span class="muted">réussite</span></div>
  <div><div class="big">${tot}</div><span class="muted">réponses</span></div>
  <div><div class="big">${streak}${streak?'<span style="font-size:15px"> 🔥</span>':''}</div><span class="muted">jour${streak>1?'s':''} d’affilée</span></div></div>${tbCourbe('q',tbQuizJours(),'questions')}
  ${ths.length?`<h2 style="margin-top:16px">Par thème</h2><p class="muted" style="margin:2px 0 4px">Dans l'ordre du cours. <b style="color:var(--ko)">En rouge</b> : à travailler (sous l'objectif de 90 %).</p>${ths.map(x=>`<div class="thb"><span class="nm2"${x.p<90?' style="color:var(--ko);font-weight:700"':''}>${esc(x.t||'Sans thème')}</span><div class="bar"><i style="width:${x.p}%${x.p<90?';background:var(--ko)':''}"></i></div><span class="tpc">${x.p} % <small>(${x.ok}/${x.n})</small></span></div>`).join('')}`:''}</div>
  ${(()=>{if(typeof SY==='undefined'||!SY.token)return'';let p={};try{p=JSON.parse(localStorage.getItem('quizpoker.pub'))||{}}catch(e){}return p.err?`<div class="card" style="border-color:var(--ko)"><p class="muted" style="margin:0">⚠ Publication publique en échec : ${esc(p.err)}</p></div>`:''})()}${location.hash==='#synchro'?rSync():SY.token&&SY.err?`<div class="card" style="border-color:var(--ko)"><p class="muted" style="margin:0">⚠ Synchro en pause : ${esc(SY.err)}. Ouvre l’adresse du site suivie de <b>#synchro</b> pour la régler.</p></div>`:''}`;
};
/* Ordre du menu (demande de Gaetan) : Table, Série, Stats, Cours */
(function(){const n=document.querySelector('nav');if(!n)return;['[data-rgnav]','[data-tab="table"]:not([data-rgnav])','[data-tab="today"]','[data-tab="stats"]','[data-tab="list"]'].forEach(q=>{const b=n.querySelector('button'+q);if(b)n.appendChild(b)})})();
/* ===== Courbes d'évolution par rue (Flop / Turn / River), table et quiz ===== */
const TB_RUES=['Flop','Turn','River'];
const tbRueQ=q=>{const m=/^\s*(flop|turn|river)\b/i.exec(q.q||'')||/^(flop|turn|river)$/i.exec(q.tag||'');return m?m[1][0].toUpperCase()+m[1].slice(1).toLowerCase():null};
// quiz : chaque série terminée garde le détail par rue (dans l'historique synchronisé)
if(typeof finish==='function'&&!finish._tb){const f0=finish;finish=function(){const was=sess&&sess.over;const r=f0.apply(this,arguments);
  try{if(!was&&sess&&sess.entry&&!sess.entry.rues){const o={};Object.entries(sess.res).forEach(([id,ok])=>{const q=byId(id),k=q&&tbRueQ(q);if(!k)return;const e=o[k]=o[k]||{ok:0,n:0};e.n++;if(ok)e.ok++});sess.entry.rues=o;const t={};Object.entries(sess.res).forEach(([id,ok])=>{const q=byId(id);if(!q)return;const e=t[q.tag||'']=t[q.tag||'']||{ok:0,n:0};e.n++;if(ok)e.ok++});sess.entry.th=t;save()}}catch(e){}return r};finish._tb=1}
// table : journal par jour et par rue
function tbJour(rue,ok){const j=TB.jr||(TB.jr={}),d=today(),e=(j[d]=j[d]||{}),x=e[rue]=e[rue]||{ok:0,n:0};x.n++;if(ok)x.ok++}
function tbQuizJours(){const j={};(S.hist||[]).forEach(h=>{if(!h.rues)return;const e=j[h.d]=j[h.d]||{};Object.entries(h.rues).forEach(([k,v])=>{const x=e[k]=e[k]||{ok:0,n:0};x.ok+=v.ok;x.n+=v.n})});return j}
const TB_MIN=10;
function tbCourbe(id,jr,unite){
  const days=Object.keys(jr||{}).sort().filter(d=>TB_RUES.some(r=>jr[d][r]&&jr[d][r].n>=TB_MIN));
  const lg=`<div class="tcleg">${TB_RUES.map(r=>`<span><i class="tc-${r}"></i>${r}</span>`).join('')}<span><i class="tcobj"></i>Objectif 90 %</span></div>`;
  if(!days.length)return`<h2 style="margin-top:16px">Évolution</h2>${lg}<p class="muted" style="margin:4px 0">La courbe se remplit dès qu'une journée compte au moins ${TB_MIN} ${unite} d'une même rue.</p>`;
  const W=320,H=150,L=30,R=10,T=8,B=20,n=days.length,X=i=>n<2?(L+W-R)/2:L+i*(W-L-R)/(n-1),Y=p=>T+(100-p)*(H-T-B)/100;
  const grid=[0,50,100].map(p=>`<line x1="${L}" x2="${W-R}" y1="${Y(p)}" y2="${Y(p)}" class="tcg"/><text x="${L-5}" y="${Y(p)+3}" class="tcax" text-anchor="end">${p}</text>`).join('')+`<line x1="${L}" x2="${W-R}" y1="${Y(90)}" y2="${Y(90)}" class="tcobjl"/>`;
  const fd=d=>d.slice(8,10)+'/'+d.slice(5,7);
  const xl=`<text x="${X(0)}" y="${H-5}" class="tcax" text-anchor="${n<2?'middle':'start'}">${fd(days[0])}</text>`+(n>1?`<text x="${X(n-1)}" y="${H-5}" class="tcax" text-anchor="end">${fd(days[n-1])}</text>`:'');
  const lines=TB_RUES.map(r=>{const pts=days.map((d,i)=>{const x=jr[d][r];return x&&x.n>=TB_MIN?[X(i),Y(Math.round(x.ok/x.n*100))]:null});
    const seg=[];let c=[];pts.forEach(p=>{if(p)c.push(p);else{if(c.length)seg.push(c);c=[]}});if(c.length)seg.push(c);
    return seg.map(s=>s.length>1?`<polyline class="tcl tc-${r}" points="${s.map(p=>p.join(',')).join(' ')}"/>`:'').join('')+pts.filter(Boolean).map(p=>`<circle class="tcp tc-${r}" cx="${p[0]}" cy="${p[1]}" r="4"/>`).join('')}).join('');
  const hit=days.map((d,i)=>{const w=n<2?W-L-R:(W-L-R)/(n-1);return`<rect class="tchit" data-tc="${id}" data-i="${i}" x="${X(i)-w/2}" y="0" width="${w}" height="${H}"/>`}).join('');
  const last=days[n-1];
  window.TB_TC=window.TB_TC||{};TB_TC[id]={days,jr,unite};
  return`<h2 style="margin-top:16px">Évolution</h2>${lg}<div class="tcbox"><svg viewBox="0 0 ${W} ${H}" class="tcsvg" role="img" aria-label="Réussite par jour et par rue">${grid}${xl}${lines}${hit}</svg></div><div class="tcinfo" id="tci-${id}">${tbTcTxt(id,n-1)}</div><p class="muted" style="margin:2px 0 0;font-size:11.5px">Un point = une journée, compté seulement à partir de ${TB_MIN} ${unite} dans la rue. Touche la courbe pour voir un jour.</p>`}
function tbTcTxt(id,i){const o=TB_TC[id],d=o.days[i],e=o.jr[d];return`<b>${d.slice(8,10)}/${d.slice(5,7)}</b> · `+TB_RUES.filter(r=>e[r]&&e[r].n).map(r=>{const x=e[r],p=Math.round(x.ok/x.n*100);return`<span${x.n<TB_MIN?' class="muted"':''}><i class="tcdot tc-${r}"></i>${r} ${p} % (${x.n})</span>`}).join(' ')}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.tchit');if(!t)return;const el=document.getElementById('tci-'+t.dataset.tc);if(el)el.innerHTML=tbTcTxt(t.dataset.tc,+t.dataset.i);document.querySelectorAll(`.tchit[data-tc="${t.dataset.tc}"]`).forEach(x=>x.classList.toggle('on',x===t))});
/* Amorce unique des courbes (son choix 2026-12-13) : tout ce qu'il a joué avant les courbes compte pour le 1er jour */
function tbJrInit(){try{if(!TB.jrInit&&TBR){const j=TB.jr||(TB.jr={}),d=today(),e={};TB.jrInit=1;
  const R=Object.fromEntries(TBR.spots.map(s=>[s.id,s.rue||'Flop']));
  Object.entries(TB.st||{}).forEach(([id,x])=>{const r=R[id]||'Flop',y=e[r]=e[r]||{ok:0,n:0};y.ok+=x.ok;y.n+=x.ok+x.ko});j[d]=e;tbSave()}}catch(e){}}
tbJrInit();
try{if(typeof S!=='undefined'&&!S.rues0&&S.hist&&S.hist.length){const o={};S.questions.forEach(q=>{const k=tbRueQ(q),n=(q.ok||0)+(q.ko||0);if(!k||!n)return;const y=o[k]=o[k]||{ok:0,n:0};y.ok+=q.ok||0;y.n+=n});
  S.hist.forEach(h=>{delete h.rues});const h=S.hist[S.hist.length-1];h.rues=o;S.rues0=1;save()}}catch(e){}

/* Amorce unique de la période (son choix 2026-12-13) : tout l'historique d'avant compte pour aujourd'hui */
try{if(!TB.jsInit){TB.jsInit=1;const d=today();TB.js=TB.js||{};TB.jk=TB.jk||{};TB.js[d]=JSON.parse(JSON.stringify(TB.st||{}));TB.jk[d]=JSON.parse(JSON.stringify(TB.rk||{}));tbSave()}}catch(e){}
try{if(typeof S!=='undefined'&&!S.th0&&S.hist&&S.hist.length){const o={};S.questions.forEach(q=>{const n=(q.ok||0)+(q.ko||0);if(!n)return;const y=o[q.tag||'']=o[q.tag||'']||{ok:0,n:0};y.ok+=q.ok||0;y.n+=n});
  S.hist.forEach(h=>{delete h.th});S.hist[S.hist.length-1].th=o;S.th0=1;save()}}catch(e){}

/* brouillon du signalement : survit aux ré-affichages (synchro, etc.) */
document.addEventListener('input',e=>{if(e.target&&e.target.id==='tbnote')tbNote=e.target.value});
/* anti-saut au démarrage : pendant 8 s, un ré-affichage automatique (synchro, contenu public) sans aucun changement ni action de sa part est ignoré */
const tbBoot=Date.now();let tbAct=0,tbSig=null;['pointerdown','keydown','popstate','hashchange'].forEach(t=>addEventListener(t,()=>tbAct++,true));
const tbSigNow=()=>{try{return[view,S.updatedAt,S.pubAt,(S.questions||[]).length,(S.courses||[]).length,!!TBR,tbAct,location.hash,TB.ans,TB.d&&TB.d.spot].join('|')}catch(e){return Math.random()}};
if(typeof render==='function'&&!render._tb){const r0=render;render=function(){const sg=tbSigNow();if(!render._force&&Date.now()-tbBoot<8000&&sg===tbSig)return;tbSig=sg;const a=document.activeElement,f=a&&a.id==='tbnote',pos=f?a.selectionStart:0;const r=r0.apply(this,arguments);if(f){const t=document.getElementById('tbnote');if(t&&document.activeElement!==t){t.focus();try{t.setSelectionRange(pos,pos)}catch(e){}}}return r};render._tb=1}
/* ===== Équité (sa demande 2026-12-13) : cote à payer + mon équité contre 2 ranges repères (simulation) ===== */
const TB_RV='23456789TJQKA';
function tbRank7(cs){ // cs = ['Kd',...] 5 à 7 cartes → nombre comparable (plus grand = meilleur)
  const r=cs.map(c=>TB_RV.indexOf(c[0])),su=cs.map(c=>c[1]);const cnt=Array(13).fill(0);r.forEach(x=>cnt[x]++);
  const fl=['s','h','d','c'].find(x=>su.filter(y=>y===x).length>=5);
  const st=rs=>{const h=new Set(rs);if(h.has(12))h.add(-1);for(let t=12;t>=3;t--){let ok=true;for(let k=0;k<5;k++)if(!h.has(t-k)){ok=false;break}if(ok)return t}return -1};
  const enc=(cat,ks)=>{let v=cat;for(let i=0;i<5;i++)v=v*13+(ks[i]??0);return v};
  if(fl){const fr=cs.filter(c=>c[1]===fl).map(c=>TB_RV.indexOf(c[0]));const sf=st(fr);if(sf>=0)return enc(8,[sf]);}
  const by=[...cnt.keys()].filter(x=>cnt[x]).sort((a,b)=>cnt[b]-cnt[a]||b-a);
  if(cnt[by[0]]===4)return enc(7,[by[0],Math.max(...r.filter(x=>x!==by[0]))]);
  if(cnt[by[0]]===3&&by.length>1&&cnt[by[1]]>=2)return enc(6,[by[0],by[1]]);
  if(fl)return enc(5,cs.filter(c=>c[1]===fl).map(c=>TB_RV.indexOf(c[0])).sort((a,b)=>b-a));
  const s5=st(r);if(s5>=0)return enc(4,[s5]);
  const hi=ex=>[...new Set(r)].filter(x=>!ex.includes(x)).sort((a,b)=>b-a);
  if(cnt[by[0]]===3)return enc(3,[by[0],...hi([by[0]])]);
  if(cnt[by[0]]===2&&cnt[by[1]]===2){const p=by.filter(x=>cnt[x]===2).sort((a,b)=>b-a).slice(0,2);return enc(2,[...p,...hi(p)])}
  if(cnt[by[0]]===2)return enc(1,[by[0],...hi([by[0]])]);
  return enc(0,hi([]));
}
function tbEquite(hole,board,filtre,n=1500){
  const all=[];for(const rr of TB_RV)for(const ss of 'shdc')all.push(rr+ss);
  const deck=all.filter(c=>!hole.includes(c)&&!board.includes(c));const vs=[];
  for(let i=0;i<deck.length;i++)for(let j=i+1;j<deck.length;j++){const v=[deck[i],deck[j]];if(filtre(v))vs.push(v)}
  if(!vs.length)return null;let w=0;
  for(let k=0;k<n;k++){const v=vs[Math.floor(Math.random()*vs.length)];const rest=deck.filter(c=>c!==v[0]&&c!==v[1]);const b=board.slice();
    while(b.length<5){const c=rest.splice(Math.floor(Math.random()*rest.length),1)[0];b.push(c)}
    const a=tbRank7(hole.concat(b)),o=tbRank7(v.concat(b));w+=a>o?1:a===o?.5:0}
  return Math.round(w/n*100)}
const tbEqCache={};
function tbEqHtml(d){try{
  const bets=TB_POS.map(p=>d.P[p].bet||0),mine=d.P[d.hero].bet||0,mx=Math.max(...bets);if(!(mx>mine))return'';
  const reste=d.P[d.hero].stack-d.P[d.hero].inv-mine;const call=Math.min(mx-mine,Math.max(reste,0));
  const fin=d.pot+bets.reduce((a,b)=>a+b,0)+call;const need=Math.round(call/fin*100);
  const k=d.hole.join('')+d.board.join('')+mx;let e=tbEqCache[k];
  if(!e){const top=v=>{const m=tbMain(v,d.board);return m.niveau>=TB_NIV.TOP};const large=v=>{const m=tbMain(v,d.board);return m.niveau>0||m.tirage};
    e=tbEqCache[k]=[tbEquite(d.hole,d.board,top),tbEquite(d.hole,d.board,large)]}
  return`<div class="tfl"><span>Équité</span><b>il en faut ${need} % (payer ${tbFmt(call)} BB pour un pot de ${tbFmt(fin)} BB)<br><small>ta main : ${e[0]??'–'} % contre top paire et mieux · ${e[1]??'–'} % contre toute paire ou tirage</small></b></div>`}catch(err){return''}}
/* ===== PUBLICATION AUTOMATIQUE du contenu public (son choix 2026-12-13) =====
   Sur SON appareil synchronisé, après chaque synchro : copie dans le dépôt PUBLIC <propriétaire>/quizpoker-public
   les thèmes théoriques (Préflop, Flop, Turn, River, Règles communes) + leurs cours PDF + la Table. Jamais ses stats ni Review / Patterns / Ranges. */
const TB_PUBTAG=/^(pr[ée]-?flop|flop|turn|river|r[èe]gles communes)$/i;
const tbPubRepo=()=>SY.repo?SY.repo.split('/')[0]+'/quizpoker-public':'';
async function tbGhP(path,o={}){const r=await fetch(`https://api.github.com/repos/${tbPubRepo()}/contents/${path}`,{method:o.method||'GET',cache:'no-store',body:o.body,
  headers:Object.assign({Authorization:'Bearer '+SY.token,Accept:'application/vnd.github+json'},o.body?{'Content-Type':'application/json'}:{})});
  if(r.status===404)return null;if(!r.ok)throw new Error(r.status===403?'la clé GitHub n’a pas le droit d’écrire dans quizpoker-public (403)':r.status===401?'clé refusée (401)':'erreur GitHub '+r.status);return r.json()}
async function tbPutP(path,u8,msg){const j=await tbGhP(path);const r=await tbGhP(path,{method:'PUT',body:JSON.stringify(Object.assign({message:msg,content:b64(u8)},j&&j.sha?{sha:j.sha}:{}))});if(!r)throw new Error('dépôt quizpoker-public introuvable pour la clé (404) : ajoute-le à la clé');return r}
const tbHash=async u8=>[...new Uint8Array(await crypto.subtle.digest('SHA-1',u8))].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,12);
let tbPubBusy=false,tbPubT=null;
async function tbPublier(){if(!SY.token||!SY.repo||tbPubBusy)return;tbPubBusy=true;const PK='quizpoker.pub';let st={};try{st=JSON.parse(localStorage.getItem(PK))||{}}catch(e){}
  try{const enc=t=>new TextEncoder().encode(t);
    const courses=[];for(const c of (S.courses||[]).filter(c=>TB_PUBTAG.test(c.tag||''))){const b=await pdfGet(c.id);if(!b)continue;const u8=new Uint8Array(await b.arrayBuffer());const v=await tbHash(u8);
      if(st['pdf:'+c.id]!==v){await tbPutP('cours/'+c.id+'.pdf',u8,'Cours '+(c.name||c.id));st['pdf:'+c.id]=v;localStorage.setItem(PK,JSON.stringify(st))}
      courses.push({id:c.id,name:c.name,tag:c.tag||'',file:'cours/'+c.id+'.pdf',v})}
    const qs=(S.questions||[]).filter(q=>!q.archived&&TB_PUBTAG.test(q.tag||'')).map(q=>({id:q.id,q:q.q,a:q.a,ah:q.ah||'',tag:q.tag||''}));
    const pub={questions:qs,tagOrder:(S.tagOrder||[]).filter(t=>TB_PUBTAG.test(t)),courses};
    const body=JSON.stringify(pub),h=await tbHash(enc(body));
    if(st.contenu!==h){pub.updatedAt=Date.now();await tbPutP('contenu.json',enc(JSON.stringify(pub)),'Contenu public');st.contenu=h;localStorage.setItem(PK,JSON.stringify(st))}
    // la Table : code + règles (ce que cet appareil a chargé)
    let code=null;try{code=JSON.parse(localStorage.getItem('quizpoker.table.code'))}catch(e){}
    const files=[]; /* 16/12 : l'appli ne publie PLUS le code ni les règles de la Table (elle republiait une vieille copie gardée sur l'appareil et écrasait le code à jour). Claude les publie directement. */
    for(const [f,t] of files){if(!t)continue;const u8=enc(t),v=await tbHash(u8);if(st[f]!==v){await tbPutP(f,u8,'Table');st[f]=v;localStorage.setItem(PK,JSON.stringify(st))}}
    st.err='';st.at=Date.now()}catch(e){st.err=String(e.message||e)}finally{try{localStorage.setItem(PK,JSON.stringify(st))}catch(e){}tbPubBusy=false}}
if(typeof pushData==='function'&&!pushData._tb){const p0=pushData;pushData=async function(){const r=await p0.apply(this,arguments);clearTimeout(tbPubT);tbPubT=setTimeout(tbPublier,4000);return r};pushData._tb=1}
if(typeof SY!=='undefined'&&SY.token)setTimeout(tbPublier,8000);
/* DÉMARRAGE : toujours en DERNIER (toutes les constantes ci-dessus doivent exister avant le premier affichage) */
try{tbPushReps()}catch(e){}
try{if(view==='table'||view==='stats'){render._force=1;render()}}catch(e){console.error(e)}finally{render._force=0}

/* ===== RANGES PRÉFLOP (flashcards) =====
   Données privées : ranges/grilles.json dans le dépôt de synchro (jamais publiées, pas dans ce fichier).
   Visible seulement sur un appareil synchronisé. Progression : localStorage quizpoker.ranges. */
let RG=null,RGerr='',RGmode=(()=>{try{return localStorage.getItem('quizpoker.tbmode')||'table'}catch(e){return'table'}})(),RGcur=null,RGshow=false,RGlast=null,RGload=false;
function rgR(){render._force=1;try{render()}finally{render._force=0}}
const RGK='quizpoker.ranges5',RK13='AKQJT98765432';
let RGP={};try{RGP=JSON.parse(localStorage.getItem(RGK))||{}}catch(e){}
let RGF={s:[],b:[]};try{RGF=JSON.parse(localStorage.getItem(RGK+'.f'))||{s:[],b:[]}}catch(e){}
const RGCOL={R:'#c23f37',O:'#e08238',G:'#519c57',Y:'#ecc94b',I:'#9aa2ae',N:'#14214a',P:'#7f5ad0',X:'#6b4426',D:'#b8983a',B:'#6b4426',Z:'#8a3a22',K:'#e88ab8'};
const RGSP={btn:['3-way','BTN'],sbbb:['3-way','SB vs BB (BTN fold)'],sblimp:['3-way','SB vs BTN limp'],bbbtn:['3-way','BB vs BTN limp (SB fold)'],bbsb:['3-way','BB vs SB limp (BTN fold)'],husb:['HU','SB'],hubb:['HU','BB vs SB limp']};
const RGA={btn:{R:'Open/call',O:'Open/fold',G:'Shove'},sbbb:{O:'Open/fold',Y:'Limp/fold',G:'Shove',R:'Open/call',I:'Limp/call iso',N:'Limp/call vs shove'},
 sblimp:{Y:'Call',G:'Shove',P:'Iso tierstack',X:'Iso/call'},bbbtn:{G:'Shove',P:'Iso tierstack',X:'Iso/call'},bbsb:{D:'Iso/fold',G:'Shove',P:'Iso tierstack',B:'Iso/call'},
 husb:{O:'Open/fold',Y:'Limp/fold',G:'Shove',R:'Open/call',I:'Limp/call iso',Z:'Open/broke',N:'Limp/call vs shove',K:'Limp/broke'},hubb:{P:'Iso tierstack',D:'Iso/fold',G:'Shove',B:'Iso/call'}};
const RGFOLD={btn:'Fold',sbbb:'Fold',sblimp:'Fold',bbbtn:'Check',bbsb:'Check',husb:'Fold',hubb:'Check'};
const RGIV=[60e3,10*60e3,864e5,3*864e5,7*864e5,16*864e5,35*864e5,70*864e5];
const rgHand=(r,c)=>r==c?RK13[r]+RK13[r]:RK13[Math.min(r,c)]+RK13[Math.max(r,c)]+(c>r?'s':'o');
function rgRuns(cells){const out=[],bt=[];let i=0;while(i<cells.length){if(!cells[i][2]){i++;continue}let j=i;while(j+1<cells.length&&cells[j+1][2])j++;
 const a=rgHand(cells[i][0],cells[i][1]),b=rgHand(cells[j][0],cells[j][1]);out.push(i==0&&j>i?b+'+':i==j?a:a+'-'+b);bt.push(cells[j][0]+','+cells[j][1]);i=j+1}return[out,bt]}
function rgAnalyse(g,L){const lines=[],bot=new Set(),add=([o,b])=>{b.forEach(x=>bot.add(x));return o};
 const p=add(rgRuns([...Array(13)].map((_,k)=>[k,k,g[k][k]==L])));if(p.length)lines.push(['Paires',p.join(', ')]);
 for(let h=0;h<12;h++){const s=[],o=[];for(let x=h+1;x<13;x++){s.push([h,x,g[h][x]==L]);o.push([x,h,g[x][h]==L])}
  const rs=add(rgRuns(s)),ro=add(rgRuns(o)),parts=[];if(rs.length)parts.push(rs.join(', '));if(ro.length)parts.push(ro.join(', '));if(parts.length)lines.push([RK13[h]+'x',parts.join(' · ')])}
 return{lines,bot}}
function rgCells(h,t){if(h<0)return[...Array(13)].map((_,k)=>[k,k]);const a=[[h,h]];for(let x=h+1;x<13;x++)a.push(t=='s'?[h,x]:[x,h]);return a}
function rgFam(g,L,h,t){const cs=rgCells(h,t),bot=new Set(),parts=[],runs=[];let i=0;
 while(i<cs.length){if(g[cs[i][0]][cs[i][1]]!=L){i++;continue}let j=i;while(j+1<cs.length&&g[cs[j+1][0]][cs[j+1][1]]==L)j++;
  const a=rgHand(...cs[i]),b=rgHand(...cs[j]);parts.push(i==j?`<b>${a}</b>`:`${a} → <b>${b}</b>`);bot.add(cs[j][0]+','+cs[j][1]);runs.push(cs.slice(i,j+1).map(x=>x[0]+','+x[1]));i=j+1}
 const all=parts.length==1&&g[cs[0][0]][cs[0][1]]==L&&g[cs[cs.length-1][0]][cs[cs.length-1][1]]==L;
 const onlyP=h>=0&&runs.length==1&&runs[0].length==1&&runs[0][0]==h+','+h;
 return{any:parts.length>0,triv:all||onlyP,txt:parts.join(', '),bot,runs,cells:new Set(runs.flat())}}
const rgFamName=(h,t)=>h<0?'paires':t=='b'?RK13[h]:RK13[h]+t;
function rgFamB(g,L,h,t){if(t!=='b'){const f=rgFam(g,L,h,t);f.rl=f.runs.map(r=>({l:t,r}));return f}
 const a=rgFam(g,L,h,'s'),b=rgFam(g,L,h,'o');const tx=[];if(a.any)tx.push('<span class="muted">s</span> '+a.txt);if(b.any)tx.push('<span class="muted">o</span> '+b.txt);
 return{any:a.any||b.any,triv:(a.triv||!a.any)&&(b.triv||!b.any),txt:tx.join(' · '),bot:new Set([...a.bot,...b.bot]),runs:a.runs.concat(b.runs),rl:a.runs.map(r=>({l:'s',r})).concat(b.runs.map(r=>({l:'o',r}))),cells:new Set([...a.cells,...b.cells])}}
let RGC=[];
async function rgLoad(){if(RGload)return;RGload=true;
 const c=(()=>{try{return JSON.parse(localStorage.getItem(RGK+'.g'))}catch(e){return null}})();
 if(SY&&SY.token&&SY.repo){try{const r=await fetch(`https://api.github.com/repos/${SY.repo}/contents/ranges/grilles.json`,{cache:'no-store',headers:{Authorization:'Bearer '+SY.token,Accept:'application/vnd.github.raw'}});
  if(r.ok){RG=await r.json();try{localStorage.setItem(RGK+'.g',JSON.stringify(RG))}catch(e){}}}catch(e){}}
 if(!RG){try{const r=await fetch(PUB_BASE+'ranges/grilles.json',{cache:'no-store'});if(r.ok){RG=await r.json();try{localStorage.setItem(RGK+'.g',JSON.stringify(RG))}catch(e){}}}catch(e){}}
 if(!RG&&c)RG=c;if(!RG)RGerr='Ranges indisponibles pour le moment (pas de connexion ?).';
 RGC=[];if(RG)for(const id in RG){const base=id.replace(/\d+$/,''),g=RG[id];if(!RGA[base])continue;for(const L in RGA[base])for(let h=-1;h<12;h++)for(const t of h<0?['p']:['s','o']){const f=rgFamB(g,L,h,t);if(f.any&&!f.triv)RGC.push({k:id+':'+L+':'+h+t,id,base,bb:id.slice(base.length),L,h,t,name:RGA[base][L]})}}
 RGcur=rgPick();if(view==='table')rgR()}
const rgIn=c=>(!RGF.s.length||RGF.s.includes(c.base))&&(!RGF.b.length||RGF.b.includes(c.bb));
function rgPick(){const now=Date.now(),A=RGC.filter(rgIn),L=A.filter(c=>c.k!==RGlast||A.length==1);
 const due=L.filter(c=>RGP[c.k]&&RGP[c.k].d<=now).sort((a,b)=>RGP[a.k].d-RGP[b.k].d);if(due.length)return due[0];
 const nw=L.filter(c=>!RGP[c.k]);return nw.length?nw[Math.floor(Math.random()*nw.length)]:null}
function rgWhen(t){const m=Math.round((t-Date.now())/6e4);return m<60?`dans ${Math.max(1,m)} min`:m<1440?`dans ${Math.round(m/60)} h`:`dans ${Math.round(m/1440)} j`}
function rRanges(){
 if(!RG){rgLoad();return`<div class="card"><p class="muted" style="margin:0">${RGerr||'Chargement des ranges…'}</p></div>`}
 const now=Date.now(),A=RGC.filter(rgIn);let due=0,nw=0,ok=0;A.forEach(c=>{const p=RGP[c.k];if(!p)nw++;else if(p.d<=now)due++;else if(p.b>=3)ok++});
 const bbs=[...new Set(RGC.map(c=>c.bb))].sort((a,b)=>b-a),nf=RGF.s.length+RGF.b.length;
 const fil=`<details class="rgf"${RGF.open?' open':''}><summary data-rg="fo">Spots et tapis : ${nf?(RGF.s.length?RGF.s.length+' spot'+(RGF.s.length>1?'s':''):'tous spots')+', '+(RGF.b.length?RGF.b.map(b=>b+' BB').join(', '):'tous tapis'):'tout'}</summary>
  <div class="rgch">${Object.keys(RGSP).map(s=>`<button class="rgc${RGF.s.includes(s)?' on':''}" data-rg="fs" data-id="${s}">${RGSP[s][0]} · ${RGSP[s][1]}</button>`).join('')}</div>
  <div class="rgch">${bbs.map(b=>`<button class="rgc${RGF.b.includes(b)?' on':''}" data-rg="fb" data-id="${b}">${b} BB</button>`).join('')}</div></details>`;
 const cnt=`<div class="rgcnt"><span><b>${due}</b> à revoir</span><span><b>${nw}</b> nouvelles</span><span><b>${ok}</b> acquises</span><span><b>${A.length}</b> cartes</span></div>`;
 const c=RGcur;
 if(!c){const nx=A.filter(c=>RGP[c.k]).sort((a,b)=>RGP[a.k].d-RGP[b.k].d)[0];
  return cnt+fil+`<div class="card rgcard" style="text-align:center"><h2>Rien à revoir pour l'instant</h2><p class="muted">${nx?'Prochaine carte '+rgWhen(RGP[nx.k].d)+'.':''}</p><button class="rgbig" data-rg="adv">Réviser quand même</button></div>`}
 const [f,s]=RGSP[c.base];
 let h=`<div class="card rgcard"><span class="rgtag">${f}</span><div class="rgspot">${s}</div><div class="rgbb">${c.bb} BB</div><div class="rgask"><i class="rgsw" style="background:${RGCOL[c.L]}"></i><b>${c.name}</b> <span class="rgfam">${rgFamName(c.h,c.t)}</span> : ${c.h<0?'de ?? à ??':c.t=='b'?'toutes les mains '+RK13[c.h]+' (s et o)':'lesquelles'} ?</div>`;
 const g0=RG[c.id],F0=rgFamB(g0,c.L,c.h,c.t),lines0=c.t=='b'?[['s',rgCells(c.h,'s')],['o',rgCells(c.h,'o')]]:[[c.t,rgCells(c.h,c.t)]];if(!RGin||RGin.k!==c.k)RGin={k:c.k,sel:null,ok:[],res:null,bad:''};
 const hk=k=>{const[a,b]=k.split(',').map(Number);return rgHand(a,b)};
 if(!RGshow){const nb=F0.rl.length,done=RGin.ok.map(o=>o.r.length>1?hk(o.r[0])+' → '+hk(o.r[o.r.length-1]):hk(o.r[0]));
  return cnt+fil+h+`<p class="rgin">${nb>1?`<b>${nb} plages</b> à trouver. `:''}Touche la 1re main d'une plage, puis la dernière (deux fois la même si une seule main).${done.length?`<br>Trouvé : <b>${done.join(', ')}</b>`:''}${RGin.sel?`<br>De <b>${hk(RGin.sel.split('|')[1])}</b> à … ?`:''}</p>
  ${lines0.map(([l,cs])=>`${lines0.length>1?`<div class="rgkl">${l=='s'?'Suited':'Offsuit'}</div>`:''}<div class="rgkp">${cs.map(([r,x])=>{const k=r+','+x,id=l+'|'+k;return`<button data-rg="pick" data-id="${id}" class="${RGin.sel==id?'sel':''}${RGin.ok.some(o=>o.l==l&&o.r.includes(k))?' got':''}">${rgHand(r,x)}</button>`}).join('')}</div>`).join('')}
  <button class="rgbig rgno" data-rg="flip">Je ne sais pas</button></div>`}
 const g=RG[c.id],F=rgFamB(g,c.L,c.h,c.t),bot=F.bot,inF=F.cells;let cells='';
 for(let r=0;r<13;r++)for(let x=0;x<13;x++){const l=g[r][x],fo=l=='W',on=inF.has(r+','+x);
  cells+=`<div class="rgx${fo?' f':''}${on?' on':''}${l==c.L&&bot.has(r+','+x)?' bt':''}"${fo?'':` style="background:${RGCOL[l]};color:${'NBZP'.includes(l)?'#fff':'#13202c'}"`}>${rgHand(r,x)}</div>`}
 const used=g.join('');
 const leg=Object.entries(RGA[c.base]).filter(([l])=>used.includes(l)).map(([l,n])=>`<span><i class="rgsw" style="background:${RGCOL[l]}"></i>${n}</span>`).join('')+(used.includes('W')?`<span><i class="rgsw" style="background:#fff"></i>${RGFOLD[c.base]}</span>`:'');
 return cnt+fil+h+`<div class="rggrid">${cells}</div><div class="rgleg">${leg}</div><div class="rgtxt">${c.name} ${rgFamName(c.h,c.t)} : ${F.txt}</div>
  <p class="muted" style="font-size:12px;margin:6px 0 0">En couleur : la plage demandée. Cadre = bottom.</p>
  <div class="rgres ${RGin&&RGin.res=='ok'?'ok':'ko'}">${RGin&&RGin.res=='ok'?'✓ Juste !':RGin&&RGin.bad?'✗ Tu as mis : <b>'+RGin.bad+'</b>':'✗ À revoir'}</div>
  <button class="rgbig" data-rg="nxt">Carte suivante</button></div>`}
function rgRec(q){const k=RGcur.k,p=RGP[k]||{b:0,n:0,ok:0},now=Date.now();p.n++;
 if(q==0){p.b=0;p.d=now+RGIV[0]}else{p.ok++;p.b=Math.min(RGIV.length-1,p.b+1+(p.n==1?1:0));p.d=now+RGIV[p.b]}
 p.t=now;RGP[k]=p;RGlast=k;try{localStorage.setItem(RGK,JSON.stringify(RGP))}catch(e){}}
let RGin=null;
function rgGrade(q){const k=RGcur.k,p=RGP[k]||{b:0,n:0,ok:0},now=Date.now();p.n++;
 if(q==0){p.b=0;p.d=now+RGIV[0]}else if(q==1){p.b=Math.max(1,p.b);p.d=now+RGIV[p.b]}else{p.ok++;p.b=Math.min(RGIV.length-1,p.b+1+(p.n==1?1:0));p.d=now+RGIV[p.b]}
 p.t=now;RGP[k]=p;RGlast=k;try{localStorage.setItem(RGK,JSON.stringify(RGP))}catch(e){}RGshow=false;RGcur=rgPick()}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-rg]');if(!b||view!=='table')return;const a=b.dataset.rg,id=b.dataset.id;
 if(a==='mode'){RGmode=id;try{localStorage.setItem('quizpoker.tbmode',id)}catch(e){}rgR();return}
 if(a==='fo'){ev.preventDefault();RGF.open=!RGF.open}
 else if(a==='fs'||a==='fb'){const t=a==='fs'?'s':'b',arr=RGF[t];arr.includes(id)?arr.splice(arr.indexOf(id),1):arr.push(id);if(!RGcur||!rgIn(RGcur)||!RGshow){RGshow=false;RGcur=rgPick()}}
 else if(a==='flip'){RGshow=true;if(RGin)RGin.res='ko';rgRec(0)}
 else if(a==='nxt'){RGshow=false;RGin=null;RGcur=rgPick();scrollTo(0,0)}
 else if(a==='pick'&&RGin&&!RGshow){const c=RGcur,F=rgFamB(RG[c.id],c.L,c.h,c.t),[l2,k2]=id.split('|');
  if(!RGin.sel)RGin.sel=id;else{let[l1,k1]=RGin.sel.split('|');RGin.sel=null;const pair=c.h>=0&&k1==c.h+','+c.h;if(pair)l1=l2;
   const cs=rgCells(c.h,l2=='p'?'p':l2),ix=k=>cs.findIndex(([r,x])=>r+','+x==k);let a1=ix(k1),b1=ix(k2);if(a1>b1)[a1,b1]=[b1,a1];
   const hh=i=>rgHand(...cs[i]),m=l1==l2&&a1>=0?F.rl.find(o=>o.l==l2&&!RGin.ok.includes(o)&&ix(o.r[0])==a1&&ix(o.r[o.r.length-1])==b1):null;
   if(m){RGin.ok.push(m);if(RGin.ok.length==F.rl.length){RGin.res='ok';RGshow=true;rgRec(2)}}
   else{RGin.res='ko';RGin.bad=a1<0?'?':a1==b1?hh(a1):hh(a1)+' → '+hh(b1);RGshow=true;rgRec(0)}}}
 else if(a==='g'){rgGrade(+id);scrollTo(0,0)}
 else if(a==='adv'){const A=RGC.filter(rgIn);RGcur=A.slice().sort((x,y)=>(RGP[x.k]?.d||0)-(RGP[y.k]?.d||0)).find(c=>c.k!==RGlast)||A[0];RGshow=false}
 try{localStorage.setItem(RGK+'.f',JSON.stringify(RGF))}catch(e){}rgR()});
(function(){const st=document.createElement('style');st.textContent=`
.rgsw2{display:flex;gap:6px;margin:0 0 10px}.rgsw2 button{flex:1;min-height:40px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-weight:700;font-size:14px;cursor:pointer}
.rgsw2 button.on{background:var(--gold);border-color:var(--gold);color:#fff}
.rgcnt{display:flex;gap:12px;flex-wrap:wrap;font-size:13px;color:var(--muted);margin:0 0 8px}.rgcnt b{color:var(--ink);font-size:15px}
.rgf{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin-bottom:10px}.rgf summary{cursor:pointer;font-weight:600;font-size:14px}
.rgch{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.rgc{border:1px solid var(--line);background:transparent;color:var(--ink);border-radius:99px;padding:6px 11px;font-weight:600;font-size:13px;min-height:34px;cursor:pointer}.rgc.on{background:var(--gold);border-color:var(--gold);color:#fff}
.rgtag{display:inline-block;font-size:12px;font-weight:700;color:var(--gold);border:1px solid var(--gold);border-radius:6px;padding:1px 7px}
.rgtag.hu{background:#0f2a43;border-color:#0f2a43;color:#fff;font-size:13px;padding:2px 9px;letter-spacing:.02em}.rgcard.hu{box-shadow:inset 4px 0 0 #0f2a43}
.rgspot{font-size:21px;font-weight:800;line-height:1.15;margin:8px 0 2px}.rgbb{font-size:36px;font-weight:800;line-height:1.05;color:var(--gold)}
.rgask{margin-top:12px;font-size:17px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rgsw{width:16px;height:16px;border-radius:4px;display:inline-block;border:1px solid #0003;flex:none}
.rgbig{width:100%;margin-top:14px;border:0;border-radius:12px;background:var(--gold);color:#fff;font-weight:700;font-size:16px;min-height:50px;cursor:pointer}
.rggrid{display:grid;grid-template-columns:repeat(13,minmax(0,1fr));gap:2px;margin-top:12px}
.rgx{aspect-ratio:1;border-radius:3px;display:flex;align-items:center;justify-content:center;font-size:clamp(8px,2.4vw,11px);font-weight:700;letter-spacing:-.03em;opacity:.4}
.rgx:not(.on):not(.f){filter:grayscale(.55);opacity:.5}.rgx.on{opacity:1}.rgx.bt{box-shadow:inset 0 0 0 2px #0f2a43,inset 0 0 0 3.5px #fff}.rgx.f{background:#e4e8ed;color:#5b6b7c}.rgx.f.on{background:#fff;color:#13202c;box-shadow:inset 0 0 0 1.5px #5b6b7c}
.rgleg{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:8px;font-size:12px;color:var(--muted)}.rgleg span{display:flex;align-items:center;gap:5px}.rgleg .rgsw{width:12px;height:12px}
.rgtxt{margin-top:10px;font-size:17px;line-height:1.5}.rgfam{font-weight:800;background:var(--soft);border-radius:6px;padding:1px 8px}
.rggr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:14px}.rggr button{border:0;border-radius:12px;min-height:52px;font-weight:700;font-size:15px;color:#fff;cursor:pointer}
.rggr small{display:block;font-weight:400;font-size:12px;opacity:.85}.rggr .r{background:#c23f37}.rggr .h{background:#d98a2b}.rggr .s{background:#2f8f5b}`;document.head.appendChild(st)})();
(function(){const r0=rTable;const ok=()=>SY&&SY.token&&SY.repo||RG||(()=>{try{return!!localStorage.getItem(RGK+'.g')}catch(e){return false}})();
 rTable=function(){if(RGmode==='ranges'){rgNav();return rRangesHand()}rgNav();return r0()}})();

var RGt0=0,RGev=null,RGmen=null;
/* MAÎTRISE PAR LIGNE (sa demande 2026-12-13) : une erreur = toute la ligne non maîtrisée.
   Les réponses sur cette ligne dans les 30 min qui suivent l'erreur (il vient de voir la correction) comptent peu ;
   la ligne revient plus tard (prochaine séance / jours suivants) pour une vraie vérification. RGM.ln[clé] = {b,d,err,n} */
const RGTAINT=30*60e3;
function rgLineKey(d){return d.id+'|'+(d.r==d.c?'p':d.c>d.r?'s'+d.r:'o'+d.c)}
function rgLn(d){RGM.ln=RGM.ln||{};const k=rgLineKey(d);return RGM.ln[k]||(RGM.ln[k]={b:0,d:0,err:0,n:0})}
function rgTainted(d){const l=rgLn(d);return l.err&&Date.now()-l.err<RGTAINT}
function rgLineErr(d){const l=rgLn(d),now=Date.now();l.err=now;l.b=0;l.n++;l.d=now+4*3600e3}
function rgLineOk(d,q){const l=rgLn(d),now=Date.now();l.n++;if(rgTainted(d))return;if(q>=1){l.b=Math.min(RGIV.length-1,l.b+1);l.d=now+RGIV[Math.max(2,l.b)]}else if(q<.75){rgLineErr(d)}}
function rgQ(q){return RGd&&rgTainted(RGd)?Math.min(q,.5):q}
/* ===== RANGES : mode « donne une main » =====
   Spot + tapis + main, toujours les mêmes boutons. Mains surtout aux frontières. Un spot à la fois jusqu'à 90 % (30 dernières), puis mélange.
   Progression : localStorage quizpoker.rgm */
const RGBC={fold:'#ffffff',call:'#ecc94b',shove:'#519c57',of:'#e08238',oc:'#c23f37',ob:'#8a3a22',lf:'#f5e08e',lci:'#9aa2ae',lcs:'#14214a',lb:'#e88ab8',if:'#b8983a',ic:'#6b4426',it:'#7f5ad0',i4:'#a8743e'};
const RGU=[['fold','Fold / Check'],['call','Call'],['shove','Shove'],['of','Open/fold'],['oc','Open/call'],['ob','Open/broke'],['lf','Limp/fold'],['lci','Limp/call iso'],['lcs','Limp/call vs shove'],['lb','Limp/broke'],['if','Iso/fold'],['ic','Iso/call'],['it','Iso tierstack']];
const RGUM={btn:{R:'oc',O:'of',G:'shove'},sbbb:{O:'of',Y:'lf',G:'shove',R:'oc',I:'lci',N:'lcs'},sblimp:{Y:'call',G:'shove',P:'it',X:'ic'},bbbtn:{G:'shove',P:'it',X:'ic'},
 bbsb:{D:'if',G:'shove',P:'it',B:'ic'},husb:{O:'of',Y:'lf',G:'shove',R:'oc',I:'lci',Z:'ob',N:'lcs',K:'lb'},hubb:{P:'it',D:'if',G:'shove',B:'ic'}};
const rgU=(base,l)=>l=='W'?'fold':RGUM[base][l];
const RGMK='quizpoker.rgm';let RGM={it:{},h:{}};try{RGM=JSON.parse(localStorage.getItem(RGMK))||RGM}catch(e){}
let RGsub=(()=>{try{return localStorage.getItem(RGMK+'.sub')||'main'}catch(e){return'main'}})(),RGd=null,RGans=null,RGq=[],RGauto=(()=>{try{return localStorage.getItem(RGMK+'.auto')!=='0'}catch(e){return true}})();
function rgIds(){return Object.keys(RG||{}).filter(id=>RGA[id.replace(/\d+$/,'')])}
function rgAcc(id){const h=RGM.h[id]||[];return{n:h.length,p:h.length?Math.round(h.reduce((a,b)=>a+b,0)/h.length*100):0}}
function rgCurSpot(){return rgIds().filter(id=>{const b=id.replace(/\d+$/,'');return(!RGF.s.length||RGF.s.includes(b))&&(!RGF.b.length||RGF.b.includes(id.slice(b.length)))}).find(id=>{const a=rgAcc(id);return a.n<20||a.p<90})}
function rgPool(){const ids=rgIds().filter(id=>{const b=id.replace(/\d+$/,'');return(!RGF.s.length||RGF.s.includes(b))&&(!RGF.b.length||RGF.b.includes(id.slice(b.length)))});
 if(RGauto){const c=rgCurSpot();if(c)return[c]}return ids}
function rgFront(g,r,c){const l=g[r][c];return[[r-1,c],[r+1,c],[r,c-1],[r,c+1]].some(([a,b])=>a>=0&&b>=0&&a<13&&b<13&&g[a][b]!==l)}
/* Blocs (son choix 2026-12-13) : en mélange, 2-3 mains sur une même range, ~10 s'il se trompe, puis une autre range
   (on fait tourner toutes les ranges cochées ; préférence aux ranges en retard ou fragiles). */
let RGB=null,RGlastQ=null;
function rgBloc(pool){const now=Date.now();
 if(RGB&&pool.includes(RGB.id)){if(RGlastQ!=null){RGB.n++;if(RGlastQ<.75){RGB.err++;RGB.len=RGB.libre?Math.min(10,RGB.len+2):5}}/* sa règle 2026-12-13 : 2 mains si tout est bon, 5 max sur ce spot+tapis dès une erreur */RGlastQ=null;if(RGB.n<RGB.len)return RGB.id}
 RGlastQ=null;const prev=RGB&&RGB.id,hist=RGB?RGB.hist:[],bs=id=>id.replace(/\d+$/,'');
 // parcours : le 1er bloc préflop porte sur le spot le plus faible (% le plus bas sur ses 30 dernières mains, + mains à revoir)
 if(PC&&PC.step==='pre'&&!PC.faible){const sc=pool.map(id=>{const a=rgAcc(id),due=Object.entries(RGM.it).filter(([k,v])=>v.d<=now&&k.startsWith(id+'|')).length;return[id,(a.n>=5?100-a.p:25)+Math.min(30,2*due)+Math.random()]}).sort((x,y)=>y[1]-x[1]);
  const id=sc[0][0];PC.faible=id;try{pcSave()}catch(e){}RGB={id,n:0,len:2,err:0,hist:hist.concat(id).slice(-6)};return id}
 // rotation par SPOT (BTN, SB vs BB, HU SB…) et pas seulement par tapis : jamais 2 blocs de suite sur le même spot, et on évite les 2 derniers spots
 const hb=hist.map(bs),nB=new Set(pool.map(bs)).size;let cand=pool.filter(id=>!hb.slice(-Math.min(2,nB-1)).includes(bs(id)));if(!cand.length)cand=pool.filter(id=>id!==prev);if(!cand.length)cand=pool;
 const perB={};cand.forEach(id=>{perB[bs(id)]=(perB[bs(id)]||0)+1});
 const w=cand.map(id=>{const a=rgAcc(id),due=Object.entries(RGM.it).filter(([k,v])=>v.d<=now&&k.startsWith(id+'|')).length;return(1+Math.min(3,due/3)+(a.n<10?2.5:a.p<90?(90-a.p)/90+.3:0))/perB[bs(id)]});
 let z=Math.random()*w.reduce((a,b)=>a+b,0),id=cand[0];for(let i=0;i<cand.length;i++){z-=w[i];if(z<=0){id=cand[i];break}}
 RGB={id,n:0,len:2,err:0,hist:hist.concat(id).slice(-6)};return id}
function rgDeal(){RGt0=Date.now();RGmen=null;let pool=rgPool();if(!pool.length)return null;const now=Date.now();if(pool.length>1)pool=[rgBloc(pool)];
 // 1) mains ratées revenues dans la séance
 const qi=RGq.findIndex(x=>x.w<=0&&pool.includes(x.id));RGq.forEach(x=>x.w--);if(qi>=0){const x=RGq.splice(qi,1)[0];return{id:x.id,r:x.r,c:x.c}}
 // 1b) lignes à revérifier (erreur passée, plus « fraîche ») : une main frontière de la ligne
 RGM.ln=RGM.ln||{};const dl=Object.entries(RGM.ln).filter(([k,l])=>l.d&&l.d<=now&&now-l.err>=RGTAINT&&pool.includes(k.split('|')[0]));
 if(dl.length&&Math.random()<.3){const[k]=dl.sort((a,b)=>a[1].d-b[1].d)[0],[id,lk]=k.split('|'),g=RG[id],t=lk[0],h=+lk.slice(1),cs=t=='p'?rgCells(-1,'p'):rgCells(h,t);
  const fr=cs.filter(([r,c],i)=>i>0&&g[cs[i-1][0]][cs[i-1][1]]!==g[r][c]||i<cs.length-1&&g[cs[i+1][0]][cs[i+1][1]]!==g[r][c]);const pk=(fr.length?fr:cs)[Math.floor(Math.random()*(fr.length||cs.length))];
  RGM.ln[k].d=now+3600e3;return{id,r:pk[0],c:pk[1]}}
 // 2) mains dues (révision espacée)
 const due=Object.entries(RGM.it).filter(([k,v])=>v.d<=now&&pool.includes(k.split('|')[0])&&k!==(RGd&&RGd.k));
 if(due.length&&Math.random()<(due.some(([,v])=>v.b<=1)?.85:.6)){/* sa règle 15/12 : les révisions espacées sont le cœur — erreurs récentes d'abord */due.sort((a,b)=>(a[1].b-b[1].b)||(a[1].d-b[1].d));const[k]=due[0],[id,rc]=k.split('|'),[r,c]=rc.split(',').map(Number);return{id,r,c}}
 // 3) tirage pondéré : frontières x6
 const id=pool[Math.floor(Math.random()*pool.length)],g=RG[id],w=[];let t=0;
 for(let r=0;r<13;r++)for(let c=0;c<13;c++){const k=id+'|'+r+','+c,it=RGM.it[k];let x=rgFront(g,r,c)?6:(g[r][c]=='W'?.35:1);if(it&&it.d>now)x*=.15;if(RGd&&RGd.id==id&&RGd.r==r&&RGd.c==c)x=0;w.push([r,c,x]);t+=x}
 let z=Math.random()*t;for(const[r,c,x]of w){z-=x;if(z<=0)return{id,r,c}}return{id,r:w[0][0],c:w[0][1]}}
function rgForce(){ // range mentale pas sûre : on enchaîne sur les frontières des AUTRES actions de la même ligne
 const d=RGd,g=RG[d.id],cs=d.r==d.c?rgCells(-1,'p'):d.c>d.r?rgCells(d.r,'s'):rgCells(d.c,'o'),L=cs.map(([r,c])=>g[r][c]),me=g[d.r][d.c],out=[];
 cs.forEach(([r,c],k)=>{if(r==d.r&&c==d.c)return;if((k>0&&L[k-1]!==L[k])||(k<L.length-1&&L[k+1]!==L[k]))out.push([r,c,L[k]===me?1:0])});
 out.sort((a,b)=>a[2]-b[2]||Math.random()-.5);RGq=RGq.filter(x=>x.id!==d.id||x.w>0);out.slice(0,1).forEach(([r,c])=>RGq.push({id:d.id,r,c,w:2}))} // 1 seule voisine de ligne, 2 donnes plus tard (son retour 15/12 14:59 : trop de harcèlement)
function rgRecord(q){RGlastQ=q;const d=RGd,k=d.id+'|'+d.r+','+d.c,it=RGM.it[k]||{b:0,n:0,ok:0},now=Date.now();it.n++;
 if(q>=1){it.ok++;it.b=Math.min(RGIV.length-1,it.b+1);it.d=now+RGIV[it.b]}else if(q>=.75){it.ok++;it.b=Math.max(1,it.b);it.d=now+RGIV[it.b]}else{it.b=0;it.d=now+RGIV[1];RGq.push({id:d.id,r:d.r,c:d.c,w:4+Math.floor(Math.random()*3)})}
 RGM.it[k]=it;const h=RGM.h[d.id]=RGM.h[d.id]||[];h.push(q);if(h.length>30)h.shift();try{localStorage.setItem(RGMK,JSON.stringify(RGM))}catch(e){}}
function rRangesHand(){
 if(!RG){rgLoad();return`<div class="card"><p class="muted" style="margin:0">${RGerr||'Chargement des ranges…'}</p></div>`}
 if(!RGd){RGd=rgDeal();RGans=null}
 const ids=rgIds(),cur=RGauto?rgCurSpot():null;
 const stat=`<details class="rgf"${RGF.open?' open':''}><summary data-rg="fo">${RGauto?(cur?`Progressif : ${RGSP[cur.replace(/\d+$/,'')][1]} ${cur.match(/\d+$/)[0]} BB (${rgAcc(cur).p} % sur ${rgAcc(cur).n})`:'Progressif : tout est à 90 %, mélange'):'Mélange'} · réglages</summary>
  <div class="rgch"><button class="rgc${RGauto?' on':''}" data-rg="auto" data-id="1">Progressif (un spot jusqu'à 90 %)</button><button class="rgc${RGauto?'':' on'}" data-rg="auto" data-id="0">Mélange</button></div>
  <div class="rgch">${Object.keys(RGSP).map(s=>`<button class="rgc${RGF.s.includes(s)?' on':''}" data-rg="fs" data-id="${s}">${RGSP[s][0]} · ${RGSP[s][1]}</button>`).join('')}</div>
  <div class="rgch">${[...new Set(ids.map(id=>id.match(/\d+$/)[0]))].sort((a,b)=>b-a).map(b=>`<button class="rgc${RGF.b.includes(b)?' on':''}" data-rg="fb" data-id="${b}">${b} BB</button>`).join('')}</div>
  <table class="rgst">${ids.map(id=>{const a=rgAcc(id),b=id.replace(/\d+$/,'');return`<tr${id==cur?' class="cur"':''}><td>${RGSP[b][0]} · ${RGSP[b][1]} · ${id.match(/\d+$/)[0]} BB</td><td>${a.n?a.p+' %':'–'}</td><td class="muted">${a.n}</td></tr>`}).join('')}</table></details>`;
 const d=RGd;if(!d)return stat+`<div class="card"><p>Aucun spot avec ces filtres.</p></div>`;
 const base=d.id.replace(/\d+$/,''),[f,s]=RGSP[base],g=RG[d.id],hd=rgHand(d.r,d.c),good=rgU(base,g[d.r][d.c]);
 const suit=hd.length==2?['♠','♥']:hd[2]=='s'?['♠','♠']:['♠','♥'];
 const cards=`<div class="rghand"><span class="pc ${suit[0]=='♥'?'rd':''}">${hd[0]}<i>${suit[0]}</i></span><span class="pc ${suit[1]=='♥'?'rd':''}">${hd[1]}<i>${suit[1]}</i></span><b>${hd}</b></div>`;
 let h=stat+`<div class="card rgcard${f=='HU'?' hu':''}"><span class="rgtag${f=='HU'?' hu':''}">${f=='HU'?'Heads-up':f}</span><div class="rgspot">${s}</div><div class="rgbb">${d.id.match(/\d+$/)[0]} BB</div>${cards}
  <div class="rgbtn">${RGU.map(([u,l])=>{const col=RGBC[u];return`<button data-rg="ans" data-id="${u}" class="${RGans?(u==good?'good':u==RGans?'bad':'dim'):''}"${RGans&&u!=good&&u!=RGans?' hidden':''} style="background:${col};color:${['lcs','ob','ic','it','oc'].includes(u)?'#fff':'#13202c'}"${RGans?' disabled':''}>${u=='fold'?RGFOLD[base]:l}${RGans&&u==good?' ✓':RGans&&u==RGans?' ✗':''}</button>`}).join('')}</div>`;
 if(RGans){const ok=RGans==good,lab=(RGU.find(x=>x[0]==good)||[0,good])[1];
  const fam=d.r==d.c?{h:-1,t:'p'}:d.c>d.r?{h:d.r,t:'s'}:{h:d.c,t:'o'},L=g[d.r][d.c],FF=rgFam(g,L,fam.h,fam.t),me0=d.r+','+d.c,inF=new Set(FF.runs.find(r=>r.includes(me0))||[me0]);
  let cells='';for(let r=0;r<13;r++)for(let x=0;x<13;x++){const l=g[r][x],fo=l=='W',on=inF.has(r+','+x),me=r==d.r&&x==d.c,fr=false;
   const k=r+','+x,M=RGmen,ln=M&&M.cells.includes(k)&&!me,mc=!ln?'':!M.done?' ln'+(M.err.has(k)?' x':''):(M.trop.includes(k)?' xt':M.oubli.includes(k)?' xo':'');
   cells+=`<div class="rgx${fo?' f':''}${on?' on':''}${me?' me':''}${fr?' fr':''}${mc}"${ln&&!M.done?` data-rgmc="${k}"`:''}${fo?'':` style="background:${RGCOL[l]};color:${'NBZP'.includes(l)?'#fff':'#13202c'}"`}>${rgHand(r,x)}</div>`}
  const used=g.join('');const leg=Object.entries(RGA[base]).filter(([l])=>used.includes(l)).map(([l,n])=>`<span><i class="rgsw" style="background:${RGCOL[l]}"></i>${n}</span>`).join('')+(used.includes('W')?`<span><i class="rgsw" style="background:#fff"></i>${RGFOLD[base]}</span>`:'');
  const rn=FF.runs.find(r=>r.includes(me0))||[me0],hh=k=>{const[a,b]=k.split(',').map(Number);return rgHand(a,b)},band=rn.length>1?`${hh(rn[0])} → <b>${hh(rn[rn.length-1])}</b>`:`<b>${hh(rn[0])}</b>`;
  h+=`<div class="rgres ${ok?'ok':'ko'}">${ok?'✓ Bonne réponse : ':'✗ Bonne réponse : '}<b>${lab}</b><div class="rgband">${L=='W'?RGFOLD[base]:RGA[base][L]} ${rgFamName(fam.h,fam.t)} : ${band}</div></div>
   ${rgAfter(ok)}
   <div class="rggrid">${cells}</div><div class="rgleg">${leg}</div><p class="muted" style="font-size:12px;margin:6px 0 0">Ta main est entourée ; en couleur, la plage de mains où elle se trouve.</p>`}
 return h+`</div>`}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-rg]');if(!b||view!=='table')return;const a=b.dataset.rg,id=b.dataset.id;
 if(a==='sub'){RGsub=id;try{localStorage.setItem(RGMK+'.sub',id)}catch(e){}rgR()}
 else if(a==='ans'&&RGd&&!RGans){RGans=id;const g=RG[RGd.id],gd=rgU(RGd.id.replace(/\d+$/,''),g[RGd.r][RGd.c]);RGev={t:Date.now(),id:RGd.id,hd:rgHand(RGd.r,RGd.c),a:id,g:gd,dt:RGt0?Date.now()-RGt0:null};RGev.tainted=rgTainted(RGd);RGev.ligne=rgLineKey(RGd);if(id!=gd){rgRecord(0);rgLineErr(RGd);rgLog()}rgR()}
 else if(a==='self'&&RGd&&RGans&&!RGmen){if(RGev)RGev.self=+id;if(+id==2){const q=rgQ(1);rgRecord(q);rgLineOk(RGd,q);if(RGev)RGev.q=q;rgLog();RGd=rgDeal();RGans=null;rgR();scrollTo(0,0)}
  else if(+id==1){/* « pas sûr » = bon mais pas sûr d'avoir bon un autre jour : pas de cases à toucher, la main et sa ligne reviennent demain */
   const q=rgQ(.75),d=RGd,now=Date.now();rgRecord(q);const it=RGM.it[d.id+'|'+d.r+','+d.c];if(it)it.d=now+RGIV[2];const l=rgLn(d);l.n++;if(!rgTainted(d)){l.b=Math.min(l.b,2);l.d=now+RGIV[2]}
   try{localStorage.setItem(RGMK,JSON.stringify(RGM))}catch(e){}if(RGev)RGev.q=q;rgLog();RGd=rgDeal();RGans=null;rgR();scrollTo(0,0)}else{rgMenStart(+id);rgR()}}
 else if(a==='menok'&&RGmen&&!RGmen.done){rgMenEnd();rgR()}
 else if(a==='mennext'&&RGmen){RGmen=null;RGd=rgDeal();RGans=null;rgR();scrollTo(0,0)}
 else if(a==='next'){RGd=rgDeal();RGans=null;rgR();scrollTo(0,0)}
 else if(a==='auto'){RGauto=id==='1';try{localStorage.setItem(RGMK+'.auto',id)}catch(e){}if(!RGans){RGd=rgDeal()}rgR()}
 else if((a==='fs'||a==='fb')&&RGsub==='main'&&!RGans){setTimeout(()=>{RGd=rgDeal();rgR()},0)}});
(function(){const st=document.createElement('style');st.textContent=`
.rgkl{font-size:12px;font-weight:700;color:var(--muted);margin:8px 0 4px}.rgin{font-size:14px;margin:12px 0 8px;line-height:1.5}.rgkp{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.rgkp button{min-height:44px;border-radius:9px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:700;font-size:14px;cursor:pointer}.rgkp button.sel{background:var(--gold);color:#fff;border-color:var(--gold)}.rgkp button.got{background:#2f8f5b;color:#fff;border-color:#2f8f5b}.rgno{background:var(--soft)!important;color:var(--ink)!important;border:1px solid var(--line)!important}
.rgsub{display:flex;gap:6px;margin:0 0 10px}.rgsub button{flex:1;min-height:36px;border-radius:99px;border:1px solid var(--line);background:transparent;color:var(--ink);font-weight:600;font-size:13px;cursor:pointer}.rgsub button.on{background:var(--soft);border-color:var(--gold);color:var(--gold)}
.rghand{display:flex;align-items:center;gap:8px;margin:12px 0 4px}.rghand .pc{width:44px;height:60px;border-radius:7px;background:#fff;color:#13202c;border:1px solid #c9d2dc;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;font-size:22px;line-height:1}
.rghand .pc i{font-style:normal;font-size:16px}.rghand .pc.rd{color:#c23f37}.rghand b{font-size:22px;margin-left:6px}
.rgbtn{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:12px}.rgbtn button{min-height:46px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:700;font-size:13px;cursor:pointer;padding:4px}
.rgbtn button{border:1px solid #0002!important}.rgbtn button.good{box-shadow:0 0 0 3px #2f8f5b;border-color:#fff!important}.rgbtn button.bad{box-shadow:0 0 0 3px #e0573f;border-color:#fff!important}.rgbtn button.dim{opacity:.35}
.rgres{margin-top:12px;padding:10px 12px;border-radius:10px;font-size:15px}.rgres.ok{background:#2f8f5b22;color:var(--ink)}.rgres.ko{background:#c23f3722}.rgband{font-size:14px;margin-top:4px}
.rgx.me.me.me{box-shadow:inset 0 0 0 3px #e0573f,0 0 0 2px #e0573f;opacity:1;z-index:1}.rgx.fr{text-decoration:underline;text-decoration-thickness:2px}
.rgst{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}.rgst td{padding:3px 4px;border-bottom:1px solid var(--line)}.rgst td+td{text-align:right}.rgst tr.cur td{color:var(--gold);font-weight:700}`;document.head.appendChild(st)})();



/* Onglet « Préflop » dans la barre du haut (ajouté par ce fichier : pas besoin de redéployer index.html).
   Il ouvre la vue Table en mode ranges ; le bouton Table ouvre la table post-flop. */
function rgNav(){requestAnimationFrame(()=>{const nav=document.querySelector('nav');if(!nav)return;let b=nav.querySelector('[data-rgnav]');
 if(!b){const t=nav.querySelector('[data-tab="table"]');if(!t)return;b=document.createElement('button');b.dataset.tab='table';b.dataset.rgnav='1';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/></svg>Préflop';t.before(b)}
 const t=nav.querySelector('[data-tab="table"]:not([data-rgnav])'),on=view==='table';
 t.classList.toggle('on',on&&RGmode!=='ranges');b.classList.toggle('on',on&&RGmode==='ranges');
 if(on&&RGmode==='ranges'){b.setAttribute('aria-current','page');t.removeAttribute('aria-current')}else if(on){t.setAttribute('aria-current','page');b.removeAttribute('aria-current')}else b.removeAttribute('aria-current')})}
document.addEventListener('click',ev=>{const b=ev.target.closest('nav [data-tab="table"]');if(!b)return;const m=b.dataset.rgnav?'ranges':'table';if(m!==RGmode){RGmode=m;try{localStorage.setItem('quizpoker.tbmode',m)}catch(e){}if(view==='table')setTimeout(()=>{rgR();scrollTo(0,0)},0)}},true);
rgNav();
/* le rendu de démarrage a eu lieu avant ce bloc : on ré-affiche si on est sur la vue table (onglet Préflop restauré) */
try{if(view==='table')rgR()}catch(e){}

/* ===== RANGES : range mentale + journal complet (sa demande 2026-12-13) =====
   Bonne réponse mais range « Hésité/Raté » : il colorie au doigt sa range mentale sur la ligne de la main ; écart = mains en trop + mains oubliées.
   Journal de TOUTES les données (main, réponse, bonne action, temps, auto-éval, range mentale, écart) : localStorage quizpoker.rglog,
   sauvegardé dans le dépôt de synchro : ranges/journal/<appareil>.json (avec la progression RGM). */
const RGLOGK='quizpoker.rglog';let RGLOG=[];try{RGLOG=JSON.parse(localStorage.getItem(RGLOGK))||[]}catch(e){}
const RGDEV=(()=>{try{let d=localStorage.getItem('quizpoker.dev');if(!d){d=Math.random().toString(36).slice(2,8);localStorage.setItem('quizpoker.dev',d)}return d}catch(e){return'x'}})();
function rgLog(){if(!RGev)return;RGLOG.push(RGev);RGev=null;try{localStorage.setItem(RGLOGK,JSON.stringify(RGLOG))}catch(e){}rgSyncLater()}
let rgSyT=null,rgSyBusy=false;
function rgSyncLater(){clearTimeout(rgSyT);rgSyT=setTimeout(rgSync,20000)}
async function rgSync(){if(rgSyBusy||typeof SY==='undefined'||!SY.token||!SY.repo||typeof ghPut!=='function')return;rgSyBusy=true;
 try{const body={dev:RGDEV,maj:Date.now(),ua:navigator.userAgent.slice(0,80),progression:RGM,journal:RGLOG,parcours:typeof PCH!=='undefined'?PCH:[],ville:window.MVS||null,temps:typeof TMLOG!=='undefined'?TMLOG:[],coloriage:typeof RGcol!=='undefined'?{log:RGcol.log||[],hist:RGcol.hist||{}}:null,flashcards:typeof FCH!=='undefined'?{h:FCH,prio:RGprio}:null};
  await ghPut('ranges/journal/'+RGDEV+'.json',new TextEncoder().encode(JSON.stringify(body)),'Préflop : journal')}catch(e){}rgSyBusy=false}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&rgSyT){clearTimeout(rgSyT);rgSyT=null;rgSync()}});
function rgLineOf(d){return d.r==d.c?rgCells(-1,'p'):d.c>d.r?rgCells(d.r,'s'):rgCells(d.c,'o')}
function rgTruth(d,cs){const g=RG[d.id],L=g[d.r][d.c],i0=cs.indexOf(d.r+','+d.c);let a=i0,b=i0;const lt=k=>{const[r,c]=cs[k].split(',').map(Number);return g[r][c]};while(a>0&&lt(a-1)==L)a--;while(b<cs.length-1&&lt(b+1)==L)b++;return new Set(cs.slice(a,b+1))}
// on montre la BONNE bande ; il touche seulement les cases où il s'était trompé (pas de coloriage de l'erreur)
function rgMenStart(self){const d=RGd,cells=rgLineOf(d).map(([r,c])=>r+','+c);RGmen={self,cells,truth:rgTruth(d,cells),err:new Set(),done:false}}
function rgMenEnd(){const d=RGd,truth=RGmen.truth,err=RGmen.err,sel=new Set(RGmen.cells.filter(k=>truth.has(k)!=err.has(k)));RGmen.sel=sel;const trop=[...sel].filter(k=>!truth.has(k)),oubli=[...truth].filter(k=>!sel.has(k)),ec=trop.length+oubli.length;
 Object.assign(RGmen,{done:true,truth,trop,oubli,ec});
 const q=rgQ(Math.max(0,.75-.1*ec));rgRecord(q);if(ec>0||RGmen.self==0)rgLineErr(d);else rgLineOk(d,q);
 // priorité proportionnelle à l'écart : chaque case fausse rapproche la prochaine révision
 const it=RGM.it[d.id+'|'+d.r+','+d.c];if(it&&ec>0){it.b=Math.max(0,it.b-ec);it.d=Date.now()+Math.round(RGIV[1]/(1+ec));RGq=RGq.filter(x=>!(x.id==d.id&&x.r==d.r&&x.c==d.c));RGq.push({id:d.id,r:d.r,c:d.c,w:Math.max(1,8-ec)});try{localStorage.setItem(RGMK,JSON.stringify(RGM))}catch(e){}}
 if(ec>0||RGmen.self==0)rgForce();
 const hk=k=>{const[r,c]=k.split(',').map(Number);return rgHand(r,c)};
 if(RGev)Object.assign(RGev,{mental:[...sel].map(hk),vraie:[...truth].map(hk),trop:trop.map(hk),oubli:oubli.map(hk),ecart:ec,q});rgLog()}
function rgAfter(ok){
 if(!ok)return'<button class="rgbig" data-rg="next">Main suivante</button>';
 if(!RGmen)return ok?`<p class="rgin" style="margin-bottom:6px"><b>Et ta range mentale de cette ligne, elle était bonne ?</b></p><div class="rggr"><button class="r" data-rg="self" data-id="0">Raté<small>j'ai eu de la chance</small></button><button class="h" data-rg="self" data-id="1">Hésité<small>pas sûr</small></button><button class="s" data-rg="self" data-id="2">Range sue<small>nickel</small></button></div>`:'<button class="rgbig" data-rg="next">Main suivante</button>';
 const d=RGd,g=RG[d.id],base=d.id.replace(/\d+$/,''),L=g[d.r][d.c],m=RGmen;
 if(!m.done)return`<p class="rgin" style="margin-bottom:6px"><b>Touche sur le tableau les cases où tu t'étais trompé</b> (cases encadrées = ta ligne). Elles se grisent ; retouche pour annuler. Aucune erreur ? Valide directement.</p>
  <button class="rgbig" data-rg="menok">Valider ${m.err.size?`(${m.err.size} erreur${m.err.size>1?'s':''})`:'(aucune erreur)'}</button>`;
 const hk=k=>{const[r,c]=k.split(',').map(Number);return rgHand(r,c)};
 const verdict=m.ec==0?'✓ Range mentale juste':`✗ ${m.ec} case${m.ec>1?'s':''} d'écart`;
 return`<div class="rgres ${m.ec==0?'ok':'ko'}">${verdict}${m.trop.length?`<div class="rgband">En trop : <b>${m.trop.map(hk).join(', ')}</b></div>`:''}${m.oubli.length?`<div class="rgband">Oubliées : <b>${m.oubli.map(hk).join(', ')}</b></div>`:''}</div>
  <button class="rgbig" data-rg="mennext">Main suivante</button>`}
(function(){document.addEventListener('click',ev=>{const c=ev.target.closest('[data-rgmc]');if(!c||!RGmen||RGmen.done)return;const k=c.dataset.rgmc;
  if(RGmen.err.has(k)){RGmen.err.delete(k);c.classList.remove('x')}else{RGmen.err.add(k);c.classList.add('x')}
  const bt=document.querySelector('[data-rg=menok]'),n=RGmen.err.size;if(bt)bt.textContent=`Valider ${n?`(${n} erreur${n>1?'s':''})`:'(aucune erreur)'}`});
 const st=document.createElement('style');st.textContent=`.rgx.ln{box-shadow:inset 0 0 0 1.5px #0f2a43;cursor:pointer}
 .rgx.ln.x.x{background:#8a949e!important;color:#fff!important;filter:none;opacity:1;text-decoration:line-through}
 .rgx.xt.xt.xt,.rgx.xo.xo.xo{box-shadow:inset 0 0 0 2.5px #e0573f;opacity:1;filter:none}`;document.head.appendChild(st)})();

/* Main préflop en cours gardée au rechargement (son ask 2026-12-13 : recharger pour changer de main = triche) */
const RGCK='quizpoker.rgcur';
function rgCurSave(){try{const M=RGmen&&Object.assign({},RGmen,{truth:RGmen.truth?[...RGmen.truth]:null,err:RGmen.err?[...RGmen.err]:null,sel:RGmen.sel?[...RGmen.sel]:null});
 localStorage.setItem(RGCK,JSON.stringify({d:RGd,ans:RGans,ev:RGev,t0:RGt0,B:RGB,q:RGq,men:M}))}catch(e){}}
try{const c=JSON.parse(localStorage.getItem(RGCK));if(c&&c.d&&c.d.id){RGd=c.d;RGans=c.ans;RGev=c.ev;RGt0=c.t0||Date.now();RGB=c.B||null;RGq=c.q||[];
 if(c.men){const M=c.men;['truth','err','sel'].forEach(k=>{if(M[k])M[k]=new Set(M[k])});RGmen=M}}}catch(e){}
{const r0=rgR;rgR=function(){const x=r0.apply(this,arguments);rgCurSave();return x}}
addEventListener('pagehide',rgCurSave);addEventListener('resize',()=>{try{flRender()}catch(e){}});document.addEventListener('visibilitychange',()=>{if(document.hidden)rgCurSave()});

/* ===== MINI PARCOURS (son idée 2026-12-13, pour réduire la charge mentale) =====
   Non paramétrable : 1 question du quiz → 8 mains préflop (2 par range, +2 par erreur, max 12)
   → 6 décisions de table Flop + Turn (+1 par erreur, max 8). Lancé par le bouton de l'onglet Série
   ou par l'adresse #parcours (clic sur la notification). État : localStorage quizpoker.pc ; historique quizpoker.pch. */
var PC=null;const PCK='quizpoker.pc',PCHK='quizpoker.pch';let PCH=[];try{PC=JSON.parse(localStorage.getItem(PCK));PCH=JSON.parse(localStorage.getItem(PCHK))||[]}catch(e){}
/* son retour 15/12 11:28 (session en cours remise à 0) : avant, une session commencée il y a plus de 3 h était jetée au chargement. Maintenant elle reste toute la journée (jetée seulement si commencée un autre jour ET il y a plus de 8 h) */
/* + son 16/12 01:01 : jamais avant 8 h du matin */
if(PC&&(PC.step==='fin'||(new Date(PC.t).toDateString()!==new Date().toDateString()&&Date.now()-PC.t>8*3600e3&&new Date().getHours()>=8)))PC=null;
/* 2 fenêtres de l'app ouvertes (ex. ouverte depuis une notification) : on garde la même session partout, une vieille fenêtre n'écrase plus la session en cours */
addEventListener('storage',e=>{if(e.key!==PCK)return;try{PC=e.newValue?JSON.parse(e.newValue):null;pcBar()}catch(x){}});
const pcOn=s=>PC&&PC.step===(s||PC.step)&&PC.step!=='fin';
function pcSave(){try{PC?localStorage.setItem(PCK,JSON.stringify(PC)):localStorage.removeItem(PCK);localStorage.setItem(PCHK,JSON.stringify(PCH.slice(-500)))}catch(e){}}
function pcNav(sel){setTimeout(()=>{const b=document.querySelector('nav '+sel);if(b)b.click();scrollTo(0,0);[0,60,200].forEach(t=>setTimeout(()=>{try{navFix()}catch(e){}},t))},0)}
function pcStart(){if(pcOn())return;PC={step:'quiz',t:Date.now(),q:{n:0,ok:0},pre:{n:0,ok:0,max:8},tb:{n:0,ok:0,max:6}};pcSave();
 let ids=[];try{off=new Set();ask=false;ids=pool().length?pick(1):[]}catch(e){}
 if(ids.length){start(ids);pcSave();pcNav('[data-tab="today"]');setTimeout(()=>{if(pcOn('quiz')&&view==='today')rgR()},60)}else pcStep('pre')}
function pcStep(s){if(!PC)return;PC.step=s;pcSave();
 if(s==='pre'){RGB=null;RGq=[];RGd=rgDeal();RGans=null;pcNav('[data-rgnav]')}
 else if(s==='table'){pcNav('[data-tab="table"]:not([data-rgnav])');let k=0;const go=()=>{if(!pcOn('table'))return;if(!TBR){if(k++<40)setTimeout(go,250);return}
  if(!PC.tbPrev){PC.tbPrev={rues:TB.rues,rue:TB.rue,f:TB.f}};const dispo=tbRuesDispo();TB.rues=['Flop','Turn'].filter(x=>dispo.includes(x));if(!TB.rues.length)TB.rues=[dispo[0]];TB.rue=TB.rues[0];TB.f=[];try{const fo=pcTbFocus();if(fo){TB.rues=[fo.rue];TB.rue=fo.rue;TB.f=fo.ids.slice()}}catch(e){console.warn(e)}TB.file=[];tbNew();tbSave();pcSave();if(view==='table')render()};setTimeout(go,30)}}
function pcRestore(){if(PC&&PC.tbPrev){Object.assign(TB,PC.tbPrev);PC.tbPrev=null;try{tbNew();tbSave()}catch(e){}}}
function pcEnd(){if(!PC)return;pcRestore();PC.step='fin';PCH.push({t:PC.t,fin:Date.now(),q:PC.q,pre:{n:PC.pre.n,ok:PC.pre.ok},tb:{n:PC.tb.n,ok:PC.tb.ok}});const r=PC;PC=null;pcSave();try{rgSyncLater()}catch(e){}pcFin(r)}
function pcStop(){pcRestore();PC=null;pcSave();document.getElementById('pcbar')?.remove();try{rgR()}catch(e){}}
// branchements (chaînés : les autres blocs peuvent aussi envelopper ces fonctions)
{const f0=finish;finish=function(){f0.apply(this,arguments);if(pcOn('quiz')){const r=Object.values(sess.res);PC.q={n:r.length,ok:r.filter(Boolean).length};sess=null;try{saveSess()}catch(e){}pcStep('pre')}}}
{const p0=rgPool;rgPool=function(){return pcOn('pre')?rgIds():p0()}}
{const r0=rgRecord;rgRecord=function(q){r0.apply(this,arguments);if(pcOn('pre')){PC.pre.n++;if(q>=.75)PC.pre.ok++;else PC.pre.max=Math.min(12,PC.pre.max+2);pcSave();pcBar()}}}
{const d0=rgDeal;rgDeal=function(){if(pcOn('pre')&&PC.pre.n>=PC.pre.max){pcStep('table');RGB=null}return d0.apply(this,arguments)}}
{const j0=tbJour;tbJour=function(rue,ok){j0.apply(this,arguments);if(pcOn('table')){PC.tb.n++;if(ok)PC.tb.ok++;else PC.tb.max=Math.min(8,PC.tb.max+1);pcSave();pcBar()}}}
{const n0=tbNext;tbNext=function(){if(pcOn('table')&&PC.tb.n>=PC.tb.max){clearTimeout(tbT);tbWin=false;pcEnd();return}return n0.apply(this,arguments)}}
const PCOBJ=8;/* 10 → 8 (son choix 16/12 18:26) */function pcJour(){const d0=new Date();d0.setHours(0,0,0,0);return PCH.filter(p=>p.fin>=+d0).length}
function pcReste(){const last=PCH.length?PCH[PCH.length-1].fin:0;return last+3600e3-Date.now()}
const pcHm=t=>new Date(t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
function pcInfo(){const n=pcJour(),r=pcReste();return`<div class="pcinfo"><span class="${n>=PCOBJ?'ok':''}">Aujourd'hui <b>${n}/${PCOBJ}</b>${n>=PCOBJ?' ✓':''}</span><span>${r>0?`Prochain à <b>${pcHm(Date.now()+r)}</b> (${Math.ceil(r/60e3)} min)`:'<b>C\'est l\'heure !</b>'}</span></div>`}
/* Stats des parcours (son ask 2026-12-13) : carte en haut de l'onglet Stats, % de bonnes réponses par catégorie et par jour + nb de parcours / objectif. */
const PCC=[['pre','Préflop','var(--gold)'],['tb','Post-flop','#e0577f']];
function pcJours(nj){const out=[];for(let i=nj-1;i>=0;i--){const a=new Date();a.setHours(0,0,0,0);a.setDate(a.getDate()-i);const b=+a+864e5,L=PCH.filter(p=>p.fin>=+a&&p.fin<b),o={d:a,n:L.length};
  const TL=(typeof TMLOG!=='undefined'&&TMLOG||[]).filter(x=>!x.pc&&x.t>=+a&&x.t<b),FB=(typeof FCH!=='undefined'&&FCH||[]).filter(x=>x.t1>=+a&&x.t1<b),FG={pre:['rg','tp','duo'],tb:['tb']};
  PCC.forEach(([k])=>{const F=TL.filter(x=>FG[k].includes(x.g)),n=L.reduce((s,p)=>s+(p[k]?p[k].n:0),0)+F.length,ok=L.reduce((s,p)=>s+(p[k]?p[k].ok:0),0)+F.filter(x=>x.ok).length;o[k]=n?Math.round(ok/n*100):null;o[k+'n']=n});
  /* travail du jour (son ask 16/12 13:49) = moyenne de (sessions/10) et (blocs de jeux libres / 15 : 5 jeux × 3) */
  const fc={};FB.forEach(x=>{fc[x.g]=(fc[x.g]||0)+1});o.fb=Object.values(fc).reduce((s,v)=>s+Math.min(FCOBJ,v),0);o.w=Math.round(50*Math.min(1,o.n/PCOBJ)+50*Math.min(1,o.fb/(((+a)<(window.FODEB||0)?FCORD.length-1:FCORD.length)*FCOBJ)));out.push(o)}return out}
function pcStats(){const J=pcJours(14),W=320,H=162,l=26,r=8,t=8,b=34,iw=W-l-r,ih=H-t-b,x=i=>l+iw*(i+.5)/J.length,y=v=>t+ih*(1-v/100),mx=Math.max(PCOBJ,...J.map(j=>j.n));
 let g='';[0,50,90,100].forEach(v=>{g+=`<line x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}" style="stroke:${v==90?'#2f8f5b':'var(--line)'}" stroke-width="1"${v==90?' stroke-dasharray="4 3"':''}/><text x="${l-4}" y="${y(v)+3}" font-size="8" text-anchor="end" style="fill:var(--muted)">${v}</text>`});
 {const i0=J.findIndex(j=>j.n||j.fb);if(i0>=0){const pts=J.slice(i0).map((j,i)=>[x(i+i0),y(j.w)]);
  g+=`<path d="${pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('')}" fill="none" style="stroke:var(--muted)" stroke-width="1.6" stroke-dasharray="1 0" opacity=".8"/>`}}
 PCC.forEach(([k,,c])=>{const pts=J.map((j,i)=>j[k]==null?null:[x(i),y(j[k])]);let d='',m=true;pts.forEach(p=>{if(!p){m=true;return}d+=(m?'M':'L')+p[0].toFixed(1)+' '+p[1].toFixed(1);m=false});
  g+=`<path d="${d}" fill="none" style="stroke:${c}" stroke-width="2.2" stroke-linejoin="round"/>`});
 /* chiffres en bout de courbe retirés (son ask 18:35 : déjà dans la légende, gênent la lecture) */
 J.forEach((j,i)=>{if(i%2==(J.length-1)%2)g+=`<text x="${x(i)}" y="${H-20}" font-size="8" text-anchor="middle" style="fill:var(--muted)">${j.d.getDate()}/${j.d.getMonth()+1}</text>`});
 /* nombre de sessions sous les dates retiré (son ask 16/12 13:52) */
 const td=J[J.length-1],fmt=v=>v==null?'–':v+' %',red=v=>v!=null&&v<90?' style="color:#c23f37"':'';
 const rows=J.filter(j=>j.n).reverse().map(j=>`<tr><td>${j.d.getDate()}/${j.d.getMonth()+1}</td><td${j.n<PCOBJ?' style="color:#c23f37"':''}>${j.n}/${PCOBJ}</td>${PCC.map(([k])=>`<td${red(j[k])}>${fmt(j[k])} <span class="muted">(${j[k+'n']})</span></td>`).join('')}</tr>`).join('');
 return`<div class="card" id="pcstats"><div style="display:flex;justify-content:space-between;align-items:baseline"><h3 style="margin:0">Travail</h3><span class="muted" style="font-size:13px">Aujourd'hui <b style="color:${td.n>=PCOBJ?'#2f8f5b':'var(--ink)'}">${td.n}/${PCOBJ}</b></span></div>
 <div class="pcleg">${PCC.map(([k,n,c])=>`<span><i style="background:${c}"></i>${n} ${fmt(td[k])}</span>`).join('')}<span><i style="background:var(--muted)"></i>Travail ${td.w} %</span></div>
 <div class="pcsc"><svg viewBox="0 0 ${W} ${H}" style="width:100%;display:block;touch-action:pan-y" data-pcj='${JSON.stringify(J.map((j,i)=>({x:+x(i).toFixed(1),d:j.d.getDate()+'/'+(j.d.getMonth()+1),n:j.n,fb:j.fb,w:j.w,pre:j.pre,tb:j.tb})))}' data-w="${W}" data-t="${t}" data-b="${H-b}">${g}<line class="pcsl" y1="${t}" y2="${H-b}" x1="-9" x2="-9"/></svg><div class="pctip"></div></div>
 ${rows?`<details><summary class="muted" style="font-size:13px;cursor:pointer">Détail par jour</summary><table class="pctab"><tr><th>Jour</th><th>Sessions</th>${PCC.map(([,n])=>`<th>${n}</th>`).join('')}</tr>${rows}</table></details>`:'<p class="muted" style="font-size:13px;margin:6px 0 0">Aucune session encore : lance-en une depuis l\'onglet Travailler.</p>'}</div>`}
/* lecture au doigt (son ask 14/12 16:31 : plus de gros points ; glisser pour lire chaque jour) : trait vertical + étiquette avec les 3 valeurs */
(function(){const show=(sv,cx)=>{let J;try{J=JSON.parse(sv.dataset.pcj)}catch(e){return}const r=sv.getBoundingClientRect(),W=+sv.dataset.w,xv=(cx-r.left)/r.width*W;let bi=0;J.forEach((j,i)=>{if(Math.abs(j.x-xv)<Math.abs(J[bi].x-xv))bi=i});const j=J[bi],ln=sv.querySelector('.pcsl');ln.setAttribute('x1',j.x);ln.setAttribute('x2',j.x);
  const tp=sv.parentNode.querySelector('.pctip'),f=v=>v==null?'–':v+' %';tp.innerHTML=`<b>${j.d}</b><span><i style="background:var(--gold)"></i>Préflop ${f(j.pre)}</span><span><i style="background:#e0577f"></i>Post-flop ${f(j.tb)}</span><span><i style="background:var(--muted)"></i>Travail ${j.w==null?'–':j.w+' %'}</span>`;tp.style.display='flex';
  const px=j.x/W*r.width;tp.style.left=Math.max(0,Math.min(r.width-tp.offsetWidth,px-tp.offsetWidth/2))+'px'};
 const hide=sv=>{const ln=sv.querySelector('.pcsl');if(ln){ln.setAttribute('x1',-9);ln.setAttribute('x2',-9)}const tp=sv.parentNode.querySelector('.pctip');if(tp)tp.style.display='none'};
 let act=null;document.addEventListener('pointerdown',e=>{const sv=e.target.closest&&e.target.closest('#pcstats svg[data-pcj]');if(!sv)return;act=sv;show(sv,e.clientX)});
 document.addEventListener('pointermove',e=>{if(act)show(act,e.clientX)});
 document.addEventListener('pointerup',()=>{act=null});document.addEventListener('pointercancel',()=>{act=null});
 document.addEventListener('pointerdown',e=>{if(!(e.target.closest&&e.target.closest('#pcstats .pcsc')))document.querySelectorAll('#pcstats svg[data-pcj]').forEach(hide)},true);
 document.addEventListener('touchmove',e=>{if(act&&e.cancelable)e.preventDefault()},{passive:false});
 const st=document.createElement('style');st.textContent='#pcstats .pcsc{position:relative}#pcstats .pcsl{stroke:var(--ink);stroke-width:1;opacity:.5}#pcstats .pctip{display:none;position:absolute;top:-6px;flex-direction:column;gap:1px;padding:5px 8px;border-radius:8px;background:var(--card);border:1px solid var(--line);box-shadow:0 2px 8px rgba(0,0,0,.25);font-size:11px;pointer-events:none;white-space:nowrap}#pcstats .pctip i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px}';document.head.appendChild(st)})();
function pcStatsMount(){const app=document.getElementById('app');if(!app||view!=='stats'){return}if(document.getElementById('pcstats'))return;const w=document.createElement('div');w.innerHTML=pcStats();app.prepend(w.firstChild)}
const pcMs=ms=>{const t=Math.max(0,Math.ceil(ms/1e3)),m=Math.floor(t/60),x=t%60;return m+':'+String(x).padStart(2,'0')};
function pcBtn(){const r=pcReste();return r>0?`<button class="pcgo wait" data-pc="go" disabled>⏳ <span class="pccd">${pcMs(r)}</span><small>Travail fini, la prochaine session se débloque à ${pcHm(Date.now()+r)}</small></button>`
 :'<button class="pcgo" data-pc="go">▶ Travailler<small>1 question · préflop · table · ~10 min</small></button>'}
function pcBar(){const app=document.getElementById('app');if(!app)return;try{flRender()}catch(e){}let b=document.getElementById('pcbar');
 if(!pcOn()){if(b)b.remove();document.getElementById('pcres')?.remove();if(view==='today'&&(!sess||sess.over)&&!document.getElementById('pcgo')){const g=document.createElement('div');g.id='pcgo';g.className='card';
   const on=localStorage.getItem('quizpoker.push');g.innerHTML=pcInfo()+pcBtn()+(typeof pushPossible==='function'&&pushPossible()?`<button class="pclk" data-pc="${on?'pushoff':'push'}">${on?'🔔 Rappel à la fin du compteur · couper':'🔔 Me prévenir quand le compteur est fini'}</button>`:'');app.prepend(g)}
  // plus de série lancée à la main (son choix 2026-12-13) : l'onglet Série ne montre que le parcours
  if(view==='today'&&(!sess||sess.over))[...app.children].forEach(c=>{if(c.id!=='pcgo'&&c.id!=='mvgo'&&c.id!=='mvnx2'&&!/^f[cs]/.test(c.id)&&c.style.display!=='none')c.style.display='none'});return}
 document.getElementById('pcgo')?.remove();
 const st=(k,lab,x,tot)=>`<span class="${PC.step===k?'on':x>=tot?'ok':''}">${lab} ${x}/${tot}</span>`;
 const h=`<b data-pc="resume" style="cursor:pointer">Travail ▸</b>${st('quiz','Quiz',PC.q.n,1)}${st('pre','Préflop',PC.pre.n,PC.pre.max)}${st('table',PC.tbFocus?'Focus '+PC.tbFocus.rue:'Post-flop',PC.tb.n,PC.tb.max)}<button data-pc="stop" aria-label="Arrêter">✕</button>`;
 if(!b){b=document.createElement('div');b.id='pcbar';app.prepend(b)}else if(app.firstChild!==b)app.prepend(b);if(b.innerHTML!==h)b.innerHTML=h;
 // onglet Série pendant un parcours : pas de série manuelle, seulement « Reprendre le parcours »
 if(view==='today'&&(!sess||sess.over)){if(!document.getElementById('pcres')){const g=document.createElement('div');g.id='pcres';g.className='card';
   g.innerHTML=`<button class="pcgo" data-pc="resume">▶ Reprendre le travail<small>${PC.step==='table'?'Table '+PC.tb.n+'/'+PC.tb.max:PC.step==='pre'?'Préflop '+PC.pre.n+'/'+PC.pre.max:'Quiz'}</small></button>`;b.after(g)}
  [...app.children].forEach(c=>{if(c.id!=='pcbar'&&c.id!=='pcres'&&c.style.display!=='none')c.style.display='none'})}else document.getElementById('pcres')?.remove()}
function pcResume(){if(!pcOn())return;if(PC.step==='quiz'){if(sess&&!sess.over){view='today';rgR()}else pcStep('pre')}else if(PC.step==='pre')pcNav('[data-rgnav]');else pcNav('[data-tab="table"]:not([data-rgnav])')}
function pcFin(r){const m=Math.max(1,Math.round((Date.now()-r.t)/60e3)),o=document.createElement('div');o.id='pcfin';
 const nt=typeof Notification!=='undefined'&&Notification.permission==='granted'&&localStorage.getItem('quizpoker.push');
 o.innerHTML=`<div class="card"><h3 style="margin:0 0 6px">✓ Travail terminé</h3><p style="margin:0 0 6px">${m} min · Quiz ${r.q.ok}/${r.q.n} · Préflop ${r.pre.ok}/${r.pre.n} · Table ${r.tb.ok}/${r.tb.n}</p>
 <p style="margin:0 0 10px"><b>${pcJour()}/${PCOBJ}</b> aujourd'hui${pcJour()>=PCOBJ?' ✓ objectif atteint':''} · compteur relancé : prochain à <b>${pcHm(Date.now()+3600e3)}</b></p>
 ${nt?'<p class="muted" style="margin:0 0 10px">Je te préviens quand le compteur est fini.</p>':typeof pushPossible==='function'&&pushPossible()?'<button class="rgbig" data-pc="push" style="margin-bottom:8px">🔔 Me prévenir à la fin du compteur</button>':''}<button class="rgbig" data-pc="close">OK</button></div>`;document.body.appendChild(o)}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-pc]');if(!b)return;const a=b.dataset.pc;
 if(a==='go'||a==='force')pcStart();else if(a==='resume')pcResume();else if(a==='stop'){/* ✕ : 2e appui pour confirmer (un appui par erreur effaçait toute la session) */if(b.dataset.sure){pcStop()}else{b.dataset.sure=1;b.textContent='Arrêter ?';b.classList.add('pcsure');setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='✕';b.classList.remove('pcsure')}},3000)}}else if(a==='close'){document.getElementById('pcfin')?.remove();try{render()}catch(e){}}
 else if(a==='push'&&typeof pushOn==='function'){b.textContent='…';pushOn().then(ok=>{b.textContent=ok?'🔔 Rappels activés (fin du compteur, puis chaque heure)':'Notifications refusées ou indisponibles sur ce navigateur'})}
 else if(a==='pushoff'){b.textContent='…';pushOff().then(()=>{b.textContent='🔕 Rappels coupés'})}});
new MutationObserver(()=>{pcBar();pcStatsMount();try{typeof mvGoCard==='function'&&mvGoCard()}catch(e){}}).observe(document.getElementById('app'),{childList:true});
{const st=document.createElement('style');st.textContent=`#pcbar{display:flex;gap:6px;align-items:center;flex-wrap:nowrap;font-size:12px;padding:6px 10px;margin:0 0 8px;border-radius:10px;background:#0f2a43;color:#cfe3ee;overflow:hidden}
#pcbar span{white-space:nowrap;opacity:.7}#pcbar span.on{opacity:1;color:#fff;font-weight:800}#pcbar span.ok{opacity:.9;color:#8fd6a8}#pcbar b{color:#fff;margin-right:2px}
#pcbar button{margin-left:auto;background:none;border:0;color:#cfe3ee;font-size:15px;padding:0 2px;cursor:pointer}#pcbar button.pcsure{background:#c23f37;color:#fff;border-radius:8px;padding:2px 8px;font-size:12px;font-weight:700}
.pcgo{width:100%;border:0;border-radius:12px;background:#00819c;color:#fff;font-weight:800;font-size:17px;padding:14px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px}.pcgo.wait{background:#c9d1da;color:#56657a;cursor:default}.pcgo.wait .pccd{font-variant-numeric:tabular-nums}.pcgo small{font-weight:500;font-size:12px;opacity:.85}.pcinfo{display:flex;justify-content:space-between;gap:8px;font-size:13px;margin:0 0 10px;color:var(--muted)}.pcinfo b{color:var(--ink)}.pcinfo .ok b{color:#2f8f5b}.pclk{display:block;margin:8px auto 0;background:none;border:0;color:var(--muted);font-size:12px;cursor:pointer;text-decoration:underline}
#pcstats .pcleg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;margin:6px 0 4px;color:var(--muted)}#pcstats .pcleg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}.pctab{width:100%;font-size:12px;border-collapse:collapse;margin-top:6px}.pctab td,.pctab th{padding:3px 4px;text-align:left;border-bottom:1px solid var(--line)}
#pcfin{position:fixed;inset:0;background:rgba(15,42,67,.45);display:flex;align-items:center;justify-content:center;z-index:99;padding:20px}#pcfin .card{max-width:360px;width:100%}`;document.head.appendChild(st)}
function pcHash(){if(/parcours/.test(location.hash+location.search)){try{history.replaceState(null,'',location.pathname)}catch(e){}setTimeout(()=>pcStart(),400)}}
window.addEventListener('hashchange',pcHash);pcHash();setTimeout(pcBar,0);setInterval(()=>{const g=document.getElementById('pcgo');if(!g)return;const c=g.querySelector('.pccd'),r=pcReste();if(c&&r>0){c.textContent=pcMs(r);return}if(c||Date.now()%30000<1000){const k=g.querySelector('.pclk[data-pc^=push]');g.innerHTML=pcInfo()+pcBtn()+(k?k.outerHTML:'')}},1000);

/* Rappels (notifications) : abonnement web push de cet appareil, rangé dans notif/abonnements/<appareil>.json du dépôt privé.
   L'envoi est fait chaque heure par .github/workflows/rappels.yml (notif/envoyer.js). Le clic ouvre /#parcours. */
const PCVAPID='BHo5NPw2rv2d-jwr9N5cofpy1X1mHwyfgy_wa4Rob_blNPlcW_z7cEsHrDmrNxyuaxZAASQJ7iGsthlBi0n3cBY';
function pcB64(s){s=s.replace(/-/g,'+').replace(/_/g,'/');s+='='.repeat((4-s.length%4)%4);return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
const pushPossible=()=>'serviceWorker' in navigator&&'PushManager' in window&&typeof SY!=='undefined'&&SY.token&&SY.repo;
async function pushEcrire(off){const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
 if(!sub&&!off)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pcB64(PCVAPID)});
 await ghPut('notif/abonnements/'+RGDEV+'.json',new TextEncoder().encode(JSON.stringify({dev:RGDEV,maj:Date.now(),ua:navigator.userAgent.slice(0,80),off:!!off,sub:sub?sub.toJSON():null},null,1)),off?'Rappels coupés':'Rappels : abonnement')}
async function pushOn(){try{if(!pushPossible())return false;if(await Notification.requestPermission()!=='granted')return false;
 await pushEcrire(false);localStorage.setItem('quizpoker.push','1');return true}catch(e){console.warn('rappels',e);return false}}
async function pushOff(){try{await pushEcrire(true)}catch(e){}localStorage.removeItem('quizpoker.push')}
try{navigator.serviceWorker&&navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.parcours)pcStart()})}catch(e){}

/* Flammes (son idée 2026-12-13, pour gamifier le mode libre) : série de bonnes réponses consécutives,
   une pour le Préflop, une pour la Table, affichées sur leur onglet. Pas comptées pendant le parcours.
   Préflop : victoire = bonne action et pas « Raté » (erreur ou « Raté » = remise à 0). localStorage quizpoker.flammes */
const FLK='quizpoker.flammes';let FL={pre:{c:0,best:0},tb:{c:0,best:0}};try{FL=Object.assign(FL,JSON.parse(localStorage.getItem(FLK))||{})}catch(e){}
/* une flamme + un record PAR JEU (son ask 15/12 13:23) : rg = Ranges (ancienne flamme préflop), tp = Préflop à la table, duo = Descente, tb = Postflop. Jamais pendant le parcours. */
if(!FL.rg){FL.rg=FL.pre||{c:0,best:0}}FL.tp=FL.tp||{c:0,best:0};FL.duo=FL.duo||{c:0,best:0};
const FLN={rg:'Ranges',tp:'Préflop',duo:'Descente',tb:'Postflop'};
function flGame(){if(RGmode!=='ranges')return'tb';try{if(RGduoOn)return'duo';if(RGtpOn)return'tp'}catch(e){}return'rg'}
function flAdd(k,win){const f=FL[k];const up=win;f.c=win?f.c+1:0;if(f.c>f.best)f.best=f.c;try{localStorage.setItem(FLK,JSON.stringify(FL))}catch(e){}flRender(k,up)}
function flRender(k0,pop){document.querySelectorAll('nav .fl,.rgcard>.fl,.ttab>.fl').forEach(e=>e.remove());
 // une seule flamme, au même endroit dans les 2 jeux : à droite de la 1re ligne (réglages préflop / rues de la table)
 const k=flGame(),row=document.querySelector('#app .trues'),c=FL[k].c;
 const bst=FL[k].best||0,show=view==='table'&&row&&!(PC&&PC.step&&PC.step!=='fin');document.body.classList.toggle('flon',!!show);
 let e=document.getElementById('flfix');if(!show){if(e)e.remove();return}
 if(!e){e=document.createElement('div');e.id='flfix';e.className='fl';e.innerHTML=`<svg viewBox="0 0 32 40" aria-hidden="true"><defs>
  <linearGradient id="flo" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff3d00"/><stop offset=".55" stop-color="#ff8a00"/><stop offset="1" stop-color="#ffc400"/></linearGradient>
  <linearGradient id="fli" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd54a"/><stop offset="1" stop-color="#fff6c2"/></linearGradient></defs>
  <path class="flo" d="M16 1c2 6 9 9.5 11.5 16.5C30 25 25 39 16 39S2 31 4.5 23c1.4-4.4 4.3-6.6 5.2-10.6 2.4 2 3 4.6 3 6.8C15.4 14.6 17.4 8.6 16 1z" fill="url(#flo)"/>
  <path class="fli" d="M16 15c1.4 3.4 6.5 6.2 6.5 12C22.5 33 19.4 38 16 38s-7-3.4-7-8.6c0-3.4 1.9-5.5 3-7.6.9 1.4 1.4 2.6 1.4 4.1C15.3 22.7 16.5 19.7 16 15z" fill="url(#fli)"/>
  <text x="16" y="34" text-anchor="middle"></text></svg>`;document.body.appendChild(e)}
 // record (son idée 2026-12-13 : défi = battre son record), sous la flamme ; flamme éteinte si série à 0
 let rc=e.querySelector('.flrec');if(!rc){rc=document.createElement('b');rc.className='flrec';e.appendChild(rc)}
 rc.innerHTML=(c>0&&c>=bst?'Record !':'Rec. '+bst)+`<i>${FLN[k]}</i>`;rc.classList.toggle('nv',c>0&&c>=bst);e.classList.toggle('off0',c===0);
 const t=e.querySelector('text');t.textContent=c;t.setAttribute('font-size',c>99?8.5:c>9?10.5:12);
 const r=row.getBoundingClientRect();e.style.top=(r.top+scrollY+2)+'px';
 e.classList.toggle('hot',c>=5);e.title='Série en cours : '+c+' · record '+FL[k].best;
 if(pop&&k===k0){e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}}
{const r0=rgRecord;rgRecord=function(q){const x=r0.apply(this,arguments);if(!(PC&&PC.step&&PC.step!=='fin')){const e=RGev;if(!(e&&e.duo))flAdd(flGame(),!!(e&&e.a===e.g&&e.self!==0&&q>0))}return x}} // victoire = bonne action ET pas « Raté » (son règle 2026-12-13)
// Table : une MAIN entière = 1 victoire (son choix 2026-12-13), quel que soit le nombre de rues jouées ; une erreur sur n'importe quelle rue = remise à 0
FL.h=FL.h||{n:0,fail:0};
{const j0=tbJour;tbJour=function(rue,ok){const x=j0.apply(this,arguments);if(!(PC&&PC.step&&PC.step!=='fin')){if(ok)FL.h.n++;else{FL.h.fail=1;flAdd('tb',false)}try{localStorage.setItem(FLK,JSON.stringify(FL))}catch(e){}}return x}}
{const n0=tbNew;tbNew=function(){if(FL.h.n&&!FL.h.fail&&!(PC&&PC.step&&PC.step!=='fin'))flAdd('tb',true);FL.h={n:0,fail:0};try{localStorage.setItem(FLK,JSON.stringify(FL))}catch(e){}return n0.apply(this,arguments)}}
{const st=document.createElement('style');st.textContent=`.fl{position:absolute;right:14px;z-index:5;width:26px;height:32px;pointer-events:none}
.fl .flrec{position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:0;line-height:1;font-size:9px;font-weight:700;white-space:nowrap;color:var(--muted);letter-spacing:-.02em}
.fl .flrec.nv{color:#ff8a00}.fl .flrec i{display:block;font-style:normal;font-weight:600;font-size:8px;opacity:.8;margin-top:1px;text-align:center}.fl.off0 svg{opacity:.4;filter:grayscale(1);animation:none}.fl.off0 svg *{animation:none}
.fl svg{width:100%;height:100%;display:block;overflow:visible;filter:drop-shadow(0 2px 4px rgba(255,90,0,.35))}
.fl .flo{transform-box:fill-box;transform-origin:50% 100%;animation:flo 1.15s ease-in-out infinite}
.fl .fli{transform-box:fill-box;transform-origin:50% 100%;animation:fli .8s ease-in-out infinite alternate}
.fl text{font:800 12px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;fill:#6b1f00}
.fl.hot svg{animation:flglow 1.4s ease-in-out infinite}
.fl.pop{animation:flpop .5s cubic-bezier(.3,1.6,.5,1)}
body.flon #app .trues{padding-right:40px;margin-bottom:14px}body.flon #app .rgf{margin-right:40px}
@keyframes flo{0%,100%{transform:scale(1,1) skewX(0)}30%{transform:scale(.97,1.06) skewX(-2deg)}65%{transform:scale(1.03,.97) skewX(2deg)}}
@keyframes fli{0%{transform:scale(1,.92) translateY(1px)}100%{transform:scale(.94,1.08)}}
@keyframes flglow{0%,100%{filter:drop-shadow(0 2px 4px rgba(255,90,0,.4))}50%{filter:drop-shadow(0 0 9px rgba(255,170,0,.95))}}
@keyframes flpop{0%{transform:scale(.5)}100%{transform:scale(1)}}`;document.head.appendChild(st)}
setTimeout(()=>flRender(),0);

/* ===== SÉRIE MANUELLE SUPPRIMÉE (son choix 2026-12-13) : le quiz ne vit plus que dans le parcours =====
   rToday ne rend plus que la carte question d'une série en cours (lancée par le parcours) ; plus d'écran « Nouvelle série »,
   ni de « Lancer une série », ni d'écran de fin / « Refaire les ratées ». pcBar ajoute la carte parcours. */
{const r0=rToday;rToday=function(){ask=false;
  if(!sess||sess.over||!next()){if(sess&&!sess.over)finish();return''}
  return r0()}
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act]');
  if(b&&['ask','go','redo','noask','alltags'].includes(b.dataset.act)){e.stopImmediatePropagation();e.preventDefault()}},true)}
/* ===== MA VILLE (son idée 2026-12-13) : il gagne des € en s'entraînant, la ville s'achète et se construit toute seule =====
   Gains : parcours fini 150 000 € + loyers (0,06 % de la valeur de la ville), série de 10 bonnes réponses 50 000 €, objectif 10 parcours/jour 500 000 €.
   Achats : plan fixe (mvPlan) payé dans l'ordre dès que l'argent suffit. État localStorage quizpoker.ville, copié dans le journal synchronisé.
   La 3D (three.js + modèles Kenney CC0) est dans monde/monde.js du dépôt public, chargée seulement à l'ouverture de l'onglet Ville. */
/* ===== MA VILLE : carte, prix et plan d'achats automatiques (sans 3D) ===== */
const MV_N0=12,MV_O=3,MV_N=18,MV_T=8; // cœur 12 x 12 (plan d'origine, inchangé) + couronne de 3 terrains cachés sous les nuages
const MV_BM0=['NNNNMMMMN~~~','NNMMMLLMM~~~','DDMFFLLFMB~~','DDFFFCCFFB~~','DDFPPCCCPBH~','KDPPCCCCPBH~','KKPPCCVCPBB~','KKKPPCCPPBB~','KKFFPPPPBB~~','~KBBBBBBB~~~','~~~~~~~~~~~~','~~~~~~~~~~~~'] /* volcan + plage du bas retirés (son ask 2026-12-14 10:54) */;
const MV_BM=(()=>{const g=Array.from({length:MV_N},()=>new Array(MV_N).fill('~'));MV_BM0.forEach((r,j)=>[...r].forEach((c,i)=>g[j+MV_O][i+MV_O]=c));
 const set=(L,c)=>L.forEach(([i,j])=>{if(g[j][i]==='~')g[j][i]=c});const R=(i0,i1,j0,j1)=>{const o=[];for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)o.push([i,j]);return o};
 set(R(4,11,0,0),'G');set(R(2,12,1,2),'G');set(R(0,2,3,4),'G');set(R(0,2,5,10),'E');set(R(0,2,11,13),'J');set(R(2,3,12,13),'J');
 set([[2,16],[7,16],[16,9],[15,15]],'A');set([[3,16],[4,16]],'J');
 return g.map(r=>r.join(''))})();
const MV_BIO={V:['Village',0],P:['Campagne',300000],F:['Forêt',400000],C:['Ville',1500000],B:['Plage',2000000],H:['Port',3000000],L:['Lac',2500000],M:['Montagnes',4000000],D:['Désert',3000000],K:['Canyon',5000000],N:['Sommets enneigés',20000000],A:['Île tropicale',80000000],I:['Île du volcan',250000000],
 E:['Grandes dunes',15000000],J:['Jungle',25000000],G:['Glacier',40000000],'~':['Mer',0]};
const mvBio=(i,j)=>i<0||j<0||i>=MV_N||j>=MV_N?'~':MV_BM[j][i];
const mvCoeur=k=>{const [i,j]=k.split(',').map(Number);return i>=MV_O&&j>=MV_O&&i<MV_O+MV_N0&&j<MV_O+MV_N0};
const mvRnd=(a,b,c=0)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s)};
// constructions : code -> [nom, prix en €]
const MV_ITEM={t:['Tente',500],c:['Cabane',25000],f:['Ferme',150000],h:['Maison',350000],k:['Chalet',450000],v:['Villa',1200000],p:['Parasols',8000],o:['Appartements',1800000],
 m:['Commerces',2000000],i:['Immeuble',5000000],u:['Usine',5000000],b:['Raffinerie',2500000],L:['Phare',1500000],x:['Oasis',900000],y:['Campement',60000],
 S:['Gratte-ciel',25000000],O:['Observatoire',25000000],R:['Grande roue',15000000],Q:['Château',60000000],Z:['Stade',120000000],G:['Montgolfière',300000],
 Y:['Yacht',5000000],e:['Maison sur pilotis',1200000],n:['Grand parc',25000000],a:['Cabane perchée',450000],J:['Aéroport',200000000],W:['Station de ski',35000000],X:['Pyramide',90000000],T:['Tour Horizon',500000000],U:['Resort du volcan',300000000],'1':['Tripot',0],'2':['Salle de poker',500000],'3':['Club de poker',2000000],'4':['Casino',8000000],'5':['Grand casino',25000000],'6':['Casino-hôtel',60000000],'7':['Resort casino',120000000],'8':['Palace',200000000],'9':['Casino Royal',350000000],'0':['Méga-resort',600000000]};
// constructions par paysage et niveau (0 = vient d'être acheté … 4 = très développé)
const MV_TY={C:[['t'],['c','h','h'],['h','h','o','m'],['o','i','m','i','h'],['S','S','i','S','m']],V:[['t'],['c','h','h'],['h','h','o','m'],['o','i','i','m'],['S','S','i','S']],
 P:[['c'],['f','f','c','h'],['f','h','h'],['h','v','h','f'],['v','o','h']],F:[['t'],['c'],['c','k'],['k','k','v'],['k','v']],B:[['t'],['c','p'],['v','p'],['v','o','p'],['i','v','p']],
 H:[['c'],['u'],['u','b'],['u','u','b'],['u','b','i']],L:[['t'],['c'],['k','c'],['v','k'],['v','v']],M:[['t'],['k'],['k'],['k','k'],['k','v']],N:[['t'],['k'],['k'],['k','k'],['k','v']],
 D:[['y'],['y'],['y','x'],['x','o'],['o','x']],K:[['y'],['c'],['c','k'],['k','v'],['v','k']],A:[['t'],['c','p'],['v','p'],['v','v','p'],['v','i','p']],I:[['t'],['c'],['k'],['v'],['v']],
 E:[['y'],['y','x'],['x','y','o'],['x','o','v'],['o','v','x']],J:[['t'],['c'],['c','k'],['k','v','c'],['v','k','v']],G:[['t'],['k'],['k','k'],['k','v'],['v','k']]};
// monuments (terrain, lot, part du plan à partir de laquelle il arrive : 0..1)
const MV_RARE=[['6,7',4,.30,'R'],['9,5',4,.22,'L'],['5,5',4,.55,'O'],['3,6',-1,.62,'Z'],['6,5',4,.80,'T'],['4,1',4,.58,'Q'],['5,7',-1,.70,'J'],['0,3',4,.66,'X'],['2,0',4,.75,'W'],['9,10',4,.97,'U']];
function mvGen(BM,NB,cx,cy,RARE,far,bat){
 const land=[];for(let j=0;j<NB;j++)for(let i=0;i<NB;i++){const b=BM[j][i];if(b!=='~'&&(!bat||!mvCoeur(i+','+j)))land.push([i,j,b])}
 land.sort((a,b)=>{const d=x=>Math.hypot(x[0]-cx,x[1]-cy)+(far[x[2]]||0)+mvRnd(x[0],x[1])*.4;return d(a)-d(b)});
 const NP=Math.ceil(land.length/2),TM=NP+20,acq={};land.forEach((x,k)=>acq[x[0]+','+x[1]]=k<3?k:Math.floor((k+3)/2));
 const lotsAt=(t)=>{const W={};for(const [i,j,b] of land){const key=i+','+j,k=acq[key];if(t<k)continue;
   const lvl=t===k?0:Math.min(t<NP*.8?3:4,1+Math.floor((t-k-1)/5)),nat='FMNDKLI'.includes(b);
   const lots=new Array(9).fill('');const nb=Math.max(1,Math.round([1,5,7,9,9][lvl]*(nat?.6:1)));const ord=[0,1,2,3,5,6,7,8].sort((a,c)=>mvRnd(a,i,j)-mvRnd(c,i,j));ord.unshift(4);
   for(let n=0;n<nb;n++){const L=MV_TY[b][lvl];lots[ord[n]]=L[Math.floor(mvRnd(ord[n],i*3,j*5)*L.length)]}
   for(const [kk,l,tm,c] of RARE)if(kk===key&&t>=Math.round(tm*TM)){if(l<0){lots.fill('');lots[4]=c}else lots[l]=c}
   W[key]={b,lots}}return W};
 const plan=[];let prev={};
 for(let t=0;t<=TM;t++){const W=lotsAt(t),step=[];
  for(const key in W)if(!prev[key]){const [i,j]=key.split(',').map(Number),b=W[key].b;step.push({k:key,l:-1,c:'',prix:Math.round(MV_BIO[b][1]*(1+(bat?.06:.25)*Math.hypot(i-cx,j-cy))/10000)*10000,nom:'Terrain : '+MV_BIO[b][0]})}
  const lotSteps=[];for(const key in W)for(let l=0;l<9;l++){const c=W[key].lots[l],o=prev[key]?prev[key].lots[l]:'';if(c&&c!==o)lotSteps.push({k:key,l,c,prix:MV_ITEM[c][1],nom:MV_ITEM[c][0]})}
  // un monument qui prend tout le terrain vide les autres lots : pas d'achat pour un lot vidé
  lotSteps.sort((a,b)=>a.prix-b.prix);step.push(...lotSteps);
  if(!bat&&t>NP*.25&&t%2===0)step.push({k:'',l:-2,c:'Y',prix:MV_ITEM.Y[1],nom:'Yacht'});
  if(!bat&&t>NP*.15&&t%3===1)step.push({k:'',l:-3,c:'G',prix:MV_ITEM.G[1],nom:'Montgolfière'});
  plan.push(...step);prev=W}
 return plan}
var MV_NCORE=0;const MV_RARE2=[['1,7',4,.5,'X'],['7,1',4,.6,'W'],['1,12',4,.7,'O'],['16,9',4,.8,'Q'],['7,16',4,.9,'T']];
function mvPlan(){const sh=k=>{if(!k)return k;const [i,j]=k.split(',').map(Number);return (i+MV_O)+','+(j+MV_O)};
 const core=mvGen(MV_BM0,MV_N0,6,6,MV_RARE,{N:6,A:9,I:12},false).map(s=>Object.assign(s,{k:sh(s.k)}));
 MV_NCORE=core.length;
 return core.concat(mvGen(MV_BM,MV_N,8.5,8.5,MV_RARE2,{G:3,J:2,A:4},true))}
// état de la ville après les n premiers achats du plan
function mvEtat(plan,n){const own=new Set(),lots={};let yachts=0,ballons=0;
 for(let q=0;q<n&&q<plan.length;q++){const s=plan[q];if(s.l===-1){own.add(s.k);lots[s.k]=new Array(9).fill('')}else if(s.l===-2)yachts++;else if(s.l===-3)ballons++;else if(lots[s.k]){if('ZJ'.includes(s.c))lots[s.k].fill('');lots[s.k][s.l]=s.c}}
 return{own,lots,yachts,ballons}}

const MVK='quizpoker.ville',MVGAIN={parcours:150000,loyer:.0006,serie:50000,objectif:500000};
var MVS=(()=>{try{return JSON.parse(localStorage.getItem(MVK))}catch(e){return null}})()||{e:0,n:0,v:0,g:0,h:[],vu:0,s:0};
/* remise à zéro demandée par Gaetan (2026-12-14 10:10) pour tester l'économie comme un nouveau joueur : seulement sur son appareil (celui qui a la synchro), une seule fois ; ancienne partie gardée dans quizpoker.ville.avant-reset */
try{if(!localStorage.getItem('quizpoker.ville.rz1')&&localStorage.getItem('quizpoker.sync')){localStorage.setItem('quizpoker.ville.avant-reset',JSON.stringify(MVS));MVS={e:0,n:0,v:0,g:0,h:[],vu:0,s:0,retro:1,eco2:1};localStorage.setItem(MVK,JSON.stringify(MVS));localStorage.setItem('quizpoker.ville.rz1','1')}}catch(e){}
/* Petits choix de style (son idée 2026-12-14) : même prix que l'original, donc l'argent et l'ordre ne changent pas ; modifiable à tout moment. */
const MV_CHOIX={B:{q:'Style de ta plage',o:[['Villas',{}],['Maisons sur pilotis',{v:'e'}]],th:['v','e']},
 C:{q:'Style du centre-ville',o:[['Tout en gratte-ciel',{}],['Ville verte : parcs entre les tours',{S:'n'}]],th:['S','n'],coin:1},
 F:{q:'Style de ta forêt',o:[['Chalets',{}],['Cabanes perchées',{k:'a'}]],th:['k','a']}};
function mvChoix(P){const ch=(window.MVS&&MVS.ch)||{};P.forEach(s=>{if(!s.k||s.l<0)return;const b=mvBio(...s.k.split(',').map(Number)),C=MV_CHOIX[b];if(!C||!ch[b])return;const m=C.o[ch[b]][1];if(m[s.c]&&(!C.coin||[0,2,6,8].includes(s.l))){s.c=m[s.c];s.nom=MV_ITEM[s.c][0]}});return P}
let MVP=null;const mvP=()=>MVP||(MVP=mvChoix(mvPlan()));
function mvSetChoix(b,i){MVS.ch=MVS.ch||{};MVS.ch[b]=i;MVS.chv=MVS.chv||{};MVS.chv[b]=1;mvSave();MVP=null;try{window.MV3D&&MV3D.refresh(true)}catch(e){}mvPanel()}
function mvSave(){try{localStorage.setItem(MVK,JSON.stringify(MVS))}catch(e){}}
const mvFmt=x=>{x=Math.round(x);return x>=1e9?(x/1e9).toLocaleString('fr-FR',{maximumFractionDigits:x>=1e11?0:1})+' Md€':x>=1e6?(x/1e6).toLocaleString('fr-FR',{maximumFractionDigits:x>=1e8?0:1})+' M€':x.toLocaleString('fr-FR')+' €'};
function mvGain(x,why){x=Math.round(x);if(!(x>0))return[];MVS.e+=x;MVS.g+=x;const P=mvP(),a=[];
 a.push(...mvAchete());
 MVS.h.unshift({t:Date.now(),x,why,a:a.slice(0,30),na:a.length});MVS.h=MVS.h.slice(0,40);mvSave();mvToast(x,why,a);
 try{window.MV3D&&MV3D.refresh()}catch(e){}try{mvPanel()}catch(e){}return a}
function mvResume(a){if(!a.length)return'';const c={};a.forEach(n=>c[n]=(c[n]||0)+1);return Object.entries(c).map(([n,k])=>k>1?k+' × '+n:n).join(', ')}
function mvToast(x,why,a){if(document.getElementById('pcfin'))return;const d=document.createElement('div');d.className='mvtoast';d.innerHTML=`<b>+${mvFmt(x)}</b> ${mvMot(why)}${a.length?`<span>🏗 ${mvResume(a).slice(0,90)}</span>`:''}`;document.body.appendChild(d);setTimeout(()=>d.classList.add('out'),3200);setTimeout(()=>d.remove(),3800)}
// série de 10 bonnes réponses (préflop, table ; parcours compris)
function mvRep(ok){if(ok){MVS.s=(MVS.s||0)+1;if(MVS.s%10===0)mvGain(MVGAIN.serie,'· série de '+MVS.s+' bonnes réponses');else mvSave()}else if(MVS.s){MVS.s=0;mvSave()}}
{const r0=rgRecord;rgRecord=function(q){const x=r0.apply(this,arguments);try{const e=RGev;mvRep(!!(e&&e.a===e.g&&e.self!==0&&q>0))}catch(e){}return x}}
{const j0=tbJour;tbJour=function(rue,ok){const x=j0.apply(this,arguments);try{mvRep(!!ok)}catch(e){}return x}}
// parcours fini : salaire + loyers, bonus à l'objectif du jour
let MVlast=null;
{const e0=pcEnd;pcEnd=function(){const x=e0.apply(this,arguments);try{const loy=MVGAIN.loyer*MVS.v,auj=PCH.filter(p=>new Date(p.fin).toDateString()===new Date().toDateString()).length;
  let tot=MVGAIN.parcours+loy,why='· parcours fini'+(loy>=1000?' (dont '+mvFmt(loy)+' de loyers)':'');if(auj===PCOBJ){tot+=MVGAIN.objectif;why+=' + bonus objectif du jour'}
  const e1=MVS.e,a=mvGain(tot,why);MVlast={x:Math.max(0,MVS.e-e1)||tot,a,reel:MVS.e>e1};setTimeout(mvFinAff,0)}catch(e){console.warn(e)}return x}}
/* MONTANT GAGNÉ SUR LA CARTE DE FIN (son ask 13:31) : pcFin s'ouvrait AVANT le calcul du gain → rien ne s'affichait. On l'ajoute après coup, avec pièces qui tombent et compteur animé */
function mvFinAff(){try{const o=document.getElementById('pcfin');if(!o||!MVlast||o.querySelector('.mvfin'))return;const c=o.querySelector('.card')||o.firstElementChild||o,d=document.createElement('div');d.className='mvfin mvfanim';
 const C='<svg viewBox="0 0 20 20" width="18" height="18"><circle cx="10" cy="10" r="9" fill="#f2b84b" stroke="#c98a12" stroke-width="1.5"/><text x="10" y="14" font-size="10" font-weight="800" text-anchor="middle" fill="#7a4d00">€</text></svg>';
 d.innerHTML=`<small>Gagné</small><b>+${mvFmt(MVlast.x)}</b>${MVlast.a.length?`<span>Construit : ${mvResume(MVlast.a).slice(0,120)}</span>`:''}<button type="button" data-mvopen>Voir mon île</button>`;const ok=c.querySelector('button');if(ok)ok.before(d);else c.appendChild(d);
 const b=d.querySelector('b'),fin=b.textContent,v=MVlast.x;b.dataset.an=1;MVlast=null;const t0=performance.now(),D=1300,stp=t=>{const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);b.textContent='+'+mvFmt(Math.round(v*e));if(k<1)requestAnimationFrame(stp);else{b.textContent=fin;b.classList.add('mvpop')}};requestAnimationFrame(stp);
 for(let i=0;i<16;i++){const s=document.createElement('i');s.className='mvcoin';s.innerHTML=C;s.style.left=(8+Math.random()*84)+'%';s.style.animationDelay=(Math.random()*.9)+'s';s.style.setProperty('--dx',(Math.random()*60-30)+'px');d.appendChild(s)}}catch(e){console.warn(e)}}
{const f0=pcFin;pcFin=function(r){const x=f0.apply(this,arguments);try{const o=document.getElementById('pcfin');if(o&&MVlast){const c=o.querySelector('.card')||o.firstElementChild||o,d=document.createElement('div');d.className='mvfin';
  d.innerHTML=`<b>+${mvFmt(MVlast.x)}</b> pour ton casino${MVlast.a.length?`<span>🏗 Construit : ${mvResume(MVlast.a).slice(0,120)}</span>`:''}<button type="button" data-mvopen>Voir mon casino</button>`;c.appendChild(d);MVlast=null}}catch(e){}return x}}
// ----- onglet Ville : bouton dans le menu + écran plein -----
function mvNav(){const nav=document.querySelector('nav');if(!nav||nav.querySelector('[data-mvnav]'))return;const st=nav.querySelector('[data-tab="stats"]');const b=document.createElement('button');b.type='button';b.dataset.mvnav='1';
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 20.5h17M5 20.5V10l4-2.5V20.5M9 20.5V5h6v15.5M15 20.5V9.5l4 2v9"/></svg>Ville';(st||nav.lastElementChild).before(b)}
setInterval(mvNav,1000);mvNav();
let MVload=null;
function mvLoad3D(){if(window.MV3D)return Promise.resolve();if(MVload)return MVload;
 MVload=fetch((window.MV_BASE||PUB_BASE)+'monde/monde.js',{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('monde.js '+r.status);return r.text()}).then(tx=>new Promise((ok,ko)=>{const s=document.createElement('script');s.type='module';s.textContent=tx;document.head.appendChild(s);let n=0;const w=setInterval(()=>{if(window.MV3D){clearInterval(w);ok()}else if(++n>300){clearInterval(w);ko(new Error('3D non chargée'))}},100)}));
 MVload.catch(()=>{MVload=null});return MVload}
function mvOpen(){if(document.getElementById('mv'))return;const o=document.createElement('div');o.id='mv';
 o.innerHTML=`<div class="mvtop"><button type="button" data-mv="close" aria-label="Fermer">✕</button><b>Mon casino<small class="mvval"></small></b><span class="mvsolde"></span></div>
 <div class="mvmap" id="mvmap"><div class="mvload">Chargement…</div></div>
 <div class="mvctl"><button type="button" data-mvt="cat" aria-label="Achats à venir et prix"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17.5" cy="20" r="1.3"/></svg></button><button type="button" data-mvt="hist" aria-label="Historique"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg></button><button type="button" data-mvt="gagner" aria-label="Comment gagner"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v4c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M3 11v4c0 1.7 2.7 3 6 3 1 0 2-.1 2.8-.4"/><ellipse cx="16" cy="15" rx="5" ry="2.5"/><path d="M11 15v3.5c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V15"/></svg></button></div>
 <button type="button" class="mvnx" id="mvnx" data-mv="nx" aria-label="Prochain achat"></button><div class="mvsheet" id="mvbas"></div>`;document.body.appendChild(o);document.body.classList.add('mvon');MVtab='';mvAchete();
 try{history.pushState({mv:1},'')}catch(e){}mvPanel();
 mvLoad3D().then(()=>MV3D.mount(document.getElementById('mvmap'),(n,t)=>{const l=o.querySelector('.mvload');if(l)l.textContent='Chargement… '+n+' / '+t})).then(()=>{o.querySelector('.mvload')?.remove();mvPanel();setTimeout(()=>{MVS.vu=MVS.n;mvSave()},1500)})
  .catch(e=>{const l=o.querySelector('.mvload');if(l)l.textContent='Impossible de charger la 3D (connexion ?).'})}
function mvClose(fromPop){const o=document.getElementById('mv');if(!o)return;try{window.MV3D&&MV3D.stop()}catch(e){}o.remove();document.body.classList.remove('mvon');if(!fromPop)try{history.back()}catch(e){}}
addEventListener('popstate',()=>{if(document.getElementById('mv'))mvClose(true)});
function mvPanel(){const b=document.getElementById('mvbas'),nx=document.getElementById('mvnx');if(!b)return;const P=mvP(),s=P[MVS.n],sol=document.querySelector('#mv .mvsolde');if(sol)sol.textContent=mvFmt(MVS.e);const vv=document.querySelector('#mv .mvval');if(vv){{const P=mvP(),c=MV_NCORE;vv.textContent='Valeur '+mvFmt(MVS.v)+' · '+(MVS.n<c?Math.floor(MVS.n/c*100)+' % construit':'terres lointaines '+Math.floor((MVS.n-c)/(P.length-c)*100)+' %')}}
 const pc=s?Math.min(100,MVS.e/s.prix*100):100,E=mvEtat(P,MVS.n),nT=P.filter(x=>x.l===-1).length;
 const th=c=>window.MV3D&&c?`<img src="${MV3D.thumb(c)}" alt="">`:'';
 nx.style.setProperty('--p',pc+'%');nx.classList.toggle('ouv',!!MVnxo);nx.innerHTML=s?`<span class="mvrg">${th(s.c||'')||'<i>🏗</i>'}</span><span class="mvnxt"><small>Prochain achat automatique</small><b>${s.nom}</b><em>${mvFmt(s.prix)}</em><u><s style="width:${pc}%"></s></u></span>`:'<span class="mvrg"><i>★</i></span><span class="mvnxt"><b>Ta ville est complète !</b></span>';
 document.querySelectorAll('#mv .mvctl [data-mvt]').forEach(x=>x.classList.toggle('on',x.dataset.mvt===MVtab));
 const T={cat:'Prix et achats',hist:'Historique',gagner:'Comment gagner'}[MVtab];
 b.innerHTML=!MVtab?'':`<div class="mvsh"><b>${T}</b><button type="button" data-mvt="${MVtab}" aria-label="Fermer">✕</button></div><div class="mvsc">`+
 (MVtab==='gagner'?`<div class="mvstat"><span><b>${E.own.size}</b> / ${nT} terrains</span><span><b>${mvFmt(MVS.v)}</b> de valeur</span><span><b>${MVS.n}</b> achats</span></div><p>Session de travail finie : <b>${mvFmt(MVGAIN.parcours)}</b> + loyers de ta ville (${mvFmt(MVGAIN.loyer*MVS.v)} en ce moment)<br>Série de 10 bonnes réponses d'affilée : <b>${mvFmt(MVGAIN.serie)}</b> (série en cours : ${MVS.s||0})<br>10 sessions de travail dans la journée : bonus <b>${mvFmt(MVGAIN.objectif)}</b><br>Les terrains et bâtiments s'achètent et se placent tout seuls, dans l'ordre, dès que tu as assez.</p>`:
  MVtab==='cat'?`<div class="mvseg">${[['av','À venir'],['cat','Catalogue'],['sty','Styles']].map(([k,n])=>`<button type="button" data-mvsub="${k}" class="${MVsub===k?'on':''}">${n}</button>`).join('')}</div>`+(MVsub==='av'?`<p class="mvsub">Les achats se font tout seuls, dans cet ordre, dès que tu as l'argent.</p><div class="mvav">${mvAvenir(P,th)}</div>`:MVsub==='cat'?`<p class="mvsub">Encadré doré = déjà dans ta ville.</p><div id="mvshop"><div class="mvcat"></div></div>`:`<p class="mvsub">Change le style d'un quartier quand tu veux : même prix, rien n'est perdu.</p><div id="mvsty"></div>`):
  (MVS.h.slice(0,20).map(h=>`<p class="mvh"><b>+${mvFmt(h.x)}</b> ${h.why}${h.na?`<br><small>🏗 ${mvResume(h.a)||h.na+' achats'}${h.na>h.a.length&&h.a.length?' …':''}</small>`:''}</p>`).join('')||'<p>Rien encore : va travailler !</p>'))+'</div>';
 if(MVtab==='cat'){mvShop();mvMoreObs()}else MVavN=40;document.getElementById('mv')?.classList.toggle('mvopen',!!MVtab);
 const ownB=new Set([...E.own].map(k=>mvBio(...k.split(',').map(Number)))),pend=Object.keys(MV_CHOIX).find(b=>ownB.has(b)&&!(MVS.chv||{})[b]);let cc=document.getElementById('mvchx');
 if(pend&&window.MV3D){const C=MV_CHOIX[pend];if(!cc){cc=document.createElement('div');cc.id='mvchx';document.getElementById('mv').appendChild(cc)}
  cc.innerHTML=`<b>Nouveau quartier : ${MV_BIO[pend][0]}</b><small>${C.q} ? Tu pourras changer plus tard (🛒).</small><div>${C.o.map((o,i)=>`<button type="button" data-mvch="${pend}:${i}"><img src="${MV3D.thumb(C.th[i])}" alt=""><span>${o[0]}</span></button>`).join('')}</div>`}else if(cc)cc.remove();
 const sty=document.getElementById('mvsty');if(sty){const L=Object.keys(MV_CHOIX).filter(b=>ownB.has(b));sty.innerHTML=L.length?'<b class="mvst">Style des quartiers</b>'+L.map(b=>`<div class="mvsl"><span>${MV_BIO[b][0]}</span>${MV_CHOIX[b].o.map((o,i)=>`<button type="button" data-mvch="${b}:${i}" class="${((MVS.ch||{})[b]||0)===i?'on':''}">${o[0]}</button>`).join('')}</div>`).join(''):''}}
var MVtab='',MVtot=0,MVnxo=0;
var MVavN=40,MVsub='av';
function mvAvenir(P,th){let h='',cum=0;const fin=Math.min(P.length,MVS.n+MVavN);for(let q=MVS.n;q<fin;q++){const x=P[q],ter=x.l===-1;cum+=x.prix;h+=`<div class="mvavl ${ter?'ter':''}${q===MVS.n?' nx':''}">${ter?'<i>🗺</i>':th(x.c)||'<i>·</i>'}<span>${ter?'<b>'+x.nom+'</b>':x.nom}</span><em>${mvFmt(x.prix)}</em></div>`}if(fin<P.length)h+=`<div class="mvmore" id="mvmore">… et encore ${(P.length-fin).toLocaleString('fr-FR')} achats après, jusqu'aux terres lointaines</div>`;return h||'<p>Tout est acheté !</p>'}
function mvMoreObs(){const m=document.getElementById('mvmore'),sc=document.querySelector('#mv .mvsc');if(!m||!sc)return;const io=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;io.disconnect();MVavN+=40;const P=mvP(),av=document.querySelector('#mv .mvav');if(av){av.innerHTML=mvAvenir(P,c=>window.MV3D&&c?`<img src="${MV3D.thumb(c)}" alt="">`:'');mvMoreObs()}},{root:sc,rootMargin:'200px'});io.observe(m)}
function mvAchete(){const P=mvP(),a=[];while(MVS.n<P.length&&MVS.e>=P[MVS.n].prix){const s=P[MVS.n];MVS.e-=s.prix;MVS.v+=s.prix;MVS.n++;a.push(s.nom)}if(a.length)mvSave();return a}
function mvShop(){const d=document.querySelector('#mvshop .mvcat');if(!d)return;const P=mvP(),E=mvEtat(P,MVS.n),cnt={};Object.values(E.lots).forEach(L=>L.forEach(c=>{if(c)cnt[c]=(cnt[c]||0)+1}));cnt.Y=E.yachts;cnt.G=E.ballons;
 d.innerHTML=Object.entries(MV_ITEM).sort((a,b)=>a[1][1]-b[1][1]).map(([c,[nm,p]])=>`<div class="mvit ${cnt[c]?'ok':''}">${window.MV3D?`<img src="${MV3D.thumb(c)}" alt="">`:''}<b>${nm}</b><span>${mvFmt(p)}</span><small>${cnt[c]?'× '+cnt[c]:'pas encore'}</small></div>`).join('')+
 Object.entries(MV_BIO).filter(([k])=>k!=='~'&&k!=='V').map(([k,[nm,p]])=>`<div class="mvit ter ${[...E.own].some(x=>{const [i,j]=x.split(',');return mvBio(+i,+j)===k})?'ok':''}"><b>Terrain</b><b>${nm}</b><span>dès ${mvFmt(p)}</span></div>`).join('')}
/* Rattrapage unique (son ask 2026-12-14) : crédite ce qu'il a fait AVANT la ville (parcours finis, séries préflop du journal, séries table estimées). */
const MVLIVE=1797204600000;/* mise en ligne de la ville : ce qui suit est déjà payé normalement */
function mvRetro(){if(MVS.retro)return;const L=[],a0=MVS.n;let tot=0;
 const add=x=>{x=Math.round(x);MVS.e+=x;MVS.g+=x;tot+=x;mvAchete()};
 const ps=(PCH||[]).filter(p=>p&&p.fin&&p.fin<MVLIVE).sort((a,b)=>a.fin-b.fin),jour={};
 ps.forEach(p=>{add(MVGAIN.parcours+MVGAIN.loyer*MVS.v);const d=new Date(p.fin).toISOString().slice(0,10);jour[d]=(jour[d]||0)+1;if(jour[d]===PCOBJ)add(MVGAIN.objectif)});
 if(ps.length)L.push(ps.length+' sessions');
 let c=0,sp=0;(RGLOG||[]).filter(e=>e.t<MVLIVE).forEach(e=>{if(e.a===e.g&&e.self!==0&&!(e.q===0)){if(++c%10===0)sp++}else c=0});
 let st=0;try{Object.entries(TB.jr||{}).filter(([k])=>k<'2026-12-14').forEach(([k,d])=>Object.values(d).forEach(x=>{if(x.n)st+=Math.floor(x.ok/10*(x.ok/x.n))}))}catch(e){}
 for(let i=0;i<sp+st;i++)add(MVGAIN.serie);if(sp)L.push(sp+' séries préflop');if(st)L.push(st+' séries table');
 MVS.retro=Date.now();
 if(tot){MVS.h.unshift({t:Date.now(),x:tot,why:'· rattrapage de ton historique ('+L.join(', ')+')',a:[],na:MVS.n-a0});MVS.h=MVS.h.slice(0,40);MVS.vu=0}
 mvSave();if(tot)mvToast(tot,'· rattrapage de ton historique',[]);try{window.MV3D&&MV3D.refresh()}catch(e){}try{mvPanel()}catch(e){}}
setTimeout(()=>{try{mvRetro()}catch(e){console.warn('mvRetro',e)}},2500);
document.addEventListener('click',e=>{if(e.target.closest('nav [data-mvnav]')){e.preventDefault();mvOpen();return}if(e.target.closest('[data-mvopen]')){document.getElementById('pcfin')?.remove();mvOpen();return}
 const ch=e.target.closest('#mv [data-mvch]');if(ch){const [b,i]=ch.dataset.mvch.split(':');mvSetChoix(b,+i);return}
 const sb=e.target.closest('#mv [data-mvsub]');if(sb){MVsub=sb.dataset.mvsub;MVavN=40;mvPanel();return}
 const t=e.target.closest('#mv [data-mvt]');if(t){MVtab=MVtab===t.dataset.mvt?'':t.dataset.mvt;mvPanel();return}
 const b=e.target.closest('#mv [data-mv]');if(!b)return;const a=b.dataset.mv;if(a==='close')mvClose();else if(a==='dn'&&window.MV3D)b.title=MV3D.jourNuit();else if(a==='nx'){MVnxo=!MVnxo;mvPanel()}});
{const st=document.createElement('style');st.textContent=`#mv{position:fixed;inset:0;z-index:60;background:#0d1623;color:#eef4fb;display:flex;flex-direction:column}
#mv .mvtop{position:absolute;left:0;right:0;top:0;z-index:4;display:flex;align-items:center;gap:10px;padding:6px 10px;background:linear-gradient(rgba(13,22,35,.85),rgba(13,22,35,0));pointer-events:none}#mv .mvtop>*{pointer-events:auto}#mv .mvtop b{flex:1;font-size:16px;text-shadow:0 1px 3px #000;line-height:1.15}#mv .mvval{display:block;font-size:11px;font-weight:600;color:#cfe0f0}#mv .mvtop button{width:36px;height:36px;border:0;border-radius:10px;background:rgba(13,22,35,.72);color:#fff;font-size:17px}
#mv .mvsolde{font-weight:800;color:#f2b84b;font-size:18px;background:rgba(13,22,35,.72);border-radius:10px;padding:4px 10px}
#mv .mvmap{position:absolute;inset:0;background:#87c6e8;overflow:hidden}#mv .mvmap canvas{display:block;width:100%;height:100%;touch-action:none}
#mv .mvload{position:absolute;inset:0;display:grid;place-items:center;font-weight:700;background:#0d1623;z-index:3}
#mv .mvctl{position:absolute;right:8px;top:52px;display:flex;flex-direction:column;gap:6px;z-index:4}#mv .mvctl button{width:42px;height:42px;border:0;border-radius:12px;background:rgba(13,22,35,.75);color:#fff;font-size:18px;font-weight:800}#mv .mvctl button.on{background:#f2b84b;color:#0d1623}
.mvlbl{position:absolute;left:0;top:0;background:rgba(13,22,35,.82);border-radius:9px;padding:2px 9px;font-size:12px;line-height:1.25;text-align:center;pointer-events:none;white-space:nowrap;z-index:1;color:#fff}.mvlbl b{display:block}.mvlbl span{color:#f2b84b;font-weight:700}.mvlbl.nx{box-shadow:0 0 0 2px #f2b84b}
#mv .mvnx{position:absolute;left:8px;bottom:max(10px,env(safe-area-inset-bottom));z-index:4;display:flex;gap:8px;align-items:center;border:0;color:#fff;text-align:left;background:rgba(13,22,35,.8);border-radius:30px;padding:4px;max-width:calc(100% - 70px)}
#mv .mvrg{flex:none;width:50px;height:50px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#f2b84b var(--p),#24405e 0)}#mv .mvrg img,#mv .mvrg i{width:42px;height:42px;border-radius:50%;background:#16263a;display:grid;place-items:center;font-style:normal;font-size:18px;object-fit:cover}
#mv .mvnxt{display:none;min-width:0;padding-right:12px}#mv .mvnx.ouv .mvnxt{display:block}#mv .mvnx.ouv{border-radius:14px;right:58px}
#mv .mvnxt small{display:block;color:#9fb2c6;font-size:11px}#mv .mvnxt b{display:block;font-size:14px}#mv .mvnxt em{font-style:normal;font-size:12px;color:#f2b84b;font-weight:700}#mv .mvnxt u{display:block;height:5px;border-radius:3px;background:#24405e;margin-top:4px;overflow:hidden;width:160px}#mv .mvnxt s{display:block;height:100%;background:#f2b84b}
#mv .mvav{display:flex;flex-direction:column;gap:3px;margin:6px 0 10px}#mv .mvavl{display:flex;align-items:center;gap:8px;padding:3px 6px;border-radius:8px;background:#0f2a43}#mv .mvavl img,#mv .mvavl i{width:28px;height:28px;border-radius:6px;background:#24405e;display:grid;place-items:center;font-style:normal;font-size:14px}#mv .mvavl span{flex:1}#mv .mvavl em{font-style:normal;color:#f2b84b;font-weight:700}
#mv .mvavl.ter{background:#3a2f12;box-shadow:inset 3px 0 0 #f2b84b}#mv .mvavl.nx{outline:2px solid #f2b84b}#mv .mvst{display:block;font-size:14px;margin-top:8px}#mv .mvseg{display:flex;gap:4px;background:#0f2a43;border-radius:10px;padding:3px;margin-bottom:4px}#mv .mvseg button{flex:1;border:0;border-radius:8px;padding:6px 0;background:none;color:#cfe0f0;font-size:12px;font-weight:700}#mv .mvseg button.on{background:#f2b84b;color:#0d1623}#mv .mvsty .mvst{display:none}
#mv .mvmore{color:#9fb2c6;font-size:12px;text-align:center;padding:10px 4px}
#mvchx{position:absolute;left:12px;right:12px;top:50%;transform:translateY(-50%);z-index:6;background:rgba(13,22,35,.95);border-radius:16px;padding:14px;box-shadow:0 10px 30px rgba(0,0,0,.4);text-align:center}#mvchx b{display:block;font-size:16px}#mvchx small{display:block;color:#9fb2c6;margin:4px 0 10px}
#mvchx div{display:flex;gap:10px}#mvchx button{flex:1;border:2px solid #24405e;border-radius:12px;background:#16263a;color:#fff;padding:8px;font-weight:700;font-size:13px}#mvchx img{width:100%;aspect-ratio:1;border-radius:8px;background:#24405e;display:block;margin-bottom:6px}
#mv .mvsl{display:flex;align-items:center;gap:6px;margin-top:6px;flex-wrap:wrap}#mv .mvsl span{width:100%;font-size:12px;color:#9fb2c6}#mv .mvsl button{flex:1;border:0;border-radius:9px;padding:7px 6px;background:#16263a;color:#cfe0f0;font-size:12px;font-weight:700}#mv .mvsl button.on{background:#f2b84b;color:#0d1623}
#mv .mvsheet{position:absolute;left:0;right:0;bottom:0;z-index:5;max-height:62%;display:none;flex-direction:column;background:rgba(13,22,35,.96);border-radius:16px 16px 0 0;box-shadow:0 -6px 20px rgba(0,0,0,.35)}#mv.mvopen .mvsheet{display:flex}#mv.mvopen .mvnx{display:none}#mv .mvctl button svg{display:block;margin:auto}
#mv .mvsh{display:flex;align-items:center;padding:10px 12px 6px}#mv .mvsh b{flex:1;font-size:15px}#mv .mvsh button{width:32px;height:32px;border:0;border-radius:9px;background:#16263a;color:#fff}
#mv .mvsc{overflow:auto;padding:0 12px 14px;font-size:13px}#mv .mvsc p{margin:6px 0 0;line-height:1.45}#mv .mvsub{color:#9fb2c6;font-size:12px}#mv .mvh small{color:#9fb2c6}
#mv .mvstat{display:flex;justify-content:space-between;gap:6px;margin:2px 0 6px;font-size:12px;color:#9fb2c6}#mv .mvstat b{color:#fff}
#mv .mvcat{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px;margin-top:8px}#mv .mvit{background:#0f2a43;border-radius:10px;padding:6px;text-align:center;font-size:12px;opacity:.6}#mv .mvit.ok{opacity:1;box-shadow:inset 0 0 0 2px #f2b84b}
#mv .mvit img{width:100%;aspect-ratio:1;border-radius:8px;background:#24405e;display:block}#mv .mvit b{display:block;font-size:13px}#mv .mvit span{color:#f2b84b;font-weight:700;display:block}#mv .mvit small{color:#9fb2c6}
body.mvon{overflow:hidden}
.mvtoast{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:70;background:#0f2a43;color:#fff;border-radius:14px;padding:8px 14px;font-size:14px;box-shadow:0 6px 20px rgba(0,0,0,.3);max-width:92vw;transition:opacity .5s,transform .5s}.mvtoast b{color:#f2b84b}.mvtoast span{display:block;font-size:12px;color:#cfe0f0}.mvtoast.out{opacity:0;transform:translate(-50%,10px)}
.mvfin{margin-top:12px;padding:10px;border-radius:12px;background:#0f2a43;color:#fff;font-size:14px;text-align:center}.mvfin b{color:#f2b84b;font-size:18px}.mvfin small{display:block;font-size:12px;opacity:.8}.mvfin.mvfanim>b{display:block;font-size:26px;margin:2px 0 4px}.mvfin.mvfanim{margin:0 0 12px}.mvfin.mvfanim button{display:block;margin:8px auto 0}.mvfin span{display:block;font-size:12.5px;color:#cfe0f0;margin-top:3px}.mvfin button{margin-top:8px;border:0;border-radius:10px;background:#f2b84b;color:#2b1b00;font-weight:800;padding:8px 14px}`;document.head.appendChild(st)}
/* ===== MA VILLE — MODE LIBRE (son choix 2026-12-14 : « Achat libre, placement auto ») =====
   Il achète ce qu'il veut. Échelle : chaque bâtiment se débloque quand il a acheté au moins 1 du précédent (par prix).
   1 tap = achat + placement automatique ; 📍 = il touche l'emplacement (↻ = remplace, l'ancien est perdu).
   Plus de place → il achète un terrain voisin (étiquettes sur la carte ou onglet Terrains).
   État : MVS.own [clés], MVS.lots {clé:[9 codes]}, MVS.ya, MVS.ba, MVS.cnt {code: nb achetés}, MVS.rec, MVS.ver. L'ancien plan (mvPlan) ne sert qu'à convertir. */
const MV_UNIQ='ROTQZJXWU',MV_GROS='ZJ4567890',MV_CTR=[MV_O+6,MV_O+6];
const MV_OK=(()=>{const o={};for(const b in MV_TY)MV_TY[b].forEach(L=>L.forEach(c=>{(o[c]=o[c]||new Set()).add(b)}));
 const add=(c,s)=>{o[c]=o[c]||new Set();[...s].forEach(b=>o[c].add(b))};add('e','BA');add('a','FJ');add('n','CVP');add('R','CV');add('O','MNG');add('T','CV');add('Q','PFM');add('Z','CPV');add('J','PCDE');add('X','DE');add('W','NG');add('U','I');add('L','BHA');
 return o})();
const MV_LAD=Object.keys(MV_ITEM).filter(c=>!/\d/.test(c)).sort((a,b)=>MV_ITEM[a][1]-MV_ITEM[b][1]||a.localeCompare(b));
/* ===== OBJECTIF CASINO (son idée 2026-12-14) : habitants → clients → recette du casino, encaissée à chaque parcours fini ===== */
const MV_HAB={t:[1,20],c:[2,40],y:[3,30],f:[4,60],h:[4,100],k:[4,150],a:[3,150],e:[4,300],v:[5,600],o:[30,120],i:[60,200],S:[300,400]}; // [habitants, mise par visite]
const MV_ATT={p:1,m:3,x:2,L:3,u:2,b:2,n:5,R:15,O:10,Q:20,Z:30,J:50,W:20,X:25,T:40,U:40}; // % de clients en plus
/* condition d'agrandissement = casino PLEIN + prix (son choix 2026-12-14 03:07) ; la 2e valeur (habitants) n'est plus utilisée */
const MV_CAS={1:[10,0],2:[40,20],3:[120,80],4:[400,250],5:[1000,700],6:[2500,1800],7:[5000,4000],8:[9000,8000],9:[15000,13000],10:[25000,22000]}; // [places, habitants requis] — 10 niveaux (son ask 2026-12-14), code '0' = niveau 10
function mvCC(n){return n===10?'0':''+n}
const MV_VISIT=.3,MV_YVIS=[10,3000],MV_GATT=1;
var MVrecP=0;
function mvCasK(){return MV_CTR.join(',')}
function mvCasN(){const L=MVS.lots[mvCasK()]||[];const c=L.find(x=>/\d/.test(x||''));return c?(c==='0'?10:+c):0}
function mvCasInit(){if(MVS.casv)return;const k=mvCasK();if(!MVS.own.includes(k))MVS.own.push(k);const L=MVS.lots[k]||(MVS.lots[k]=new Array(9).fill(''));
 if(!L.some(x=>/\d/.test(x||''))){if(L[4]){MVS.e+=MV_ITEM[L[4]]?MV_ITEM[L[4]][1]:0}L[4]='1'}MVS.casv=1;MVS.ver=(MVS.ver||0)+1;MVS.v=mvValeur();mvSave()}
function mvStats(){let hab=0,mise=0,att=0;for(const k in MVS.lots)for(const c of MVS.lots[k]){if(!c)continue;const H=MV_HAB[c];if(H){hab+=H[0];mise+=H[0]*H[1]}if(MV_ATT[c])att+=MV_ATT[c]}
 const ya=MVS.ya||0;att+=Math.min(20,MVS.ba||0)*MV_GATT;const base=hab*MV_VISIT+ya*MV_YVIS[0],pot=Math.round(base*(1+att/100)),moy=base?(mise*MV_VISIT+ya*MV_YVIS[0]*MV_YVIS[1])/base:0;
 const n=mvCasN()||1,places=MV_CAS[n][0],clients=Math.min(places,pot),recette=Math.round(clients*moy);return{hab,att,pot,moy,places,clients,recette,plein:pot>places,n}}
function mvCasUp(){const n=mvCasN(),m=n+1;if(!MV_CAS[m])return;const st=mvStats(),pr=MV_ITEM[mvCC(m)][1];
 if(!st.plein){mvMsg('Ton casino doit être plein pour s\'agrandir : attire plus de clients.');return}if(MVS.e<pr){mvMsg('Il te faut '+mvFmt(pr)+'.');return}
 const k=mvCasK(),L=MVS.lots[k];let rb=0;MVS.e-=pr;if(m>=4){L.forEach((c,l)=>{if(c&&!/\d/.test(c)){rb+=MV_ITEM[c][1]}});L.fill('')}else L.forEach((c,l)=>{if(/\d/.test(c||''))L[l]=''});L[4]=mvCC(m);MVS.e+=rb;
 MVS.cnt[mvCC(m)]=1;mvRec(k,m>=4?-1:4);MVlastC=mvCC(m);mvApres(MV_ITEM[mvCC(m)][0]+' ouvert !'+(rb?' (bâtiments remboursés : '+mvFmt(rb)+')':''))}
function mvLibreInit(){if(MVS.lib)return;let E={own:new Set(),lots:{},yachts:0,ballons:0},cnt={};
 try{const P=mvP();E=mvEtat(P,MVS.n||0);for(let q=0;q<(MVS.n||0)&&q<P.length;q++){const s=P[q];if(s.l!==-1)cnt[s.c]=(cnt[s.c]||0)+1}}catch(e){}
 MVS.own=[...E.own];MVS.lots=E.lots;MVS.ya=E.yachts;MVS.ba=E.ballons;MVS.cnt=cnt;MVS.rec=[];MVS.ver=1;MVS.lib=1;
 if(!MVS.own.length){const k=MV_CTR.join(',');MVS.own=[k];MVS.lots[k]=new Array(9).fill('')}
 const mx=Math.max(0,...Object.keys(cnt).map(c=>MV_ITEM[c]?MV_ITEM[c][1]:0));MVS.unl=MV_LAD.filter(c=>MV_ITEM[c][1]<=mx&&!MV_UNIQ.includes(c));
 MVS.v=mvValeur();mvSave()}
function mvValeur(){let v=0;for(const k of MVS.own)v+=mvPrixTer(k);for(const k in MVS.lots)MVS.lots[k].forEach(c=>{if(c)v+=MV_ITEM[c][1]});return v+(MVS.ya||0)*MV_ITEM.Y[1]+(MVS.ba||0)*MV_ITEM.G[1]}
function mvE(){return{own:new Set(MVS.own),lots:MVS.lots,yachts:Math.min(30,MVS.ya||0),ballons:Math.min(20,MVS.ba||0)}}
function mvPrixTer(k){const [i,j]=k.split(',').map(Number),b=mvBio(i,j),c=mvCoeur(k);return Math.round(MV_BIO[b][1]*(1+(c?.25:.06)*Math.hypot(i-(c?MV_CTR[0]:8.5),j-(c?MV_CTR[1]:8.5)))/10000)*10000}
function mvAchetables(){const own=new Set(MVS.own),o=[];for(const k of own){const [i,j]=k.split(',').map(Number);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const kk=(i+a)+','+(j+b);if(own.has(kk)||o.some(x=>x.k===kk))continue;const bb=mvBio(i+a,j+b);if(bb==='~')continue;const prix=mvPrixTer(kk);o.push({k:kk,b:bb,nom:MV_BIO[bb][0],prix,ok:MVS.e>=prix})}}o.sort((a,b)=>a.prix-b.prix);if(!MVS.cadeau&&o.length){o[0].prix=0;o[0].ok=true;o[0].nom+=' (offert)'}return o}
function mvBiomes(){return new Set(MVS.own.map(k=>mvBio(...k.split(',').map(Number))))}
function mvPossible(c){if('YG'.includes(c))return true;const B=mvBiomes();return!!MV_OK[c]&&[...MV_OK[c]].some(b=>B.has(b))}
function mvLad(){return MV_LAD.filter(c=>!'YG'.includes(c)&&mvPossible(c))}
function mvPrev(c){const L=mvLad(),i=L.indexOf(c);return i>0?L[i-1]:null}
function mvDebloque(c){MVS.unl=MVS.unl||[];if(MVS.unl.includes(c)||'YG'.includes(c))return true;if(!mvPossible(c))return false;const p=mvPrev(c);if(!p||(MVS.cnt[p]||0)>0){MVS.unl.push(c);return true}return false}
function mvFait(c){return MV_UNIQ.includes(c)&&(MVS.cnt[c]||0)>0}
function mvPlaces(c,avecOcc){const R=[],own=MVS.own.map(k=>({k,d:Math.hypot(...k.split(',').map((v,n)=>v-MV_CTR[n]))})).sort((a,b)=>a.d-b.d);
 for(const {k} of own){const b=mvBio(...k.split(',').map(Number));if(!MV_OK[c]||!MV_OK[c].has(b))continue;const L=MVS.lots[k]||(MVS.lots[k]=new Array(9).fill(''));
  const cas=L.some(x=>/\d/.test(x||''));if(MV_GROS.includes(c)){if(cas)continue;const vide=!L.some(Boolean);if(vide||avecOcc)R.push({k,l:-1,occ:!vide});continue}
  if(L.some(x=>x&&MV_GROS.includes(x))){if(avecOcc&&!cas)R.push({k,l:4,occ:true,gros:1});continue}
  for(const l of [4,1,3,5,7,0,2,6,8]){if(!L[l])R.push({k,l});else if(avecOcc&&!/\d/.test(L[l]))R.push({k,l,occ:true})}}return R}
function mvRec(k,l){MVS.rec=(MVS.rec||[]).concat({k,l,t:Date.now()}).slice(-30)}
function mvPoser(c,p){const L=MVS.lots[p.k]||(MVS.lots[p.k]=new Array(9).fill(''));let perdu=0;
 if(MV_GROS.includes(c)||p.gros){L.forEach(x=>{if(x)perdu+=MV_ITEM[x][1]});L.fill('');if(MV_GROS.includes(c)){L[4]=c}else L[p.l]=c}else{if(L[p.l])perdu=MV_ITEM[L[p.l]][1];L[p.l]=c}
 mvRec(p.k,MV_GROS.includes(c)?-1:p.l);return perdu}
function mvAcheter(c,p){const pr=MV_ITEM[c][1];MVlastC=c;if(MVS.e<pr||!mvDebloque(c)||mvFait(c))return false;
 if(c==='Y'||c==='G'){MVS.e-=pr;MVS.cnt[c]=(MVS.cnt[c]||0)+1;if(c==='Y')MVS.ya=(MVS.ya||0)+1;else MVS.ba=(MVS.ba||0)+1;mvApres(MV_ITEM[c][0]+' achetée');return true}
 if(!p){p=mvPlaces(c,false)[0];if(!p){mvMsg(`Plus de place pour : ${MV_ITEM[c][0]}. Achète un terrain (${[...MV_OK[c]].map(b=>MV_BIO[b]?MV_BIO[b][0]:'').filter(Boolean).slice(0,3).join(', ')}…) ou utilise 📍 pour remplacer.`);MVbar=0;mvPanel();return false}}
 MVS.e-=pr;MVS.cnt[c]=(MVS.cnt[c]||0)+1;const perdu=mvPoser(c,p);mvApres(MV_ITEM[c][0]+' construit'+(MV_ITEM[c][0].endsWith('e')&&!'TJQ'.includes(c)?'e':'')+(perdu?' (remplace '+mvFmt(perdu)+')':''));return true}
function mvAcheterTer(k){const x=mvAchetables().find(a=>a.k===k);if(!x)return;if(MVS.e<x.prix){mvMsg('Il te faut '+mvFmt(x.prix)+' pour ce terrain ('+x.nom+').');return}
 if(!x.prix)MVS.cadeau=1;MVS.e-=x.prix;MVS.own.push(k);MVS.lots[k]=new Array(9).fill('');mvRec(k,-1);mvApres('Terrain acheté : '+x.nom)}
function mvApres(txt){MVS.v=mvValeur();MVS.ver=(MVS.ver||0)+1;mvSave();mvMsg(txt,1);try{window.MV3D&&MV3D.refresh(true)}catch(e){}mvPanel()}
function mvMsg(t,ok){const m=document.getElementById('mv');if(!m)return;let d=m.querySelector('.mvmsg');if(!d){d=document.createElement('div');d.className='mvmsg';m.appendChild(d)}const im=ok&&MVlastC&&window.MV3D?`<img src="${MV3D.thumb(MVlastC)}" alt="">`:`<i>${ok?'✓':'⚠️'}</i>`;d.innerHTML=im+'<span></span>';d.querySelector('span').textContent=t;MVlastC='';d.className='mvmsg'+(ok?' ok':'');clearTimeout(mvMsg.t);mvMsg.t=setTimeout(()=>d.remove(),ok?1800:4200)}
mvAchete=function(){return[]};
mvGain=function(x,why){x=Math.round(x);if(!(x>0))return[];if(MVrecP&&/parcours fini/.test(why)){x+=MVrecP;why+=' + recette du casino '+mvFmt(MVrecP);MVrecP=0}MVS.e+=x;MVS.g+=x;MVS.h.unshift({t:Date.now(),x,why,a:[],na:0});MVS.h=MVS.h.slice(0,40);mvSave();mvToast(x,why,[]);try{mvPanel()}catch(e){}return[]};
var MVpin=null;MVGAIN.loyer=0;
{const e1=pcEnd;pcEnd=function(){try{mvLibreInit();mvCasInit();MVrecP=mvTirage()}catch(e){MVrecP=0}const rec=MVrecP;const x=e1.apply(this,arguments);try{if(MVlast&&rec&&!MVrecP&&!MVlast.reel)MVlast.x+=rec}catch(e){}MVrecP=0;return x}}
function mvPin(c){MVbar=0;MVpop=null;const T=mvPlaces(c,true);if(!T.length){mvMsg('Aucun emplacement possible : achète un terrain adapté.');return}MVtab='';mvPanel();
 MVpin=c;const m=document.getElementById('mv');let bn=m.querySelector('.mvpinb');if(!bn){bn=document.createElement('div');bn.className='mvpinb';m.appendChild(bn)}
 bn.innerHTML=`Touche un emplacement pour <b>${MV_ITEM[c][0]}</b> (${mvFmt(MV_ITEM[c][1])}).<small>+ = libre · ↻ = remplace (l'ancien est perdu)</small><button type="button" data-mvpinx>Annuler</button>`;
 MV3D.pick(T,p=>{bn.remove();MVpin=null;mvAcheter(c,p)})}
function mvPinOff(){MVpin=null;document.querySelector('#mv .mvpinb')?.remove();try{MV3D.pickOff()}catch(e){}}
mvPanel=function(){const b=document.getElementById('mvbas'),nx=document.getElementById('mvnx');if(!b)return;mvLibreInit();mvCasInit();const ST=mvStats();if(ST.recette>(MVS.rmax||0)){MVS.rmax=ST.recette}
 const sol=document.querySelector('#mv .mvsolde');if(sol)sol.textContent=mvFmt(MVS.e);const vv=document.querySelector('#mv .mvval');if(vv)vv.innerHTML=MVI.hab+ST.hab.toLocaleString('fr-FR')+' · '+MVI.coin+mvFmt(ST.recette)+' / session'+(ST.plein?' <span class="mvplein">· plein</span>':'');
 const th=c=>window.MV3D&&c?`<img src="${MV3D.thumb(c)}" alt="">`:'';
 const cible=mvLad().find(c=>mvDebloque(c)&&!(MVS.cnt[c]>0)&&!mvFait(c)),pc=cible?Math.min(100,MVS.e/MV_ITEM[cible][1]*100):100;
 nx.style.setProperty('--p',pc+'%');nx.classList.toggle('ouv',!!MVnxo);
 nx.innerHTML=cible?`<span class="mvrg">${th(cible)||'<i>🏗</i>'}</span><span class="mvnxt"><small>Prochain déblocage : achète 1</small><b>${MV_ITEM[cible][0]}</b><em>${mvFmt(MV_ITEM[cible][1])}</em><u><s style="width:${pc}%"></s></u></span>`:'<span class="mvrg"><i>★</i></span><span class="mvnxt"><b>Tout est débloqué !</b></span>';
 document.querySelectorAll('#mv .mvctl [data-mvt]').forEach(x=>x.classList.toggle('on',x.dataset.mvt===MVtab));
 const T={cat:'Boutique',hist:'Historique',gagner:'Comment gagner'}[MVtab];if(MVtab==='cat'&&!['cas','bat','ter'].includes(MVsub))MVsub='cas';
 let h='';if(MVtab==='cat'){h=`<div class="mvseg">${[['cas','Casino'],['bat','Bâtiments'],['ter','Terrains']].map(([k,n])=>`<button type="button" data-mvsub="${k}" class="${MVsub===k?'on':''}">${n}</button>`).join('')}</div>`;
  if(MVsub==='cas'){const n=ST.n,m=n+1,nx2=MV_CAS[m],pr=nx2&&MV_ITEM[mvCC(m)][1],okH=nx2&&ST.plein,ok=okH&&MVS.e>=pr,pc=Math.min(100,ST.places?ST.clients/ST.places*100:0);
   h+=`<div class="mvcas">${th(mvCC(n))}<div><small>Ton casino</small><b>${MV_ITEM[mvCC(n)][0]}</b><span>${ST.clients.toLocaleString('fr-FR')} clients / ${ST.places.toLocaleString('fr-FR')} places</span><u><s style="width:${pc}%"></s></u><em>Recette : ${mvFmt(ST.recette)} par session${MVS.rmax?' · record '+mvFmt(MVS.rmax):''}</em></div></div>
   <p class="mvtip ${ST.plein?'ko':''}">${ST.plein?'Ton casino est plein : '+(ST.pot-ST.places).toLocaleString('fr-FR')+' clients refoulés. Agrandis-le !':ST.hab?'Il reste des places : construis des logements ou des attractions pour attirer plus de clients.':'Construis des logements : chaque habitant peut venir jouer.'}</p>
   <p class="mvsub">${ST.hab.toLocaleString('fr-FR')} habitants · ${Math.round(MV_VISIT*100)} % viennent jouer${ST.att?' · attractions +'+ST.att+' %':''} · mise moyenne ${mvFmt(ST.moy)}</p>`+
   (nx2?`<div class="mvcas nx">${th(mvCC(m))}<div><small>Prochain niveau</small><b>${MV_ITEM[mvCC(m)][0]}</b><span>${nx2[0].toLocaleString('fr-FR')} places · ${mvFmt(pr)}</span><em class="${okH?'':'ko'}">${okH?'✓':'🔒'} ${nx2[1].toLocaleString('fr-FR')} habitants requis</em>${m>=4?'<small>Prend tout le terrain central : ses bâtiments te sont remboursés.</small>':''}<button type="button" data-mvcas ${ok?'':'disabled'}>Agrandir</button></div></div>`:'<p class="mvtip">Ton Casino Royal est au maximum. Bravo !</p>')}
  else if(MVsub==='bat')h+=`<p class="mvsub">Touche pour acheter : ça se place tout seul. 📍 = choisir l'endroit. Chaque bâtiment se débloque en achetant 1 du précédent.</p><div class="mvcat">${MV_LAD.map(c=>{const [nm,pr]=MV_ITEM[c],lk=!mvDebloque(c),fait=mvFait(c),ok=!lk&&!fait&&MVS.e>=pr,n=MVS.cnt[c]||0,poss=mvPossible(c),prev=poss&&mvPrev(c);
   return `<div class="mvit ${ok?'ok':''} ${lk?'lk':''}">${lk?'<i class="mvlk">🔒</i>':th(c)}<b>${nm}</b><span>${mvFmt(pr)}</span><em class="mvinf">${MV_HAB[c]?'+'+MV_HAB[c][0]+' hab · mise '+mvFmt(MV_HAB[c][1]):MV_ATT[c]?'+'+MV_ATT[c]+' % de clients':c==='Y'?'+'+MV_YVIS[0]+' visiteurs riches':c==='G'?'+'+MV_GATT+' % de clients':''}</em><small>${lk?(poss?'Achète 1 '+MV_ITEM[prev][0]:'Terrain : '+[...MV_OK[c]].filter(b=>MV_BIO[b]).map(b=>MV_BIO[b][0]).slice(0,2).join(' / ')):fait?'✓ construit':n?'× '+n:MV_UNIQ.includes(c)?'unique':'&nbsp;'}</small>${!lk&&!fait?`<div class="mvact"><button type="button" data-mvbuy="${c}" ${ok?'':'disabled'}>Acheter</button>${'YG'.includes(c)?'':`<button type="button" data-mvpin="${c}" ${ok?'':'disabled'} aria-label="Choisir l'endroit">📍</button>`}</div>`:''}</div>`}).join('')}</div>`;
  else{const A=mvAchetables();h+=`<p class="mvsub">Terrains voisins de ta ville. Tu peux aussi toucher leur panneau « À vendre » sur la carte.</p><div class="mvav">${A.map(x=>`<div class="mvavl ter${MVter===x.k?' nx':''}"><i>🗺</i><span><b>${x.nom}</b></span><em>${mvFmt(x.prix)}</em><button type="button" class="mvbt" data-mvbter="${x.k}" ${x.ok?'':'disabled'}>Acheter</button></div>`).join('')||'<p>Plus aucun terrain à acheter !</p>'}</div>`}}
 else if(MVtab==='gagner')h=`<p>Session de travail finie : <b>${mvFmt(MVGAIN.parcours)}</b> + la recette de ton casino (<b>${mvFmt(ST.recette)}</b> en ce moment). Le casino n'ouvre que quand tu finis une session de travail.<br>Série de 10 bonnes réponses d'affilée : <b>${mvFmt(MVGAIN.serie)}</b> (série en cours : ${MVS.s||0})<br>10 sessions de travail dans la journée : bonus <b>${mvFmt(MVGAIN.objectif)}</b><br>Plus d'habitants (et plus riches) = plus de clients. Plus de places au casino = plus de clients servis.</p>`;
 else if(MVtab==='hist')h=MVS.h.slice(0,20).map(x=>`<p class="mvh"><b>+${mvFmt(x.x)}</b> ${mvMot(x.why)}</p>`).join('')||'<p>Rien encore : va travailler !</p>';
 b.innerHTML=MVtab?`<div class="mvsh"><b>${T}</b><button type="button" data-mvt="${MVtab}" aria-label="Fermer">✕</button></div><div class="mvsc">${h}</div>`:'';
 document.getElementById('mv')?.classList.toggle('mvopen',!!MVtab);document.getElementById('mvchx')?.remove()};
var MVter='';
{const o0=mvOpen;mvOpen=function(){mvLibreInit();o0.apply(this,arguments);setTimeout(()=>{MVS.vut=Date.now();mvSave()},4000)}}
document.addEventListener('click',e=>{if(!e.target.closest('#mv'))return;let q;
 if(q=e.target.closest('[data-mvcas]')){mvCasUp();return}
 if(q=e.target.closest('[data-mvpin]')){mvPin(q.dataset.mvpin);return}
 if(q=e.target.closest('[data-mvbuy]')){mvAcheter(q.dataset.mvbuy);return}
 if(q=e.target.closest('[data-mvpinx]')){mvPinOff();return}
 if(q=e.target.closest('[data-mvbter]')){mvAcheterTer(q.dataset.mvbter);return}
 if(q=e.target.closest('[data-mvter]')){MVter=q.dataset.mvter;MVtab='cat';MVsub='ter';mvPanel();return}},true);
{const st=document.createElement('style');st.textContent=`.mvlbl{pointer-events:auto;border:0;font:inherit;cursor:pointer;font-size:10px!important;padding:1px 6px!important;border-radius:7px!important;background:rgba(13,22,35,.62)!important;line-height:1.3!important}.mvlbl b{display:inline!important;font-weight:600}.mvlbl span{margin-left:4px;font-size:10px}.mvlbl.nx{box-shadow:0 0 0 1.5px #f2b84b}
#mv .mvit{opacity:1}#mv .mvit.lk{opacity:.45}#mv .mvit.ok{box-shadow:inset 0 0 0 2px #f2b84b}#mv .mvlk{display:grid;place-items:center;width:100%;aspect-ratio:1;border-radius:8px;background:#24405e;font-style:normal;font-size:26px}
#mv .mvact{display:flex;gap:4px;margin-top:5px}#mv .mvact button,#mv .mvbt{flex:1;border:0;border-radius:8px;padding:6px 0;background:#f2b84b;color:#0d1623;font-weight:800;font-size:12px}#mv .mvact button+button{flex:0 0 34px;background:#24405e;color:#fff}#mv .mvact button:disabled,#mv .mvbt:disabled{background:#24405e;color:#6f8399}
#mv .mvbt{flex:0 0 74px;padding:6px 0}
.mvpk{position:absolute;left:0;top:0;width:34px;height:34px;border-radius:50%;border:2px solid #fff;background:#2e9d5b;color:#fff;font-size:20px;font-weight:800;z-index:3;box-shadow:0 2px 8px rgba(0,0,0,.4);line-height:1}.mvpk.occ{background:#d9822b;font-size:16px}
#mv .mvpinb{position:absolute;left:10px;right:10px;top:52px;z-index:6;background:rgba(13,22,35,.92);border-radius:12px;padding:8px 10px;font-size:13px;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-right:52px}#mv .mvpinb small{width:100%;color:#9fb2c6;order:2}#mv .mvpinb button{margin-left:auto;border:0;border-radius:8px;background:#24405e;color:#fff;padding:5px 10px;font-weight:700}
#mv .mvplein{color:#ff8a7a;font-weight:800}#mv .mvinf{display:block;font-style:normal;font-size:11px;color:#8fd3a8;margin:1px 0}
#mv .mvcas{display:flex;gap:10px;align-items:center;background:#0f2a43;border-radius:12px;padding:8px;margin:6px 0}#mv .mvcas.nx{background:#16263a;border:1px dashed #f2b84b}#mv .mvcas img{width:70px;height:70px;border-radius:10px;background:#24405e;flex:none}#mv .mvcas>div{flex:1;min-width:0}
#mv .mvcas small{display:block;color:#9fb2c6;font-size:11px}#mv .mvcas b{display:block;font-size:15px}#mv .mvcas span{display:block;font-size:12px}#mv .mvcas u{display:block;height:6px;border-radius:3px;background:#24405e;margin:4px 0;overflow:hidden}#mv .mvcas s{display:block;height:100%;background:#f2b84b}#mv .mvcas em{display:block;font-style:normal;font-size:12px;color:#f2b84b;font-weight:700}#mv .mvcas em.ko{color:#ff8a7a}
#mv .mvcas button{margin-top:6px;width:100%;border:0;border-radius:9px;padding:8px 0;background:#f2b84b;color:#0d1623;font-weight:800}#mv .mvcas button:disabled{background:#24405e;color:#6f8399}#mv .mvtip{background:#13361f;border-radius:10px;padding:7px 10px;font-size:12px}#mv .mvtip.ko{background:#4a1a16}
#mv .mvmsg{position:absolute;left:12px;right:12px;bottom:80px;z-index:7;background:rgba(120,40,30,.95);color:#fff;border-radius:12px;padding:9px 12px;font-size:13px;text-align:center}#mv .mvmsg.ok{background:rgba(25,110,60,.95)}`;document.head.appendChild(st)}

/* ===== MA VILLE — INTERFACE « CLASH OF CLANS » (son ask 2026-12-14 : la boutique ne doit plus cacher l'île) =====
   Bouton rond en bas à gauche = barre de construction horizontale. Terrain : on touche son étiquette sur la carte → mini-fiche Acheter.
   Casino : on touche son étiquette 🎰 → fiche du bâtiment avec Améliorer. Historique / Gagner restent dans les icônes à droite. */
var MVbar=0,MVpop=null,MVlastC='';
const MV_EMO={P:'🌾',F:'🌲',C:'🏙️',B:'🏖️',H:'⚓',L:'🏞️',M:'⛰️',N:'🏔️',D:'🏜️',K:'🪨',A:'🏝️',I:'🌋',E:'🐪',J:'🌴',G:'🧊',V:'🏘️'};
const mvRiche=m=>m>=400?'€€€':m>=150?'€€':'€';
function mvIcones(c){return MV_HAB[c]?`<i>👥${MV_HAB[c][0]}</i><i class="eu">${mvRiche(MV_HAB[c][1])}</i>`:MV_ATT[c]?`<i>🎰+${MV_ATT[c]}%</i>`:c==='Y'?`<i>👥${MV_YVIS[0]}</i><i class="eu">€€€€</i>`:c==='G'?`<i>🎰+${MV_GATT}%</i>`:''}
function mvCasPeut(){const n=mvCasN()||1,m=n+1;if(!MV_CAS[m])return false;return mvStats().plein&&MVS.e>=MV_ITEM[mvCC(m)][1]}
mvPanel=function(){const m=document.getElementById('mv'),b=document.getElementById('mvbas'),nx=document.getElementById('mvnx');if(!b||!m)return;mvLibreInit();mvCasInit();const ST=mvStats();if(ST.recette>(MVS.rmax||0))MVS.rmax=ST.recette;
 const sol=m.querySelector('.mvsolde');if(sol)sol.textContent=mvFmt(MVS.e);const vv=m.querySelector('.mvval');if(vv)vv.innerHTML=MVI.hab+ST.hab.toLocaleString('fr-FR')+' · '+MVI.coin+mvFmt(ST.recette)+' / session'+(ST.plein?' <span class="mvplein">· plein</span>':'');
 const th=c=>window.MV3D&&c?`<img src="${MV3D.thumb(c)}" alt="">`:'';
 // bouton rond : prochain déblocage + ouvre la barre
 const cible=mvLad().find(c=>mvDebloque(c)&&!(MVS.cnt[c]>0)&&!mvFait(c)),pc=cible?Math.min(100,MVS.e/MV_ITEM[cible][1]*100):100;
 nx.style.setProperty('--p',pc+'%');nx.classList.remove('ouv');nx.classList.toggle('on',!!MVbar);nx.innerHTML=`<span class="mvrg">${MVbar?'<i>✕</i>':(th(cible)||'<i>🔨</i>')}</span>`;nx.setAttribute('aria-label',MVbar?'Fermer la construction':'Construire');
 // barre horizontale
 let st=m.querySelector('#mvstrip');if(MVbar){if(!st){st=document.createElement('div');st.id='mvstrip';m.appendChild(st)}const sl=st.scrollLeft;
  st.innerHTML=mvStripHTML(th);
  st.scrollLeft=sl;if(!st.dataset.init){st.dataset.init=1;const f=st.querySelector('.ok');if(f)st.scrollLeft=Math.max(0,f.offsetLeft-80)}}else if(st)st.remove();
 // mini-fiche (terrain ou casino)
 let pp=m.querySelector('#mvpop');if(MVpop){if(!pp){pp=document.createElement('div');pp.id='mvpop';m.appendChild(pp)}
  if(MVpop.t==='ter'){const x=mvAchetables().find(a=>a.k===MVpop.k);if(!x){MVpop=null;pp.remove()}else pp.innerHTML=`<button type="button" class="mvx" data-mvpopx aria-label="Fermer">✕</button><b>${x.nom.replace(' (offert)','')}</b><div class="mvthl">${MV_LAD.filter(c=>MV_OK[c]&&MV_OK[c].has(x.b)).map(c=>th(c)).join('')}</div><button type="button" class="mvgo" data-mvbter="${x.k}" ${x.ok?'':'disabled'}>Acheter · ${x.prix?mvFmt(x.prix):'offert'}</button>`}
  else{const n=ST.n,mm=n+1,n2=MV_CAS[mm],pr=n2&&MV_ITEM[mvCC(mm)][1],okH=n2&&ST.plein,ok=okH&&MVS.e>=pr,pcc=Math.min(100,ST.places?ST.clients/ST.places*100:0);
   pp.innerHTML=`<button type="button" class="mvx" data-mvpopx aria-label="Fermer">✕</button><div class="mvcas">${th(mvCC(n))}<div><small>Niveau ${n} / 10</small><b>${MV_ITEM[mvCC(n)][0]}</b><span>${ST.clients.toLocaleString('fr-FR')} clients / ${ST.places.toLocaleString('fr-FR')} places</span><u><s style="width:${pcc}%"></s></u><em>${mvFmt(ST.recette)} par session${MVS.rmax?' · record '+mvFmt(MVS.rmax):''}</em></div></div>
   <p class="mvtip ${ST.plein?'ko':''}">${ST.plein?(ST.pot-ST.places).toLocaleString('fr-FR')+' clients refoulés : améliore le casino':ST.hab?'Places libres : construis des logements':'Construis des logements pour avoir des clients'}</p>
   ${n2?`<div class="mvup"><span><b>${MV_ITEM[mvCC(mm)][0]}</b> · ${n2[0].toLocaleString('fr-FR')} places</span><em class="${okH?'':'ko'}">${okH?'Casino plein ✓':'Pas encore plein : '+ST.clients.toLocaleString('fr-FR')+' / '+ST.places.toLocaleString('fr-FR')+' clients'}${mm>=4?' · prend tout le terrain (bâtiments remboursés)':''}</em><button type="button" class="mvgo" data-mvcas ${ok?'':'disabled'}>Améliorer · ${mvFmt(pr)}</button></div>`:'<p class="mvtip">Niveau maximum. Bravo !</p>'}`}}else if(pp)pp.remove();
 // icônes de droite : historique / gagner (feuille)
 document.querySelectorAll('#mv .mvctl [data-mvt]').forEach(x=>x.classList.toggle('on',x.dataset.mvt===MVtab));if(MVtab==='cat')MVtab='';
 const T={hist:'Historique',gagner:'Comment gagner'}[MVtab];let h='';
 if(MVtab==='gagner')h=`<p>Session de travail finie : <b>${mvFmt(MVGAIN.parcours)}</b> + la recette de ton casino (<b>${mvFmt(ST.recette)}</b> en ce moment). Le casino n'ouvre que quand tu finis une session de travail.<br>Série de 10 bonnes réponses d'affilée : <b>${mvFmt(MVGAIN.serie)}</b> (série en cours : ${MVS.s||0})<br>10 sessions de travail dans la journée : bonus <b>${mvFmt(MVGAIN.objectif)}</b><br><br><b>Sous les images</b> : ${MVI.hab}+N = habitants en plus · ${MVI.coin}+N % = recette du casino en plus.<br>Bouton rond en bas à gauche : construire. Touche un panneau « À vendre » pour acheter un terrain, et ton casino pour l'améliorer.<br>Plus d'habitants (et plus riches) = plus de clients ; plus de places au casino = plus de clients servis.</p>`;
 else if(MVtab==='hist')h=MVS.h.slice(0,20).map(x=>`<p class="mvh"><b>+${mvFmt(x.x)}</b> ${mvMot(x.why)}</p>`).join('')||'<p>Rien encore : va travailler !</p>';
 b.innerHTML=MVtab?`<div class="mvsh"><b>${T}</b><button type="button" data-mvt="${MVtab}" aria-label="Fermer">✕</button></div><div class="mvsc">${h}</div>`:'';
 m.classList.toggle('mvopen',!!MVtab);m.classList.toggle('mvbaron',!!MVbar||!!MVpop);m.querySelector('#mvchx')?.remove()};
document.addEventListener('click',e=>{if(!e.target.closest('#mv'))return;let q;
 if(e.target.closest('#mvnx')){e.stopPropagation();MVbar=!MVbar;MVpop=null;MVtab='';mvPinOff();mvPanel();return}
 if(q=e.target.closest('[data-mvter]')){e.stopPropagation();MVpop={t:'ter',k:q.dataset.mvter};MVbar=0;MVtab='';mvPanel();return}
 if(e.target.closest('[data-mvcasopen]')){e.stopPropagation();MVpop={t:'cas'};MVbar=0;MVtab='';mvPanel();return}
 if(e.target.closest('[data-mvpopx]')){e.stopPropagation();MVpop=null;mvPanel();return}
 if(e.target.closest('[data-mvt]')){MVbar=0;MVpop=null}},true);
{const st=document.createElement('style');st.textContent=`#mv .mvctl [data-mvt="cat"]{display:none}
#mv .mvnx{padding:4px!important;border-radius:50%!important;right:auto!important}#mv .mvnx.on .mvrg{background:#f2b84b}#mv .mvrg i{font-size:20px}
#mvstrip{position:absolute;left:66px;right:0;bottom:0;z-index:5;display:flex;gap:6px;overflow-x:auto;padding:8px 8px max(10px,env(safe-area-inset-bottom)) 4px;background:linear-gradient(rgba(13,22,35,0),rgba(13,22,35,.9) 22%);scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}
#mvstrip .mvsc2{position:relative;flex:0 0 92px;scroll-snap-align:start;background:#16263a;border-radius:12px;padding:5px;text-align:center;font-size:11px;color:#fff;border:2px solid transparent}#mvstrip .mvsc2.ok{border-color:#f2b84b}#mvstrip .mvsc2.lk{opacity:.45}
#mvstrip img,#mvstrip .mvlk{width:100%;aspect-ratio:1.25;object-fit:cover;border-radius:8px;background:#24405e;display:grid;place-items:center;font-style:normal;font-size:20px}#mvstrip b{display:block;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
#mvstrip span{display:block;color:#f2b84b;font-weight:800}#mvstrip em{display:block;font-style:normal;font-size:9.5px;color:#8fd3a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mvstrip small{position:absolute;left:8px;top:7px;background:rgba(13,22,35,.8);border-radius:6px;padding:0 4px;font-size:10px}
#mvstrip .mvpin2{position:absolute;right:6px;top:6px;width:26px;height:26px;border:0;border-radius:50%;background:rgba(13,22,35,.85);font-size:13px;padding:0}
#mv .mvnx{z-index:6!important}
#mvpop{position:absolute;left:10px;right:10px;bottom:max(12px,env(safe-area-inset-bottom));z-index:7;background:rgba(13,22,35,.96);border-radius:16px;padding:12px;box-shadow:0 -4px 20px rgba(0,0,0,.4);font-size:13px;margin-left:62px}
#mvpop small{display:block;color:#9fb2c6;font-size:11px}#mvpop>b{display:block;font-size:16px}#mvpop p{margin:6px 0;color:#cfe0f0;font-size:12px}#mvpop .mvx{position:absolute;right:8px;top:8px;width:30px;height:30px;border:0;border-radius:9px;background:#24405e;color:#fff;z-index:1}
#mvpop .mvgo{width:100%;border:0;border-radius:10px;padding:9px 0;background:#f2b84b;color:#0d1623;font-weight:800;font-size:14px;margin-top:4px}#mvpop .mvgo:disabled{background:#24405e;color:#6f8399}#mvpop .mvcas{margin:0 34px 0 0;background:none;padding:0}
#mvpop .mvup{background:#16263a;border-radius:10px;padding:8px;margin-top:6px}#mvpop .mvup span{display:block}#mvpop .mvup em{display:block;font-style:normal;font-size:11px;color:#8fd3a8;margin:2px 0}#mvpop .mvup em.ko{color:#ff8a7a}
.mvlbl.mvcl{background:rgba(110,22,40,.9)!important;box-shadow:0 0 0 1.5px #f2b84b;font-size:11px!important;padding:3px 8px!important}
#mv .mvmsg{left:50%!important;right:auto!important;top:58px;bottom:auto!important;transform:translateX(-50%);display:flex;align-items:center;gap:8px;max-width:84%;padding:5px 14px 5px 5px!important;border-radius:30px!important;background:rgba(13,22,35,.92)!important;border:1.5px solid #ff8a7a;font-size:13px!important;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.35);animation:mvin .25s ease-out}
#mv .mvmsg.ok{border-color:#f2b84b}#mv .mvmsg img{width:32px;height:32px;border-radius:50%;background:#24405e;flex:none}#mv .mvmsg i{width:32px;height:32px;border-radius:50%;background:#24405e;display:grid;place-items:center;font-style:normal;flex:none}
@keyframes mvin{from{opacity:0;transform:translate(-50%,-8px)}to{opacity:1;transform:translate(-50%,0)}}
#mvstrip .im{position:relative}#mvstrip .im img{display:block}#mvstrip .lk .im img,#mvstrip .fait .im img{filter:grayscale(.85) brightness(.7)}#mvstrip .cad{position:absolute;right:4px;bottom:4px;font-style:normal;font-size:14px;background:rgba(13,22,35,.85);border-radius:50%;width:24px;height:24px;display:grid;place-items:center}
#mvstrip .mvsc2.lk{opacity:1}#mvstrip .mvsc2.lk b,#mvstrip .mvsc2.lk span{opacity:.6}#mvstrip .mvsc2.cher span{color:#9fb2c6}
#mvstrip em{display:flex!important;justify-content:center;align-items:center;gap:5px;font-size:11px!important;color:#cfe0f0!important;margin-top:1px}#mvstrip em i{font-style:normal}#mvstrip em i.eu{color:#f2b84b;font-weight:800}#mvstrip em.why{color:#ff9d8f!important}#mvstrip em.why img{width:20px!important;height:20px;aspect-ratio:1;border-radius:4px;display:inline-block}
#mvpop .mvthl{display:flex;flex-wrap:wrap;gap:4px;margin:8px 34px 6px 0}#mvpop .mvthl img{width:40px;height:40px;border-radius:8px;background:#24405e}`;document.head.appendChild(st)}

/* ===== MA VILLE — panneaux « À vendre » 3D, casino touché directement, écran non zoomable (son ask 2026-12-14) ===== */
window.mvTap=function(t,k){if(!document.getElementById('mv'))return;MVpop=t==='cas'?{t:'cas'}:{t:'ter',k};MVbar=0;MVtab='';mvPanel()};
var MVvp=null;function mvZoom(off){let m=document.querySelector('meta[name=viewport]');if(!m){m=document.createElement('meta');m.name='viewport';document.head.appendChild(m)}
 if(off){if(MVvp===null)MVvp=m.content||'width=device-width,initial-scale=1';m.content='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no'}else if(MVvp!==null){m.content=MVvp;MVvp=null}}
{const o1=mvOpen;mvOpen=function(){mvZoom(1);return o1.apply(this,arguments)};const c1=mvClose;mvClose=function(){mvZoom(0);return c1.apply(this,arguments)}}
{const st=document.createElement('style');st.textContent=`#mv{touch-action:none;-webkit-user-select:none;user-select:none}#mv canvas{touch-action:none}#mvstrip{touch-action:pan-x}#mv .mvsc,#mvpop{touch-action:pan-y}
.mvcup{position:absolute;left:0;top:0;width:26px;height:26px;border-radius:50%;border:0;padding:0;background:radial-gradient(circle at 35% 30%,#ffe9a8,#f2b84b 55%,#b9821c);color:#3a2300;font:900 15px/26px system-ui;box-shadow:0 0 0 2px rgba(0,0,0,.35),0 0 12px #f2b84b;pointer-events:auto;cursor:pointer;animation:mvcupb 1.4s ease-in-out infinite}
@keyframes mvcupb{50%{margin-top:-5px}}`;document.head.appendChild(st)}
/* ===== MON CASINO — boutique simplifiée (son ask 2026-12-14 02:46) : pas d'emoji, icônes SVG, bloqués = grisé + cadenas, campagne d'abord ===== */
const MVI={hab:'<svg class="mvic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="4.6" r="3" fill="currentColor"/><path d="M2.2 15.2c0-3.6 2.6-6.1 5.8-6.1s5.8 2.5 5.8 6.1z" fill="currentColor"/></svg>',
 coin:'<svg class="mvic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#f2b84b"/><circle cx="8" cy="8" r="5.2" fill="none" stroke="#b9821c" stroke-width="1.2"/><text x="8" y="11.2" text-anchor="middle" font-size="8.5" font-weight="900" fill="#6b4a10" font-family="system-ui,Arial">€</text></svg>',
 lock:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10.5" rx="2.2" fill="currentColor"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>'};
/* DÉBLOCAGES = NIVEAU DU CASINO (son ask 2026-12-14 02:49 : une seule règle simple et logique). Prix ≤ plafond du niveau. Déjà acheté = reste ouvert. */
const MV_NIVP={1:150000,2:500000,3:2500000,4:5000000,5:25000000,6:60000000,7:120000000,8:200000000,9:300000000,10:Infinity};
function mvNivReq(c){const pr=MV_ITEM[c][1];for(let n=1;n<=10;n++)if(pr<=MV_NIVP[n])return n;return 10}
mvIcones=function(c){const H=MV_HAB[c]?MV_HAB[c][0]:c==='Y'?MV_YVIS[0]:0,A=MV_ATT[c]||(c==='G'?MV_GATT:0);return(H?`<i>${MVI.hab}+${H}</i>`:'')+(A?`<i>${MVI.coin}+${A} %</i>`:'')};
mvLad=function(){return MV_LAD.filter(c=>mvPossible(c))};
mvDebloque=function(c){if((MVS.cnt[c]||0)>0)return true;if(!mvPossible(c))return false;return(mvCasN()||1)>=mvNivReq(c)};
function mvEffet(c){const H=MV_HAB[c]?MV_HAB[c][0]:c==='Y'?MV_YVIS[0]:0,A=MV_ATT[c]||(c==='G'?MV_GATT:0);
 return H?`${MVI.hab}<b>+${H}</b> habitant${H>1?'s':''} sur l'île`+(c==='Y'?' (riches)':''):A?`${MVI.coin}<b>+${A} %</b> de recette au casino`:'Décoration'}
function mvStripHTML(th){const L=mvLad().filter(c=>!mvFait(c));const ouv=L.filter(c=>mvDebloque(c)),lk=L.find(c=>!mvDebloque(c));const list=lk?ouv.concat(lk):ouv;
 return list.map(c=>{const [nm,pr]=MV_ITEM[c],l=c===lk,ok=!l&&MVS.e>=pr,n=MVS.cnt[c]||0;
  return `<div class="mvsc2 ${ok?'ok':''} ${l?'lk':''} ${!l&&!ok?'cher':''}" ${l?`data-mvlk="${c}"`:`data-mvask="${c}"`}><div class="im">${th(c)}${l?`<i class="cad">${MVI.lock}</i>`:''}</div><b>${nm}</b><span>${mvFmt(pr)}</span><em>${l?'':mvIcones(c)}</em>${n?`<small>×${n}</small>`:''}</div>`}).join('')}
/* achat en 2 temps : la carte ouvre une petite fiche « Acheter ? » (pas d'achat au moindre toucher) */
{const p0=mvPanel;mvPanel=function(){const B=MVpop&&MVpop.t==='buy'?MVpop:null;if(B)MVpop=null;p0.apply(this,arguments);if(!B)return;MVpop=B;const m=document.getElementById('mv');if(!m)return;
 const c=B.c,[nm,pr]=MV_ITEM[c],ok=MVS.e>=pr;let pp=m.querySelector('#mvpop');if(!pp){pp=document.createElement('div');pp.id='mvpop';m.appendChild(pp)}
 pp.innerHTML=`<div class="mvbuy"><img src="${window.MV3D?MV3D.thumb(c):''}" alt=""><div><b>${nm}</b><p>${mvEffet(c)}</p></div></div>
 <div class="mvbtn"><button type="button" class="mvno" data-mvpopx>Non</button>${ok?`<button type="button" class="mvgo" data-mvbuy="${c}">Acheter · ${mvFmt(pr)}</button>`:mvBtnManque('Acheter',pr,'acheter '+nm.toLowerCase())}</div>
 ${ok&&!'YG'.includes(c)?`<button type="button" class="mvou" data-mvpin="${c}">ou choisir l'endroit sur la carte</button>`:''}`;
 m.classList.add('mvbaron')}}
/* animation du gain après un achat */
{const a0=mvAcheter;mvAcheter=function(c){const e0=MVS.e,r=a0.apply(this,arguments);if(MVS.e<e0){if(MVpop&&MVpop.t==='buy'){MVpop=null;mvPanel()}mvAnim(c)}return r}}
function mvAnim(c){const m=document.getElementById('mv'),v=m&&m.querySelector('.mvval');if(!v)return;const H=MV_HAB[c]?MV_HAB[c][0]:c==='Y'?MV_YVIS[0]:0,A=MV_ATT[c]||(c==='G'?MV_GATT:0);if(!H&&!A)return;
 const d=document.createElement('div');d.className='mvplus';d.innerHTML=H?`${MVI.hab}+${H}`:`${MVI.coin}+${A} %`;const r=v.getBoundingClientRect(),R=m.getBoundingClientRect();d.style.left=(r.left-R.left+(H?10:r.width*.55))+'px';d.style.top=(r.bottom-R.top+2)+'px';m.appendChild(d);
 v.classList.remove('mvpulse');void v.offsetWidth;v.classList.add('mvpulse');setTimeout(()=>d.remove(),1700)}
function mvNote(t){const m=document.getElementById('mv');if(!m)return;let d=m.querySelector('.mvnote');if(!d){d=document.createElement('div');d.className='mvnote';m.appendChild(d)}d.textContent=t;d.classList.remove('vu');void d.offsetWidth;d.classList.add('vu');clearTimeout(mvNote.t);mvNote.t=setTimeout(()=>d.remove(),2600)}
document.addEventListener('click',e=>{if(!e.target.closest('#mv'))return;let q;
 if(q=e.target.closest('[data-mvlk]')){e.stopPropagation();const c=q.dataset.mvlk,n=mvNivReq(c);mvNote('Améliore ton casino au niveau '+n+' ('+MV_ITEM[mvCC(n)][0]+') pour débloquer : '+MV_ITEM[c][0]+'.');return}
 if(q=e.target.closest('[data-mvask]')){e.stopPropagation();MVpop={t:'buy',c:q.dataset.mvask};mvPanel();return}
},true);
function mvNomNav(){document.querySelectorAll('nav [data-mvnav]').forEach(b=>{const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let t;while(t=w.nextNode())if(t.textContent.trim()==='Ville')t.textContent=t.textContent.replace('Ville','Casino')})}
setInterval(mvNomNav,1500);mvNomNav();
{const st=document.createElement('style');st.textContent=`.mvic{width:1.05em;height:1.05em;vertical-align:-.16em;margin-right:2px}
#mvstrip em i{display:inline-flex;align-items:center;gap:1px;color:#e8f0f8}#mvstrip .cad{color:#e8f0f8;width:30px!important;height:30px!important;right:50%!important;bottom:50%!important;transform:translate(50%,50%);background:rgba(13,22,35,.7)!important}#mvstrip .cad svg{width:17px;height:17px}
#mvstrip .lk .im img{filter:grayscale(1) brightness(.55)!important}
#mv .mvnote{position:absolute;left:50%;bottom:150px;transform:translateX(-50%);z-index:9;max-width:80%;padding:8px 14px;border-radius:14px;background:rgba(13,22,35,.55);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);color:#fff;font-size:13px;font-weight:600;text-align:center;pointer-events:none;opacity:0}
#mvpop .mvbuy{display:flex;gap:10px;align-items:center;margin-right:0}#mvpop .mvbuy img{width:64px;height:64px;border-radius:12px;background:#24405e;flex:none}#mvpop .mvbuy b{font-size:16px}#mvpop .mvbuy p{margin:3px 0 0}#mvpop .mvbuy p b{font-size:13px;color:#fff}
#mvpop .mvbtn{display:flex;gap:8px;margin-top:10px}#mvpop .mvbtn .mvgo{flex:1;margin:0}#mvpop .mvno{flex:none;width:80px;border:0;border-radius:10px;background:#24405e;color:#fff;font-weight:700;font-size:14px}
#mvpop .mvou{display:block;margin:8px auto 0;border:0;background:none;color:#9fb2c6;font-size:12px;text-decoration:underline}
#mv .mvplus{position:absolute;z-index:9;color:#8fffb0;font-weight:900;font-size:16px;pointer-events:none;text-shadow:0 1px 4px rgba(0,0,0,.6);animation:mvplus 1.7s ease-out forwards}@keyframes mvplus{0%{opacity:0;transform:translateY(8px) scale(.8)}15%{opacity:1;transform:translateY(0) scale(1.15)}100%{opacity:0;transform:translateY(-26px) scale(1)}}
#mv .mvval.mvpulse{animation:mvpulse .9s ease}@keyframes mvpulse{30%{color:#8fffb0}}
#mv .mvnote.vu{animation:mvnote 2.6s ease forwards}@keyframes mvnote{0%{opacity:0;transform:translate(-50%,6px)}10%,80%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}`;document.head.appendChild(st)}
/* CASINO HORS DU MENU (son choix 2026-12-14) : grand bouton sous le parcours, onglet masqué */
/* vignettes 3D gardées en mémoire du téléphone (son ask 15/12 00:11 : le bandeau doit apparaître tout de suite, comme le reste) */
let MVTC={};try{MVTC=JSON.parse(localStorage.getItem('quizpoker.mvthumb'))||{}}catch(e){}
function mvTh(c){let u='';try{if(window.MV3D)u=MV3D.thumb(c)}catch(e){}if(u&&MVTC[c]!==u){MVTC[c]=u;try{localStorage.setItem('quizpoker.mvthumb',JSON.stringify(MVTC))}catch(e){}}return u||MVTC[c]||''}
function mvGoCard(){const g=document.getElementById('pcgo')||document.getElementById('pcres')||document.getElementById('fsres');let c=document.getElementById('mvgo');if(!g){if(c)c.remove();document.getElementById('mvnx2')?.remove();return}
 if(!c){c=document.createElement('button');c.type='button';c.id='mvgo';c.className='card';c.dataset.mvopen='1';g.after(c)}else if(c.previousElementSibling!==g)g.after(c);c.style.display='';
 let st={hab:0,recette:0,places:0,pot:0,moy:0},F={lo:0,hi:0,moy:0};try{mvLibreInit();st=mvStats();F=mvFourch(st)}catch(e){}const f=x=>x.toLocaleString('fr-FR'),n=mvCasN()||1;
 const h=`<span class="mvgi">${(u=>u?`<img src="${u}" alt="">`:MVI.coin)(mvTh(mvCC(n)))}</span><span class="mvgt"><small class="mvpl"><span>Progression de l'île</span><b class="mvpc">${mvPctTxt()} %</b></small><small>${st.plein?`<b class="mvplein">Casino plein${typeof mvCasPeut==='function'&&mvCasPeut()?' · agrandis-le':' · des joueurs repartent'}</b>`:typeof mvCasPeut==='function'&&mvCasPeut()?'<b>Agrandissement possible</b>':''}</small>${mvBarre()}</span><span class="mvga">›</span>`;if(c.dataset.h!==h){c.innerHTML=h;c.dataset.h=h}
 let x=document.getElementById('mvnx2');const hx=mvProchains();if(!hx){if(x)x.remove()}else{if(!x){x=document.createElement('div');x.id='mvnx2';x.dataset.mvopen='1'}if(x.previousElementSibling!==c)c.after(x);if(x.dataset.h!==hx){x.innerHTML=hx;x.dataset.h=hx}}}
/* BARRE DE PROGRESSION de l'île (son ask 12:03) : valeur / valeur max (île de Luca, jeu fini), échelle en puissance 0,5 (0,35 trop rapide au début, son avis 12:49) :
   lente au début, de plus en plus rapide, et un gratte-ciel pèse bien plus qu'une tente */
/* PROCHAINES CONSTRUCTIONS sur la carte (son ask 15:09) : le bâtiment le plus cher que tu peux acheter + le suivant (pas encore les moyens) avec jauge ; si rien n'est abordable, le moins cher avec « il manque X ». Visuel 3D (vignettes), peu de texte */
function mvProchains(){try{if(MVVIS)return'';const e=MVS.e,n=mvCasN()||1,TER='<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M3 17l5-3 4 2 5-4 4 2v5H3z" fill="#7cc36a"/><path d="M3 17l5-3 4 2 5-4 4 2" fill="none" stroke="#3f8a3a" stroke-width="1.4"/><path d="M15 11V5l4 1.5L15 8" fill="#f2b84b" stroke="#c98a12" stroke-width="1"/></svg>';
 const th=c=>{const u=mvTh(c);return u?`<img src="${u}" alt="">`:`<i class="mvpq">${MVI.coin}</i>`};
 const L=mvLad().filter(c=>mvCatOf(c)==='hab'&&!mvFait(c)&&mvDebloque(c)&&mvPlaces(c,false).length).map(c=>({n:MV_ITEM[c][0],p:MV_ITEM[c][1],im:()=>th(c)}));
 if(MV_CAS[n+1]){const c=mvCC(n+1);L.push({n:MV_ITEM[c][0],p:MV_ITEM[c][1],im:()=>th(c)})}
 /* améliorations de bâtiments (son ask 2026-12-15 : « ça fait partie des constructions possibles ») : une par type (Cabane → Maison…) */
 {const vu={};for(const k in MVS.lots){const T=MVS.lots[k]||[];for(let l=0;l<T.length;l++){let u=null;try{u=mvUpgOf(k,l)}catch(e){}if(!u||!u.ok||vu[u.c])continue;vu[u.c]=1;L.push({n:MV_ITEM[u.c][0]+' → '+MV_ITEM[u.n][0],p:u.prix,im:()=>th(u.n)})}}}
 /* plus aucune place libre (son île pleine, 15:33) : le prochain terrain à acheter compte aussi */
 const libre=mvLad().some(c=>mvCatOf(c)==='hab'&&mvDebloque(c)&&mvPlaces(c,false).length);if(!libre){const t=(mvAchetables()||[]).filter(x=>x.prix>0).sort((a,b)=>a.prix-b.prix)[0];if(t)L.push({n:'Nouveau terrain',p:t.prix,im:()=>{const ck='ter|'+t.k+'|'+mvFmt(t.prix);let u='';try{if(window.MV3D&&MV3D.thumbTer)u=MV3D.thumbTer(t.k,mvFmt(t.prix))}catch(e){}if(u&&MVTC[ck]!==u){MVTC[ck]=u;try{localStorage.setItem('quizpoker.mvthumb',JSON.stringify(MVTC))}catch(e){}}u=u||MVTC[ck];return u?`<img src="${u}" alt="">`:`<i class="mvpq">${TER}</i>`}})}
 if(!L.length)return'';L.sort((a,b)=>a.p-b.p);const ok=L.filter(x=>x.p<=e),A=ok[ok.length-1],up=L.filter(x=>x.p>e),B=up[0],C=A?(B?null:ok[ok.length-2]):up[1];
 const t=(x,cl,lab,bas)=>`<div class="mvpx ${cl}">${x.im()}<div class="mvpm"><b>${x.n}</b>${bas}</div></div>`;
 const jg=x=>{const p=Math.min(100,e/x.p*100);return`<u><s style="width:${p.toFixed(1)}%"></s></u><em><span>il manque ${mvFmt(x.p-e)}</span><span>${mvFmt(x.p)}</span></em>`};
 let h=`<div class="mvsol"><span>Constructions possibles</span><b>${MVI.coin}${mvFmt(e)}</b></div>`;if(A)h+=t(A,'ok','À ta portée',`<em><span>tu peux l'acheter</span><span class="pk">${mvFmt(A.p)}</span></em>`);if(B)h+=t(B,'nx','Prochain',jg(B));if(C)h+=C.p<=e?t(C,'ok','',`<em><span>tu peux l'acheter</span><span class="pk">${mvFmt(C.p)}</span></em>`):t(C,'nx','Ensuite',jg(C));
 return h}catch(x){return''}}
setTimeout(()=>{const f=()=>{try{if(document.getElementById('mvgo'))mvLoad3D().then(()=>MV3D.prep&&MV3D.prep()).catch(()=>{})}catch(e){}};window.requestIdleCallback?requestIdleCallback(f,{timeout:6000}):f()},3500);
let MVMAX=0;function mvMax(){if(MVMAX)return MVMAX;try{const s0=MVS;if(!MVVIS){MVS=mvLuca();try{MVMAX=mvValeur()}finally{MVS=s0}}else MVMAX=mvValeur()}catch(e){MVMAX=8e10}return MVMAX}
/* PROGRESSION QUI NE RECULE JAMAIS (son ask 16/12 12:07) : on garde la plus haute valeur d'île atteinte (quizpoker.valmax) ; une vente ou un remboursement du casino ne fait pas baisser le % */
function mvValMax(){let v=0;try{v=mvValeur()}catch(e){}let m=0;try{m=+localStorage.getItem('quizpoker.valmax')||0}catch(e){}if(v>m){m=v;try{localStorage.setItem('quizpoker.valmax',String(m))}catch(e){}}return m}
function mvPctTxt(){let p=0;try{p=mvPct()}catch(e){}return p<1?p.toFixed(2).replace('.',','):p<10?p.toFixed(1).replace('.',','):String(Math.floor(p))}
function mvPct(){const v=MVVIS?mvValeur():mvValMax();return Math.min(100,100*Math.pow(Math.max(0,v)/mvMax(),.5))}
function mvBarre(){let p=0;try{p=MVVIS?0:mvPct()}catch(e){}const t=p<1?p.toFixed(2).replace('.',','):p<10?p.toFixed(1).replace('.',','):Math.floor(p);return `<span class="mvpb"><i style="width:${p.toFixed(2)}%"></i></span><small class="mvpt">Progression <b>${t} %</b></small>`}
setInterval(mvGoCard,800);
/* carte stable (son retour 15:21 : elle apparaît/disparaît) : remise aussitôt après chaque affichage de l'onglet, pas 800 ms plus tard */
{const r0=render;render=function(){const x=r0.apply(this,arguments);try{mvGoCard()}catch(e){}return x}}

{const st=document.createElement('style');st.textContent=`nav [data-mvnav]{display:none!important}
#mvgo{display:flex!important;align-items:center;gap:12px;width:100%;text-align:left;border:0;cursor:pointer;font:inherit;color:inherit;padding:10px 12px;background:linear-gradient(135deg,#3a0f1c,#6e1628);color:#fff}
#mvgo .mvgi{width:46px;height:46px;border-radius:12px;background:rgba(255,255,255,.12);display:grid;place-items:center;flex:none;overflow:hidden}#mvgo .mvgi img{width:100%;height:100%;object-fit:cover}#mvgo .mvgi .mvic{width:26px;height:26px}
#mvgo .mvgt{flex:1;min-width:0}#mvgo b{display:block;font-size:15px;color:#f2b84b}#mvgo small b{display:inline;font-size:12px;color:#fff}#mvgo small{display:block;font-size:12px;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mvgo .mvga{font-size:26px;color:#f2b84b}#mvgo .mvpb{display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.18);margin:6px 0 2px;overflow:hidden}#mvgo .mvpb i{display:block;height:100%;min-width:3px;border-radius:3px;background:linear-gradient(90deg,#f2b84b,#ffd77a)}#mvgo .mvpt{opacity:.8;font-size:11px}#mvnx2{display:block;margin:-4px 2px 12px;padding:8px 12px 6px;border-radius:0 0 12px 12px;background:color-mix(in srgb,var(--card) 55%,transparent);border:1px solid var(--line);border-top:0;cursor:pointer}#mvnx2 .mvsol{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--muted);padding-bottom:6px;border-bottom:1px solid var(--line)}#mvnx2 .mvsol b{display:flex;align-items:center;gap:5px;font-size:14px;color:#f2b84b}#mvnx2 .mvsol svg{width:16px;height:16px}#mvnx2 .mvpx{display:flex;align-items:center;gap:10px;padding:7px 0}#mvnx2 .mvpx+.mvpx{border-top:1px solid var(--line)}#mvnx2 img,#mvnx2 .mvpq{width:44px;height:44px;flex:none;display:grid;place-items:center}#mvnx2 .mvpq svg{width:28px;height:28px}#mvnx2 .mvpx.nx img{opacity:.8}#mvnx2 .mvpm{flex:1;min-width:0}#mvnx2 small{display:block;font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}#mvnx2 b{display:block;font-size:13px;line-height:1.2;color:var(--ink)}#mvnx2 .ok b{color:var(--ok)}#mvnx2 em{display:flex;justify-content:space-between;font-style:normal;font-size:11px;color:var(--muted)}#mvnx2 em .pk{color:var(--ok);font-weight:700}#mvnx2 u{display:block;height:4px;border-radius:2px;background:var(--line);margin:4px 0 2px;overflow:hidden}#mvnx2 u s{display:block;height:100%;background:#f2b84b;text-decoration:none}#mvgo .mvgi{width:52px!important;height:52px!important}`;document.head.appendChild(st)}
/* REMPLACEMENT CONFIRMÉ (son ask 2026-12-14 02:55 : il a remplacé une maison à 350 000 € par une tente sans le vouloir) */
mvPin=function(c){MVbar=0;MVpop=null;const T=mvPlaces(c,true);if(!T.length){mvMsg('Aucun emplacement possible : achète un terrain adapté.');return}MVtab='';mvPanel();
 MVpin=c;const m=document.getElementById('mv');let bn=m.querySelector('.mvpinb');if(!bn){bn=document.createElement('div');bn.className='mvpinb';m.appendChild(bn)}
 bn.innerHTML=`Touche un emplacement pour <b>${MV_ITEM[c][0]}</b> (${mvFmt(MV_ITEM[c][1])}).<small>+ = libre · ↻ = remplace un bâtiment (on te demandera)</small><button type="button" data-mvpinx>Annuler</button>`;
 MV3D.pick(T,p=>{bn.remove();MVpin=null;if(p.occ){MVpop={t:'rep',c,p};mvPanel()}else mvAcheter(c,p)})};
function mvAncien(p){const L=MVS.lots[p.k]||[];return p.l===-1||p.gros?L.filter(Boolean):[L[p.l]].filter(Boolean)}
{const p1=mvPanel;mvPanel=function(){const B=MVpop&&MVpop.t==='rep'?MVpop:null;if(B)MVpop=null;p1.apply(this,arguments);if(!B)return;MVpop=B;const m=document.getElementById('mv');if(!m)return;
 const {c,p}=B,old=mvAncien(p),val=old.reduce((a,x)=>a+(MV_ITEM[x]?MV_ITEM[x][1]:0),0),th=x=>window.MV3D?`<img src="${MV3D.thumb(x)}" alt="">`:'',ok=MVS.e>=MV_ITEM[c][1];
 let pp=m.querySelector('#mvpop');if(!pp){pp=document.createElement('div');pp.id='mvpop';m.appendChild(pp)}
 pp.innerHTML=`<b>Remplacer ?</b><div class="mvrep"><div>${old.slice(0,3).map(th).join('')}<b>${old.map(x=>MV_ITEM[x][0]).slice(0,2).join(' + ')}${old.length>2?'…':''}</b><p>${old.map(x=>mvIcones(x)).join(' ')}</p><span class="ko">perdu : ${mvFmt(val)}</span></div><i>→</i><div>${th(c)}<b>${MV_ITEM[c][0]}</b><p>${mvIcones(c)}</p><span>coûte ${mvFmt(MV_ITEM[c][1])}</span></div></div>
 <div class="mvbtn"><button type="button" class="mvno" data-mvpopx>Non</button><button type="button" class="mvgo" data-mvrepok ${ok?'':'disabled'}>Remplacer</button></div>`;m.classList.add('mvbaron')}}
document.addEventListener('click',e=>{if(!e.target.closest('#mv'))return;if(e.target.closest('[data-mvrepok]')&&MVpop&&MVpop.t==='rep'){e.stopPropagation();const {c,p}=MVpop;MVpop=null;mvAcheter(c,p);mvPanel()}},true);
{const st=document.createElement('style');st.textContent=`#mvpop .mvrep{display:flex;align-items:center;gap:6px;margin:8px 0 0}#mvpop .mvrep>div{flex:1;background:#16263a;border-radius:10px;padding:6px;text-align:center;min-width:0}#mvpop .mvrep>i{font-style:normal;font-size:20px;color:#f2b84b}
#mvpop .mvrep img{width:44px;height:44px;border-radius:8px;background:#24405e;margin:0 1px}#mvpop .mvrep b{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mvpop .mvrep p{margin:2px 0;font-size:11px}#mvpop .mvrep p i{font-style:normal;margin:0 2px}#mvpop .mvrep span{font-size:11px;color:#f2b84b;font-weight:700}#mvpop .mvrep span.ko{color:#ff8a7a}`;document.head.appendChild(st)}
/* MENU : Parcours · Entraînement · Stats · Cours (son ask 2026-12-14 03:00). Préflop = 1re « rue » de l'Entraînement (bascule binaire préflop / table). L'onglet Préflop reste dans le DOM (masqué) pour le parcours et « Travailler ». */
var TBlast=localStorage.getItem('quizpoker.tbmode')||'table';
function navLbl(sel,txt){const b=document.querySelector('nav '+sel);if(!b)return;const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let t,last=null;while(t=w.nextNode())if(t.textContent.trim())last=t;if(last&&last.textContent!==txt)last.textContent=txt}
function navFix(){const n=document.querySelector('nav');if(!n)return;navLbl('[data-tab="today"]','Travailler');navLbl('[data-tab="table"]:not([data-rgnav])','Jeu libre');
 const want=['[data-tab="today"]','[data-tab="table"]:not([data-rgnav])','[data-tab="stats"]','[data-tab="list"]'];const cur=[...n.querySelectorAll('button')].filter(b=>getComputedStyle(b).display!=='none');
 if(want.some((q,i)=>cur[i]!==n.querySelector('button'+q)))want.forEach(q=>{const b=n.querySelector('button'+q);if(b)n.appendChild(b)});
 const t=n.querySelector('[data-tab="table"]:not([data-rgnav])');if(t&&typeof view!=='undefined'){
  /* pendant un parcours, l'onglet « Travailler » reste en surbrillance même sur les écrans de jeu (son ask 15/12 13:13) */
  const pc=typeof PC!=='undefined'&&PC&&PC.step&&PC.step!=='fin'&&view==='table',w=n.querySelector('[data-tab="today"]'),r=n.querySelector('[data-rgnav]');
  if(pc){t.classList.remove('on');t.removeAttribute('aria-current');if(r){r.classList.remove('on');r.removeAttribute('aria-current')}if(w){w.classList.add('on');w.setAttribute('aria-current','page')}}
  else{t.classList.toggle('on',view==='table');if(view==='table')t.setAttribute('aria-current','page');if(w&&view==='table'){w.classList.remove('on');w.removeAttribute('aria-current')}}}}
setInterval(navFix,700);navFix();
// le premier affichage a lieu avant ce bloc : on réaffiche pour que la puce Préflop soit là dès le chargement
if(typeof view!=='undefined'&&view==='table')setTimeout(()=>{try{rgR()}catch(e){}},0);
{const g0=rgNav;rgNav=function(){g0.apply(this,arguments);requestAnimationFrame(()=>requestAnimationFrame(navFix))}}
// clic à la main sur l'onglet Entraînement : on revient au dernier mode choisi (préflop ou table), pas toujours la table
document.addEventListener('click',ev=>{const b=ev.target.closest('nav [data-tab="table"]');if(!b)return;if(b.dataset.rgnav){TBlast='ranges';return}if((ev.isTrusted||window.tbGlisse)&&TBlast==='ranges'){RGmode='ranges';try{localStorage.setItem('quizpoker.tbmode','ranges')}catch(e){}}else TBlast='table'},true);
function tbBascule(m,rue){TBlast=m;RGmode=m;try{localStorage.setItem('quizpoker.tbmode',m)}catch(e){}if(m==='table'&&rue){try{if(!tbRuesOn().includes(rue)){TB.rues=[rue];TB.rue=rue;tbNew();tbSave()}}catch(e){}}rgR();scrollTo(0,0)}
/* PRÉFLOP | POSTFLOP (son ask 2026-12-14 09:51) : les 3 rues réunies en « Postflop » (toutes les rues jouées), les puces de spots servent de filtres et sont repliées derrière un bouton « Filtres » */
const TBFK='quizpoker.tbfil';let TBfil=false;try{TBfil=localStorage.getItem(TBFK)==='1'}catch(e){}
function tbPostRues(){try{if(PC&&PC.step&&PC.step!=='fin')return;const all=tbRuesDispo();if(all.length&&(TB.rues||[]).join()!==all.join()){TB.rues=all.slice();tbSave()}}catch(e){}}
const TBI_FIL='<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" style="vertical-align:-1px;margin-right:3px"><path d="M2 3h12l-4.6 5.4V13l-2.8 1.2V8.4z" fill="currentColor"/></svg>';
{const r1=rTable;rTable=function(){if(RGmode!=='ranges')tbPostRues();let h=r1.apply(this,arguments);if(typeof h!=='string')return h;
 const top=`<button class="true${RGmode==='ranges'?' on':''}" data-pf="Préflop">Préflop</button><button class="true${RGmode==='ranges'?'':' on'}" data-pf="Postflop">Postflop</button>`;
 if(RGmode==='ranges')return `<div class="trues tbpf">${top}</div>`+rgFilHtml(h);
 h=h.replace(/<button class="true[^"]*" data-tb="rue"[^>]*>[^<]*<\/button>/g,'').replace('<div class="trues">','<div class="trues">'+top);
 h=h.replace(/<div class="tfil">([\s\S]*?)<\/div>/,(m,inner)=>{const n=(inner.match(/data-tb="f"/g)||[]).length,k=(inner.match(/class="tchipf on/g)||[]).length,cur=(inner.match(/<button class="tchipf[^"]* cur"[\s\S]*?<\/button>/)||[''])[0];
  const lab=k>=n||!k?'Tous les spots':k+' / '+n+' spots';
  return TBfil?`<div class="tfil"><button class="tchipf tfbtn on" data-tbfil>${TBI_FIL}Fermer</button>${inner}</div>`:`<div class="tfil"><button class="tchipf tfbtn" data-tbfil>${TBI_FIL}${lab}</button>${cur}</div>`});
 return h}}
/* filtres préflop au même format que le postflop (son ask 2026-12-14 10:00) : bouton entonnoir replié, puces identiques, détail par spot replié */
function rgFilHtml(h){return h.replace(/<details class="rgf"[^>]*><summary data-rg="fo">([\s\S]*?)<\/summary>([\s\S]*?)(<table class="rgst">[\s\S]*?<\/table>)<\/details>/,(m,sum,chips,tab)=>{
 const info=sum.replace(/ · réglages$/,'').replace(/^Progressif : /,'').replace(/ \((\d+) % sur (\d+)\)/,' · $1 %'),lab=(RGF.s.length?RGF.s.length+' spot'+(RGF.s.length>1?'s':''):'Tous les spots')+(RGF.b.length?' · '+RGF.b.map(b=>b+' BB').join(', '):'');
 if(!RGF.open)return`<div class="tfil rgfil"><button class="tchipf tfbtn" data-rg="fo">${TBI_FIL}${lab}</button><span class="rginfo">${RGauto?'Progressif · ':''}${info}</span></div>`;
 chips=chips.replace(/<div class="rgch">/g,'<div class="tfil rgrow">').replace(/class="rgc( on)?"/g,(x,o)=>`class="tchipf${o?' on':''}"`).replace(/>Progressif \(un spot jusqu'à 90 %\)</,'>Progressif<')
  .replace(/>(3-way|HU) · ([^<]*)</g,'><b>$1</b> $2<').replace(/>(\d+) BB</g,'><b>$1</b> BB<');
 chips=chips.replace('<div class="tfil rgrow">',`<div class="tfil rgrow"><button class="tchipf tfbtn on" data-rg="fo">${TBI_FIL}Fermer</button>`);
 return`<div class="rgfil">${chips}<details class="rgdet"><summary>Détail par spot</summary>${tab}</details></div>`})}
document.addEventListener('click',ev=>{const f=ev.target.closest('[data-tbfil]');if(f){ev.stopPropagation();ev.preventDefault();TBfil=!TBfil;try{localStorage.setItem(TBFK,TBfil?'1':'0')}catch(e){}rgR();return}
 const b=ev.target.closest('[data-pf]');if(!b)return;ev.stopPropagation();ev.preventDefault();const r=b.dataset.pf;if(r==='Préflop'){if(RGmode!=='ranges')tbBascule('ranges')}else if(RGmode==='ranges')tbBascule('table')},true);
{const st=document.createElement('style');st.textContent=`nav [data-rgnav]{display:none!important}#app .trues.tbpf{margin-bottom:8px}
#app .tfbtn{color:var(--ink);font-weight:600}#app .tfbtn.on{background:var(--card);border-color:var(--gold);color:var(--gold)}
#app .rgf{padding:6px 10px;border-radius:10px}#app .rgf summary{font-size:12.5px}
#app .rgch{gap:5px;margin-top:6px}#app .rgc{font-size:11.5px;font-weight:600;padding:3px 8px;min-height:0;border-radius:99px}
body.flon #app .rgf{margin-right:0}
#app .rgfil{margin:0 0 8px}#app .rgrow{margin:0 -4px 2px}#app .rginfo{font-size:11.5px;line-height:22px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#app .rgdet{margin:4px 0 0}#app .rgdet summary{font-size:11.5px;color:var(--muted);cursor:pointer}#app .rgdet .rgst{font-size:12px}#app .tfil.rgfil{margin-bottom:8px}body.flon #app .trues.tbpf{padding-right:40px}`;document.head.appendChild(st)}
/* ===== SERVICES (son choix 2026-12-14 03:01) : les habitants viennent des logements, mais chaque service limite la population SÉPARÉMENT.
   Nourriture (ferme, serres) · Énergie (éolienne, raffinerie, centrale) · Emplois (commerces, usine). 10 fermes ne remplacent pas l'énergie.
   Richesse (mise) = type de logement. +% = attractions seulement. Ville existante protégée : MVS.svc0 (réseau de départ) couvre ses habitants actuels. ===== */
MV_ITEM.w=['Éolienne',80000];MV_ITEM.g=['Serres',3000000];MV_ITEM.q=['Centrale',40000000];
MV_LAD.push('w','g','q');MV_LAD.sort((a,b)=>MV_ITEM[a][1]-MV_ITEM[b][1]||a.localeCompare(b));
{const add=(c,s)=>{MV_OK[c]=MV_OK[c]||new Set();[...s].forEach(b=>MV_OK[c].add(b))};add('w','VPFCBHLMDKEGN');add('f','VP');add('g','VPCDE');add('q','CPDKEV');add('m','VC');add('u','PC')}
delete MV_HAB.f;delete MV_ATT.m;delete MV_ATT.u;delete MV_ATT.b;
const MV_SVC={n:{nom:'Nourriture',it:{f:80,g:1500}},e:{nom:'Électricité',it:{w:60,b:1500,q:6000}},j:{nom:'Emplois',it:{m:300,u:1500}}},MV_SFREE={n:30,e:30,j:150};
const MV_SVCOF={};for(const s in MV_SVC)for(const c in MV_SVC[s].it)MV_SVCOF[c]=[s,MV_SVC[s].it[c]];
Object.assign(MVI,{n:'<svg class="mvic" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 15V5" stroke="#e8c15a" stroke-width="1.6" fill="none"/><path d="M8 6C6 5 5.4 3.4 5.6 1.6 7.4 2 8.4 3.6 8 6zm0 3.5c-2-1-2.6-2.6-2.4-4.4 1.8.4 2.8 2 2.4 4.4zm0 0c2-1 2.6-2.6 2.4-4.4C8.6 5.5 7.6 7.1 8 9.5zM8 6c2-1 2.6-2.6 2.4-4.4C8.6 2 7.6 3.6 8 6z" fill="#e8c15a"/></svg>',
 e:'<svg class="mvic" viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 1 3 9h4l-1 6 6.5-8h-4z" fill="#ffd84a"/></svg>',
 j:'<svg class="mvic" viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="5" width="13" height="9" rx="1.6" fill="#8fc4ff"/><path d="M5.5 5V3.4c0-.6.4-1 1-1h3c.6 0 1 .4 1 1V5" fill="none" stroke="#8fc4ff" stroke-width="1.5"/></svg>'});
function mvCnt(){const o={};for(const k in MVS.lots)for(const c of MVS.lots[k])if(c)o[c]=(o[c]||0)+1;return o}
function mvCaps(cnt,s0){const o={};for(const s in MV_SVC){let cap=MV_SFREE[s]+s0;for(const c in MV_SVC[s].it)cap+=(cnt[c]||0)*MV_SVC[s].it[c];o[s]=cap}return o}
mvStats=function(){let hab=0,mise=0,att=0;const cnt=mvCnt();for(const c in cnt){const H=MV_HAB[c];if(H){hab+=H[0]*cnt[c];mise+=H[0]*H[1]*cnt[c]}if(MV_ATT[c])att+=MV_ATT[c]*cnt[c]}
 if(!MVS.svcv){const c0=mvCaps(cnt,0);MVS.svc0=Math.max(0,hab-Math.min(...Object.values(c0)));MVS.svcv=1;try{mvSave()}catch(e){}}
 const sv=mvCaps(cnt,MVS.svc0||0);let eff=hab,bloq=null;for(const s in sv)if(sv[s]<eff){eff=sv[s];bloq=s}
 const mo=hab?mise/hab:0,ya=MVS.ya||0;att+=Math.min(20,MVS.ba||0)*MV_GATT;const base=eff*MV_VISIT+ya*MV_YVIS[0],pot=Math.round(base*(1+att/100)),moy=base?(eff*mo*MV_VISIT+ya*MV_YVIS[0]*MV_YVIS[1])/base:0;
 const n=mvCasN()||1,places=MV_CAS[n][0],clients=Math.min(places,pot),recette=Math.round(clients*moy);return{hab:eff,brut:hab,sv,bloq,att,pot,moy,places,clients,recette,plein:pot>places,n}};
{const i0=mvIcones;mvIcones=function(c){const S=MV_SVCOF[c];return S?`<i>${MVI[S[0]]}${S[1].toLocaleString('fr-FR')} hab.</i>`:i0(c)}}
{const e0=mvEffet;mvEffet=function(c){const S=MV_SVCOF[c];return S?`${MVI[S[0]]}${MV_SVC[S[0]].nom} pour <b>${S[1].toLocaleString('fr-FR')}</b> habitants`:e0(c)}}
mvAnim=function(c){const m=document.getElementById('mv'),v=m&&m.querySelector('.mvval');if(!v)return;const S=MV_SVCOF[c],H=MV_HAB[c]?MV_HAB[c][0]:c==='Y'?MV_YVIS[0]:0,A=MV_ATT[c]||(c==='G'?MV_GATT:0);if(!H&&!A&&!S)return;
 const d=document.createElement('div');d.className='mvplus';d.innerHTML=S?`${MVI[S[0]]}${MV_SVC[S[0]].nom} +${S[1]}`:H?`${MVI.hab}+${H}`:`${MVI.coin}+${A} %`;const r=v.getBoundingClientRect(),R=m.getBoundingClientRect();d.style.left=(r.left-R.left+(A&&!H?r.width*.55:10))+'px';d.style.top=(r.bottom-R.top+2)+'px';m.appendChild(d);
 v.classList.remove('mvpulse');void v.offsetWidth;v.classList.add('mvpulse');setTimeout(()=>d.remove(),1700)};
function mvSvcHTML(ST){return`<div class="mvsv">${Object.keys(MV_SVC).map(s=>{const cap=ST.sv[s],ko=cap<ST.brut,pc=Math.min(100,ST.brut?cap/ST.brut*100:100);return`<div class="${ko?'ko':''}"><span>${MVI[s]}${MV_SVC[s].nom}</span><u><s style="width:${pc}%"></s></u><em>${ko?'manque '+(ST.brut-cap).toLocaleString('fr-FR'):'ok'}</em></div>`}).join('')}</div>`}
{const p2=mvPanel;mvPanel=function(){p2.apply(this,arguments);const m=document.getElementById('mv');if(!m)return;const ST=mvStats(),vv=m.querySelector('.mvval');
 if(vv)vv.innerHTML=MVI.hab+ST.hab.toLocaleString('fr-FR')+(ST.bloq?` <em class="mvbloq" data-mvcasopen role="button">${MVI[ST.bloq]}bloqué</em>`:'')+' · '+MVI.coin+mvFmt(ST.recette)+' / parcours'+(ST.plein?' <span class="mvplein">· plein</span>':'');
 const pp=m.querySelector('#mvpop');if(pp&&MVpop&&MVpop.t==='cas'&&!pp.querySelector('.mvsv')){const tip=pp.querySelector('.mvtip');const h=mvSvcHTML(ST);if(tip){tip.insertAdjacentHTML('afterend',h);if(ST.bloq){const it=Object.keys(MV_SVC[ST.bloq].it).filter(c=>mvDebloque(c)).map(c=>MV_ITEM[c][0]);tip.className='mvtip ko';tip.textContent=`Population bloquée à ${ST.hab.toLocaleString('fr-FR')} sur ${ST.brut.toLocaleString('fr-FR')} : il manque ${MV_SVC[ST.bloq].nom.toLowerCase()}${it.length?' (construis : '+it.join(', ')+')':''}.`}}else pp.insertAdjacentHTML('beforeend',h)}}}
{const st=document.createElement('style');st.textContent=`#mvpop .mvsv{background:#16263a;border-radius:10px;padding:6px 8px;margin-top:6px;display:grid;gap:4px}#mvpop .mvsv>div{display:grid;grid-template-columns:96px 1fr 84px;align-items:center;gap:6px;font-size:11.5px}
#mvpop .mvsv u{display:block;height:6px;border-radius:3px;background:#24405e;overflow:hidden;text-decoration:none}#mvpop .mvsv s{display:block;height:100%;background:#4fc38a}#mvpop .mvsv .ko s{background:#ff8a7a}#mvpop .mvsv em{font-style:normal;white-space:nowrap;text-align:right;color:#8fd3a8}#mvpop .mvsv .ko em{color:#ff8a7a;font-weight:700}
#mv .mvbloq{display:inline-block;border-radius:8px;background:rgba(255,90,70,.9);color:#fff;font:normal 700 10.5px system-ui;padding:0 6px;margin-left:3px;cursor:pointer;text-shadow:none}#mv .mvbloq .mvic{margin-right:1px}`;document.head.appendChild(st)}
/* ===== GLISSER ENTRE LES ONGLETS DU MENU (son ask 2026-12-14 11:40) : glisser à gauche = onglet suivant, à droite = précédent.
   Ignoré sur une zone qui défile en largeur, un champ de saisie, la grille préflop, quand un cours PDF, l'île ou une fenêtre est ouverte. */
(function(){let x0=0,y0=0,t0=0,ok=false;
 const scrollX=el=>{for(let e=el;e&&e!==document.body;e=e.parentElement){if(e.scrollWidth>e.clientWidth+4){const o=getComputedStyle(e).overflowX;if(o==='auto'||o==='scroll')return true}}return false};
 document.addEventListener('touchstart',e=>{ok=false;if(e.touches.length!==1)return;const t=e.target,app=document.getElementById('app');if(!app||!(app.contains(t)||t===document.body||t===document.documentElement||(t.contains&&t.contains(app))))return; /* aussi sous le contenu, en bas de l'écran (son retour 15/12 00:17) */
  if(document.body.classList.contains('mvon'))return;const v=document.getElementById('viewer');if(v&&v.innerHTML.trim())return;
  if(t.closest('input,textarea,select,canvas,[contenteditable],[data-rgmc],.rggrid,.rgg,svg.chart,#pcstats svg')||scrollX(t))return;
  x0=e.touches[0].clientX;y0=e.touches[0].clientY;t0=Date.now();ok=true},{passive:true});
 document.addEventListener('touchend',e=>{if(!ok)return;ok=false;const c=e.changedTouches[0],dx=c.clientX-x0,dy=c.clientY-y0;if(Date.now()-t0>700||Math.abs(dx)<70||Math.abs(dx)<2*Math.abs(dy))return;
  if(x0<24||x0>innerWidth-24)return; /* bords : geste retour du téléphone */
  const B=[...document.querySelectorAll('nav [data-tab]')].filter(b=>b.offsetParent!==null),i=typeof view!=='undefined'&&view==='table'?B.findIndex(b=>b.matches('[data-tab="table"]:not([data-rgnav])')):B.findIndex(b=>b.classList.contains('on'));if(i<0)return;const j=i+(dx<0?1:-1);if(j<0||j>=B.length)return;
  const app=document.getElementById('app');window.tbGlisse=1;try{B[j].click()}finally{window.tbGlisse=0}setTimeout(()=>{try{navFix()}catch(e){}},0);if(app&&app.animate)app.animate([{transform:`translateX(${dx<0?28:-28}px)`,opacity:.4},{transform:'none',opacity:1}],{duration:180,easing:'ease-out'})},{passive:true});})();
/* ===== PRÉFLOP : DÉCOUVERTE DES RANGES PEU TRAVAILLÉES (son ask 2026-12-14 11:25 : « ça tourne autour de mes erreurs, des ranges sont encore à 0 ») =====
   1 bloc sur 2 (hors 1er bloc « plus faible » du parcours) va à la range la MOINS jouée (total de mains), en évitant le spot du bloc précédent.
   Les erreurs gardent leur place (blocs de 5, lignes revues) mais moins souvent (30 % au lieu de 50 / 40 %). */
/* filtres préflop respectés AUSSI pendant le parcours (son ask 11:27) : le parcours tire dans les spots/tapis cochés (tous si rien n'est coché) */
{const pp=rgPool;rgPool=function(){if(!pcOn('pre'))return pp.apply(this,arguments);const f=rgIds().filter(id=>{const b=id.replace(/\d+$/,'');return(!RGF.s.length||RGF.s.includes(b))&&(!RGF.b.length||RGF.b.includes(id.slice(b.length)))});return f.length?f:rgIds()}}
let RGdisc=0;
function rgNbMains(){const o={};for(const x of (RGLOG||[]))o[x.id]=(o[x.id]||0)+1;for(const id in (RGM.h||{}))o[id]=Math.max(o[id]||0,RGM.h[id].length);return o}
{const b0=rgBloc;rgBloc=function(pool){const avant=RGB,f0=typeof PC!=='undefined'&&PC&&PC.faible,id=b0.apply(this,arguments);if(!RGB||RGB===avant||RGB.n!==0||pool.length<2)return id;
 if(typeof PC!=='undefined'&&PC&&!f0&&PC.faible)return id;
 RGdisc=(RGdisc+1)%2;if(RGdisc!==1)return id;const nb=rgNbMains(),bs=x=>x.replace(/\d+$/,''),prevB=avant?bs(avant.id):null;
 let c=pool.filter(x=>bs(x)!==prevB);if(!c.length)c=pool;const m=Math.min(...c.map(x=>nb[x]||0));const L=c.filter(x=>(nb[x]||0)===m),nid=L[Math.floor(Math.random()*L.length)];
 if(nid&&nid!==id){RGB.id=nid;RGB.hist[RGB.hist.length-1]=nid}return RGB.id}}
/* ===== PRÉFLOP : RANGES CIBLÉES ♥ (son ask 2026-12-14 18:11) =====
   Il marque un spot + un tapis précis comme point faible (cœur sur la donne, ou Filtres > Ranges ciblées : format → spot → tapis).
   Une range ciblée passe en priorité (parcours ET jeu libre) quand elle n'a pas été travaillée assez récemment :
   quota 6 mains dans la journée ; écart entre 2 jours de travail = 1 j (0-2 jours travaillés sur les 7 derniers, ou < 80 % récemment), 2 j (3-4), 3 j (5+).
   Les filtres cochés sont respectés. Mode « Mélange » supprimé (il ne s'en servait pas) : toujours Progressif. */
RGauto=true;try{localStorage.setItem(RGMK+'.auto','1')}catch(e){}
const RGCQ=6,RGI_COEUR=(on)=>`<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M8 14.2S1.6 10.2 1.6 5.6A3.4 3.4 0 0 1 8 4a3.4 3.4 0 0 1 6.4 1.6C14.4 10.2 8 14.2 8 14.2z" fill="${on?'#e0577f':'none'}" stroke="${on?'#e0577f':'currentColor'}" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
let RGcui={f:null,s:null};
const rgJourK=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
function rgCibs(){RGM.cib=RGM.cib||{};return Object.keys(RGM.cib).filter(id=>RG&&RG[id])}
function rgCibEtat(id){const now=Date.now(),auj=rgJourK(now),par={};for(const x of (RGLOG||[]))if(x.id===id){const k=rgJourK(x.t);par[k]=(par[k]||0)+1}
 const today=par[auj]||0;let dern=null,k7=0;for(let i=1;i<=30;i++){const k=rgJourK(now-i*864e5);if((par[k]||0)>=RGCQ){if(dern===null)dern=i;if(i<=7)k7++}}
 const a=rgAcc(id),sur=a.n>=25&&a.p>=90,ecart=!sur||k7<=2?1:k7<=4?2:3,due=today<RGCQ&&(today>0||dern===null||dern>=ecart);return{today,dern,ecart,due}}
function rgCibDue(){const f=rgIds().filter(id=>{const b=id.replace(/\d+$/,'');return(!RGF.s.length||RGF.s.includes(b))&&(!RGF.b.length||RGF.b.includes(id.slice(b.length)))});
 return rgCibs().filter(id=>f.includes(id)).map(id=>[id,rgCibEtat(id)]).filter(x=>x[1].due).sort((x,y)=>(y[1].today>0)-(x[1].today>0)||(y[1].dern===null?99:y[1].dern)-(x[1].dern===null?99:x[1].dern)).map(x=>x[0])}
{const p0=rgPool;rgPool=function(){const due=rgCibDue();if(due.length){if(RGB&&RGB.id!==due[0])RGB=null;return[due[0]]}return p0.apply(this,arguments)}}
/* range ciblée : entraînement LARGE (son ask 18:34 : 100 % sur 4 mains = peut-être de la chance) : 1 main sur 2 tirée dans TOUTE la grille (hors mains vues dans les 25 dernières donnes de ce spot), pas seulement aux frontières */
{const d0=rgDeal;rgDeal=function(){const x=d0.apply(this,arguments);try{if(!x||!(RGM.cib&&RGM.cib[x.id])||!rgCibDue().includes(x.id)||RGq.some(q=>q.id===x.id&&q.r===x.r&&q.c===x.c)||Math.random()<.5)return x;
 const vu=new Set((RGLOG||[]).filter(e=>e.id===x.id).slice(-25).map(e=>e.hd)),g=RG[x.id],c=[];for(let r=0;r<13;r++)for(let k=0;k<13;k++){if(vu.has(rgHand(r,k)))continue;const w=g[r][k]==='W'?(rgFront(g,r,k)?1:.25):1;c.push([r,k,w])}
 let z=Math.random()*c.reduce((a,b)=>a+b[2],0);for(const[r,k,w]of c){z-=w;if(z<=0)return{id:x.id,r,c:k}}}catch(e){}return x}}
const rgNomId=id=>{const b=id.replace(/\d+$/,'');return`<b>${RGSP[b][0]}</b> ${RGSP[b][1]} · <b>${id.match(/\d+$/)[0]}</b> BB`};
function rgCibHtml(){const L=rgCibs(),F=[...new Set(Object.values(RGSP).map(v=>v[0]))];
 let h=`<div class="rgcib"><div class="rgcibt">${RGI_COEUR(1)}Ranges ciblées</div>`;
 h+=L.length?`<div class="tfil rgrow">${L.map(id=>{const e=rgCibEtat(id);return`<button class="tchipf on rgcibc" data-rgcib="${id}">${rgNomId(id)}<span class="rgcibs">${e.due?'à faire':e.today>=RGCQ?'fait aujourd\'hui':'ok'}</span><i>×</i></button>`}).join('')}</div>`:`<div class="rgcibv">Aucune. Ajoute une range qui te pose problème :</div>`;
 h+=`<div class="tfil rgrow"><span class="rgcibn">1</span>${F.map(f=>`<button class="tchipf${RGcui.f===f?' on':''}" data-rgcf="${f}">${f==='HU'?'Heads-up':f}</button>`).join('')}</div>`;
 if(RGcui.f)h+=`<div class="tfil rgrow"><span class="rgcibn">2</span>${Object.keys(RGSP).filter(s=>RGSP[s][0]===RGcui.f).map(s=>`<button class="tchipf${RGcui.s===s?' on':''}" data-rgcs="${s}">${RGSP[s][1]}</button>`).join('')}</div>`;
 if(RGcui.s)h+=`<div class="tfil rgrow"><span class="rgcibn">3</span>${rgIds().filter(id=>id.replace(/\d+$/,'')===RGcui.s).sort((a,b)=>b.match(/\d+$/)[0]-a.match(/\d+$/)[0]).map(id=>`<button class="tchipf${RGM.cib[id]?' on':''}" data-rgcib="${id}">${RGM.cib[id]?RGI_COEUR(1):''}<b>${id.match(/\d+$/)[0]}</b> BB</button>`).join('')}</div>`;
 return h+'</div>'}
{const f0=rgFilHtml;rgFilHtml=function(h){let r=f0.apply(this,arguments);r=r.replace(/<div class="tfil rgrow">(?:(?!<div)[\s\S])*?data-rg="auto"[\s\S]*?<\/div>/,m=>{const fb=(m.match(/<button class="tchipf tfbtn on" data-rg="fo">[\s\S]*?<\/button>/)||[''])[0];return fb?`<div class="tfil rgrow">${fb}</div>`:''});
 if(RGF.open)return r;const L=rgCibs(),du=rgCibDue()[0];
 r=r.replace(/(<div class="tfil rgfil">)(<button class="tchipf tfbtn" data-rg="fo">)/,`$1<button class="tchipf tfbtn rgcibb${RGcui.open?' on':''}" data-rgco>${RGI_COEUR(L.length>0)}${L.length||''}</button>$2`).replace(/>Tous les spots</,'>Spots<');
 if(du){const e=rgCibEtat(du);r=r.replace(/<span class="rginfo">[\s\S]*?<\/span>/,`<span class="rginfo">Ciblée : ${rgNomId(du).replace(/<\/?b>/g,'')} · ${e.today}/${RGCQ}</span>`)}
 if(RGcui.open){const sp=RGcui.s||'husb',deps=rgIds().filter(id=>id.replace(/\d+$/,'')===sp).map(id=>id.match(/\d+$/)[0]).sort((a,b)=>b-a),dp=deps.includes(RGcui.b)?RGcui.b:deps[0],cur=sp+dp,on=!!RGM.cib[cur];
  const grp=f=>`<optgroup label="${f==='HU'?'Heads-up':f}">${Object.keys(RGSP).filter(s=>RGSP[s][0]===f).map(s=>`<option value="${s}"${s===sp?' selected':''}>${f==='HU'?'HU':'3-way'} · ${RGSP[s][1]}</option>`).join('')}</optgroup>`;
  const T=RGcui.tab==='spots';const ids=rgIds(),dps=[...new Set(ids.map(id=>id.match(/\d+$/)[0]))].sort((a,b)=>b-a);
  let P=`<div class="rgpan"><div class="rgpanh"><span class="rgtabs"><button class="${T?'':'on'}" data-rgtab="cib">Priorités</button><button class="${T?'on':''}" data-rgtab="spots">Spots joués</button></span><button class="rgok" data-rgco>OK</button></div>`+(T?`<div class="rgcibv">Coche les spots et tapis à jouer (rien de coché = tout).</div><div class="tfil rgrow">${Object.keys(RGSP).map(s=>`<button class="tchipf${RGF.s.includes(s)?' on':''}" data-rg="fs" data-id="${s}"><b>${RGSP[s][0]==='HU'?'HU':'3-way'}</b> ${RGSP[s][1]}</button>`).join('')}</div><div class="tfil rgrow">${dps.map(d=>`<button class="tchipf${RGF.b.includes(d)?' on':''}" data-rg="fb" data-id="${d}"><b>${d}</b> BB</button>`).join('')}</div></div>`:`<div class="rgcibv">Ces ranges passent en premier tant qu'elles ne sont pas assez travaillées.</div>
<div class="rgcibp"><select data-rgsel="s">${grp('3-way')+grp('HU')}</select><select data-rgsel="b">${deps.map(d=>`<option value="${d}"${d===dp?' selected':''}>${d} BB</option>`).join('')}</select><button class="tchipf${on?' on':''}" data-rgcib="${cur}">${on?'Retirer':'Ajouter'}</button></div>
${L.length?`<div class="rgcibl">${L.map(id=>{const e=rgCibEtat(id);return`<button class="tchipf on rgcibc" data-rgcib="${id}">${rgNomId(id)}<span class="rgcibs">${e.due?(e.today?e.today+'/'+RGCQ:'à faire'):'fait'}</span><i>×</i></button>`}).join('')}</div>`:''}
</div>`);const i0=r.indexOf('<div class="tfil rgfil">'),i1=i0<0?-1:r.indexOf('</div>',i0);r=i1<0?P+r:r.slice(0,i1+6)+P+r.slice(i1+6)}
 return r}}
/* barre compacte (son ask 19:05 : le filtre ne doit pas faire descendre le jeu) : ♥ et entonnoir remontés sur la ligne Préflop | Postflop, plus de ligne d'info */
{const t0=rTable;rTable=function(){let h=t0.apply(this,arguments);if(RGmode!=='ranges'||typeof h!=='string'||RGF.open)return h;
 const m=h.match(/<div class="tfil rgfil">([\s\S]*?)<\/div>/);if(!m)return h;h=h.replace(m[0],'');
 const nB=new Set(rgIds().map(id=>id.match(/\d+$/)[0])).size,nf=(RGF.s.length&&RGF.s.length<Object.keys(RGSP).length)||(RGF.b.length&&RGF.b.length<nB),L=rgCibs().length;
 const btn=`<span class="rgtopb"><button class="rgcibb${RGcui.open?' on':''}${L||nf?' plein':''}" data-rgco aria-label="Ranges à travailler">${RGI_COEUR(L>0)}</button></span>`;
 return h.replace(/(<div class="trues tbpf">[\s\S]*?)(<\/div>)/,`$1${btn}$2`)}}
document.addEventListener('click',ev=>{const c=ev.target.closest('[data-rgco]');if(!c)return;ev.stopPropagation();ev.preventDefault();RGcui.open=!RGcui.open;if(RGcui.open&&RGF.open){RGF.open=false}rgR()},true);
RGF.open=false;document.addEventListener('click',ev=>{const t=ev.target.closest('[data-rgtab]');if(!t)return;ev.stopPropagation();ev.preventDefault();RGcui.tab=t.dataset.rgtab;rgR()},true);
document.addEventListener('change',ev=>{const c=ev.target.closest('[data-rgsel]');if(!c)return;if(c.dataset.rgsel==='s'){RGcui.s=c.value;RGcui.b=null}else RGcui.b=c.value;rgR()},true);
/* plus de cœur ni d'étiquette sur la carte (son ask 15/12 00:06 : ça gêne et ça trahit la range) */
document.addEventListener('click',ev=>{const c=ev.target.closest('[data-rgcib],[data-rgcf],[data-rgcs]');if(!c)return;ev.stopPropagation();ev.preventDefault();
 if(c.dataset.rgcf){RGcui.f=RGcui.f===c.dataset.rgcf?null:c.dataset.rgcf;RGcui.s=null}
 else if(c.dataset.rgcs)RGcui.s=RGcui.s===c.dataset.rgcs?null:c.dataset.rgcs;
 else{const id=c.dataset.rgcib;RGM.cib=RGM.cib||{};if(RGM.cib[id])delete RGM.cib[id];else RGM.cib[id]=Date.now();try{localStorage.setItem(RGMK,JSON.stringify(RGM))}catch(e){}try{rgSyncLater()}catch(e){}}
 rgR()},true);
{const st=document.createElement('style');st.textContent=`#app .rgcib{margin:8px 0 2px;padding-top:8px;border-top:1px solid var(--line,rgba(127,127,127,.25))}#app .rgcibt{font-size:12px;font-weight:700;display:flex;align-items:center;gap:5px;margin-bottom:4px}
#app .rgcibv{font-size:11.5px;color:var(--muted);margin:0 0 4px}#app .rgcibn{font-size:10.5px;font-weight:700;color:var(--muted);width:14px;text-align:center;line-height:24px}
#app .rgcibc i{font-style:normal;margin-left:6px;opacity:.6}#app .rgcibs{font-size:10px;font-weight:500;margin-left:6px;opacity:.75}
#app .rgcibk{display:inline-flex;align-items:center;gap:2px;color:#e0577f;font-weight:700}#app .rgcibk svg,#app .tchipf svg{width:11px;height:11px;vertical-align:-1px;margin-right:2px}
#app .rgbb{display:flex;align-items:center;justify-content:center;gap:6px}#app .rgcoeur{background:none;border:0;padding:2px;min-height:0;color:var(--muted);cursor:pointer;line-height:0}
#app .rgcibb{flex:none;display:inline-flex;align-items:center;gap:3px}#app .rgcibb svg{width:13px;height:13px;margin:0}#app .rgfil .tfbtn{flex:none;white-space:nowrap}#app .tfil.rgfil{flex-wrap:nowrap;align-items:center}
#app .rgcibp{display:flex;gap:6px;align-items:center;margin:0 0 6px}#app .rgcibp select{flex:1;min-width:0;font:inherit;font-size:12px;padding:4px 6px;border-radius:99px;border:1px solid var(--line,rgba(127,127,127,.35));background:var(--card);color:var(--ink)}#app .rgcibp select[data-rgsel="b"]{flex:0 0 74px}#app .rgcibp .tchipf{flex:none;display:inline-flex;align-items:center;gap:3px;white-space:nowrap}
#app .rgcibl{display:flex;gap:5px;overflow-x:auto;white-space:nowrap;margin:0 0 8px;padding-bottom:2px;scrollbar-width:none}#app .rgcibl::-webkit-scrollbar{display:none}#app .rgcibl .tchipf{flex:none}
#app .trues.tbpf{display:flex;align-items:center}#app .rgtopb{margin-left:auto;display:flex;gap:6px}#app .rgtopb .tchipf{margin:0;display:inline-flex;align-items:center;gap:3px;padding:4px 9px}#app .rgfob svg{margin:0!important}#app .rgcibp{margin-top:2px}
#app .rgtopb .rgcibb{background:none;border:0;padding:4px 6px;min-height:0;color:var(--muted);line-height:0;cursor:pointer}#app .rgtopb .rgcibb svg{width:18px;height:18px}
#app .rgpan{background:var(--card);border:1px solid var(--line,rgba(127,127,127,.25));border-radius:12px;padding:10px 12px;margin:0 0 10px}#app .rgpanh{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font-size:13px}
#app .rgok{background:var(--accent,#00819c);color:#fff;border:0;border-radius:99px;padding:4px 16px;font-weight:700;min-height:0;font-size:12.5px}#app .rgpan .rgcibl{flex-wrap:wrap;white-space:normal;overflow:visible}
#app .rgpanf{margin-top:6px}#app .rglien{background:none;border:0;padding:0;min-height:0;color:var(--muted);font-size:11.5px;text-decoration:underline;cursor:pointer}
#app .rgtabs{display:flex;gap:4px}#app .rgtabs button{background:none;border:0;border-bottom:2px solid transparent;padding:2px 6px;min-height:0;font-size:13px;font-weight:600;color:var(--muted);border-radius:0}#app .rgtabs button.on{color:var(--ink);border-bottom-color:var(--accent,#00819c)}
#app .rgcibtag{font-size:10.5px;font-weight:700;color:#e0577f;border:1px solid #e0577f;border-radius:99px;padding:1px 7px}`;document.head.appendChild(st)}
/* ===== FÊTE DE L'OBJECTIF DU JOUR (son ask 2026-12-15) : à la 10e session de travail de la journée, la carte de fin montre clairement le bonus : bandeau doré, trophée, 10 points qui se remplissent, compteur du bonus, confettis ===== */
function pcObjFete(bonus){try{const o=document.getElementById('pcfin');if(!o||o.querySelector('.pcobj'))return;const c=o.querySelector('.card')||o;c.classList.add('pcobjc');
 const T='<svg viewBox="0 0 64 64" width="58" height="58"><defs><linearGradient id="pcog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#d99a1e"/></linearGradient></defs><path d="M18 8h28v14a14 14 0 0 1-28 0z" fill="url(#pcog)" stroke="#a8700c" stroke-width="2"/><path d="M18 12H9v4a9 9 0 0 0 10 9M46 12h9v4a9 9 0 0 1-10 9" fill="none" stroke="#d99a1e" stroke-width="3.5" stroke-linecap="round"/><rect x="29" y="35" width="6" height="10" fill="#d99a1e"/><rect x="20" y="45" width="24" height="7" rx="2" fill="url(#pcog)" stroke="#a8700c" stroke-width="2"/><path d="M32 14l2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z" fill="#fff6d6"/></svg>';
 const d=document.createElement('div');d.className='pcobj';
 d.innerHTML=`<div class="pcoray"></div><div class="pcotr">${T}</div><div class="pcot">Objectif du jour atteint</div><div class="pcodots">${Array.from({length:PCOBJ},(_,i)=>`<i style="animation-delay:${.25+i*.12}s"></i>`).join('')}</div><div class="pcos">${PCOBJ} sessions de travail aujourd'hui</div>${bonus?`<div class="pcob"><small>Bonus</small><b>+${mvFmt(bonus)}</b></div>`:''}`;
 c.prepend(d);const b=d.querySelector('.pcob b');if(b){const t0=performance.now()+1500,D=1200,fin=b.textContent;b.textContent='+'+mvFmt(0);const stp=t=>{const k=Math.max(0,Math.min(1,(t-t0)/D)),e=1-Math.pow(1-k,3);b.textContent='+'+mvFmt(Math.round(bonus*e));if(k<1)requestAnimationFrame(stp);else{b.textContent=fin;b.classList.add('mvpop')}};requestAnimationFrame(stp)}
 const f=document.createElement('div');f.className='pcconf';const K=['#f2b84b','#00a2c0','#e0577f','#6ac46a','#ffffff','#f47230'];
 for(let i=0;i<70;i++){const s=document.createElement('i');s.style.left=Math.random()*100+'%';s.style.background=K[i%K.length];s.style.animationDelay=(Math.random()*1.2)+'s';s.style.animationDuration=(2.2+Math.random()*1.6)+'s';s.style.setProperty('--dx',(Math.random()*160-80)+'px');s.style.setProperty('--r',(Math.random()*900-450)+'deg');if(i%3==0)s.style.borderRadius='50%';f.appendChild(s)}
 o.appendChild(f);setTimeout(()=>f.remove(),5200);try{navigator.vibrate&&navigator.vibrate([60,60,60,60,160])}catch(e){}}catch(e){console.warn(e)}}
{const e9=pcEnd;pcEnd=function(){let obj=0,bon=0;try{if(PC){obj=pcJour()===PCOBJ-1;bon=obj?MVGAIN.objectif:0}}catch(e){}const x=e9.apply(this,arguments);if(obj)setTimeout(()=>pcObjFete(bon),80);return x}}
{const st=document.createElement('style');st.textContent=`.pcobjc{position:relative;overflow:hidden}
.pcobj{position:relative;margin:-4px -4px 12px;padding:14px 10px 12px;border-radius:12px;text-align:center;color:#2b1b00;background:linear-gradient(160deg,#fff3c4,#f2c35a 60%,#e0a332);box-shadow:0 0 0 2px #e9b440 inset,0 6px 22px rgba(242,184,75,.45);overflow:hidden;animation:pcoin .5s cubic-bezier(.2,1.4,.4,1)}
@keyframes pcoin{0%{transform:scale(.6);opacity:0}100%{transform:none;opacity:1}}
.pcoray{position:absolute;left:50%;top:40px;width:260px;height:260px;margin:-130px 0 0 -130px;background:repeating-conic-gradient(rgba(255,255,255,.55) 0 10deg,transparent 10deg 24deg);border-radius:50%;-webkit-mask:radial-gradient(circle,#000 20%,transparent 70%);mask:radial-gradient(circle,#000 20%,transparent 70%);animation:pcorot 9s linear infinite;pointer-events:none}
@keyframes pcorot{to{transform:rotate(360deg)}}
.pcotr{position:relative;display:inline-block;animation:pcotrk .9s .15s cubic-bezier(.2,1.6,.4,1) both;filter:drop-shadow(0 3px 4px rgba(120,70,0,.35))}
@keyframes pcotrk{0%{transform:translateY(-30px) scale(.3) rotate(-20deg);opacity:0}100%{transform:none;opacity:1}}
.pcot{position:relative;font-weight:900;font-size:19px;letter-spacing:.2px;margin-top:2px}
.pcodots{position:relative;display:flex;gap:5px;justify-content:center;margin:8px 0 4px}.pcodots i{width:14px;height:14px;border-radius:50%;background:rgba(120,70,0,.18);animation:pcodot .3s ease both}
@keyframes pcodot{0%{transform:scale(.4);background:rgba(120,70,0,.18)}70%{transform:scale(1.3)}100%{transform:none;background:#2f8f5b;box-shadow:0 0 0 2px #fff}}
.pcos{position:relative;font-size:12.5px;font-weight:600;opacity:.85}
.pcob{position:relative;margin:8px auto 0;display:inline-block;padding:5px 16px;border-radius:999px;background:#0f2a43;color:#fff}.pcob small{font-size:11px;opacity:.8;margin-right:6px;text-transform:uppercase;letter-spacing:.5px}.pcob b{color:#f2b84b;font-size:20px;display:inline-block}
.pcconf{position:fixed;inset:0;pointer-events:none;z-index:99999;overflow:hidden}.pcconf i{position:absolute;top:-16px;width:8px;height:12px;border-radius:2px;opacity:0;animation:pcconfk 3s ease-in forwards}
@keyframes pcconfk{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:.9;transform:translate(var(--dx),105vh) rotate(var(--r))}}`;document.head.appendChild(st)}
/* ===== CE QUI CHANGE APRÈS UN ACHAT (son ask 2026-12-15 : « sinon on a l'impression qu'on n'a rien fait ») : après une construction / amélioration, les compteurs du haut (habitants, mise moyenne, recette) défilent de l'ancienne à la nouvelle valeur, brillent, avec un « +X » qui monte, et une pastille « +X par jour » ===== */
let MVevo=null;
function mvEvoVal(){const ST=mvStats(),F=mvFourch(ST);return{e:MVS.e,hab:ST.hab||0,mise:Math.round(ST.moy||0),rec:(F.moy||0)+MVGAIN.parcours,jour:mvJour(F.moy||0)}}
function mvEvoAnim(a,b){const hd=document.querySelector('#mv #mvhud');if(!hd)return;const fmt={hab:f0,mise:mvK,rec:x=>'≈'+mvK(x)},lab={hab:x=>'+'+f0(x),mise:x=>'+'+mvK(x),rec:x=>'+'+mvK(x)};
 for(const k of ['hab','mise','rec']){if(!(b[k]>a[k]))continue;const ch=hd.querySelector(`[data-mvinfo="${k}"]`),em=ch&&ch.querySelector('em');if(!ch)continue;
  ch.classList.remove('mvup');void ch.offsetWidth;ch.classList.add('mvup');
  if(em){const t0=performance.now(),D=900,fin=em.textContent;const stp=t=>{const q=Math.min(1,(t-t0)/D),e=1-Math.pow(1-q,3);em.textContent=fmt[k](Math.round(a[k]+(b[k]-a[k])*e));if(q<1)requestAnimationFrame(stp);else em.textContent=fin};requestAnimationFrame(stp)}
  const f=document.createElement('i');f.className='mvupf';f.textContent=lab[k](b[k]-a[k]);ch.appendChild(f);setTimeout(()=>f.remove(),1800)}
 if(b.jour>a.jour){const m=document.getElementById('mv');let p=m.querySelector('.mvupj');if(p)p.remove();p=document.createElement('div');p.className='mvupj';p.innerHTML=`${MVI.coin}<b>+${mvFmt(b.jour-a.jour)}</b> par jour`;m.appendChild(p);setTimeout(()=>p.remove(),3000)}
 try{navigator.vibrate&&navigator.vibrate(25)}catch(e){}}
{const pE=mvPanel;mvPanel=function(){const x=pE.apply(this,arguments);setTimeout(()=>{try{if(MVVIS||!document.querySelector('#mv #mvhud')){MVevo=null;return}const v=mvEvoVal(),a=MVevo;MVevo=v;
 if(a&&v.e<a.e&&(v.hab>a.hab||v.mise>a.mise||v.rec>a.rec))mvEvoAnim(a,v)}catch(e){}},0);return x}}
{const st=document.createElement('style');st.textContent=`#mvhud .mvj{overflow:visible}#mvhud .mvj.mvup{animation:mvupk 1.1s ease}@keyframes mvupk{0%{transform:scale(1)}25%{transform:scale(1.18);background:rgba(242,184,75,.95);color:#2b1b00}100%{transform:scale(1)}}
.mvupf{position:absolute;left:50%;top:100%;transform:translateX(-50%);font:800 12px system-ui;font-style:normal;color:#4fe08f;text-shadow:0 1px 3px rgba(0,0,0,.8);white-space:nowrap;pointer-events:none;animation:mvupfk 1.8s ease-out forwards}
@keyframes mvupfk{0%{opacity:0;transform:translate(-50%,6px)}20%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-26px)}}
.mvupj{position:absolute;left:50%;top:calc(env(safe-area-inset-top) + 130px);transform:translateX(-50%);z-index:5;display:flex;align-items:center;gap:6px;padding:6px 14px;border-radius:999px;background:rgba(13,22,35,.88);color:#fff;font:600 13px system-ui;box-shadow:0 0 0 1.5px #f2b84b,0 4px 14px rgba(0,0,0,.35);pointer-events:none;animation:mvupjk 3s ease forwards}.mvupj b{color:#f2b84b;font-size:15px}.mvupj svg{width:16px;height:16px}
@keyframes mvupjk{0%{opacity:0;transform:translate(-50%,-8px) scale(.8)}12%{opacity:1;transform:translate(-50%,0) scale(1.08)}20%{transform:translate(-50%,0) scale(1)}80%{opacity:1}100%{opacity:0}}`;document.head.appendChild(st)}
/* ===== PRÉFLOP : JEU « DESCENTE » (son ask 2026-12-15, ex « Ça change ? ») : JEU À PART (bouton à côté de Préflop | Postflop), jamais mélangé au jeu normal ni aux sessions de travail.
   Une main, un spot : il répond à un tapis de départ (20 BB la moitié du temps, sinon plus bas), puis à CHAQUE tapis en dessous jusqu'au minimum du spot.
   Pourquoi : plus de la moitié de ses erreurs = la bonne réponse d'un tapis voisin (confusion entre tableaux proches). Spots et mains choisis surtout là où il confond.
   Correction : une ligne par tapis, puis onglets par tapis (le plus gros affiché d'abord) ; à partir du 2e, seules les mains qui changent en arrivant à ce tapis sont en couleur. ===== */
let RGduoOn=false;try{RGduoOn=localStorage.getItem('quizpoker.rgduo')==='1'}catch(e){}
function rgDuoSet(v){RGduoOn=v;try{localStorage.setItem('quizpoker.rgduo',v?'1':'0')}catch(e){}}
function rgRC(hd){const a=RK13.indexOf(hd[0]),b=RK13.indexOf(hd[1]);if(hd.length==2)return[a,a];return hd[2]=='s'?[a,b]:[b,a]}
const rgDepth=id=>+id.match(/\d+$/)[0];
function rgDepths(b){return rgIds().filter(x=>x.replace(/\d+$/,'')===b).map(rgDepth).sort((x,y)=>y-x)}
function rgVois(id){const b=id.replace(/\d+$/,''),ds=rgDepths(b),i=ds.indexOf(rgDepth(id));return[ds[i-1],ds[i+1]].filter(x=>x!=null).map(x=>b+x)}
function rgActL(id,L){const b=id.replace(/\d+$/,'');return L=='W'?RGFOLD[b]:RGA[b][L]}
// confusions : erreur dont la réponse = l'action d'un tapis voisin (les 2 voisins comptent si les deux collent) → par spot et par main
function rgDuoConf(){const S={},C={};for(const e of RGLOG){if(e.a===e.g||!RG[e.id])continue;const[r,c]=rgRC(e.hd),b=e.id.replace(/\d+$/,'');
 const nbs=e.duo?rgVois(e.id):rgVois(e.id).filter(v=>rgU(b,RG[v][r][c])===e.a);if(!nbs.length)continue;S[b]=(S[b]||0)+(e.duo?.5:1);(C[b]=C[b]||{})[r+','+c]=1}return{S,C}}
let RGduoRep=(()=>{try{return JSON.parse(localStorage.getItem('quizpoker.rgduorep'))||{n:0}}catch(e){return{n:0}}})();
function rgDescMk(){const ids=rgIds().filter(id=>{const b=id.replace(/\d+$/,'');return!RGF.s.length||RGF.s.includes(b)}),bases=[...new Set(ids.map(id=>id.replace(/\d+$/,'')))].filter(b=>rgDepths(b).length>1);if(!bases.length)return null;
 const{S,C}=rgDuoConf(),prevB=RGd&&RGd.duo?RGd.id.replace(/\d+$/,''):'',w=bases.map(b=>(1+3*(S[b]||0))*(b===prevB?.4:1));
 let z=Math.random()*w.reduce((a,x)=>a+x,0),b=bases[0];for(let i=0;i<bases.length;i++){z-=w[i];if(z<=0){b=bases[i];break}}
 /* après une erreur : 3 autres mains sur le MÊME spot (son ask 13:47, images mentales des tableaux) */if(RGduoRep.n>0&&bases.includes(RGduoRep.b)){b=RGduoRep.b;RGduoRep.n--;try{localStorage.setItem('quizpoker.rgduorep',JSON.stringify(RGduoRep))}catch(e){}}
 const ds=rgDepths(b),hi=ds.filter(d=>d<=20&&d!==ds[ds.length-1]),top=hi[0],low=hi.slice(1);const st=ds[0];/* son choix 11:59 : toujours le plus gros tapis du spot, pour une vision complète de la main */
 const ch=ds.filter(d=>d<=st).map(d=>b+d),G=ch.map(id=>RG[id]),cw=[];let t=0;
 for(let r=0;r<13;r++)for(let c=0;c<13;c++){if(G.every(g=>g[r][c]===G[0][r][c]))continue;let x=1;if(C[b]&&C[b][r+','+c])x*=4;if(ch.some(id=>{const it=RGM.it[id+'|'+r+','+c];return it&&it.n>it.ok}))x*=2;if(RGd&&RGd.r===r&&RGd.c===c)x*=.1;cw.push([r,c,x]);t+=x}
 if(!cw.length)return null;z=Math.random()*t;let pk=cw[0];for(const q of cw){z-=q[2];if(z<=0){pk=q;break}}return{id:ch[0],r:pk[0],c:pk[1],duo:{ch,ans:[],v:0}}}
function rgDuoFix(D,d){if(!D.ch){D.ch=[d.id,D.b];D.ans=[D.a1,D.a2].filter(Boolean);D.v=0}return D}
{const d0=rgDeal;rgDeal=function(){const x=d0.apply(this,arguments);try{if(!x||!RG||!RGduoOn||RGmode!=='ranges'||(typeof pcOn==='function'&&pcOn('pre')))return x;return rgDescMk()||x}catch(err){console.warn(err)}return x}}
function rgDuoHtml(){const d=RGd,D=rgDuoFix(d.duo,d),ch=D.ch,base=d.id.replace(/\d+$/,''),[f,s]=RGSP[base],hd=rgHand(d.r,d.c),n=D.ans.length,fin=n>=ch.length;
 const good=ch.map(id=>rgU(base,RG[id][d.r][d.c])),lab=u=>u=='fold'?RGFOLD[base]:(RGU.find(x=>x[0]==u)||[0,u])[1];
 const suit=hd.length==2?['♠','♥']:hd[2]=='s'?['♠','♠']:['♠','♥'];
 const cards=`<div class="rghand"><span class="pc ${suit[0]=='♥'?'rd':''}">${hd[0]}<i>${suit[0]}</i></span><span class="pc ${suit[1]=='♥'?'rd':''}">${hd[1]}<i>${suit[1]}</i></span><b>${hd}</b></div>`;
 const chips=ch.map((id,i)=>`<span class="${i===n&&!fin?'cur':fin?(D.ans[i]==good[i]?'rok':'rko'):i<n?'done':''}">${rgDepth(id)}</span>`).join('<span class="rgduoa">›</span>');
 let h=`<div class="card rgcard${f=='HU'?' hu':''}"><span class="rgtag${f=='HU'?' hu':''}">${f=='HU'?'Heads-up':f}</span><div class="rgspot">${s}</div><div class="rgduob">${chips}<small>BB</small></div>${cards}`;
 if(!fin){h+=`<p class="rgduoq">${n?'Et à':'Ton action à'} <b>${rgDepth(ch[n])} BB</b> ?</p><div class="rgbtn">${RGU.map(([u,l])=>`<button data-rgduo="ans" data-id="${u}" style="background:${RGBC[u]};color:${['lcs','ob','ic','it','oc'].includes(u)?'#fff':'#13202c'}">${lab(u)}</button>`).join('')}</div>${n?`<div class="rgduorz"><button data-rgduo="redo">↺ Recommencer</button></div>`:''}`;return h+`</div>`}
 const rows=ch.map((id,i)=>{const ok=D.ans[i]==good[i];return`<div class="rgduor"><b>${rgDepth(id)} BB</b>${ok?'':`<span class="rgdg">${lab(good[i])}</span>`}<span class="rgdm ${ok?'ok':'ko'}">${lab(D.ans[i])}</span></div>`}).join('');
 const nok=D.ans.filter((a,i)=>a==good[i]).length;
 // ce qui change sur la ligne de la main, tapis par tapis
 const fam=d.r==d.c?{h:-1,t:'p'}:d.c>d.r?{h:d.r,t:'s'}:{h:d.c,t:'o'},cs=rgCells(fam.h,fam.t);let tr='';
 for(let k=1;k<ch.length;k++){const A=RG[ch[k-1]],B=RG[ch[k]],runs=[];let i=0;
  while(i<cs.length){const[r,c]=cs[i];if(A[r][c]===B[r][c]){i++;continue}let j=i;while(j+1<cs.length&&A[cs[j+1][0]][cs[j+1][1]]===A[r][c]&&B[cs[j+1][0]][cs[j+1][1]]===B[r][c])j++;
   const a=rgHand(...cs[i]),b2=rgHand(...cs[j]);runs.push(`<li><b>${i==j?a:a+' → '+b2}</b> : ${rgActL(ch[k-1],A[r][c])} <span class="rgduoa">→</span> ${rgActL(ch[k],B[r][c])}</li>`);i=j+1}
  tr+=`<div class="rgduoh">${rgDepth(ch[k-1])} → ${rgDepth(ch[k])} BB</div>${runs.length?`<ul>${runs.join('')}</ul>`:`<p class="muted" style="margin:0 0 6px;font-size:13px">Rien ne change sur cette ligne.</p>`}`}
 const v=Math.min(D.v||0,ch.length-1),G=RG[ch[v]],P=v?RG[ch[v-1]]:null;let nch=0,cells='';
 for(let r=0;r<13;r++)for(let x=0;x<13;x++){const l=G[r][x],fo=l=='W',chg=P&&P[r][x]!==l,me=r==d.r&&x==d.c;if(chg)nch++;
  cells+=`<div class="rgx on${fo?' f':''}${me?' me':''}"${fo?'':` style="background:${RGCOL[l]};color:${'NBZP'.includes(l)?'#fff':'#13202c'}"`}>${rgHand(r,x)}</div>`}
 const used=G.join('');const leg=Object.entries(RGA[base]).filter(([l])=>used.includes(l)).map(([l,nm])=>`<span><i class="rgsw" style="background:${RGCOL[l]}"></i>${nm}</span>`).join('')+(used.includes('W')?`<span><i class="rgsw" style="background:#fff"></i>${RGFOLD[base]}</span>`:'');
 h+=`<div class="rgduores">${rows}<div class="rgduoc"><b>${nok} / ${ch.length}</b> tapis justes</div></div>
  <button class="rgbig" data-rgduo="next">Main suivante</button>

  <div class="rgduotabs">${ch.map((id,i)=>`<button data-rgduo="v" data-id="${i}" class="${i==v?'on':''}">${rgDepth(id)} BB</button>`).join('')}</div>
  <div class="rggrid">${cells}</div><div class="rgleg">${leg}</div><p class="muted" style="font-size:12px;margin:6px 0 0">Ta main est entourée. Touche un tapis pour voir sa range.</p>`;
 return h+`</div>`}
{const r0=rRangesHand;rRangesHand=function(){const h=r0.apply(this,arguments);try{if(RGd&&RGd.duo&&RG){rgDuoFix(RGd.duo,RGd);/* donne d'une ancienne version qui ne part pas du plus gros tapis : refaite si pas commencée (son retour 12:13) */if(!RGd.duo.ans.length&&rgDepth(RGd.duo.ch[0])!==rgDepths(RGd.id.replace(/\d+$/,''))[0]&&RGduoOn){const y=rgDescMk();if(y){RGd=y;setTimeout(rgCurSave,0);return r0.apply(this,arguments).replace(/<div class="card rgcard[\s\S]*$/,'')+rgDuoHtml()}}if(RGd.duo.ch.every(id=>RG[id])){const i=h.indexOf('<div class="card rgcard');if(i>=0)return h.slice(0,i)+rgDuoHtml()}}}catch(e){console.warn(e)}return h}}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-rgduo]');if(!b||!RGd||!RGd.duo)return;const a=b.dataset.rgduo,id=b.dataset.id,D=rgDuoFix(RGd.duo,RGd),base=RGd.id.replace(/\d+$/,'');
 if(a==='ans'){if(D.ans.length>=D.ch.length)return;D.ans.push(id);if(D.ans.length<D.ch.length){rgR();return}const keep=RGd;
  D.ch.forEach((sid,i)=>{const ans=D.ans[i],g=rgU(base,RG[sid][keep.r][keep.c]),ok=ans===g;RGd={id:sid,r:keep.r,c:keep.c};
   RGev={t:Date.now(),id:sid,hd:rgHand(keep.r,keep.c),a:ans,g,dt:null,duo:1,self:ok?2:0};try{rgRecord(ok?1:0);if(ok)rgLineOk(RGd,1);else rgLineErr(RGd)}catch(e){console.warn(e)}rgLog()});
  RGd=keep;D.v=0;try{localStorage.setItem(RGMK,JSON.stringify(RGM))}catch(e){}/* flamme Descente : 1 victoire = toute la série juste (son ask 13:40) */try{if(!(PC&&PC.step&&PC.step!=='fin'))flAdd('duo',D.ch.every((sid,i)=>D.ans[i]===rgU(base,RG[sid][keep.r][keep.c])))}catch(e){}try{if(!D.ch.every((sid,i)=>D.ans[i]===rgU(base,RG[sid][keep.r][keep.c]))){RGduoRep={b:base,n:3};localStorage.setItem('quizpoker.rgduorep',JSON.stringify(RGduoRep))}}catch(e){}rgR()}
 else if(a==='redo'){if(D.ans.length<D.ch.length){D.ans=[];try{rgCurSave()}catch(e){}rgR()}} // son ask 13:28 : rien n'est enregistré avant la fin, donc aucune pénalité
 else if(a==='v'){D.v=+id;rgR()}
 else if(a==='next'){RGd=rgDeal();RGans=null;rgR();scrollTo(0,0)}});
{const r1=rTable;rTable=function(){let h=r1.apply(this,arguments);if(typeof h!=='string')return h;try{if(PC&&PC.step&&PC.step!=='fin')return h}catch(e){}
 const on=RGduoOn&&RGmode==='ranges';h=h.replace(/(<button class="true)( on)?(" data-pf="Préflop">)/,(m,a,o,c)=>a+(RGmode==='ranges'&&!on?' on':'')+c)
  .replace('data-pf="Postflop">Postflop</button>',`data-pf="Postflop">Postflop</button><button class="true${on?' on':''}" data-rgduom>Descente</button>`);return h}}
document.addEventListener('click',ev=>{const m=ev.target.closest('[data-rgduom]'),f=ev.target.closest('[data-pf]');if(!m&&!f)return;
 if(m){ev.stopPropagation();ev.preventDefault();if(RGduoOn&&RGmode==='ranges')return;rgDuoSet(true);RGmode='ranges';TBlast='ranges';try{localStorage.setItem('quizpoker.tbmode','ranges')}catch(e){}RGd=rgDeal();RGans=null;rgR();scrollTo(0,0);return}
 if(RGduoOn){rgDuoSet(false);if(RGd&&RGd.duo){RGd=rgDeal();RGans=null}setTimeout(rgR,0)}},true);
{const st=document.createElement('style');st.textContent=`.rgduob{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px;margin:6px 0 2px;font-weight:800;font-size:15px}.rgduob span{padding:3px 8px;border-radius:8px;opacity:.45}.rgduob span.done{opacity:.85}.rgduob span.cur{opacity:1;background:var(--accent,#00819c);color:#fff}.rgduob .rgduoa{opacity:.4;padding:0}.rgduob i{font-style:normal}.rgduob i.ok{color:var(--ok,#2f8f5b)}.rgduob i.ko{color:var(--ko,#c23f37)}.rgduob small{opacity:.5;font-size:12px;margin-left:2px}
.rgduoq{text-align:center;margin:8px 0 4px;font-size:14px}
.rgduores{margin:10px 0 8px;border:1px solid var(--line);border-radius:10px;overflow:hidden}.rgduor{display:flex;gap:10px;align-items:baseline;padding:6px 10px;font-size:14px}.rgduor b{min-width:48px}.rgduor.ok span{color:var(--ok,#2f8f5b);font-weight:700}.rgduor.ko span{color:var(--ko,#c23f37);font-weight:700}.rgduor small{font-weight:500;color:var(--muted)}.rgduor+.rgduor{border-top:1px solid var(--line)}
.rgduoc{padding:7px 10px;border-top:1px solid var(--line);background:color-mix(in srgb,#f2b84b 14%,transparent);font-size:14px}.rgduoa{color:var(--muted)}
.rgduol{margin:12px 0 4px}.rgduoh{font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin:6px 0 2px}.rgduol ul{margin:0 0 4px;padding-left:18px;font-size:14px}.rgduol li{margin:2px 0}
.rgduotabs{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}.rgduotabs button{border:1px solid var(--line);background:transparent;color:var(--ink);border-radius:999px;padding:5px 12px;font:inherit;font-weight:700;font-size:13px}.rgduotabs button.on{background:var(--ink);color:var(--bg,#fff)}
.rgduor .rgdm{font-weight:700}.rgduor .rgdm.ok{color:var(--ok,#2f8f5b)}.rgduor .rgdm.ko{color:var(--ko,#c23f37);text-decoration:line-through;text-decoration-thickness:2px}.rgduor .rgdg{color:var(--ok,#2f8f5b);font-weight:700}.rgduob span.rok{opacity:1;color:var(--ok,#2f8f5b)}.rgduob span.rko{opacity:1;color:var(--ko,#c23f37)}.rgx.chg.chg{box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 3.5px #0f2a43;z-index:1}.rgduoc .rgx{display:inline-block}`;document.head.appendChild(st)}
/* ===== PRÉFLOP À LA TABLE (son ask 2026-12-15 11:47) : même moteur de donnes que le jeu de ranges (spots, frontières, erreurs, révisions, filtres, ♥),
   mais présenté comme le post-flop : une table, ses cartes, les blindes et les limps devant les joueurs. Il enchaîne : bonne réponse = petit son + coche, donne suivante tout de suite ;
   erreur = la range s'affiche dessous comme dans le jeu de ranges. Facile = seulement les actions de la range du spot ; Difficile = les 13 boutons.
   Noms (son idée) : l'ancien jeu s'appelle « Ranges », celui-ci « Préflop » (harmonisé avec « Postflop »). ===== */
let RGtpOn=false,RGtpNiv=0,RGtpLock=0;try{RGtpOn=localStorage.getItem('quizpoker.rgtp')==='1';RGtpNiv=+(localStorage.getItem('quizpoker.rgtpniv')||0)}catch(e){}
function rgTpSet(v){RGtpOn=v;try{localStorage.setItem('quizpoker.rgtp',v?'1':'0')}catch(e){}}
let RGsnd=null;function rgDing(){/* son doux (son retour 11:57 : l'ancien bip pas agréable) : petite note « pluck » feutrée + quinte légère */try{const C=RGsnd=RGsnd||new (window.AudioContext||window.webkitAudioContext)(),t=C.currentTime,lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;lp.connect(C.destination);[[783.99,0,.09],[1174.66,.055,.06]].forEach(([f,d,v])=>{const o=C.createOscillator(),g=C.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(v,t+d+.006);g.gain.exponentialRampToValueAtTime(.0005,t+d+.22);o.connect(g).connect(lp);o.start(t+d);o.stop(t+d+.25)})}catch(e){}}
const RGTP_SC={btn:{h:'BTN',f:[],l:[]},sbbb:{h:'SB',f:['BTN'],l:[]},sblimp:{h:'SB',f:[],l:['BTN']},bbbtn:{h:'BB',f:['SB'],l:['BTN']},bbsb:{h:'BB',f:['BTN'],l:['SB']},husb:{h:'SB',f:[],l:[],hu:1},hubb:{h:'BB',f:[],l:['SB'],hu:1}};
function rgTpTable(d){const base=d.id.replace(/\d+$/,''),S=RGTP_SC[base],D=rgDepth(d.id),hd=rgHand(d.r,d.c),su=['s','h','d','c'],k=(d.r*7+d.c)%4;
 const c1=hd[0]+su[k],c2=hd[1]+(hd.length==2||hd[2]=='o'?su[(k+1+(d.r+d.c)%3)%4]:su[k]);
 const P=S.hu?['SB','BB']:TB_POS,bet={SB:.5,BB:1,BTN:0};S.l.forEach(p=>bet[p]=1);const pot=P.reduce((t,p)=>t+bet[p],0);
 const seat=(p,where)=>{const me=p===S.h,fo=S.f.includes(p),lp=S.l.includes(p),b=bet[p];
  const cards=me?`<div class="tcs hero">${tbCard(c1,'big')}${tbCard(c2,'big')}</div>`:fo?'':`<div class="tcs">${tbBack()}${tbBack()}</div>`;
  const tag=lp?`<span class="tact bt">Limp</span>`:fo?`<span class="tact fd">Couché</span>`:'';
  return`<div class="tseat ${where}${fo?' out':''}${me?' me':''}">${cards}<div class="tpl"><span class="tav">${p}</span>${(p==='BTN'||(S.hu&&p==='SB'))?'<span class="tdl">D</span>':''}<span class="tinf"><b>${me?'Toi':'Vilain'}</b><small>${tbFmt(D-b)} BB</small></span></div><div class="tactrow">${tag}${!me&&b?`<div class="tbet"><span class="tchip"></span>${tbFmt(b)} BB</div>`:''}</div></div>`};
 let seats;if(S.hu){const o=P.find(p=>p!==S.h);seats=seat(o,'st')+seat(S.h,'sb0')}else{const i=TB_POS.indexOf(S.h);seats=seat(TB_POS[(i+1)%3],'sl')+seat(TB_POS[(i+2)%3],'sr')+seat(S.h,'sb0')}
 const myb=bet[S.h]?`<div class="tbet sb0"><span class="tchip"></span>${tbFmt(bet[S.h])} BB</div>`:'';
 return`<div class="ttab rgtpt"><div class="trail"><div class="tfelt"><div class="tpot">${S.hu?'Heads-up':'3-way'} · Pot <b>${tbFmt(pot)} BB</b><span class="teff">Eff. ${D} BB</span></div></div></div>${seats}${myb}</div>`}
function rgTpHtml(orig){const d=RGd,base=d.id.replace(/\d+$/,''),g=RG[d.id],good=rgU(base,g[d.r][d.c]),used=new Set(g.join('').split('').map(L=>rgU(base,L)));
 const lab=u=>u=='fold'?RGFOLD[base]:(RGU.find(x=>x[0]==u)||[0,u])[1],L=RGtpNiv?RGU:RGU.filter(([u])=>used.has(u)),A=RGans;
 let h=`<div class="card rgcard rgtpc${RGSP[base][0]=='HU'?' hu':''}"><div class="rgtph"><span class="rgspot"><em class="rgtpf">${RGSP[base][0]=='HU'?'HU':'3W'}</em> ${RGSP[base][1]}</span><button class="rgtpniv" data-rgtp="niv">${RGtpNiv?'Difficile':'Facile'}</button></div>${rgTpTable(d)}
  <div class="rgbtn">${L.map(([u])=>`<button data-rgtp="ans" data-id="${u}" class="${A?(u==good?'good':u==A?'bad':'dim'):''}"${A&&u!=good&&u!=A?' hidden':''}${A?' disabled':''} style="background:${RGBC[u]};color:${['lcs','ob','ic','it','oc'].includes(u)?'#fff':'#13202c'}">${lab(u)}${A&&u==good?' ✓':A&&u==A?' ✗':''}</button>`).join('')}</div>`;
 if(A){const i=orig.indexOf('<div class="rgres');if(i>=0){let t=orig.slice(i);t=t.replace(/<\/div>\s*$/,'');h+=t}}
 return h+`</div>`}
{const r0=rRangesHand;rRangesHand=function(){const h=r0.apply(this,arguments);try{if(RGtpOn&&!RGduoOn&&RGd&&!RGd.duo&&RG&&!(typeof pcOn==='function'&&pcOn('pre'))){const i=h.indexOf('<div class="card rgcard');if(i>=0)return h.slice(0,i)+rgTpHtml(h.slice(i))}}catch(e){console.warn(e)}return h}}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-rgtp]');if(!b||!RGd)return;const a=b.dataset.rgtp;
 if(a==='niv'){RGtpNiv=RGtpNiv?0:1;try{localStorage.setItem('quizpoker.rgtpniv',RGtpNiv)}catch(e){}rgR();return}
 if(a!=='ans'||RGans||Date.now()<RGtpLock)return;const id=b.dataset.id,d=RGd,base=d.id.replace(/\d+$/,''),gd=rgU(base,RG[d.id][d.r][d.c]);
 RGev={t:Date.now(),id:d.id,hd:rgHand(d.r,d.c),a:id,g:gd,dt:RGt0?Date.now()-RGt0:null,tp:1};RGev.tainted=rgTainted(d);RGev.ligne=rgLineKey(d);
 if(id!==gd){RGans=id;rgRecord(0);rgLineErr(d);rgLog();rgR();return}
 RGev.self=2;const q=rgQ(1);RGev.q=q;rgRecord(q);rgLineOk(d,q);rgLog();try{localStorage.setItem(RGMK,JSON.stringify(RGM))}catch(e){}
 rgDing();RGtpLock=Date.now()+700;const t=document.querySelector('.rgtpt');if(t){t.classList.add('okg');const w=document.createElement('div');w.className='twin';w.innerHTML=`<span class="twc">✓</span><b>${(id=='fold'?RGFOLD[base]:(RGU.find(x=>x[0]==id)||[0,id])[1])}</b>`;t.appendChild(w)}b.classList.add('good');
 setTimeout(()=>{RGd=rgDeal();RGans=null;rgR()},550)});
// menu : Ranges (ancien Préflop) | Préflop (table) | Postflop | Descente
{const r1=rTable;rTable=function(){let h=r1.apply(this,arguments);if(typeof h!=='string')return h;try{if(PC&&PC.step&&PC.step!=='fin')return h}catch(e){}
 const on=RGtpOn&&!RGduoOn&&RGmode==='ranges';
 /* ordre (son ask 12:02) : Préflop | Postflop | Ranges | Descente */let rb='';h=h.replace(/<button class="true( on)?" data-pf="Préflop">Préflop<\/button>/,(m,o)=>{rb=`<button class="true${o&&!on?' on':''}" data-pf="Préflop">Ranges</button>`;return`<button class="true${on?' on':''}" data-rgtpm>Préflop</button>`});if(rb)h=h.replace(/(data-pf="Postflop">Postflop<\/button>)/,'$1'+rb);return h}}
document.addEventListener('click',ev=>{const m=ev.target.closest('[data-rgtpm]');if(m){ev.stopPropagation();ev.preventDefault();if(RGtpOn&&!RGduoOn&&RGmode==='ranges')return;
  if(RGduoOn){rgDuoSet(false);if(RGd&&RGd.duo){RGd=null}}rgTpSet(true);RGmode='ranges';TBlast='ranges';try{localStorage.setItem('quizpoker.tbmode','ranges')}catch(e){}if(!RGd||RGmen||RGans||RGd.duo){RGd=rgDeal();RGans=null;RGmen=null}rgR();scrollTo(0,0);return}
 if(ev.target.closest('[data-pf],[data-rgduom]')&&RGtpOn){rgTpSet(false);if(RGans&&RGd&&!RGd.duo){RGd=rgDeal();RGans=null}setTimeout(rgR,0)}},true);
{const st=document.createElement('style');st.textContent=`.tseat.st{left:50%;top:0;transform:translateX(-50%)}
.rgtpc{padding-top:10px}.rgtph{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px}.rgtph .rgspot{font-size:15px;font-weight:800}
.rgtpniv{border:1px solid var(--line);background:transparent;color:var(--ink);border-radius:999px;padding:3px 12px;font:inherit;font-size:12px;font-weight:700}
.rgtpt .tfelt{justify-content:center;padding-bottom:0}.rgtpt .tbet.sb0{left:22%;bottom:14%}
.rgtpok{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%) scale(.4);width:64px;height:64px;border-radius:50%;background:#2f8f5b;color:#fff;font-size:38px;font-weight:900;display:grid;place-items:center;opacity:0;pointer-events:none;z-index:9}
.rgtpt.okg .trail{box-shadow:0 0 0 3px var(--ok),0 0 18px rgba(46,139,87,.45)}@keyframes rgtpokk{0%{opacity:0;transform:translate(-50%,-50%) scale(.4)}40%{opacity:1;transform:translate(-50%,-50%) scale(1.1)}100%{opacity:1;transform:translate(-50%,-50%) scale(1)}}
#app .trues.tbpf .true{padding-left:10px;padding-right:10px}`;document.head.appendChild(st)}
/* ===== MAINS À PROBLÈME (son ok 2026-12-15 11:55) : une main ratée sur PLUSIEURS tapis d'un même spot (dans n'importe quel jeu : Ranges, Préflop, Descente)
   = main à problème du spot. ~15 % des donnes normales de ce spot la reposent au tapis tiré (jamais 2 fois de suite la même, pas sur une main ratée qui revient). ===== */
function rgProb(b){const now=Date.now(),M={};for(const e of RGLOG){if(e.a===e.g&&e.self!==0)continue;if(now-e.t>30*864e5)continue;const bb=e.id.replace(/\d+$/,'');if(bb!==b)continue;(M[e.hd]=M[e.hd]||new Set()).add(e.id)}
 return Object.entries(M).filter(([h,s])=>s.size>=2).map(([h,s])=>[h,s.size])}
let RGprobLast='';
{const d0=rgDeal;rgDeal=function(){const x=d0.apply(this,arguments);try{if(!x||x.duo||!RG||Math.random()>=.15)return x;if(RGq.some(q=>q.id===x.id&&q.r===x.r&&q.c===x.c))return x;
 const b=x.id.replace(/\d+$/,''),P=rgProb(b).filter(([h])=>!(RGd&&rgHand(RGd.r,RGd.c)===h));if(!P.length)return x;let t=P.reduce((a,p)=>a+p[1],0),z=Math.random()*t,h=P[0][0];for(const[hh,w]of P){z-=w;if(z<=0){h=hh;break}}
 RGprobLast=h;const[r,c]=rgRC(h);return{id:x.id,r,c}}catch(e){console.warn(e)}return x}}
/* ===== MENU MODERNE (son ask 2026-12-15 12:01 : icônes « old school ») : icônes au trait fin arrondi, onglet actif = pastille dorée derrière l'icône (plus de soulignement), libellé plus net ===== */
(function(){const I={today:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" class="nvf"/>',
 table:'<rect x="3.5" y="5" width="10" height="14" rx="2.2" transform="rotate(-10 8.5 12)"/><rect x="10.5" y="5" width="10" height="14" rx="2.2" transform="rotate(8 15.5 12)" class="nvb"/><path d="M15.6 10.2l1.4 2.1-1.4 2.1-1.4-2.1z" class="nvf"/>',
 stats:'<rect x="4" y="12" width="3.6" height="8" rx="1.3"/><rect x="10.2" y="7" width="3.6" height="13" rx="1.3"/><rect x="16.4" y="3.5" width="3.6" height="16.5" rx="1.3"/>',
 list:'<path d="M12 6.5C10.2 5 7.6 4.5 4 4.8v13.4c3.6-.3 6.2.2 8 1.8 1.8-1.6 4.4-2.1 8-1.8V4.8c-3.6-.3-6.2.2-8 1.7z"/><path d="M12 6.5V20"/>'};
 function go(){const nav=document.querySelector('header nav');if(!nav)return false;nav.querySelectorAll('button').forEach(b=>{if(b.dataset.rgnav||b.dataset.mvnav||b.querySelector('.nvi'))return;const k=b.dataset.tab;if(!I[k])return;
  const sv=b.querySelector('svg');const sp=document.createElement('span');sp.className='nvi';sp.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;if(sv)sv.replaceWith(sp);else b.prepend(sp)});return true}
 if(!go())addEventListener('DOMContentLoaded',go);setTimeout(go,500);
 const st=document.createElement('style');st.textContent=`header nav button{border-bottom:0!important;opacity:.72!important;gap:3px!important;font-weight:600;letter-spacing:.01em;transition:opacity .15s}
header nav button .nvi{display:grid;place-items:center;width:44px;height:26px;border-radius:999px;transition:background .2s}
header nav button .nvi svg{width:19px!important;height:19px!important;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
header nav button .nvi .nvf{fill:currentColor;stroke:none}header nav button .nvi .nvb{fill:var(--felt,#0f2a43)}
header nav button.on{opacity:1!important;font-weight:700}header nav button.on .nvi{background:color-mix(in srgb,var(--gold,#1aa0bf) 22%,transparent)}header nav button.on .nvi svg{stroke:var(--gold,#f2b84b)}header nav button.on .nvi .nvf{fill:var(--gold,#f2b84b)}
@media (min-width:600px){header nav button .nvi{width:30px;height:26px}}`;document.head.appendChild(st)})();
/* ===== ANTI-FATIGUE (son ask 2026-12-15 12:35 : saturé après 5-10 min, mélanger les spots + mains dures épuise) =====
   1) Parcours : UN seul spot préflop (le plus faible, choisi au 1er bloc) et UN seul spot post-flop pour toute l'étape.
   2) ~80 % de mains faciles / 20 % dures : un tirage « frais » sur une main frontière non maîtrisée est remplacé 4 fois sur 5 par une main facile du même spot
      (les mains ratées qui reviennent, les révisions dues, les lignes à revérifier, les mains à problème et les ranges ciblées ne sont jamais remplacées).
   3) Jeu libre : après ~10 min de jeu, sur une série de 3 bonnes réponses, une carte propose une pause (1 fois par séance ; « Continuer » = re-proposé 10 min plus tard). */
{const p0=rgPool;rgPool=function(){const p=p0.apply(this,arguments);try{if(pcOn('pre')){if(PC.faible&&p.includes(PC.faible))return[PC.faible];if(p.length===1&&!PC.faible){PC.faible=p[0];pcSave()}}}catch(e){}return p}}
let RGfac={n:0,f:0};
function rgDur(id,r,c){const g=RG[id];if(!g||!rgFront(g,r,c))return false;const it=RGM.it[id+'|'+r+','+c];return!(it&&it.b>=3)}
{const d0=rgDeal;rgDeal=function(){const q0=RGq.slice(),now=Date.now(),ln=JSON.stringify(RGM.ln||{});RGprobLast='';const x=d0.apply(this,arguments);
 try{if(!x||x.duo||!RG||!RG[x.id])return x;const k=x.id+'|'+x.r+','+x.c,it=RGM.it[k];
  const garde=RGprobLast||q0.some(q=>q.id===x.id&&q.r===x.r&&q.c===x.c)||(it&&it.d<=now)||JSON.stringify(RGM.ln||{})!==ln||(RGM.cib&&RGM.cib[x.id]);
  if(garde||!rgDur(x.id,x.r,x.c)||Math.random()>=(window.RGfacP==null?.8:window.RGfacP)){RGfac.n++;if(!rgDur(x.id,x.r,x.c))RGfac.f++;return x}
  const g=RG[x.id],c=[];let t=0;for(let r=0;r<13;r++)for(let k2=0;k2<13;k2++){if(rgDur(x.id,r,k2)||(RGd&&RGd.id===x.id&&RGd.r===r&&RGd.c===k2))continue;
   const i2=RGM.it[x.id+'|'+r+','+k2];let w=rgFront(g,r,k2)?1.5:g[r][k2]==='W'?.3:1;if(i2&&i2.d>now)w*=.4;c.push([r,k2,w]);t+=w}
  let z=Math.random()*t;for(const[r,k2,w]of c){z-=w;if(z<=0){RGfac.n++;RGfac.f++;return{id:x.id,r,c:k2}}}}catch(e){console.warn(e)}return x}}
/* post-flop du parcours : un seul spot (le plus faible, pondéré) et sa rue */
function pcTbSpot(){const sp=TBR.spots.filter(s=>['Flop','Turn'].includes(s.rue||'Flop')&&tbRuesDispo().includes(s.rue||'Flop'));if(!sp.length)return null;
 if(PC.tbSpot&&sp.some(s=>s.id===PC.tbSpot))return sp.find(s=>s.id===PC.tbSpot);const id=tbPickW(sp.map(s=>s.id));PC.tbSpot=id;return sp.find(s=>s.id===id)}
/* post-flop du parcours (son ask 15/12) : FOCUS d'une rue (Flop ou Turn, en alternance d'un parcours à l'autre), 2 spots de cette rue mélangés :
   un qu'il maîtrise mal + un qu'il maîtrise bien (jamais 2 très durs). Gardé dans PC.tbFocus pour la reprise. */
function pcTbFocus(){if(PC.tbFocus)return PC.tbFocus;const dispo=tbRuesDispo(),R=['Flop','Turn','River'].filter(r=>dispo.includes(r)&&TBR.spots.some(s=>(s.rue||'Flop')===r));if(!R.length)return null;
 let last='';try{last=localStorage.getItem('quizpoker.pcrue')||''}catch(e){}const rue=R[(R.indexOf(last)+1)%R.length];try{localStorage.setItem('quizpoker.pcrue',rue)}catch(e){}
 const st=TB.st||{},fa=id=>{const x=st[id]||{ok:0,ko:0},n=x.ok+x.ko;return 1-(x.ok+1)/(n+2)}; // faiblesse 0..1 (inconnu = 0,5)
 const sp=TBR.spots.filter(s=>(s.rue||'Flop')===rue).map(s=>s.id).sort((a,b)=>fa(b)-fa(a)+(Math.random()-.5)*.08);
 const dur=sp[0],fac=sp.length>1?sp[sp.length-1]:null;PC.tbFocus={rue,ids:fac?[dur,fac]:[dur]};pcSave();return PC.tbFocus}
{const w0=tbPickW;tbPickW=function(ids){try{if(pcOn('table')&&PC.tbFocus&&ids&&ids.length>1&&ids.every(i=>PC.tbFocus.ids.includes(i))){const h=PC.tbH=PC.tbH||[],n=i=>h.filter(x=>x===i).length,m=Math.min(...ids.map(n)),c=ids.filter(i=>n(i)===m),id=c[Math.floor(Math.random()*c.length)];h.push(id);return id}}catch(e){}return w0.apply(this,arguments)}} // parcours : les 2 spots à parts égales
/* pause proposée en jeu libre */
const FPK='quizpoker.fpause';let FP=(()=>{try{return JSON.parse(localStorage.getItem(FPK))||{}}catch(e){return{}}})();
function fpRep(ok){try{if(PC&&PC.step&&PC.step!=='fin')return;const now=Date.now();if(!FP.t0||now-(FP.last||0)>10*60e3){FP={t0:now,last:now,s:0,prop:now+10*60e3}}
 FP.last=now;FP.s=ok?(FP.s||0)+1:0;localStorage.setItem(FPK,JSON.stringify(FP));if(ok&&FP.s>=3&&now>=FP.prop)fpShow()}catch(e){}}
function fpShow(){return;/* carte pause retirée (son 16/12 12:35 « je comprends rien », redondante avec les défis) */if(document.getElementById('fpause'))return;FP.prop=Date.now()+10*60e3;localStorage.setItem(FPK,JSON.stringify(FP));const m=Math.max(1,Math.round((Date.now()-FP.t0)/60e3));
 const d=document.createElement('div');d.id='fpause';d.innerHTML=`<div class="fpt"><b>${m} min, et tu finis sur une série de ${FP.s} ✓</b><span>Bon moment pour une pause : ton cerveau range ce que tu viens d'apprendre pendant que tu souffles.</span></div><div class="fpb"><button data-fp="p">Pause</button><button data-fp="c">Continuer</button></div>`;
 document.body.appendChild(d);d.addEventListener('click',e=>{const b=e.target.closest('[data-fp]');if(!b)return;e.stopPropagation();d.remove();if(b.dataset.fp==='p'){FP.t0=0;localStorage.setItem(FPK,JSON.stringify(FP));pcNav('[data-tab="today"]')}})}
{const r0=rgRecord;rgRecord=function(q){const x=r0.apply(this,arguments);try{const e=RGev;fpRep(!!(e&&e.a===e.g&&q>0))}catch(e){}return x}}
{const j0=tbJour;tbJour=function(rue,ok){const x=j0.apply(this,arguments);fpRep(!!ok);return x}}
(function(){const s=document.createElement('style');s.textContent=`#fpause{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:60;width:min(440px,calc(100% - 24px));display:flex;gap:10px;align-items:center;padding:11px 12px;border-radius:16px;background:var(--card,#fff);color:var(--ink,#0f2a43);box-shadow:0 8px 28px rgba(0,0,0,.28);border:1px solid color-mix(in srgb,var(--ok,#2a9d6a) 45%,transparent);animation:fpin .25s ease-out}
#fpause .fpt{flex:1;display:flex;flex-direction:column;gap:3px;font-size:12.5px;line-height:1.3}#fpause .fpt span{opacity:.75;font-size:11.5px}
#fpause .fpb{display:flex;flex-direction:column;gap:6px}#fpause button{border:0;border-radius:99px;padding:7px 14px;font:600 12.5px inherit;font-family:inherit;cursor:pointer}
#fpause [data-fp=p]{background:var(--ok,#2a9d6a);color:#fff}#fpause [data-fp=c]{background:transparent;color:inherit;opacity:.7}
@keyframes fpin{from{opacity:0;transform:translate(-50%,16px)}to{opacity:1;transform:translate(-50%,0)}}`;document.head.appendChild(s)})();
/* ===== « À RETENIR » SUPPRIMÉ (son ask 15/12 16:41 : « ça m'embrouille plus qu'autre chose ») : plus d'encadré au-dessus de la grille ; seul son texte reste sous la grille. ===== */
(function(){const s=document.createElement('style');s.textContent=`.rgtapm{margin:9px 0 2px;padding:7px 10px 6px;border-radius:12px;background:color-mix(in srgb,var(--gold,#f2b84b) 16%,var(--card,#fff));border:1px dashed color-mix(in srgb,var(--gold,#f2b84b) 70%,transparent);font-size:13px;line-height:1.3;text-align:left;color:var(--ink,#13202c)}.rgtapm .rgth{font-size:11px;font-weight:700;letter-spacing:.02em;opacity:.75;margin-bottom:4px}.rgtapm .rgtl{display:flex;justify-content:space-between;gap:10px;padding:3px 6px;border-radius:7px}.rgtapm .rgtl span{font-variant-numeric:tabular-nums;opacity:.85}.rgtapm .rgtl.ici{background:color-mix(in srgb,var(--ok,#2a9d6a) 18%,transparent)}`;document.head.appendChild(s)})();
/* ===== OBJECTIF DE SÉRIE (son idée 2026-12-15 13:25) : toucher la flamme (jeu libre) → fenêtre pour fixer un objectif de victoires d'affilée (2, 10, 50…),
   un par jeu, gardé sans limite de temps (la série en cours aussi). Objectif atteint → fête plein écran (tag façon graffiti + confettis), il peut s'arrêter là. ===== */
function flObjOpen(){const k=flGame(),f=FL[k];document.getElementById('flobm')?.remove();const m=document.createElement('div');m.id='flobm';
 m.innerHTML=`<div class="flobc" role="dialog" aria-label="Objectif de série"><div class="flobt">Objectif de série · ${FLN[k]}</div>
  <p>Combien de bonnes réponses d'affilée vises-tu ? Quand tu y arrives, c'est la fête… et tu peux t'arrêter.</p>
  <div class="flobi"><input type="number" inputmode="numeric" min="1" max="999" value="${f.obj||''}" placeholder="ex. 10"><button data-flob="ok">Valider</button></div>
  <div class="flobq">${[3,5,10,20,50].map(n=>`<button data-flob="n" data-n="${n}">${n}</button>`).join('')}</div>
  <div class="flobs">Série en cours : <b>${f.c}</b> · Record : <b>${f.best||0}</b>${f.obj?` · <button data-flob="del">Retirer l'objectif</button>`:''}</div></div>`;
 document.body.appendChild(m);const inp=m.querySelector('input');setTimeout(()=>{try{inp.focus()}catch(e){}},80);
 const set=n=>{n=Math.round(+n);if(n>=1&&n<=999){f.obj=n;try{localStorage.setItem(FLK,JSON.stringify(FL))}catch(e){}}m.remove();flRender()};
 inp.addEventListener('keydown',e=>{if(e.key==='Enter')set(inp.value)});
 m.addEventListener('click',e=>{const b=e.target.closest('[data-flob]');if(!b){if(!e.target.closest('.flobc'))m.remove();return}
  if(b.dataset.flob==='ok')set(inp.value);else if(b.dataset.flob==='n')set(b.dataset.n);else if(b.dataset.flob==='del'){delete f.obj;try{localStorage.setItem(FLK,JSON.stringify(FL))}catch(e){}m.remove();flRender()}})}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#flfix')){e.preventDefault();flObjOpen()}});
function flObjFete(k,n){document.getElementById('flobf')?.remove();const o=document.createElement('div');o.id='flobf';
 o.innerHTML=`<div class="flobfc"><div class="flobg">${n}<small>d'affilée !</small></div><div class="flobft">Objectif atteint</div><div class="flobfs">${n} bonnes réponses de suite en ${FLN[k]}. Belle séance : tu peux t'arrêter là.</div>
  <div class="flobfb"><button data-flof="stop">J'arrête là</button><button data-flof="go">Continuer</button></div></div>`;
 const f=document.createElement('div');f.className='pcconf';const K=['#f2b84b','#00a2c0','#e0577f','#6ac46a','#ffffff','#f47230','#b46cff'];
 for(let i=0;i<110;i++){const s=document.createElement('i');s.style.left=Math.random()*100+'%';s.style.background=K[i%K.length];s.style.animationDelay=(Math.random()*1.4)+'s';s.style.animationDuration=(2.2+Math.random()*1.8)+'s';s.style.setProperty('--dx',(Math.random()*180-90)+'px');s.style.setProperty('--r',(Math.random()*900-450)+'deg');if(i%3==0)s.style.borderRadius='50%';f.appendChild(s)}
 o.appendChild(f);document.body.appendChild(o);try{navigator.vibrate&&navigator.vibrate([80,60,80,60,220])}catch(e){}
 o.addEventListener('click',e=>{const b=e.target.closest('[data-flof]');if(!b&&e.target.closest('.flobfc'))return;o.remove();if(b&&b.dataset.flof==='stop')pcNav('[data-tab="today"]')})}
{const a0=flAdd;flAdd=function(k,win){const x=a0.apply(this,arguments);try{const f=FL[k];if(win&&f&&f.obj&&f.c===f.obj)setTimeout(()=>flObjFete(k,f.obj),250)}catch(e){console.warn(e)}return x}}
{const r0=flRender;flRender=function(){const x=r0.apply(this,arguments);try{const e=document.getElementById('flfix'),k=flGame(),f=FL[k];if(e&&f&&f.obj){const rc=e.querySelector('.flrec');if(rc){rc.innerHTML=`${f.c>=f.obj?'✓ ':''}Obj. ${f.obj}<i>${FLN[k]}</i>`;rc.classList.toggle('nv',f.c>=f.obj)}}}catch(e){}return x}}
(function(){const s=document.createElement('style');s.textContent=`#flfix{pointer-events:auto;cursor:pointer}#flfix::before{content:'';position:absolute;inset:-8px -10px -22px}
#flobm,#flobf{position:fixed;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(8,18,30,.45);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);animation:flobin .18s ease-out}
.flobc{width:min(360px,100%);background:var(--card,#fff);color:var(--ink,#13202c);border-radius:18px;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.35)}
.flobt{font-weight:800;font-size:16px}.flobc p{margin:6px 0 12px;font-size:13px;opacity:.75;line-height:1.35}
.flobi{display:flex;gap:8px}.flobi input{flex:1;min-width:0;font:inherit;font-size:18px;font-weight:700;padding:9px 12px;border-radius:12px;border:1px solid var(--line,#ccd);background:transparent;color:inherit}
.flobi button,.flobfb button{border:0;border-radius:12px;padding:0 16px;font:inherit;font-weight:700;background:linear-gradient(180deg,#ff9a1f,#ff5a00);color:#fff;cursor:pointer}
.flobq{display:flex;gap:6px;margin:10px 0 8px;flex-wrap:wrap}.flobq button{flex:1;border:1px solid var(--line,#ccd);background:transparent;color:inherit;border-radius:99px;padding:6px 0;font:inherit;font-weight:700;cursor:pointer}
.flobs{font-size:12px;opacity:.8}.flobs button{border:0;background:none;color:var(--ko,#d14);font:inherit;text-decoration:underline;padding:0;cursor:pointer}
.flobfc{position:relative;z-index:2;width:min(360px,100%);text-align:center;color:#fff;padding:10px}
.flobg{font-family:Impact,'Arial Black',system-ui,sans-serif;font-size:min(34vw,150px);line-height:.9;font-weight:900;letter-spacing:-.03em;transform:rotate(-8deg);background:linear-gradient(120deg,#ffe14d,#ff7a00 40%,#ff2d87 70%,#8a5bff);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:2px rgba(255,255,255,.85);filter:drop-shadow(0 6px 0 rgba(0,0,0,.35)) drop-shadow(0 0 24px rgba(255,120,0,.6));animation:flobtag .6s cubic-bezier(.2,1.6,.4,1) both}
.flobg small{display:block;font-size:.2em;letter-spacing:.02em;-webkit-text-stroke:1px rgba(255,255,255,.8);margin-top:6px}
.flobft{margin-top:22px;font-size:24px;font-weight:900;text-transform:uppercase;letter-spacing:.06em;animation:flobup .4s .35s ease-out both}
.flobfs{margin:6px auto 16px;font-size:14px;opacity:.9;max-width:290px;animation:flobup .4s .5s ease-out both}
.flobfb{display:flex;gap:10px;justify-content:center;animation:flobup .4s .65s ease-out both}.flobfb button{padding:11px 18px}.flobfb button+button{background:rgba(255,255,255,.18)}
@keyframes flobin{from{opacity:0}to{opacity:1}}@keyframes flobtag{0%{opacity:0;transform:rotate(-8deg) scale(2.4)}100%{opacity:1;transform:rotate(-8deg) scale(1)}}@keyframes flobup{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}`;document.head.appendChild(s)})();
/* ===== LIGNE DU HAUT SUR TÉLÉPHONE (son ask 2026-12-15 13:27 : post-flop trop large, la page déborde ; la flamme doit toujours se voir, le ♥ sert peu) =====
   Ligne du haut = les 4 jeux + ♥ discret (préflop) + flamme. En post-flop, Facile / Auto / score descendent sur la ligne des spots, à droite. */
{const t0=rTable;rTable=function(){let h=t0.apply(this,arguments);try{if(typeof h!=='string'||RGmode==='ranges')return h;
 const i=h.indexOf('<div class="trues">');if(i<0)return h;const j=h.indexOf('</div>',i);if(j<0)return h;let row=h.slice(i,j);
 const a=row.indexOf('<button class="tauto tdur');if(a<0)return h;const ext=row.slice(a);row=row.slice(0,a);
 h=h.slice(0,i)+row+h.slice(j);const k=h.indexOf('<div class="tfil">',i);if(k<0)return h;
 // fin de la div .tfil (elle ne contient que des boutons) : premier </div> après
 const e=h.indexOf('</div>',k);return h.slice(0,e)+`<span class="tfr">${ext}</span>`+h.slice(e)}catch(e){console.warn(e)}return h}}
(function(){const s=document.createElement('style');s.textContent=`#app .tfr{margin-left:auto;display:inline-flex;align-items:center;gap:4px;flex:none}#app .tfr .tauto{margin-left:0}#app .tfr .tsc:empty{display:none}
#app .trues .true,#app .trues.tbpf .true{padding-left:7px;padding-right:7px}#app .trues{gap:2px}#app .rgtopb .rgcibb{padding:4px 2px;opacity:.7}#app .rgtopb .rgcibb.plein{opacity:1}`;document.head.appendChild(s)})();
(function(){const s=document.createElement('style');s.textContent=`#app .rgduorz{display:flex;justify-content:flex-end;margin-top:8px}#app .rgduorz button{border:0;background:none;color:var(--muted);font:inherit;font-size:12px;font-weight:600;padding:4px 2px;min-height:0;cursor:pointer}`;document.head.appendChild(s)})();
/* Descente (son ask 13:32) : plus de liste « Ligne X, quand le tapis baisse » ; un seul encadré À retenir = l'échelle de SA main sur tous les tapis (tranches aux milieux entre tableaux) */
/* RETIRÉ de Descente (son ask 13:43 : « ça m'embrouille, je le vois déjà dans la réponse ») : fonction gardée, plus appelée */
function rgLadder(base,r,c,D){const ds=rgDepths(base),act=x=>{const g=RG[base+x];return g?rgU(base,g[r][c]):null},lab=u=>u=='fold'?RGFOLD[base]:(RGU.find(x=>x[0]==u)||[0,u])[1];
 // v2 (son message modifié 13:33) : UNE seule info, le gros pattern, avec les tableaux : « Limp/broke sur les tableaux de 15 à 10 BB »
 const R=[];for(const x of ds){const u=act(x);if(R.length&&R[R.length-1].u===u)R[R.length-1].d.push(x);else R.push({u,d:[x]})}
 let pick=null;if(D&&D.ans){const g=D.ch.map(id=>act(rgDepth(id))),e=D.ch.findIndex((id,i)=>D.ans[i]!==g[i]);if(e>=0){const x=rgDepth(D.ch[e]);pick=R.find(q=>q.d.includes(x))}}
 if(!pick||pick.d.length<2)pick=R.filter(q=>q.d.length>=2).sort((p,q)=>q.d.length-p.d.length)[0];if(!pick)return'';
 const t=pick.d.length===ds.length?'sur tous les tableaux':`sur les tableaux de ${pick.d[0]} à ${pick.d[pick.d.length-1]} BB`;
 return`<div class="rgtapm"><div class="rgth">💡 À retenir</div><b>${lab(pick.u)}</b> ${t}</div>`}
/* ===== RANGES : SÉLECTEUR DE TAPIS DANS LA CORRECTION (son ask 2026-12-15 14:39) : onglets 20 | 15 | 10… au-dessus de la grille, comme dans Descente,
   pour vérifier soi-même le « À retenir » (zone entière ou seulement cette main). Autres tapis = grille pleine couleur, sa main entourée. ===== */
var RGgv=null;
{const d0=rgDeal;rgDeal=function(){RGgv=null;return d0.apply(this,arguments)}}
function rgGvGrid(id,r0,c0){const g=RG[id],base=id.replace(/\d+$/,'');let cells='';
 for(let r=0;r<13;r++)for(let x=0;x<13;x++){const l=g[r][x],fo=l=='W',me=r==r0&&x==c0;cells+=`<div class="rgx on${fo?' f':''}${me?' me':''}"${fo?'':` style="background:${RGCOL[l]};color:${'NBZP'.includes(l)?'#fff':'#13202c'}"`}>${rgHand(r,x)}</div>`}
 const used=g.join('');const leg=Object.entries(RGA[base]).filter(([l])=>used.includes(l)).map(([l,n])=>`<span><i class="rgsw" style="background:${RGCOL[l]}"></i>${n}</span>`).join('')+(used.includes('W')?`<span><i class="rgsw" style="background:#fff"></i>${RGFOLD[base]}</span>`:'');
 return{cells,leg}}
{const r0=rRangesHand;rRangesHand=function(){let h=r0.apply(this,arguments);try{const d=RGd;if(!d||d.duo||!RG||!RGans||!RG[d.id])return h;const base=d.id.replace(/\d+$/,''),ds=rgDepths(base);if(ds.length<2)return h;
 const gi=h.indexOf('<div class="rggrid">');if(gi<0)return h;const cur=RGgv&&RG[RGgv]?RGgv:d.id;
 const tabs=`<div class="rgduotabs rggvt">${ds.map(D=>`<button data-rggv="${base+D}" class="${base+D===cur?'on':''}">${D} BB${base+D===d.id?' •':''}</button>`).join('')}</div>`;
 if(cur!==d.id){const li=h.indexOf('<div class="rgleg">',gi),le=li<0?-1:h.indexOf('</div>',li);if(li<0||le<0)return h;const G=rgGvGrid(cur,d.r,d.c);
  h=h.slice(0,gi)+`<div class="rggrid">${G.cells}</div><div class="rgleg">${G.leg}</div>`+h.slice(le+6)}
 const g2=h.indexOf('<div class="rggrid">');return h.slice(0,g2)+tabs+h.slice(g2)}catch(e){console.warn(e)}return h}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rggv]');if(!b)return;e.preventDefault();e.stopPropagation();RGgv=b.dataset.rggv;const y=scrollY;rgR();requestAnimationFrame(()=>scrollTo(0,y))},true);
(function(){const s=document.createElement('style');s.textContent=`#app .rggvt{margin:10px 0 8px}`;document.head.appendChild(s)})();
/* ===== RANGES EN JEU LIBRE : ROTATION COHÉRENTE (son retour 15/12 14:58 : « je reste beaucoup trop longtemps sur le même spot ») =====
   Fini le mode Progressif (un spot jusqu'à 90 % sur 20 mains = parfois des dizaines de mains d'affilée). Jeu libre = blocs de 6 mains par range
   (+2 par erreur, 10 max), puis on change de spot (rotation pondérée vers les ranges faibles ou peu jouées, jamais 2 fois le même spot de suite). Parcours inchangé. */
RGauto=false;try{localStorage.setItem(RGMK+'.auto','0')}catch(e){}
{const b0=rgBloc;rgBloc=function(pool){const av=RGB,id=b0.apply(this,arguments);try{if(RGB&&RGB!==av&&RGB.n===0&&!(PC&&PC.step&&PC.step!=='fin')){RGB.libre=1;RGB.len=6}}catch(e){}return id}}
/* ===== APRÈS UNE ERREUR : RAPPELS DOSÉS (son retour 15/12 14:59 : « tu me harcèles sur cette erreur, surtout 2 erreurs sur la même ligne ») =====
   La main ratée revient 1 fois (4-6 donnes plus tard) + 1 seule voisine de sa ligne ; au plus 2 rappels en attente par ligne ; jamais 2 donnes de suite sur la même ligne. */
function rgQTrim(){const by={};RGq=RGq.filter(x=>{const k=rgLineKey(x);by[k]=(by[k]||0)+1;return by[k]<=2})}
{const r0=rgRecord;rgRecord=function(){const x=r0.apply(this,arguments);try{rgQTrim()}catch(e){}return x}}
{const f0=rgForce;rgForce=function(){const x=f0.apply(this,arguments);try{rgQTrim()}catch(e){}return x}}
{const d0=rgDeal;rgDeal=function(){const prev=RGd&&!RGd.duo?rgLineKey(RGd):null;let x=d0.apply(this,arguments);
 try{for(let k=0;k<3&&x&&!x.duo&&prev&&rgLineKey(x)===prev;k++){RGq.push({id:x.id,r:x.r,c:x.c,w:2});const y=d0.apply(this,arguments);if(!y)break;x=y}rgQTrim()}catch(e){console.warn(e)}return x}}
/* ===== PIÈCES DU JEU LIBRE (son ask 2026-12-15 15:04) : 10 victoires d'affilée dans UN jeu (Ranges, Préflop, Descente, Postflop : compteurs indépendants = la flamme)
   → gain MVGAIN.serie (1/3 d'un parcours), avec l'animation de pièces façon fin de parcours. Plus de compteur commun à tous les jeux (mvRep neutralisé), rien pendant le parcours. ===== */
mvRep=function(){};
{const t0=mvToast;mvToast=function(){if(window.MVnoToast)return;return t0.apply(this,arguments)}}
function mvCoinFete(x,k,n){document.getElementById('mvcf')?.remove();const d=document.createElement('div');d.id='mvcf';
 d.innerHTML=`<div class="mvfin mvfanim"><small>${n} bonnes réponses d'affilée · ${FLN[k]||''}</small><b>+0</b><small>pour ton casino</small></div>`;document.body.appendChild(d);
 const b=d.querySelector('b'),box=d.firstElementChild,fin='+'+mvFmt(x),t0=performance.now(),D=1100,stp=t=>{const q=Math.min(1,(t-t0)/D),e=1-Math.pow(1-q,3);b.textContent='+'+mvFmt(Math.round(x*e/1000)*1000||Math.round(x*e));if(q<1)requestAnimationFrame(stp);else{b.textContent=fin;b.classList.add('mvpop')}};requestAnimationFrame(stp);
 const C='<svg viewBox="0 0 20 20" width="18" height="18"><circle cx="10" cy="10" r="9" fill="#f2b84b" stroke="#c98a12" stroke-width="1.5"/><text x="10" y="14" font-size="10" font-weight="800" text-anchor="middle" fill="#7a4d00">€</text></svg>';
 for(let i=0;i<14;i++){const s=document.createElement('i');s.className='mvcoin';s.innerHTML=C;s.style.left=(10+Math.random()*80)+'%';s.style.animationDelay=(Math.random()*.9)+'s';s.style.setProperty('--dx',(Math.random()*60-30)+'px');box.appendChild(s)}
 try{navigator.vibrate&&navigator.vibrate(40)}catch(e){}d.addEventListener('click',()=>d.remove());setTimeout(()=>d.classList.add('out'),2600);setTimeout(()=>d.remove(),3000)}
{const a0=flAdd;flAdd=function(k,win){const x=a0.apply(this,arguments);try{const f=FL[k];if(!window.FCdice&&win&&f&&f.c>0&&f.c%10===0&&!(PC&&PC.step&&PC.step!=='fin')){window.MVnoToast=1;try{mvGain(MVGAIN.serie,'· '+f.c+' bonnes réponses d’affilée ('+(FLN[k]||k)+')')}finally{window.MVnoToast=0}
 const fete=f.obj&&f.c===f.obj;setTimeout(()=>mvCoinFete(MVGAIN.serie,k,f.c),fete?3400:150)}}catch(e){console.warn(e)}return x}}
(function(){const s=document.createElement('style');s.textContent=`#mvcf{position:fixed;left:50%;top:calc(70px + env(safe-area-inset-top));transform:translateX(-50%);z-index:9995;width:min(300px,calc(100% - 40px));animation:mvcfin .25s ease-out;transition:opacity .4s,transform .4s}
#mvcf .mvfin{margin:0;box-shadow:0 10px 30px rgba(0,0,0,.35);border:1px solid rgba(242,184,75,.5)}#mvcf.out{opacity:0;transform:translate(-50%,-12px)}@keyframes mvcfin{from{opacity:0;transform:translate(-50%,-14px) scale(.9)}to{opacity:1;transform:translate(-50%,0) scale(1)}}`;document.head.appendChild(s)})();
/* ===== MES IMAGES MENTALES + MES PATTERNS SUPPRIMÉS (son ask 15/12 16:18 : « ça fonctionne pas comme je veux, supprime totalement ») : pages, cartes Cours, encadré « Mon image », « Besoin d'aide ». Ses textes restent dans RGM (journal synchronisé) et ranges/images.json, patterns2.json du dépôt privé. ===== */
/* ===== MON MOYEN MNÉMOTECHNIQUE DANS LE JEU RANGES (son ask 15/12 16:32, après la suppression des pages) =====
   Jeu Ranges seulement (pas Préflop table, pas Descente) : sous la grille de correction, son texte pour CE tableau (RGM.img, déjà sauvegardé).
   Erreur = encadré ouvert ; bonne réponse = petit bouton qui l'ouvre. « Modifier » = zone de texte + Enregistrer, sur place. Suit l'onglet de tapis. */
RGM.img=RGM.img||{};var RGimgEd=null,RGimgOpen=null,RGimgDr=null,RGimgFoc=0;
(async()=>{try{if(!(SY&&SY.token&&SY.repo))return;const r=await fetch(`https://api.github.com/repos/${SY.repo}/contents/ranges/images.json`,{cache:'no-store',headers:{Authorization:'Bearer '+SY.token,Accept:'application/vnd.github.raw'}});if(!r.ok)return;
 const P=await r.json();RGM.img=RGM.img||{};RGM.imgDone=RGM.imgDone||(RGM.imgInit?['hubb20','hubb15','hubb10','hubb8','hubb6']:[]);let ch=0;for(const k in P)if(!RGM.imgDone.includes(k)){if(!RGM.img[k])RGM.img[k]=P[k];RGM.imgDone.push(k);ch=1}if(ch)localStorage.setItem(RGMK,JSON.stringify(RGM))}catch(e){}})();
{const d0=rgDeal;rgDeal=function(){RGimgEd=null;RGimgOpen=null;RGimgDr=null;RGimgFoc=0;return d0.apply(this,arguments)}}
/* correctif (son retour 16:39 : taille modifiable, le texte disparaît) : brouillon gardé à chaque frappe (un rafraîchissement de l'écran le remet), zone qui grandit toute seule, pas de poignée ; focus rendu après rafraîchissement */
const rgMnGrow=ta=>{ta.style.height='auto';ta.style.height=Math.max(ta.scrollHeight+2,ta.classList.contains('rgmnin')?28:90)+'px'};
let RGmnTo=null;const rgMnSave=ta=>{const id=ta.dataset.rgmnid;if(!id)return;const v=ta.value.trim();if(v)RGM.img[id]=v;else delete RGM.img[id];try{localStorage.setItem(RGMK,JSON.stringify(RGM))}catch(_){}try{rgSyncLater()}catch(_){}};
document.addEventListener('input',e=>{const ta=e.target.closest&&e.target.closest('.rgmnta');if(!ta)return;RGimgDr=ta.value;RGimgEd=ta.dataset.rgmnid||RGimgEd;rgMnGrow(ta);clearTimeout(RGmnTo);RGmnTo=setTimeout(()=>rgMnSave(ta),500)},true);
document.addEventListener('change',e=>{const ta=e.target.closest&&e.target.closest('.rgmnta');if(ta){clearTimeout(RGmnTo);rgMnSave(ta)}},true);
document.addEventListener('focusin',e=>{if(e.target.closest&&e.target.closest('.rgmnta'))RGimgFoc=1},true);
document.addEventListener('focusout',e=>{if(e.target.closest&&e.target.closest('.rgmnta'))setTimeout(()=>{if(!document.activeElement||!document.activeElement.closest('.rgmnta'))RGimgFoc=document.querySelector('.rgmnta')?RGimgFoc:0},0)},true);
new MutationObserver(()=>{document.querySelectorAll('.rgmnta:not([data-ok])').forEach(x=>{x.dataset.ok=1;rgMnGrow(x);if(!x.offsetHeight||!x.clientWidth)setTimeout(()=>rgMnGrow(x),60)});const ta=document.querySelector('#app .rgmnta');if(!ta||ta.dataset.fk)return;ta.dataset.fk=1;if(RGimgFoc&&document.activeElement!==ta){ta.focus({preventScroll:true});try{ta.setSelectionRange(ta.value.length,ta.value.length)}catch(_){}}}).observe(document.body,{childList:true,subtree:true});
/* v2 (son ask 16:41) : plus de bloc ni de bouton ; son texte en italique, comme une histoire ; il tape dessus et l'écrit directement (enregistré tout seul).
   v3 (son ask 17:23 « à chaque fois dans la réponse ») : aussi Préflop table, Descente (tableau de l'onglet affiché), Coloriage (jeu + parcours) */
function rgMnBox(id){const t=RGM.img[id]||'',e2=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 return`<textarea class="rgmnta rgmnin" rows="1" maxlength="800" placeholder="Image mentale de la range…" data-rgmnid="${id}">${e2(RGimgDr!=null&&RGimgEd===id?RGimgDr:t)}</textarea>`}
{const r0=rRangesHand;rRangesHand=function(){const h=r0.apply(this,arguments);try{const d=RGd;if(!d||!RG||h.indexOf('class="rggrid"')<0)return h;let id;
 if(d.duo&&d.duo.ch){const D=d.duo;if((D.ans||[]).length<D.ch.length)return h;id=D.ch[Math.min(D.v||0,D.ch.length-1)]}else{if(!RGans||!RG[d.id])return h;id=(typeof RGgv!=='undefined'&&RGgv&&RG[RGgv])?RGgv:d.id}
 const i=h.indexOf('<div class="rgleg">');if(i<0)return h;const j=h.indexOf('</div>',i)+6;return h.slice(0,j)+rgMnBox(id)+h.slice(j)}catch(e){console.warn(e)}return h}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rgmn]');if(!b)return;e.preventDefault();e.stopPropagation();const d=RGd;if(!d)return;
 const id=(typeof RGgv!=='undefined'&&RGgv&&RG[RGgv])?RGgv:d.id,k=b.dataset.rgmn,y=scrollY;
 if(k==='open')RGimgOpen=id;else if(k==='edit'){RGimgEd=id;RGimgDr=null;RGimgFoc=1}else if(k==='annuler'){RGimgEd=null;RGimgDr=null;RGimgFoc=0}
 else if(k==='ok'){const ta=document.querySelector('.rgmnta'),v=ta?ta.value.trim():'';if(v)RGM.img[id]=v;else delete RGM.img[id];RGimgEd=null;RGimgDr=null;RGimgFoc=0;RGimgOpen=id;try{localStorage.setItem(RGMK,JSON.stringify(RGM))}catch(_){}try{rgSyncLater()}catch(_){}}
 rgR();requestAnimationFrame(()=>{scrollTo(0,y);const ta=document.querySelector('.rgmnta');if(ta&&k==='edit'){ta.focus();try{ta.setSelectionRange(ta.value.length,ta.value.length)}catch(_){}}})},true);
(function(){const s=document.createElement('style');s.textContent=`#app .rgmn{margin:10px 0 2px;padding:9px 11px;border-radius:12px;background:color-mix(in srgb,#8a5bff 11%,var(--card,#fff));border:1px solid color-mix(in srgb,#8a5bff 35%,transparent);text-align:left}
#app .rgmnh{font-size:11.5px;font-weight:800;opacity:.8;margin-bottom:4px}#app .rgmnt{font-size:14px;line-height:1.4}#app .rgmnt.vide{opacity:.55;font-style:italic;font-size:13px}
#app .rgmnta{width:100%;box-sizing:border-box;font:inherit;font-size:15px;padding:9px;border-radius:10px;border:1px solid var(--line,#ccd);background:var(--card,#fff);color:inherit;resize:none;overflow:hidden;min-height:90px;line-height:1.4}
#app .rgmnb{display:flex;justify-content:flex-end;gap:8px;margin-top:7px}#app .rgmnb button{border:0;border-radius:10px;padding:7px 14px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;background:transparent;color:inherit;opacity:.75}#app .rgmnb button.ok{background:#8a5bff;color:#fff;opacity:1}#app .rgmnb [data-rgmn=edit]{border:1px solid color-mix(in srgb,#8a5bff 45%,transparent)}
:is(#app,#pccol) textarea.rgmnin{display:block;width:100%;box-sizing:border-box;margin:10px 0 2px;padding:4px 2px!important;border:0!important;border-radius:6px;background:transparent!important;color:inherit;font:inherit;font-style:italic;font-size:15px;line-height:1.45;resize:none;overflow:hidden;min-height:28px;outline:none;box-shadow:none!important}:is(#app,#pccol) textarea.rgmnin::placeholder{color:inherit;opacity:.45}:is(#app,#pccol) textarea.rgmnin:focus{background:color-mix(in srgb,#8a5bff 8%,transparent)!important}#app .rgmnmini{display:block;margin:10px 0 2px;border:1px dashed color-mix(in srgb,#8a5bff 45%,transparent);background:transparent;color:inherit;border-radius:10px;padding:6px 10px;font:inherit;font-size:12.5px;font-weight:700;opacity:.75;cursor:pointer}`;document.head.appendChild(s)})();
/* ===== PARCOURS : 10 MAINS SUR UNE RANGE + COLORIAGE (son ask 15/12 16:57) =====
   Étape préflop = exactement 10 mains sur UNE range (PC.faible), plus d'allongement sur erreur. Puis « coloriage » : la même grille vide (tout en fold),
   les actions en haut, il recolorie en GLISSANT le doigt (chaque case traversée est peinte, la page ne défile pas). Valider → % juste + nombre d'erreurs
   (erreurs entourées sur la vraie grille), puis la table. État dans PC.col (reprise possible, rien ne peut effacer la session). */
{const r0=rgRecord;rgRecord=function(q){const x=r0.apply(this,arguments);try{if(pcOn('pre')){PC.pre.max=10;pcSave();pcBar()}}catch(e){}return x}}
{const s0=pcStart;pcStart=function(){const x=s0.apply(this,arguments);try{if(PC&&PC.pre&&!PC.pre.n){PC.pre.max=10;pcSave()}}catch(e){}return x}}
{const p0=pcStep;pcStep=function(s){try{if(s==='table'&&PC&&PC.step==='pre'&&!(PC.col&&PC.col.fin)&&PC.faible&&RG&&RG[PC.faible]){
  PC.col=PC.col||{id:PC.faible,c:Array(169).fill('W')};PC.step='color';pcSave();RGB=null;setTimeout(pcColShow,0);return}}catch(e){console.warn(e)}return p0.apply(this,arguments)}}
{const r0=pcResume;pcResume=function(){if(PC&&PC.step==='color'){pcColShow();return}return r0.apply(this,arguments)}}
{const e0=pcEnd;pcEnd=function(){const c=PC&&PC.col&&PC.col.res;const x=e0.apply(this,arguments);try{if(c&&PCH.length){PCH[PCH.length-1].col=c;pcSave()}}catch(e){}return x}}
function pcColShow(){if(!PC||PC.step!=='color'||!PC.col)return;if(!RG){try{rgLoad()}catch(e){}setTimeout(pcColShow,250);return}
 const C=PC.col,id=C.id,g=RG[id];if(!g){PC.col.fin=1;PC.step='pre';pcStep('table');return}const base=id.replace(/\d+$/,'');
 document.getElementById('pccol')?.remove();const o=document.createElement('div');o.id='pccol';document.body.appendChild(o);document.body.style.overflow='hidden';
 const used=[...new Set(g.join('').split(''))],acts=Object.keys(RGA[base]).filter(l=>used.includes(l)).concat('W'),lab=l=>l=='W'?RGFOLD[base]:RGA[base][l];
 let cur=C.cur&&acts.includes(C.cur)?C.cur:acts[0],paint=false;
 const txt=l=>l=='W'?'#13202c':('NBZP'.includes(l)?'#fff':'#13202c');
 const draw=()=>{const R=C.res;let cells='';for(let r=0;r<13;r++)for(let c=0;c<13;c++){const i=r*13+c,l=R?g[r][c]:C.c[i],bad=R&&C.c[i]!==g[r][c];
   cells+=`<i data-i="${i}" class="${bad?'bad':''}" style="background:${l=='W'?'#fff':RGCOL[l]};color:${txt(l)}">${rgHand(r,c)}</i>`}
  o.innerHTML=`<div class="pcch"><b>Coloriage</b><span>${rgNomId(id)}</span></div>
   ${R?`<div class="pccr"><div class="pccp ${R.p>=100?'ok':''}">${R.p} %</div><div>${R.e?`<b>${R.e} erreur${R.e>1?'s':''}</b> · marquée${R.e>1?'s':''} d'une petite croix rouge`:'<b>Parfait !</b> Aucune erreur.'}</div></div>`
     :`<div class="pccpal">${acts.map(l=>`<button data-l="${l}" class="${l===cur?'on':''}" style="background:${l=='W'?'#fff':RGCOL[l]};color:${txt(l)}">${lab(l)}</button>`).join('')}</div><div class="pcchint">Glisse le doigt sur la grille pour colorier.</div>`}
   <div class="pccg${R?' res':''}">${cells}</div>${R?rgMnBox(id):''}
   <div class="pccb">${R?'<button data-a="go" class="main">Continuer</button>':'<button data-a="raz">Tout effacer</button><button data-a="ok" class="main">Valider</button>'}</div>`;
  const G=o.querySelector('.pccg');if(R)return;
  const at=e=>{const el=document.elementFromPoint(e.clientX,e.clientY);return el&&el.closest&&el.closest('.pccg i')};
  const put=el=>{if(!el)return;const i=+el.dataset.i;if(C.c[i]===cur)return;C.c[i]=cur;el.style.background=cur=='W'?'#fff':RGCOL[cur];el.style.color=txt(cur)};
  G.addEventListener('pointerdown',e=>{e.preventDefault();paint=true;try{G.setPointerCapture(e.pointerId)}catch(_){}put(at(e))});
  G.addEventListener('pointermove',e=>{if(paint){e.preventDefault();put(at(e))}});
  const up=()=>{if(paint){paint=false;pcSave()}};G.addEventListener('pointerup',up);G.addEventListener('pointercancel',up);G.addEventListener('lostpointercapture',up)};
 o.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.l){cur=b.dataset.l;C.cur=cur;pcSave();o.querySelectorAll('.pccpal button').forEach(x=>x.classList.toggle('on',x===b));return}
  if(b.dataset.a==='raz'){if(b.classList.contains('sure')){C.c=Array(169).fill('W');pcSave();draw()}else{b.classList.add('sure');b.textContent='Sûr ?';setTimeout(()=>{if(b.isConnected){b.classList.remove('sure');b.textContent='Tout effacer'}},3000)}return}
  if(b.dataset.a==='ok'){let u=0,ok=0,e2=0;for(let i=0;i<169;i++){const t=g[Math.floor(i/13)][i%13],m=C.c[i];if(t!=='W'||m!=='W'){u++;if(t===m)ok++}if(t!==m)e2++}
   C.res={id,p:u?Math.round(ok*100/u):100,e:e2,t:Date.now()};pcSave();draw();o.scrollTop=0;return}
  if(b.dataset.a==='go'){C.fin=1;PC.step='pre';pcSave();o.remove();document.body.style.overflow='';pcStep('table')}});
 draw()}
setTimeout(()=>{try{if(PC&&PC.step==='color')pcBar()}catch(e){}},500);
(function(){const s=document.createElement('style');s.textContent=`#pccol{position:fixed;inset:0;z-index:9995;background:var(--bg,#eef1f5);color:var(--ink,#13202c);overflow-y:auto;padding:calc(10px + env(safe-area-inset-top)) 12px 30px;box-sizing:border-box}
#pccol .pcch{display:flex;flex-direction:column;gap:2px;margin:2px 2px 10px}#pccol .pcch b{font-size:18px}#pccol .pcch span{font-size:13px;opacity:.75}
#pccol .pccpal{display:flex;flex-wrap:wrap;gap:6px}#pccol .pccpal button{border:2px solid rgba(0,0,0,.12);border-radius:10px;padding:7px 11px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;opacity:.6}#pccol .pccpal button.on{opacity:1;border-color:var(--ink,#13202c);box-shadow:0 2px 8px rgba(0,0,0,.2)}
#pccol .pcchint{font-size:12px;opacity:.6;margin:7px 2px}
#pccol .pccg{display:grid;grid-template-columns:repeat(13,1fr);gap:1px;padding:2px;background:#b9c2cd;border-radius:6px;touch-action:none;user-select:none;-webkit-user-select:none;max-width:560px;margin:0 auto}
#pccol .pccg i{font-style:normal;font-size:clamp(7.5px,2.3vw,11px);font-weight:700;text-align:center;line-height:2.4;overflow:hidden;white-space:nowrap}
#pccol .pccg.res i.bad{box-shadow:0 0 0 2px #e0243c inset;position:relative;z-index:1}
#pccol .pccb{display:flex;justify-content:flex-end;gap:10px;margin-top:14px}#pccol .pccb button{border:0;border-radius:12px;padding:11px 18px;font:inherit;font-weight:800;background:transparent;color:inherit;cursor:pointer;opacity:.75}#pccol .pccb button.sure{color:#e0243c;opacity:1}#pccol .pccb .main{background:var(--gold,#00819c);color:#fff;opacity:1;padding:11px 26px}
#pccol .pccr{display:flex;align-items:center;gap:14px;background:var(--card,#fff);border-radius:14px;padding:12px 14px;margin-bottom:10px;font-size:14px}#pccol .pccp{font-size:30px;font-weight:900;color:#e0243c;white-space:nowrap}#pccol .pccp.ok{color:#2a9d6a}`;document.head.appendChild(s)})();
/* ===== JEU « COLORIAGE » EN JEU LIBRE (son ask 15/12 17:04) =====
   5e jeu de la ligne du haut. Une range vide (tout en fold), il la recolorie en glissant le doigt, Valider → % juste + erreurs.
   Choix de la range : « À travailler » (défaut : la moins maîtrisée, ses ranges les mieux sues exclues d'office), « Au hasard », « Choisir » (spot + tapis).
   Flamme / record / objectif / pièces comme les autres jeux : 1 victoire = 100 %. Jamais pendant le parcours. État localStorage quizpoker.rgcol. */
var RGcolOn=false,RGcol=null;try{RGcolOn=localStorage.getItem('quizpoker.rgcolon')==='1';RGcol=JSON.parse(localStorage.getItem('quizpoker.rgcol'))||null}catch(e){}
RGcol=RGcol||{mode:'faible',pick:{b:'',d:0},hist:{}};RGcol.hist=RGcol.hist||{};
FL.col=FL.col||{c:0,best:0};try{FLN.col='Coloriage'}catch(e){}
const rgColSave=()=>{try{localStorage.setItem('quizpoker.rgcol',JSON.stringify(RGcol))}catch(e){}};
function rgColSet(v){RGcolOn=v;try{localStorage.setItem('quizpoker.rgcolon',v?'1':'0')}catch(e){}}
const rgColPar=()=>{try{return!!(PC&&PC.step&&PC.step!=='fin')}catch(e){return false}};
{const g0=flGame;flGame=function(){if(RGcolOn&&RGmode==='ranges'&&!rgColPar())return'col';return g0.apply(this,arguments)}}
/* niveau d'une range : derniers coloriages (s'il y en a) sinon % des mains jouées ; « maîtrisée » = 2 derniers coloriages à 100 %, ou ≥ 90 % sur ≥ 15 mains sans coloriage raté */
function rgColNiv(id){const H=RGcol.hist[id]||[],a=rgAcc(id);let n=H.length?H.slice(-3).reduce((x,y)=>x+y,0)/Math.min(3,H.length):(a.n>=5?a.p:60);
 const sue=(H.length>=2&&H.slice(-2).every(x=>x>=100))||(!H.length&&a.n>=15&&a.p>=90);return{n,sue}}
function rgColPick(){const ids=rgIds().filter(id=>RG[id]);if(!ids.length)return null;const last=RGcol.id;
 if(RGcol.mode==='choix'&&RGcol.pick.b){const id=RGcol.pick.b+(RGcol.pick.d||rgDepths(RGcol.pick.b)[0]);if(RG[id])return id}
 if(RGcol.mode==='hasard'){const L=ids.filter(x=>x!==last);return L[Math.floor(Math.random()*L.length)]||ids[0]}
 let L=ids.filter(x=>x!==last).map(id=>[id,rgColNiv(id)]),A=L.filter(x=>!x[1].sue);if(!A.length)A=L;A.sort((u,v)=>u[1].n-v[1].n);const top=A.slice(0,3);return(top[Math.floor(Math.random()*top.length)]||[ids[0]])[0]}
function rgColNew(){const id=rgColPick();RGcol.id=id;RGcol.c=Array(169).fill('W');RGcol.res=null;rgColSave()}
const RGCPOS={btn:['3-way BTN','Open'],sbbb:['3-way SB','vs BB'],sblimp:['3-way SB','vs BTN limp'],bbbtn:['3-way BB','vs BTN limp'],bbsb:['3-way BB','vs SB limp'],husb:['HU SB','vs BB'],hubb:['HU BB','vs SB limp']};
const rgColNom=b=>RGCPOS[b]?RGCPOS[b].join(' '):(RGSP[b]||[b,'']).join(' ');
const rgColTxt=l=>l=='W'?'#13202c':('NBZP'.includes(l)?'#fff':'#13202c');
function rgColHTML(){if(!RG){rgLoad();return'<div class="card"><p class="muted" style="margin:0">Chargement des ranges…</p></div>'}
 if(!RGcol.id||!RG[RGcol.id]||!RGcol.c)rgColNew();const id=RGcol.id,g=RG[id],base=id.replace(/\d+$/,''),R=RGcol.res;
 const used=[...new Set(g.join('').split(''))],acts=Object.keys(RGA[base]).filter(l=>used.includes(l)).concat('W'),lab=l=>l=='W'?RGFOLD[base]:RGA[base][l];
 if(!acts.includes(RGcol.cur))RGcol.cur=acts[0];const cur=RGcol.cur;
 const md=[['faible','À travailler'],['hasard','Au hasard'],['choix','Choisir']];
 let h=`<div class="rgcolw"><div class="rgcolm">${md.map(([k,l])=>`<button data-rgcolmd="${k}" class="${RGcol.mode===k?'on':''}">${l}</button>`).join('')}</div>`;
 if(RGcol.mode==='choix'){const b=RGcol.pick.b;h+=`<div class="rgcolp">${Object.keys(RGSP).map(x=>`<button data-rgcolb="${x}" class="${b===x?'on':''}">${rgColNom(x)}</button>`).join('')}</div>`;
  if(b)h+=`<div class="rgcolp">${rgDepths(b).map(D=>`<button data-rgcold="${D}" class="${(RGcol.pick.d||rgDepths(b)[0])===D?'on':''}">${D} BB</button>`).join('')}</div>`}
 h+=`<div class="pcch"><b>${rgColNom(base)} · ${id.match(/\d+$/)[0]} BB</b></div>`;
 let cells='';for(let r=0;r<13;r++)for(let c=0;c<13;c++){const i=r*13+c,l=R?g[r][c]:RGcol.c[i],bad=R&&RGcol.c[i]!==g[r][c];cells+=`<i data-i="${i}" class="${bad?'bad':''}" style="background:${l=='W'?'#fff':RGCOL[l]};color:${rgColTxt(l)}">${rgHand(r,c)}</i>`}
 h+=R?`<div class="pccr"><div class="pccp ${R.p>=100?'ok':''}">${R.p} %</div><div>${R.e?`<b>${R.e} erreur${R.e>1?'s':''}</b> · marquée${R.e>1?'s':''} d'une petite croix rouge`:'<b>Parfait !</b> Aucune erreur.'}</div></div>`
  :`<div class="pccpal">${acts.map(l=>`<button data-rgcoll="${l}" class="${l===cur?'on':''}" style="background:${l=='W'?'#fff':RGCOL[l]};color:${rgColTxt(l)}">${lab(l)}</button>`).join('')}</div><div class="pcchint">Glisse le doigt sur la grille pour colorier.</div>`;
 h+=`<div class="pccg${R?' res':''}" data-rgcolg>${cells}</div>${R?rgMnBox(id):''}<div class="pccb">${R?'<button data-rgcola="next" class="main">Range suivante</button>':'<button data-rgcola="raz">Tout effacer</button><button data-rgcola="ok" class="main">Valider</button>'}</div></div>`;
 return h}
{const r0=rRangesHand;rRangesHand=function(){if(RGcolOn&&!rgColPar())return rgColHTML();return r0.apply(this,arguments)}}
{const r1=rTable;rTable=function(){let h=r1.apply(this,arguments);if(typeof h!=='string'||rgColPar())return h;try{const on=RGcolOn&&RGmode==='ranges';
 if(on)h=h.replace(/(<button class="true) on(" data-(?:pf|rgtpm|rgduom)[^>]*>)/g,'$1$2');
 /* en premier (son ask 19:30 : même logique que le parcours) */{const i=h.search(/<button class="true[^"]*" data-(?:pf|rgtpm|rgduom)/);if(i>=0)h=h.slice(0,i)+`<button class="true${on?' on':''}" data-rgcolm>Coloriage</button>`+h.slice(i)}}catch(e){}return h}}
/* peinture au doigt : chaque case traversée prend la couleur choisie, la page ne défile pas (touch-action:none) */
{let P=null;const at=e=>{const el=document.elementFromPoint(e.clientX,e.clientY);return el&&el.closest&&el.closest('[data-rgcolg] i')};
 const put=el=>{if(!el||!RGcol.c)return;const i=+el.dataset.i,cur=RGcol.cur;if(RGcol.c[i]===cur)return;RGcol.c[i]=cur;el.style.background=cur=='W'?'#fff':RGCOL[cur];el.style.color=rgColTxt(cur)};
 document.addEventListener('pointerdown',e=>{const G=e.target.closest&&e.target.closest('[data-rgcolg]:not(.res)');if(!G)return;e.preventDefault();P=G;try{G.setPointerCapture(e.pointerId)}catch(_){}put(at(e))},true);
 document.addEventListener('pointermove',e=>{if(!P)return;e.preventDefault();put(at(e))},true);
 const up=()=>{if(P){P=null;rgColSave()}};document.addEventListener('pointerup',up,true);document.addEventListener('pointercancel',up,true)}
document.addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-rgcolm],[data-rgcolmd],[data-rgcolb],[data-rgcold],[data-rgcoll],[data-rgcola],[data-pf],[data-rgtpm],[data-rgduom]');if(!t)return;const D=t.dataset;
 if(D.rgcolm!==undefined){ev.stopPropagation();ev.preventDefault();if(RGcolOn&&RGmode==='ranges')return;rgColSet(true);try{if(RGduoOn)rgDuoSet(false);if(RGtpOn)rgTpSet(false)}catch(e){}RGmode='ranges';TBlast='ranges';try{localStorage.setItem('quizpoker.tbmode','ranges')}catch(e){}rgR();scrollTo(0,0);return}
 if(D.pf!==undefined||D.rgtpm!==undefined||D.rgduom!==undefined){if(RGcolOn){rgColSet(false);setTimeout(rgR,0)}return}
 ev.stopPropagation();ev.preventDefault();const y=scrollY;
 if(D.rgcolmd){RGcol.mode=D.rgcolmd;if(D.rgcolmd!=='choix'||RGcol.pick.b)rgColNew()}
 else if(D.rgcolb){RGcol.pick={b:D.rgcolb,d:rgDepths(D.rgcolb)[0]};rgColNew()}
 else if(D.rgcold){RGcol.pick.d=+D.rgcold;rgColNew()}
 else if(D.rgcoll){RGcol.cur=D.rgcoll;rgColSave();document.querySelectorAll('[data-rgcoll]').forEach(x=>x.classList.toggle('on',x===t));return}
 else if(D.rgcola==='raz'){if(!t.classList.contains('sure')){t.classList.add('sure');t.textContent='Sûr ?';setTimeout(()=>{if(t.isConnected){t.classList.remove('sure');t.textContent='Tout effacer'}},3000);return}RGcol.c=Array(169).fill('W')}
 else if(D.rgcola==='ok'){const g=RG[RGcol.id];let u=0,ok=0,e2=0;for(let i=0;i<169;i++){const tr=g[Math.floor(i/13)][i%13],m=RGcol.c[i];if(tr!=='W'||m!=='W'){u++;if(tr===m)ok++}if(tr!==m)e2++}
  const p=u?Math.round(ok*100/u):100;RGcol.res={p,e:e2};(RGcol.hist[RGcol.id]=RGcol.hist[RGcol.id]||[]).push(p);RGcol.hist[RGcol.id]=RGcol.hist[RGcol.id].slice(-10);
  try{(RGcol.log=RGcol.log||[]).push({t:Date.now(),id:RGcol.id,p,e:e2});RGcol.log=RGcol.log.slice(-300)}catch(e){}try{if(!rgColPar())flAdd('col',p>=100)}catch(e){}}
 else if(D.rgcola==='next')rgColNew();
 rgColSave();rgR();requestAnimationFrame(()=>scrollTo(0,D.rgcola==='ok'||D.rgcola==='next'?0:y))},true);
(function(){const s=document.createElement('style');s.textContent=`#app .rgcolw .pcch{margin:10px 2px 8px;font-size:15px}
#app .rgcolm,#app .rgcolp{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}#app .rgcolm button,#app .rgcolp button{border:1px solid var(--line,#d5dbe3);background:transparent;color:inherit;border-radius:10px;padding:6px 10px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap}
#app .rgcolm button.on,#app .rgcolp button.on{background:var(--gold,#f2c94c);border-color:var(--gold,#f2c94c);color:#1b1b1b}
#app .rgcolw .pccpal{display:flex;flex-wrap:wrap;gap:6px}#app .rgcolw .pccpal button{border:2px solid rgba(0,0,0,.12);border-radius:10px;padding:7px 11px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;opacity:.6}#app .rgcolw .pccpal button.on{opacity:1;border-color:var(--ink,#13202c);box-shadow:0 2px 8px rgba(0,0,0,.2)}
#app .rgcolw .pcchint{font-size:12px;opacity:.6;margin:7px 2px}
#app .rgcolw .pccg{display:grid;grid-template-columns:repeat(13,1fr);gap:1px;padding:2px;background:#b9c2cd;border-radius:6px;touch-action:none;user-select:none;-webkit-user-select:none;max-width:560px;margin:0 auto}
#app .rgcolw .pccg i{font-style:normal;font-size:clamp(7.5px,2.3vw,11px);font-weight:700;text-align:center;line-height:2.4;overflow:hidden;white-space:nowrap}#app .rgcolw .pccg.res i.bad{box-shadow:0 0 0 2px #e0243c inset;position:relative;z-index:1}
#app .rgcolw .pccb{display:flex;justify-content:flex-end;gap:10px;margin-top:14px}#app .rgcolw .pccb button{border:0;border-radius:12px;padding:11px 18px;font:inherit;font-weight:800;background:transparent;color:inherit;cursor:pointer;opacity:.75}#app .rgcolw .pccb button.sure{color:#e0243c;opacity:1}#app .rgcolw .pccb .main{background:var(--gold,#00819c);color:#fff;opacity:1;padding:11px 22px}
@media(max-width:400px){#app .trues .true,#app .trues.tbpf .true{padding-left:4px!important;padding-right:4px!important;font-size:12px}#app .trues{gap:1px!important}#app .rgtopb .rgcibb{padding:4px 0!important}#app .rgtopb .rgcibb svg{width:16px;height:16px}}@media(max-width:350px){#app .trues .true,#app .trues.tbpf .true{font-size:11px;padding-left:3px!important;padding-right:3px!important}}#app .rgcolw .pccr{display:flex;align-items:center;gap:14px;background:var(--card,#fff);border-radius:14px;padding:12px 14px;margin-bottom:10px;font-size:14px}#app .rgcolw .pccp{font-size:30px;font-weight:900;color:#e0243c;white-space:nowrap}#app .rgcolw .pccp.ok{color:#2a9d6a}`;document.head.appendChild(s)})();
/* ===== COLORIAGE v2 (son ask 15/12 17:34, modèle ColorRanges de spinpro, à notre style) =====
   Plateau commun au jeu libre et au parcours : en-tête (spot + tapis + badge position), Facile (seulement les actions de la range) / Difficile (toutes les actions),
   bouton Gommer, grille avec repères A K Q… en haut et à gauche, cases vides grises ; « Remplir le reste en Fold/Check », Réinitialiser (2 appuis), gros « Valider mes réponses ».
   Les cases sont stockées par ACTION (clé fold/shove/oc…), les cases laissées vides comptent comme fold. */
var RGcolNiv=0;try{RGcolNiv=+(localStorage.getItem('quizpoker.rgcolniv')||0)}catch(e){}
const rgCbTxt=k=>{const c=RGBC[k];if(!c)return'inherit';const n=parseInt(c.slice(1),16),l=(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255));return l<150?'#fff':'#13202c'};
const rgCbS=w=>w==='pc'?(PC&&PC.col):RGcol;
const rgCbSave=w=>{try{w==='pc'?pcSave():rgColSave()}catch(e){}};
const rgCbRedraw=w=>{if(w==='pc')pcColShow();else{const y=scrollY;rgR();requestAnimationFrame(()=>scrollTo(0,y))}};
function rgCbInit(S){if(!S.k||S.k.length!==169)S.k=Array(169).fill('');if(S.cur===undefined)S.cur=null}
function rgCbBoard(w,S){const id=S.id,g=RG[id],base=id.replace(/\d+$/,''),R=S.res;rgCbInit(S);
 const truth=i=>rgU(base,g[Math.floor(i/13)][i%13]);const inR=[...new Set(Array.from({length:169},(_,i)=>truth(i)))];
 const acts=RGU.map(x=>x[0]).filter(k=>RGcolNiv?true:(inR.includes(k)||k==='fold'));const lab=k=>k=='fold'?RGFOLD[base]:(RGU.find(x=>x[0]==k)||[0,k])[1];
 if(S.cur&&!acts.includes(S.cur))S.cur=null;if(S.cur===null&&!S.gom)S.cur=acts.find(k=>k!=='fold')||'fold';
 const pos=(RGCPOS[base]||[''])[0].replace('3-way ','').replace('HU ','');
 let h=`<div class="cb" data-cbw="${w}"><div class="cbh"><div><b>${rgColNom(base)} · ${id.match(/\d+$/)[0]} BB</b><span class="cbpos">${(RGCPOS[base]||[''])[0].startsWith('HU')?'HU ':''}${pos}</span></div></div>`;
 if(!R){h+=`<div class="cbniv"><button data-cbniv="0" class="${RGcolNiv?'':'on'}">Facile</button><button data-cbniv="1" class="${RGcolNiv?'on':''}">Difficile</button></div>
  <div class="cbpal">${acts.map(k=>`<button data-cbk="${k}" class="${!S.gom&&S.cur===k?'on':''}" style="background:${RGBC[k]};color:${rgCbTxt(k)}">${lab(k)}</button>`).join('')}<button data-cbk="" class="cbgom${S.gom?' on':''}">🧽 Gommer</button></div>`}
 const RK='AKQJT98765432';let t='<span></span>'+RK.split('').map(x=>`<span class="cbax">${x}</span>`).join('');
 const grid=rv=>{let t='<span></span>'+RK.split('').map(x=>`<span class="cbax">${x}</span>`).join('');
 for(let r=0;r<13;r++){t+=`<span class="cbax">${RK[r]}</span>`;for(let c=0;c<13;c++){const i=r*13+c,bad=R&&(S.k[i]||'fold')!==truth(i),k=R?(rv===1?S.k[i]:truth(i)):S.k[i];
   const cl=(k?'':'vide')+(R&&(rv===1||rv===2)&&bad?' bad':'')+(R&&rv===2&&!bad?' okc':'');
   t+=`<i data-i="${i}" class="${cl}"${k?` style="background:${RGBC[k]};color:${rgCbTxt(k)}"`:''}>${rgHand(r,c)}</i>`}}
  return`<div class="cbg${R?' res rv'+rv:''}" data-cbg="${w}">${t}</div>`};
 {const dv=R&&R.e?'2':'3',tb=(v,l)=>`<button type="button" data-cbv="${v}" class="${v===dv?'on':''}">${l}</button>`;h+=R?`<div class="cbtabs cbt3">${tb('3','Correction officielle')}${tb('2','Mes corrections')}${tb('1','Mes erreurs')}</div><div class="cbgs cbs${dv}">${grid(3)}${grid(2)}${grid(1)}</div>`:grid(0)}
 if(R){const er=[];for(let i=0;i<169;i++){const a=truth(i),m=S.k[i]||'fold';if(a!==m)er.push([rgHand(Math.floor(i/13),i%13),a,m])}
  if(er.length)h+=`<div class="cberr">${er.slice(0,12).map(([hd,a,m])=>`<div><b>${hd}</b><span class="cbch" style="background:${RGBC[a]};color:${rgCbTxt(a)}">${lab(a)}</span><span class="cbtu">tu as mis ${lab(m)}</span></div>`).join('')}${er.length>12?`<div class="muted">+ ${er.length-12} autres erreurs (voir la grille)</div>`:''}</div>`}
 if(R)h+=`<div class="cbr"><div class="cbp ${R.p>=100?'ok':''}">${R.p} %</div><div>${R.e?`<b>${R.e} erreur${R.e>1?'s':''}</b> · marquée${R.e>1?'s':''} d'une petite croix rouge`:'<b>Parfait !</b> Aucune erreur.'}</div></div>${rgMnBox(id)}<div class="cbb"><button data-cba="next" class="cbmain">${w==='pc'?'Continuer':'Range suivante'}</button></div>`;
 else h+=`<div class="cbb"><button data-cba="fill" class="cbsec">Remplir le reste en ${RGFOLD[base]}</button><button data-cba="raz" class="cbsec">Réinitialiser</button><button data-cba="ok" class="cbmain">Valider mes réponses</button></div>`;
 return h+'</div>'}
{const n0=rgColNew;rgColNew=function(){const x=n0.apply(this,arguments);RGcol.k=Array(169).fill('');RGcol.res=null;RGcol.gom=0;rgColSave();return x}}
rgColHTML=function(){if(!RG){rgLoad();return'<div class="card"><p class="muted" style="margin:0">Chargement des ranges…</p></div>'}
 if(!RGcol.id||!RG[RGcol.id])rgColNew();rgCbInit(RGcol);if(RGcol.res&&RGcol.res.v!==2)RGcol.res=null;
 const md=[['faible','À travailler'],['hasard','Au hasard'],['choix','Choisir']];
 let h=`<div class="rgcolw"><div class="rgcolm">${md.map(([k,l])=>`<button data-rgcolmd="${k}" class="${RGcol.mode===k?'on':''}">${l}</button>`).join('')}</div>`;
 if(RGcol.mode==='choix'){const b=RGcol.pick.b;h+=`<div class="rgcolp">${Object.keys(RGSP).map(x=>`<button data-rgcolb="${x}" class="${b===x?'on':''}">${rgColNom(x)}</button>`).join('')}</div>`;
  if(b)h+=`<div class="rgcolp">${rgDepths(b).map(D=>`<button data-rgcold="${D}" class="${(RGcol.pick.d||rgDepths(b)[0])===D?'on':''}">${D} BB</button>`).join('')}</div>`}
 return h+rgCbBoard('game',RGcol)+'</div>'};
pcColShow=function(){if(!PC||PC.step!=='color'||!PC.col)return;if(!RG){try{rgLoad()}catch(e){}setTimeout(pcColShow,250);return}
 const C=PC.col;if(!RG[C.id]){C.fin=1;PC.step='pre';pcStep('table');return}rgCbInit(C);if(C.res&&C.res.v!==2)C.res=null;
 let o=document.getElementById('pccol');const st=o?o.scrollTop:0;if(!o){o=document.createElement('div');o.id='pccol';document.body.appendChild(o);document.body.style.overflow='hidden'}
 o.innerHTML=rgCbBoard('pc',C);o.scrollTop=C.res?0:st};
/* v2 (son retour 18:51) : repasser sur une case déjà de cette couleur l'efface (le trait entier efface s'il commence sur une case de la couleur choisie) ;
   trait fluide : points intermédiaires entre deux mouvements (aucune case sautée quand le doigt va vite) ; chaque case ne change qu'une fois par trait */
{let P=null,W=null,X=0,Y=0,mode=0,done=null;const cellAt=(x,y)=>{const el=document.elementFromPoint(x,y);return el&&el.closest&&el.closest('[data-cbg] i')};
 const put=el=>{const S=rgCbS(W);if(!el||!S||!S.k||el.closest('[data-cbg]')!==P)return;const i=+el.dataset.i;if(done.has(i))return;done.add(i);
  const k=mode?'':(S.gom?'':S.cur);if(mode&&S.k[i]!==S.cur)return;if(S.k[i]===k)return;S.k[i]=k;
  if(k){el.classList.remove('vide');el.style.background=RGBC[k];el.style.color=rgCbTxt(k)}else{el.classList.add('vide');el.style.background='';el.style.color=''}};
 const line=(x,y)=>{const dx=x-X,dy=y-Y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/4));for(let s=1;s<=n;s++)put(cellAt(X+dx*s/n,Y+dy*s/n));X=x;Y=y};
 document.addEventListener('pointerdown',e=>{const G=e.target.closest&&e.target.closest('[data-cbg]:not(.res)');if(!G)return;e.preventDefault();P=G;W=G.dataset.cbg;done=new Set();
  const S=rgCbS(W),c0=cellAt(e.clientX,e.clientY);mode=(S&&!S.gom&&c0&&S.k&&S.k[+c0.dataset.i]===S.cur)?1:0;try{G.setPointerCapture(e.pointerId)}catch(_){}X=e.clientX;Y=e.clientY;put(c0)},true);
 document.addEventListener('pointermove',e=>{if(!P)return;e.preventDefault();const L=e.getCoalescedEvents?e.getCoalescedEvents():[];(L.length?L:[e]).forEach(q=>line(q.clientX,q.clientY))},true);
 const up=()=>{if(P){P=null;rgCbSave(W)}};document.addEventListener('pointerup',up,true);document.addEventListener('pointercancel',up,true)}
document.addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-cbniv],[data-cbk],[data-cba],[data-cbrv]');if(!t)return;const box=t.closest('[data-cbw]');if(!box)return;ev.stopPropagation();ev.preventDefault();
 const w=box.dataset.cbw,S=rgCbS(w),D=t.dataset;if(!S)return;const g=RG[S.id],base=S.id.replace(/\d+$/,'');
 if(D.cbrv!==undefined){S.rv=+D.cbrv;rgCbSave(w);rgCbRedraw(w);return}
 if(D.cbniv!==undefined){RGcolNiv=+D.cbniv;try{localStorage.setItem('quizpoker.rgcolniv',RGcolNiv)}catch(e){}rgCbRedraw(w);return}
 if(D.cbk!==undefined){if(D.cbk===''){S.gom=1}else{S.gom=0;S.cur=D.cbk}rgCbSave(w);box.querySelectorAll('[data-cbk]').forEach(x=>x.classList.toggle('on',x===t));return}
 if(D.cba==='fill'){S.k=S.k.map(k=>k||'fold');rgCbSave(w);rgCbRedraw(w);return}
 if(D.cba==='raz'){if(!t.classList.contains('sure')){t.classList.add('sure');t.textContent='Sûr ?';setTimeout(()=>{if(t.isConnected){t.classList.remove('sure');t.textContent='Réinitialiser'}},3000);return}S.k=Array(169).fill('');rgCbSave(w);rgCbRedraw(w);return}
 if(D.cba==='ok'){S.rv=null;let u=0,ok=0,e2=0;for(let i=0;i<169;i++){const tr=rgU(base,g[Math.floor(i/13)][i%13]),m=S.k[i]||'fold';if(tr!=='fold'||m!=='fold'){u++;if(tr===m)ok++}if(tr!==m)e2++}
  const p=u?Math.round(ok*100/u):100;S.res={id:S.id,p,e:e2,t:Date.now(),v:2,niv:RGcolNiv};try{rgColErrAdd(S.id,S.k)}catch(e){}try{rgColSrs(S.id,S.k)}catch(e){}
  const ess=S.n||1;(S.ps=S.ps||[]).push(p);
  if(w==='game'||(ess===1&&!S.r2)){(RGcol.hist[S.id]=RGcol.hist[S.id]||[]).push(p);RGcol.hist[S.id]=RGcol.hist[S.id].slice(-10)}
  try{(RGcol.log=RGcol.log||[]).push({t:Date.now(),id:S.id,p,e:e2,niv:RGcolNiv,ess,pc:w==='pc'?1:0,fin:S.r2?1:0});RGcol.log=RGcol.log.slice(-1000)}catch(e){}
  if(w==='game'){try{if(!rgColPar())flAdd('col',p>=100)}catch(e){}}
  rgCbSave(w);rgCbRedraw(w);if(w==='game')requestAnimationFrame(()=>scrollTo(0,0));return}
 if(D.cba==='next'){if(w==='pc'){S.fin=1;PC.step='pre';pcSave();document.getElementById('pccol')?.remove();document.body.style.overflow='';pcStep('table')}else{rgColNew();rgR();scrollTo(0,0)}}},true);
(function(){const s=document.createElement('style');s.textContent=`.cb{--cbv:color-mix(in srgb,var(--ink,#13202c) 9%,var(--card,#fff))}
.cb .cbh{display:flex;align-items:center;gap:10px;background:var(--card,#fff);border-radius:16px;padding:12px 14px;margin:10px 0}.cb .cbh div{display:flex;flex-direction:column;align-items:flex-start;gap:5px}.cb .cbh b{font-size:17px;font-weight:900;letter-spacing:.01em}
.cb .cbpos{font-size:11.5px;font-weight:900;background:var(--gold,#f2c94c);color:#1b1b1b;border-radius:6px;padding:2px 7px}
.cb .cbniv{display:flex;gap:6px;margin-bottom:8px}.cb .cbniv button{flex:1;border:1px solid var(--line,#d5dbe3);background:transparent;color:inherit;border-radius:10px;padding:7px;font:inherit;font-size:13px;font-weight:800;cursor:pointer}.cb .cbniv button.on{background:var(--ink,#13202c);color:var(--card,#fff);border-color:var(--ink,#13202c)}
.cb .cbpal{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:7px;background:var(--card,#fff);border-radius:16px;padding:10px}
.cb .cbpal button{border:2px solid transparent;border-radius:12px;padding:11px 6px;font:inherit;font-size:12.5px;font-weight:900;text-transform:uppercase;letter-spacing:.02em;cursor:pointer;opacity:.55;line-height:1.15}
.cb .cbpal button.on{opacity:1;border-color:var(--ink,#13202c);box-shadow:0 3px 10px rgba(0,0,0,.22)}.cb .cbpal .cbgom{background:transparent;color:inherit;border:2px dashed var(--line,#b9c2cd);opacity:.8}.cb .cbpal .cbgom.on{border-color:var(--ink,#13202c);border-style:dashed}
.cb .cbg{display:grid;grid-template-columns:14px repeat(13,1fr);gap:2px;margin:12px 0 4px;touch-action:none;user-select:none;-webkit-user-select:none;max-width:600px;margin-left:auto;margin-right:auto}
.cb .cbax{font-size:10px;font-weight:800;opacity:.55;display:grid;place-items:center}
.cb .cbg i{font-style:normal;font-size:clamp(7px,2.1vw,11px);font-weight:700;aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;line-height:1;border-radius:4px;overflow:hidden;white-space:nowrap;min-width:0}.cb .cbg{align-items:stretch}
.cb .cbg i.vide{background:var(--cbv);color:inherit;opacity:.8;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink,#13202c) 10%,transparent)}
.cb .cbg.res i{position:relative}.cb .cbg.res i.bad{box-shadow:0 0 0 2px #fff,0 0 0 4px #ff1f3d,0 0 10px 3px #ff1f3daa;z-index:2;transform:scale(1.06);font-weight:900}
.cb .cbg.res i.bad::after{display:none;content:'✗';position:absolute;top:0;right:1px;font-size:clamp(8px,2.4vw,12px);font-weight:900;color:#ff1f3d;line-height:1;text-shadow:0 0 2px #fff,0 0 2px #fff}
.cb .cbg.rv2 i.okc{opacity:.22}.cb .cbg.rv2 i.okc::after{display:none;content:'✓';position:absolute;bottom:0;right:1px;font-size:clamp(6px,1.8vw,9px);font-weight:900;color:#1d9a4e;line-height:1}
.cb .cbrv{display:flex;gap:4px;background:var(--card,#fff);border-radius:14px;padding:4px;margin-top:12px}.cb .cbrv button{flex:1;border:1px solid transparent;background:transparent;color:inherit;border-radius:10px;padding:9px 4px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;opacity:.7}.cb .cbrv button.on{opacity:1;border-color:var(--gold,#f2c94c);color:var(--gold,#c99a1e);background:color-mix(in srgb,var(--gold,#f2c94c) 12%,transparent)}
.cb .cberr{background:var(--card,#fff);border-radius:14px;padding:8px 12px;margin:8px 0;font-size:13.5px}.cb .cberr div{display:flex;align-items:center;gap:8px;padding:4px 0}.cb .cberr b{min-width:34px}.cb .cbch{border-radius:7px;padding:3px 8px;font-weight:900;font-size:12px;text-transform:uppercase}.cb .cbtu{opacity:.6;text-decoration:line-through;font-size:12.5px}
.cb .cbleg{display:flex;flex-wrap:wrap;gap:6px 14px;background:var(--card,#fff);border-radius:14px;padding:10px 12px;margin:8px 0;font-size:12.5px;font-weight:700;text-transform:uppercase}.cb .cbleg span{display:flex;align-items:center;gap:5px}.cb .cbleg i{width:13px;height:13px;border-radius:3px;display:inline-block;box-shadow:inset 0 0 0 1px #0003}.cb .cbleg b.ok{color:#2a9d6a}.cb .cbleg b.ko{color:#e0243c}
.cb .cbb{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:12px}.cb .cbb button{border:0;border-radius:12px;padding:13px 10px;font:inherit;font-weight:900;font-size:13px;text-transform:uppercase;cursor:pointer;background:var(--gold,#f2c94c);color:#1b1b1b}
.cb .cbb .cbsec{background:color-mix(in srgb,var(--gold,#f2c94c) 70%,var(--card,#fff))}.cb .cbb .cbsec.sure{background:#e0243c;color:#fff}.cb .cbb .cbmain{grid-column:1/-1;font-size:16px;padding:16px;color:#fff}.cb .cbpos{color:#fff!important}.cb .cbpal button[data-cbk="fold"]{border-color:var(--line,#c9d1da)}.cb .cbpal button[data-cbk="fold"].on{border-color:var(--ink,#13202c)}
.cb .cbr{display:flex;align-items:center;gap:14px;background:var(--card,#fff);border-radius:14px;padding:12px 14px;margin:8px 0;font-size:14px}.cb .cbp{font-size:30px;font-weight:900;color:#e0243c;white-space:nowrap}.cb .cbp.ok{color:#2a9d6a}
#pccol .cb{padding-bottom:20px}`;document.head.appendChild(s)})();
/* ===== CHRONO SILENCIEUX (son ask 15/12 17:53) : temps de décision dans TOUS les jeux, jamais affiché, aucun effet sur le score.
   Journal TMLOG (localStorage quizpoker.temps, synchronisé dans ranges/journal/<dev>.json sous « temps ») : {t,g:jeu,id,hd,ok,ms,pc:parcours?,p:pause>90 s}.
   g : rg = Ranges, tp = Préflop table, duo = Descente (un temps par tapis), col = Coloriage (ms = tout le coloriage, ok = %), tb = Postflop (depuis l'affichage de la décision, animation comprise). */
var TMLOG=[];try{TMLOG=JSON.parse(localStorage.getItem('quizpoker.temps'))||[]}catch(e){}
function tmAdd(o){try{o.t=Date.now();o.pc=(typeof PC!=='undefined'&&PC&&PC.step&&PC.step!=='fin')?1:0;if(o.ms>90e3)o.p=1;o.ms=Math.round(o.ms);TMLOG.push(o);if(TMLOG.length>4000)TMLOG.splice(0,TMLOG.length-4000);localStorage.setItem('quizpoker.temps',JSON.stringify(TMLOG));try{rgSyncLater()}catch(_){}}catch(e){}}
{const l0=rgLog;rgLog=function(){try{const e=RGev;if(e&&!e.duo&&e.dt!=null)tmAdd({g:e.tp?'tp':'rg',id:e.id,hd:e.hd,ok:e.a===e.g?1:0,ms:e.dt})}catch(_){}return l0.apply(this,arguments)}}
var TMduo=0;{const d0=rgDeal;rgDeal=function(){const x=d0.apply(this,arguments);TMduo=Date.now();return x}}
addEventListener('click',ev=>{try{const b=ev.target.closest&&ev.target.closest('[data-rgduo="ans"]');if(!b||!RGd||!RGd.duo||!RGd.duo.ch)return;const D=RGd.duo,i=D.ans.length;if(i>=D.ch.length)return;
 const sid=D.ch[i],base=sid.replace(/\d+$/,''),now=Date.now();tmAdd({g:'duo',id:sid,hd:rgHand(RGd.r,RGd.c),ok:b.dataset.id===rgU(base,RG[sid][RGd.r][RGd.c])?1:0,ms:now-(TMduo||now)});TMduo=now}catch(e){}},true);
{const n0=rgColNew;rgColNew=function(){const x=n0.apply(this,arguments);RGcol.t0=Date.now();rgColSave();return x}}
addEventListener('pointerdown',ev=>{try{const G=ev.target.closest&&ev.target.closest('[data-cbg]');if(!G)return;const S=rgCbS(G.dataset.cbg);if(S&&!S.t0)S.t0=Date.now()}catch(e){}},true);
addEventListener('click',ev=>{try{const b=ev.target.closest&&ev.target.closest('[data-cba="ok"]');if(!b)return;const w=b.closest('[data-cbw]').dataset.cbw,S=rgCbS(w);if(!S)return;
 setTimeout(()=>{if(S.res)tmAdd({g:'col',id:S.id,ok:S.res.p,e:S.res.e,ms:Date.now()-(S.t0||Date.now()),niv:RGcolNiv});S.t0=0;rgCbSave(w)},0)}catch(e){}},true);
var TMtb=0;{const n0=tbNew;tbNew=function(){const x=n0.apply(this,arguments);TMtb=Date.now();return x}}{const n1=tbNext;tbNext=function(){const x=n1.apply(this,arguments);TMtb=Date.now();return x}}
{const j0=tbJourSp;tbJourSp=function(sp,rg,ok){try{tmAdd({g:'tb',id:sp,rg,ok:ok?1:0,ms:Date.now()-(TMtb||Date.now())})}catch(e){}return j0.apply(this,arguments)}}
/* ===== PARCOURS v3 : COLORIAGE D'ABORD, PUIS 10 MAINS CIBLÉES (son idée 15/12 18:04) =====
   Après le quiz : coloriage d'une range peu maîtrisée / peu faite (ses mieux sues exclues), à refaire jusqu'à 100 % (3 essais max pour ne pas l'épuiser).
   Puis les 10 mains préflop sur CETTE range, tirées dans ses erreurs de coloriage et leurs voisines sur la même ligne. Puis la table.
   Une session déjà commencée à l'ancienne (préflop fait) finit comme avant. */
const PCCOLMAX=3;
function pcColPick(){const m=RGcol.mode;RGcol.mode='faible';let id=null;try{id=rgColPick()}catch(e){}RGcol.mode=m;return id}
const pcStepBase=pcStep;
pcStep=function(s){try{if(s==='pre'&&PC&&!PC.col&&!(PC.pre&&PC.pre.n)){if(!RG){try{rgLoad()}catch(_){}let k=0;const w=()=>{if(RG||k++>40){pcStep('pre')}else setTimeout(w,250)};PC.step='pre';pcSave();setTimeout(w,250);return}
  const id=pcColPick();if(id&&RG[id]){PC.faible=id;PC.col={id,k:Array(169).fill(''),n:1,errs:[],v3:1};PC.step='color';pcSave();setTimeout(pcColShow,0);return}}}catch(e){console.warn(e)}
 return pcStepBase.apply(this,arguments)};
function pcColTq(errs){const set=new Set(errs),out=[],seen=new Set(),add=k=>{if(!seen.has(k)){seen.add(k);out.push(k)}};
 const sh=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 sh(errs.slice()).forEach(add);const nb=[];errs.forEach(k=>{const[r,c]=k.split(',').map(Number);let L=[];if(r===c)L=[[r-1,c-1],[r+1,c+1]];else if(c>r)L=[[r,c-1],[r,c+1]];else L=[[r-1,c],[r+1,c]];
  L.forEach(([a,b])=>{if(a>=0&&b>=0&&a<13&&b<13&&(r===c?a===b:c>r?b>a:a>b)&&!set.has(a+','+b))nb.push(a+','+b)})});sh(nb);let fr=[];try{const id=PC&&PC.col&&PC.col.id,g=RG[id];if(g){const A=[],B=[];for(let r=0;r<13;r++)for(let c=0;c<13;c++){const k=r+','+c;if(set.has(k)||!rgFront(g,r,c))continue;(rgDur(id,r,c)?A:B).push(k)}fr=sh(A).concat(sh(B))}}catch(e){}
  for(let i=0;out.length<10&&(i<nb.length||i<fr.length);i++){if(i<nb.length)add(nb[i]);if(out.length<10&&i<fr.length)add(fr[i])}return out.slice(0,10)}
{const b0=rgCbBoard;rgCbBoard=function(w,S){let h=b0.apply(this,arguments);try{if(w==='pc'&&S&&S.v3){const n=S.n||1;
  h=h.replace('<div class="cbh"><div>',`<div class="cbh"><div><small class="cbess">Parcours · ${S.r2?'confirmation':'coloriage'} · essai ${n}/${PCCOLMAX}</small>`);
  if(S.res&&n===1&&S.p1==null){S.p1=S.res.p;pcSave()}
  if(S.res&&S.r2&&PC.colDeb!=null)h=h.replace('<div class="cbr">',`<div class="cbprog"><span>Début du parcours</span><b>${PC.colDeb} %</b><i>→</i><span>Maintenant</span><b class="${S.res.p>=100?'ok':''}">${S.res.p} %</b></div><div class="cbr">`);
  if(S.res){const fin=S.res.p>=100||n>=PCCOLMAX;h=h.replace(/<button data-cba="next"[^>]*>[^<]*<\/button>/,fin?`<button data-cba="next" class="cbmain">${S.res.p>=100?'Bravo ! ':''}Continuer : ${S.r2?'descente':'préflop'}</button>`:`<button data-cba="again" class="cbmain">Recommencer (essai ${n+1}/${PCCOLMAX})</button><div class="cbhint2">Objectif : 100 % avant de passer aux mains.</div>`)}}}catch(e){}return h}}
addEventListener('click',ev=>{try{const b=ev.target.closest&&ev.target.closest('#pccol [data-cba="again"],#pccol [data-cba="next"]');if(!b||!PC||!PC.col||!PC.col.v3)return;ev.stopImmediatePropagation();ev.preventDefault();
 const S=PC.col,g=RG[S.id],base=S.id.replace(/\d+$/,'');if(S.res){for(let i=0;i<169;i++){const tr=rgU(base,g[Math.floor(i/13)][i%13]);if((S.k[i]||'fold')!==tr){const k=Math.floor(i/13)+','+(i%13);if(!S.errs.includes(k))S.errs.push(k)}}}
 if(b.dataset.cba==='again'){S.n=(S.n||1)+1;S.k=Array(169).fill('');S.res=null;S.t0=0;pcSave();pcColShow();document.getElementById('pccol').scrollTop=0;return}
 if(S.r2){S.fin=1;PC.col2res={p1:S.p1,p:S.res&&S.res.p,n:S.n,ps:S.ps||[]};document.getElementById('pccol')?.remove();PC.step='pre';pcSave();pcStep('table');return}/* 16/12 15:10 : pcStep (et non pcStepBase) pour passer par l'étape Descente */
 S.fin=1;PC.tq=pcColTq(S.errs);document.getElementById('pccol')?.remove();document.body.style.overflow='';pcSave();
 if(PC.pre&&PC.pre.n>=(PC.pre.max||10)){PC.step='pre';pcStepBase('table')}else pcStepBase('pre')}catch(e){console.warn(e)}},true);
{const d0=rgDeal;rgDeal=function(){const x=d0.apply(this,arguments);try{if(x&&pcOn('pre')&&PC.tq&&PC.tq.length&&PC.faible&&RG[PC.faible]){const k=x.r+','+x.c;if(x.id!==PC.faible||!(PC.col&&PC.col.errs&&PC.col.errs.includes(k))){const t=PC.tq.shift();const[r,c]=t.split(',').map(Number);x.id=PC.faible;x.r=r;x.c=c;delete x.duo;pcSave()}else{const i=PC.tq.indexOf(k);if(i>=0){PC.tq.splice(i,1);pcSave()}}}}catch(e){}return x}}
(function(){const s=document.createElement('style');s.textContent=`.cb .cbess{font-size:11px;font-weight:800;opacity:.6;text-transform:uppercase;letter-spacing:.04em}.cb .cbhint2{grid-column:1/-1;text-align:center;font-size:12px;opacity:.65}`;document.head.appendChild(s)})();
/* ===== CATALOGUE DES RANGES (son ask 15/12 19:22) : carte dans Cours → page sous le menu de l'app.
   Sélecteur POSITION / SPOT (pilules, comme sa capture spinpro), puis TOUS les tableaux du spot d'un coup (vue d'ensemble, pas de choix de tapis).
   Toucher un tableau → il s'affiche en grand dessous avec son image mentale en italique (modifiable directement). État localStorage quizpoker.catnav. */
const RGCATP=[['3-way BTN',['btn']],['3-way SB',['sbbb','sblimp']],['3-way BB',['bbbtn','bbsb']],['HU SB',['husb']],['HU BB',['hubb']]];
let RGcat=(()=>{try{return JSON.parse(localStorage.getItem('quizpoker.catnav'))||{p:0,b:'btn',sel:''}}catch(e){return{p:0,b:'btn',sel:''}}})();
function rgCatGrid(id,big){const g=RG[id];let t='';for(let r=0;r<13;r++)for(let c=0;c<13;c++){const l=g[r][c];t+=`<i style="background:${l=='W'?'#fff':RGCOL[l]};color:${'NBZP'.includes(l)?'#fff':'#13202c'}">${big?rgHand(r,c):''}</i>`}return t}
function rgCatPage(k){if(!RG){try{if(!k)rgLoad()}catch(e){}if((k||0)<30){setTimeout(()=>rgCatPage((k||0)+1),200);return}}
 let p=document.getElementById('rgcat');if(!p){p=document.createElement('div');p.id='rgcat';document.body.appendChild(p);document.body.style.overflow='hidden'}
 const H=document.querySelector('header');if(H&&H.getBoundingClientRect().top<0)scrollTo(0,0);p.style.top=Math.max(0,Math.round(H?H.getBoundingClientRect().bottom:0))+'px';
 const P=RGCATP[RGcat.p]||RGCATP[0];if(!P[1].includes(RGcat.b))RGcat.b=P[1][0];const b=RGcat.b,ds=rgDepths(b).filter(D=>RG[b+D]),n=ds.length;if(RGcat.sel&&!ds.map(D=>b+D).includes(RGcat.sel))RGcat.sel='';
 try{localStorage.setItem('quizpoker.catnav',JSON.stringify(RGcat))}catch(e){}
 const used=new Set();ds.forEach(D=>RG[b+D].join('').split('').forEach(l=>used.add(l)));
 const leg=Object.entries(RGA[b]).filter(([l])=>used.has(l)).map(([l,nm])=>`<span><i style="background:${RGCOL[l]}"></i>${nm}</span>`).join('')+(used.has('W')?`<span><i style="background:#fff"></i>${RGFOLD[b]}</span>`:'');
 let h=`<div class="rgcb"><div class="rgcsel"><div class="pnl">Position</div><div class="pnpills">${RGCATP.map(([nm],i)=>`<button class="pnpi${RGcat.p===i?' on':''}" data-catp="${i}">${nm}</button>`+(i===2?'<span class="pnbr"></span>':'')).join('')}</div>
  <div class="pnl">Spot</div><div class="pnpills">${P[1].map(x=>`<button class="pnpi${b===x?' on':''}" data-catb="${x}">${RGCPOS[x][1]}</button>`).join('')}</div></div>
  <div class="rgcleg">${leg}</div>
  <div class="rgcall" style="--n:${n<=3?n:n===4?2:3}">${ds.map(D=>`<button class="rgcc${RGcat.sel===b+D?' on':''}" data-catsel="${b+D}"><b>${D} BB</b><span class="rgcg">${rgCatGrid(b+D)}</span></button>`).join('')}</div>`;
 if(RGcat.sel){const id=RGcat.sel;h+=`<div class="rgcbig" id="rgcbig"><div class="rgcbt"><b>${RGCPOS[b].join(' ')} · ${id.match(/\d+$/)[0]} BB</b><button data-catsel="">✕</button></div><div class="rgcg big">${rgCatGrid(id,1)}</div>${rgMnBox(id)}</div>`}
 else h+=`<p class="rgchint">Touche un tableau pour le voir en grand avec ton image mentale.</p>`;
 p.innerHTML=h+'</div>'}
document.addEventListener('click',e=>{const p=document.getElementById('rgcat');if(!p)return;
 if(e.target.closest('header [data-tab]')){p.remove();document.body.style.overflow='';return}
 if(!p.contains(e.target))return;const t=e.target.closest('[data-catp],[data-catb],[data-catsel]');if(!t)return;const D=t.dataset;
 if(D.catp!==undefined){RGcat.p=+D.catp;RGcat.b=RGCATP[RGcat.p][1][0];RGcat.sel=''}else if(D.catb){RGcat.b=D.catb;RGcat.sel=''}else{RGcat.sel=RGcat.sel===D.catsel?'':D.catsel}
 {const y=window.scrollY;rgCatPage();window.scrollTo(0,y)}},true);
function rgCatCard(){const app=document.getElementById('app');if(!app||typeof view==='undefined'||view!=='list'||document.getElementById('rgcato'))return;const first=app.firstElementChild;if(!first)return;
 const d=document.createElement('button');d.id='rgcato';d.innerHTML='<span>📚</span><b>Catalogue des ranges</b><small>Tous les tableaux d\'un spot d\'un coup</small><i>›</i>';d.addEventListener('click',()=>rgCatPage());app.insertBefore(d,first)}
new MutationObserver(()=>setTimeout(rgCatCard,0)).observe(document.getElementById('app')||document.body,{childList:true});setTimeout(rgCatCard,500);
(function(){const s=document.createElement('style');s.textContent=`#rgcato{display:flex;align-items:center;gap:10px;width:100%;margin:0 0 12px;padding:12px 14px;border-radius:14px;border:1px solid color-mix(in srgb,var(--gold,#00819c) 40%,transparent);background:color-mix(in srgb,var(--gold,#00819c) 10%,var(--card,#fff));color:inherit;font:inherit;cursor:pointer;text-align:left}
#rgcato span{font-size:20px}#rgcato b{font-size:14px}#rgcato small{flex:1;font-size:11.5px;opacity:.7;text-align:right}#rgcato i{font-style:normal;font-size:20px;opacity:.5}
#rgcat{position:fixed;left:0;right:0;bottom:0;z-index:8;background:var(--bg,#eef1f5);color:var(--ink,#13202c);overflow-y:auto;-webkit-overflow-scrolling:touch}
#rgcat .rgcb{padding:10px 12px 60px;max-width:700px;margin:0 auto}
#rgcat .rgcsel{display:grid;grid-template-columns:1fr;gap:5px;background:var(--card,#fff);border-radius:14px;padding:12px 10px}
#rgcat .pnl{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--gold,#c9a227);padding-top:4px}
#rgcat .pnpills{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px}#rgcat .pnbr{flex-basis:100%;height:0}
#rgcat .pnpi{border:1px solid var(--line,#d5dbe3);background:transparent;color:inherit;border-radius:10px;padding:6px 9px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap}#rgcat .pnpi.on{background:var(--gold,#f2c94c);border-color:var(--gold,#f2c94c);color:#fff}
#rgcat .rgcleg{display:flex;flex-wrap:wrap;gap:4px 12px;margin:10px 2px 6px;font-size:12px;font-weight:700}#rgcat .rgcleg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:4px;vertical-align:-1px;box-shadow:0 0 0 1px rgba(0,0,0,.15)}
#rgcat .rgcall{display:grid;grid-template-columns:repeat(var(--n,2),1fr);gap:8px}
#rgcat .rgcc{display:flex;flex-direction:column;gap:3px;padding:5px;border-radius:10px;border:2px solid transparent;background:var(--card,#fff);color:inherit;font:inherit;cursor:pointer;min-width:0}#rgcat .rgcc.on{border-color:var(--gold,#00819c)}#rgcat .rgcc b{font-size:12.5px;font-weight:900}
#rgcat .rgcg{display:grid;grid-template-columns:repeat(13,1fr);gap:1px;background:#b9c2cd;padding:1px;border-radius:4px}#rgcat .rgcg i{aspect-ratio:1/1;display:block;font-style:normal}
#rgcat .rgcg.big{gap:2px;padding:2px;border-radius:6px}#rgcat .rgcg.big i{display:flex;align-items:center;justify-content:center;font-size:clamp(7px,2.1vw,11px);font-weight:700;border-radius:3px;overflow:hidden;white-space:nowrap}
#rgcat .rgcbig{background:var(--card,#fff);border-radius:14px;padding:12px;margin-top:12px;scroll-margin-top:8px}#rgcat .rgcbt{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}#rgcat .rgcbt b{font-size:16px;font-weight:900}#rgcat .rgcbt button{border:0;background:none;color:inherit;font-size:18px;opacity:.6;cursor:pointer}
#rgcat textarea.rgmnin{display:block;width:100%;box-sizing:border-box;margin:10px 0 0;padding:4px 2px!important;border:0!important;background:transparent!important;color:inherit;font:inherit;font-style:italic;font-size:15px;line-height:1.45;resize:none;overflow:hidden;min-height:28px;outline:none;box-shadow:none!important}#rgcat textarea.rgmnin::placeholder{color:inherit;opacity:.45}
#rgcat .rgchint{font-size:12.5px;opacity:.6;text-align:center;margin:14px 0}`;document.head.appendChild(s)})();
/* ===== PAGES DANS LE FLUX (son retour 15/12 19:36 : « je peux pas réactualiser » sur le Catalogue) =====
   Catalogue (#rgcat) et coloriage du parcours (#pccol) ne sont plus des calques fixes qui bloquent le défilement de la page :
   ils prennent la place de #app dans la page normale, donc « tirer vers le bas pour actualiser » marche comme partout. */
(function(){const ids=['rgcat','pccol'];const fix=()=>{const app=document.getElementById('app');let on=false;ids.forEach(id=>{const el=document.getElementById(id);if(!el)return;on=true;
  if(app&&el.parentNode===document.body&&el.previousElementSibling!==app){app.after(el);document.body.style.overflow='';scrollTo(0,0)}else if(document.body.style.overflow==='hidden')document.body.style.overflow=''});
  document.body.classList.toggle('pgon',on)};
 new MutationObserver(fix).observe(document.body,{childList:true});fix();
 document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('header [data-tab]')){const c=document.getElementById('pccol');if(c){c.remove();fix()}}},true); // le coloriage du parcours reste en mémoire (PC.col), « Reprendre » le rouvre
 const s=document.createElement('style');s.textContent=`body.pgon #app{display:none!important}
#rgcat,#pccol{position:static!important;inset:auto!important;top:auto!important;z-index:auto!important;overflow:visible!important;min-height:calc(100vh - 60px)}
#pccol{padding:10px 12px 30px!important}`;document.head.appendChild(s)})();
/* ===== PARCOURS v4 : COLORIAGE FINAL (son choix 15/12 20:21) : après les 10 mains ciblées, la même range à recolorier (3 essais max, viser 100 %),
   avec la progression « début du parcours → maintenant ». La range n'est PAS forcée au parcours suivant (il ne veut pas rester bloqué). Puis le post-flop. */
{const s0=pcStep;pcStep=function(s){try{if(s==='table'&&PC&&PC.step==='pre'&&PC.col&&PC.col.v3&&PC.col.fin&&!PC.col.r2&&RG&&RG[PC.col.id]){
  PC.col1={p1:PC.col.p1,p:PC.col.res&&PC.col.res.p,n:PC.col.n,ps:PC.col.ps||[]};PC.colDeb=PC.col.p1!=null?PC.col.p1:(PC.col.res?PC.col.res.p:null);
  PC.col={id:PC.col.id,k:Array(169).fill(''),n:1,errs:[],v3:1,r2:1};PC.step='color';RGB=null;pcSave();setTimeout(pcColShow,0);return}}catch(e){console.warn(e)}return s0.apply(this,arguments)}}
{const e0=pcEnd;pcEnd=function(){const a=PC&&PC.col1,b=PC&&PC.col2res;const x=e0.apply(this,arguments);try{if((a||b)&&PCH.length){const L=PCH[PCH.length-1];L.col1=a;L.col2=b;pcSave()}}catch(e){}return x}}
(function(){const s=document.createElement('style');s.textContent=`.cb .cbprog{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;background:var(--card,#fff);border-radius:14px;padding:10px 12px;margin:8px 0;font-size:12.5px}.cb .cbprog b{font-size:20px;font-weight:900}.cb .cbprog b.ok{color:#2a9d6a}.cb .cbprog i{font-style:normal;font-size:18px;opacity:.5}.cb .cbprog span{opacity:.65}`;document.head.appendChild(s)})();
/* ===== ANIMATION AU CHANGEMENT DE SPOT (préflop : Ranges, Préflop, Descente, parcours) =====
   Quand une nouvelle main arrive sur un autre spot (ou un autre tapis) que la précédente, la carte s'anime
   pour qu'on remarque le changement. Rien quand on reste sur le même spot. */
var RGspD=null,RGspK=null;try{RGspK=localStorage.getItem('quizpoker.lastsp')||null}catch(e){}/* 16/12 23:36 (son ask) : mémorisé entre les jeux et les rechargements */
new MutationObserver(()=>{try{if(typeof RGd==='undefined'||!RGd||RGd===RGspD)return;const card=document.querySelector('#app .rgcard');if(!card)return;
 const id=RGd.id;if(!id)return;const base=id.replace(/\d+$/,''),prev=RGspK;RGspD=RGd;RGspK=id;try{localStorage.setItem('quizpoker.lastsp',id)}catch(e){}if(!prev||prev===id)return;
 const sp=prev.replace(/\d+$/,'')!==base;
 if(card.classList.contains('rgtpc')){/* plus visible (son retour 16/12 13:00 « je me fais trop avoir ») : bandeau doré au centre de la table + secousse + tapis qui clignote */
  const c2=sp?'rgtpsp':'rgtpbb';card.classList.remove('rgtpsp','rgtpbb','rgtpx');void card.offsetWidth;card.classList.add(c2,'rgtpx');card.querySelector('.rgtpchp')?.remove();
  const pb=+(prev.match(/\d+$/)||[0])[0],nb=+(id.match(/\d+$/)||[0])[0],t=document.createElement('div');t.className='rgtpchp'+(sp?'':' bb');
  t.innerHTML=sp?`<small>Nouveau spot</small><b>${(card.querySelector('.rgspot')||{}).textContent||''}</b>`:`<small>Tapis changé</small><b>${pb} → ${nb} BB</b>`;(card.querySelector('.tfelt')||card).appendChild(t);
  try{navigator.vibrate&&navigator.vibrate(30)}catch(e){}setTimeout(()=>{card.classList.remove(c2,'rgtpx');t.remove()},1700);return}
 const cls=sp?'rgchsp':'rgchbb';card.classList.remove('rgchsp','rgchbb');void card.offsetWidth;card.classList.add(cls);
 if(cls==='rgchsp'&&!card.querySelector('.rgchp')){const t=document.createElement('div');t.className='rgchp';t.textContent='Nouveau spot';card.appendChild(t)}
 else if(cls==='rgchbb'&&!card.querySelector('.rgchp')){const t=document.createElement('div');t.className='rgchp bb';t.textContent='Autre tapis';card.appendChild(t)}
 setTimeout(()=>{card.classList.remove(cls);card.querySelector('.rgchp')?.remove()},1400)}catch(e){}}).observe(document.body,{childList:true,subtree:true});
document.head.insertAdjacentHTML('beforeend',`<style>
#app .rgcard{position:relative}
#app .rgcard.rgchsp{animation:rgchCard .9s ease-out}
#app .rgcard.rgchsp .rgspot{animation:rgchTxt .9s ease-out;display:inline-block;transform-origin:left center}
#app .rgcard.rgchsp .rgtag{animation:rgchTxt .9s ease-out}
#app .rgcard.rgchbb .rgbb,#app .rgcard.rgchbb .rgtpst{animation:rgchTxt .9s ease-out;display:inline-block;transform-origin:left center}
#app .rgchp{position:absolute;top:-13px;left:0;right:0;margin:0 auto;width:max-content;background:var(--gold,#f2c94c);color:#1b1b1b;font-weight:900;font-size:12px;text-transform:uppercase;letter-spacing:.03em;padding:5px 10px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.25);animation:rgchPill 1.4s ease-out forwards;pointer-events:none;z-index:3}
#app .rgchp.bb{background:#4fb3c9;color:#fff}
#app .rgtpc .tfelt{overflow:hidden}
#app .rgtpc.rgtpsp .tfelt::after{content:'';position:absolute;inset:-20% auto -20% 0;width:45%;background:linear-gradient(100deg,transparent,rgba(255,240,200,.28) 45%,rgba(255,255,255,.42) 50%,rgba(255,240,200,.28) 55%,transparent);transform:translateX(-120%) skewX(-12deg);animation:rgtpShine 1.1s cubic-bezier(.4,0,.2,1) forwards;pointer-events:none}
#app .rgtpc.rgtpsp .rgtph .rgspot{animation:rgtpLab 1.2s ease-out}
#app .rgtpc.rgtpbb .teff{animation:rgtpEff 1.1s ease-out;display:inline-block}
@keyframes rgtpShine{to{transform:translateX(330%) skewX(-12deg)}}
@keyframes rgtpLab{0%{text-shadow:none}30%{text-shadow:0 0 10px rgba(242,201,76,.75);color:var(--gold,#e0a81e)}100%{text-shadow:none}}
@keyframes rgtpEff{0%{transform:scale(1)}30%{transform:scale(1.15);text-shadow:0 0 8px rgba(255,240,200,.8)}100%{transform:scale(1)}}
@keyframes rgchCard{0%{transform:translateX(26px);opacity:.2;box-shadow:0 0 0 0 var(--gold,#f2c94c)}35%{transform:translateX(-5px);opacity:1;box-shadow:0 0 0 4px var(--gold,#f2c94c)}60%{transform:translateX(2px)}100%{transform:none;box-shadow:0 0 0 0 transparent}}
@keyframes rgchTxt{0%{transform:scale(1);color:inherit}30%{transform:scale(1.18);color:var(--gold,#e0a81e)}100%{transform:scale(1)}}
@keyframes rgchPill{0%{transform:scale(.4);opacity:0}15%{transform:scale(1.12);opacity:1}25%{transform:scale(1)}80%{opacity:1}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){#app .rgcard.rgchsp,#app .rgcard .rgspot,#app .rgcard .rgbb{animation:none!important}}
</style>`);

/* ===== DOSAGE PRÉFLOP v2 (jeu libre) : moins de mains trop faciles, plus de variété =====
   L'anti-fatigue remplace 4 mains dures sur 5 par une facile. Ici, 35 % de ces mains faciles sont remplacées par une main
   « qui fait réfléchir » de la même range : tops/bottoms (frontières, même maîtrisées), mains dont l'action change beaucoup
   d'un tapis à l'autre (calculé sur les grilles, rien en dur), erreurs de coloriage récentes, en variant les actions demandées.
   Jamais en parcours, ni en Descente, ni sur une main en rattrapage/révision. */
var RGcerr={};try{RGcerr=JSON.parse(localStorage.getItem('quizpoker.colerr'))||{}}catch(e){}
function rgColErrAdd(id,k){const g=RG[id],base=id.replace(/\d+$/,''),now=Date.now(),o=RGcerr[id]=RGcerr[id]||{};
 for(let i=0;i<169;i++){const r=Math.floor(i/13),c=i%13;if((k[i]||'fold')!==rgU(base,g[r][c]))o[r+','+c]=now}
 for(const a in RGcerr){for(const c in RGcerr[a])if(now-RGcerr[a][c]>14*864e5)delete RGcerr[a][c];if(!Object.keys(RGcerr[a]).length)delete RGcerr[a]}
 try{localStorage.setItem('quizpoker.colerr',JSON.stringify(RGcerr))}catch(e){}}
var RGvolC={};function rgVol(id,r,c){const base=id.replace(/\d+$/,'');const key=base+'|'+r+','+c;if(RGvolC[key]!=null)return RGvolC[key];
 const set=new Set();try{rgDepths(base).forEach(D=>{const g=RG[base+D];if(g)set.add(rgU(base,g[r][c]))})}catch(e){}return RGvolC[key]=set.size}
var RGlastA=[],RGdos={n:0,s:0},RGdosP=.4;
{const d0=rgDeal;rgDeal=function(){const q0=RGq.slice(),now=Date.now(),ln=JSON.stringify(RGM.ln||{});const x=d0.apply(this,arguments);
 try{if(!x||x.duo||!RG||!RG[x.id]||(typeof pcOn==='function'&&pcOn('pre')))return x;const g=RG[x.id],base=x.id.replace(/\d+$/,'');RGdos.n++;
  const it=RGM.it[x.id+'|'+x.r+','+x.c];
  const garde=RGprobLast||q0.some(q=>q.id===x.id&&q.r===x.r&&q.c===x.c)||(it&&it.d<=now)||JSON.stringify(RGM.ln||{})!==ln||(RGM.cib&&RGM.cib[x.id]);
  const ce=RGcerr[x.id]||{};let y=x;
  if(!garde&&!rgDur(x.id,x.r,x.c)&&!ce[x.r+','+x.c]&&Math.random()<RGdosP){const c=[];let t=0;
   for(let r=0;r<13;r++)for(let k=0;k<13;k++){if(RGd&&RGd.id===x.id&&RGd.r===r&&RGd.c===k)continue;const v=rgVol(x.id,r,k),fr=rgFront(g,r,k),er=ce[r+','+k];
    const a=rgU(base,g[r][k]);let w=(!fr&&a==='fold')?.35:1;if(v>=3)w*=1.4;if(fr)w*=2;if(er)w*=5;if(!RGlastA.includes(a))w*=1.8;
    const i2=RGM.it[x.id+'|'+r+','+k];if(i2&&i2.d>now&&i2.b>=3)w*=.35;c.push([r,k,w]);t+=w}
   let z=Math.random()*t;for(const[r,k,w]of c){z-=w;if(z<=0){y={id:x.id,r,c:k};RGdos.s++;if(ce[r+','+k]){delete ce[r+','+k];try{localStorage.setItem('quizpoker.colerr',JSON.stringify(RGcerr))}catch(e){}}break}}}
  RGlastA.push(rgU(base,g[y.r][y.c]));RGlastA=RGlastA.slice(-3);return y}catch(e){console.warn(e)}return x}}

/* ===== COLORIAGE → RÉVISIONS ESPACÉES (sa règle 15/12 : toutes ses erreurs, de tous les jeux, dans le même suivi) =====
   Case mal coloriée = main ratée (boîte 0, revient dans 10 min puis en révision). Case juste qui était due = réussie
   (l'intervalle s'allonge). Les cases justes pas encore dues ne bougent pas. */
function rgColSrs(id,k){const g=RG[id],base=id.replace(/\d+$/,''),now=Date.now();
 for(let i=0;i<169;i++){const r=Math.floor(i/13),c=i%13,tr=rgU(base,g[r][c]),m=k[i]||'fold',key=id+'|'+r+','+c,it=RGM.it[key];
  if(m!==tr){const x=it||{b:0,n:0,ok:0};x.n++;x.b=0;x.d=now+RGIV[1];x.col=1;RGM.it[key]=x}
  else if(it&&it.d<=now){it.n++;it.ok++;it.b=Math.min(RGIV.length-1,it.b+1);it.d=now+RGIV[it.b]}}
 try{localStorage.setItem(RGMK,JSON.stringify(RGM))}catch(e){}}

/* ===== FLASHCARDS : JEU LIBRE LIMITÉ + PAGE UNIQUE (sa demande 15/12 22:47) =====
   Principe Anki : les révisions dues passent TOUJOURS en premier et sans limite (préflop) ; les quotas limitent les
   NOUVELLES questions. Un bloc par jeu, puis compte à rebours de 3 h propre à chaque jeu. Objectif 3 sessions/jour.
   Préflop 10 · Ranges 5 · Postflop 5 mains · Coloriage 1 range (3 essais) · Descente 3 séries.
   Coloriage raté après 3 essais → range PRIORITAIRE (reproposée en coloriage et en parcours, plus présente en jeu)
   jusqu'à ce qu'il la réussisse du 1er coup.
   Page unique : la page Travailler (l'île) ; en bas Stats et Cours + un bouton central qui déploie tous les jeux,
   grisés avec leur minuteur quand ils sont bloqués. Le menu du haut est caché (toujours là pour la logique). */
var FCQ={tp:10,rg:3,tb:5,col:1,duo:1},FCN={col:'Coloriage',tp:'Préflop',tb:'Postflop',rg:'Ranges',duo:'Descente'},FCORD=['col','tp','tb','rg','duo'],FCCD=3*3600e3,FCOBJ=3;
var FCS={},FCH=[],RGprio={};
try{FCS=JSON.parse(localStorage.getItem('quizpoker.fc'))||{}}catch(e){}try{FCH=JSON.parse(localStorage.getItem('quizpoker.fch'))||[]}catch(e){}try{RGprio=JSON.parse(localStorage.getItem('quizpoker.prio'))||{}}catch(e){}
const fcSave=()=>{try{localStorage.setItem('quizpoker.fc',JSON.stringify(FCS));localStorage.setItem('quizpoker.fch',JSON.stringify(FCH.slice(-1500)))}catch(e){}};
const fcPrioSave=()=>{try{localStorage.setItem('quizpoker.prio',JSON.stringify(RGprio))}catch(e){}};
const fcSt=k=>FCS[k]=FCS[k]||{n:0,ok:0,t0:0,lock:0};
function fcGame(){try{if(RGmode==='ranges'&&RGcolOn)return'col'}catch(e){}return flGame()}
function fcInPc(){try{if(!PC||!PC.step||PC.step==='fin')return false;if(PC.step==='quiz'||PC.step==='color')return true;return PC.step==='pre'?RGmode==='ranges':RGmode!=='ranges'}catch(e){return false}}
function fcDues(){const now=Date.now();try{return Object.entries(RGM.it).filter(([k,v])=>v.d<=now&&RG&&RG[k.split('|')[0]])}catch(e){return[]}}
function fcLocked(k){const s=fcSt(k);if(s.lock&&s.lock<=Date.now()){s.lock=0;fcSave()}if(!s.lock)return false;return true} /* 16/12 03:43 : plus rouvert par les révisions (sinon le bloc ne finissait jamais) */
function fcInc(k,ok){const s=fcSt(k),now=Date.now();if(s.lock>now)return;if(!s.n)s.t0=now;s.n++;if(ok)s.ok++;
 if(s.n>=FCQ[k]){FCH.push({g:k,t0:s.t0,t1:now,n:s.n,ok:s.ok});s.n=0;s.ok=0;s.lock=now+FCCD}fcSave();fcBar()}
const fcDay=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
function fcToday(){const td=fcDay(Date.now()),c={};FCORD.forEach(k=>c[k]=0);FCH.forEach(h=>{if(fcDay(h.t1)===td)c[h.g]=(c[h.g]||0)+1});return c}
const fcSess=c=>Math.min(FCOBJ,...FCORD.filter(k=>k!=='fo'||!(Date.now()<(window.FODEB||0))).map(k=>c[k]||0)); /* plafonné à 3 (son règle 16/12 16:40) */
const fcLeft=ms=>{const m=Math.max(1,Math.ceil(ms/60e3));return m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0'):m+' min'};
const fcHeure=t=>{const d=new Date(t);return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')};
/* comptage : préflop = chaque nouvelle main répondue (pas les révisions), Descente = série, Postflop = main entière */
{const r0=rgRecord;rgRecord=function(q){const d=RGd;const x=r0.apply(this,arguments);try{if(d&&!fcInPc()&&!(typeof pcOn==='function'&&pcOn('pre'))&&!RGduoOn&&RGmode==='ranges'&&!RGcolOn){const e=RGev,bon=!!(e&&e.a===e.g&&e.self!==0&&q>0);/* 16/12 03:43 : révisions comprises ; Ranges = 3 BONNES réponses ; 16/12 18:30 : sur 3 mains DIFFÉRENTES (une main revenue après erreur ne compte pas 2 fois) */if(bon){const kk=RGtpOn?'tp':'rg',st=fcSt(kk),hk=d.id+'|'+d.r+','+d.c;if(!st.n)st.vu=[];st.vu=st.vu||[];if(!st.vu.includes(hk)){st.vu.push(hk);fcInc(kk,true)}}}}catch(e){}return x}}
{const a0=flAdd;flAdd=function(k,win){const x=a0.apply(this,arguments);try{if((k==='duo'||k==='tb')&&!fcInPc()&&win)fcInc(k,true)}catch(e){}return x}}
/* révisions dues d'abord (Ranges et Préflop, jeu libre) : groupées par range pour ne pas sauter de spot en spot */
{const d0=rgDeal;rgDeal=function(){const x=d0.apply(this,arguments);try{if(!x||x.duo||RGduoOn||RGcolOn||(typeof pcOn==='function'&&pcOn('pre'))||fcInPc())return x;
 const du=fcDues();if(!du.length){if(x)x.rev=0;return x}const cur=RGd&&RGd.id;du.sort((a,b)=>((a[0].split('|')[0]===cur?0:1)-(b[0].split('|')[0]===cur?0:1))||(a[1].b-b[1].b)||(a[1].d-b[1].d));
 const[k]=du[0],[id,rc]=k.split('|'),[r,c]=rc.split(',').map(Number);if(RGd&&RGd.id===id&&RGd.r===r&&RGd.c===c&&du.length>1){const[k2]=du[1],[i2,rc2]=k2.split('|'),[r2,c2]=rc2.split(',').map(Number);return{id:i2,r:r2,c:c2,rev:1}}
 return{id,r,c,rev:1}}catch(e){console.warn(e)}return x}}
/* coloriage en jeu libre : 3 essais, puis range prioritaire si pas 100 % */
{const n0=rgColNew;rgColNew=function(){const x=n0.apply(this,arguments);try{RGcol.n=1;rgColSave()}catch(e){}return x}}
function fcColFin(S,p){const n=S.n||1;/* son règle 16/12 16:17 : moins de 90 % au 1er essai = range rabâchée partout ; 90 % ou plus au 1er essai = libérée */if(n===1&&p<90){RGprio[S.id]=Date.now();fcPrioSave()}if(p>=90&&n===1&&RGprio[S.id]){delete RGprio[S.id];fcPrioSave()}if(p<100&&n>=3){RGprio[S.id]=Date.now();fcPrioSave()}}
{const b0=rgCbBoard;rgCbBoard=function(w,S){let h=b0.apply(this,arguments);try{if(w==='game'&&S&&S.res){const n=S.n||1,fin=S.res.p>=100||n>=3;
  if(!fin)h=h.replace(/<button data-cba="next"[^>]*>[^<]*<\/button>/,`<button data-cba="gagain" class="cbmain">Recommencer (essai ${n+1}/3)</button>`);
  else if(RGprio[S.id])h=h.replace('<div class="cbr">','<div class="fcprio">⚠️ Range prioritaire : elle reviendra en coloriage et en parcours jusqu\'à ce que tu la fasses à 90 % ou plus du premier coup.</div><div class="cbr">');
  if(RGprio[S.id]&&!S.res)h=h;}
 if(w==='game'&&S&&!S.res&&(S.n||1)>1)h=h.replace(/(<b>[^<]*BB)<\/b>/,`$1 · essai ${S.n}/3</b>`);
 if(S&&RGprio[S.id]&&!S.res)h=h.replace('<span class="cbpos">','<span class="fcprb">Prioritaire</span><span class="cbpos">')}catch(e){}return h}}
addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-cba="gagain"]');if(!t)return;ev.stopImmediatePropagation();ev.preventDefault();
 RGcol.n=(RGcol.n||1)+1;RGcol.k=Array(169).fill('');RGcol.res=null;RGcol.gom=0;rgColSave();rgR();scrollTo(0,0)},true);
addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-cba="ok"]');if(!t)return;const box=t.closest('[data-cbw]');if(!box)return;const w=box.dataset.cbw;
 setTimeout(()=>{try{const S=w==='pc'?PC&&PC.col:RGcol;if(!S||!S.res)return;fcColFin(S,S.res.p);if(w==='game'&&S.res.p>=100)fcInc('col',true)}catch(e){}},0)},true);
/* priorité : coloriage (jeu et parcours) et rotation des blocs */
{const p0=rgColPick;rgColPick=function(){try{if(RGcol.mode==='faible'){const ids=Object.keys(RGprio).filter(id=>RG&&RG[id]&&id!==RGcol.id);if(ids.length)return ids.sort((a,b)=>RGprio[a]-RGprio[b])[0]}}catch(e){}return p0.apply(this,arguments)}}
{const p0=pcColPick;pcColPick=function(){try{const ids=Object.keys(RGprio).filter(id=>RG&&RG[id]);if(ids.length)return ids.sort((a,b)=>RGprio[a]-RGprio[b])[0]}catch(e){}return p0.apply(this,arguments)}}
{const b0=rgBloc;rgBloc=function(pool){const av=RGB,id=b0.apply(this,arguments);try{if(RGB&&RGB!==av&&RGB.n===0&&!fcInPc()&&Math.random()<.35){const pr=pool.filter(x=>RGprio[x]&&x!==(av&&av.id));if(pr.length){RGB.id=pr[Math.floor(Math.random()*pr.length)];RGB.hist[RGB.hist.length-1]=RGB.id;return RGB.id}}}catch(e){}return id}}
/* écran bloqué */
function fcLockHTML(k){const s=fcSt(k),c=fcToday(),left=s.lock-Date.now();
 return`<div class="card fclock"><div class="fcli">${fcIco(k)}</div><h3>${FCN[k]} : reviens plus tard</h3><p class="muted">Prochain bloc dans <b data-fcleft="${s.lock}">${fcLeft(left)}</b> (à ${fcHeure(s.lock)})</p>
 <div class="fcld">Aujourd'hui : ${c[k]||0} bloc${(c[k]||0)>1?'s':''} · sessions complètes ${fcSess(c)}/${FCOBJ}</div>${k==='rg'||k==='tp'?'<p class="muted" style="font-size:13px">Les révisions à faire rouvrent ce jeu dès qu\'il y en a.</p>':''}
 <div class="fclbs"><button class="fclb" data-fcnav="today">Retour au casino</button><button class="fclb sec" data-fcopen="1">Autres jeux</button></div></div>`}
{const t0=rTable;rTable=function(){let h=t0.apply(this,arguments);try{if(typeof h!=='string'||fcInPc())return h;const k=fcGame();if(!fcLocked(k))return h;
 if(k==='rg'||k==='tp'){if(RGans)return h}else if(k==='col'){if(RGcol&&RGcol.res)return h}else if(k==='duo'){if(RGd&&RGd.duo&&RGd.duo.ans&&RGd.duo.ans.length)return h}
 const row=(h.match(/<div class="trues[^"]*">[\s\S]*?<\/div>/)||[''])[0];return row+fcLockHTML(k)}catch(e){console.warn(e)}return h}}
/* barre du bas + bouton jeux */
const FCI={"col": "<svg viewBox=\"0 0 40 40\"><defs><linearGradient id=\"fgc\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fffaf0\"/><stop offset=\"1\" stop-color=\"#ecdcb8\"/></linearGradient><radialGradient id=\"fgf\" cx=\"50%\" cy=\"40%\" r=\"65%\"><stop offset=\"0\" stop-color=\"#2a9a86\"/><stop offset=\"1\" stop-color=\"#0f5a4c\"/></radialGradient></defs><rect x=\"4\" y=\"6\" width=\"25\" height=\"25\" rx=\"4\" fill=\"url(#fgc)\" stroke=\"#c8901a\" stroke-width=\"1\"/><rect x=\"6.5\" y=\"8.5\" width=\"6.3\" height=\"6.3\" rx=\"1.3\" fill=\"#8b1f3a\"/><rect x=\"13.8\" y=\"8.5\" width=\"6.3\" height=\"6.3\" rx=\"1.3\" fill=\"#b8283f\"/><rect x=\"21.1\" y=\"8.5\" width=\"6.3\" height=\"6.3\" rx=\"1.3\" fill=\"#e8734a\"/><rect x=\"6.5\" y=\"15.8\" width=\"6.3\" height=\"6.3\" rx=\"1.3\" fill=\"#b8283f\"/><rect x=\"13.8\" y=\"15.8\" width=\"6.3\" height=\"6.3\" rx=\"1.3\" fill=\"#e8734a\"/><rect x=\"21.1\" y=\"15.8\" width=\"6.3\" height=\"6.3\" rx=\"1.3\" fill=\"#f2c94c\"/><rect x=\"6.5\" y=\"23.1\" width=\"6.3\" height=\"6.3\" rx=\"1.3\" fill=\"#e8734a\"/><rect x=\"13.8\" y=\"23.1\" width=\"6.3\" height=\"6.3\" rx=\"1.3\" fill=\"#f2c94c\"/><rect x=\"21.1\" y=\"23.1\" width=\"6.3\" height=\"6.3\" rx=\"1.3\" fill=\"#e9e1cf\"/><g transform=\"rotate(38 30 22)\"><rect x=\"27.5\" y=\"6\" width=\"5\" height=\"17\" rx=\"2.2\" fill=\"#8b1f3a\"/><rect x=\"27.5\" y=\"21\" width=\"5\" height=\"3.5\" fill=\"#d9a21b\"/><path d=\"M27.3 24.5h5.4c.4 3.6-.9 6.8-2.7 8.6-1.8-1.8-3.1-5-2.7-8.6z\" fill=\"#b8283f\"/></g></svg>", "tp": "<svg viewBox=\"0 0 40 40\"><defs><linearGradient id=\"fgc\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fffaf0\"/><stop offset=\"1\" stop-color=\"#ecdcb8\"/></linearGradient><radialGradient id=\"fgf\" cx=\"50%\" cy=\"40%\" r=\"65%\"><stop offset=\"0\" stop-color=\"#2a9a86\"/><stop offset=\"1\" stop-color=\"#0f5a4c\"/></radialGradient></defs><ellipse cx=\"20\" cy=\"24\" rx=\"17.5\" ry=\"11\" fill=\"#5a3a1a\"/><ellipse cx=\"20\" cy=\"23\" rx=\"17.5\" ry=\"11\" fill=\"#d9a21b\"/><ellipse cx=\"20\" cy=\"23\" rx=\"15\" ry=\"8.8\" fill=\"url(#fgf)\"/><g transform=\"rotate(-12 17 17.5)\"><rect x=\"11\" y=\"9\" width=\"12\" height=\"17\" rx=\"2\" fill=\"url(#fgc)\" stroke=\"#c8901a\" stroke-width=\".9\"/><path d=\"M17 12.5c-1.8 1.8-3.1 2.6-3.1 4a1.5 1.5 0 0 0 2.6.9c-.1.9-.4 1.7-.9 2.1h2.8c-.5-.4-.8-1.2-.9-2.1a1.5 1.5 0 0 0 2.6-.9c0-1.4-1.3-2.2-3.1-4z\" fill=\"#13202c\"/></g><g transform=\"rotate(10 24 17.5)\"><rect x=\"18\" y=\"9\" width=\"12\" height=\"17\" rx=\"2\" fill=\"url(#fgc)\" stroke=\"#c8901a\" stroke-width=\".9\"/><path d=\"M24 14c-1.2-1.8-3.3-.9-2.6.9.4 1.2 2.6 2.7 2.6 2.7s2.2-1.5 2.6-2.7c.7-1.8-1.4-2.7-2.6-.9z\" fill=\"#b8283f\"/></g><circle cx=\"30\" cy=\"27\" r=\"2.6\" fill=\"#8b1f3a\" stroke=\"#f4e7c8\" stroke-width=\"1\" stroke-dasharray=\"1.2 1\"/></svg>", "tb": "<svg viewBox=\"0 0 40 40\"><defs><linearGradient id=\"fgc\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fffaf0\"/><stop offset=\"1\" stop-color=\"#ecdcb8\"/></linearGradient><radialGradient id=\"fgf\" cx=\"50%\" cy=\"40%\" r=\"65%\"><stop offset=\"0\" stop-color=\"#2a9a86\"/><stop offset=\"1\" stop-color=\"#0f5a4c\"/></radialGradient></defs><rect x=\"2\" y=\"24\" width=\"36\" height=\"12\" rx=\"6\" fill=\"url(#fgf)\"/><g transform=\"rotate(0 9 17.5)\"><rect x=\"3\" y=\"9\" width=\"12\" height=\"17\" rx=\"2\" fill=\"url(#fgc)\" stroke=\"#c8901a\" stroke-width=\".9\"/><path d=\"M9 14c-1.2-1.8-3.3-.9-2.6.9.4 1.2 2.6 2.7 2.6 2.7s2.2-1.5 2.6-2.7c.7-1.8-1.4-2.7-2.6-.9z\" fill=\"#b8283f\"/></g><g transform=\"rotate(0 20 16.5)\"><rect x=\"14\" y=\"8\" width=\"12\" height=\"17\" rx=\"2\" fill=\"url(#fgc)\" stroke=\"#c8901a\" stroke-width=\".9\"/><path d=\"M20 11.5c-1.8 1.8-3.1 2.6-3.1 4a1.5 1.5 0 0 0 2.6.9c-.1.9-.4 1.7-.9 2.1h2.8c-.5-.4-.8-1.2-.9-2.1a1.5 1.5 0 0 0 2.6-.9c0-1.4-1.3-2.2-3.1-4z\" fill=\"#13202c\"/></g><g transform=\"rotate(0 31 17.5)\"><rect x=\"25\" y=\"9\" width=\"12\" height=\"17\" rx=\"2\" fill=\"url(#fgc)\" stroke=\"#c8901a\" stroke-width=\".9\"/><path d=\"M31 14c-1.2-1.8-3.3-.9-2.6.9.4 1.2 2.6 2.7 2.6 2.7s2.2-1.5 2.6-2.7c.7-1.8-1.4-2.7-2.6-.9z\" fill=\"#b8283f\"/></g><g transform=\"translate(20 31)\"><ellipse rx=\"5.5\" ry=\"2.2\" cy=\"1\" fill=\"#6b1630\"/><ellipse rx=\"5.5\" ry=\"2.2\" fill=\"#b8283f\"/><ellipse rx=\"3\" ry=\"1.1\" fill=\"none\" stroke=\"#f4e7c8\" stroke-width=\".8\" stroke-dasharray=\"1 1\"/></g></svg>", "rg": "<svg viewBox=\"0 0 40 40\"><defs><linearGradient id=\"fgc\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fffaf0\"/><stop offset=\"1\" stop-color=\"#ecdcb8\"/></linearGradient><radialGradient id=\"fgf\" cx=\"50%\" cy=\"40%\" r=\"65%\"><stop offset=\"0\" stop-color=\"#2a9a86\"/><stop offset=\"1\" stop-color=\"#0f5a4c\"/></radialGradient></defs><rect x=\"5\" y=\"4\" width=\"30\" height=\"32\" rx=\"4\" fill=\"url(#fgc)\" stroke=\"#c8901a\" stroke-width=\"1\"/><rect x=\"8.2\" y=\"7.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#8b1f3a\"/><rect x=\"14.2\" y=\"7.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#8b1f3a\"/><rect x=\"20.2\" y=\"7.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#e8734a\"/><rect x=\"26.2\" y=\"7.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#e8734a\"/><rect x=\"8.2\" y=\"13.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#8b1f3a\"/><rect x=\"14.2\" y=\"13.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#e8734a\"/><rect x=\"20.2\" y=\"13.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#e8734a\"/><rect x=\"26.2\" y=\"13.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#f2c94c\"/><rect x=\"8.2\" y=\"19.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#e8734a\"/><rect x=\"14.2\" y=\"19.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#e8734a\"/><rect x=\"20.2\" y=\"19.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#f2c94c\"/><rect x=\"26.2\" y=\"19.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#e9e1cf\"/><rect x=\"8.2\" y=\"25.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#e8734a\"/><rect x=\"14.2\" y=\"25.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#f2c94c\"/><rect x=\"20.2\" y=\"25.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#e9e1cf\"/><rect x=\"26.2\" y=\"25.5\" width=\"5.2\" height=\"5.2\" rx=\"1\" fill=\"#e9e1cf\"/><rect x=\"8.2\" y=\"31.5\" width=\"16\" height=\"1.6\" rx=\".8\" fill=\"#c8901a\" opacity=\".6\"/></svg>", "duo": "<svg viewBox=\"0 0 40 40\"><defs><linearGradient id=\"fgc\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fffaf0\"/><stop offset=\"1\" stop-color=\"#ecdcb8\"/></linearGradient><radialGradient id=\"fgf\" cx=\"50%\" cy=\"40%\" r=\"65%\"><stop offset=\"0\" stop-color=\"#2a9a86\"/><stop offset=\"1\" stop-color=\"#0f5a4c\"/></radialGradient></defs><g transform=\"translate(7 33)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#d9a21b\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(7 30)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#d9a21b\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(7 27)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#d9a21b\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(7 24)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#d9a21b\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(7 21)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#d9a21b\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(7 18)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#d9a21b\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(7 15)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#d9a21b\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(16.5 33)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#1f7a6b\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(16.5 30)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#1f7a6b\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(16.5 27)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#1f7a6b\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(16.5 24)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#1f7a6b\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(16.5 21)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#1f7a6b\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(26 33)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#b8283f\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(26 30)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#b8283f\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(26 27)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#b8283f\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><g transform=\"translate(34.5 33)\"><ellipse rx=\"4.6\" ry=\"1.8\" cy=\"1.1\" fill=\"#00000035\"/><ellipse rx=\"4.6\" ry=\"1.8\" fill=\"#8b1f3a\"/><ellipse rx=\"2.6\" ry=\".95\" fill=\"none\" stroke=\"#fff\" stroke-width=\".6\" stroke-dasharray=\"1 .9\" opacity=\".8\"/></g><path d=\"M6 6c9 1 17 5 24 12\" fill=\"none\" stroke=\"#c8901a\" stroke-width=\"2\" stroke-linecap=\"round\"/><path d=\"M26.5 18.6l4.2.1-.6-4.1\" fill=\"none\" stroke=\"#c8901a\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"};
let FCIn=0;var fcIco=k=>{const n=++FCIn;return(FCI[k]||'').replace(/id="(fg[cf])"/g,`id="$1${n}"`).replace(/url\(#(fg[cf])\)/g,`url(#$1${n})`)};
const FCSEL={col:'[data-rgcolm]',tp:'[data-rgtpm]',tb:'[data-pf="Postflop"]',rg:'[data-pf="Préflop"]',duo:'[data-rgduom]'};
function fcView(t){/* une seule page au-dessus de l'accueil : le retour du téléphone ramène toujours au casino */
 const v=typeof view!=='undefined'?view:'today';if(t===v)return;if(t==='today'){try{if(history.state&&history.state.view&&history.state.view!=='today'){history.back();setTimeout(()=>{if(typeof view!=='undefined'&&view!=='today'){const b=document.querySelector('header nav [data-tab="today"]');if(b)b.click()}},400);return}}catch(e){}}
 if(v!=='today'&&t!=='today'){try{if(t==='table')try{localStorage.setItem('quizpoker.tbmode','table')}catch(e){}view=t;shown=false;history.replaceState({view:t,d:0},'');render();return}catch(e){}}
 const b=document.querySelector(`header nav [data-tab="${t}"]:not([data-rgnav])`);if(b)b.click()}
function fcGo(k){fcFab(0);fcView('table');
 let n=0;const tr=()=>{const b=document.querySelector('#app '+FCSEL[k]);if(b){if(fcGame()!==k||!b.classList.contains('on'))b.click();scrollTo(0,0)}else if(n++<20)setTimeout(tr,60)};setTimeout(tr,60)}
function fcNav(t){fcFab(0);fcView(t);scrollTo(0,0)}
function fcTiles(){const c=fcToday(),du=fcDues().length;return FCORD.map(k=>{const s=fcSt(k),lk=fcLocked(k),rev=(k==='rg'||k==='tp')&&s.lock>Date.now()&&du;
 const sub=lk?`Revient à ${fcHeure(s.lock)}`:rev?`${du} révision${du>1?'s':''}`:s.n?`${s.n}/${FCQ[k]}`:k==='col'?'1 range à 100 %':`${fcQLab(k)}`;
 return`<button class="fct${lk?' lk':''}${rev?' rev':''}" data-fcgo="${k}" style="--d:${FCORD.indexOf(k)*35}ms"><span class="fcti">${fcIco(k)}</span><span class="fctn">${FCN[k]}<small>${sub}</small></span>${lk?`<span class="fctm">${fcLeft(s.lock-Date.now())}</span>`:`<span class="fctc">${'●'.repeat(Math.min(FCOBJ,c[k]||0))}${'○'.repeat(Math.max(0,FCOBJ-(c[k]||0)))}</span>`}</button>`}).join('')}
function fcFab(on){const r=document.getElementById('fcsheet');if(!r)return;if(on){r.querySelector('.fcsl').innerHTML=fcTiles();const c=fcToday(),du=fcDues().length;
 r.querySelector('.fcsh').innerHTML=`<b>Flashcards</b><span>Sessions aujourd'hui <b>${fcSess(c)}/${FCOBJ}</b>${du?` · ${du} révision${du>1?'s':''} à faire`:''}</span>`}
 document.body.classList.toggle('fcopen',!!on)}
function fcBar(){if(!document.body)return;let b=document.getElementById('fcbar');
 if(!b){document.body.insertAdjacentHTML('beforeend',`<div id="fcsheet"><div class="fcbg" data-fcclose="1"></div><div class="fcpan"><div class="fcsh"></div><div class="fcsl"></div></div></div>
  <div id="fcbar"><button data-fcnav="stats"><svg viewBox="0 0 40 40" class="fcill"><defs><radialGradient id="fcgl" cx="50%" cy="80%" r="60%"><stop offset="0" stop-color="#f2c94c" stop-opacity=".35"/><stop offset="1" stop-color="#f2c94c" stop-opacity="0"/></radialGradient></defs><ellipse cx="20" cy="33" rx="17" ry="5" fill="url(#fcgl)"/><g transform="translate(8 31.0)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#b8283f"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#b8283f" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#b8283f"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(8 28.3)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#b8283f"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#b8283f" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#b8283f"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(8 25.6)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#b8283f"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#b8283f" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#b8283f"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(20 31.0)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#1f7a6b"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#1f7a6b" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#1f7a6b"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(20 28.3)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#1f7a6b"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#1f7a6b" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#1f7a6b"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(20 25.6)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#1f7a6b"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#1f7a6b" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#1f7a6b"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(20 22.9)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#1f7a6b"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#1f7a6b" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#1f7a6b"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(20 20.2)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#1f7a6b"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#1f7a6b" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#1f7a6b"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(32 31.0)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#d9a21b"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#d9a21b" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#d9a21b"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(32 28.3)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#d9a21b"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#d9a21b" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#d9a21b"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(32 25.6)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#d9a21b"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#d9a21b" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#d9a21b"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(32 22.9)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#d9a21b"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#d9a21b" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#d9a21b"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(32 20.2)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#d9a21b"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#d9a21b" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#d9a21b"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(32 17.5)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#d9a21b"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#d9a21b" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#d9a21b"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><g transform="translate(32 14.799999999999997)"><ellipse cx="0" cy="1.6" rx="5.6" ry="2.2" fill="#00000040"/><rect x="-5.6" y="-1.2" width="11.2" height="2.6" fill="#d9a21b"/><ellipse cx="0" cy="1.4" rx="5.6" ry="2.1" fill="#d9a21b" filter="brightness(.8)"/><ellipse cx="0" cy="-1.2" rx="5.6" ry="2.1" fill="#d9a21b"/><ellipse cx="0" cy="-1.2" rx="3.3" ry="1.15" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1.1" opacity=".85"/><path d="M-5.6-1.2v2.6M5.6-1.2v2.6M-2-0.2v2.4M2-0.2v2.4" stroke="#fff" stroke-width=".8" opacity=".7"/></g><path d="M5 14l9-4 7 3 13-8" fill="none" stroke="#f2c94c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M30.5 4.6l4-.6-.8 3.9" fill="none" stroke="#f2c94c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Stats</span></button>
  <button id="fcfab" data-fcfab="1" aria-label="Jeux"><svg viewBox="0 0 40 40"><defs><linearGradient id="fccd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f1e4c6"/></linearGradient></defs><g transform="rotate(-16 20 30)"><rect x="9" y="8" width="15" height="21" rx="2.4" fill="url(#fccd)" stroke="#c8901a" stroke-width=".8"/><path d="M13 12.5l1.3 2-1.3 2-1.3-2z" fill="#13202c"/></g><g transform="rotate(14 20 30)"><rect x="16" y="8" width="15" height="21" rx="2.4" fill="url(#fccd)" stroke="#c8901a" stroke-width=".8"/><path d="M23.5 15.5c-1.6-2.4-4.3-1.2-3.4 1.2.6 1.6 3.4 3.6 3.4 3.6s2.8-2 3.4-3.6c.9-2.4-1.8-3.6-3.4-1.2z" fill="#b8283f"/></g></svg><i></i></button>
  <button data-fcnav="list"><svg viewBox="0 0 40 40" class="fcill"><defs><linearGradient id="fcbk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b1f3a"/><stop offset="1" stop-color="#4a0f22"/></linearGradient><linearGradient id="fcgd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f7dc7a"/><stop offset="1" stop-color="#c8901a"/></linearGradient></defs><path d="M9 7.5h21a2 2 0 0 1 2 2v22a2 2 0 0 1-2 2H9z" fill="#efe3c8"/><path d="M9.6 30.6h21.6" stroke="#cdbb92" stroke-width=".8"/><path d="M9.6 29h21.6" stroke="#cdbb92" stroke-width=".6"/><path d="M7 6a2.5 2.5 0 0 1 2.5-2.5H29a2 2 0 0 1 2 2V28a2 2 0 0 1-2 2H9.5A2.5 2.5 0 0 0 7 32.5z" fill="url(#fcbk)"/><path d="M7 32.5A2.5 2.5 0 0 1 9.5 30" fill="none" stroke="#2a0612" stroke-width=".8"/><path d="M10.5 3.5v26.5" stroke="#2a0612" stroke-width="1" opacity=".55"/><rect x="13.5" y="7.5" width="14" height="18.5" rx="1.6" fill="none" stroke="url(#fcgd)" stroke-width="1.1"/><path d="M20.5 11.2c-2.6 2.6-4.6 3.8-4.6 5.9a2.2 2.2 0 0 0 4 1.3c-.1 1.4-.6 2.5-1.4 3.2h4c-.8-.7-1.3-1.8-1.4-3.2a2.2 2.2 0 0 0 4-1.3c0-2.1-2-3.3-4.6-5.9z" fill="url(#fcgd)"/><path d="M26 30v6l2-1.6 2 1.6v-6" fill="#d9a21b"/></svg><span>Cours</span></button></div>
  <button id="fchome" data-fcnav="today"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Accueil</button>`);b=document.getElementById('fcbar')}
 try{const v=typeof view!=='undefined'?view:'today';b.querySelectorAll('[data-fcnav]').forEach(x=>x.classList.toggle('on',x.dataset.fcnav===v));document.body.classList.toggle('fchomev',v==='today');
  let mi=document.getElementById('fcmini');if(!mi){document.body.insertAdjacentHTML('beforeend','<div id="fcmini"></div>');mi=document.getElementById('fcmini')}
  const sig=FCORD.map(k=>{const s=fcSt(k);return fcLocked(k)?k+fcLeft(s.lock-Date.now()):k}).join('|');if(mi.dataset.sig!==sig){mi.dataset.sig=sig;mi.innerHTML=FCORD.map(k=>{const s=fcSt(k),l=fcLocked(k);return`<button data-fcgo="${k}" class="${l?'lk':''}" aria-label="${FCN[k]}">${fcIco(k)}<small>${l?fcLeft(s.lock-Date.now()).replace(' h ','h'):FCN[k]}</small></button>`}).join('')}
  const lk=FCORD.filter(k=>!fcLocked(k)).length,i=b.querySelector('#fcfab i');if(i){i.textContent=lk;i.style.display=lk?'':'none'}}catch(e){}}
document.addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-fcfab],[data-fcgo],[data-fcnav],[data-fcclose],[data-fcopen]');if(!t)return;ev.preventDefault();ev.stopPropagation();const D=t.dataset;
 if(D.fcfab||D.fcopen)fcFab(!document.body.classList.contains('fcopen'));else if(D.fcclose)fcFab(0);else if(D.fcgo){if(t.classList.contains('lk')){t.classList.add('nope');setTimeout(()=>t.classList.remove('nope'),400);return}fcGo(D.fcgo)}
 else if(D.fcnav){const v=typeof view!=='undefined'?view:'';fcNav(D.fcnav)}},true);
setInterval(()=>{document.querySelectorAll('[data-fcleft]').forEach(x=>{const l=+x.dataset.fcleft-Date.now();x.textContent=l>0?fcLeft(l):'maintenant'});if(document.body.classList.contains('fcopen'))fcFab(1);fcBar();
 try{if(view==='table'&&document.querySelector('#app .fclock')&&!fcLocked(fcGame()))rgR()}catch(e){}},30e3);
new MutationObserver(()=>{if(!document.getElementById('fcbar'))fcBar();else{const v=typeof view!=='undefined'?view:'';if(document.body.dataset.fcv!==v){document.body.dataset.fcv=v;fcBar()}}}).observe(document.documentElement,{childList:true,subtree:true});
/* stats : carte Flashcards */
function fcStatsHTML(){const c=fcToday(),days=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);days.push(fcDay(d.getTime()))}
 const per={};days.forEach(d=>per[d]={n:0,ok:0,b:{}});FCH.forEach(h=>{const d=fcDay(h.t1);if(per[d]){per[d].n+=h.n;per[d].ok+=h.ok;per[d].b[h.g]=(per[d].b[h.g]||0)+1}});
 const ses=d=>Math.min(FCOBJ,...FCORD.map(k=>per[d].b[k]||0));
 return`<div class="card" id="fcstats"><div style="display:flex;justify-content:space-between;align-items:baseline"><h3 style="margin:0">Flashcards</h3><span class="muted" style="font-size:13px">Sessions aujourd'hui <b style="color:${fcSess(c)>=FCOBJ?'#2f8f5b':'var(--ink)'}">${fcSess(c)}/${FCOBJ}</b></span></div>
 <div class="fcsg">${FCORD.map(k=>{const H=FCH.filter(h=>h.g===k).slice(-10),p=H.reduce((a,h)=>a+h.n,0)?Math.round(100*H.reduce((a,h)=>a+h.ok,0)/H.reduce((a,h)=>a+h.n,0)):null;return`<div><span class="fcti">${fcIco(k)}</span><b>${FCN[k]}</b><small>${c[k]||0} bloc${(c[k]||0)>1?'s':''} aujourd'hui${p!=null?` · ${p} % (10 derniers)`:''}</small></div>`}).join('')}</div>
 <div class="fcdays">${days.map(d=>{const P=per[d],p=P.n?Math.round(100*P.ok/P.n):null,s=ses(d);return`<div title="${d}"><i style="height:${p==null?0:Math.max(6,p*.5)}px;background:${p==null?'transparent':p>=90?'#2f8f5b':p>=70?'var(--gold,#e0a81e)':'#e0574f'}"></i><b class="${s>=FCOBJ?'ok':''}">${P.n?s:'·'}</b><small>${d.split('-')[2]}</small></div>`}).join('')}</div>
 <p class="muted" style="font-size:12px;margin:6px 0 0">Barres = % de réussite du jour (révisions non comptées) · chiffre = sessions complètes (tous les jeux).</p></div>`}
new MutationObserver(()=>{try{if(typeof view==='undefined'||view!=='stats')return;const app=document.getElementById('app');if(!app||document.getElementById('fcstats'))return;
 const w=document.createElement('div');w.innerHTML=fcStatsHTML();const pc=document.getElementById('pcstats');pc?pc.after(w.firstChild):app.prepend(w.firstChild)}catch(e){}}).observe(document.documentElement,{childList:true,subtree:true});
document.head.insertAdjacentHTML('beforeend',`<style id="fcstyle">
header{display:none!important}body{padding-bottom:calc(86px + env(safe-area-inset-bottom))!important}
#app .trues>button.true{display:none!important}#app .trues{min-height:34px}
#fcbar{position:fixed;left:0;right:0;bottom:0;z-index:60;display:grid;grid-template-columns:1fr 96px 1fr;align-items:end;padding:0 18px calc(10px + env(safe-area-inset-bottom));height:72px;background:color-mix(in srgb,var(--card,#fff) 88%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-top:1px solid color-mix(in srgb,var(--ink,#13202c) 8%,transparent)}
#fcbar>button{border:0;background:none;color:var(--ink,#13202c);display:flex;flex-direction:column;align-items:center;gap:3px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;opacity:.6;padding:6px 0}
#fcbar>button svg.fcill{width:42px!important;height:42px!important;max-width:none!important;filter:drop-shadow(0 2px 3px rgba(0,0,0,.22));transition:transform .2s}#fcbar>button:active svg{transform:scale(.92)}
#fcbar>button{opacity:.92!important}#fcbar>button.on span{color:#c8901a}#fcbar>button.on svg.fcill{transform:translateY(-2px) scale(1.06)}
#fcfab{position:relative;justify-self:center;width:66px!important;height:66px;border-radius:50%!important;margin-bottom:8px;opacity:1!important;background:radial-gradient(circle at 35% 28%,#a8304f,#6b1630 60%,#3d0918)!important;box-shadow:0 8px 22px rgba(107,22,48,.5),0 0 0 2px #d9a21b,0 0 0 6px var(--bg,#eef1f5);display:grid!important;place-items:center;transition:transform .25s}
#fcfab svg{width:44px!important;height:44px!important;transition:transform .3s}body.fcopen #fcfab svg{transform:rotate(-14deg) scale(1.08)}
#fcfab i{position:absolute;top:2px;right:2px;min-width:20px;height:20px;border-radius:10px;background:#2f8f5b;color:#fff;font:900 11px/20px system-ui;font-style:normal;box-shadow:0 0 0 2px var(--bg,#eef1f5)}
#fchome{position:fixed;top:calc(10px + env(safe-area-inset-top));left:10px;z-index:55;border:0;border-radius:999px;padding:7px 13px 7px 8px;display:flex;align-items:center;gap:3px;font:inherit;font-size:13px;font-weight:800;background:color-mix(in srgb,var(--card,#fff) 90%,transparent);color:var(--ink,#13202c);box-shadow:0 2px 10px rgba(0,0,0,.12);backdrop-filter:blur(8px)}#fchome svg{width:18px;height:18px}
#fchome{display:none!important}
#fcmini{position:fixed;left:0;right:0;bottom:calc(80px + env(safe-area-inset-bottom));z-index:58;display:flex;justify-content:center;gap:6px;padding:0 10px;pointer-events:none}
body:not(.fchomev) #fcmini,body.fcopen #fcmini{display:none}
#fcmini button{pointer-events:auto;border:0;background:color-mix(in srgb,var(--card,#fff) 85%,transparent);backdrop-filter:blur(8px);border-radius:12px;padding:5px 4px 4px;width:62px;display:flex;flex-direction:column;align-items:center;gap:1px;box-shadow:0 2px 8px rgba(0,0,0,.08);font:inherit;color:var(--ink,#13202c);cursor:pointer}
#fcmini svg{width:28px;height:28px}#fcmini small{font-size:9.5px;font-weight:800;white-space:nowrap;opacity:.75}
#fcmini .lk svg{filter:grayscale(1);opacity:.4}#fcmini .lk small{color:#c8901a;opacity:1}
#fcsheet{position:fixed;inset:0;z-index:59;pointer-events:none}#fcsheet .fcbg{position:absolute;inset:0;background:rgba(10,16,24,.35);opacity:0;transition:opacity .25s;backdrop-filter:blur(2px)}
#fcsheet .fcpan{position:absolute;left:12px;right:12px;bottom:calc(92px + env(safe-area-inset-bottom));max-width:460px;margin:0 auto;background:var(--card,#fff);border-radius:22px;padding:14px;box-shadow:0 18px 50px rgba(0,0,0,.3);transform:translateY(30px) scale(.96);opacity:0;transform-origin:50% 100%;transition:transform .28s cubic-bezier(.2,.9,.3,1.2),opacity .2s}
body.fcopen #fcsheet{pointer-events:auto}body.fcopen #fcsheet .fcbg{opacity:1}body.fcopen #fcsheet .fcpan{transform:none;opacity:1}
.fcsh{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:0 4px 10px;flex-wrap:wrap}.fcsh>b{font-size:18px;font-weight:900}.fcsh span{font-size:12.5px;opacity:.75}
.fcsl{display:flex;flex-direction:column;gap:8px}
.fct{display:flex;align-items:center;gap:12px;border:0;border-radius:16px;padding:10px 12px;background:color-mix(in srgb,var(--ink,#13202c) 5%,var(--card,#fff));color:var(--ink,#13202c);font:inherit;text-align:left;cursor:pointer;opacity:0;transform:translateY(12px)}
body.fcopen .fct{animation:fcIn .32s var(--d) cubic-bezier(.2,.9,.3,1.2) forwards}@keyframes fcIn{to{opacity:1;transform:none}}
.fcti{width:44px;height:44px;border-radius:12px;background:transparent;display:grid;place-items:center;flex:none}.fcti svg{width:42px;height:42px;filter:drop-shadow(0 1.5px 2px rgba(0,0,0,.2))}
.fctn{flex:1;display:flex;flex-direction:column;font-weight:900;font-size:15.5px}.fctn small{font-weight:700;font-size:12px;opacity:.65;margin-top:1px}
.fctc{font-size:10px;letter-spacing:2px;color:#2f8f5b}
.fct.lk{opacity:1}.fct.lk .fcti{filter:grayscale(1);opacity:.45}.fct.lk .fctn{opacity:.55}.fct.lk .fctn small{opacity:1}.fctm{font-weight:900;font-size:13px;color:#c8901a;background:color-mix(in srgb,#d9a21b 16%,transparent);border-radius:999px;padding:5px 10px;white-space:nowrap}.fct.rev .fctn small{color:#e0574f;opacity:1}.fct.nope{animation:fcNo .35s}@keyframes fcNo{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.fclock{text-align:center;padding:26px 18px}.fclock h3{margin:10px 0 4px}.fcli{width:70px;height:70px;margin:0 auto;border-radius:22px;background:color-mix(in srgb,var(--ink,#13202c) 6%,var(--card,#fff));display:grid;place-items:center}.fcli svg{width:46px;height:46px}
.fclbs{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.fclb.sec{background:color-mix(in srgb,var(--ink,#13202c) 8%,var(--card,#fff))!important;color:inherit!important}
.fcld{font-size:13px;font-weight:700;margin:8px 0}.fclb{border:0;border-radius:12px;padding:12px 18px;margin-top:8px;font:inherit;font-weight:900;background:var(--gold,#f2c94c);color:#1b1b1b;cursor:pointer}
.fcprio{background:#e0574f1f;border:1.5px solid #e0574f;color:inherit;border-radius:12px;padding:10px 12px;margin:8px 0;font-size:13.5px;font-weight:700}
.fcprb{background:#e0574f;color:#fff;border-radius:6px;padding:2px 7px;font-size:11px;font-weight:900;text-transform:uppercase;margin-right:6px}
#fcstats .fcsg{display:grid;gap:6px;margin:10px 0}#fcstats .fcsg div{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;column-gap:10px;align-items:center}#fcstats .fcsg .fcti{grid-row:span 2;width:34px;height:34px}#fcstats .fcsg small{opacity:.65;font-size:12px}
#fcstats .fcdays{display:grid;grid-template-columns:repeat(14,1fr);gap:3px;align-items:end;height:84px;margin-top:6px}#fcstats .fcdays div{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;height:100%}#fcstats .fcdays i{width:70%;border-radius:3px 3px 0 0}#fcstats .fcdays b{font-size:11px}#fcstats .fcdays b.ok{color:#2f8f5b}#fcstats .fcdays small{font-size:9px;opacity:.55}
</style>`);
setTimeout(fcBar,0);

/* ===== LE DÉ (sa demande 15/12 22:57) : le bouton central devient un dé =====
   Touche → le dé est lancé, rebondit contre les bords de l'écran, et tombe sur un des jeux DISPONIBLES (pas bloqués),
   qui se lance. Faces = les 5 jeux + le pique. Petit bouton liste à côté pour choisir soi-même.
   Récompense : chaque bloc fini paie 1/3 d'une session de parcours (sans bonus). Le gain « 10 bonnes réponses
   d'affilée » du jeu libre est supprimé (remplacé par cette paie). */
window.FCdice=1;
const FCFACE={col:'rotateX(0deg) rotateY(0deg)',tp:'rotateX(0deg) rotateY(180deg)',tb:'rotateX(0deg) rotateY(-90deg)',rg:'rotateX(0deg) rotateY(90deg)',duo:'rotateX(-90deg) rotateY(0deg)'};
const FCANG={col:[0,0],tp:[0,180],tb:[0,-90],rg:[0,90],duo:[-90,0]};
function fcDieHTML(){const f=(k,cls)=>`<div class="fdf ${cls}">${k?`<span>${fcIco(k)}</span>`:'<b>♠</b>'}</div>`;
 return`<div class="fdcube">${f('col','f1')}${f('tp','f2')}${f('tb','f3')}${f('rg','f4')}${f('duo','f5')}${f('','f6')}</div>`}
function fcPay(k){try{const ST=mvStats(),F=mvFourch(ST);const x=Math.round((MVGAIN.parcours+(F.moy||0))/3/1000)*1000||Math.round((MVGAIN.parcours+(F.moy||0))/3);
 window.MVnoToast=1;try{mvGain(x,'· bloc '+FCN[k])}finally{window.MVnoToast=0}
 setTimeout(()=>{try{mvCoinFete(x,k,0);const s=document.querySelector('#mvcf small');if(s)s.textContent='Bloc '+FCN[k]+' terminé'}catch(e){}},500)}catch(e){console.warn(e)}}
{const i0=fcInc;fcInc=function(k,ok){const s=fcSt(k),av=s.lock;const x=i0.apply(this,arguments);try{if(!av&&fcSt(k).lock)fcPay(k)}catch(e){}return x}}
let FCroll=0;
function fcRoll(){if(FCroll)return;const av=FCORD.filter(k=>!fcLocked(k));if(!av.length){fcFab(1);return}FCroll=1;fcFab(0);
 const k=av[Math.floor(Math.random()*av.length)],W=innerWidth,H=innerHeight,S=76;
 const ov=document.createElement('div');ov.id='fcdice';ov.innerHTML=`<div class="fdw">${fcDieHTML()}</div><div class="fdlab"></div>`;document.body.appendChild(ov);
 const w=ov.querySelector('.fdw'),cube=ov.querySelector('.fdcube');let x=W/2-S/2,y=H-90-S/2,vx=(Math.random()<.5?-1:1)*(420+Math.random()*380),vy=-(900+Math.random()*350),rx=0,ry=0,wx=900+Math.random()*500,wy=700+Math.random()*600;
 let last=performance.now();const t0=last,D=1500;
 const step=t=>{const dt=Math.min(.033,(t-last)/1000);last=t;const q=(t-t0)/D,fr=Math.pow(.18,dt);vx*=fr;vy*=fr;x+=vx*dt;y+=vy*dt;
  let hit=0;if(x<6){x=6;vx=Math.abs(vx)*.82;hit=1}if(x>W-S-6){x=W-S-6;vx=-Math.abs(vx)*.82;hit=1}if(y<14){y=14;vy=Math.abs(vy)*.82;hit=1}if(y>H-S-100){y=H-S-100;vy=-Math.abs(vy)*.82;hit=1}
  if(hit){try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}w.classList.remove('hit');void w.offsetWidth;w.classList.add('hit')}
  rx+=wx*dt*Math.max(.15,1-q);ry+=wy*dt*Math.max(.15,1-q);w.style.transform=`translate(${x}px,${y}px)`;cube.style.transform=`rotateX(${rx}deg) rotateY(${ry}deg)`;
  if(q<1)requestAnimationFrame(step);else land()};
 const land=()=>{const[ax,ay]=FCANG[k],nx=ax+360*Math.ceil((rx-ax)/360+1),ny=ay+360*Math.ceil((ry-ay)/360+1);
  const cx=W/2-S/2,cy=H*.38-S/2;w.style.transition='transform .55s cubic-bezier(.2,.9,.3,1.15)';cube.style.transition='transform .55s cubic-bezier(.2,.9,.3,1.1)';
  w.style.transform=`translate(${cx}px,${cy}px) scale(1.5)`;cube.style.transform=`rotateX(${nx}deg) rotateY(${ny}deg)`;
  setTimeout(()=>{try{navigator.vibrate&&navigator.vibrate([20,40,30])}catch(e){}const lb=ov.querySelector('.fdlab');lb.innerHTML=`<b>${FCN[k]}</b><small>${k==='col'?'1 range à 100 %':fcQLab(k)}</small>`;lb.style.top=(H*.38+S)+'px';ov.classList.add('done')},560);
  setTimeout(()=>{ov.classList.add('out');fcGo(k);setTimeout(()=>{ov.remove();FCroll=0},350)},1700)};
 requestAnimationFrame(step)}
addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('#fcfab,[data-fclist]');if(!t)return;ev.preventDefault();ev.stopImmediatePropagation();
 fcFab(!document.body.classList.contains('fcopen'))},true);
{const b0=fcBar;fcBar=function(){const had=!!document.getElementById('fcbar');const x=b0.apply(this,arguments);try{const fab=document.getElementById('fcfab');
 if(fab&&!fab.dataset.de){fab.dataset.de=1;fab.innerHTML=`<svg viewBox="0 0 40 40"><defs><linearGradient id="fddg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#ead9b4"/></linearGradient></defs><g transform="rotate(-12 20 20)"><rect x="7" y="7" width="26" height="26" rx="6.5" fill="url(#fddg)" stroke="#c8901a" stroke-width="1.2"/>${[[13,13],[27,13],[20,20],[13,27],[27,27]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="2.6" fill="#8b1f3a"/>`).join('')}</g></svg><svg viewBox="0 0 40 40" class="fdchip"><circle cx="20" cy="20" r="15" fill="#f4e7c8" stroke="#c8901a" stroke-width="1.4"/>${[0,45,90,135,180,225,270,315].map(a=>`<rect x="18" y="5.4" width="4" height="5" rx="1" fill="#8b1f3a" transform="rotate(${a} 20 20)"/>`).join('')}<circle cx="20" cy="20" r="9.2" fill="#8b1f3a" stroke="#d9a21b" stroke-width="1"/><path d="M20 14.2c-2.3 2.3-4 3.3-4 5.1a1.9 1.9 0 0 0 3.4 1.1c-.1 1.2-.5 2.2-1.2 2.8h3.6c-.7-.6-1.1-1.6-1.2-2.8a1.9 1.9 0 0 0 3.4-1.1c0-1.8-1.7-2.8-4-5.1z" fill="#f7dc7a"/></svg><i></i>`;
  fab.insertAdjacentHTML('afterend','');const bar=document.getElementById('fcbar');if(bar&&!bar.querySelector('[data-fclist]'))bar.insertAdjacentHTML('beforeend','<button class="fclist" data-fclist="1" aria-label="Choisir un jeu"><svg viewBox="0 0 24 24"><rect x="5" y="5" width="6.2" height="6.2" rx="1.6" fill="#8b1f3a"/><rect x="12.8" y="5" width="6.2" height="6.2" rx="1.6" fill="#d9a21b"/><rect x="5" y="12.8" width="6.2" height="6.2" rx="1.6" fill="#1f7a6b"/><rect x="12.8" y="12.8" width="6.2" height="6.2" rx="1.6" fill="#e8734a"/></svg></button>')}
 const lk=FCORD.filter(k=>!fcLocked(k)).length;if(fab){fab.classList.toggle('vide',!lk);const i=fab.querySelector('i');if(i){i.textContent=lk;i.style.display=lk?'':'none'}}}catch(e){}return x}}
document.head.insertAdjacentHTML('beforeend',`<style>
#fcbar{position:fixed}#fcbar .fclist{position:absolute;left:calc(50% + 42px);bottom:calc(16px + env(safe-area-inset-bottom));width:30px;height:30px;border-radius:50%;padding:0!important;display:grid!important;place-items:center;background:linear-gradient(145deg,#fffaf0,#ecdcb8)!important;box-shadow:0 0 0 1.5px #c8901a,0 2px 6px rgba(0,0,0,.18);opacity:1!important}
#fcbar .fclist svg{width:20px!important;height:20px!important}#fcfab .fdchip{display:none}body:not(.fchomev) #fcfab svg:not(.fdchip){display:none}body:not(.fchomev) #fcfab .fdchip{display:block;animation:fdChip .4s ease-out}body:not(.fchomev) #fcfab i{display:none!important}@keyframes fdChip{from{transform:rotateY(180deg) scale(.6)}to{transform:none}}
body.fchomev #fcfab.vide{filter:grayscale(.7);opacity:.7!important}#fcfab:active svg{transform:rotate(25deg) scale(.92)}
#fcdice{position:fixed;inset:0;z-index:80;background:rgba(10,14,22,.28);backdrop-filter:blur(1.5px);perspective:700px;transition:opacity .3s}#fcdice.out{opacity:0}
#fcdice .fdw{position:absolute;left:0;top:0;width:76px;height:76px;transform-style:preserve-3d;will-change:transform}
#fcdice .fdw.hit{animation:fdHit .18s}@keyframes fdHit{50%{filter:brightness(1.25)}}
.fdcube{position:relative;width:76px;height:76px;transform-style:preserve-3d}
.fdf{position:absolute;inset:0;border-radius:14px;background:linear-gradient(145deg,#fffaf0,#ead9b4);box-shadow:inset 0 0 0 2px #c8901a,inset 0 -6px 12px rgba(139,31,58,.12);display:grid;place-items:center;backface-visibility:hidden}
.fdf span{width:46px;height:46px;display:grid;place-items:center}.fdf span svg{width:46px;height:46px}.fdf b{font-size:40px;color:#8b1f3a}
.fdf.f1{transform:translateZ(38px)}.fdf.f2{transform:rotateY(180deg) translateZ(38px)}.fdf.f3{transform:rotateY(90deg) translateZ(38px)}.fdf.f4{transform:rotateY(-90deg) translateZ(38px)}.fdf.f5{transform:rotateX(90deg) translateZ(38px)}.fdf.f6{transform:rotateX(-90deg) translateZ(38px)}
#fcdice .fdlab{position:absolute;left:0;right:0;text-align:center;opacity:0;transform:translateY(10px);transition:all .3s;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.5)}#fcdice.done .fdlab{opacity:1;transform:none}
#fcdice .fdlab b{display:block;font-size:30px;font-weight:900;color:#f7dc7a;margin-top:36px}#fcdice .fdlab small{font-size:14px;font-weight:700}
</style>`);
setTimeout(fcBar,0);

/* ===== BOUTON DES JEUX FAÇON GMAIL (sa demande 15/12 23:08 : le dé le saoule, pas de tirage ni d'animation de dé) =====
   Le bouton central déplie les jeux en colonne au-dessus de lui : rond avec l'icône + étiquette à gauche,
   grisé avec son minuteur s'il est fait. Hors accueil, une entrée « Casino » ramène à l'accueil. Plus de bouton liste. */
{const f0=fcFab;fcFab=function(on){const x=f0.apply(this,arguments);try{const sh=document.getElementById('fcsheet');if(!sh)return x;let d=sh.querySelector('.fcdial');if(!d){sh.insertAdjacentHTML('beforeend','<div class="fcdial"></div>');d=sh.querySelector('.fcdial')}
 if(on){const home=(typeof view!=='undefined'?view:'today')==='today',du=fcDues().length;let it=FCORD.slice().reverse().map((k,i)=>{const s=fcSt(k),l=fcLocked(k),rev=(k==='rg'||k==='tp')&&s.lock>Date.now()&&du;
   const sub=l?fcLeft(s.lock-Date.now()):rev?du+' révision'+(du>1?'s':''):s.n?s.n+'/'+FCQ[k]:'';
   return`<button class="fdi${l?' lk':''}" data-fcgo="${k}" style="--i:${i}"><span class="fdl">${FCN[k]}${sub?`<small>${sub}</small>`:''}</span><span class="fdc">${fcIco(k)}</span></button>`});
  if(!home)it.unshift(`<button class="fdi" data-fcnav="today" style="--i:5"><span class="fdl">Casino</span><span class="fdc">${(document.querySelector('#fcfab .fcstack')?.outerHTML||'♠').replace('class="fcstack"','')}</span></button>`);
  d.innerHTML=it.join('')}}catch(e){console.warn(e)}return x}}
document.head.insertAdjacentHTML('beforeend',`<style>
#fcbar .fclist,#fcmini{display:none!important}
#fcsheet .fcpan{display:none!important}
#fcsheet .fcdial{position:absolute;right:calc(50% - 27px);bottom:calc(96px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:flex-end;gap:12px}
#fcsheet .fdi{display:flex;align-items:center;gap:10px;border:0;background:none;padding:0;font:inherit;cursor:pointer;opacity:0;transform:translateY(16px) scale(.6);transform-origin:right center;transition:opacity .18s,transform .22s cubic-bezier(.2,.9,.3,1.3);transition-delay:calc(var(--i)*30ms)}
body.fcopen #fcsheet .fdi{opacity:1;transform:none}
#fcsheet .fdl{background:var(--card,#fff);color:var(--ink,#13202c);font-weight:900;font-size:14.5px;padding:7px 12px;border-radius:10px;box-shadow:0 3px 12px rgba(0,0,0,.22);white-space:nowrap;display:flex;flex-direction:column;align-items:flex-end;line-height:1.15}
#fcsheet .fdl small{font-size:11.5px;font-weight:800;color:#c8901a}
#fcsheet .fdc{width:54px;height:54px;border-radius:50%;background:linear-gradient(145deg,#fffaf0,#ecdcb8);box-shadow:0 0 0 1.5px #c8901a,0 4px 14px rgba(0,0,0,.28);display:grid;place-items:center;flex:none}
#fcsheet .fdc svg{width:38px;height:38px}
#fcsheet .fdi.lk .fdc svg{filter:grayscale(1);opacity:.4}#fcsheet .fdi.lk .fdl{opacity:.8}#fcsheet .fdi.lk .fdl>small{font-size:12.5px}
#fcsheet .fcbg{background:rgba(10,16,24,.5)!important}
body.fcopen #fcfab svg{transform:rotate(45deg) scale(.95)!important}
</style>`);

/* ===== BOUTON CENTRAL = PILE DE JETONS (sa demande 15/12 23:12 : pas de rond dans un rond, pas de dé) ===== */
{const b0=fcBar;fcBar=function(){const x=b0.apply(this,arguments);try{const f=document.getElementById('fcfab');if(f&&!f.dataset.stack){f.dataset.stack=1;const i=f.querySelector('i');f.innerHTML='<svg viewBox="0 0 64 64" class="fcstack"><ellipse cx="32" cy="59" rx="22" ry="4.5" fill="#000" opacity=".25"/><path d="M13 45.6 V52.0 A19 6 0 0 0 51 52.0 V45.6 Z" fill="#9c6d0a"/><rect x="14.70" y="45.60" width="2.51" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 3.21)"/><rect x="25.33" y="45.60" width="3.90" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 5.81)"/><rect x="39.35" y="45.60" width="3.60" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 5.26)"/><rect x="48.68" y="45.60" width="1.98" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 2.21)"/><ellipse cx="32" cy="45.6" rx="19" ry="6" fill="#d9a21b"/><path d="M11.399999999999999 39.2 V45.6 A19 6 0 0 0 49.4 45.6 V39.2 Z" fill="#11493f"/><rect x="13.10" y="39.20" width="2.51" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 3.21)"/><rect x="23.73" y="39.20" width="3.90" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 5.81)"/><rect x="37.75" y="39.20" width="3.60" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 5.26)"/><rect x="47.08" y="39.20" width="1.98" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 2.21)"/><ellipse cx="30.4" cy="39.2" rx="19" ry="6" fill="#1f7a6b"/><path d="M14.399999999999999 32.800000000000004 V39.2 A19 6 0 0 0 52.4 39.2 V32.800000000000004 Z" fill="#55101f"/><rect x="16.10" y="32.80" width="2.51" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 3.21)"/><rect x="26.73" y="32.80" width="3.90" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 5.81)"/><rect x="40.75" y="32.80" width="3.60" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 5.26)"/><rect x="50.08" y="32.80" width="1.98" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 2.21)"/><ellipse cx="33.4" cy="32.800000000000004" rx="19" ry="6" fill="#8b1f3a"/><path d="M12.2 26.4 V32.8 A19 6 0 0 0 50.2 32.8 V26.4 Z" fill="#11493f"/><rect x="13.90" y="26.40" width="2.51" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 3.21)"/><rect x="24.53" y="26.40" width="3.90" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 5.81)"/><rect x="38.55" y="26.40" width="3.60" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 5.26)"/><rect x="47.88" y="26.40" width="1.98" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 2.21)"/><ellipse cx="31.2" cy="26.4" rx="19" ry="6" fill="#1f7a6b"/><path d="M13.399999999999999 20.0 V26.4 A19 6 0 0 0 51.4 26.4 V20.0 Z" fill="#781627"/><rect x="15.10" y="20.00" width="2.51" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 3.21)"/><rect x="25.73" y="20.00" width="3.90" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 5.81)"/><rect x="39.75" y="20.00" width="3.60" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 5.26)"/><rect x="49.08" y="20.00" width="1.98" height="6.40" fill="#fffaf0" opacity=".9" transform="translate(0 2.21)"/><ellipse cx="32.4" cy="20.0" rx="19" ry="6" fill="#b8283f"/><g transform="translate(32.4 20.0) scale(1 0.3158)"><circle r="19" fill="#b8283f"/><rect x="-2.6" y="-18.4" width="5.2" height="5.4" rx="1.2" fill="#fffaf0" transform="rotate(22.5)"/><rect x="-2.6" y="-18.4" width="5.2" height="5.4" rx="1.2" fill="#fffaf0" transform="rotate(67.5)"/><rect x="-2.6" y="-18.4" width="5.2" height="5.4" rx="1.2" fill="#fffaf0" transform="rotate(112.5)"/><rect x="-2.6" y="-18.4" width="5.2" height="5.4" rx="1.2" fill="#fffaf0" transform="rotate(157.5)"/><rect x="-2.6" y="-18.4" width="5.2" height="5.4" rx="1.2" fill="#fffaf0" transform="rotate(202.5)"/><rect x="-2.6" y="-18.4" width="5.2" height="5.4" rx="1.2" fill="#fffaf0" transform="rotate(247.5)"/><rect x="-2.6" y="-18.4" width="5.2" height="5.4" rx="1.2" fill="#fffaf0" transform="rotate(292.5)"/><rect x="-2.6" y="-18.4" width="5.2" height="5.4" rx="1.2" fill="#fffaf0" transform="rotate(337.5)"/><circle r="12" fill="#8b1f3a" stroke="#f7dc7a" stroke-width="1.6"/><circle r="9.4" fill="none" stroke="#f7dc7a" stroke-width=".7" stroke-dasharray="2 2" opacity=".7"/><path transform="scale(.95)" d="M0-7c-3 3-5.2 4.4-5.2 6.6a2.4 2.4 0 0 0 4.3 1.4c-.1 1.6-.6 2.8-1.5 3.6h4.8c-.9-.8-1.4-2-1.5-3.6a2.4 2.4 0 0 0 4.3-1.4C5.2-2.6 3-4 0-7z" fill="#f7dc7a"/></g><ellipse cx="24.4" cy="17.6" rx="5" ry="1.1" fill="#fff" opacity=".3"/></svg>';if(i)f.appendChild(i)}}catch(e){}return x}}
document.head.insertAdjacentHTML('beforeend',`<style>#fcfab{background:none!important;box-shadow:none!important;width:84px!important;height:84px!important;margin:0!important;padding:0!important;overflow:visible;position:absolute!important;left:calc(50% - 42px);bottom:calc(8px + env(safe-area-inset-bottom))}body:not(.fchomev) #fcfab svg.fcstack{display:block!important}#fcfab .fdchip{display:none!important}#fcbar>[data-fcnav="stats"]{grid-column:1}#fcbar>[data-fcnav="list"]{grid-column:3}#fcfab svg.fcstack{width:80px!important;height:80px!important;filter:drop-shadow(0 4px 6px rgba(0,0,0,.25));transition:transform .25s cubic-bezier(.2,.9,.3,1.3)!important;transform:none!important}body.fcopen #fcfab svg.fcstack{transform:translateY(-6px) scale(1.06)!important}#fcfab:active svg.fcstack{transform:scale(.94)!important}#fcfab i{top:4px!important;right:0!important}</style>`);setTimeout(fcBar,0);

/* ===== JEUX EN BANNIÈRES SUR L'ACCUEIL (sa demande 15/12 23:14) : plus de bouton central =====
   Sous la carte « Mon casino », un carrousel horizontal de bannières (une par jeu) ; un jeu fait est grisé avec son
   compte à rebours. La barre du bas = Stats · Casino (pile de jetons, ramène à l'accueil) · Cours. */
function fcCarHTML(){const du=fcDues().length,c=fcToday();return FCORD.slice().sort((a,b)=>(fcLocked(a)?1:0)-(fcLocked(b)?1:0)).map(k=>{const s=fcSt(k),l=fcLocked(k),rev=(k==='rg'||k==='tp')&&s.lock>Date.now()&&du;
 const sub=l?`Revient dans <b data-fcleft="${s.lock}">${fcLeft(s.lock-Date.now())}</b>`:rev?`<b>${du} révision${du>1?'s':''}</b> à faire`:s.n?`En cours · ${s.n}/${FCQ[k]}`:k==='col'?'1 range à 100 %':`${fcQLab(k)}`;
 return`<button class="fcb${l?' lk':''}" data-fcgo="${k}"><span class="fcbi">${fcIco(k)}</span><span class="fcbt"><b>${FCN[k]}</b><small>${sub}</small></span><span class="fcbd">${'●'.repeat(Math.min(FCOBJ,c[k]||0))}${'○'.repeat(Math.max(0,FCOBJ-(c[k]||0)))}</span>${l?'<span class="fcbl">✓</span>':''}</button>`}).join('')}
function fcCar(){try{if(typeof view==='undefined'||view!=='today')return;const go=document.getElementById('mvgo');if(!go)return;let c=document.getElementById('fcca');
 if(!c){go.insertAdjacentHTML('afterend','<div id="fcca" style=""><div class="fcch"><b>Flashcards</b><span></span></div><div class="fccs"></div></div>');c=document.getElementById('fcca')}
 const sig=FCORD.map(k=>{const s=fcSt(k);return k+fcLocked(k)+s.n+(fcLocked(k)?fcLeft(s.lock-Date.now()):'')}).join('|')+fcDues().length;if(c.dataset.sig===sig)return;c.dataset.sig=sig;
 const sc=c.querySelector('.fccs'),x=sc.scrollLeft;sc.innerHTML=fcCarHTML();sc.scrollLeft=x;const t=fcToday();c.querySelector('.fcch span').innerHTML=`Sessions aujourd'hui <b>${fcSess(t)}/${FCOBJ}</b>`}catch(e){console.warn(e)}}
new MutationObserver(()=>fcCar()).observe(document.documentElement,{childList:true,subtree:true});setInterval(fcCar,30e3);
{const b0=fcBar;fcBar=function(){const x=b0.apply(this,arguments);try{const bar=document.getElementById('fcbar');if(bar&&!bar.querySelector('#fchb')){const st=document.querySelector('#fcfab .fcstack');
 bar.insertAdjacentHTML('beforeend',`<button id="fchb" data-fcnav="today">${st?st.outerHTML.replace('class="fcstack"','class="fcill"'):'♠'}<span>Casino</span></button>`)}
 if(bar){const v=typeof view!=='undefined'?view:'today';bar.querySelector('#fchb')?.classList.toggle('on',v==='today')}}catch(e){}return x}}
document.head.insertAdjacentHTML('beforeend',`<style>
#fcfab,#fcsheet{display:none!important}#fcbar>*{grid-row:1}#fcbar>#fchb{grid-column:2}#fcbar>#fchb svg.fcill{width:46px!important;height:46px!important}
#fcca{margin:12px -12px 0;padding:0}#fcca .fcch{display:flex;justify-content:space-between;align-items:baseline;padding:0 16px 6px}#fcca .fcch>b{font-size:16px;font-weight:900}#fcca .fcch span{font-size:12.5px;opacity:.75}
#fcca .fccs{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 16px 10px;scrollbar-width:none;-webkit-overflow-scrolling:touch}#fcca .fccs::-webkit-scrollbar{display:none}
.fcb{position:relative;flex:0 0 74%;max-width:300px;scroll-snap-align:center;display:flex;align-items:center;gap:12px;border:0;border-radius:18px;padding:14px;text-align:left;font:inherit;cursor:pointer;color:#fff;
 background:linear-gradient(135deg,#6b1630,#8b1f3a 55%,#a8304f);box-shadow:0 6px 16px rgba(107,22,48,.3),inset 0 0 0 1.5px rgba(217,162,27,.55)}
.fcb[data-fcgo="tp"]{background:linear-gradient(135deg,#0f5a4c,#1f7a6b 60%,#2a9a86);box-shadow:0 6px 16px rgba(15,90,76,.3),inset 0 0 0 1.5px rgba(217,162,27,.55)}
.fcb[data-fcgo="tb"]{background:linear-gradient(135deg,#123a5c,#24496b 60%,#2f6390);box-shadow:0 6px 16px rgba(18,58,92,.3),inset 0 0 0 1.5px rgba(217,162,27,.55)}
.fcb[data-fcgo="rg"]{background:linear-gradient(135deg,#7a4d00,#a8780e 55%,#c8901a);box-shadow:0 6px 16px rgba(122,77,0,.3),inset 0 0 0 1.5px rgba(255,240,200,.5)}
.fcb[data-fcgo="duo"]{background:linear-gradient(135deg,#3d2a5c,#5a3f86 60%,#7254a8);box-shadow:0 6px 16px rgba(61,42,92,.3),inset 0 0 0 1.5px rgba(217,162,27,.55)}
.fcbi{width:58px;height:58px;border-radius:16px;background:linear-gradient(145deg,#fffaf0,#ecdcb8);display:grid;place-items:center;flex:none;box-shadow:0 0 0 1.5px #c8901a}.fcbi svg{width:46px;height:46px}
.fcbt{flex:1;display:flex;flex-direction:column;gap:3px;min-width:0}.fcbt b{font-size:18px;font-weight:900;letter-spacing:.01em}.fcbt small{font-size:12.5px;font-weight:700;opacity:.9}.fcbt small b{font-size:12.5px;color:#f7dc7a}
.fcbd{position:absolute;right:12px;top:10px;font-size:9px;letter-spacing:2px;color:#f7dc7a}
.fcb.lk{filter:grayscale(.85) brightness(.85);opacity:.75}.fcb.lk .fcbt small b{color:#fff}
.fcbl{position:absolute;right:12px;bottom:10px;width:22px;height:22px;border-radius:50%;background:#2f8f5b;color:#fff;font-size:13px;font-weight:900;display:grid;place-items:center;filter:none}
</style>`);setTimeout(()=>{fcBar();fcCar()},0);

/* ===== ACCUEIL : LISTE « JOUER » AVEC VIGNETTES FIDÈLES (sa demande 15/12 23:22, maquette B ; icônes jugées « bébé IA ») =====
   Une carte, une ligne par jeu : vignette = vraie capture réduite du jeu (quizpoker-public/jeux/*.webp), nom, quota,
   bouton doré « Jouer » ou minuteur ⏳ si le jeu est fait (ligne grisée). */
const FCTH='https://raw.githubusercontent.com/gaetandrochon-commits/quizpoker-public/main/jeux/';
fcIco=k=>`<img class="fcth" src="${FCTH}${k}.webp" alt="" loading="lazy">`;
fcCarHTML=function(){const du=fcDues().length;return'<div class="fcl">'+FCORD.map(k=>{const s=fcSt(k),l=fcLocked(k),rev=(k==='rg'||k==='tp')&&s.lock>Date.now()&&du;
 const q=k==='col'?'1 range à 100 %':`${fcQLab(k)}`,sub=rev?`${du} révision${du>1?'s':''} à faire`:s.n&&!l?`En cours · ${s.n}/${FCQ[k]}`:q;
 return`<button class="fclr${l?' lk':''}" data-fcgo="${k}"><span class="fcli2">${fcIco(k)}</span><span class="fcln"><b>${FCN[k]}</b><small>${sub}</small></span>${l?`<span class="fclt">⏳ <b data-fcleft="${s.lock}">${fcLeft(s.lock-Date.now())}</b></span>`:'<span class="fclg">Jouer</span>'}</button>`}).join('')+'</div>'};
document.head.insertAdjacentHTML('beforeend',`<style>
body.fchomev #app{display:flex;flex-direction:column}body.fchomev #app>*{order:5}body.fchomev #pcbar{order:0}body.fchomev #pcgo,body.fchomev #pcres{order:1}body.fchomev #fcca{order:2}body.fchomev #mvgo{order:3}body.fchomev #mvnx2{order:4}#fcca{margin:0 0 14px!important}#fcca .fcch{padding:0 4px 8px!important}#fcca .fccs{display:block!important;overflow:visible!important;padding:0!important}
.fcl{background:var(--card,#fff);border-radius:18px;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(217,162,27,.4)}
.fclr{width:100%;border:0;background:none;color:inherit;font:inherit;display:flex;align-items:center;gap:12px;padding:4px 12px;text-align:left;cursor:pointer;border-top:1px solid color-mix(in srgb,var(--ink,#13202c) 8%,transparent)}.fclr:first-child{border-top:0}
.fcli2{width:56px;height:42px;border-radius:9px;overflow:hidden;flex:none;box-shadow:0 0 0 1px rgba(217,162,27,.55),0 2px 6px rgba(0,0,0,.25);background:#13202c}.fcli2 img{width:100%;height:100%;object-fit:cover;display:block}
.fcln{flex:1;display:flex;flex-direction:column;min-width:0}.fcln b{font-size:15.5px;font-weight:900}.fcln small{font-size:12px;opacity:.6;font-weight:700}
.fclg{background:linear-gradient(180deg,#f7dc7a,#d9a21b);color:#3a2600;font-weight:900;font-size:13px;padding:7px 15px;border-radius:999px;box-shadow:0 2px 6px rgba(217,162,27,.35)}
.fclt{color:#c8901a;font-weight:900;font-size:13px;white-space:nowrap}.fclt b{font-weight:900}
.fclr.lk .fcli2,.fclr.lk .fcln{opacity:.4;filter:grayscale(1)}
@media (max-height:820px){.fcli2{width:48px!important;height:36px!important}.fclr{padding:3px 12px!important}.fcln b{font-size:14.5px!important}.fcln small{font-size:11.5px!important}#fcca{margin:0 0 8px!important}body.fchomev #mvgo{padding:7px 12px!important}body.fchomev #mvnx2{margin-top:0!important}}
@media (max-height:820px){body.fchomev #mvnx2 .mvpx+.mvpx{display:none!important}.fclg{padding-top:6px!important;padding-bottom:6px!important}}
@media (max-height:700px){body.fchomev #mvnx2{display:none!important}}
.fcth{width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block}.fcti,.fcli{overflow:hidden}.fcli{width:96px!important;height:72px!important;border-radius:14px!important}.fcti{border-radius:9px!important;width:48px!important;height:36px!important}
</style>`);

/* ===== 5 ÉCRANS À GLISSER : Stats · Travail · Jeux · Casino · Cours (son choix 15/12 23:44, maquette « A ») =====
   Plus de menu du bas : un titre en haut (écran courant + voisins), on glisse ou on touche un nom. Travail / Jeux / Casino = sous-écrans de l'accueil.
   Jeux = paquet de cartes (vraies captures) + contour de progression vers les 3 sessions du jour sur chaque jeu (son idée 23:44). */
const FS5=['stats','trav','jeux','list'],/* page Casino supprimée (son 16/12 01:13) */FS5N={stats:'Stats',trav:'Travail',jeux:'Jeux',cas:'Casino',list:'Cours'};
let FSsub='trav',FSsel=null;
const fsQuiz=()=>{try{return view==='today'&&typeof sess!=='undefined'&&sess&&!sess.over&&!window.FSaway}catch(e){return false}};
function fsCur(){const v=typeof view!=='undefined'?view:'today';return v==='stats'?'stats':v==='list'?'list':v==='table'?'jeux':FSsub}
function fsGo(s){if(!FS5.includes(s))return;fsMemo.c={};const v=typeof view!=='undefined'?view:'today';
 if(s==='stats'||s==='list'){if(v!==s)fcView(s)}else{FSsub=s;try{localStorage.setItem('quizpoker.fs',s)}catch(e){}if(v!=='today')fcView('today')}
 setTimeout(()=>{fsMount();scrollTo(0,0)},0)}
const FSIMG=k=>FCTH+k+'-g.webp';
/* anneau des mini-jeux (son ask 16/12 16:28) : 1-3 séries = vert qui se remplit ; 4e, 5e, 6e série = or par-dessus le vert plein (perfectionnement, pas un objectif) */
function fsRingJ(n,sz,w){/* son choix 16/12 16:35 : pas d'or au-delà de 3, l'anneau reste vert plein */return fsRing(Math.min(1,n/FCOBJ),sz,w,'#3fae6c');const r=(sz-w)/2,C=2*Math.PI*r,g=Math.min(1,(n-FCOBJ)/FCOBJ);
 return fsRing(1,sz,w,'#3fae6c').replace('</svg>',`<circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="#f2b84b" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(C*g).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${sz/2} ${sz/2})"/></svg>`)}
function fsRing(p,sz,w,col){const r=(sz-w)/2,C=2*Math.PI*r;return`<svg class="fsrg" viewBox="0 0 ${sz} ${sz}" width="${sz}" height="${sz}"><circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="${w}"/>${p>0?`<circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="${col||'#f2b84b'}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(C*Math.min(1,p)).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${sz/2} ${sz/2})"/>`:''}</svg>`}
function fsHd(cur){return FS5.map(s=>`<button data-fs="${s}" class="${s===cur?'on':''}">${FS5N[s]}</button>`).join('')}
function fsSub(k){const s=fcSt(k),du=fcDues().length;if(fcLocked(k))return`Revient à ${fcHeure(s.lock)}`;if((k==='rg'||k==='tp')&&s.lock>Date.now()&&du)return`${du} révision${du>1?'s':''}`;
 if(s.n)return`${s.n}/${FCQ[k]} · en cours`;return k==='col'?'1 range à 100 %':`${fcQLab(k)}`}
/* --- Travail --- */
function fsTravHTML(){let n=0,r=0,run=false;try{n=pcJour();r=pcReste();run=pcOn()}catch(e){}const rest=Math.max(0,PCOBJ-n);
 const st=[['q','Quiz'],['col','Coloriage'],['tp','Préflop'],['tb','Table']].map(([k,l])=>`<div class="fsst"><span>${k==='q'?'<i>?</i>':`<img src="${FCTH}${k}.webp" alt="">`}</span>${l}</div>`).join('');
 return`<span class="fsk">Parcours du jour</span><h1 class="fsh1">${run?'Parcours<br>en cours':n>=PCOBJ?'Objectif<br>atteint ✓':`Encore ${rest}<br>parcours`}</h1>
 <div class="fsbig">${fsRing(n/PCOBJ,220,16)}<div><b>${n}</b><span>sur ${PCOBJ}</span></div></div>
 ${!run&&r>0?`<p class="fsnx">Prochain à <b>${pcHm(Date.now()+r)}</b></p>`:''}`}
/* --- Jeux --- */
function fsJeuxHTML(){const c=fcToday(),ses=fcSess(c),du=fcDues().length,av=FCORD.filter(k=>!fcLocked(k));
 const byLock=FCORD.slice().sort((a,b)=>(fcSt(a).lock||0)-(fcSt(b).lock||0));let top=FSsel&&FCORD.includes(FSsel)?FSsel:(av.find(k=>(k==='rg'||k==='tp')&&du)||av[0]||byLock[0]);
 const others=av.filter(k=>k!==top).concat(byLock.filter(k=>k!==top&&!av.includes(k))).slice(0,2);
 const lk=fcLocked(top),s=fcSt(top),cn=Math.min(FCOBJ,c[top]||0),rev=(top==='rg'||top==='tp')&&du;
 const back=others.map((k,i)=>`<div class="fssc fsbk${i}"><img src="${FSIMG(k)}" alt=""></div>`).reverse().join('');
 const front=lk?`<div class="fssc fsfr fslk"><div class="fsdos"><em>♠</em><b data-fcleft="${s.lock}">${fcLeft(s.lock-Date.now())}</b><span>${FCN[top]} ✓ · revient à ${fcHeure(s.lock)}</span></div></div>`
  :`<div class="fssc fsfr"><img src="${FSIMG(top)}" alt="">${rev?`<span class="fsrev">${du} révision${du>1?'s':''}</span>`:''}<span class="fsprg">${fsRingJ(c[top]||0,46,5)}<b>${cn}/${FCOBJ}</b></span><div class="fsb"><h4>${FCN[top]}</h4><p>${fsSub(top)}</p><button class="fsplay" data-fcgo="${top}">Jouer</button></div></div>`;
 const mini=FCORD.map(k=>{const l=fcLocked(k),n=Math.min(FCOBJ,c[k]||0);return`<button class="fsmi${l?' lk':''}${k===top?' on':''}" data-fssel="${k}"><span class="fsmr">${fsRingJ(c[k]||0,64,4)}<img src="${FCTH}${k}.webp" alt=""></span><small>${l?fcLeft(fcSt(k).lock-Date.now()).replace(' h ','h'):FCN[k]}</small></button>`}).join('');
 return`<span class="fsk">Flashcards · ${ses}/${FCOBJ} sessions aujourd'hui</span><h1 class="fsh1">${ses>=FCOBJ?'Tout est fait pour aujourd\'hui':av.length?'À toi de jouer':'Reviens à '+fcHeure(Math.min(...FCORD.map(k=>fcSt(k).lock||Infinity)))}</h1>
 <div class="fsstack">${back}${front}</div><div class="fsmini">${mini}</div><p class="fsleg">Le contour de chaque jeu se remplit à chaque bloc fini : 3 blocs = objectif du jour.</p>`}
/* --- Casino --- */
function fsCasHTML(){let e=0,nm='Tripot',im='',val=0,par=0,bar='';try{const n=mvCasN()||1;nm=MV_ITEM[mvCC(n)][0];im=mvTh(mvCC(n));e=MVS.e;val=mvValeur();const ST=mvStats(),F=mvFourch(ST);par=F.moy+MVGAIN.parcours;bar=mvBarre()}catch(x){}
 return`<span class="fsk">Mon casino · ${nm}</span><div class="fsmoney">${mvFmt(e)}</div><span class="fsmsub">à dépenser · ≈ ${mvFmt(par)} par session</span>
 <button class="fsisl" data-mvopen="1">${im?`<img src="${im}" alt="">`:'<i>♠</i>'}</button>
 <div class="fsval">Valeur de l'île <b>${mvFmt(val)}</b>${bar}</div><button class="fsenter" data-mvopen="1">Entrer dans mon île</button>`}
/* --- Stats (en-tête) --- */
function fsStatHTML(){const day=t=>{const d=new Date(t);d.setHours(0,0,0,0);return+d},D0=day(Date.now()),per={};for(let i=0;i<14;i++)per[D0-i*864e5]={n:0,ok:0};
 const L=(TMLOG||[]).filter(x=>x.g!=='col');L.forEach(x=>{const d=per[day(x.t)];if(d){d.n++;if(x.ok)d.ok++}});
 const wk=(a,b)=>{let n=0,o=0;for(let i=a;i<b;i++){const d=per[D0-i*864e5];n+=d.n;o+=d.ok}return n?Math.round(100*o/n):null},w1=wk(0,7),w0=wk(7,14);
 let streak=0;for(let i=0;i<60;i++){const t=D0-i*864e5,any=(TMLOG||[]).some(x=>day(x.t)===t)||(PCH||[]).some(p=>day(p.fin)===t);if(any)streak++;else if(i>0)break}
 const pc7=(PCH||[]).filter(p=>p.fin>=D0-6*864e5).length;let fs7=0;for(let i=0;i<7;i++){const t=D0-i*864e5,b={};(FCH||[]).forEach(h=>{if(day(h.t1)===t)b[h.g]=(b[h.g]||0)+1});fs7+=Math.min(...FCORD.map(k=>b[k]||0))}
 const bars=Array.from({length:14},(_,i)=>{const d=per[D0-(13-i)*864e5],p=d.n?d.ok/d.n:0;return`<i class="${i>=7?'g':''}" style="height:${d.n?Math.max(8,p*100):4}%"></i>`}).join('');
 const by={};(RGLOG||[]).filter(x=>x.t>=D0-13*864e5&&x.id).forEach(x=>{const o=by[x.id]=by[x.id]||{n:0,ok:0};o.n++;if(x.a===x.g)o.ok++});
 const lab=id=>{const b=id.replace(/\d+$/,''),sp=RGSP[b];return(sp?(sp[0]==='HU'?'HU '+sp[1]:sp[1]):b).replace(/ \([^)]*\)/,'')+' · '+id.slice(b.length)+' BB'};
 const weak=Object.entries(by).filter(([,o])=>o.n>=8).map(([id,o])=>[id,Math.round(100*o.ok/o.n)]).sort((a,b)=>a[1]-b[1]).slice(0,3);
 return`<span class="fsk">Ma progression</span><h1 class="fsh1">Cette semaine</h1>
 <div class="fshero"><b>${w1==null?'–':w1}<small>%</small></b><span>de bonnes réponses${w1!=null&&w0!=null?`<br><em class="${w1>=w0?'up':'dn'}">${w1>=w0?'▲ +':'▼ '}${w1-w0} pts</em> vs semaine dernière`:''}</span></div>
 <div class="fsbars">${bars}</div><div class="fsbl"><span>il y a 14 j</span><span>aujourd'hui</span></div>
 <div class="fspills"><div><b>🔥 ${streak}</b><span>jour${streak>1?'s':''} de suite</span></div><div><b>${pc7}</b><span>parcours (7 j)</span></div><div><b>${fs7}</b><span>sessions flash (7 j)</span></div></div>
 ${weak.length?`<div class="fsweak"><span class="fsk">À retravailler</span>${weak.map(([id,p])=>`<div>${lab(id)}<em>${p} %</em></div>`).join('')}</div>`:''}`}
function fsCoursHTML(){return`<span class="fsk">Apprendre</span><h1 class="fsh1">Mes cours</h1>`}
/* --- montage --- */
function fsPut(app,id,html,where){let el=document.getElementById(id);if(!el){el=document.createElement('div');el.id=id;el.className='fsscr';where==='pre'?app.prepend(el):app.appendChild(el)}if(el.dataset.h!==html){el.innerHTML=html;el.dataset.h=html}el.style.display='';return el}
const FSOFF=(()=>{try{if(/classique/.test(location.hash)){localStorage.setItem('quizpoker.fsoff','1')}if(/moderne/.test(location.hash))localStorage.removeItem('quizpoker.fsoff');return localStorage.getItem('quizpoker.fsoff')==='1'}catch(e){return false}})();
const fsMemo=(k,ms,f)=>{const c=fsMemo.c||(fsMemo.c={}),n=Date.now();if(c[k]&&n-c[k].t<ms)return c[k].v;const v=f();c[k]={t:n,v};return v};
function fsMount(){try{if(FSOFF||!document.body)return;const app=document.getElementById('app');if(!app)return;const v=typeof view!=='undefined'?view:'today',q=fsQuiz(),cur=fsCur(),B=document.body.classList;
 FS5.forEach(s=>B.toggle('fs-'+s,!q&&s===cur&&(v!=='table'||s!=='jeux')));B.toggle('fsquiz',q);B.toggle('fson',1);
 let hd=document.getElementById('fshd');if(!hd){hd=document.createElement('div');hd.id='fshd'}if(hd.nextElementSibling!==app)app.before(hd);const h=fsHd(cur);if(hd.dataset.h!==h){hd.innerHTML=h;hd.dataset.h=h}try{const hh=hd.offsetHeight;if(hh&&document.documentElement.style.getPropertyValue('--fshh')!==hh+'px')document.documentElement.style.setProperty('--fshh',hh+'px')}catch(e){}
 let dt=document.getElementById('fsdots');if(!dt){dt=document.createElement('div');dt.id='fsdots';document.body.appendChild(dt)}const dh=FS5.map(s=>`<i class="${s===cur?'on':''}"></i>`).join('');if(dt.dataset.h!==dh){dt.innerHTML=dh;dt.dataset.h=dh}
 if(v==='today'&&!q){fsPut(app,'fstrav',fsMemo('trav',1500,fsTravHTML),'pre');fsPut(app,'fsjeux',fsMemo('jeux',1500,fsJeuxHTML));fsPut(app,'fscas',fsMemo('cas',3000,fsCasHTML))}
 if(v==='stats'){const el=fsPut(app,'fsstat',fsMemo('stat',8000,fsStatHTML),'pre');if(app.firstElementChild!==el)app.prepend(el)}
 if(v==='list'){const el=fsPut(app,'fscours',fsCoursHTML(),'pre');if(app.firstElementChild!==el)app.prepend(el)}}catch(e){console.warn('fsMount',e)}}
{let n=0,t0=0,later=0;const run=()=>{if(window.FSbusy)return;window.FSbusy=1;try{fsMount()}finally{window.FSbusy=0}};
 /* garde-fou (16/12 00:52, appli figée chez lui) : au-delà de 25 passages par seconde, on ne remonte plus qu'une fois toutes les 600 ms */
 if(!FSOFF)new MutationObserver(()=>{const now=Date.now();if(now-t0>1000){t0=now;n=0}if(++n>25){if(!later)later=setTimeout(()=>{later=0;run()},600);return}run()}).observe(document.documentElement,{childList:true,subtree:true})}
setInterval(()=>{fsMemo.c={};fsMount()},30e3);setTimeout(fsMount,0);
/* navigation */
window.addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-fs],[data-fssel],.fclock [data-fcnav="today"],.fclock [data-fcopen]');if(!t)return;ev.preventDefault();ev.stopPropagation();
 if(t.dataset.fs)fsGo(t.dataset.fs);else if(t.dataset.fssel){FSsel=t.dataset.fssel;fsMemo.c={};fsMount()}else fsGo('jeux')},true);
{const g0=fcGo;fcGo=function(k){FSsub='jeux';try{localStorage.setItem('quizpoker.fs','jeux')}catch(e){}return g0.apply(this,arguments)}}
{const n0=fcNav;fcNav=function(t){if(t==='today'&&typeof view!=='undefined'&&view==='table'){FSsub='jeux'}return n0.apply(this,arguments)}}
let FSsnap={},FSgN=-1;
function fsSnap(){const a=document.getElementById('app');if(!a)return;const v=typeof view!=='undefined'?view:'';if(!['today','stats','list'].includes(v)||fsQuiz())return;
 const c=a.cloneNode(true);c.querySelectorAll('[id]').forEach(e=>{e.classList.add('gid-'+e.id);e.removeAttribute('id')});c.querySelectorAll('canvas,script').forEach(e=>e.remove());FSsnap[v]=c.innerHTML}
function fsGhostCSS(){const ss=document.styleSheets;if(FSgN===ss.length)return;const out=[];
 const conv=sel=>sel.split(',').map(x=>{if(x.includes('#fsghost')||!/#[A-Za-z]|body(\.[\w-]+)*\.fs-/.test(x))return null;return x.replace(/#([A-Za-z][\w-]*)/g,'.gid-$1').replace(/body((?:\.[\w-]+)+)/g,(m,c)=>{const f=c.match(/\.fs-(\w+)/);if(!f)return m;const r=c.replace(f[0],'').replace(/\.fson(?![\w-])/,'');return r?m:'#fsghost.g-'+f[1]})}).filter(Boolean).join(',');
 const walk=(R,w)=>{for(const r of R){if(r.selectorText){const q=conv(r.selectorText);if(q)out.push(w(q+'{'+r.style.cssText+'}'))}else if(r.media&&r.cssRules)walk(r.cssRules,x=>w('@media '+r.media.mediaText+'{'+x+'}'))}};
 let el=document.getElementById('fsgcss');for(const sh of ss){if(el&&sh.ownerNode===el)continue;try{walk(sh.cssRules,x=>x)}catch(e){}}
 if(!el){el=document.createElement('style');el.id='fsgcss';document.head.appendChild(el)}el.textContent=out.join('\n');FSgN=document.styleSheets.length}
{const g0=fsGo;fsGo=function(){try{fsSnap()}catch(e){}return g0.apply(this,arguments)}}
/* hauteur réelle de l'écran (remplace l'ajustement en boucle du 16/12 00:14, qui pouvait tout écraser) */
function fsVh(){try{document.documentElement.style.setProperty('--fsvh',innerHeight+'px')}catch(e){}}fsVh();addEventListener('resize',fsVh);
/* glisser qui suit le doigt (son ask 16/12 00:01) : la page voisine arrive avec le doigt, se cale ou revient au relâcher ; verrou horizontal/vertical */
(function(){let S=null;const W=()=>innerWidth;
 const sx=el=>{for(let e=el;e&&e!==document.body;e=e.parentElement){if(e.scrollWidth>e.clientWidth+4){const o=getComputedStyle(e).overflowX;if(o==='auto'||o==='scroll')return true}}return false};
 const gh=()=>{let g=document.getElementById('fsghost');if(!g){g=document.createElement('div');g.id='fsghost';document.body.appendChild(g)}return g};
 const prev=s=>{const k=['trav','jeux','cas'].includes(s)?'today':s;if(FSsnap[k])return`<main class="gid-app">${FSsnap[k]}</main>`;
  try{const f={trav:fsTravHTML,jeux:fsJeuxHTML,cas:fsCasHTML,stats:fsStatHTML,list:fsCoursHTML}[s];const id={trav:'fstrav',jeux:'fsjeux',cas:'fscas',stats:'fsstat',list:'fscours'}[s];return`<main class="gid-app"><div class="fsscr gid-${id}">${f()}</div></main>`}catch(e){return''}};
 const reset=()=>{const a=document.getElementById('app');if(a){a.style.transition='';a.style.transform='';a.style.willChange=''}const g=document.getElementById('fsghost');if(g){g.style.display='none';g.style.transition='';g.innerHTML='';g.dataset.s=''}};
 document.addEventListener('touchstart',e=>{S=null;if(FSOFF||e.touches.length!==1)return;const v=typeof view!=='undefined'?view:'';if(!['today','stats','list'].includes(v)||fsQuiz())return;const B=document.body.classList;if(B.contains('mvon')||B.contains('pgon')||B.contains('fcopen'))return;
  const vw=document.getElementById('viewer');if(vw&&vw.innerHTML.trim())return;const t=e.target;if(t.closest&&t.closest('input,textarea,select,canvas,[contenteditable],.rggrid,.cbg,svg.chart,#pcstats svg,#mv,#mvpop,#fshd')||sx(t))return;
  const x=e.touches[0].clientX;if(x<16||x>W()-16)return;S={x0:x,y0:e.touches[0].clientY,t0:Date.now(),lock:0,i:FS5.indexOf(fsCur()),dx:0,lx:x,lt:Date.now(),vx:0};try{fsSnap();fsGhostCSS()}catch(er){}},{passive:true});
 document.addEventListener('touchmove',e=>{if(!S)return;const c=e.touches[0],dx=c.clientX-S.x0,dy=c.clientY-S.y0;
  if(!S.lock){if(Math.abs(dx)<9&&Math.abs(dy)<9)return;if(Math.abs(dx)>Math.abs(dy)*1.15){S.lock=1;const a=document.getElementById('app');a.style.transition='none';a.style.willChange='transform'}else{S=null;return}}
  if(e.cancelable)e.preventDefault();const now=Date.now();S.vx=(c.clientX-S.lx)/Math.max(1,now-S.lt);S.lx=c.clientX;S.lt=now;
  const j=S.i+(dx<0?1:-1),ok=j>=0&&j<FS5.length,d=ok?dx:dx*.25;S.dx=d;S.j=ok?j:-1;
  const a=document.getElementById('app');a.style.transform=`translateX(${d}px)`;const g=gh();
  if(ok){const s=FS5[j];if(g.dataset.s!==s){g.innerHTML=prev(s);g.dataset.s=s;g.className='g-'+s;const ap=document.getElementById('app');g.style.top=Math.max(0,ap.getBoundingClientRect().top+scrollY)+'px'}g.style.display='block';g.style.transition='none';g.style.transform=`translateX(${d<0?W()+d:d-W()}px)`}else g.style.display='none'},{passive:false});
 const end=()=>{if(!S)return;const s=S;S=null;if(!s.lock)return;const a=document.getElementById('app'),g=gh(),w=W();
  const go=s.j>=0&&(Math.abs(s.dx)>w*.3||(Math.abs(s.dx)>35&&Math.abs(s.vx)>.45&&Math.sign(s.vx)===Math.sign(s.dx)));const ease='transform .24s cubic-bezier(.2,.8,.2,1)';
  a.style.transition=ease;g.style.transition=ease;
  if(!go){a.style.transform='translateX(0)';g.style.transform=`translateX(${s.dx<0?w:-w}px)`;setTimeout(reset,260);return}
  a.style.transform=`translateX(${s.dx<0?-w:w}px)`;g.style.transform='translateX(0)';const tgt=FS5[s.j];
  setTimeout(()=>{a.style.transition='none';a.style.transform=`translateX(${s.dx<0?-w:w}px)`;fsGo(tgt);let n=0;const wt=()=>{if((fsCur()===tgt&&n>2)||n>25){setTimeout(()=>{a.style.transform='';requestAnimationFrame(()=>reset())},40);return}n++;setTimeout(wt,40)};wt()},250)};
 let LT=0;document.addEventListener('touchend',()=>{LT=Date.now()},{passive:true});
 /* filet de sécurité (16/12 00:47, écran bleu) : jamais de page décalée ou d'aperçu coincé hors d'un geste */
 setInterval(()=>{if(S&&Date.now()-S.t0<4000)return;if(Date.now()-LT<700)return;const a=document.getElementById('app'),g=document.getElementById('fsghost');if((a&&a.style.transform)||(g&&g.style.display==='block')){S=null;reset()}},500);
 document.addEventListener('touchend',end,{passive:true});document.addEventListener('touchcancel',()=>{if(S&&S.lock){S.dx=0;S.j=-1;end()}else S=null},{passive:true});})();
if(!FSOFF)document.head.insertAdjacentHTML('beforeend',`<link rel="preload" as="font" type="font/woff2" crossorigin href="https://fonts.gstatic.com/s/fraunces/v40/6NU78FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0KxC9TeP2Xz5c.woff2"><style>@font-face{font-family:Fraunces;font-style:normal;font-weight:500 800;font-display:optional;src:url(https://fonts.gstatic.com/s/fraunces/v40/6NU78FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0KxC9TeP2Xz5c.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212}@font-face{font-family:Fraunces;font-style:normal;font-weight:500 800;font-display:optional;src:url(https://fonts.gstatic.com/s/fraunces/v40/6NU78FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0KxCFTeP2Xz5fU8w.woff2) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+1E00-1E9F}</style><style id="fsstyle">
#fcbar,#fcmini,#fcsheet,#fcca{display:none!important}body{padding-bottom:28px!important}
#fshd{position:sticky;top:0;z-index:50;display:flex;justify-content:center;align-items:baseline;gap:4px;padding:calc(12px + env(safe-area-inset-top)) 0 10px;background:linear-gradient(var(--bg,#0d1620) 70%,transparent);white-space:nowrap;overflow:hidden}
#fshd button{border:0;background:none;font-family:Fraunces,Georgia,serif;font-weight:700;font-size:15px;color:var(--ink,#13202c);opacity:.32;padding:6px 9px;cursor:pointer;position:relative}
#fshd button.e{opacity:.16}#fshd button.on{opacity:1;font-size:20px}#fshd button.on:after{content:"";position:absolute;left:28%;right:28%;bottom:-2px;height:3px;border-radius:2px;background:#f2b84b}
#fsdots{position:fixed;left:50%;transform:translateX(-50%);padding:6px 9px;border-radius:12px;background:color-mix(in srgb,var(--bg,#0d1620) 85%,transparent);bottom:calc(8px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:6px;pointer-events:none;z-index:40}#fsdots i{width:6px;height:6px;border-radius:50%;background:var(--ink,#13202c);opacity:.2}#fsdots i.on{width:20px;border-radius:3px;background:#f2b84b;opacity:1}
body.fsquiz #fsdots,body:not(.fs-stats):not(.fs-trav):not(.fs-jeux):not(.fs-cas):not(.fs-list) #fsdots{display:none}
#fstrav,#fsjeux,#fscas{display:none!important}body.fs-trav #fstrav,body.fs-jeux #fsjeux,body.fs-cas #fscas{display:block!important}
body.fs-trav #fcca,body.fs-trav #mvgo,body.fs-trav #mvnx2{display:none!important}
body.fs-jeux #app>*:not(#fsjeux){display:none!important}
body.fs-cas #app>*:not(#fscas):not(#mvnx2){display:none!important}body.fs-cas #mvnx2{order:9}
body.fs-trav #app{display:flex;flex-direction:column}body.fs-trav #fstrav{order:-2!important}body.fs-trav #pcbar{order:-3!important}body.fs-trav #pcgo,body.fs-trav #pcres{order:-1!important}
.fsscr{padding:6px 6px 22px;color:var(--ink,#13202c)}
.fsk{display:block;font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;opacity:.55;font-weight:800}
.fsh1{font-family:Fraunces,Georgia,serif;font-size:34px;font-weight:700;letter-spacing:-.5px;line-height:1.06;margin:6px 0 0}
.fsbig{position:relative;width:210px;height:210px;margin:22px auto 6px}.fsbig svg{width:100%;height:100%}.fsbig>div{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.fsbig b{font-family:Fraunces,Georgia,serif;font-size:66px;line-height:1}.fsbig span{font-size:13px;opacity:.55;font-weight:700}
.fsnx{text-align:center;font-size:13.5px;opacity:.75;margin:4px 0 0}
.fssteps{display:flex;justify-content:space-between;margin:22px 4px 4px}.fsst{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;font-weight:700;opacity:.8}
.fsst span{width:56px;height:42px;border-radius:12px;overflow:hidden;display:grid;place-items:center;background:#13202c;box-shadow:0 0 0 1.5px rgba(242,184,75,.45)}.fsst img{width:100%;height:100%;object-fit:cover;object-position:top}.fsst i{font-style:normal;font-family:Fraunces,serif;font-size:22px;color:#f2b84b}
body.fs-trav #pcgo{background:none!important;box-shadow:none!important;border:0!important;padding:0 6px!important}body.fs-trav #pcgo .pcinfo{display:none}
body.fs-trav #pcgo .pcgo{width:100%;border-radius:22px!important;padding:18px!important;font-size:20px!important;font-weight:800;background:linear-gradient(135deg,#0f8aa0,#0b5566)!important;color:#fff!important;box-shadow:0 16px 34px rgba(15,138,160,.3)!important}
body.fs-trav #pcgo .pcgo.wait{background:#1c2a36!important;box-shadow:none!important}body.fs-trav #pcgo .pcgo small{opacity:.8}
.fsstack{position:relative;height:418px;margin:16px 0 4px}
.fssc{position:absolute;left:50%;top:0;width:min(300px,82vw);height:400px;margin-left:calc(min(300px,82vw) / -2);border-radius:28px;overflow:hidden;background:#131c25;color:#eef2f5;box-shadow:0 26px 46px rgba(0,0,0,.45),0 0 0 1px rgba(242,184,75,.35)}
.fssc img{width:100%;height:60%;object-fit:cover;object-position:top;display:block}
.fsbk0{transform:rotate(-5deg) translate(-20px,8px);opacity:.75}.fsbk1{transform:rotate(6deg) translate(24px,14px);opacity:.5}

.fsb{padding:14px 20px}.fsb h4{font-family:Fraunces,Georgia,serif;font-size:30px;font-weight:700;margin:0}.fsb p{font-size:13px;opacity:.65;font-weight:600;margin:2px 0 12px}
.fsplay{border:0;border-radius:999px;padding:10px 26px;font:inherit;font-weight:800;font-size:15px;background:linear-gradient(180deg,#f7cd6a,#e0a52a);color:#2a1a00;box-shadow:0 6px 18px rgba(242,184,75,.3);cursor:pointer}
.fsrev{position:absolute;top:14px;left:14px;background:#c0392b;color:#fff;font-size:12px;font-weight:800;border-radius:999px;padding:5px 10px}
.fsprg{position:absolute;top:10px;right:10px;width:46px;height:46px;border-radius:50%;background:rgba(10,17,24,.78);display:grid;place-items:center}.fsprg svg{position:absolute;inset:0}.fsprg b{font-size:11.5px;font-weight:800;color:#fff}
.fslk{background:repeating-linear-gradient(45deg,#5a1222 0 10px,#6e1628 10px 20px)}.fsdos{position:absolute;inset:14px;border-radius:20px;border:2px solid rgba(242,184,75,.55);background:rgba(40,8,16,.55);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:10px}
.fsdos em{font-style:normal;font-size:30px;color:#f2b84b}.fsdos b{font-family:Fraunces,Georgia,serif;font-size:42px;color:#f2b84b;margin:6px 0}.fsdos span{font-size:13px;color:#f0d9a8;font-weight:700}
.fsmini{display:flex;justify-content:center;gap:6px}.fsmi{border:0;background:none;font:inherit;color:var(--ink,#13202c);display:flex;flex-direction:column;align-items:center;gap:3px;width:64px;padding:0;cursor:pointer}
.fsmr{position:relative;width:64px;height:64px;display:grid;place-items:center}.fsmr svg{position:absolute;inset:0}.fsmr img{width:48px;height:48px;border-radius:50%;object-fit:cover;object-position:top}
.fsmi small{font-size:10.5px;font-weight:800;opacity:.7}.fsmi.on small{opacity:1}.fsmi.on .fsmr img{box-shadow:0 0 0 2px var(--bg,#0d1620),0 0 0 4px #fff}
.fsmi.lk img{filter:grayscale(1) brightness(.5)}.fsmi.lk small{color:#d99a1c;opacity:1}
.fsleg{text-align:center;font-size:11.5px;opacity:.5;margin:10px 20px 0}
.fsmoney{font-family:Fraunces,Georgia,serif;font-size:46px;font-weight:700;color:#e0a52a;margin-top:4px;line-height:1.05}.fsmsub{font-size:13px;opacity:.6;font-weight:700}
.fsisl{display:grid;place-items:center;width:calc(100% + 12px);margin:14px -6px 6px;height:270px;border:0;background:radial-gradient(70% 60% at 50% 55%,rgba(20,80,106,.9) 0,transparent 75%);cursor:pointer}
.fsisl img{width:190px;height:190px;object-fit:contain;filter:drop-shadow(0 24px 30px rgba(0,0,0,.5))}.fsisl i{font-size:80px;color:#f2b84b;font-style:normal}
.fsval{font-size:13px;font-weight:700;opacity:.85}.fsval>*:not(b){display:block;margin-top:6px}body.fs-list #rgcato small{display:none!important}
.fsenter{display:block;width:100%;margin:14px 0 6px;border:0;border-radius:20px;padding:16px;font:inherit;font-weight:800;font-size:17px;color:#fff;background:linear-gradient(135deg,#6e1628,#a8304f);box-shadow:0 14px 30px rgba(110,22,40,.35);cursor:pointer}
.fshero{display:flex;align-items:flex-end;gap:12px;margin-top:12px}.fshero b{font-family:Fraunces,Georgia,serif;font-size:70px;line-height:.9}.fshero b small{font-size:30px}.fshero span{font-size:13px;opacity:.75;font-weight:700;padding-bottom:6px}
.fshero em{font-style:normal;font-weight:800}.fshero em.up{color:#2fb36b}.fshero em.dn{color:#e0574f}
.fsbars{display:flex;align-items:flex-end;gap:5px;height:84px;margin:16px 0 5px}.fsbars i{flex:1;border-radius:6px 6px 3px 3px;background:color-mix(in srgb,var(--ink,#13202c) 14%,transparent)}.fsbars i.g{background:linear-gradient(180deg,#f7cd6a,#c98d1c)}
.fsbl{display:flex;justify-content:space-between;font-size:11px;opacity:.45;font-weight:700}
.fspills{display:flex;gap:8px;margin:16px 0 0}.fspills div{flex:1;background:var(--card,#fff);border-radius:18px;padding:11px 12px}.fspills b{font-family:Fraunces,Georgia,serif;font-size:23px;display:block}.fspills span{font-size:11px;opacity:.6;font-weight:700}
.fsweak{margin-top:12px;background:linear-gradient(135deg,#3a0f1c,#5a1222);color:#fff;border-radius:20px;padding:13px 16px}.fsweak .fsk{color:#f0b9c4;opacity:1}.fsweak div{display:flex;justify-content:space-between;font-size:14px;font-weight:700;margin-top:7px}.fsweak em{font-style:normal;color:#f2b84b}
body.fs-stats #app>.card,body.fs-list #app>.card{border-radius:22px!important;border:0!important;box-shadow:0 8px 24px rgba(0,0,0,.18)!important}
body.fs-stats #app>.card h2,body.fs-stats #app>.card h3,body.fs-list #app>.card h2{font-family:Fraunces,Georgia,serif!important;font-weight:700!important;letter-spacing:-.2px}
body.fs-list #rgcato{border:0!important;border-radius:22px!important;padding:16px!important;background:linear-gradient(135deg,#0d3a47,#127a8f)!important;color:#fff!important;box-shadow:0 14px 30px rgba(15,138,160,.25)}
body.fs-list #rgcato b{font-family:Fraunces,Georgia,serif;font-size:19px}body.fs-list #rgcato small{color:#cdeef4!important;opacity:1!important}
body.fs-list details.th{margin:0 0 10px!important;border:0!important;border-radius:18px;overflow:hidden;background:color-mix(in srgb,var(--ink,#13202c) 5%,transparent);position:relative}
body.fs-list details.th>summary{padding:14px 12px 14px 20px!important;border:0!important}
body.fs-list details.th:before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--fsc,#1f5c3f)}
body.fs-list details.th strong{font-family:Fraunces,Georgia,serif;font-size:17px;font-weight:700}
body.fs-list details.th:nth-of-type(6n+1){--fsc:#2e8b5e}body.fs-list details.th:nth-of-type(6n+2){--fsc:#a8304f}body.fs-list details.th:nth-of-type(6n+3){--fsc:#2b7bb5}body.fs-list details.th:nth-of-type(6n+4){--fsc:#c9961f}body.fs-list details.th:nth-of-type(6n+5){--fsc:#6d55b0}body.fs-list details.th:nth-of-type(6n){--fsc:#5b6b78}

/* menu fixe + écrans sans défilement (son ask 23:54) */
#fshd{display:grid!important;grid-template-columns:repeat(5,1fr);gap:0;padding-left:6px;padding-right:6px}
#fshd button,#fshd button.on{font-size:15.5px!important;opacity:.4;padding:6px 0;text-align:center}#fshd button.on{opacity:1}#fshd button.on:after{left:22%;right:22%}
.fsh1{font-size:clamp(25px,4.3vh,34px)}
.fsbig{width:min(210px,25vh);height:min(210px,25vh);margin:min(22px,2.4vh) auto 4px}.fsbig b{font-size:min(66px,8vh)}
.fssteps{margin-top:min(22px,2.2vh)}
.fsstack{height:min(418px,calc(100vh - 330px));margin-top:min(16px,1.8vh)}.fssc{height:calc(min(418px,calc(100vh - 330px)) - 18px)}.fssc img{height:58%}
.fsb{padding:min(14px,1.6vh) 20px}.fsb h4{font-size:min(30px,3.8vh)}.fsb p{margin-bottom:min(12px,1.2vh)}
.fsleg{display:none}
.fsisl{height:min(270px,calc(100vh - 470px));min-height:120px;margin:min(14px,1.5vh) -6px 4px}.fsisl img{width:auto;height:85%;max-width:190px}
.fsmoney{font-size:min(46px,5.6vh)}.fsenter{margin:min(14px,1.5vh) 0 4px;padding:min(16px,1.8vh)}
body.fs-cas #mvnx2 .mvpx+.mvpx{display:none!important}
body.fs-jeux #fsjeux{display:flex!important;flex-direction:column;height:calc(var(--fsvh,100dvh) - var(--fshh,60px) - 46px);padding-bottom:0}
body.fs-jeux #fsjeux .fsstack{flex:1;min-height:0;height:auto!important;max-height:520px;margin:12px 0 10px}
body.fs-jeux #fsjeux .fssc{height:calc(100% - 16px)!important;width:min(310px,84vw)!important;margin-left:calc(min(310px,84vw) / -2)!important}
body.fs-jeux #fsjeux .fssc img{height:62%!important}
body.fs-trav #app,body.fs-cas #app{display:flex!important;flex-direction:column;height:calc(var(--fsvh,100dvh) - var(--fshh,60px) - 28px);min-height:0;box-sizing:border-box}
body.fs-trav #fstrav,body.fs-cas #fscas{flex:1;min-height:0;display:flex!important;flex-direction:column;padding-bottom:10px}
body.fs-trav .fsbig{flex:1;min-height:130px;width:100%!important;height:auto!important;margin:10px 0 4px!important}
body.fs-trav .fsbig svg{position:absolute;inset:0;width:100%;height:100%}body.fs-trav .fsbig b{font-size:clamp(52px,9vh,92px)!important}body.fs-trav .fsbig span{font-size:clamp(13px,1.8vh,16px)}
body.fs-trav .fssteps{margin:12px 4px 6px!important}body.fs-trav .fsst span{width:clamp(56px,8vh,72px);height:clamp(42px,6vh,54px)}
body.fs-trav #pcgo,body.fs-trav #pcres,body.fs-trav #pcbar{flex:none}
body.fs-cas .fsisl{flex:1;height:auto!important;min-height:110px}body.fs-cas .fsisl img{height:80%!important;max-height:280px;max-width:80%!important}
body.fs-cas #mvnx2{flex:none}
/* menu en bas (son oui 16/12 00:02) */
#fshd{position:fixed!important;top:auto!important;bottom:0;left:0;right:0;padding:10px 6px calc(10px + env(safe-area-inset-bottom))!important;background:color-mix(in srgb,var(--bg,#0d1620) 94%,transparent)!important;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-top:1px solid color-mix(in srgb,var(--ink,#13202c) 10%,transparent);z-index:60!important}
#fshd button.on:after{bottom:auto!important;top:-11px}
#fsdots{display:none!important}
body.fson{padding-top:calc(10px + env(safe-area-inset-top))!important;padding-bottom:calc(var(--fshh,56px) + 14px)!important}
:root{--fshh:51px}#fsghost{display:none;position:fixed;left:0;top:0;bottom:var(--fshh,56px);width:100vw;z-index:45;background:var(--bg,#0d1620);overflow:hidden;box-sizing:border-box;pointer-events:none;box-shadow:0 0 30px rgba(0,0,0,.35)}#fsghost *{animation:none!important;transition:none!important}

</style>`);
/* ===== COLORIAGE : ÉCRAN COMPACT + COULEURS PROPRES (son ask 15/12 23:56 : couleurs bizarres, grille trop grande) ===== */
document.head.insertAdjacentHTML('beforeend',`<style id="cbcompact">
.cb .cbh{padding:8px 12px!important;margin:6px 0!important;border-radius:14px!important}.cb .cbh b{font-family:Fraunces,Georgia,serif;font-size:17px!important}.cb .cbh .cbpos{display:none!important}.cb .cbh>div{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;min-width:0}.cb .cbh>div>b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cb .cbh>div>*{margin:0!important}
.cb .cbniv{margin-bottom:6px!important}.cb .cbniv button{padding:5px!important;font-size:12.5px!important}
.cb .cbpal{grid-template-columns:repeat(auto-fit,minmax(56px,1fr))!important;gap:6px!important;padding:7px!important;border-radius:14px!important}
.cb .cbpal button{opacity:1!important;padding:6px 3px!important;font-size:10.5px!important;white-space:normal!important;word-break:break-word;min-height:40px;border-radius:10px!important;filter:saturate(.75) brightness(.8);transition:transform .12s,filter .12s}
.cb .cbpal button.on{filter:none;transform:scale(1.04);box-shadow:0 0 0 2px var(--bg,#0d1620),0 0 0 4px #fff!important;border-color:transparent!important}
.cb .cbpal .cbgom{filter:none;font-size:0!important;background:transparent!important;color:inherit!important;border:1.5px dashed color-mix(in srgb,var(--ink,#13202c) 40%,transparent)!important}
.cb .cbg{margin:8px auto 2px!important;max-width:min(600px,calc(var(--fsvh,100vh) - 372px))!important}.cb .cbpal .cbgom:before{content:'Gomme';font-size:11px}
.cb .cbb{margin-top:8px!important;gap:6px!important}
.cb .cbsec{padding:6px 8px!important;background:transparent!important;color:inherit!important;border:1.5px solid color-mix(in srgb,var(--ink,#13202c) 25%,transparent)!important;box-shadow:none!important;padding:8px 10px!important;font-size:12px!important;text-transform:none!important;letter-spacing:0!important;border-radius:12px!important;opacity:.85}
.cb .cbmain{padding:10px!important;font-size:16px!important;border-radius:16px!important;text-transform:none!important;letter-spacing:0!important;background:linear-gradient(180deg,#f7cd6a,#e0a52a)!important;color:#2a1a00!important;box-shadow:0 8px 20px rgba(242,184,75,.25)!important}
#app .rgcolw .rgcolm{margin:0!important;padding-right:62px}#app .rgcolw .rgcolm button{padding:5px 10px!important;font-size:12px!important}
body.fs-jeux #app .trues.tbpf,#app .trues.tbpf:has(+.rgcolw){min-height:0!important;height:0;margin:0!important}
</style>`);
/* ===== PASSE DE FINITION DES 5 PAGES (son ask 16/12 00:59 : « plein de petits problèmes éparpillés ») ===== */
/* bouton Travailler : texte à jour (le parcours commence par un coloriage) */
{const b0=pcBtn;pcBtn=function(){return String(b0.apply(this,arguments)).replace('1 question · préflop · table · ~10 min','7 étapes · ~10 min')}}
/* Travail : statut sous l'anneau, toujours présent */
{const t0=fsTravHTML;fsTravHTML=function(){let h=t0.apply(this,arguments);try{if(!/class="fsnx"/.test(h)&&!pcOn())h+=`<p class="fsnx fsok">${pcJour()>=PCOBJ?'Objectif du jour atteint':'C\'est l\'heure !'}</p>`}catch(e){}return h}}
/* Stats : courbe 14 jours sur TOUTES tes réponses (préflop du journal + post-flop), jours vides en gris */
{const s0=fsStatHTML;fsStatHTML=function(){const T0=TMLOG;try{const ext=(RGLOG||[]).map(x=>({t:x.t,g:'rg',ok:x.a===x.g})).concat((TMLOG||[]).filter(x=>x.g==='tb'));TMLOG=ext;return s0.apply(this,arguments)}catch(e){return s0.apply(this,arguments)}finally{TMLOG=T0}}}
/* Coloriage : la grille prend toute la place disponible au-dessus du menu (calcul direct, une seule fois par affichage, jamais en boucle) */
function fsColFit(){try{if(typeof view==='undefined'||view!=='table')return;const g=document.querySelector('#app .cb .cbg'),cb=g&&g.closest('.cb'),hd=document.getElementById('fshd');if(!g||!hd)return;if(document.querySelector('#app .cb .cbr')){const W=window.FScbW;if(W)document.querySelectorAll('#app .cb .cbg').forEach(x=>{if(x.style.maxWidth!==W+'px')x.style.setProperty('max-width',W+'px','important')});return}
 const app=document.getElementById('app'),free=Math.min(hd.getBoundingClientRect().top-8-cb.getBoundingClientRect().bottom,innerHeight-2-(app.getBoundingClientRect().bottom+(parseFloat(getComputedStyle(document.body).paddingBottom)||0))),w=g.getBoundingClientRect().width,cw=cb.getBoundingClientRect().width,nw=Math.max(Math.min(cw,300),Math.min(600,cw,Math.floor(w+free*.97)));
 const cur=parseFloat(g.style.getPropertyValue('max-width'))||0;if(Math.abs(nw-(cur||w))>3)g.style.setProperty('max-width',nw+'px','important');window.FScbW=Math.round(parseFloat(g.style.maxWidth)||w)}catch(e){}}
{let t=0;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(fsColFit,80)}).observe(document.documentElement,{childList:true,subtree:true});addEventListener('resize',()=>setTimeout(fsColFit,80))}
document.head.insertAdjacentHTML('beforeend',`<style id="fsfin">
/* Travail */
body.fs-trav .fsbig svg{inset:0;margin:auto;width:min(100%,270px)!important;height:min(100%,270px)!important}
.fsnx{margin:2px 0 6px!important}.fsnx.fsok{color:#e0a52a;font-weight:800;opacity:1}
/* Casino */
.fsisl img{max-width:170px!important;max-height:170px!important;image-rendering:auto}
.fsval{background:var(--card,#152230);border-radius:16px;padding:10px 14px;margin-top:4px}.fsval .mvpb{display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.14);margin:8px 0 4px;overflow:hidden}
.fsval .mvpb i{display:block;height:100%;min-width:3px;border-radius:3px;background:linear-gradient(90deg,#f2b84b,#ffd77a)}.fsval .mvpt{font-size:11.5px;opacity:.7;font-weight:600}
body.fs-cas #mvnx2{border:0!important;border-radius:16px!important;background:var(--card,#152230)!important;box-shadow:none!important;margin:8px 0 0!important}
/* Jeux : image entière, texte centré dans la carte */
.fssc{display:flex;flex-direction:column}.fssc img{height:auto!important;aspect-ratio:600/512;object-fit:cover;object-position:top center;flex:none}
.fsfr .fsb{flex:1;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
/* Stats */
body.fs-stats #fcstats .fcdays,body.fs-stats #fcstats .fcdays+p{display:none!important}
body.fs-stats #fcstats .fcsg{grid-template-columns:repeat(5,1fr);gap:6px}body.fs-stats #fcstats .fcsg div{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px}
body.fs-stats #fcstats .fcsg .fcti{width:52px;height:40px;border-radius:10px;overflow:hidden}body.fs-stats #fcstats .fcsg b{font-size:11.5px}body.fs-stats #fcstats .fcsg small{font-size:10px;line-height:1.2}
.fsbars i:not(.g){opacity:.7}
/* Coloriage : libellés d'action sans coupure */
.cb .cbpal button{word-break:normal!important;overflow-wrap:normal!important;font-size:10px!important;letter-spacing:-.01em!important}
</style>`);
/* ===== PARCOURS : JAMAIS PERDU, JEUX LIBRES À CÔTÉ, PAGE TRAVAIL MODERNE (son retour 16/12 01:01) =====
   - Fin du quiz → le coloriage du parcours s'affiche vraiment (avant : la page Travail passait par-dessus, « 0 parcours » en grand).
   - Pendant le quiz ou le coloriage, le menu du bas reste utilisable : on part jouer ailleurs, rien n'est perdu ; « Reprendre le travail » ramène exactement où il en était.
   - Page Travail : petit anneau + 10 cases du jour (fini l'anneau géant). */
window.FSaway=false;
{const g0=fsGo;fsGo=function(s){try{const inQ=typeof sess!=='undefined'&&sess&&!sess.over&&typeof view!=='undefined'&&view==='today';const col=document.getElementById('pccol');
 if(s==='trav'&&(col||(inQ&&!window.FSaway)))return; // déjà sur le travail en cours
 if(inQ)window.FSaway=true;if(col){col.remove()}}catch(e){}return g0.apply(this,arguments)}}
{const r0=pcResume;pcResume=function(){window.FSaway=false;FSsub='trav';const o=r0.apply(this,arguments);setTimeout(()=>{try{fsMount();if(PC&&PC.step==='quiz'&&typeof sess!=='undefined'&&sess&&!sess.over&&typeof render==='function')render()}catch(e){}},0);return o}}
{const s0=start;start=function(){window.FSaway=false;return s0.apply(this,arguments)}}
{const b0=pcBar;pcBar=function(){const o=b0.apply(this,arguments);try{const app=document.getElementById('app');if(!app)return o;let g=document.getElementById('fsres');
 if(window.FSaway&&view==='today'&&sess&&!sess.over&&pcOn('quiz')){if(!g){g=document.createElement('div');g.id='fsres';g.className='card';g.innerHTML='<button class="pcgo" data-pc="resume">▶ Reprendre le travail<small>Quiz</small></button>';app.appendChild(g)}
  [...app.children].forEach(c=>{if(c.id!=='pcbar'&&!/^f[cs]/.test(c.id)&&c.style.display!=='none')c.style.display='none'})}
 else if(g)g.remove()}catch(e){}return o}}
/* à l'ouverture de l'appli : parcours en cours → on le rouvre là où il en était (le quiz, l'index le rouvre déjà tout seul) */
setTimeout(()=>{try{if(pcOn()&&PC.step!=='quiz'&&view==='today')pcResume()}catch(e){}},900);
fsTravHTML=function(){let n=0,r=0,run=false;try{n=pcJour();r=pcReste();run=pcOn()}catch(e){}const rest=Math.max(0,PCOBJ-n);
 const d0=new Date();d0.setHours(0,0,0,0);let L=[];try{L=PCH.filter(p=>p.fin>=+d0).map(p=>p.fin)}catch(e){}
 const stp={quiz:'Quiz',color:'Coloriage',pre:'Préflop',table:'Table'}[run&&PC?PC.step:'']||'En cours';
 let sl='';for(let i=0;i<Math.max(PCOBJ,n+(run?1:0));i++){const done=i<n,cur=!done&&run&&i===n;
  sl+=`<div class="fsl${done?' ok':''}${cur?' cur':''}"><i>${i+1}</i><b>${done?pcHm(L[i]):cur?stp:''}</b></div>`}
 const sub=run?`Étape : <b>${stp}</b>`:n>=PCOBJ?'Objectif du jour atteint':r>0?`Prochain à <b>${pcHm(Date.now()+r)}</b>`:`<b class="fsok">C'est l'heure !</b>`;
 return`<span class="fsk">Parcours du jour</span><h1 class="fsh1">${run?'Parcours en cours':n>=PCOBJ?'Objectif atteint ✓':`Encore ${rest} parcours`}</h1>
 <div class="fstd"><div class="fsrw">${fsRing(n/PCOBJ,160,10)}<div class="fstn"><div><b>${n}</b><span>/${PCOBJ}</span></div></div></div><p class="fsts">${sub}</p></div>`};
(function(){const s=document.createElement('style');s.textContent=`
body.fson.pgon #app{display:none!important}
body.fs-trav #fsres{order:-1!important;flex:none}#fsres{display:none}body.fs-trav #fsres{display:block;background:none!important;box-shadow:none!important;border:0!important;padding:0 6px!important}
body.fs-trav #fsres .pcgo{width:100%;border-radius:22px!important;padding:18px!important;font-size:20px!important;background:linear-gradient(135deg,#0f8aa0,#0b5566)!important;color:#fff!important;box-shadow:0 16px 34px rgba(15,138,160,.3)!important}
#fstrav .fsbig,#fstrav .fsnx{display:none!important}
#fstrav .fsh1{font-size:30px!important;line-height:1.1!important;margin:4px 0 0!important}
#fstrav .fstd{display:flex;align-items:center;gap:16px;margin:14px 0 14px;padding:12px 14px;border-radius:18px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07)}
#fstrav .fstd svg{width:92px;height:92px;flex:none}
#fstrav .fstn>div{font-family:Fraunces,Georgia,serif;line-height:1}#fstrav .fstn>div b{font-size:44px;font-weight:600}#fstrav .fstn>div span{font-size:20px;opacity:.5;margin-left:2px}
#fstrav .fstn p{margin:6px 0 0;font-size:14px;opacity:.85}#fstrav .fstn p b{color:#f2b84b}
#fstrav .fslots{flex:1;min-height:0;display:grid;grid-template-columns:repeat(5,1fr);grid-auto-rows:minmax(0,1fr);gap:8px;margin-bottom:4px}
#fstrav .fsl{position:relative;border-radius:14px;background:rgba(255,255,255,.035);border:1px dashed rgba(255,255,255,.12);display:flex;flex-direction:column;justify-content:space-between;padding:7px 6px;min-height:0;overflow:hidden}
#fstrav .fsl i{font-style:normal;font-size:12px;opacity:.45;font-weight:600}
#fstrav .fsl b{font-size:11px;font-weight:600;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#fstrav .fsl.ok{background:linear-gradient(160deg,rgba(242,184,75,.30),rgba(242,184,75,.10));border:1px solid rgba(242,184,75,.45)}#fstrav .fsl.ok i{opacity:.8;color:#f2b84b}
#fstrav .fsl.cur{border:1.5px solid #f2b84b;background:rgba(242,184,75,.06);animation:fslp 2s ease-in-out infinite}#fstrav .fsl.cur b{color:#f2b84b}
@keyframes fslp{50%{box-shadow:0 0 0 3px rgba(242,184,75,.15)}}
`;document.head.appendChild(s)})();
/* ===== BANDEAU « MON CASINO » SUR TRAVAIL, PLUS DE PAGE CASINO (son 16/12 01:13 : « une page entière pour le casino, ridicule ») =====
   Menu = Stats · Travail · Jeux · Cours. L'ancien bandeau #mvgo (+ 1 construction possible) revient en bas de Travail ; les 10 cases se tassent pour laisser la place (pas de défilement). */
(function(){const s=document.createElement('style');s.textContent=`
#fshd{grid-template-columns:repeat(4,1fr)!important}
body.fson.fs-trav #mvgo{display:flex!important;order:1!important;flex:none;margin:10px 6px 0!important;width:calc(100% - 12px)!important;border-radius:18px!important;padding:9px 12px!important;box-shadow:0 10px 26px rgba(0,0,0,.25)}
body.fson.fs-trav #mvnx2{display:block!important;order:2!important;flex:none;margin:6px 6px 0!important;border-radius:14px!important}
body.fson.fs-trav #mvnx2 .mvpx+.mvpx{display:none!important}
body.fson.fs-trav #fstrav .fslots{gap:6px}
body.fson.fs-trav #fstrav .fsl{padding:5px 5px}body.fson.fs-trav #fstrav .fsl b{line-height:1.15;font-size:10.5px}
@media (max-height:700px){body.fson.fs-trav #mvnx2{display:none!important}body.fson.fs-trav #fstrav .fstd{margin:8px 0!important;padding:8px 12px!important}}
`;document.head.appendChild(s)})();
/* ===== PAGES SANS SAUT (son 16/12 01:15 : « tout saute un peu ») =====
   En changeant de page, les cartes ajoutées « un peu après » (catalogue des ranges, bandeau casino, barre du parcours) arrivaient 1-2 images plus tard → petit saut.
   Maintenant elles sont posées tout de suite, avant que l'écran soit redessiné. Un seul passage par changement de page (pas de boucle). */
{const g1=fsGo;fsGo=function(s){const o=g1.apply(this,arguments);try{if(typeof pcBar==='function')pcBar();if(typeof view!=='undefined'){if(view==='list'&&typeof rgCatCard==='function')rgCatCard();if(view==='today'&&typeof mvGoCard==='function')mvGoCard()}fsMount()}catch(e){}return o}}
/* ===== CORRECTION DU COLORIAGE LISIBLE (son 16/12 01:18 : « trop zoomé, trop grisé, entouré en rouge c'est trop ») =====
   Onglets Correction (par défaut : la vraie range en couleurs pleines) / Mes réponses (ce qu'il a peint).
   Erreurs : fin cadre rouge + petite croix dans le coin, rien d'autre (pas de grisé, pas d'agrandissement, pas de halo). */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cbv]');if(!b)return;const cb=b.closest('.cb');if(!cb)return;e.stopPropagation();
 const gs=cb.querySelector('.cbgs');if(gs)gs.className='cbgs cbs'+b.dataset.cbv;cb.querySelectorAll('[data-cbv]').forEach(x=>x.classList.toggle('on',x===b))},true);
(function(){const s=document.createElement('style');s.textContent=`
.cb .cbtabs{display:flex;gap:4px;margin:2px auto 8px;padding:3px;border-radius:12px;background:rgba(255,255,255,.06);max-width:320px}
.cb .cbtabs button{flex:1;border:0;border-radius:9px;padding:7px 6px;font:inherit;font-size:13px;font-weight:700;background:transparent;color:inherit;opacity:.65;cursor:pointer}
.cb .cbtabs button.on{background:rgba(255,255,255,.14);opacity:1}
.cb .cbgs>.cbg{display:none!important}.cb .cbgs.cbs1>.cbg.rv1,.cb .cbgs.cbs2>.cbg.rv2,.cb .cbgs.cbs3>.cbg.rv3{display:grid!important}
.cb .cbt3{max-width:400px}.cb .cbt3 button{font-size:12px;padding:7px 4px}
.cb .cbg.res i{position:relative}
.cb .cbg.res i.okc,.cb .cbg.rv2 i.okc{opacity:1!important}
.cb .cberr{display:none!important}
.cb .cbg.res i.bad{transform:none!important;z-index:auto!important;font-weight:inherit!important;box-shadow:none!important;outline:1px solid rgba(255,43,74,.55)!important;outline-offset:0;z-index:1!important}
.cb .cbg.res i.bad::after{display:block!important;content:'✕'!important;position:absolute;top:1px;right:1px;width:9px;height:9px;border-radius:50%;background:#ff2b4a;color:#fff!important;font-size:7px!important;line-height:9px!important;text-align:center;text-shadow:none!important;font-weight:900}
`;document.head.appendChild(s)})();
/* ===== EN-TÊTE STATS COHÉRENT (son 16/12 01:23 : « 83 % cette semaine, ça représente quoi ? ça colle pas au détail ») =====
   Avant : un seul % mélangeant préflop + post-flop, compté juste/faux sur 7 jours → différent des tuiles du bas (notes Range sue/Hésité/Raté, période choisie).
   Maintenant : 2 chiffres Préflop / Post-flop sur 7 jours, calculés EXACTEMENT comme les tuiles du détail (sgPre / sgTable). */
{const h0=fsStatHTML;fsStatHTML=function(){let out=h0.apply(this,arguments);try{let P=null,T=null;const per=TB.per;try{TB.per=7;P=sgPre();T=sgTable()}finally{TB.per=per}
 const f=x=>x&&x.p!=null?`${x.p}<small>%</small>`:'–';
 const hero=`<div class="fshero fsh2"><div><b>${f(P)}</b><span>Préflop<br><em>${P?P.n:0} mains</em></span></div><div><b>${f(T)}</b><span>Post-flop<br><em>${T?T.n:0} décisions</em></span></div></div><p class="fshnote">7 derniers jours, même calcul que le détail en bas (« Hésité » 100, « Raté » 75 moins 10 par case fausse)</p>`;
 out=out.replace(/<div class="fshero">[\s\S]*?<\/span><\/div>/,hero).replace('<div class="fsbars">','<p class="fshnote" style="margin:10px 0 4px">% de bonnes réponses par jour (préflop + post-flop)</p><div class="fsbars">')}catch(e){}return out}}
(function(){const s=document.createElement('style');s.textContent=`
.fshero.fsh2{display:grid!important;grid-template-columns:1fr 1fr;gap:10px}
.fshero.fsh2>div{display:flex;align-items:center;gap:8px}
.fshero.fsh2 b{font-size:40px!important}
.fshero.fsh2 em{font-style:normal;opacity:.6;font-size:12px}
.fshnote{margin:6px 0 0;font-size:11.5px;opacity:.55;line-height:1.35}
`;document.head.appendChild(s)})();
/* ===== TRAVAIL : PLUS DE CASES, L'ANNEAU FAIT LA PROGRESSION (son 16/12 01:26 : « des blocs écrasés au-dessus de Reprendre ») =====
   La carte de l'anneau prend toute la place libre (pas de trou), anneau 160 px max, n/10 au centre. */
(function(){const s=document.createElement('style');s.textContent=`
#fstrav .fstd{flex:1;min-height:0;flex-direction:column;justify-content:center;gap:10px!important;margin:12px 0 4px!important;padding:12px!important}
#fstrav .fsrw{position:relative;width:min(160px,calc(100% - 20px));aspect-ratio:1;flex:0 1 auto;min-height:0;max-height:100%}
#fstrav .fsrw svg{width:100%!important;height:100%!important}
#fstrav .fsrw .fstn{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
#fstrav .fstn>div b{font-size:46px!important}
#fstrav .fsts{margin:0;font-size:14px;opacity:.85;text-align:center}#fstrav .fsts b{color:#f2b84b}
#fstrav .fslots{display:none!important}
`;document.head.appendChild(s)})();
/* ===== JEUX : LA PAGE NE PEUT PLUS DÉPASSER L'ÉCRAN (son 16/12 01:26 : « sur la page jeu le menu s'enfonce, ça scroll ») =====
   CSS seul, aucune mesure : #app a la même hauteur fixe que Travail et coupe verticalement tout ce qui dépasserait
   (texte plus gros sur son téléphone, cartes inclinées…). Le document ne peut donc jamais être plus haut que l'écran. */
(function(){const s=document.createElement('style');s.textContent=`
body.fs-jeux #app{display:flex!important;flex-direction:column;height:calc(var(--fsvh,100dvh) - var(--fshh,60px) - 24px)!important;max-height:calc(var(--fsvh,100dvh) - var(--fshh,60px) - 24px)!important;padding-bottom:6px!important;min-height:0!important;box-sizing:border-box;overflow:clip}
body.fs-jeux #fsjeux{flex:1 1 auto;height:auto!important;min-height:0!important;max-height:100%;overflow:clip}
`;document.head.appendChild(s)})();
/* ===== CHAQUE PAGE GARDE SA PLACE (son 16/12 01:29 : « faut que ça me remette sur le jeu… pourquoi un bouton Reprendre le travail ? ») =====
   - Jeux (depuis une autre page, ou en rouvrant l'appli) : retour direct dans le dernier jeu, à l'écran exact (question, correction…).
     Toucher « Jeux » quand on est déjà dans un jeu = retour au choix des jeux. Jeu terminé (écran de blocage) : on montre le choix des jeux.
   - Travail pendant un parcours : retour direct à l'étape en cours (quiz, coloriage, 10 mains, table), sans bouton intermédiaire.
   Tout est en un seul passage par geste, aucune boucle. */
const FSGK='quizpoker.fsgame';
function fsResume(k){try{if(k==='col'){if(typeof rgColSet==='function'&&!RGcolOn)rgColSet(true);RGmode='ranges';TBlast='ranges';localStorage.setItem('quizpoker.tbmode','ranges')}}catch(e){}fcGo(k)}
function fsGameMem(){try{if(typeof view==='undefined'||view!=='table')return;if(typeof PC!=='undefined'&&PC&&PC.step==='fin')return;try{const L=PCH[PCH.length-1];if(L&&L.fin&&Date.now()-L.fin<5000)return}catch(e){}if(typeof pcOn==='function'&&pcOn()&&['pre','table','duo','tp'].includes(PC.step))return;
 const k=fcGame();if(!k)return;if(document.querySelector('#app .fclock'))localStorage.removeItem(FSGK);else localStorage.setItem(FSGK,k)}catch(e){}}
{const g2=fsGo;fsGo=function(s){try{
  const v=typeof view!=='undefined'?view:'today',par=typeof pcOn==='function'&&pcOn()&&['pre','table','duo','tp'].includes(PC.step);
  if(v==='table'&&!par)fsGameMem();
  if(s==='jeux'){
   if(v==='table'&&!par){try{localStorage.removeItem(FSGK)}catch(e){}return g2.apply(this,arguments)} // déjà dans un jeu → choix des jeux
   const k=localStorage.getItem(FSGK);if(k&&typeof fcLocked==='function'&&fcLocked(k)){try{localStorage.removeItem(FSGK)}catch(e){}}else if(k&&typeof FCSEL!=='undefined'&&FCSEL[k]&&!par){fsResume(k);return}}
  if(s==='trav'&&typeof pcOn==='function'&&pcOn()){window.FSaway=false;FSsub='trav';
   if(v==='today'){if(!document.getElementById('pccol'))pcResume();return}
   const o=g2.apply(this,arguments);let n=0;const go=()=>{if(typeof view!=='undefined'&&view==='today'){pcResume();return}if(n++<15)setTimeout(go,30)};setTimeout(go,30);return o}
 }catch(e){}return g2.apply(this,arguments)}}
{const h0=fsHd;fsHd=function(cur){try{if(view==='table'&&pcOn()&&['pre','table','duo','tp'].includes(PC.step))cur='trav'}catch(e){}return h0.call(this,cur)}}
addEventListener('visibilitychange',()=>{if(document.visibilityState!=='hidden')return;fsGameMem();try{localStorage.setItem('quizpoker.fslastv',typeof view!=='undefined'&&view==='table'?'game':'other')}catch(e){}});
addEventListener('pagehide',()=>{fsGameMem();try{localStorage.setItem('quizpoker.fslastv',typeof view!=='undefined'&&view==='table'?'game':'other')}catch(e){}});
/* réouverture de l'appli : parcours en cours → déjà géré ; sinon, s'il était dans un jeu → on le remet dedans (une seule fois) */
setTimeout(()=>{try{if(FSOFF)return;if(typeof pcOn==='function'&&pcOn())return;if(view!=='today'&&view!=='table')return;if(typeof sess!=='undefined'&&sess&&!sess.over)return;
 if(localStorage.getItem('quizpoker.fslastv')!=='game')return;const k=localStorage.getItem(FSGK);if(k&&FCSEL[k]&&fcGame()!==k)fsResume(k)}catch(e){}},1000);
/* ===== PAS DE ZOOM DU NAVIGATEUR, RIEN DE PLUS LARGE QUE L'ÉCRAN (son 16/12 01:31 : « sur Jeux ça me zoome, le menu s'enfonce ») =====
   Cause : la carte de derrière de la pile Jeux (inclinée) dépassait de ~20 px à droite → la page devenait plus large que l'écran et Chrome zoomait.
   - Tout ce qui dépasse sur les côtés est coupé (overflow-x: clip, ne bloque pas « tirer pour actualiser »).
   - Zoom au pincement du navigateur coupé (son souhait). Le lecteur PDF des cours garde son propre zoom à deux doigts. */
(function(){try{const m=document.querySelector('meta[name="viewport"]');const c='width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';if(m){if(m.content!==c)m.content=c}else{const n=document.createElement('meta');n.name='viewport';n.content=c;document.head.appendChild(n)}}catch(e){}
 const s=document.createElement('style');s.textContent=`html,body.fson{overflow-x:clip}#fsjeux .fsstack{overflow:clip}`;document.head.appendChild(s)})();
/* ===== GRILLE DE COLORIAGE PLUS LISIBLE (son 16/12 01:46 : « manque légèrement de lisibilité ») =====
   Noms des mains plus grands (7,5 px → ~10 px sur son téléphone), police condensée bien grasse, léger relief sous le texte blanc,
   cases vides plus sombres pour que les couleurs ressortent, coins un peu plus ronds. Couleurs des actions inchangées (il les connaît). */
(function(){const s=document.createElement('style');s.textContent=`
.cb .cbg i{font-size:clamp(9px,2.8vw,13px)!important;font-weight:800!important;letter-spacing:-.04em;font-family:"Roboto Condensed","Arial Narrow",system-ui,sans-serif;font-stretch:condensed;border-radius:1.5px!important}
.cb .cbg i[style*="color:#fff"]{text-shadow:0 1px 1px rgba(0,0,0,.35)}
.cb .cbg i.vide{background:#25303d!important;color:rgba(255,255,255,.5)!important;opacity:1!important;box-shadow:none!important}
.cb .cbg .cbax{font-size:11px;font-weight:700;opacity:.6}
.cb .cbg{gap:2.5px!important}
`;document.head.appendChild(s)})();
/* ===== ÉTAPES DU PARCOURS EN CERCLES (son choix « C » 16/12 02:08) =====
   Sous la fine barre « Travail ▸ … » : 5 cercles reliés Quiz · Coloriage · 10 mains · Final · Post-flop.
   Étapes faites = pastille dorée ✓, étape en cours = petit anneau qui se remplit (ex. 4/10), à venir = numéro gris.
   Posé une seule fois après #pcbar, réécrit seulement si le contenu change (pas de boucle). */
function fsStpHTML(){if(!PC||PC.step==='fin')return'';const col=PC.col||null,v3=!!(col&&col.v3)||PC.step==='color'||PC.step==='quiz'||PC.step==='duo'||!!PC.col2res||!(PC.pre&&PC.pre.n>0&&!col);/* 16/12 13:27 : pendant le quiz, le coloriage n'existe pas encore → afficher quand même les 6 étapes */
 const L=PC.vA?[['q','Quiz'],['c1','Coloriage'],['pre','Ranges'],['tp','Préflop'],['c2','Confirmation'],['duo','Descente'],['tb','Post-flop']]:v3?[['q','Quiz'],['c1','Coloriage'],['pre','Préflop'],['c2','Confirmation'],['duo','Descente'],['tb','Post-flop']]:[['q','Quiz'],['pre','Préflop'],['tb','Post-flop']];
 const cur=PC.step==='quiz'?'q':PC.step==='duo'?'duo':PC.step==='tp'?'tp':PC.step==='color'?(col&&col.r2?'c2':'c1'):PC.step==='pre'?'pre':'tb',ci=L.findIndex(x=>x[0]===cur);
 const ring=(p,t)=>{const C=2*Math.PI*14;return`<svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="14" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="3.5"/>${p>0?`<circle cx="17" cy="17" r="14" fill="none" stroke="#f2b84b" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${(C*Math.min(1,p)).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 17 17)"/>`:''}</svg>${t?`<em>${t}</em>`:''}`};
 return L.map(([k,l],i)=>{let o;if(i<ci)o='✓';else if(i===ci){const pr=k==='pre'?[PC.pre.n,PC.pre.max]:k==='tp'&&PC.tp?[PC.tp.n,PC.tp.max]:k==='duo'&&PC.duo?[PC.duo.n,PC.duo.max]:k==='tb'?[PC.tb.n,PC.tb.max]:null;o=ring(pr?pr[0]/pr[1]:0,pr?pr[0]+'/'+pr[1]:'')}else o=i+1;
  return`<div class="${i<ci?'d':i===ci?'c':''}"><b>${o}</b><span>${l}</span></div>${i<L.length-1?`<hr class="${i<ci?'d':''}">`:''}`}).join('')}
{const b1=pcBar;pcBar=function(){const o=b1.apply(this,arguments);try{const b=document.getElementById('pcbar');let e=document.getElementById('fsstp');
 if(!b||!pcOn()){if(e)e.remove();return o}
 const h=fsStpHTML();if(!e){e=document.createElement('div');e.id='fsstp'}if(b.nextElementSibling!==e)b.after(e);if(e.dataset.h!==h){e.innerHTML=h;e.dataset.h=h}}catch(x){}return o}}
(function(){const s=document.createElement('style');s.textContent=`
#fsstp{display:flex!important;align-items:flex-start;margin:6px 2px 10px;padding:10px 8px 8px;border-radius:14px;background:rgba(255,255,255,.035)}
#fsstp>div{display:flex;flex-direction:column;align-items:center;gap:4px;width:52px;flex:none}
#fsstp b{position:relative;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;background:rgba(255,255,255,.08);color:rgba(255,255,255,.45)}
#fsstp .d b{background:#f2b84b;color:#1a1a1a}
#fsstp .c b{background:none}#fsstp .c svg{position:absolute;inset:0;width:100%;height:100%}#fsstp .c em{position:relative;font-style:normal;font-size:9.5px;color:#f2b84b;letter-spacing:-.03em}
#fsstp span{font-size:10px;opacity:.6;text-align:center;line-height:1.1;white-space:nowrap}#fsstp .c span{opacity:1;color:#f2b84b;font-weight:700}
#fsstp hr{flex:1;border:0;height:2px;min-width:4px;background:rgba(255,255,255,.12);margin:14px -8px 0}#fsstp hr.d{background:#f2b84b}
body.fs-trav #fsstp,body.fsquiz #fsstp{order:-3}
`;document.head.appendChild(s)})();
/* ===== PAGE TRAVAIL « A · ÉPURÉE » (son choix 16/12 02:15 : « trop surchargée, belle à être légère et aérée ») =====
   Sans cadre : petit titre centré, grand anneau doré (n sur 10), une ligne d'état, de l'air, bouton pilule dorée + rappel discret,
   puis le casino en UNE ligne fine (image, valeur · gain par session, badge vert « 1 achat possible »). La carte des constructions est fondue dans ce badge. */
fsTravHTML=function(){let n=0,r=0,run=false;try{n=pcJour();r=pcReste();run=pcOn()}catch(e){}
 const C=2*Math.PI*88,p=Math.min(1,n/PCOBJ);
 const sub=n>=PCOBJ?'Objectif du jour atteint ✓':r>0&&!run?'':run?'Parcours en cours':`<b>C'est l'heure !</b>`;
 return`<p class="fak">${run?'Parcours en cours':'Parcours du jour'}</p><div class="farw"><svg viewBox="0 0 190 190"><circle cx="95" cy="95" r="88" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="8"/>${p>0?`<circle cx="95" cy="95" r="88" fill="none" stroke="#f2b84b" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(C*p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 95 95)"/>`:''}</svg><div><b>${n}</b><span>sur ${PCOBJ}</span></div></div><p class="fasub">${sub}</p>`};
{const m0=mvGoCard;mvGoCard=function(){const o=m0.apply(this,arguments);try{const c=document.getElementById('mvgo');if(!c)return o;const x=document.getElementById('mvnx2'),k=x?x.querySelectorAll('.mvpx.ok').length:0;
 const t=k?`${k} achat${k>1?'s':''} possible${k>1?'s':''}`:'';let bd=c.querySelector('.fabdg');if(!t){if(bd)bd.remove()}else{if(!bd){bd=document.createElement('em');bd.className='fabdg';const a=c.querySelector('.mvga');a?c.insertBefore(bd,a):c.appendChild(bd)}if(bd.textContent!==t)bd.textContent=t}}catch(e){}return o}}
(function(){const s=document.createElement('style');s.textContent=`
#fstrav .fsk,#fstrav .fsh1,#fstrav .fstd,#fstrav .fslots,#fstrav .fsbig,#fstrav .fsnx{display:none!important}
#fstrav{display:flex!important;flex-direction:column;align-items:center;justify-content:center;padding:0!important}
#fstrav .fak{margin:0 0 18px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;font-weight:700;opacity:.5}
#fstrav .farw{position:relative;width:min(200px,30vh,62vw);aspect-ratio:1}
#fstrav .farw svg{position:absolute;inset:0;width:100%;height:100%}
#fstrav .farw div{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
#fstrav .farw b{font:600 clamp(48px,9vh,68px)/1 Fraunces,Georgia,serif}
#fstrav .farw span{font-size:13px;opacity:.5;margin-top:4px}
#fstrav .fasub{margin:18px 0 0;font-size:15px;opacity:.8;text-align:center}#fstrav .fasub b{color:#f2b84b}
body.fs-trav #pcgo,body.fs-trav #fsres{padding:0 4px!important}
body.fs-trav #pcgo .pcgo,body.fs-trav #fsres .pcgo,body.fs-trav #pcres .pcgo{border-radius:999px!important;padding:16px!important;font-size:18px!important;font-weight:700!important;color:#10202a!important;background:linear-gradient(135deg,#f5cf7a,#e0a83c)!important;box-shadow:0 12px 30px rgba(242,184,75,.22)!important}
body.fs-trav #pcgo .pcgo small,body.fs-trav #fsres .pcgo small{font-size:0!important}
body.fs-trav #pcgo .pcgo:not(.wait)::after{content:'';}
body.fs-trav #pcgo:not(:has(.wait))::after{content:'Quiz · coloriage · préflop · table · ~10 min';display:block;text-align:center;font-size:12px;opacity:.45;margin:8px 0 0}
body.fs-trav #pcgo .pcgo.wait{background:transparent!important;color:inherit!important;box-shadow:none!important;border:1.5px solid rgba(255,255,255,.14)!important}
body.fs-trav #pcgo .pcgo.wait small{font-size:12px!important;opacity:.6}
#mvgo .fabdg{display:none!important}
`;document.head.appendChild(s)})();
/* ===== COLORIAGE IDENTIQUE JEU LIBRE / PARCOURS + ÉTAPES VISIBLES PENDANT LE COLORIAGE DU PARCOURS (son 16/12 02:19) =====
   - Boutons d'action dans leurs vraies couleurs (plus de filtre qui les ternissait), choisi = anneau blanc, partout pareil.
   - Le coloriage du parcours (#pccol) cachait la barre et les étapes : les étapes en cercles sont posées en haut du coloriage. */
{const b2=rgCbBoard;rgCbBoard=function(w,S){let h=b2.apply(this,arguments);try{if(w==='pc'&&typeof fsStpHTML==='function'){const st=fsStpHTML();if(st)h=`<div class="fsstpc">${st}</div>`+h}}catch(e){}return h}}
(function(){const s=document.createElement('style');s.textContent=`
.cb .cbpal button{filter:none!important}
.fsstpc{display:flex!important;align-items:flex-start;margin:0 0 8px;padding:10px 8px 8px;border-radius:14px;background:rgba(255,255,255,.035)}
.fsstpc>div{display:flex;flex-direction:column;align-items:center;gap:4px;width:52px;flex:none}
.fsstpc b{position:relative;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;background:rgba(255,255,255,.08);color:rgba(255,255,255,.45)}
.fsstpc .d b{background:#f2b84b;color:#1a1a1a}.fsstpc .c b{background:none}.fsstpc .c svg{position:absolute;inset:0;width:100%;height:100%}
.fsstpc span{font-size:10px;opacity:.6;text-align:center;line-height:1.1;white-space:nowrap}.fsstpc .c span{opacity:1;color:#f2b84b;font-weight:700}
.fsstpc hr{flex:1;border:0;height:2px;min-width:4px;background:rgba(255,255,255,.12);margin:14px -8px 0}.fsstpc hr.d{background:#f2b84b}
.fsstpc .c b{box-shadow:inset 0 0 0 3px #f2b84b}
`;document.head.appendChild(s)})();
/* ===== TRAVAIL FINI : MOINS DE TEXTE (son 16/12 02:21 : « trop de texte… le compte à rebours pourrait remplacer le texte ») =====
   - Le compte à rebours (qui défile déjà) devient le seul texte : grand, doré, sous l'anneau. Plus de phrase « se débloque à… ».
   - « lancer quand même » = petit lien discret. Rappel = petite cloche ronde en haut à droite (🔔 activé / 🔕 coupé).
   - Le casino reprend son bandeau complet + la construction possible en dessous (place libérée). */
(function(){const s=document.createElement('style');s.textContent=`
body.fs-trav #pcgo .pcgo.wait{border:0!important;background:none!important;padding:4px!important;font:600 40px/1.1 Fraunces,Georgia,serif!important;color:#f2b84b!important;font-variant-numeric:tabular-nums;letter-spacing:.01em;flex-direction:row!important;justify-content:center;align-items:center;gap:8px}
body.fs-trav #pcgo .pcgo.wait small{display:none!important}
body.fs-trav #pcgo .pclk[data-pc="force"]{display:block;margin:2px auto 0!important;background:none!important;border:0!important;box-shadow:none!important;padding:4px 10px!important;font-size:12.5px!important;opacity:.45;text-decoration:underline;text-underline-offset:3px;color:inherit!important;width:auto!important}
body.fs-trav #pcgo .pclk[data-pc^="push"]{position:fixed;top:calc(12px + env(safe-area-inset-top));right:12px;z-index:30;width:34px!important;height:34px!important;padding:0!important;margin:0!important;border-radius:50%!important;border:1px solid rgba(255,255,255,.12)!important;background:rgba(255,255,255,.05)!important;font-size:0!important;color:transparent!important;box-shadow:none!important;opacity:.7}
body.fs-trav #pcgo .pclk[data-pc="pushoff"]::before{content:'🔔';font-size:15px;color:#fff}
body.fs-trav #pcgo .pclk[data-pc="push"]::before{content:'🔕';font-size:15px;color:#fff;opacity:.6}
body.fs-trav #fstrav .fasub:empty{display:none}
`;document.head.appendChild(s)})();
/* ===== DOS DE CARTE CASINO BORDEAUX + COMPTE À REBOURS EN DIRECT (son choix « A » 16/12 02:22) =====
   Jeu fait : la carte du dessus est retournée (dos bordeaux à losanges dorés, cadre or), médaillon doré avec H:MM:SS qui défile chaque seconde,
   « Coloriage · fait ✓ » + « Revient à 15:42 ». Le HTML généré reste identique d'une seconde à l'autre (le chiffre est écrit à part, sans redessiner la page). */
const fsHms=ms=>{const t=Math.max(0,Math.ceil(ms/1e3)),h=Math.floor(t/3600),m=Math.floor(t%3600/60),x=t%60;return(h?h+':'+String(m).padStart(2,'0'):String(m))+':'+String(x).padStart(2,'0')};
{const j0=fsJeuxHTML;fsJeuxHTML=function(){let h=j0.apply(this,arguments);try{h=h.replace(/<div class="fssc fsfr fslk"><div class="fsdos">[\s\S]*?<\/span><\/div><\/div>/,()=>{
  const top=FCORD.find(k=>fcLocked(k)&&h.includes(FCN[k]+' ✓'))||'';const s=fcSt(top);if(!top||!s.lock)return'$&';
  return`<div class="fssc fsfr fslk fsbkA"><div class="fr"><div class="med"><span class="sp">♠</span><b data-fscd="${s.lock}">·</b><small>avant de rejouer</small></div><div class="nm">${FCN[top]}</div><div class="tm">Revient à ${fcHeure(s.lock)}</div></div></div>`})}catch(e){}return h}}
function fsCdFill(){try{let fin=false;document.querySelectorAll('[data-fscd]').forEach(b=>{const l=+b.dataset.fscd-Date.now(),t=l>0?fsHms(l):'0:00';if(l<=0)fin=true;const n=b.firstChild;if(n&&n.nodeType===3){if(n.nodeValue!==t)n.nodeValue=t}else b.textContent=t});
 if(fin&&!fsCdFill.d){fsCdFill.d=1;setTimeout(()=>{fsCdFill.d=0;try{fsMemo.c={};fsMount()}catch(e){}},1200)}}catch(e){}}
setInterval(fsCdFill,1000);{const f0=fsMount;fsMount=function(){const o=f0.apply(this,arguments);fsCdFill();return o}}
(function(){const lat=`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22"><path d="M11 0L22 11L11 22L0 11Z" fill="none" stroke="#d9a441" stroke-opacity=".35" stroke-width="1"/><circle cx="11" cy="11" r="1.6" fill="#d9a441" fill-opacity=".45"/></svg>')}")`;
 const s=document.createElement('style');s.textContent=`
.fssc.fsbkA{background:${lat},radial-gradient(circle at 50% 40%,#7a1a2e,#3a0c17)!important;color:#f5e6c8;display:flex;align-items:center;justify-content:center}
.fsbkA .fr{position:absolute;inset:12px;border:2px solid rgba(217,164,65,.7);border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}
.fsbkA .med{width:min(170px,52%);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#4a0f1d,#2a0810);border:3px solid #d9a441;box-shadow:0 0 0 6px rgba(217,164,65,.18);display:flex;flex-direction:column;align-items:center;justify-content:center}
.fsbkA .sp{font-size:28px;color:#d9a441;line-height:1}
.fsbkA .med b{font:600 32px/1.15 Fraunces,Georgia,serif;color:#fff;font-variant-numeric:tabular-nums}
.fsbkA .med small{font-size:11px;opacity:.7}
.fsbkA .nm{margin-top:12px;font:600 22px Fraunces,Georgia,serif;color:#fff;text-align:center}
.fsbkA .tm{font-size:13px;color:#d9a441}
`;document.head.appendChild(s)})();
/* ===== PAGE STATS « B · PAR JEU » (son choix 16/12 02:32) =====
   Ordre : titre · graphique à 3 courbes (#pcstats, JAMAIS modifié) · par jeu (7 j) · ranges les plus fragiles (tous jeux, 30 j, top 3)
   · préflop par spot (tous tapis confondus, ordre BTN → SB vs BB → SB vs BTN limp → BB… → HU) · post-flop : 3 spots les plus fragiles
   · coloriage au 1er essai · régularité 4 semaines. Les anciennes tuiles/détails sont masqués (sauf la page #synchro). */
const FSPN={btn:'BTN',sbbb:'SB vs BB',sblimp:'SB vs BTN limp',bbbtn:'BB vs BTN limp',bbsb:'BB vs SB limp',husb:'HU SB',hubb:'HU BB'};
fsStatHTML=function(){return`<span class="fsk">Ma progression</span><h1 class="fsh1">Mes stats</h1>`};
function fsStat2HTML(){const now=Date.now(),D=864e5,T=(typeof TMLOG!=='undefined'&&TMLOG)||[],L=(typeof RGLOG!=='undefined'&&RGLOG)||[],pct=(a,b)=>b?Math.round(100*a/b):null,col=p=>p==null?'':p<70?'#e5484d':p<90?'#f2b84b':'#3fbf7f';
 const sec=(t,sm,b)=>`<div class="fs2c"><h3>${t}${sm?`<small>${sm}</small>`:''}</h3>${b}</div>`;
 /* par jeu, 7 j */
 const G=[['rg','Ranges'],['tp','Préflop'],['duo','Descente'],['tb','Postflop']].map(([k,l])=>{const E=T.filter(x=>x.g===k&&now-x.t<7*D);let p=null;
  if(k==='col'){const v=E.map(x=>+x.ok).filter(x=>!isNaN(x));p=v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):null}else p=pct(E.filter(x=>x.ok).length,E.length);
  return`<div><b style="color:${col(p)}">${p==null?'–':p+'%'}</b><span>${l}</span><small>${E.length} ${k==='col'?'grille'+(E.length>1?'s':''):'rép.'}</small></div>`}).join('');
 let h=sec('Par jeu','7 derniers jours',`<div class="fs2g">${G}</div>`);
 const row3=(t,p,n,i,u)=>`<div class="fs2f"><em>${i+1}</em><span>${t}<small style="display:block;opacity:.55;font-size:11px">${n} ${u||'main'}${n>1?'s':''} jouée${n>1?'s':''}</small></span><b style="color:${col(p)}">${p} %<small style="display:block;font-size:11px;font-weight:500;opacity:.55;color:#fff">juste</small></b></div>`;
 /* ranges les plus fragiles (toutes les erreurs préflop de tous les jeux + erreurs de coloriage au 1er essai), 30 j */
 const R30=L.filter(x=>x.id&&now-x.t<30*D),by={};R30.forEach(x=>{const o=by[x.id]=by[x.id]||{n:0,e:0};o.n++;if(x.a!==x.g)o.e++});
 try{((RGcol&&RGcol.log)||[]).filter(x=>x.ess===1&&now-x.t<30*D&&x.id).forEach(x=>{const o=by[x.id]=by[x.id]||{n:0,e:0};o.e+=(x.e||0)})}catch(e){}
 const lab=id=>{const b=id.replace(/\d+$/,'');return(FSPN[b]||b)+' · '+id.slice(b.length)+' BB'};
 const fr=Object.entries(by).filter(([,o])=>o.n>=10).map(([id,o])=>{const k=o.n-R30.filter(x=>x.id===id&&x.a!==x.g).length;return[id,pct(k,o.n),o.n]}).filter(x=>x[1]<100).sort((a,b)=>a[1]-b[1]||b[2]-a[2]).slice(0,3);
 h+=sec('Ranges les plus fragiles','tous les jeux · 30 j',fr.length?fr.map(([id,p,n],i)=>row3(lab(id),p,n,i)).join(''):'<p class="fs2m">Pas encore assez de mains pour en tirer quelque chose.</p>');
 /* préflop par spot, tous tapis confondus */
 const sp=Object.keys(FSPN).map(b=>{const E=R30.filter(x=>x.id.replace(/\d+$/,'')===b);return[b,pct(E.filter(x=>x.a===x.g).length,E.length),E.length]}).filter(x=>x[2]>=5).sort((a,b)=>a[1]-b[1]).slice(0,3).map(([b,p,n],i)=>row3(FSPN[b],p,n,i)).join('');
 h+=sec('Préflop : à retravailler','3 spots les moins maîtrisés · tous tapis · 30 j',sp||'<p class="fs2m">Pas encore assez de mains préflop.</p>');
 /* post-flop : 3 spots les plus fragiles */
 const st={},d0=new Date(now-30*D).toLocaleDateString('sv-SE');try{Object.entries((TB&&TB.js)||{}).forEach(([d,e])=>{if(d<d0)return;Object.entries(e).forEach(([k,x])=>{const y=st[k]=st[k]||{ok:0,ko:0};y.ok+=x.ok;y.ko+=x.ko})})}catch(e){}
 const nm=k=>{try{const s=TBR&&TBR.spots.find(x=>x.id===k);if(s)return(s.rue?s.rue+' · ':'')+(s.titre||s.nom||k)}catch(e){}return k};
 const pf=Object.entries(st).filter(([,x])=>x.ok+x.ko>=3).map(([k,x])=>[k,pct(x.ok,x.ok+x.ko),x.ok+x.ko]).sort((a,b)=>a[1]-b[1]).slice(0,3);
 h+=sec('Post-flop : à retravailler','3 spots les plus fragiles · 30 j',pf.length?pf.map(([k,p,n],i)=>row3(nm(k),p,n,i,'décision')).join(''):'<p class="fs2m">Pas encore assez de mains post-flop.</p>');
 /* régularité 4 semaines */
 const days=[];for(let i=27;i>=0;i--){const a=new Date();a.setHours(0,0,0,0);a.setDate(a.getDate()-i);const b=+a+D;days.push([T.filter(x=>x.t>=+a&&x.t<b).length+L.filter(x=>x.t>=+a&&x.t<b&&!T.length).length,i===0])}
 const mx=Math.max(1,...days.map(x=>x[0]));const act=days.filter(x=>x[0]).length;
 h+=sec('Régularité',`${act} jour${act>1?'s':''} actif${act>1?'s':''} sur 28`,`<div class="fs2h">${days.map(([v,t])=>`<i class="${t?'t':''}" style="opacity:${v?Math.min(1,.3+.7*v/mx):.08}"></i>`).join('')}</div>`);
 return h}
{const f1=fsMount;fsMount=function(){const o=f1.apply(this,arguments);try{if(!FSOFF&&typeof view!=='undefined'&&view==='stats'){const app=document.getElementById('app');if(app)fsPut(app,'fsstat2',fsMemo('stat2',8000,fsStat2HTML))}
 document.body.classList.toggle('fssync',location.hash==='#synchro')}catch(e){}return o}}
(function(){const s=document.createElement('style');s.textContent=`
body.fs-stats:not(.fssync) #app{display:flex!important;flex-direction:column}
body.fs-stats:not(.fssync) #app>*{order:9}
body.fs-stats:not(.fssync) #app>#fsstat{order:0}body.fs-stats:not(.fssync) #app>#pcstats{order:1}body.fs-stats:not(.fssync) #app>#fsstat2{order:2}
body.fs-stats:not(.fssync) #app>*:not(#fsstat):not(#pcstats):not(#fsstat2){display:none!important}
#fsstat2{display:block}#fsstat .fshero,#fsstat .fsbars,#fsstat .fsbl,#fsstat .fspills,#fsstat .fsweak,#fsstat .fshnote{display:none!important}
.fs2c{background:rgba(255,255,255,.04);border-radius:16px;padding:14px;margin:12px 0}
.fs2c h3{margin:0 0 10px;font-size:15px}.fs2c h3 small{font-weight:500;opacity:.5;font-size:12px;margin-left:6px}
.fs2g{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;text-align:center}.fs2g b{display:block;font:600 20px Fraunces,Georgia,serif}.fs2g span{display:block;font-size:11px;opacity:.8}.fs2g small{font-size:10px;opacity:.45}
.fs2f{display:grid;grid-template-columns:22px 1fr auto;grid-template-rows:auto auto;column-gap:8px;align-items:center;padding:6px 0;border-top:1px solid rgba(255,255,255,.06)}.fs2f:first-of-type{border-top:0}
.fs2f em{grid-row:1/3;font-style:normal;font:600 20px Fraunces,Georgia,serif;color:#e5484d}.fs2f span{font-size:14px;font-weight:600}.fs2f b{font-size:13px;color:#e5484d;text-align:right}.fs2f small{grid-column:2/4;font-size:11.5px;opacity:.5}
.fs2r{display:grid;grid-template-columns:minmax(0,1fr) 70px 40px 26px;align-items:center;gap:8px;font-size:13px;margin:7px 0}.fs2r span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fs2r b{text-align:right}.fs2r small{opacity:.4;font-size:10.5px;text-align:right}
.fs2b{height:6px;border-radius:3px;background:rgba(255,255,255,.1)}.fs2b i{display:block;height:100%;border-radius:3px}
.fs2s{display:flex;align-items:flex-end;gap:4px;height:70px}.fs2s i{flex:1;border-radius:4px 4px 0 0;opacity:.85;max-width:26px}
.fs2sl{display:flex;justify-content:space-between;font-size:11px;opacity:.5;margin-top:6px}
.fs2h{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}.fs2h i{aspect-ratio:1;border-radius:5px;background:#f2b84b}.fs2h i.t{box-shadow:0 0 0 2px #fff}
.fs2m{margin:0;font-size:13px;opacity:.55}
`;document.head.appendChild(s)})();
/* ===== NOTE DES STATS SANS PLAFOND, HÉSITÉ = 100 (son ask 16/12 02:40) =====
   Stats seulement : « Hésité » compte 100, et le plafond à 50 (ligne ratée récemment) ne s'applique pas.
   La répétition espacée garde son traitement interne (Hésité = plus fragile, plafond). */
var RGqRaw=null;
{const q0=rgQ;rgQ=function(q){const c=q0(q);RGqRaw={c,r:q,t:Date.now()};return c}}
function sgNote(q){try{const e=RGev;if(e&&e.a!==e.g)return 0;if(e&&e.self===1&&e.a===e.g)return 1;
 if(RGqRaw&&RGqRaw.c===q&&Date.now()-RGqRaw.t<1500)return RGqRaw.r}catch(x){}return q}
/* ===== GLISSER DEPUIS LE CATALOGUE ET LES PAGES LONGUES (son retour 16/12 02:57 : « bloqué sur la page Cours ») =====
   Le catalogue des ranges (#rgcat, ouvert depuis Cours) bloquait le glisser (body.pgon). Maintenant : glisser vers la droite = Jeux,
   vers la gauche = retour à la liste Cours ; le catalogue se ferme. touch-action pan-y : le navigateur laisse toujours le geste horizontal à l'app. */
(function(){if(FSOFF)return;const st=document.createElement('style');st.textContent='body.fson #app,body.fson #rgcat{touch-action:pan-y}';document.head.appendChild(st);
 let S=null;const sx=el=>{for(let e=el;e&&e!==document.body;e=e.parentElement){if(e.scrollWidth>e.clientWidth+4){const o=getComputedStyle(e).overflowX;if(o==='auto'||o==='scroll')return true}}return false};
 document.addEventListener('touchstart',e=>{S=null;if(e.touches.length!==1)return;const c=document.getElementById('rgcat');if(!c||document.getElementById('pccol'))return;
  const t=e.target;if(!c.contains(t)||(t.closest&&t.closest('input,textarea,select,[contenteditable]'))||sx(t))return;const x=e.touches[0].clientX;if(x<16||x>innerWidth-16)return;
  S={x,y:e.touches[0].clientY,t:Date.now()}},{passive:true});
 document.addEventListener('touchend',e=>{if(!S)return;const s=S;S=null;const c=e.changedTouches[0],dx=c.clientX-s.x,dy=c.clientY-s.y;
  if(Date.now()-s.t>900||Math.abs(dx)<60||Math.abs(dx)<1.5*Math.abs(dy))return;const cat=document.getElementById('rgcat');if(!cat)return;
  cat.remove();document.body.classList.remove('pgon');const i=FS5.indexOf('list');try{fsGo(dx>0&&i>0?FS5[i-1]:'list')}catch(er){}scrollTo(0,0)},{passive:true});
 document.addEventListener('touchcancel',()=>{S=null},{passive:true})})();
/* ===== FIN DU PARCOURS : RETOUR SUR LA PAGE TRAVAIL (son ask 16/12 03:31 : « ça me laisse sur ce jeu-là ») =====
   Dès que le parcours est fini, la page Travail s'ouvre sous la carte « Travail terminé » ; OK la ferme et on reste sur Travail. */
{const eT=pcEnd;pcEnd=function(){const on=!!PC;const x=eT.apply(this,arguments);if(on&&!FSOFF)setTimeout(()=>{try{window.FSaway=0;fsGo('trav')}catch(e){}},60);return x}}
document.addEventListener('click',e=>{if(FSOFF||!(e.target.closest&&e.target.closest('#pcfin [data-pc="close"]')))return;setTimeout(()=>{try{if(!(typeof view!=='undefined'&&view==='today'&&fsCur()==='trav'))fsGo('trav')}catch(er){}},0)});
/* ===== PARCOURS EN PAUSE PENDANT LES JEUX LIBRES + ARRÊTER = ARRÊTER (son retour 16/12 03:40) =====
   1) Un jeu libre lancé pendant l'étape préflop / post-flop d'un parcours = le VRAI jeu libre (pas de bandeau, pas de table du parcours).
      Le parcours est mis de côté (PCpause), jamais perdu : il reste enregistré (pcSave l'écrit toujours), et Travail le reprend tel quel.
   2) « Arrêter » dans le quiz d'un parcours arrête tout le parcours (avant : finissait le quiz et passait à la suite). Seul un parcours fini compte. */
var PCpause=null;const PCPK='quizpoker.pcpause';
{const s0=pcSave;pcSave=function(){if(!PC&&PCpause){try{localStorage.setItem(PCK,JSON.stringify(PCpause));localStorage.setItem(PCHK,JSON.stringify(PCH.slice(-500)))}catch(e){}return}return s0.apply(this,arguments)}}
function pcPause(){if(window.PCduoGo||!(pcOn()&&['pre','table','duo','quiz','color','tp'].includes(PC.step)))return;if(PC.step==='table'){try{pcRestore()}catch(e){}}PCpause=PC;PC=null;try{localStorage.setItem(PCPK,'1')}catch(e){}pcSave();document.getElementById('pcbar')?.remove();document.getElementById('fsstp')?.remove()}
function pcUnpause(){if(!PCpause)return false;if(!PC){PC=PCpause}PCpause=null;try{localStorage.removeItem(PCPK)}catch(e){}pcSave();return true}
/* au rechargement de l'app, le parcours redevient actif (règle : il se rouvre tout seul) */
try{localStorage.removeItem(PCPK)}catch(e){}
{const g0=fcGo;fcGo=function(){try{pcPause()}catch(e){}return g0.apply(this,arguments)}}
if(typeof fsResume==='function'){const r0=fsResume;fsResume=function(){try{pcPause()}catch(e){}return r0.apply(this,arguments)}}
{const f0=fsGo;fsGo=function(t){if(t==='trav'&&PCpause){const st=PCpause.step;pcUnpause();const x=f0.apply(this,arguments);if(st==='table'){try{pcStep('table')}catch(e){}}return x}return f0.apply(this,arguments)}}
{const p0=pcStart;pcStart=function(){if(PCpause){const st=PCpause.step;pcUnpause();if(st==='table')pcStep('table');else pcResume();return}return p0.apply(this,arguments)}}
{const r0=pcResume;pcResume=function(){if(PCpause&&!PC){const st=PCpause.step;pcUnpause();if(st==='table'){pcStep('table');return}}if(pcOn('table')&&!PC.tbPrev){pcStep('table');return}return r0.apply(this,arguments)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act="stop"]');if(!b)return;e.stopImmediatePropagation();e.preventDefault()},true);/* 16/12 13:28 : plus d'arrêt du parcours (son ask) */
/* ===== DÉFI VALIDÉ : LA CARTE SE RETOURNE (son choix B 16/12 08:49, sur tous les jeux libres) =====
   À la fin d'un bloc (Ranges, Préflop, Postflop, Descente, Coloriage) : voile + dos de carte bordeaux qui se retourne avec ✓,
   « Défi validé ! », ce qui a été fait, « tu peux t'arrêter là », bouton « Voir les autres jeux » et lien « Revoir la correction ». */
function fcDoneTxt(k){return fcQLab(k)}
function fcDone(k){if(FSOFF)return;document.getElementById('fcdone')?.remove();const s=fcSt(k),o=document.createElement('div');o.id='fcdone';
 o.innerHTML=`<div class="fcdc"><div class="fcdb"><span>✓</span></div></div><h2>Défi validé !</h2><p>${FCN[k]} · ${fcDoneTxt(k)}</p><p class="fcdl">Tu peux t'arrêter là, la carte revient à ${fcHeure(s.lock)}</p><button class="fcdgo" data-fcd="go">Voir les autres jeux</button>`;
 document.body.appendChild(o);try{navigator.vibrate&&navigator.vibrate([15,40,25])}catch(e){}}
{const i1=fcInc;fcInc=function(k){const av=fcSt(k).lock;const x=i1.apply(this,arguments);try{if(!av&&fcSt(k).lock)setTimeout(()=>fcDone(k),650)}catch(e){}return x}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#fcdone [data-fcd]');if(!b)return;e.preventDefault();e.stopPropagation();document.getElementById('fcdone')?.remove();
 if(b.dataset.fcd==='go'){try{localStorage.removeItem('quizpoker.fsgame')}catch(er){}try{fsGo('jeux')}catch(er){}}},true);
(function(){const st=document.createElement('style');st.textContent=`
#fcdone{position:fixed;inset:0;z-index:9990;background:rgba(3,6,10,.78);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:calc(130px + env(safe-area-inset-top)) 20px 20px;text-align:center;animation:fcdIn .25s ease-out;color:#e8edf2}
#fcdone .fcdc{perspective:900px;margin-bottom:10px}
#fcdone .fcdb{width:min(150px,38vw);aspect-ratio:5/7;border-radius:14px;border:3px solid #d9b25a;background:repeating-linear-gradient(45deg,#5a1626 0 8px,#6b1f33 8px 16px);display:flex;align-items:center;justify-content:center;box-shadow:0 14px 40px rgba(0,0,0,.7);animation:fcdFlip .7s cubic-bezier(.2,.8,.2,1) both}
#fcdone .fcdb span{width:44%;aspect-ratio:1;border-radius:50%;background:#2a0d16;border:2px solid #d9b25a;color:#f2c94c;display:flex;align-items:center;justify-content:center;font:800 clamp(24px,8vw,34px) Georgia,serif}
#fcdone h2{margin:4px 0 0;font:700 26px Fraunces,Georgia,serif;color:#f2c94c}
#fcdone p{margin:0;font-size:14px;opacity:.85}#fcdone .fcdl{opacity:.65;font-size:13px;margin-bottom:10px}
#fcdone .fcdgo{border:0;border-radius:999px;padding:12px 28px;font:800 15px system-ui;background:linear-gradient(#f5d27a,#d9a93a);color:#2a1a05;cursor:pointer}
#fcdone .fcdrv{border:0;background:none;color:inherit;opacity:.6;text-decoration:underline;font-size:13px;padding:8px;cursor:pointer}
@keyframes fcdIn{from{opacity:0}to{opacity:1}}
@keyframes fcdFlip{0%{transform:rotateY(180deg) scale(.85);filter:brightness(1.6)}60%{transform:rotateY(-8deg) scale(1.03)}100%{transform:rotateY(0) scale(1)}}`;document.head.appendChild(st)})();
/* ===== PROGRESSION DU DÉFI EN RONDS SUR LES JEUX LIBRES (son choix A 16/12 08:59) =====
   En haut de chaque jeu libre : un rond par main / bonne réponse / série à faire (FCQ), or ✓ = fait, anneau or = en cours. Jamais pendant le parcours. */
function fcProgHTML(){try{if(FSOFF||typeof view==='undefined'||view!=='table'||fcInPc())return'';const k=fcGame();if(!k||!FCQ[k]||fcLocked(k))return'';
 const n=Math.min(fcSt(k).n||0,FCQ[k]),q=FCQ[k];let h='';for(let i=1;i<=q;i++)h+=i<=n?'<i class="d">✓</i>':i===n+1?`<i class="c">${i}</i>`:`<i>${i}</i>`;
 return`<div class="fcpg${q<=3?' fcpg3':''}${k==='col'?' fcpgcol':''}">${h}</div>`}catch(e){return''}}
{const fm=fsMount;fsMount=function(){const o=fm.apply(this,arguments);try{const app=document.getElementById('app'),h=fcProgHTML();if(app){if(h){const el=fsPut(app,'fcprog',h,'pre');if(app.firstElementChild!==el)app.prepend(el)}else document.getElementById('fcprog')?.remove()}}catch(e){}return o}}
(function(){const st=document.createElement('style');st.textContent=`
#fcprog{margin:4px 0 6px}
#fcprog .fcpg{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:6px 10px;border-radius:14px;background:rgba(255,255,255,.04)}
#fcprog .fcpg3{justify-content:center;gap:18px}
#fcprog i{width:22px;height:22px;flex:none;border-radius:50%;background:rgba(255,255,255,.08);display:grid;place-items:center;font:800 10px system-ui;font-style:normal;color:rgba(255,255,255,.4)}
#fcprog i.d{background:#f2b84b;color:#1a1a1a}
#fcprog i.c{background:none;box-shadow:inset 0 0 0 2.5px #f2b84b;color:#f2b84b}
@media (max-height:700px){#fcprog:has(.fcpgcol){display:none!important}}`;document.head.appendChild(st)})();
/* ===== DÉFIS = BONNES RÉPONSES, PLUS FACILE QUAND ÇA COINCE (son ask 16/12 09:06) =====
   Tous les jeux libres comptent seulement les réussites : Préflop 10 mains justes, Ranges 3 bonnes réponses, Postflop 3 mains justes,
   Descente 1 série sans faute, Coloriage 1 range à 100 %. Ranges / Préflop : difficulté normale, un peu plus facile à chaque erreur du défi en cours. Révisions dues toujours servies d'abord. */
function fcQLab(k){const q=FCQ[k];return k==='col'?'1 range à 100 %':k==='duo'?q+' série'+(q>1?'s':'')+' sans faute':k==='rg'?q+' bonne'+(q>1?'s':'')+' réponse'+(q>1?'s':''):q+' main'+(q>1?'s':'')+' juste'+(q>1?'s':'')}
{const d0=rgDeal;rgDeal=function(){let on=false;try{on=!FSOFF&&RGmode==='ranges'&&!RGduoOn&&!RGcolOn&&!fcInPc()&&!(typeof pcOn==='function'&&pcOn('pre'))}catch(e){}
 if(!on)return d0.apply(this,arguments);const k=RGtpOn?'tp':'rg',ko=fcSt(k).ko||0,q0=(RGq||[]).slice(),L0=RGM.ln||{},ld={},now=Date.now();for(const z in L0)ld[z]=L0[z].d;const x=d0.apply(this,arguments);
 /* 16/12 09:12 (son précision) : difficulté normale ; chaque erreur du défi en cours rend la suite un peu plus facile (15 % par erreur, max 75 %). Révisions dues jamais touchées. */
 try{if(!ko||!x||x.duo||x.rev||!RG[x.id])return x;const it=RGM.it[x.id+'|'+x.r+','+x.c];if(q0.some(z=>z.id===x.id&&z.r===x.r&&z.c===x.c)||(it&&it.d<=now)||Object.keys(ld).some(z=>RGM.ln&&RGM.ln[z]&&RGM.ln[z].d!==ld[z]))return x;
  if(!rgDur(x.id,x.r,x.c)||Math.random()>=Math.min(.75,.15*ko))return x;
  const c=[];for(let r=0;r<13;r++)for(let k2=0;k2<13;k2++){if(RGd&&RGd.id===x.id&&RGd.r===r&&RGd.c===k2)continue;if(!rgDur(x.id,r,k2))c.push([r,k2])}
  if(!c.length)return x;const[r,k2]=c[Math.floor(Math.random()*c.length)];return{id:x.id,r,c:k2}}catch(e){return x}}}
{const r0=rgRecord;rgRecord=function(q){const x=r0.apply(this,arguments);try{if(!FSOFF&&RGmode==='ranges'&&!RGduoOn&&!RGcolOn&&!fcInPc()&&!(typeof pcOn==='function'&&pcOn('pre'))){const e=RGev,bon=!!(e&&e.a===e.g&&e.self!==0&&q>0);if(!bon){const st=fcSt(RGtpOn?'tp':'rg');st.ko=(st.ko||0)+1;fcSave()}}}catch(e){}return x}}
{const i2=fcInc;fcInc=function(k){const av=fcSt(k).lock;const x=i2.apply(this,arguments);try{if(!av&&fcSt(k).lock){fcSt(k).ko=0;fcSave()}}catch(e){}return x}}
/* ===== TRAVAIL : CONSTRUCTION EN SIMPLE TEXTE (son ask 16/12 09:10) : plus de cadre ni de clic, seul « Mon casino » ouvre l'île ===== */
{const m1=mvGoCard;mvGoCard=function(){const o=m1.apply(this,arguments);try{const x=document.getElementById('mvnx2');if(x&&x.dataset.mvopen)delete x.dataset.mvopen}catch(e){}return o}}
(function(){const st=document.createElement('style');st.textContent=`body.fson #mvnx2{background:none!important;border:0!important;box-shadow:none!important;border-radius:0!important;cursor:default!important;padding:6px 16px 0!important;margin:4px 6px 0!important}
body.fson #mvnx2 .mvsol{border-bottom:0!important;padding-bottom:2px!important}`;document.head.appendChild(st)})();
/* ===== QUIZ → COLORIAGE SANS FLASH DE LA PAGE TRAVAIL (son retour 16/12 09:14) =====
   Les grilles se chargent dès le début du parcours ; pendant le passage quiz → coloriage (max 3 s), la page est masquée au lieu d'afficher Travail. */
{const s1=pcStart;pcStart=function(){const x=s1.apply(this,arguments);try{if(!RG&&typeof rgLoad==='function')rgLoad()}catch(e){}return x}}
setTimeout(()=>{try{if(PC&&PC.step==='quiz'&&!RG&&typeof rgLoad==='function')rgLoad()}catch(e){}},1500);
window.PCwT=0;
{const f1=finish;finish=function(){const q=typeof pcOn==='function'&&pcOn('quiz');if(q){window.PCwT=Date.now();setTimeout(()=>{try{fsMount()}catch(e){}},3100)}const x=f1.apply(this,arguments);if(q){try{fsMount()}catch(e){}}return x}}
{const fm2=fsMount;fsMount=function(){const o=fm2.apply(this,arguments);try{const w=!FSOFF&&!window.FSaway&&Date.now()-window.PCwT<3000&&PC&&(PC.step==='pre'||PC.step==='color')&&!document.getElementById('pccol')&&typeof view!=='undefined'&&view==='today';document.body.classList.toggle('pcwait',!!w)}catch(e){}return o}}
(function(){const st=document.createElement('style');st.textContent='body.pcwait #app{visibility:hidden!important}';document.head.appendChild(st)})();
/* ===== COLORIAGE : COULEURS PLUS VIVES (son ask 16/12 09:23, capture spinpro en modèle) : mêmes teintes, plus saturées et lumineuses, grille ET boutons ===== */
(function(){const st=document.createElement('style');st.textContent=`body .cb .cbg i:not(.vide){filter:saturate(1.45) brightness(1.12)!important}
body .cb .cbpal button:not(.cbgom){filter:saturate(1.45) brightness(1.12)!important}`;document.head.appendChild(st)})();
/* ===== ÉCRIRE EN BAS DE PAGE SANS QUE ÇA SAUTE (son retour 16/12 09:28, image mentale sous le coloriage) =====
   Pendant la saisie : le menu du bas (qui remontait au-dessus du clavier et cachait le texte) est masqué, la hauteur des pages
   et la taille de la grille restent figées (le clavier ne les recalcule plus), et la zone de saisie reste visible. */
(function(){let vh='';const ed=t=>t&&t.matches&&t.matches('textarea,input[type=text],input:not([type]),[contenteditable]');
 const keep=()=>{const t=document.activeElement;if(!document.body.classList.contains('fstype')||!ed(t))return;try{const r=t.getBoundingClientRect(),vv=window.visualViewport,H=vv?vv.height:innerHeight;if(r.bottom>H-12||r.top<8)t.scrollIntoView({block:'center'})}catch(e){}};
 document.addEventListener('focusin',e=>{if(FSOFF||!ed(e.target))return;vh=document.documentElement.style.getPropertyValue('--fsvh');document.body.classList.add('fstype');setTimeout(keep,350)});
 document.addEventListener('focusout',e=>{if(!ed(e.target))return;setTimeout(()=>{if(!ed(document.activeElement)){document.body.classList.remove('fstype');try{fsVh()}catch(er){}}},150)});
 addEventListener('resize',()=>{if(document.body.classList.contains('fstype')&&vh)document.documentElement.style.setProperty('--fsvh',vh);setTimeout(keep,60)});
 if(window.visualViewport)visualViewport.addEventListener('resize',()=>setTimeout(keep,60));
 document.addEventListener('input',e=>{if(ed(e.target))keep()});
 if(typeof fsColFit==='function'){const c0=fsColFit;fsColFit=function(){if(document.body.classList.contains('fstype'))return;return c0.apply(this,arguments)}}
 const st=document.createElement('style');st.textContent='body.fstype #fshd{display:none!important}';document.head.appendChild(st)})();
/* ===== RÉGLAGES DES JEUX SUR LA PAGE JEUX (son ask 16/12 09:31-09:35 « va-y ») =====
   Dans les jeux : plus de cœur (priorités / spots joués), de filtres de spots, de Facile/Difficile/Auto, ni des modes du coloriage.
   Page Jeux : bouton rond « réglages » en haut à droite → choix du jeu → le jeu s'ouvre en mode réglages (body.fsreg : ces boutons
   réapparaissent, bandeau « Réglages · X » + Terminé ; un jeu fini s'ouvre quand même, et rien n'y est compté). */
const FSREG_SVG='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/></svg>';
{const l0=fcLocked;fcLocked=function(k){if(document.body&&document.body.classList.contains('fsreg'))return false;return l0.apply(this,arguments)}}
function fsRegEnd(back){document.body.classList.remove('fsreg');document.getElementById('fsregbar')?.remove();if(back){try{fsGo('jeux')}catch(e){}}}
function fsRegOpen(k){document.getElementById('fsregs')?.remove();document.body.classList.add('fsreg');try{fcGo(k)}catch(e){}
 let b=document.getElementById('fsregbar');if(!b){b=document.createElement('div');b.id='fsregbar';document.body.appendChild(b)}b.innerHTML=`<span>Réglages · <b>${FCN[k]}</b></span><button type="button" data-fsreg="fin">Terminé</button>`}
{const fm3=fsMount;fsMount=function(){const o=fm3.apply(this,arguments);try{const app=document.getElementById('app');if(!app)return o;const on=!FSOFF&&typeof view!=='undefined'&&view==='today'&&fsCur()==='jeux'&&!fsQuiz();
 if(on){if(!document.getElementById('fsregb')){const d=document.createElement('div');d.id='fsregb';d.innerHTML=`<button type="button" data-fsreg="menu" aria-label="Réglages des jeux">${FSREG_SVG}</button>`;document.body.appendChild(d)}}else document.getElementById('fsregb')?.remove();
 if(document.body.classList.contains('fsreg')&&typeof view!=='undefined'&&view!=='table')fsRegEnd(false)}catch(e){}return o}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-fsreg],#fsregs');if(!t)return;const a=t.dataset&&t.dataset.fsreg;
 if(t.id==='fsregs'&&e.target===t){t.remove();return}if(!a)return;e.preventDefault();e.stopPropagation();
 if(a==='menu'){document.getElementById('fsregs')?.remove();const o=document.createElement('div');o.id='fsregs';
  o.innerHTML=`<div class="fsrgs"><h3>Réglages des jeux</h3><p>Priorités, spots, difficulté…</p>${FCORD.map(k=>`<button type="button" data-fsreg="g:${k}">${fcIco(k)}<span>${FCN[k]}</span><i>›</i></button>`).join('')}</div>`;document.body.appendChild(o);return}
 if(a.startsWith('g:')){fsRegOpen(a.slice(2));return}if(a==='fin')fsRegEnd(true)},true);
(function(){const st=document.createElement('style');st.textContent=`
body:not(.fsreg) .rgcibb,body:not(.fsreg) .rgtpniv,body:not(.fsreg) [data-tbfil],body:not(.fsreg) .tchipf,body:not(.fsreg) .tauto,body:not(.fsreg) .rgcolmd,body:not(.fsreg) [data-rgcolmd],body:not(.fsreg) .cb .cbniv,body:not(.fsreg) [data-cbniv]{display:none!important}
#fsregb{position:fixed!important;top:calc(46px + env(safe-area-inset-top));right:12px;z-index:60;width:auto!important;margin:0!important;padding:0!important;background:none!important}
#fsregb button{width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#f2c94c;display:grid;place-items:center;cursor:pointer}
#fsregs{position:fixed;inset:0;z-index:9980;background:rgba(3,6,10,.6);display:flex;align-items:flex-end}
#fsregs .fsrgs{width:100%;background:var(--card,#152030);border-radius:22px 22px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));animation:fsrgIn .22s ease-out}
#fsregs h3{margin:0;font:700 20px Fraunces,Georgia,serif;color:#f2c94c}#fsregs p{margin:2px 0 10px;font-size:13px;opacity:.6}
#fsregs button{display:flex;align-items:center;gap:12px;width:100%;border:0;background:rgba(255,255,255,.04);color:inherit;border-radius:14px;padding:8px 12px;margin:6px 0;font:600 15px system-ui;cursor:pointer;text-align:left}
#fsregs button img{width:48px;height:36px;border-radius:7px;object-fit:cover}#fsregs button span{flex:1}#fsregs button i{font-style:normal;opacity:.5;font-size:20px}
#fsregbar{position:fixed;left:10px;right:10px;bottom:calc(var(--fshh,60px) + 10px);z-index:70;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px 10px 16px;border-radius:16px;background:#2a0d16;border:1.5px solid #d9b25a;box-shadow:0 10px 30px rgba(0,0,0,.5);font-size:14px}
#fsregbar b{color:#f2c94c}#fsregbar button{border:0;border-radius:999px;padding:8px 18px;font:800 14px system-ui;background:linear-gradient(#f5d27a,#d9a93a);color:#2a1a05;cursor:pointer}
body.fsreg #fcprog{display:none!important}
@keyframes fsrgIn{from{transform:translateY(40px);opacity:0}}`;document.head.appendChild(st)})();
/* ===== PARCOURS : ÉTAPE DESCENTE (son oui 16/12 09:42) =====
   Après le coloriage final : 2 séries de Descente sur le spot du coloriage (tous ses tapis), puis le post-flop, réduit à 4 décisions
   (+1 par erreur, max 6). L'étape ne compte pas dans les défis du jeu libre, et la flamme n'y bouge pas. */
const PCDUO=2;
{const i3=fcInPc;fcInPc=function(){try{if(PC&&PC.step==='duo')return true}catch(e){}return i3.apply(this,arguments)}}
{const p8=pcStart;pcStart=function(){const x=p8.apply(this,arguments);try{if(PC&&PC.tb&&PC.tb.max===6&&!PC.tb.n){PC.tb.max=4;pcSave()}}catch(e){}return x}}
{const j8=tbJour;tbJour=function(){const x=j8.apply(this,arguments);try{if(pcOn('table')&&PC.tb.max>6){PC.tb.max=6;pcSave();pcBar()}}catch(e){}return x}}
function pcDuoShow(){if(!pcOn('duo'))return;RGduoRep={b:PC.duo.b,n:PCDUO+3};try{rgTpSet(false);rgColSet(false);rgDuoSet(true);RGmode='ranges';TBlast='ranges';localStorage.setItem('quizpoker.tbmode','ranges')}catch(e){}
 pcNav('[data-rgnav]');setTimeout(()=>{try{if(!pcOn('duo'))return;if(!(RGd&&RGd.duo&&RGd.id.replace(/\d+$/,'')===PC.duo.b)){RGd=rgDeal();RGans=null}rgR();pcBar()}catch(e){console.warn(e)}},120)}
function pcDuoGo(){try{const b=String(PC.col.id).replace(/\d+$/,'');PC.duo={n:0,ok:0,max:PCDUO,b,rep:RGduoRep};PC.step='duo';pcSave();pcDuoShow()}catch(e){console.warn(e)}}
{const s9=pcStep;pcStep=function(s){try{if(s==='table'&&PC&&PC.step!=='duo'&&!PC.duo&&PC.col&&PC.col.v3&&PC.col.r2&&RG&&RG[PC.col.id]){pcDuoGo();return}}catch(e){}return s9.apply(this,arguments)}}
{const r9=pcResume;pcResume=function(){try{if(PCpause&&!PC&&PCpause.step==='duo')pcUnpause();if(pcOn('duo')){pcDuoShow();return}}catch(e){}return r9.apply(this,arguments)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rgduo="ans"]');if(!b)return;try{if(!pcOn('duo')||!RGd||!RGd.duo)return;const D=RGd.duo;if(D.ans.length<D.ch.length||D.pcc)return;D.pcc=1;
 const base=RGd.id.replace(/\d+$/,'');PC.duo.n++;if(D.ch.every((sid,i)=>D.ans[i]===rgU(base,RG[sid][RGd.r][RGd.c])))PC.duo.ok++;pcSave();pcBar()}catch(er){console.warn(er)}});
{const d9=rgDeal;rgDeal=function(){const x=d9.apply(this,arguments);try{if(pcOn('duo')&&PC.duo.n>=PC.duo.max&&!PC.duo.fin){PC.duo.fin=1;RGduoRep=PC.duo.rep||{n:0};try{localStorage.setItem('quizpoker.rgduorep',JSON.stringify(RGduoRep))}catch(e){}
  pcSave();setTimeout(()=>{try{rgDuoSet(false);pcStep('table')}catch(e){console.warn(e)}},0)}}catch(e){}return x}}
/* ===== TRAVAIL ALLÉGÉ (son ask 16/12 09:47) : plus de « constructions possibles » ; « Casino plein » signalé dans le bandeau ===== */
(function(){const st=document.createElement('style');st.textContent=`html body.fson #mvnx2,html body.fson.fs-trav #mvnx2{display:none!important}
#mvgo .mvplein{display:inline-block;color:#2a0d16!important;background:linear-gradient(#f5d27a,#d9a93a);border-radius:999px;padding:1px 9px;font-size:11.5px;animation:mvpl 1.6s ease-in-out infinite}
@keyframes mvpl{50%{box-shadow:0 0 0 4px rgba(242,201,76,.25)}}
body.fs-trav #pcgo::after,body.fs-trav #fsres::after{content:none!important;display:none!important}
#fstrav .farw{width:min(150px,22vh,44vw)!important}
#fstrav .farw b{font-size:clamp(40px,7vh,52px)!important}
#fstrav .farw span{font-size:12px!important}
#fstrav .fak{margin-bottom:14px!important}
#fstrav .fasub{margin-top:14px!important;font-size:15px!important}
body.fs-trav #pcgo .pcgo,body.fs-trav #fsres .pcgo{padding:12px!important;font-size:16px!important;box-shadow:0 8px 20px rgba(242,184,75,.16)!important}
.pclk{display:none!important}
body.fson.fs-trav #mvgo{padding:7px 12px!important;border-radius:14px!important;gap:10px!important;box-shadow:none!important;margin-top:16px!important}
body.fs-trav #mvgo .mvgi{width:34px!important;height:34px!important;border-radius:9px!important}
body.fs-trav #mvgo .mvgt>b{font-size:13.5px!important}
body.fs-trav #mvgo small{font-size:11.5px!important}
body.fs-trav #mvgo .mvgt>small:empty,body.fs-trav #mvgo .mvpt{display:none!important}
#mvgo .mvgt>small:has(.mvplein){display:none!important}
body.fs-trav #fstrav{flex:none!important;margin-top:auto!important;padding-bottom:26px!important}
html body.fson.fs-trav #mvgo{margin-top:auto!important;margin-bottom:6px!important}
body.fs-trav #mvgo .mvpb{margin-top:4px!important}body.fs-trav #mvgo .mvga{font-size:20px!important}`;document.head.appendChild(st)})();
/* ===== STATS : PLUS DE SAUT PENDANT LA LECTURE (son 16/12 09:57 : « ça me fait remonter, ça ferme ce que j'ouvre ») =====
   Cause : la synchro en arrière-plan (toutes les minutes) redessinait toute la page. Sur Stats, ce redessin est sauté ; les nouvelles données s'affichent au prochain passage. */
try{if(typeof pullData==='function'){const p0=pullData;pullData=function(){window.FSbg=(window.FSbg||0)+1;let r;try{r=p0.apply(this,arguments)}catch(e){window.FSbg--;throw e}Promise.resolve(r).finally(()=>{window.FSbg=Math.max(0,window.FSbg-1)});return r}}
 if(typeof loadPublic==='function'){const l0=loadPublic;loadPublic=function(){window.FSbg=(window.FSbg||0)+1;let r;try{r=l0.apply(this,arguments)}catch(e){window.FSbg--;throw e}Promise.resolve(r).finally(()=>{window.FSbg=Math.max(0,window.FSbg-1)});return r}}
 {const r0=render;render=function(){if(window.FSbg&&typeof view!=='undefined'&&(view==='stats'||view==='table'||view==='list')&&location.hash!=='#synchro')return;return r0.apply(this,arguments)}}}catch(e){}
/* ===== POST-FLOP : MOTIF EXACT DES ERREURS DANS STATS (son 16/12 10:01 : « le motif exact de pourquoi je rate ce spot ») =====
   Chaque règle de la fiche (table/regles.json) a une formule courte (TBMOT, clé = sa condition « si »). Toucher un spot fragile dans Stats
   déplie ses règles ratées sur 30 j (TB.jk[jour][spot][n° de règle]) : formule, % juste, erreurs, et la réponse qu'il donne le plus (TB.ja, noté à partir du 16/12). */
var TBMOT={"1A":{"haute >= 10":"Board T-high et + = 25/50 %","niveau >= BRELAN":"Board 9-high et − + brelan et mieux = 25/50 %","paire == 'overpaire'":"Board 9-high et − + overpaire = 75 %","(paire == 'top' && kicker >= 10) || niveau == DOUBLE":"Board 9-high et − + top paire kicker T+ ou double paire = 75 %","paire == '2e'":"Board 9-high et − + 2e paire = 25/50 %","paire == '3e'":"Board 9-high et − + 3e paire = Check","niveau == 0 && as":"Board 9-high et − + hauteur As = Check","niveau == 0":"Board 9-high et − + hauteur K et moins = 25/50 %"},"1B":{"adv == 2 && pot == 'limpe' && niveau >= DOUBLE":"3-way + pot limpé + double paire et mieux = Donk 75 %","adv == 2 && pot == 'relance' && profil == 'passif' && niveau >= DOUBLE":"3-way + pot relancé + vilain passif + double paire et mieux = Donk 75 %","adv == 2 && pot == 'relance' && niveau >= DOUBLE":"3-way + pot relancé + vilain agressif + double paire et mieux = Check","adv == 2":"3-way + moins que double paire = Check","adv == 1 && psb >= 2":"HU + 2 PSB et plus = Check","adv == 1 && (niveau > 0 || fd || oesd || oc >= 2 || (gutshot && oc >= 1))":"HU + moins de 2 PSB + main jouable = Tapis","adv == 1":"HU + moins de 2 PSB + moins que gutshot + overcard = Check"},"1C":{"(paire == 'top' && kicker >= 10) || niveau >= OVERPAIRE":"Top paire kicker T+ et mieux = Tapis","monster":"Monster draw = Tapis","paire == 'top'":"Top paire kicker 9 et moins = Call","paire == '2e' && kicker >= 10":"2e paire kicker T+ = Call","(paire == '2e' || paire == '3e') && gutshot":"2e ou 3e paire + gutshot = Call","fd || oesd":"Flushdraw ou OESD = Call","true":"Hors liste de call (overcards comprises) = Fold"},"2A":{"monster":"Monster draw = Raise","mise <= 1.5 && ((paire == 'top' && kicker >= 8) || niveau >= OVERPAIRE)":"Mise ≤ 1,5 BB + top paire kicker 8+ et mieux = Raise","mise > 1.5 && ((paire == 'top' && kicker >= 10) || niveau >= OVERPAIRE)":"Mise ≥ 1,51 BB + top paire kicker T+ et mieux = Raise","mise <= 1.5 && (gutshot || m111) && sec && stackMise >= 5":"Mise ≤ 1,5 BB + gutshot ou 1-1-1 + board sec + stack ≥ 5× la mise = Raise","mise <= 1.5 && (niveau >= TROISIEME || oesd || fd)":"Mise ≤ 1,5 BB + 3e paire et mieux, OESD ou FD = Call","mise > 1.5 && (paire == 'top' || oesd || fd)":"Mise ≥ 1,51 BB + top paire, OESD ou FD = Call","mise > 1.5 && (paire == '2e' || paire == '3e') && tirage":"Mise ≥ 1,51 BB + 2e/3e paire + tirage = Call","mise > 1.5 && (paire == '2e' || paire == '3e')":"Mise ≥ 1,51 BB + 2e/3e paire sans tirage = Fold","mise > 1.5 && (gutshot || m111)":"Mise ≥ 1,51 BB + gutshot ou 1-1-1 = Fold","gutshot || m111":"Gutshot ou 1-1-1 + board avec tirages = Fold","true":"Sous le bas du call = Fold"},"T1A":{"niveau >= TOP":"Top paire et mieux = 85 %","adv == 1 && niveau == 0 && bonneTurn":"HU + rien + bonne turn = 55 %","adv == 2 && niveau == 0":"3-way + rien = Check","niveau == 0 && boardDouble":"Rien + board doublé = Check","niveau == 0":"Rien + mauvaise turn = Check","true":"2e paire et moins = Check"},"T1B":{"adv == 2 && niveau >= TOP":"3-way + top paire et mieux = 75 %","adv == 2":"3-way + moins que top paire = Check","niveau >= DEUXIEME":"HU + 2e paire et mieux = 75 %","niveau == 0 && hauteur <= 12 && boardDouble":"HU + hauteur Q et − + board doublé = 75 %","niveau == 0 && hauteur <= 12 && tirage":"HU + hauteur Q et − + tirage = 75 %","niveau == 0 && hauteur <= 12":"HU + hauteur Q et − sans tirage ni board doublé = Check","niveau == 0":"HU + hauteur K ou As = Check","true":"3e paire et moins = Check"},"T2A":{"niveau >= DOUBLE":"Double paire et mieux = Raise","niveau == 0 && fd && oesd && misePct <= 100":"FD + OESD + mise ≤ pot = Call","(paire == 'top' || paire == 'overpaire') && misePct <= 100":"Top paire + mise ≤ 100 % = Call","(paire == 'top' || paire == 'overpaire')":"Top paire + mise > 100 % = Fold","(paire == '2e' || paire == '3e') && fd && misePct <= 75":"2e/3e paire + FD + mise ≤ 75 % = Call","(paire == '2e' || paire == '3e') && oesd && misePct <= 66":"2e/3e paire + OESD + mise ≤ 66 % = Call","(paire == '2e' || paire == '3e') && (fd || oesd)":"2e/3e paire + FD et mise > 75 %, ou OESD et mise > 66 % = Fold","fd && misePct <= 75":"FD + mise ≤ 75 % = Call","fd":"FD + mise > 75 % = Fold","oesd && misePct <= 66":"OESD + mise ≤ 66 % = Call","oesd":"OESD + mise > 66 % = Fold","paire == '2e' && misePct <= 66":"2e paire + mise ≤ 66 % = Call","paire == '2e'":"2e paire + mise > 66 % = Fold","paire == '3e' && misePct <= 33":"3e paire + mise ≤ 33 % = Call","paire == '3e'":"3e paire + mise > 33 % = Fold","true":"Hors grille de call = Fold"}};
function tbMotif(spId,k){try{const sp=TBR.spots.find(x=>x.id===spId);if(!sp)return'';const src=sp.reglesDe||sp.id,r=tbRegles(sp).regles[k];if(!r)return'';
 const m=(TBMOT[src]||{})[r.si];if(m)return m;const a=(sp.actions.find(x=>x.id===r.action)||{}).label||r.action;return(r.pourquoi||'').split(/ → | : /)[0].replace(/\{\w+\}/g,'…')+' = '+a}catch(e){return''}}
{const j0=tbJourSp;tbJourSp=function(sp,rg,ok){const o=j0.apply(this,arguments);try{if(!ok&&rg!=null&&TB.ans){const d=today(),a=TB.ja||(TB.ja={}),e=a[d]=a[d]||{},f=e[sp]=e[sp]||{},g=f[rg]=f[rg]||{};g[TB.ans]=(g[TB.ans]||0)+1;
 const ks=Object.keys(a).sort();while(ks.length>40)delete a[ks.shift()];tbSave()}}catch(e){}return o}}
function fsPfDet(spId){try{const D=864e5,d0=new Date(Date.now()-30*D).toLocaleDateString('sv-SE'),R={},A={};
 Object.entries(TB.jk||{}).forEach(([d,e])=>{if(d<d0||!e[spId])return;Object.entries(e[spId]).forEach(([k,x])=>{const y=R[k]=R[k]||{ok:0,ko:0};y.ok+=x.ok;y.ko+=x.ko})});
 Object.entries(TB.ja||{}).forEach(([d,e])=>{if(d<d0||!e[spId])return;Object.entries(e[spId]).forEach(([k,x])=>{const y=A[k]=A[k]||{};Object.entries(x).forEach(([a,n])=>y[a]=(y[a]||0)+n)})});
 const sp=TBR.spots.find(x=>x.id===spId),lab=id=>{const all=[...(sp.actions||[]),...((sp.difficile&&sp.difficile.actions)||[])];return(all.find(x=>x.id===id)||{}).label||id};
 const L=Object.entries(R).filter(([,x])=>x.ko>0).map(([k,x])=>[k,Math.round(100*x.ok/(x.ok+x.ko)),x.ko,x.ok+x.ko]).sort((a,b)=>b[2]-a[2]||a[1]-b[1]).slice(0,6);
 if(!L.length)return'<p class="fs2m">Aucune erreur sur ce spot ces 30 derniers jours.</p>';
 return L.map(([k,p,ko,n])=>{const f=tbMotif(spId,+k),i=f.lastIndexOf(' = '),c=i>0?f.slice(0,i):f,ac=i>0?f.slice(i+3):'';const aa=Object.entries(A[k]||{}).sort((a,b)=>b[1]-a[1])[0];
  return`<div class="fspfm"><div class="fspff">${c}${ac?` <i>=</i> <b>${ac}</b>`:''}</div><div class="fspfs"><span style="color:${p>=80?'#5fd38d':p>=60?'#f2b84b':'#ff7a6b'}">${p} % juste</span> · ${ko} erreur${ko>1?'s':''} sur ${n}${aa?` · tu joues souvent <b>${lab(aa[0])}</b>`:''}</div></div>`}).join('')}catch(e){return''}}
{const s0=fsStat2HTML;fsStat2HTML=function(){let h=s0.apply(this,arguments);try{const sec=h.indexOf('Post-flop : à retravailler');if(sec<0)return h;
 const st={},D=864e5,d0=new Date(Date.now()-30*D).toLocaleDateString('sv-SE');Object.entries((TB&&TB.js)||{}).forEach(([d,e])=>{if(d<d0)return;Object.entries(e).forEach(([k,x])=>{const y=st[k]=st[k]||{ok:0,ko:0};y.ok+=x.ok;y.ko+=x.ko})});
 const pf=Object.entries(st).filter(([,x])=>x.ok+x.ko>=3).map(([k,x])=>[k,Math.round(100*x.ok/(x.ok+x.ko)),x.ok+x.ko]).sort((a,b)=>a[1]-b[1]).slice(0,3);
 let pos=sec;pf.forEach(([k],i)=>{const j=h.indexOf('<div class="fs2f">',pos);if(j<0)return;const e=h.indexOf('</div>',h.indexOf('</b>',j))+6;const open=window.FSpfOpen===k;
  const row=h.slice(j,e).replace('<div class="fs2f">',`<div class="fs2f fspfr${open?' on':''}" data-fspf="${k}">`).replace(/<span>([^<]*)/,'<span>$1<s class="fspfc">›</s>');
  const det=open?`<div class="fspfd">${fsPfDet(k)}</div>`:'';h=h.slice(0,j)+row+det+h.slice(e);pos=j+row.length+det.length})}catch(e){}return h}}
document.addEventListener('click',e=>{const r=e.target.closest&&e.target.closest('[data-fspf]');if(!r)return;const k=r.dataset.fspf;window.FSpfOpen=window.FSpfOpen===k?null:k;try{if(fsMemo.c)delete fsMemo.c.stat2;fsMount()}catch(x){}});
(function(){const s=document.createElement('style');s.textContent=`
.fspfr{cursor:pointer}.fspfc{text-decoration:none;opacity:.45;font-size:20px;margin-left:8px;transition:transform .2s;display:inline-block}.fspfr.on .fspfc{transform:rotate(90deg);opacity:.8}
.fspfd{margin:2px 0 10px 30px;padding:2px 0 2px 12px;border-left:2px solid rgba(242,184,75,.35)}
.fspfm{padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06)}.fspfm:last-child{border-bottom:0}
.fspff{font-size:14px;font-weight:600;line-height:1.35}.fspff i{font-style:normal;opacity:.5;margin:0 2px}.fspff b{color:#f2b84b}
.fspfs{font-size:11.5px;opacity:.75;margin-top:3px}.fspfs b{color:#fff;font-weight:700}`;document.head.appendChild(s)})();
/* ===== TEMPS DE RÉPONSE PRÉCIS (son 16/12 10:07 : « il faut vraiment que ce soit précis ») =====
   - Le temps passé appli en arrière-plan ou fermée est retiré de chaque mesure (intervalles cachés gardés dans quizpoker.hid, o.h = ms retirées).
   - Descente : le chrono de la 1re profondeur part quand la main s'AFFICHE (avant : au dernier tirage interne, parfois après l'affichage). */
var TMHID=(()=>{try{return JSON.parse(localStorage.getItem('quizpoker.hid'))||[]}catch(e){return[]}})();
(function(){const sv=()=>{try{localStorage.setItem('quizpoker.hid',JSON.stringify(TMHID.slice(-40)))}catch(e){}};
 try{const h=+localStorage.getItem('quizpoker.hidT');if(h&&h<Date.now()){TMHID.push([h,Date.now()]);sv()}localStorage.removeItem('quizpoker.hidT')}catch(e){}
 const hide=()=>{try{if(!localStorage.getItem('quizpoker.hidT'))localStorage.setItem('quizpoker.hidT',String(Date.now()))}catch(e){}};
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')hide();else{try{const h=+localStorage.getItem('quizpoker.hidT');localStorage.removeItem('quizpoker.hidT');if(h){TMHID.push([h,Date.now()]);sv()}}catch(e){}}});
 addEventListener('pagehide',hide)})();
{const a0=tmAdd;tmAdd=function(o){try{if(o&&o.ms>0){const n=Date.now(),s0=n-o.ms;let h=0;TMHID.forEach(([a,b])=>{const x=Math.max(a,s0),y=Math.min(b,n);if(y>x)h+=y-x});if(h>0){o.ms=Math.max(0,o.ms-h);o.h=Math.round(h)}}}catch(e){}return a0.apply(this,arguments)}}
/* Hors du jeu dans l'appli (autre page, autre écran) = pas du temps de réflexion : ces intervalles s'ajoutent aux intervalles cachés (son 16/12 10:30). */
(function(){let off=0;const sel='[data-rg="ans"],[data-rgtp="ans"],[data-rgduo="ans"],[data-tb="ans"],[data-cbg]';
 setInterval(()=>{try{if(document.visibilityState!=='visible')return;const on=[...document.querySelectorAll(sel)].some(e=>e.offsetParent!==null);const n=Date.now();
  if(!on&&!off)off=n;else if(on&&off){if(n-off>1500){TMHID.push([off,n]);try{localStorage.setItem('quizpoker.hid',JSON.stringify(TMHID.slice(-40)))}catch(e){}}off=0}}catch(e){}},500)})();
{let last=null;const r0=rgR;rgR=function(){const x=r0.apply(this,arguments);try{if(RGd&&RGd.duo&&RGd!==last){last=RGd;if(!RGd.duo.ans||!RGd.duo.ans.length)TMduo=Date.now()}}catch(e){}return x}}
/* ===== PAGE TRAVAIL « B · BARRE DE LA JOURNÉE » (son choix 16/12 10:41) =====
   Aligné à gauche : « Aujourd'hui », gros « 3 / 10 », « sessions de travail », 10 segments (faits = or, en cours / prochain = contour), puis le bouton.
   Le bandeau casino montre seulement le nom du casino (« Mon casino » faisait « débile »). */
fsTravHTML=function(){let n=0,run=false;try{n=pcJour();run=pcOn()}catch(e){}const N=typeof PCOBJ!=='undefined'?PCOBJ:10;
 let seg='';for(let i=0;i<N;i++)seg+=`<i class="${i<n?'d':i===n?'c'+(run?' r':''):''}"></i>`;
 const sub=n>=N?'Objectif du jour atteint ✓':run?'Session en cours':'sessions de travail';
 return`<p class="fbk">Aujourd'hui</p><div class="fbn">${n}<span> / ${N}</span></div><p class="fbs${n>=N?' ok':''}">${sub}</p><div class="fbseg">${seg}</div>`};
try{if(fsMemo.c)delete fsMemo.c.trav}catch(e){}
(function(){const s=document.createElement('style');s.textContent=`
html body #fstrav{align-items:stretch!important;text-align:left!important;padding:0 6px!important}
#fstrav .fbk{margin:0;font-size:11px;letter-spacing:.18em;text-transform:uppercase;font-weight:700;opacity:.45}
#fstrav .fbn{font:600 64px/1 Fraunces,Georgia,serif;margin:10px 0 4px}#fstrav .fbn span{font-size:26px;opacity:.4}
#fstrav .fbs{margin:0;font-size:14px;opacity:.6}#fstrav .fbs.ok{opacity:1;color:#f2b84b;font-weight:700}
#fstrav .fbseg{display:flex;gap:5px;margin:20px 0 0}#fstrav .fbseg i{flex:1;height:8px;border-radius:4px;background:#1f2933}
#fstrav .fbseg i.d{background:#f2b84b}#fstrav .fbseg i.c{background:transparent;box-shadow:inset 0 0 0 1.5px #f2b84b}
#fstrav .fbseg i.r{animation:fbsr 1.4s ease-in-out infinite}@keyframes fbsr{50%{background:rgba(242,184,75,.35)}}`;document.head.appendChild(s)})();
/* Cours : l'aperçu pendant le glissement était en flex (marges non fusionnées, +8 px) ; la vraie page est en bloc (son 16/12 10:57). */
(function(){const s=document.createElement('style');s.textContent='#fsghost.g-list .gid-app{display:block!important}';document.head.appendChild(s)})();
/* ===== OUVERTURE D'UN JEU SANS FLASH (son 16/12 11:00 « vérifie l'ensemble des pages ») =====
   fcGo passe par plusieurs onglets internes : pendant ~100 ms on voyait la table post-flop ou un autre jeu. #app reste invisible jusqu'à ce que le bon jeu soit affiché (max 700 ms). */
{const FCW={col:'[data-cbw="game"]',tp:'[data-rgtp="ans"]',rg:'[data-rg="ans"]',duo:'[data-rgduo="ans"]',tb:'[data-tb="ans"]'};
 const g0=fcGo;fcGo=function(k){const sel=FCW[k];if(sel){document.body.classList.add('fcwait');const t0=Date.now();const f=()=>{const ok=document.querySelector(sel+',.fclock,.fcdone');if((ok&&ok.offsetParent!==null||document.querySelector('.fclock'))||Date.now()-t0>700){requestAnimationFrame(()=>document.body.classList.remove('fcwait'))}else requestAnimationFrame(f)};requestAnimationFrame(f)}
  try{return g0.apply(this,arguments)}catch(e){document.body.classList.remove('fcwait');throw e}}}
(function(){const s=document.createElement('style');s.textContent='body.fcwait #app{visibility:hidden!important}';document.head.appendChild(s)})();
/* ===== SON DE BONNE RÉPONSE PARTOUT (son 16/12 11:17 : « comme sur le jeu préflop, sur tous les jeux, surtout dans le parcours ») =====
   Même petite note que le Préflop (rgDing) : Ranges, Descente (chaque tapis juste), Postflop, Coloriage à 100 %, quiz « Réussi ». Le Préflop table l'avait déjà. */
document.addEventListener('click',ev=>{try{const t=ev.target.closest&&ev.target.closest('[data-rg="ans"],[data-rgduo="ans"],[data-tb="ans"],[data-act="res"],[data-cba="ok"]');if(!t||t.disabled)return;
 if(t.matches('[data-rg="ans"]')){if(RGd&&!RGans&&!(RGd.duo)&&t.dataset.id==rgU(RGd.id.replace(/\d+$/,''),RG[RGd.id][RGd.r][RGd.c]))rgDing();return}
 if(t.matches('[data-rgduo="ans"]')){const D=RGd&&RGd.duo;if(D&&D.ch&&D.ans.length<D.ch.length){const sid=D.ch[D.ans.length];if(t.dataset.id===rgU(sid.replace(/\d+$/,''),RG[sid][RGd.r][RGd.c]))rgDing()}return}
 if(t.matches('[data-tb="ans"]')){if(TB&&TB.d&&!TB.ans){const sp=TBR.spots.find(x=>x.id===TB.d.spot);if(sp&&tbBonnes(sp,TB.d).includes(t.dataset.id))rgDing()}return}
 if(t.matches('[data-act="res"]')){if(t.dataset.v==='1')rgDing();return}
 if(t.matches('[data-cba="ok"]')){const w=t.closest('[data-cbw]');const S=w&&rgCbS(w.dataset.cbw);setTimeout(()=>{try{if(S&&S.res&&S.res.p>=100)rgDing()}catch(e){}},60)}}catch(e){}},true);
/* Coloriage : texte NOIR sur les cases claires (orange open/fold, jaune, beige, gris clair, rose, or) — son 16/12 11:24 « ça ressortirait mieux » */
(function(){const s=document.createElement('style');s.textContent='body .cb .cbg i[style*="#ecc94b"],body .cb .cbg i[style*="#e08238"],body .cb .cbg i[style*="#f5e08e"],body .cb .cbg i[style*="#9aa2ae"],body .cb .cbg i[style*="#e88ab8"],body .cb .cbg i[style*="#b8983a"],body .cb .cbpal button[style*="#ecc94b"],body .cb .cbpal button[style*="#e08238"],body .cb .cbpal button[style*="#f5e08e"],body .cb .cbpal button[style*="#9aa2ae"],body .cb .cbpal button[style*="#e88ab8"],body .cb .cbpal button[style*="#b8983a"]{color:#141414!important;text-shadow:none!important}';document.head.appendChild(s)})();
/* Post-flop : plus de ligne « Équité » dans la correction (son 16/12 11:48 : « ça fait pas partie du cours ») */
tbEqHtml=function(){return''};
/* ===== PAS DE BOUTON « REPRENDRE LE TRAVAIL » : ON Y RETOURNE DIRECTEMENT (son 16/12 11:51) =====
   Si la page Travail allait afficher « Reprendre le travail » (#pcres / #fsres), on rouvre tout de suite l'étape où il s'était arrêté. */
{let last=0,n=0;const go=()=>{try{const g=document.getElementById('pcres')||document.getElementById('fsres');if(!g||typeof view==='undefined'||view!=='today'||(typeof fsCur==='function'&&fsCur()!=='trav')||PCpause)return;g.style.visibility='hidden';
  const now=Date.now();if(now-last<400){setTimeout(go,450);return}if(now-last>5000)n=0;if(++n>4)return;last=now;setTimeout(()=>{try{if(document.getElementById('pcres')||document.getElementById('fsres'))pcResume()}catch(e){}},0)}catch(e){}};
 const b0=pcBar;pcBar=function(){const o=b0.apply(this,arguments);go();return o}}
/* ===== TRAVAIL : CARTE « PROGRESSION » (son choix A, 16/12 12:13) : libellé Progression, gros %, barre ; plus de montant par session ni jackpot ===== */
(function(){const st=document.createElement('style');st.textContent=`html body #mvgo{padding:9px 14px!important;gap:12px!important;align-items:center!important}
html body #mvgo .mvgi,html body #mvgo .mvgi img{width:30px!important;height:30px!important;flex:none}
html body #mvgo .mvgt>small.mvpl{display:flex!important;align-items:baseline;justify-content:space-between;gap:10px;opacity:1!important;overflow:visible!important}
html body #mvgo .mvgt>small.mvpl>span{font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;color:#e6d3d8;opacity:.85}
html body #mvgo .mvgt>small.mvpl>b.mvpc{display:inline!important;font-size:17px!important;font-weight:800;color:#f2c46a!important;letter-spacing:0}
html body #mvgo .mvpb{display:block!important;height:5px!important;border-radius:3px;margin-top:7px!important}`;document.head.appendChild(st)})();
/* ===== COLORIAGE : GRILLE JAMAIS MINUSCULE (son retour 16/12 12:21 « le tableau est devenu tout petit ») =====
   Plancher 300 px (au lieu de 220) et recalcul après la fermeture du clavier / tout changement de hauteur visible. */
(function(){const re=()=>setTimeout(()=>{try{fsColFit()}catch(e){}},450);document.addEventListener('focusout',re);if(window.visualViewport)visualViewport.addEventListener('resize',re);document.addEventListener('visibilitychange',re)})();
/* ===== RANGES : CHANGER D'ONGLET NE DESCEND PLUS AUX NOTES (son retour 16/12 12:29) =====
   Cause : après avoir touché l'image mentale une fois, chaque redessin (onglet de tapis…) remettait le curseur dedans, et la page
   descendait jusqu'à elle. Maintenant, si tu as quitté la zone de texte (elle est toujours là), elle n'est plus reprise. */
document.addEventListener('focusout',e=>{const t=e.target;if(!t||!t.closest||!t.closest('.rgmnta'))return;const r=e.relatedTarget;if(r&&!(r.closest&&r.closest('.rgmnta'))){RGimgFoc=0;return}setTimeout(()=>{if(t.isConnected&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.rgmnta')))RGimgFoc=0},5)},true);
/* ===== PLUS DE FLAMMES DE SÉRIE (son ask 16/12 12:30 « ça surcharge pour rien ») : flamme, objectif de série et sa fête masqués partout ; les jackpots restent ===== */
(function(){const st=document.createElement('style');st.textContent=`#flfix,#flobf,#flobm{display:none!important}
html body.flon #app .trues,html body.flon #app .trues.tbpf{padding-right:0!important}html body.flon #app .rgf{margin-right:0!important}`;document.head.appendChild(st)})();
/* ===== DÉFI VALIDÉ : COMPTE À REBOURS SUR LA CARTE RETOURNÉE (son ask 16/12 12:32 « même visuel que la page Jeux ») =====
   La carte qui se retourne = le dos bordeaux à losanges de la page Jeux, cadre or, médaillon avec ♠ et le temps restant qui défile (fsCdFill). */
{const d0=fcDone;fcDone=function(k){const r=d0.apply(this,arguments);try{const o=document.getElementById('fcdone'),c=o&&o.querySelector('.fcdb'),s=fcSt(k);if(c&&s.lock){c.className='fcdb fsbkA';
 c.innerHTML=`<div class="fr"><div class="med"><span class="sp">♠</span><b data-fscd="${s.lock}">·</b><small>avant de rejouer</small></div></div>`;const l=o.querySelector('.fcdl');if(l)l.textContent='Tu peux t\'arrêter là, la carte revient à '+fcHeure(s.lock);fsCdFill()}}catch(e){}return r}}
(function(){const lat=`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22"><path d="M11 0L22 11L11 22L0 11Z" fill="none" stroke="#d9a441" stroke-opacity=".35" stroke-width="1"/><circle cx="11" cy="11" r="1.6" fill="#d9a441" fill-opacity=".45"/></svg>')}")`;const st=document.createElement('style');st.textContent=`#fcdone .fcdb.fsbkA{position:relative;width:min(170px,44vw);aspect-ratio:5/7;border:0;border-radius:16px;padding:0;background:${lat},radial-gradient(circle at 50% 40%,#7a1a2e,#3a0c17)!important;color:#f5e6c8}
#fcdone .fcdb.fsbkA .fr{inset:9px;border-radius:12px}#fcdone .fcdb.fsbkA .med{width:82%;background:radial-gradient(circle,#4a0f1d,#2a0810);color:#f5e6c8;font:inherit;border:3px solid #d9a441;aspect-ratio:1;border-radius:50%}
#fcdone .fcdb.fsbkA .med b{font-size:clamp(22px,7vw,28px)}#fcdone .fcdb.fsbkA .med small{font-size:9.5px}#fcdone .fcdb.fsbkA .sp{font-size:22px;width:auto;border:0;background:none;aspect-ratio:auto}`;document.head.appendChild(st)})();
/* ===== FIN DE DÉFI : LE JEU RESTE EN ARRIÈRE-PLAN (son retour 16/12 12:37 « 2 écrans de fin de défi, ça fait bizarre ») =====
   Tant que la carte « Défi validé » est affichée (et pendant son apparition), l'écran du jeu n'est pas remplacé par l'écran « bloc terminé ». */
var FCdoneT=0;{const i2=fcInc;fcInc=function(k){const av=fcSt(k).lock;const x=i2.apply(this,arguments);try{if(!av&&fcSt(k).lock)FCdoneT=Date.now()}catch(e){}return x}}
{const t9=rTable;rTable=function(){const hold=document.getElementById('fcdone')||Date.now()-FCdoneT<2000;if(!hold)return t9.apply(this,arguments);const l=fcLocked;fcLocked=function(){return false};try{return t9.apply(this,arguments)}finally{fcLocked=l}}}
/* ===== TICKET À GRATTER À CHAQUE DÉFI VALIDÉ (son choix A, 16/12 12:39 : « avec une pièce, ça gratte large pour aller vite, sans texte dessous ») =====
   Remplace les jackpots au hasard sur chaque bonne réponse (MV_JP mis à 0). Chaque défi validé en jeu libre = 1 ticket par-dessus la carte « Défi validé ».
   Chances : mini 10 % (1/3 de session, son choix 12:45 « 1 chance sur 10 », « montant moins important »), grand 0,8 % (10 sessions), méga 0,02 % (100 sessions), sinon perdu (≈ même gain moyen qu'avant). */
setTimeout(()=>{try{MV_JP.forEach(j=>{j.p=0})}catch(e){}},0);
window.FCTK=[{k:'mega',p:2e-4,x:100,t:'Méga jackpot'},{k:'grand',p:8e-3,x:10,t:'Grand jackpot'},{k:'mini',p:.1,x:.33,t:'Mini jackpot'}];
const FCTK_COIN='<svg viewBox="0 0 40 40" width="54" height="54"><defs><radialGradient id="fctkg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff3c4"/><stop offset=".55" stop-color="#f2b84b"/><stop offset="1" stop-color="#b9780e"/></radialGradient></defs><circle cx="20" cy="20" r="18" fill="url(#fctkg)" stroke="#8a5a08" stroke-width="2"/><circle cx="20" cy="20" r="13" fill="none" stroke="#a86d0b" stroke-width="1.2" stroke-dasharray="2 2"/><text x="20" y="26" font-size="16" font-weight="800" text-anchor="middle" fill="#7a4d00" font-family="Georgia,serif">€</text></svg>';
function fcTicket(k,force){try{if(FSOFF||document.getElementById('fctk'))return;const demo=force!==undefined;
 const r=Math.random();let a=0;const j=demo?force:(window.FCTK.find(z=>(a+=z.p)>r)||null);const g=j?Math.max(100,mvNice(mvSessMoy()*j.x)):0;
 const o=document.createElement('div');o.id='fctk';const G=z=>mvFmt(Math.max(100,mvNice(mvSessMoy()*z.x))),F=z=>'1 / '+Math.round(1/z.p).toLocaleString('fr-FR');
 o.innerHTML=`<div class="fctkt ${j?'win fctk-'+j.k:'lose'}"><div class="fctkh"><span>Ticket du casino</span><div class="fctkg">${window.FCTK.slice().reverse().map(z=>`<i class="g-${z.k}"><small>${z.t.replace(' jackpot','')}</small><b>${G(z)}</b><em>${F(z)}</em></i>`).join('')}</div></div><div class="fctkz"><div class="fctkin">${j?`<b>GAGNÉ !</b>`:`<b class="fctkl">PERDU</b><em>Pas cette fois</em>`}</div><canvas></canvas></div></div><div class="fctkc">${FCTK_COIN}</div>`;
 document.body.appendChild(o);const t=o.querySelector('.fctkt'),cv=o.querySelector('canvas'),coin=o.querySelector('.fctkc'),R=o.querySelector('.fctkz').getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
 cv.width=R.width*dpr;cv.height=R.height*dpr;const c=cv.getContext('2d');c.scale(dpr,dpr);
 const gr=c.createLinearGradient(0,0,R.width,R.height);gr.addColorStop(0,'#aeb6c0');gr.addColorStop(.5,'#d9dee4');gr.addColorStop(1,'#9aa3ad');c.fillStyle=gr;c.fillRect(0,0,R.width,R.height);
 c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=3;for(let x=-R.height;x<R.width;x+=12){c.beginPath();c.moveTo(x,0);c.lineTo(x+R.height,R.height);c.stroke()}
 c.fillStyle='rgba(90,22,38,.55)';c.font='700 46px Georgia,serif';c.textAlign='center';c.textBaseline='middle';c.fillText('♠',R.width/2,R.height/2);
 c.globalCompositeOperation='destination-out';c.strokeStyle=c.fillStyle='#000';c.lineCap='round';c.lineJoin='round';c.lineWidth=56;
 let last=null,n=0,done=false;const pos=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
 const mvc=e=>{coin.style.transform=`translate(${e.clientX-27}px,${e.clientY-27}px)`};mvc({clientX:R.left+R.width*.8,clientY:R.bottom-10});
 const pct=()=>{const d=c.getImageData(0,0,cv.width,cv.height).data;let z=0,m=0;for(let i=3;i<d.length;i+=4*24){m++;if(d[i]<40)z++}return z/m};
 const reveal=()=>{if(done)return;done=true;cv.classList.add('fctkoff');coin.classList.add('fctkoff');try{navigator.vibrate&&navigator.vibrate(j?[40,50,40,50,160]:20)}catch(e){}
  if(j){t.classList.add('fctkgo');if(!demo){MVS.jp=MVS.jp||{};MVS.jp[j.k]=(MVS.jp[j.k]||0)+1;window.MVnoToast=1;try{mvGain(g,'· '+j.t.toLowerCase()+' (ticket '+(FCN[k]||k)+')')}finally{window.MVnoToast=0}}
   try{/* son 12:59 : le ticket dit juste « GAGNÉ ! », puis la carte jackpot (comme avant) avec le compteur qui monte très doucement puis accélère ; le nom du jackpot à la fin */
   document.getElementById('mvjp')?.remove();const d=document.createElement('div');d.id='mvjp';const C='<svg viewBox="0 0 20 20" width="22" height="22"><circle cx="10" cy="10" r="9" fill="#f2b84b" stroke="#c98a12" stroke-width="1.5"/><text x="10" y="14" font-size="10" font-weight="800" text-anchor="middle" fill="#7a4d00">€</text></svg>';
   d.innerHTML=`<div class="pcobj mvjpc mvjp-${j.k}"><div class="mvjpco">${C.repeat(3)}</div><div class="pcot">Jackpot !</div><div class="pcos">Ticket · ${FCN[k]||''}</div><div class="pcob"><small>Gagné</small><b>+0 €</b></div></div>`;d.style.zIndex='10070';
   setTimeout(()=>{document.body.appendChild(d);const b=d.querySelector('.pcob b'),D=j.k==='mini'?3600:j.k==='grand'?5000:6500,t0=performance.now()+400,LG=Math.log(g+1);let lastC=0,lastS=0;
    /* son 13:18 : bruit de pièces synchronisé avec chaque pièce qui tombe (WebAudio, aucun fichier) */
    let AC=null;try{AC=window.FCTKac||(window.FCTKac=new (window.AudioContext||window.webkitAudioContext)());if(AC.state==='suspended')AC.resume()}catch(e){}
    const clink=(dl,vol)=>{try{if(!AC)return;const t=AC.currentTime+dl,g1=AC.createGain();g1.gain.setValueAtTime(0,t);g1.gain.linearRampToValueAtTime(vol,t+.004);g1.gain.exponentialRampToValueAtTime(.001,t+.16);g1.connect(AC.destination);
     const f=2300+Math.random()*1600;[[f,'triangle'],[f*1.48,'sine'],[f*2.71,'sine']].forEach(([fr,ty],i)=>{const o=AC.createOscillator();o.type=ty;o.frequency.setValueAtTime(fr,t);const gg=AC.createGain();gg.gain.value=i?.35:1;o.connect(gg);gg.connect(g1);o.start(t);o.stop(t+.18)})}catch(e){}};
    const tada=()=>{try{if(!AC)return;const t=AC.currentTime;[523.25,659.25,783.99,1046.5].forEach((fr,i)=>{const o=AC.createOscillator(),gg=AC.createGain();o.type='triangle';o.frequency.value=fr;gg.gain.setValueAtTime(0,t+i*.07);gg.gain.linearRampToValueAtTime(.16,t+i*.07+.02);gg.gain.exponentialRampToValueAtTime(.001,t+i*.07+.9);o.connect(gg);gg.connect(AC.destination);o.start(t+i*.07);o.stop(t+i*.07+1)})}catch(e){}};
    const KC=j.k==='mega'?6:j.k==='grand'?4:2;/* son 13:05 : plus de pièces, et de plus en plus à mesure que le compteur monte ; plus le jackpot est gros, plus il y en a */
    const coin=u=>{const n=1+Math.floor(u*u*KC+Math.random()*u*KC*.5);for(let q=0;q<n;q++){if(q<3)clink(q*.03,.12+.05*Math.random());const c=document.createElement('i');c.className='fctkpc';c.innerHTML=FCTK_COIN;const sc=.55+Math.random()*.6;c.style.left=(Math.random()*92)+'%';c.style.top=(4+Math.random()*30)+'vh';c.style.setProperty('--sc',sc);c.style.animationDuration=(.8+Math.random()*.7)+'s';c.style.animationDelay=(Math.random()*.12)+'s';document.body.appendChild(c);setTimeout(()=>c.remove(),1800)}};
    const fin=()=>{b.classList.add('mvpop');tada();const tt=d.querySelector('.pcot');if(tt)tt.textContent=j.t+' !';const co=d.querySelector('.mvjpco');if(co)co.innerHTML=C.repeat(j.k==='mega'?7:j.k==='grand'?5:3);try{navigator.vibrate&&navigator.vibrate(j.k==='mini'?[60,40,120]:[80,50,80,50,80,50,260])}catch(e){}
     const f=document.createElement('div');f.className='pcconf';f.style.zIndex='10080';const K=['#f2b84b','#00a2c0','#e0577f','#6ac46a','#ffffff','#f47230'],N=j.k==='mega'?150:j.k==='grand'?100:40;
     for(let i=0;i<N;i++){const z=document.createElement('i');z.style.left=Math.random()*100+'%';z.style.background=K[i%K.length];z.style.animationDelay=(Math.random()*.8)+'s';z.style.animationDuration=(2+Math.random()*1.4)+'s';z.style.setProperty('--dx',(Math.random()*160-80)+'px');z.style.setProperty('--r',(Math.random()*900-450)+'deg');if(i%3==0)z.style.borderRadius='50%';f.appendChild(z)}
     document.body.appendChild(f);setTimeout(()=>f.remove(),4200);const out=()=>{d.classList.add('out');setTimeout(()=>d.remove(),400);close()};d.addEventListener('click',out);o.addEventListener('click',out);setTimeout(out,2800)};
    /* son 13:18 : départ très lent (on voit 1, 2, 3, 4…) puis ça s'emballe : courbe exponentielle */
    const stp=q=>{const u=Math.max(0,Math.min(1,(q-t0)/D)),v=u>=1?g:Math.min(g,Math.max(1,Math.floor(Math.exp(LG*Math.pow(u,1.4))))),f=v/g;b.textContent='+'+mvFmt(v);if(v>0&&q-lastC>Math.max(45,650-600*Math.sqrt(f))&&u<1){lastC=q;coin(Math.sqrt(f))}if(u<1)requestAnimationFrame(stp);else fin()};requestAnimationFrame(stp)},700)}catch(e){setTimeout(close,2500)}}else setTimeout(close,1300)};
 let shut=0;const close=()=>{if(shut)return;shut=1;o.classList.add('out');setTimeout(()=>{o.remove();const b=document.querySelector('#fcdone .fcdb');if(b){b.style.animation='none';void b.offsetWidth;b.style.animation=''}},300)};
 const draw=e=>{const p=pos(e);c.beginPath();if(last){c.moveTo(last[0],last[1]);c.lineTo(p[0],p[1])}else{c.arc(p[0],p[1],28,0,7)}last?c.stroke():c.fill();last=p;if(++n%5===0&&pct()>.5)reveal()};
 cv.addEventListener('pointerdown',e=>{if(done)return;try{cv.setPointerCapture(e.pointerId)}catch(_){}last=null;mvc(e);draw(e)});
 cv.addEventListener('pointermove',e=>{mvc(e);if(done||!(e.buttons||e.pressure>0||e.pointerType==='touch'))return;draw(e)});
 cv.addEventListener('pointerup',()=>{last=null;if(!done&&pct()>.42)reveal()});
 ['touchstart','touchmove','touchend'].forEach(ev=>o.addEventListener(ev,e=>{e.stopPropagation()},{passive:true}));
 o.addEventListener('click',e=>{if(done&&!j)close()})}catch(e){console.warn(e)}}
{const d1=fcDone;fcDone=function(k){const r=d1.apply(this,arguments);try{if(document.getElementById('fcdone'))setTimeout(()=>fcTicket(k),250)}catch(e){}return r}}
(function(){const st=document.createElement('style');st.textContent=`#fctk{position:fixed;inset:0;z-index:10050;background:rgba(3,6,10,.86);display:flex;align-items:center;justify-content:center;touch-action:none;animation:fcdIn .25s ease-out}
#fctk.out{opacity:0;transition:opacity .3s}
.fctkt{position:relative;width:min(320px,86vw);display:flex;flex-direction:column;border-radius:16px;background:linear-gradient(135deg,#f8ebc2,#e3bb5c);border:3px dashed #7a1a2e;box-shadow:0 16px 40px rgba(0,0,0,.7);overflow:hidden;animation:fctkIn .45s cubic-bezier(.2,.9,.3,1.2) both}
.fctkh{background:linear-gradient(#7a1a2e,#5a1626);color:#f5e6c8;padding:8px 10px 9px;text-align:center}.fctkh>span{display:block;font:700 11px system-ui;letter-spacing:.14em;text-transform:uppercase;color:#e8c46a;margin-bottom:6px}
.fctkg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.fctkg i{font-style:normal;border:1px solid rgba(232,196,106,.55);border-radius:8px;padding:4px 2px;display:flex;flex-direction:column;line-height:1.15}
.fctkg small{font:700 10px system-ui;text-transform:uppercase;letter-spacing:.06em;opacity:.85}.fctkg b{font:800 13px system-ui;color:#f2c94c}.fctkg em{font:600 10px system-ui;font-style:normal;opacity:.7}
.fctkg .g-mega{background:rgba(242,201,76,.12)}
.fctkz{position:relative;aspect-ratio:16/8}
.fctkin{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#5a1626;text-align:center}
.fctkin small{font:600 12px system-ui;opacity:.75;letter-spacing:.06em;text-transform:uppercase}.fctkin b{font:800 clamp(24px,8vw,32px) Georgia,serif}.fctkin em{font:800 18px system-ui;font-style:normal}
.fctkin .fctkl{color:#7d6a5a}.lose .fctkin em{opacity:.65;font-weight:600;font-size:15px}
.fctkt canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:none;transition:opacity .45s}
.fctkoff{opacity:0!important;pointer-events:none}
.fctkc{position:fixed;left:0;top:0;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(0,0,0,.5));transition:opacity .3s;z-index:2}
.fctkgo{animation:fctkWin 1.2s ease-out both}.fctkgo::after{content:'';position:absolute;inset:-40%;background:conic-gradient(from 0deg,transparent,rgba(255,236,160,.55),transparent 30%);animation:fctkRay 1.6s linear infinite;pointer-events:none}
@keyframes fctkIn{from{transform:scale(.6) rotate(-6deg);opacity:0}}
@keyframes fctkWin{0%{box-shadow:0 0 0 rgba(242,196,106,0)}40%{transform:scale(1.08);box-shadow:0 0 60px 20px rgba(242,196,106,.75)}100%{transform:scale(1.03);box-shadow:0 0 40px 10px rgba(242,196,106,.5)}}
@keyframes fctkRay{to{transform:rotate(360deg)}}`;document.head.appendChild(st)})();
/* ===== COLORIAGE LIBRE = MÊME TAILLE QUE LE PARCOURS (son retour 16/12 12:43 « saute au chargement, trop petit, le parcours est bien ») =====
   Plus d'ajustement à la hauteur de l'écran (c'est lui qui faisait sauter et rétrécir la grille) : largeur fixe comme dans le parcours (368 px max), la page peut défiler un peu. */
fsColFit=function(){try{document.querySelectorAll('#app .cb .cbg').forEach(x=>{if(x.style.maxWidth)x.style.removeProperty('max-width')})}catch(e){}};
(function(){const st=document.createElement('style');st.textContent=`html body #app .cb .cbg{max-width:min(368px,100%)!important;margin-left:auto;margin-right:auto}`;document.head.appendChild(st)})();
(function(){const st=document.createElement('style');st.textContent=`.fctkn{display:block;height:0;overflow:hidden;font:800 15px system-ui;color:#7a1a2e;text-transform:uppercase;letter-spacing:.1em;opacity:0;transition:opacity .3s}
.fctkn.on{height:auto;opacity:1;animation:fctkPop .5s cubic-bezier(.2,1.6,.4,1)}.fctkend .fctkin em{animation:fctkPop .5s cubic-bezier(.2,1.6,.4,1)}
.fctkin em{font-variant-numeric:tabular-nums}
.fctkpc{position:fixed;top:-60px;z-index:10055;pointer-events:none;animation:fctkFall 1.2s linear forwards}
@keyframes fctkFall{0%{transform:scale(0);opacity:0}6%{transform:scale(calc(var(--sc,1)*1.15));opacity:1}12%{transform:scale(var(--sc,1))}to{transform:translateY(calc(100vh + 120px)) rotate(540deg) scale(var(--sc,1))}}@keyframes fctkPop{0%{transform:scale(.6)}100%{transform:scale(1)}}`;document.head.appendChild(st)})();
/* ===== JEUX : PLUS DE TROU EN HAUT (son retour 16/12 12:58, capture) : la rangée du haut (boutons de jeux, filtres) est vide depuis que les réglages sont sur la page Jeux ; elle gardait ~50 px. Masquée hors mode Réglages ===== */
(function(){const st=document.createElement('style');st.textContent=`html body.fson:not(.fsreg) #app>.trues.tbpf{display:none!important}`;document.head.appendChild(st)})();
/* ===== PRÉFLOP TABLE : CHANGEMENT DE SPOT / TAPIS BIEN VISIBLE + TAPIS EFFECTIF PLUS GROS (son retour 16/12 13:00) ===== */
(function(){const st=document.createElement('style');st.textContent=`#app .rgtpc .tpot .teff{font-size:1.25em;font-weight:800;color:#ffd77a}
#app .rgtpc.rgtpx{animation:rgchCard .8s ease-out}
#app .rgtpc.rgtpbb .teff{animation:rgtpEffX 1.5s ease-out!important}
#app .rgtpchp{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:6;background:rgba(20,10,4,.88);border:2px solid #f2c94c;border-radius:16px;padding:8px 18px;text-align:center;color:#fff;pointer-events:none;animation:rgtpChp 1.7s ease-out forwards;box-shadow:0 8px 30px rgba(0,0,0,.6)}
#app .rgspot .rgtpf{font-style:normal;font-weight:800;font-size:.72em;padding:1px 6px;border-radius:6px;margin-right:4px;vertical-align:2px;background:#13406b;color:#fff}#app .rgtpc:not(.hu) .rgspot .rgtpf{background:none;box-shadow:inset 0 0 0 1.5px #3fb7c9;color:#7fd3e6}
#app .rgtpchp small{display:block;font:800 11px system-ui;letter-spacing:.12em;text-transform:uppercase;color:#f2c94c}
#app .rgtpchp b{display:block;font:800 20px system-ui;white-space:nowrap}#app .rgtpchp.bb{border-color:#4fb3c9}#app .rgtpchp.bb small{color:#7fd3e6}
@keyframes rgtpChp{0%{opacity:0;transform:translate(-50%,-50%) scale(.5)}12%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}22%{transform:translate(-50%,-50%) scale(1)}75%{opacity:1}100%{opacity:0}}
@keyframes rgtpEffX{0%,100%{transform:scale(1)}20%,60%{transform:scale(1.3);color:#fff;text-shadow:0 0 12px #f2c94c}40%{transform:scale(1.1)}}`;document.head.appendChild(st)})();
/* ===== TESTER LE TICKET (son ask 16/12 13:02) : adresse du site + #ticket (mini), #ticket-grand, #ticket-mega ou #ticket-perdu. Démo : rien n'est gagné pour de vrai ===== */
(function(){const go=()=>{const h=location.hash.match(/^#ticket(?:-(mini|grand|mega|perdu))?$/);if(!h)return;const w=h[1]||'mini';try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
 setTimeout(()=>{const j=w==='perdu'?null:window.FCTK.find(z=>z.k===w);fcTicket('tp',j)},1500)};addEventListener('hashchange',go);setTimeout(go,0)})();
/* ===== JEUX : COMPTE À REBOURS DANS LE ROND GRISÉ (son ask 16/12 13:01) : jeu fait = image grisée + temps restant au centre du rond, le nom du jeu reste dessous ===== */
{const j7=fsJeuxHTML;fsJeuxHTML=function(){let h=j7.apply(this,arguments);try{h=h.replace(/<button class="fsmi lk([^"]*)" data-fssel="(\w+)">([\s\S]*?)<\/span><small>[^<]*<\/small><\/button>/g,(m0,c,k,inner)=>{const s=fcSt(k);if(!s||!s.lock)return m0;
  return`<button class="fsmi lk${c}" data-fssel="${k}">${inner}<b class="fsmt" data-fscd="${s.lock}">·</b></span><small>${FCN[k]||k}</small></button>`})}catch(e){}return h}}
(function(){const st=document.createElement('style');st.textContent=`.fsmi .fsmr{position:relative}.fsmi.lk .fsmr img{filter:grayscale(1) brightness(.45)!important;opacity:1!important}
.fsmi .fsmt{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;font:800 12px system-ui;color:#f2c94c;font-variant-numeric:tabular-nums;text-shadow:0 1px 3px #000;pointer-events:none}
.fsmi.lk small{opacity:.6}`;document.head.appendChild(st)})();
/* ===== FIN DU PARCOURS : TEMPS VRAIMENT PASSÉ À JOUER (son ask 16/12 13:23) =====
   Compté seconde par seconde pendant le parcours : appli visible, parcours pas en pause, et une action de sa part dans les 30 dernières secondes.
   Les pauses, l'appli fermée et les jeux libres entre deux étapes ne comptent pas. Gardé dans PC.act (secondes). */
{let lastI=Date.now(),k=0;['pointerdown','keydown','touchstart'].forEach(e=>addEventListener(e,()=>{lastI=Date.now()},{capture:true,passive:true}));
 setInterval(()=>{try{if(document.visibilityState!=='visible'||typeof PC==='undefined'||!PC||!PC.step||PC.step==='fin'||PCpause||Date.now()-lastI>30e3)return;PC.act=(PC.act||0)+1;if(++k%10===0)localStorage.setItem(PCK,JSON.stringify(PC))}catch(e){}},1000)}
{const e9=pcEnd;pcEnd=function(){const a=PC&&PC.act;const x=e9.apply(this,arguments);try{const L=PCH[PCH.length-1];if(a&&L&&!L.act){L.act=a;localStorage.setItem(PCHK,JSON.stringify(PCH.slice(-500)))}}catch(e){}return x}}
const pcActTxt=s=>{s=Math.round(s||0);const m=Math.floor(s/60),x=s%60;return m?m+' min'+(x?' '+String(x).padStart(2,'0'):''):x+' s'};
{const f9=pcFin;pcFin=function(r){const x=f9.apply(this,arguments);try{if(r&&r.act){const p=document.querySelector('#pcfin .card p');if(p)p.innerHTML=p.innerHTML.replace(/^\d+ min/,'⏱ '+pcActTxt(r.act))}}catch(e){}return x}}
/* ===== PLUS AUCUN BOUTON « ARRÊTER » DANS LE PARCOURS (son ask 16/12 13:28) : le ✕ de la barre du parcours et « ■ Arrêter » du quiz sont retirés.
   Un parcours commencé reste en attente là où il en est jusqu'à son retour (déjà gardé même appli fermée). ===== */
(function(){const st=document.createElement('style');st.textContent=`[data-pc="stop"],[data-act="stop"]{display:none!important}`;document.head.appendChild(st);
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pc="stop"],[data-act="stop"]');if(b){e.preventDefault();e.stopImmediatePropagation()}},true)})();
/* ===== STATS : TABLEAU « RANGES TRAVAILLÉES » (son choix A, 16/12 13:45) =====
   Une ligne par spot (ordre de la table), une colonne par tapis effectif. Case = mains jouées (tous les jeux préflop, 30 j)
   + % juste en couleur. Contour blanc = tu galères (< 85 %) et tu l'as peu travaillée (< 15 mains). */
function fsRgMatHTML(){const now=Date.now(),D=864e5,L=(typeof RGLOG!=='undefined'&&RGLOG)||[],by={};
 L.forEach(x=>{if(!x||!x.id||now-x.t>30*D)return;const o=by[x.id]=by[x.id]||{n:0,k:0,m:0};o.n++;if(x.fo)return;o.m++;if(x.a===x.g)o.k++});
 const ids=(typeof RG!=='undefined'&&RG&&typeof RG==='object'&&!Array.isArray(RG))?Object.keys(RG):'btn25 btn20 btn15 btn10 sbbb20 sbbb15 sbbb10 sblimp20 sblimp15 sblimp10 bbbtn20 bbbtn15 bbbtn10 bbsb20 bbsb15 bbsb10 bbsb7 husb20 husb15 husb10 husb8 husb6 hubb20 hubb15 hubb10 hubb8 hubb6'.split(' ');
 const deps=[25,20,15,10,8,7,6],col=p=>p>=90?'#2f9e6a':p>=80?'#c9a227':p>=70?'#d9773a':'#c8453c';
 let W={},C={};try{const due=id=>Object.entries((RGM&&RGM.it)||{}).filter(([k,v])=>v&&v.d<=now&&k.startsWith(id+'|')).length;
  ids.map(id=>{const x=rgAcc(id),d=due(id);return[id,(x.n>=5?100-x.p:25)+Math.min(30,2*d),x,d]}).sort((x,y)=>y[1]-x[1]).forEach((r,i)=>{if(i<3||(typeof RGprio!=='undefined'&&RGprio&&RGprio[r[0]]))W[r[0]]={p:r[2].n?r[2].p:null,d:r[3]}});
  C=(RGM&&RGM.cib)||{}}catch(e){}
 let FO=null;try{FO=fsFocus()}catch(e){}
 const mk=(id,inner,cl,st)=>{const w=W[id],c=C[id];return`<td><i class="${cl}${w?' w':''}${FO===id?' fo':''}"${w?` data-fsw="${id}"`:''}${st?` style="${st}"`:''}>${inner}${c?'<em class="fsrmc">♥</em>':''}</i></td>`};
 let h=`<table class="fsrm"><tr><th></th>${deps.map(d=>`<th>${d}</th>`).join('')}</tr>`;
 Object.keys(FSPN).forEach(b=>{h+=`<tr><td class="l">${FSPN[b].replace(' vs ','<br>vs ')}</td>`;deps.forEach(d=>{const id=b+d,o=by[id];
  if(!ids.includes(id)){h+='<td></td>';return}
  if(!o){h+=mk(id,'–','z');return}
  if(!o.m){h+=mk(id,`${o.n}<small>focus</small>`,'z');return}
  const p=Math.round(100*o.k/o.m),f=p<85&&o.m<15;h+=mk(id,`${o.n}<small>${p} %</small>`,f?'f':'','background:'+col(p))});h+='</tr>'});
 h+=`</table><div class="fsrml"><span><b style="background:#2f9e6a"></b>≥ 90 %</span><span><b style="background:#c9a227"></b>80-89</span><span><b style="background:#d9773a"></b>70-79</span><span><b style="background:#c8453c"></b>&lt; 70</span><span><b class="f"></b>galère + peu travaillée</span><span><b class="w"></b>en travail (algorithme)</span><span><em class="fsrmc0">♥</em>ciblée par toi</span><span><b class="fo"></b>focus Spin Pro</span></div><div id="fsrmw"></div>`;
 return`<div class="fs2c"><h3>Ranges travaillées<small>mains jouées et réussite · tapis effectif · 30 j</small></h3>${h}</div>`}
{const s0=fsStat2HTML;fsStat2HTML=function(){let h=s0.apply(this,arguments);try{const k='<div class="fs2c"><h3>Régularité',i=h.indexOf(k),m=fsRgMatHTML();h=i<0?h+m:h.slice(0,i)+m+h.slice(i)}catch(e){}return h}}
(function(){const st=document.createElement('style');st.textContent=`.fsrm{border-collapse:separate;border-spacing:3px;width:100%;table-layout:fixed;margin:4px -3px 0}
.fsrm th{font-size:11px;font-weight:500;color:var(--muted,#888);text-align:center}.fsrm th:first-child,.fsrm td.l{width:27%}
.fsrm td{padding:0}.fsrm td.l{font-size:11px;line-height:1.15;color:var(--ink,#ddd);text-align:left;padding-right:2px}
.fsrm i{display:flex;flex-direction:column;justify-content:center;align-items:center;height:36px;border-radius:7px;font-style:normal;font-weight:700;font-size:13px;color:#fff;line-height:1.05}
.fsrm i small{font-weight:400;font-size:9px;opacity:.9}.fsrm i.e{border:1px dashed rgba(255,255,255,.1)}.fsrm i.z{background:rgba(255,255,255,.07);color:rgba(255,255,255,.4)}
.fsrm i.f{box-shadow:0 0 0 2px #fff inset}
.fsrm i{position:relative}.fsrm i.w{outline:2.5px solid #f2b84b;outline-offset:1.5px;cursor:pointer}
.fsrmc{position:absolute;top:-6px;right:-5px;font-size:11px;font-style:normal;color:#e0577f;text-shadow:0 0 3px #000}.fsrmc0{font-style:normal;color:#e0577f;margin-right:4px}
.fsrml b.w{background:transparent;outline:2px solid #f2b84b;outline-offset:1px}#fsrmw{font-size:12px;color:var(--ink,#ddd);min-height:0;margin-top:6px}#fsrmw:not(:empty){padding:7px 10px;border-radius:9px;background:rgba(242,184,75,.12);border:1px solid rgba(242,184,75,.35)}
.fsrm i.fo{outline:3px solid #000;outline-offset:1px;box-shadow:0 0 0 5.5px #fff}.fsrm i.fo.f{box-shadow:0 0 0 2px #fff inset,0 0 0 5.5px #fff}.fsrml b.fo{background:#000;box-shadow:0 0 0 2px #fff}
.fsrml{display:flex;flex-wrap:wrap;gap:6px 10px;font-size:11px;color:var(--muted,#999);margin-top:10px}.fsrml b{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}.fsrml b.f{box-shadow:0 0 0 2px #fff inset;background:#333}`;document.head.appendChild(st)})();
/* ===== TRAVAIL : BANDEAU « TON ÎLE EN VRAI » (son choix C, 16/12 13:45) =====
   À chaque ouverture de l'île, une photo aérienne dézoomée est prise (caméra déplacée 2 images, canvas masqué, puis remise en place)
   et gardée dans localStorage quizpoker.ileimg (JPEG). Le bandeau de la page Travail l'affiche en fond : « Mon île », gros %, barre. */
function mvPhoto(){try{if(!window.MV3D||!MV3D._cam)return;const cv=document.querySelector('#mvmap canvas');if(!cv||!cv.width)return;const {cam,ctl}=MV3D._cam();
 const P0=cam.position.clone(),T0=ctl.target.clone(),dp=ctl.enableDamping;ctl.enableDamping=false;
 try{MV3D.recentrer()}catch(e){}const v=cam.position.clone().sub(ctl.target);cam.position.copy(ctl.target).add(v.multiplyScalar(1.7));cam.position.y+=v.y*.15;ctl.update();cv.style.visibility='hidden';
 const back=()=>{cam.position.copy(P0);ctl.target.copy(T0);ctl.update();ctl.enableDamping=dp;cv.style.visibility=''};
 setTimeout(()=>requestAnimationFrame(()=>setTimeout(()=>requestAnimationFrame(()=>{try{const W=cv.width,Hh=Math.round(W*.36),o=document.createElement('canvas');o.width=Math.min(720,W);o.height=Math.round(o.width*.36);
  o.getContext('2d').drawImage(cv,0,Math.round(cv.height*.5-Hh/2),W,Hh,0,0,o.width,o.height);const u=o.toDataURL('image/jpeg',.72);if(u.length>2000){localStorage.setItem('quizpoker.ileimg',u);window.MVIMG=null}}catch(e){}back()}),40)),60)}catch(e){}}
{const f0=mvLoad3D;mvLoad3D=function(){return f0.apply(this,arguments).then(r=>{try{if(window.MV3D&&!MV3D.__ph){const m0=MV3D.mount;MV3D.mount=async function(){const E=await m0.apply(this,arguments);setTimeout(mvPhoto,700);return E};MV3D.__ph=1}}catch(e){}return r})}}
{const f0=mvGoCard;mvGoCard=function(){const o=f0.apply(this,arguments);try{const c=document.getElementById('mvgo');if(!c)return o;if(window.MVIMG==null)try{window.MVIMG=localStorage.getItem('quizpoker.ileimg')||''}catch(e){window.MVIMG=''}
  const u=window.MVIMG,k=u?u.length+':'+u.slice(-24):'';if(c.dataset.img!==k){c.dataset.img=k;c.style.setProperty('--mvimg',u?`url("${u}")`:'none');c.classList.toggle('mvph',!!u)}
  const t=c.querySelector('.mvpl>span');if(t&&t.textContent!=='Ma progression')t.textContent='Ma progression'}catch(e){}return o}}
(function(){const st=document.createElement('style');st.textContent=`html body #mvgo .mvgi{display:none!important}
html body #mvgo{position:relative;min-height:92px;padding:14px 16px!important;border:1px solid rgba(242,196,90,.35)!important;background-color:#2a1520;background-image:linear-gradient(90deg,rgba(14,18,26,.94) 0%,rgba(14,18,26,.6) 50%,rgba(14,18,26,.08)),var(--mvimg,none)!important;background-size:cover!important;background-position:center!important;overflow:hidden}
html body #mvgo:not(.mvph){background-image:linear-gradient(90deg,#3c1420,#6a1626)!important}
html body #mvgo .mvgt>small.mvpl{display:flex!important;flex-direction:column;align-items:flex-start!important;gap:0!important}
html body #mvgo .mvgt>small.mvpl>span{color:#e8e8ea!important;opacity:.9!important}
html body #mvgo .mvgt>small.mvpl>b.mvpc{font-size:26px!important;line-height:1.1}
html body #mvgo .mvpb{width:55%!important;height:6px!important;margin-top:8px!important}
html body #mvgo .mvgt>small.mvpt{display:none!important}`;document.head.appendChild(st)})();
/* ===== TRAVAIL : PLUS DE VUE AÉRIENNE NI D'ENTRÉE VERS L'ÎLE (sa décision 16/12 13:59 : île retirée, on garde « Ma progression ») ===== */
mvPhoto=function(){};
(function(){const st=document.createElement('style');st.textContent=`html body #mvgo,html body #mvgo.mvph{background-image:linear-gradient(90deg,#3c1420,#6a1626)!important;pointer-events:none;cursor:default}html body #mvgo .mvga{display:none!important}`;document.head.appendChild(st)})();
/* ===== TRAVAIL : « MA PROGRESSION » CADRE OR GRAVÉ (son choix C v3, 16/12 14:09) =====
   Bordure or métal, titre « — MA PROGRESSION — », gros % doré centré, barre avec jeton ♠ qui avance, repères 0 / 50 / 100. */
{const f0=mvGoCard;mvGoCard=function(){const o=f0.apply(this,arguments);try{const c=document.getElementById('mvgo');if(!c)return o;let p=0;try{p=Math.max(0,Math.min(100,mvPct()))}catch(e){}
  const t=(typeof mvPctTxt==='function')?mvPctTxt():String(Math.floor(p));
  const h=`<div class="mpk">— Ma progression —</div><div class="mpv">${t}<span> %</span></div><div class="mpb"><u style="width:${p.toFixed(2)}%"></u><b style="left:${p.toFixed(2)}%">♠</b></div><div class="mpl"><span>0</span><span>50</span><span>100</span></div>`;
  if(!c.querySelector('.mpk')||c.dataset.mp!==h){c.innerHTML=h;c.dataset.mp=h}}catch(e){}return o}}
(function(){const st=document.createElement('style');st.textContent=`html body #mvgo#mvgo#mvgo{display:block!important;position:relative;padding:12px 20px 10px!important;border-radius:18px!important;border:0!important;background:linear-gradient(160deg,#1a2230,#0e141d)!important;box-shadow:0 10px 28px rgba(0,0,0,.4)!important;min-height:0!important;color:#eee;text-align:left;overflow:visible!important;pointer-events:none}
html body #mvgo#mvgo#mvgo:before{content:"";position:absolute;inset:0;border-radius:18px;padding:1.5px;background:linear-gradient(135deg,#ffe29a,#8a6420 40%,#ffd77a 60%,#7a5518);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none}
#mvgo .mpk{text-align:center;font:700 10.5px system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#c9a95f}
#mvgo .mpv{text-align:center;font:700 42px Georgia,'Times New Roman',serif;line-height:1;margin:3px 0 10px;background:linear-gradient(180deg,#ffe7a8,#e9b44c 55%,#b98222);-webkit-background-clip:text;background-clip:text;color:transparent}#mvgo .mpv span{font-size:20px}
#mvgo .mpb{position:relative;height:6px;border-radius:4px;background:#0a0f16;margin:0 10px}#mvgo .mpb u{position:absolute;left:0;top:0;bottom:0;min-width:2px;border-radius:4px;background:linear-gradient(90deg,#c88f2a,#ffd77a);box-shadow:0 0 8px rgba(242,196,90,.5)}
#mvgo .mpb b{position:absolute;top:-8px;margin-left:-10px;width:20px;height:20px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff2c4,#e7b84f 60%,#a8741c);color:#3a2408;font-size:11px;line-height:20px;text-align:center;box-shadow:0 0 10px rgba(242,196,90,.7)}
#mvgo .mpl{display:flex;justify-content:space-between;font-size:9.5px;color:#5d6773;margin:6px 4px 0}`;document.head.appendChild(st)})();
/* ===== PAGE TRAVAIL « FORTUNE + RANGS » (son choix B, 16/12 14:23) =====
   Carte verre « Aujourd'hui » (n / 10 + « N restantes » + segments + bouton) et carte « Ma fortune » : solde abrégé, rang de richesse,
   échelle 1 M · 100 M · 1 Md · 10 Md · 50 Md · 200 Md (Luca = 100 %), prochain palier. Solde = window.prgSolde() (fil île) sinon mvPct × 200 Md€. */
window.FTRANG=[[1e6,'Millionnaire','1 M'],[1e8,'Centi-millionnaire','100 M'],[1e9,'Milliardaire','1 Md'],[1e10,'Multi-milliardaire','10 Md'],[5e10,'Magnat','50 Md'],[2e11,'Luca','200 Md']];
function ftSolde(){try{if(typeof window.prgSolde==='function')return Math.max(0,+window.prgSolde()||0)}catch(e){}let p=0;try{p=mvPct()}catch(e){}return Math.max(0,p)/100*2e11}
function ftFmt(v){const f=(x,d)=>x.toFixed(d).replace('.',',').replace(/,0+$/,'');v=Math.max(0,v);
 if(v>=1e9)return f(v/1e9,v<1e10?2:v<1e11?1:0)+' Md€';if(v>=1e6)return f(v/1e6,v<1e7?1:0)+' M€';if(v>=1e3)return f(v/1e3,0)+' k€';return Math.round(v)+' €'}
function ftHTML(){const v=ftSolde(),R=window.FTRANG;let i=-1;while(i<R.length-1&&v>=R[i+1][0])i++;
 const nom=i>=0?R[i][1]:'Débutant',nx=R[i+1];let fill=0;
 if(i>=R.length-1)fill=100;else{const lo=i>=0?R[i][0]:0,hi=nx[0],fr=(v-lo)/(hi-lo);fill=Math.max(0,(i+Math.min(1,Math.max(0,fr))))/(R.length-1)*100}
 const lad=R.map((r,k)=>`<div class="ftk${k<i?' d':k===i?' cur':''}"><i></i><span>${r[2]}</span></div>`).join('');
 return`<div class="fth"><div><div class="ftl">Ma fortune</div><div class="ftv">${ftFmt(v)}</div></div><div class="ftr"><div class="ftl ftg">Rang</div><div class="ftn">${nom}</div></div></div>
 <div class="ftlad"><div class="ftln"><u style="width:${fill.toFixed(1)}%"></u></div>${lad}</div>
 <div class="ftnx"><span>Progression</span><i></i><b>${(p=>p<1?p.toFixed(2):p<10?p.toFixed(1):String(Math.floor(p)))(Math.min(100,v/2e11*100)).replace('.',',')} %</b></div>`}
{const f0=mvGoCard;mvGoCard=function(){const o=f0.apply(this,arguments);try{const c=document.getElementById('mvgo');let d=document.getElementById('fsfort');if(!c){if(d)d.remove();return o}if(!d){d=document.createElement('div');d.id='fsfort';c.after(d)}else if(d.parentNode!==c.parentNode)c.after(d);const h=ftHTML();if(d.dataset.ft!==h){d.innerHTML=h;d.dataset.ft=h}}catch(e){}return o}}
{const t0=fsTravHTML;fsTravHTML=function(){let h=t0.apply(this,arguments);try{let n=0;try{n=pcJour()}catch(e){}const N=typeof PCOBJ!=='undefined'?PCOBJ:10,r=Math.max(0,N-n);
  h=h.replace(/<p class="fbk">Aujourd'hui<\/p><div class="fbn">([\s\S]*?)<\/div>/,(a,b)=>`<div class="ftrow"><div><p class="fbk">Aujourd'hui</p><div class="fbn">${b}</div></div>${r?`<span class="ftpill">${r} restante${r>1?'s':''}</span>`:''}</div>`)}catch(e){}return h}}
try{if(fsMemo.c)delete fsMemo.c.trav}catch(e){}
[0,300,1200].forEach(d=>setTimeout(()=>{try{mvGoCard()}catch(e){}},d));setInterval(()=>{try{if(document.getElementById('mvgo')&&typeof fsCur==='function'&&fsCur()==='trav')mvGoCard()}catch(e){}},5000);
(function(){const st=document.createElement('style');st.textContent=`
html body.fs-trav #fstrav#fstrav{margin:8px 2px 0!important;padding:18px 18px 4px!important;border-radius:22px 22px 0 0;background:linear-gradient(160deg,rgba(255,255,255,.06),rgba(255,255,255,.025));border:1px solid rgba(255,255,255,.08);border-bottom:0;flex:none!important;justify-content:flex-start!important}
html body.fs-trav #fstrav .fbk{color:#c9a95f;opacity:1!important}html body.fs-trav #fstrav .fbn{margin-top:6px!important}html body.fs-trav #fstrav .fbs{display:none}html body.fs-trav #fstrav .fbseg{margin-top:16px!important}
#fstrav .ftrow{display:flex;justify-content:space-between;align-items:flex-start}#fstrav .ftpill{font-size:12px;color:#e7b84f;border:1px solid rgba(231,184,79,.4);border-radius:20px;padding:4px 10px;margin-top:22px;white-space:nowrap}
html body.fs-trav #pcgo#pcgo{margin:0 2px!important;padding:16px 18px 18px!important;border-radius:0 0 22px 22px!important;background:linear-gradient(160deg,rgba(255,255,255,.045),rgba(255,255,255,.02))!important;border:1px solid rgba(255,255,255,.08)!important;border-top:0!important;box-shadow:0 14px 30px rgba(0,0,0,.35)!important}
html body #mvgo#mvgo#mvgo{display:none!important}
html body #fsfort{display:block;margin:auto 2px 0;padding:16px 18px 14px;border-radius:22px;border:1px solid rgba(231,184,79,.38);background:linear-gradient(160deg,rgba(255,255,255,.06),rgba(255,255,255,.02));box-shadow:0 12px 30px rgba(0,0,0,.35);text-align:left;color:#eee}
#fsfort .fth{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
#fsfort .ftl{font:700 10.5px system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#c9a95f}#fsfort .ftg{color:#6f7782;text-align:right}
#fsfort .ftv{font:700 34px/1.05 Georgia,'Times New Roman',serif;margin-top:5px;background:linear-gradient(180deg,#ffe7a8,#e9b44c 55%,#b98222);-webkit-background-clip:text;background-clip:text;color:transparent;white-space:nowrap}
#fsfort .ftr{text-align:right}#fsfort .ftn{font:700 16px Georgia,serif;color:#f2c45a;margin-top:5px}
#fsfort .ftlad{position:relative;display:flex;justify-content:space-between;margin-top:16px}
#fsfort .ftln{position:absolute;left:16px;right:16px;top:8px;height:3px;background:#1a2230;border-radius:2px}#fsfort .ftln u{display:block;height:100%;background:#e7b84f;border-radius:2px}
#fsfort .ftk{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;width:34px}#fsfort .ftk i{width:18px;height:18px;border-radius:50%;background:#141b26;border:2px solid #2a3442;box-sizing:border-box}
#fsfort .ftk span{font-size:9.5px;color:#6f7782;white-space:nowrap}#fsfort .ftk.d i{background:#e7b84f;border-color:#e7b84f}#fsfort .ftk.d span{color:#c9a95f}
#fsfort .ftk.cur i{background:radial-gradient(circle at 35% 30%,#fff2c4,#e7b84f 60%,#a8741c);border-color:#ffe29a;box-shadow:0 0 10px rgba(242,196,90,.7)}#fsfort .ftk.cur span{color:#f2c45a;font-weight:700}
#fsfort .ftnx{display:flex;align-items:baseline;gap:6px;margin-top:12px;font-size:13px;color:#9aa3ae}#fsfort .ftnx i{flex:1;border-bottom:2px dotted rgba(231,184,79,.35);transform:translateY(-3px)}#fsfort .ftnx b{font-size:15px}#fsfort .ftnx b{color:#f2c45a}`;document.head.appendChild(st)})();
/* ===== TRAVAIL : PLUS DE FORTUNE, JUSTE « PROGRESSION ···· X % » + BARRE (sa décision 16/12 14:45 : pas d'argent, tout simple) ===== */
ftHTML=function(){let p=0;try{p=Math.max(0,Math.min(100,mvPct()))}catch(e){}const t=(p<1?p.toFixed(2):p<10?p.toFixed(1):String(Math.floor(p))).replace('.',',');
 return`<div class="ftnx"><span>Progression</span><i></i><b>${t} %</b></div><div class="ftbar"><u style="width:${Math.max(.6,p).toFixed(2)}%"></u></div>`};
(function(){const st=document.createElement('style');st.textContent=`html body #fsfort{border:0!important;background:none!important;box-shadow:none!important;padding:6px 6px 4px!important}
#fsfort .ftnx{margin-top:0!important}#fsfort .ftbar{height:6px;border-radius:4px;background:#1a2230;margin-top:10px;overflow:hidden}#fsfort .ftbar u{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#c88f2a,#ffd77a);box-shadow:0 0 8px rgba(242,196,90,.45)}`;document.head.appendChild(st)})();
[0,300].forEach(d=>setTimeout(()=>{try{mvGoCard()}catch(e){}},d));
/* ===== TRAVAIL : LE PARCOURS EN ILLUSTRATION (son choix A « chemin en S », 16/12 14:50) =====
   6 étapes en serpentin (3 en haut, 3 en bas) avec les vraies vignettes des jeux : Quiz · Coloriage · Préflop / Post-flop · Descente · Final.
   Pendant une session : faites = ✓ or, en cours = halo doré, à venir = grisées ; hors session toutes en couleur. */
function fsCircHTML(){const old=!!(PC&&PC.step&&PC.step!=='fin'&&!PC.vA&&PC.col&&PC.col.v3);const S=old?[['q','Quiz'],['col','Coloriage'],['rg','Ranges'],['col','Confirmation'],['duo','Descente'],['tb','Post-flop']]:[['q','Quiz'],['col','Coloriage'],['rg','Ranges'],['tp','Préflop'],['col','Confirmation'],['duo','Descente'],['tb','Post-flop']];let ci=-1;
 try{if(PC&&PC.step&&PC.step!=='fin'){const col=PC.col||null;ci=old?(PC.step==='quiz'?0:PC.step==='color'?(col&&col.r2?3:1):PC.step==='pre'?2:PC.step==='duo'?4:5):(PC.step==='quiz'?0:PC.step==='color'?(col&&col.r2?4:1):PC.step==='pre'?2:PC.step==='tp'?3:PC.step==='duo'?5:6)}}catch(e){}
 const P=S.length===7?[[12,24],[37,24],[63,24],[88,24],[75,76],[50,76],[25,76]]:[[16,24],[50,24],[84,24],[84,76],[50,76],[16,76]];
 const nd=S.map(([k,n],i)=>{const st=ci<0?'':i<ci?'d':i===ci?'c':'u';return`<div class="fcst ${st}" style="left:${P[i][0]}%;top:${P[i][1]}%"><div class="fcth">${k==='q'?'<b>?</b>':`<img src="${FCTH}${k}.webp" alt="">`}${st==='d'?'<em>✓</em>':''}</div><span>${n}</span></div>`}).join('');
 const prog=ci<0?0:ci;return`<svg viewBox="0 0 300 200" preserveAspectRatio="none"><path d="${S.length===7?'M36 48 L264 48 C306 48 306 152 264 152 L75 152':'M48 48 L252 48 C300 48 300 152 252 152 L48 152'}" fill="none" stroke="rgba(231,184,79,.28)" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>${nd}`}
{const f0=mvGoCard;mvGoCard=function(){const o=f0.apply(this,arguments);try{const g=document.getElementById('pcgo')||document.getElementById('fsres');let d=document.getElementById('fscirc');if(!g){if(d)d.remove();return o}
  if(!d){d=document.createElement('div');d.id='fscirc';g.after(d)}else if(d.parentNode!==g.parentNode)g.after(d);const h=fsCircHTML();if(d.dataset.h!==h){d.innerHTML=h;d.dataset.h=h}}catch(e){}return o}}
[0,300].forEach(t=>setTimeout(()=>{try{mvGoCard()}catch(e){}},t));
(function(){const st=document.createElement('style');st.textContent=`html body #fscirc{display:block;position:relative;width:min(300px,86vw);height:min(200px,calc(var(--fsvh,100vh) * .27));margin:auto auto;flex:none}
html body #fsghost#fsghost#fsghost .gid-mvgo,html body #fsghost#fsghost#fsghost .gid-pcbar{display:none!important}
html body.fs-jeux #fscirc,html body.fs-stats #fscirc,html body.fs-list #fscirc,html body.fs-jeux #fsfort,html body.fs-stats #fsfort,html body.fs-list #fsfort{display:none!important}
#fscirc svg{position:absolute;inset:0;width:100%;height:100%}
#fscirc .fcst{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:5px}
#fscirc .fcth{position:relative;width:clamp(44px,7.4vh,58px);height:clamp(44px,7.4vh,58px);border-radius:50%;overflow:hidden;background:#141b26;box-shadow:0 0 0 2px rgba(231,184,79,.55),0 6px 14px rgba(0,0,0,.4)}#fscirc:has(.fcst:nth-of-type(7)) .fcth{width:clamp(40px,6.4vh,50px);height:clamp(40px,6.4vh,50px)}
#fscirc .fcth img{width:100%;height:100%;object-fit:cover}#fscirc .fcth b{display:grid;place-items:center;height:100%;font:700 24px Georgia,serif;color:#e7b84f}
#fscirc span{font-size:11px;color:#9aa3ae;white-space:nowrap}
#fscirc .u .fcth{box-shadow:0 0 0 2px #2a3442}#fscirc .u img{filter:grayscale(.7) brightness(.55)}#fscirc .u b{color:#5d6773}
#fscirc .d .fcth{box-shadow:0 0 0 2px #e7b84f}#fscirc .d img{opacity:.5}#fscirc .d em{position:absolute;inset:0;display:grid;place-items:center;font-style:normal;font-weight:900;font-size:22px;color:#ffd77a;text-shadow:0 1px 4px #000}
#fscirc .c .fcth{box-shadow:0 0 0 3px #ffd77a,0 0 16px rgba(242,196,90,.6)}#fscirc .c span{color:#f2c45a;font-weight:700}
html body #fsfort{margin-top:0!important}`;document.head.appendChild(st)})();
/* ===== PARCOURS : PLUS DE BARRE TEXTE « Travail ▸ Quiz · Préflop · Post-flop » (son ask 16/12 14:59 : doublon avec les bulles) ===== */
(function(){const st=document.createElement('style');st.textContent=`html body #pcbar{display:none!important}`;document.head.appendChild(st)})();
/* ===== GLISSER SANS ÉCRAN NOIR (son ask 16/12 16:02) : aperçus Stats/Cours gardés entre deux ouvertures de l'app, préparés au calme ===== */
(function(){const K='quizpoker.fssnap',V=2;
 try{const o=JSON.parse(localStorage.getItem(K)||'null');if(o&&o.v===V&&Date.now()-o.t<3*864e5){for(const k of ['stats','list'])if(o[k]&&!FSsnap[k])FSsnap[k]=o[k]}}catch(e){}
 let tS=0;const save=()=>{clearTimeout(tS);tS=setTimeout(()=>{try{localStorage.setItem(K,JSON.stringify({v:V,t:Date.now(),stats:FSsnap.stats||'',list:FSsnap.list||''}))}catch(e){}},1500)};
 const snapNow=()=>{try{const v=typeof view!=='undefined'?view:'';if((v==='stats'||v==='list')&&!fsQuiz()){fsSnap();save()}}catch(e){}};
 /* photo de la page réelle une fois qu'elle est affichée et remplie */
 {const g0=fsGo;fsGo=function(s){const r=g0.apply(this,arguments);if(s==='stats'||s==='list'){setTimeout(snapNow,900);setTimeout(snapNow,2500)}return r}}
 /* aperçu de secours plus riche la toute première fois (avant toute photo) */
 const rich=s=>{try{if(s==='stats')return`<main class="gid-app"><div class="fsscr gid-fsstat">${fsStatHTML()}</div><div class="gid-fsstat2">${typeof fsStat2HTML==='function'?fsStat2HTML():''}</div></main>`;
  if(s==='list')return`<main class="gid-app"><div class="fsscr gid-fscours">${fsCoursHTML()}</div>${typeof rList==='function'?rList():''}</main>`}catch(e){}return''};
 const fill=()=>{for(const s of ['stats','list'])if(!FSsnap[s]){const h=rich(s);if(h)FSsnap[s]=h.replace(/^<main class="gid-app">|<\/main>$/g,'')}};
 /* CSS de l'aperçu calculé au calme, pas au premier glisser */
 const idle=f=>(window.requestIdleCallback?requestIdleCallback(f,{timeout:4000}):setTimeout(f,1500));
 setTimeout(()=>idle(()=>{try{fsGhostCSS()}catch(e){}try{fill()}catch(e){}}),2500);
 addEventListener('pagehide',()=>{snapNow()});})();
/* ===== COLORIAGE LIBRE : ON OUVRE SUR UNE GRILLE NEUVE (son ask 16/12 16:16) =====
   le résultat du dernier coloriage n'est plus réaffiché à l'ouverture : essai raté avec essais restants → même range, grille vide ; sinon nouvelle range */
{const g0=fcGo;fcGo=function(k){try{if(k==='col'&&typeof RGcol!=='undefined'&&RGcol&&RGcol.res&&!(typeof fcLocked==='function'&&fcLocked('col'))){
  if(RGcol.res.p<100&&(RGcol.n||1)<3&&RGcol.id){RGcol.n=(RGcol.n||1)+1;RGcol.k=Array(169).fill('');RGcol.res=null;RGcol.gom=0;RGcol.t0=Date.now();rgColSave()}else rgColNew()}}catch(e){}
 return g0.apply(this,arguments)}}
/* ===== TRAVAIL : 10/10 → « REVIENS DEMAIN » (son ask 16/12 16:28) : le bouton laisse la place au message, pas d'11e parcours ===== */
{const t0=fsTravHTML;fsTravHTML=function(){let h=t0.apply(this,arguments);try{if(pcJour()>=PCOBJ&&!pcOn()){document.body.classList.add('fsdemain');h+='<div id="fsdem"><b>Parcours terminés pour aujourd\'hui ✓</b><span>Reviens demain</span></div>'}else document.body.classList.remove('fsdemain')}catch(e){}return h}}
document.head.insertAdjacentHTML('beforeend',`<style>html body.fsdemain #pcgo{display:none!important}
#fsdem{text-align:center;padding:14px 10px 4px;display:flex;flex-direction:column;gap:4px}#fsdem b{color:#f2b84b;font-family:Fraunces,Georgia,serif;font-size:19px;font-weight:700}#fsdem span{font-size:15px;opacity:.75}
html body:not(.fs-trav) #fsdem{display:none!important}html body.fsdemain #fstrav#fstrav{border-radius:22px!important;border-bottom:1px solid rgba(255,255,255,.08)!important;padding-bottom:18px!important;box-shadow:0 14px 30px rgba(0,0,0,.35)}</style>`);
/* ===== MÊME PAGE APRÈS UN RECHARGEMENT (son ask 16/12 16:32) ===== */
(function(){/* rechargement : on revient sur la même page (sessionStorage = survit au rechargement, pas à une nouvelle ouverture de l'appli) */
 const K='quizpoker.fspage';const mem=()=>{try{if(FSOFF)return;const v=typeof view!=='undefined'?view:'';if(v==='table')return;sessionStorage.setItem(K,fsCur())}catch(e){}};
 addEventListener('pagehide',mem);addEventListener('beforeunload',mem);addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')mem()});
 {const g0=fsGo;fsGo=function(s){const r=g0.apply(this,arguments);try{sessionStorage.setItem(K,s)}catch(e){}return r}}
 setTimeout(()=>{try{if(FSOFF)return;const s=sessionStorage.getItem(K);if(!s||s==='trav'||!FS5.includes(s))return;if(typeof pcOn==='function'&&pcOn())return;
  if(typeof view!=='undefined'&&view==='table')return;if(typeof sess!=='undefined'&&sess&&!sess.over)return;if(fsCur()!==s)fsGo(s)}catch(e){}},1100)})();
/* son 16/12 18:23 : au rechargement, Travail s'affichait d'abord puis la bonne page → on cache la page le temps d'aller directement au bon endroit */
(function(){try{if(FSOFF)return;if(typeof pcOn==='function'&&pcOn())return;if(typeof sess!=='undefined'&&sess&&!sess.over)return;
 const pg=sessionStorage.getItem('quizpoker.fspage'),gk=localStorage.getItem('quizpoker.fsgame'),game=localStorage.getItem('quizpoker.fslastv')==='game'&&gk&&FCSEL[gk]&&!(typeof fcLocked==='function'&&fcLocked(gk));
 const tgt=game?'game':(pg&&pg!=='trav'&&FS5.includes(pg)?pg:'');if(!tgt)return;
 document.head.insertAdjacentHTML('beforeend','<style>body.fsboot #app,body.fsboot #fsghost,body.fsboot #fsfort,body.fsboot #fscirc{visibility:hidden!important}</style>');document.body.classList.add('fsboot');
 const t0=Date.now(),ok=()=>tgt==='game'?(typeof view!=='undefined'&&view==='table'&&!!document.querySelector('#app [data-rgtp="ans"],#app [data-rg="ans"],#app [data-rgduo],#app .cbg,#app .tacts,#app .fclock')):fsCur()===tgt;
 let did=0;const go=()=>{try{if(!did){did=1;if(tgt==='game')fsResume(gk);else fsGo(tgt)}}catch(e){did=0}
  if(ok()||Date.now()-t0>2500){document.body.classList.remove('fsboot');return}setTimeout(go,40)};setTimeout(go,0)}catch(e){document.body.classList.remove('fsboot')}})();
/* ===== PARCOURS « A » (son choix 16/12 18:14) : Quiz 1 · Coloriage 1 · Ranges 6 · Préflop 6 · Descente 1 série · Post-flop 4
   (Ranges et Préflop : +1 par erreur, max 8 ; plus de « Confirmation »). Les parcours déjà commencés gardent l'ancien déroulé. ===== */
const PCA={pre:9,preMax:11,tp:8,max:10,duo:1,tb:8,tbMax:10};/* 16/12 22:25 : Post-flop 8 (max 10), son ask *//* 16/12 18:31 : Préflop 8 (max 10) *//* 16/12 18:26 : Ranges 9, Post-flop 6 */
{const s0=pcStart;pcStart=function(){const x=s0.apply(this,arguments);try{if(PC&&!PC.pre.n&&PC.step==='quiz'){PC.vA=1;PC.pre.max=PCA.pre;PC.pre.ko=0;if(PC.tb&&!PC.tb.n)PC.tb.max=PCA.tb;pcSave()}}catch(e){}return x}}
function pcTpShow(){if(!pcOn('tp'))return;try{rgDuoSet(false);rgColSet(false);rgTpSet(true);RGmode='ranges';TBlast='ranges';localStorage.setItem('quizpoker.tbmode','ranges')}catch(e){}
 pcNav('[data-rgnav]');setTimeout(()=>{try{if(!pcOn('tp'))return;if(!RGd||RGd.duo){RGd=rgDeal();RGans=null}rgR();pcBar()}catch(e){console.warn(e)}},120)}
function pcTpGo(){PC.tp={n:0,ok:0,max:PCA.tp,ko:0};PC.step='tp';RGB=null;RGq=[];RGd=null;RGans=null;pcSave();pcTpShow()}
{const s0=pcStep;pcStep=function(s){try{if(PC&&PC.vA&&s==='table'){
  if(PC.step==='pre'&&!PC.tp){pcTpGo();return}
  /* 16/12 18:29 : la Confirmation revient, après le Préflop */
  if(PC.step==='tp'){try{rgTpSet(false)}catch(e){}PC.step='pre';pcSave()}
 }}catch(e){console.warn(e)}const r=s0.apply(this,arguments);try{if(PC&&PC.vA&&PC.duo&&!PC.duo.n&&PC.duo.max!==PCA.duo){PC.duo.max=PCA.duo;pcSave();pcBar()}}catch(e){}return r}}
{const r0=rgRecord;rgRecord=function(q){const x=r0.apply(this,arguments);try{if(PC&&PC.vA){
  if(pcOn('pre')){if(!(q>=.75))PC.pre.ko=(PC.pre.ko||0)+1;PC.pre.max=Math.min(PCA.preMax,PCA.pre+(PC.pre.ko||0));pcSave();pcBar()}
  else if(pcOn('tp')&&!RGduoOn){const t=PC.tp;t.n++;if(q>=.75)t.ok++;else{t.ko++;t.max=Math.min(PCA.max,PCA.tp+t.ko)}pcSave();pcBar()}}}catch(e){}return x}}
{const d0=rgDeal;rgDeal=function(){try{if(pcOn('tp')&&PC.tp.n>=PC.tp.max){setTimeout(()=>{try{pcStep('table')}catch(e){console.warn(e)}},0)}}catch(e){}return d0.apply(this,arguments)}}
{const j0=tbJour;tbJour=function(){const x=j0.apply(this,arguments);try{if(PC&&PC.vA&&pcOn('table')){PC.tb.max=Math.min(PCA.tbMax,PCA.tb+Math.max(0,PC.tb.n-PC.tb.ok));pcSave();pcBar()}}catch(e){}return x}}
{const i0=fcInPc;fcInPc=function(){try{if(PC&&PC.step==='tp')return RGmode==='ranges'}catch(e){}return i0.apply(this,arguments)}}
{const r0=pcResume;pcResume=function(){try{if(PCpause&&!PC&&PCpause.step==='tp')pcUnpause();if(pcOn('tp')){pcTpShow();return}}catch(e){}return r0.apply(this,arguments)}}
{const e0=pcEnd;pcEnd=function(){let tp=null;try{if(PC&&PC.tp)tp={n:PC.tp.n,ok:PC.tp.ok}}catch(e){}const x=e0.apply(this,arguments);try{if(tp){const L=PCH[PCH.length-1];if(L&&!L.tp){L.tp=tp;try{localStorage.setItem('quizpoker.pch',JSON.stringify(PCH))}catch(e){}}}}catch(e){}return x}}
/* ===== TRAVAIL : LE MOT « PARCOURS » (son choix A, 16/12 18:37) : « Parcours du jour », « 5 / 8 parcours », « N restants », bouton « Lancer le parcours » ===== */
{const t0=fsTravHTML;fsTravHTML=function(){let h=t0.apply(this,arguments);try{h=h.replace(`<p class="fbk">Aujourd'hui</p>`,'<p class="fbk">Parcours du jour</p>').replace(/(<div class="fbn">\d+<span> \/ \d+)(<\/span>)/,'$1 parcours$2').replace(/(\d+) restante(s?)</,'$1 restant$2<')}catch(e){}return h}}
{const b0=pcBar;pcBar=function(){const o=b0.apply(this,arguments);try{const b=document.querySelector('#pcgo .pcgo');const t=b&&b.firstChild;if(t&&t.nodeType===3&&/Travailler/.test(t.nodeValue))t.nodeValue='▶ Lancer le parcours'}catch(e){}return o}}
/* ===== NOTIFICATIONS À JOUR + PASTILLE SUR L'ICÔNE (son ask 16/12 18:40) =====
   - les notifications « parcours » / « jeux » déjà faites disparaissent toutes seules (à l'ouverture, après chaque défi ou parcours) ;
   - quand l'appli passe en arrière-plan et qu'il reste des jeux à faire : une notification SILENCIEUSE « N jeux à faire » (tag jeux)
     → Android affiche la pastille sur l'icône ; elle est retirée dès que ce n'est plus vrai. + navigator.setAppBadge si dispo. */
(function(){if(typeof Notification==='undefined'||!('serviceWorker' in navigator))return;
 const jeux=()=>{try{const c=fcToday();if(fcSess(c)>=FCOBJ)return 0;return FCORD.filter(k=>!fcLocked(k)&&(c[k]||0)<FCOBJ).length}catch(e){return 0}};
 const parcDu=()=>{try{return !pcOn()&&pcJour()<PCOBJ&&pcReste()<=0}catch(e){return false}};
 let busy=0;const sync=async(fond)=>{if(busy)return;busy=1;try{if(Notification.permission!=='granted')return;const reg=await navigator.serviceWorker.ready;const n=jeux(),pd=parcDu();
   const L=await reg.getNotifications();for(const x of L){if(x.tag==='jeux'&&(n===0||!fond))x.close();else if(x.tag==='parcours'&&!pd)x.close()}
   if(fond&&n>0)await reg.showNotification(`🃏 ${n} jeu${n>1?'x':''} à faire`,{body:'Tes défis du jour t\'attendent.',tag:'jeux',silent:true,renotify:false,icon:'contenu/icone-192.png',badge:'contenu/badge.png',data:{url:'/'}});
   try{const b=n+(pd?1:0);if(navigator.setAppBadge){b?navigator.setAppBadge(b):navigator.clearAppBadge()}}catch(e){}
  }catch(e){}finally{busy=0}};
 window.fsNotifSync=sync;
 setTimeout(()=>sync(false),2000);
 document.addEventListener('visibilitychange',()=>{sync(document.visibilityState==='hidden')});
 addEventListener('pagehide',()=>sync(true));
 {const i0=fcInc;fcInc=function(){const x=i0.apply(this,arguments);setTimeout(()=>sync(false),300);return x}}
 {const e0=pcEnd;pcEnd=function(){const x=e0.apply(this,arguments);setTimeout(()=>sync(false),300);return x}}
})();
/* ===== CATALOGUE : UN TOUCHER SUR LE MENU LE FERME (son ask 16/12 18:54 : « Cours » depuis le catalogue = retour à la liste des cours) ===== */
{const g0=fsGo;fsGo=function(s){try{const c=document.getElementById('rgcat');if(c&&!document.getElementById('pccol')){c.remove();document.body.classList.remove('pgon');scrollTo(0,0)}}catch(e){}return g0.apply(this,arguments)}}
/* ===== STATS : RANGES « EN TRAVAIL » (toucher = détail) ===== */
document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('[data-fsw]');const out=document.getElementById('fsrmw');if(!out)return;
 if(!c){if(!e.target.closest('.fsrm'))return;out.textContent='';return}
 try{const id=c.dataset.fsw,x=rgAcc(id),now=Date.now(),d=Object.entries((RGM&&RGM.it)||{}).filter(([k,v])=>v&&v.d<=now&&k.startsWith(id+'|')).length;
  const b=id.replace(/\d+$/,''),dp=id.slice(b.length),nm=((typeof FSPN!=='undefined'&&FSPN[b])||b)+' · '+dp+' BB';
  const t=nm+' · '+(x.n>=5?'sûr à '+x.p+' %':'peu jouée')+' · '+(d?d+(d>1?' mains':' main')+' à revoir':'rien à revoir')+((typeof RGprio!=='undefined'&&RGprio&&RGprio[id])?' · coloriage raté':'');
  out.textContent=out.dataset.id===id&&out.textContent?'':t;out.dataset.id=id}catch(_){}});
/* ===== FOCUS SPIN PRO : UNE RANGE À MARTELER (250 mains) =====
 score = fréquence du spot × fréquence du tapis × (manque + révisions dues) ; reste fixe
 jusqu'à 90 % sur un défi Focus deux jours différents (max 5 jours) ; la range faite passe derrière 5 jours. */
function fsFocus(){const now=Date.now(),D=864e5;let F={};try{F=JSON.parse(localStorage.getItem('quizpoker.focus'))||{}}catch(e){}
 if(typeof RG==='undefined'||!RG||typeof RG!=='object'||Array.isArray(RG))return F.id||null;
 const L=(typeof RGLOG!=='undefined'&&RGLOG)||[];
 if(F.id&&RG[F.id]){/* 16/12 21:39 (son oui) : reste en Focus jusqu'à ≥ 90 % sur un défi Focus deux jours différents (50 dernières réponses Focus du jour, min 50), max 5 jours ; jamais changé au milieu d'un défi */
  const J={};L.forEach(x=>{if(x&&x.fo&&x.id===F.id&&x.t>=F.t){const d=new Date(x.t).toDateString();(J[d]=J[d]||[]).push(x.a===x.g?1:0)}});
  const ok=Object.values(J).filter(a=>{if(a.length<50)return false;const z=a.slice(-50);return z.reduce((s,v)=>s+v,0)/z.length>=.9}).length;
  let mid=false;try{mid=(fcSt('fo').n||0)>0}catch(e){}if(mid||(ok<2&&now-F.t<5*D))return F.id}
 const WD={25:.6,20:1,15:1,10:.9,8:.7,7:.6,6:.5},WS={btn:1,sbbb:1,sblimp:.5,bbbtn:.6,bbsb:.7,husb:1,hubb:1},past=F.past||{};
 if(F.id)past[F.id]=now;
 /* 16/12 22:01 (son oui) : priorité au groupe en travail (cadre doré = top 3 de l'algorithme du parcours, coloriages ratés, ♥ ciblées) */
 const GRP=new Set();try{Object.keys(RG).map(id=>{const x=rgAcc(id),dd=Object.entries((RGM&&RGM.it)||{}).filter(([k,v])=>v&&v.d<=now&&k.startsWith(id+'|')).length;return[id,(x.n>=5?100-x.p:25)+Math.min(30,2*dd)]}).sort((x,y)=>y[1]-x[1]).slice(0,3).forEach(r=>GRP.add(r[0]));
  Object.keys((typeof RGprio!=='undefined'&&RGprio)||{}).forEach(k=>GRP.add(k));Object.keys((RGM&&RGM.cib)||{}).forEach(k=>GRP.add(k))}catch(e){}
 let best=null,bs=-1;Object.keys(RG).forEach(id=>{const b=id.replace(/\d+$/,''),d=+id.slice(b.length),a=rgAcc(id),
  due=Object.entries((RGM&&RGM.it)||{}).filter(([k,v])=>v&&v.d<=now&&k.startsWith(id+'|')).length;
  let sc=(WS[b]||.5)*(WD[d]||.5)*((a.n>=5?100-a.p:40)+Math.min(25,due));if(past[id]&&now-past[id]<5*D)sc*=.2;if(GRP.has(id))sc*=1.6;if(sc>bs){bs=sc;best=id}});
 Object.keys(past).forEach(k=>{if(now-past[k]>30*D)delete past[k]});
 try{localStorage.setItem('quizpoker.focus',JSON.stringify({id:best,t:now,past}))}catch(e){}return best}
/* ===== JEU FOCUS (son idée 16/12 19:24) : 6e mini-jeu = Préflop à la table (son 19:29) sur la SEULE range focus (fsFocus, cadre noir dans Stats).
   Défi = 50 bonnes réponses (répétitions comprises : c'est du par cœur), 3 défis / jour, 3 h entre deux comme les autres.
   Révisions dues : seulement celles de la range focus. Compte comme un jeu dans les sessions et la courbe Travail. */
FCQ.fo=50;FCN.fo='Focus';window.FODEB=+new Date(2026,11,17);/* son ask 19:36 : Focus compte à partir du 17/12 (pas aujourd'hui) */FCORD.push('fo');FCSEL.fo='[data-rgtpm]';
let RGfoOn=false;try{RGfoOn=localStorage.getItem('quizpoker.rgfo')==='1'}catch(e){}
function rgFoSet(v){RGfoOn=!!v;try{localStorage.setItem('quizpoker.rgfo',v?'1':'0')}catch(e){}}
function fcFoOn(){try{return RGfoOn&&RGmode==='ranges'&&!RGduoOn&&RGtpOn&&!RGcolOn&&!fcInPc()&&!(typeof pcOn==='function'&&pcOn('pre'))}catch(e){return false}}
{const g0=fcGame;fcGame=function(){const k=g0.apply(this,arguments);return k==='tp'&&fcFoOn()?'fo':k}}
let FOgo=0;
{const g0=fcGo;fcGo=function(k){FOgo=Date.now();rgFoSet(k==='fo');try{if(k==='fo'){RGduoOn&&rgDuoSet(false)}}catch(e){}return g0.apply(this,arguments)}}
/* un appui sur un autre jeu (ou sur Ranges hors lancement Focus) quitte Focus */
document.addEventListener('click',e=>{if(!RGfoOn||Date.now()-FOgo<2500)return;const b=e.target.closest&&e.target.closest('[data-pf],[data-rgtpm],[data-rgduom],[data-rgcolm]');if(b)rgFoSet(false)},true);
{const d0=rgDeal;rgDeal=function(){if(!fcFoOn())return d0.apply(this,arguments);const F=fsFocus();if(!F||!RG||!RG[F])return d0.apply(this,arguments);
 const b=F.replace(/\d+$/,''),dp=F.slice(b.length),f0=RGF,du0=fcDues,q0=RGq;RGF={s:[b],b:[dp]};fcDues=function(){return du0().filter(([k])=>k.split('|')[0]===F)};RGq=(q0||[]).filter(z=>z.id===F);let x=null;
 try{for(let i=0;i<6;i++){x=d0.apply(this,arguments);if(!x||x.id===F)break}}finally{const kept=RGq;RGF=f0;fcDues=du0;RGq=(q0||[]).filter(z=>z.id!==F).concat(kept)}return x}}
{const i0=fcInc;fcInc=function(k,ok){if(k==='tp'&&fcFoOn())return;return i0.apply(this,arguments)}}
{const r0=rgRecord;rgRecord=function(q){const d=RGd,on=fcFoOn();const x=r0.apply(this,arguments);try{if(on&&d&&!d.duo){const e=RGev;if(e&&e.a===e.g&&e.self!==0&&q>0)fcInc('fo',true);else{const s=fcSt('fo');s.ko=(s.ko||0)+1;fcSave()}}}catch(err){}return x}}
/* progression du défi : barre au lieu de 50 ronds */
{const p0=fcProgHTML;fcProgHTML=function(){try{if(!FSOFF&&typeof view!=='undefined'&&view==='table'&&fcGame()==='fo'&&!fcLocked('fo')){const n=Math.min(fcSt('fo').n||0,50),F=fsFocus(),b=F.replace(/\d+$/,''),nm=((typeof FSPN!=='undefined'&&FSPN[b])||b)+' · '+F.slice(b.length)+' BB';
 return`<div class="fcfo"><div><b>Focus</b><span>${nm}</span><em>${n} / 50</em></div><i><u style="width:${n*2}%"></u></i></div>`}}catch(e){}return p0.apply(this,arguments)}}
{const q0=fcQLab;fcQLab=function(k){if(k==='fo'){let r='';try{const F=fsFocus(),b=F.replace(/\d+$/,'');r=((typeof FSPN!=='undefined'&&FSPN[b])||b)+' '+F.slice(b.length)+' BB · '}catch(e){}return r+'50 bonnes réponses'}return q0.apply(this,arguments)}}
(function(){const st=document.createElement('style');st.textContent=`#fcprog .fcfo{padding:8px 12px 9px;border-radius:14px;background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.18)}
#fcprog .fcfo div{display:flex;align-items:baseline;gap:8px;font-size:13px}#fcprog .fcfo b{font-weight:800;letter-spacing:.02em}#fcprog .fcfo span{flex:1;color:var(--muted,#aaa)}#fcprog .fcfo em{font-style:normal;font-weight:800;color:#f2b84b}
#fsjeux .fsmini:has(.fsmi:nth-child(6)){gap:3px}.fsmini:has(.fsmi:nth-child(6)) .fsmi{width:54px}.fsmini:has(.fsmi:nth-child(6)) .fsmr{width:54px;height:54px}.fsmini:has(.fsmi:nth-child(6)) .fsmr svg{width:54px;height:54px}.fsmini:has(.fsmi:nth-child(6)) .fsmr img{width:40px;height:40px}.fsmini:has(.fsmi:nth-child(6)) .fsmi small{font-size:10px}
#fcprog .fcfo i{width:100%!important;flex:none;place-items:initial;box-shadow:none;display:block;height:5px;border-radius:3px;background:rgba(255,255,255,.1);margin-top:6px;overflow:hidden}#fcprog .fcfo u{display:block;height:100%;background:#f2b84b;border-radius:3px}`;document.head.appendChild(st)})();
/* ===== 3 DÉFIS FAITS = BLOQUÉ JUSQU'À MINUIT (son ask 16/12 19:33 : un vrai stop, pas de pousse à en faire plus) ===== */
{const i0=fcInc;fcInc=function(k,ok){const x=i0.apply(this,arguments);try{const s=fcSt(k),now=Date.now();if(s.lock>now&&(fcToday()[k]||0)>=FCOBJ){const m=new Date(now);m.setHours(24,0,0,0);if(s.lock<+m){s.lock=+m;fcSave();fcBar()}}}catch(e){}return x}}
{const j0=fsJeuxHTML;fsJeuxHTML=function(){return j0.apply(this,arguments).replace(/(Revien[st]) à 0:00/g,'$1 à minuit')}}
/* ===== FOCUS HORS DU % DE RÉUSSITE (son ask 16/12 19:35) : mains Focus marquées fo:1 dans RGLOG, comptées dans le nombre de mains
   du tableau Stats mais jamais dans les % (Stats, courbes, algorithme rgAcc) ; temps TMLOG g:'fo'. ===== */
{const l0=rgLog;rgLog=function(){try{if(RGev&&fcFoOn())RGev.fo=1}catch(e){}return l0.apply(this,arguments)}}
{const r0=rgRecord;rgRecord=function(q){let id=null,h0=null;try{if(fcFoOn()&&RGd&&!RGd.duo){id=RGd.id;h0=(RGM.h[id]||[]).slice()}}catch(e){}
 const x=r0.apply(this,arguments);if(id){try{RGM.h[id]=h0;localStorage.setItem(RGMK,JSON.stringify(RGM))}catch(e){}}return x}}
{const t0=tmAdd;tmAdd=function(o){try{if(o&&(o.g==='tp'||o.g==='rg')&&fcFoOn())o.g='fo'}catch(e){}return t0.apply(this,arguments)}}
{const sans=f=>function(){const L0=RGLOG;try{RGLOG=(L0||[]).filter(x=>!x||!x.fo)}catch(e){}try{return f.apply(this,arguments)}finally{RGLOG=L0}};fsStatHTML=sans(fsStatHTML);fsStat2HTML=sans(fsStat2HTML)}
/* ===== FOCUS SE DÉBLOQUE APRÈS LES 5 AUTRES JEUX (son ask 16/12 19:35) : tant qu'un autre jeu est jouable, Focus a un cadenas ===== */
function fcFoAtt(){try{if(document.body&&document.body.classList.contains('fsreg'))return false;return FCORD.some(k=>k!=='fo'&&!fcLocked(k))}catch(e){return false}}
{const l0=fcLocked;fcLocked=function(k){if(k==='fo'&&fcFoAtt())return true;return l0.apply(this,arguments)}}
{const g0=fcGo;fcGo=function(k){if(k==='fo'&&fcFoAtt()){try{fsGo('jeux')}catch(e){}return}return g0.apply(this,arguments)}}
{const j0=fsJeuxHTML;fsJeuxHTML=function(){try{if(FSsel==='fo'&&fcFoAtt())FSsel=null}catch(e){}let h=j0.apply(this,arguments);try{if(fcFoAtt()){const lock='<svg class="fsfol" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="#f2c94c"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" fill="none" stroke="#f2c94c" stroke-width="2.2"/><circle cx="12" cy="15.3" r="1.5" fill="#13202c"/></svg>';
 h=h.replace(/(<button class="fsmi[^"]*" data-fssel="fo">[\s\S]*?<\/span>)<small>[^<]*<\/small>/,(m0,a)=>a.replace(/<b class="fsmt"[^>]*>[^<]*<\/b>/,'').replace(/<\/span>$/,lock+'</span>')+'<small>Focus</small>').replace('data-fssel="fo"','data-fssel="fo" data-fsfol="1"')}}catch(e){}return h}}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fsfol]');if(!b)return;e.preventDefault();e.stopPropagation();
 let t=document.getElementById('fsfot');if(!t){t=document.createElement('div');t.id='fsfot';document.body.appendChild(t)}t.textContent='Focus s\u2019ouvre quand les 5 autres jeux sont en pause.';t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),2600)},true);
(function(){const st=document.createElement('style');st.textContent=`.fsmi .fsmr svg.fsfol{position:absolute;inset:auto;width:24px!important;height:24px!important;left:50%;top:50%;transform:translate(-50%,-50%);filter:drop-shadow(0 1px 3px #000);pointer-events:none}
#fsfot{position:fixed;left:50%;bottom:215px;transform:translate(-50%,10px);background:rgba(20,28,38,.96);color:#fff;font:600 13px system-ui;padding:10px 14px;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.4);opacity:0;pointer-events:none;transition:.2s;z-index:99;width:max-content;max-width:86vw;text-align:center}#fsfot.on{opacity:1;transform:translate(-50%,0)}`;document.head.appendChild(st)})();
/* ===== MINUIT AUSSI POUR LES DÉFIS FAITS AVANT LA MISE À JOUR (bug 16/12 20:23 : 3 défis faits, verrou de 3 h expiré → plus de compteur) ===== */
{const l0=fcLocked;fcLocked=function(k){try{if(k!=='fo'||Date.now()>=(window.FODEB||0)){const s=fcSt(k);if(s&&(fcToday()[k]||0)>=FCOBJ){const m=new Date();m.setHours(24,0,0,0);if(!s.lock||s.lock<+m){s.lock=+m;s.n=0;fcSave()}return true}}}catch(e){}return l0.apply(this,arguments)}}
/* ===== OUVERTURE DE FOCUS SANS FLASH (son report 16/12 20:28) : #app caché jusqu'à ce que la barre Focus + les boutons soient là (max 2,5 s) ===== */
{const g0=fcGo;fcGo=function(k){if(k!=='fo')return g0.apply(this,arguments);document.body.classList.add('fcwait');const t0=Date.now();
 const f=()=>{const ok=document.querySelector('#fcprog .fcfo')&&document.querySelector('#app [data-rgtp="ans"]');if(ok||(fcLocked('fo')&&document.querySelector('#app .fclock'))||Date.now()-t0>2500){requestAnimationFrame(()=>document.body.classList.remove('fcwait'))}else requestAnimationFrame(f)};
 try{const x=g0.apply(this,arguments);requestAnimationFrame(f);return x}catch(e){document.body.classList.remove('fcwait');throw e}}}
/* ===== FOCUS : MAINS DURES ET VARIÉES + BARRE QUI AVANCE (son report 16/12 20:34 : « que des mains trop faciles », barre bloquée au début)
   Nouvelle main (hors révisions dues / mains ratées qui reviennent) tirée sur la range focus :
   frontières (tops/bottoms de chaque action) ×4, actions où il se trompe le plus ×(1+4×taux d'erreur), voisines de ses erreurs récentes ×3,
   fold loin des frontières presque jamais, pas 3 fois la même action d'affilée. ===== */
let FOlast=[];
function foPick(F){const g=RG[F];if(!g)return null;const now=Date.now(),L=((typeof RGLOG!=='undefined'&&RGLOG)||[]).filter(e=>e&&e.id===F&&!e.duo&&now-e.t<30*864e5),st={},near=new Set();
 L.forEach(e=>{try{const[r,c]=rgRC(e.hd),l=g[r][c],o=st[l]=st[l]||{n:0,k:0};o.n++;if(e.a!==e.g)o.k++}catch(_){}});
 L.filter(e=>e.a!==e.g).slice(-12).forEach(e=>{try{const[r,c]=rgRC(e.hd);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)near.add((r+a)+','+(c+b))}catch(_){}});
 const two=FOlast.length>=2&&FOlast[FOlast.length-1]===FOlast[FOlast.length-2]?FOlast[FOlast.length-1]:null,last=RGd&&RGd.id===F?RGd.r+','+RGd.c:'';
 const C=[];let T=0;for(let r=0;r<13;r++)for(let c=0;c<13;c++){const l=g[r][c],k=r+','+c;if(k===last)continue;const fr=rgFront(g,r,c),o=st[l]||{n:0,k:0};
  let w=fr?4:(l==='W'?.12:.6);w*=1+4*(o.k+1)/(o.n+3);if(near.has(k))w*=3;if(two&&l===two)w*=.25;C.push([r,c,w]);T+=w}
 let x=Math.random()*T;for(const z of C){x-=z[2];if(x<=0)return z}return C[C.length-1]}
{const d0=rgDeal;rgDeal=function(){if(!fcFoOn())return d0.apply(this,arguments);const F=fsFocus(),q0=(RGq||[]).filter(z=>z.id===F).map(z=>z.r+','+z.c),now=Date.now();const x=d0.apply(this,arguments);
 try{if(x&&x.id===F&&!x.rev&&!x.duo&&!q0.includes(x.r+','+x.c)){const it=RGM.it[F+'|'+x.r+','+x.c];if(!(it&&it.d<=now)){const z=foPick(F);if(z){x.r=z[0];x.c=z[1]}}}
  if(x&&x.id===F){FOlast.push(RG[F][x.r][x.c]);if(FOlast.length>4)FOlast.shift()}}catch(e){console.warn(e)}return x}}
{const i0=fcInc;fcInc=function(k){const x=i0.apply(this,arguments);if(k==='fo'){try{const n=Math.min(fcSt('fo').n||0,50),e=document.querySelector('#fcprog .fcfo');if(e){e.querySelector('em').textContent=n+' / 50';e.querySelector('u').style.width=(n*2)+'%'}}catch(_){}}return x}}
/* ===== JEUX : PAS DE « TOUT EST FAIT » TANT QUE FOCUS EST JOUABLE (son report 16/12 20:41) ===== */
{const t0=fcTiles;fcTiles=function(){return t0.apply(this,arguments).replace(/ à 0:00/g,' à minuit')}}
{const j0=fsJeuxHTML;fsJeuxHTML=function(){let h=j0.apply(this,arguments);try{if(!fcLocked('fo')&&(fcToday().fo||0)<FCOBJ)h=h.replace("Tout est fait pour aujourd'hui","À toi de jouer")}catch(e){}return h}}
/* ===== RÉGLAGES DES JEUX TOUJOURS ACCESSIBLES (son report 16/12 20:45 : bloqués après les compteurs minuit / Focus) ===== */
{const l0=fcLocked;fcLocked=function(k){if(document.body&&document.body.classList.contains('fsreg'))return false;return l0.apply(this,arguments)}}
/* ===== 8/8 = PARCOURS BLOQUÉ + SYNCHRO IMMÉDIATE (son report 16/12 21:24 : notif reçue à 8/8, le 8e parcours n'était pas encore envoyé au serveur) ===== */
{const s0=pcStart;pcStart=function(){try{if(pcJour()>=PCOBJ){pcTrop();try{fsGo('trav')}catch(e){}return}}catch(e){}return s0.apply(this,arguments)}}
{const e0=pcEnd;pcEnd=function(){const x=e0.apply(this,arguments);try{clearTimeout(rgSyT);setTimeout(rgSync,1500)}catch(e){}return x}}
/* parcours lancé par erreur à 8/8 (ancienne version, clic sur notif) : s'il n'a encore aucune réponse, on l'annule et on revient sur Travail */
function pcTrop(){try{if(pcJour()<PCOBJ)return;/* 16/12 23:25 : à 8/8, tout parcours en cours OU en pause est annulé (un seul parcours à la fois, donc forcément commencé après le 8e) */
 if(typeof PCpause!=='undefined'&&PCpause){PCpause=null;try{localStorage.removeItem(PCPK)}catch(e){}}
 try{if(typeof sess!=='undefined'&&sess&&!sess.over&&!(PC&&PC.step&&PC.step!=='fin')){sess=null;saveSess();try{fsMemo.c={}}catch(e){}try{fsGo('trav')}catch(e){}}}catch(e){}
 if(PC&&PC.step&&PC.step!=='fin'){PC=null;try{localStorage.removeItem('quizpoker.pc')}catch(e){}try{sess=null;saveSess()}catch(e){}document.getElementById('pccol')?.remove();document.getElementById('pcfin')?.remove();document.getElementById('pcbar')?.remove();document.body.classList.remove('pcwait');try{fsMemo.c={}}catch(e){}try{pcBar()}catch(e){}try{fsGo('trav')}catch(e){}}}catch(e){}}
setTimeout(pcTrop,900);setTimeout(pcTrop,2500);setInterval(pcTrop,5000);{const r9=pcResume;pcResume=function(){try{if(pcJour()>=PCOBJ){pcTrop();return}}catch(e){}return r9.apply(this,arguments)}}document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(pcTrop,600)});
/* ===== SORTIE DE SECOURS : adresse du site + #sortir (son blocage 16/12 23:26) : annule le parcours en cours / en pause et le quiz, retour Travail ===== */
function pcSortir(){try{if(!/sortir/.test(location.hash))return;PC=null;try{localStorage.removeItem('quizpoker.pc')}catch(e){}if(typeof PCpause!=='undefined'){PCpause=null;try{localStorage.removeItem(PCPK)}catch(e){}}
 try{sess=null;saveSess()}catch(e){}document.getElementById('pccol')?.remove();document.getElementById('pcfin')?.remove();document.getElementById('pcbar')?.remove();document.body.classList.remove('pcwait');
 try{history.replaceState(null,'',location.pathname)}catch(e){}try{fsMemo.c={}}catch(e){}try{pcBar()}catch(e){}try{fsGo('trav')}catch(e){}}catch(e){}}
pcSortir();setTimeout(pcSortir,800);window.addEventListener('hashchange',pcSortir);
/* ===== LE COLORIAGE COMPTE COMME « DERNIER SPOT VU » (son ask 16/12 23:36 : bandeau « Nouveau spot » entre n'importe quels jeux) ===== */
setInterval(()=>{try{let id=null;if(document.getElementById('pccol')&&PC&&PC.col&&PC.col.id)id=PC.col.id;else if(typeof RGcolOn!=='undefined'&&RGcolOn&&typeof RGcol!=='undefined'&&RGcol&&RGcol.id&&document.querySelector('#app .cb'))id=RGcol.id;
 if(id&&id!==RGspK){RGspK=id;localStorage.setItem('quizpoker.lastsp',id)}}catch(e){}},700);
/* ===== BÂTIMENTS AMÉLIORABLES + JAUGES EN HAUT (son ask 2026-12-14 03:11) =====
   Toucher un bâtiment → fiche (valeur, apport) + « Améliorer » en payant la différence (tente → cabane → maison → villa…).
   Haut de l'écran : 4 jauges (habitants / possibles, clients / places, attrait, recette), chacune s'explique au toucher. */
const MV_UPG={t:'c',c:'h',h:'v',y:'k',o:'i',i:'S',f:'g',w:'b',m:'u'};
function mvBioK(k){return mvBio(...k.split(',').map(Number))}
function mvUpgOf(k,l){const c=(MVS.lots[k]||[])[l],n=c&&MV_UPG[c];if(!n||!MV_OK[n]||!MV_OK[n].has(mvBioK(k)))return null;return{c,n,prix:Math.max(0,MV_ITEM[n][1]-MV_ITEM[c][1]),ok:mvDebloque(n)}}
function mvUpg(k,l){const u=mvUpgOf(k,l);if(!u||!u.ok||MVS.e<u.prix)return;MVS.e-=u.prix;MVS.lots[k][l]=u.n;MVS.cnt[u.n]=(MVS.cnt[u.n]||0)+1;mvRec(k,l);MVlastC=u.n;MVpop=null;
 const H0=MV_HAB[u.c]?MV_HAB[u.c][0]:0,H1=MV_HAB[u.n]?MV_HAB[u.n][0]:0;mvApres(MV_ITEM[u.c][0]+' → '+MV_ITEM[u.n][0]);if(H1>H0)mvAnimTxt(`${MVI.hab}+${H1-H0}`);else mvAnim(u.n)}
function mvAnimTxt(h){const m=document.getElementById('mv'),v=m&&m.querySelector('.mvval');if(!v)return;const d=document.createElement('div');d.className='mvplus';d.innerHTML=h;const r=v.getBoundingClientRect(),R=m.getBoundingClientRect();d.style.left=(r.left-R.left+10)+'px';d.style.top=(r.bottom-R.top+2)+'px';m.appendChild(d);setTimeout(()=>d.remove(),1700)}
window.mvTap=function(t,k){if(!document.getElementById('mv'))return;MVpop=t==='cas'?{t:'cas'}:t==='lot'&&k?{t:'lot',k:k.k,l:k.l}:{t:'ter',k};MVbar=0;MVtab='';mvPanel()};
/* vente : 60 % de la valeur ; interdite si un service perdu ferait baisser la population (ses habitants en ont besoin) */
function mvVente(k,l){const L=MVS.lots[k]||[],c=L[l];if(!c||/\d/.test(c))return{ok:false,why:'casino'};const prix=Math.round(MV_ITEM[c][1]*.6);
 if(MV_SVCOF[c]){const h0=mvStats().hab;L[l]='';const h1=mvStats().hab;L[l]=c;if(h1<h0)return{ok:false,why:MV_SVCOF[c][0],prix}}return{ok:true,prix}}
function mvVendre(k,l){const v=mvVente(k,l);if(!v.ok)return;const L=MVS.lots[k],c=L[l];L[l]='';MVS.e+=v.prix;MVpop=null;MVlastC=c;mvApres(MV_ITEM[c][0]+' vendu(e) : +'+mvFmt(v.prix))}
const MVI_A='<svg class="mvic" viewBox="0 0 16 16" aria-hidden="true"><g fill="none" stroke="#ff7fb8" stroke-width="1.5"><circle cx="8" cy="6.8" r="5"/><path d="M8 1.8v10M3 6.8h10M4.5 3.3l7 7M11.5 3.3l-7 7" stroke-width=".9"/><path d="M5 15l3-8 3 8" stroke-linejoin="round"/></g></svg>';
const MVI_C='<svg class="mvic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#d23c58"/><circle cx="8" cy="8" r="4.3" fill="none" stroke="#fff" stroke-width="1.3" stroke-dasharray="2.2 1.6"/><circle cx="8" cy="8" r="2.4" fill="#fff"/><path d="M8 1v2.2M8 12.8V15M1 8h2.2M12.8 8H15" stroke="#fff" stroke-width="1.6"/></svg>';
function mvInfo(k,ST){const f=x=>x.toLocaleString('fr-FR');
 if(k==='hab')return`<b>${MVI.hab}Habitants : ${f(ST.hab)} / ${f(ST.brut)}</b><p>Tes logements peuvent loger ${f(ST.brut)} personnes (tente +1, maison +4, immeuble +60…). Mais chaque service limite la population séparément :</p>${mvSvcHTML(ST)}<p>${ST.bloq?`Il manque <b>${MV_SVC[ST.bloq].nom.toLowerCase()}</b> : construis ${Object.keys(MV_SVC[ST.bloq].it).filter(c=>mvDebloque(c)).map(c=>MV_ITEM[c][0]).join(' ou ')}.`:'Pour monter : construis des logements, puis les services quand une barre devient rouge.'}</p>`;
 if(k==='cli'){const F=mvFourch(ST);return`<b>${MVI_C}Clients : ${f(F.lo)} à ${f(F.hi)} / ${f(ST.places)} places</b><p>À chaque session de travail finie, environ ${Math.round(MV_VISIT*100)} % des habitants viennent jouer (+${MV_YVIS[0]} par yacht), plus ton attrait. Le nombre varie un peu d'une session à l'autre (±15 %).</p><p>${ST.plein?'Ton casino est souvent <b>plein</b> : des clients repartent.':'Il reste des places : construis des logements ou des attractions.'}</p><button type="button" class="mvgo" data-mvcasopen>Voir le casino</button>`}
 if(k==='att')return`<b>${MVI_A}Attrait : +${ST.att} %</b><p>Les attractions (parasols, phare, grande roue, parc, stade…) et les montgolfières attirent des touristes : chaque point = 1 % de clients en plus.</p>`;
 const F=mvFourch(ST);return`<b>${MVI.coin}Recette : ${mvFmt(F.rlo)} à ${mvFmt(F.rhi)} par session</b><p>Recette = clients × mise moyenne (${mvFmt(Math.round(ST.moy))}), avec un peu de chance (±10 %) et un <b>bonus de régularité</b> : +1,5 % par session déjà faite dans la journée (max +15 %). Les logements riches (villa, gratte-ciel, yachts) misent plus que les tentes.</p><p>Tout ce que gagne le casino compte dans son <b>chiffre d'affaires</b> : sur 7 jours, c'est lui qui permet de l'agrandir.</p><p>Elle est encaissée à chaque session de travail finie, en plus des ${mvFmt(MVGAIN.parcours)} de base.</p>`}
{const p3=mvPanel;mvPanel=function(){const B=MVpop&&(MVpop.t==='lot'||MVpop.t==='info')?MVpop:null;if(B)MVpop=null;p3.apply(this,arguments);const m=document.getElementById('mv');if(!m)return;const ST=mvStats(),f=x=>x.toLocaleString('fr-FR');
 const vv=m.querySelector('.mvval');if(vv){const ph=Math.min(100,ST.brut?ST.hab/ST.brut*100:0),pc=Math.min(100,ST.places?ST.clients/ST.places*100:0);
  vv.innerHTML=`<span class="mvj${ST.bloq?' ko':''}" data-mvinfo="hab">${MVI.hab}${f(ST.hab)}<small>/${f(ST.brut)}</small><u><s style="width:${ph}%"></s></u></span><span class="mvj${ST.plein?' pl':''}" data-mvinfo="cli">${MVI_C}${f(ST.clients)}<small>/${f(ST.places)}</small><u><s style="width:${pc}%"></s></u></span><span class="mvj" data-mvinfo="att">${MVI_A}+${ST.att} %</span><span class="mvj" data-mvinfo="rec">${MVI.coin}${mvFmt(ST.recette)}</span>`}
 if(!B)return;MVpop=B;let pp=m.querySelector('#mvpop');if(!pp){pp=document.createElement('div');pp.id='mvpop';m.appendChild(pp)}const X='<button type="button" class="mvx" data-mvpopx aria-label="Fermer">✕</button>';
 if(B.t==='info'){pp.innerHTML=X+`<div class="mvinfo">${mvInfo(B.k,ST)}</div>`}
 else{const c=(MVS.lots[B.k]||[])[B.l];if(!c||!MV_ITEM[c]){MVpop=null;pp.remove();return}const u=mvUpgOf(B.k,B.l),v=mvVente(B.k,B.l),th=x=>window.MV3D?`<img src="${MV3D.thumb(x)}" alt="">`:'';
  pp.innerHTML=X+`<div class="mvmini">${th(c)}<div><b>${MV_ITEM[c][0]}</b><p>${mvIcones(c)||'Décoration'} <span class="mvval2">· ${mvFmt(MV_ITEM[c][1])}</span></p></div></div>`+
  (u&&u.ok?`<div class="mvup2">→ ${th(u.n)}<span><b>${MV_ITEM[u.n][0]}</b> ${mvIcones(u.n)}</span></div>`:'')+
  `<div class="mvbtn">${v.ok?`<button type="button" class="mvno" data-mvsell>Vendre · ${mvFmt(v.prix)}</button>`:`<button type="button" class="mvno" data-mvsellko="${v.why}">Vendre</button>`}`+
  (u?(u.ok?(MVS.e>=u.prix?`<button type="button" class="mvgo" data-mvupg>Améliorer · ${mvFmt(u.prix)}</button>`:mvBtnManque('Améliorer',u.prix,'améliorer en '+MV_ITEM[u.n][0])):`<button type="button" class="mvgo" data-mvupglk="${mvNivReq(u.n)}" data-q="${MV_ITEM[u.n][0]}" style="opacity:.5">${MVI.lock} Améliorer · ${mvFmt(u.prix)}</button>`):'')+`</div>`}
 m.classList.add('mvbaron')}}
document.addEventListener('click',e=>{if(!e.target.closest('#mv'))return;let q;
 if(q=e.target.closest('[data-mvinfo]')){e.stopPropagation();MVpop={t:'info',k:q.dataset.mvinfo};MVbar=0;MVtab='';mvPanel();return}
 if(e.target.closest('[data-mvupg]')&&MVpop&&MVpop.t==='lot'){e.stopPropagation();mvUpg(MVpop.k,MVpop.l);return}
 if(e.target.closest('[data-mvsell]')&&MVpop&&MVpop.t==='lot'){e.stopPropagation();mvVendre(MVpop.k,MVpop.l);return}
 if(q=e.target.closest('[data-mvsellko]')){e.stopPropagation();const w=q.dataset.mvsellko;mvNote(MV_SVC[w]?'Impossible : tes habitants en ont besoin ('+MV_SVC[w].nom.toLowerCase()+').':'Impossible de vendre.');return}
 if(q=e.target.closest('[data-mvupglk]')){e.stopPropagation();const n=+q.dataset.mvupglk;mvNote('Pour améliorer en '+(q.dataset.q||'ce bâtiment')+', il faut un casino niveau '+n+' ('+MV_ITEM[mvCC(n)][0]+').',typeof MVGO_CAS!=='undefined'?MVGO_CAS:undefined);return}},true);
{const st=document.createElement('style');st.textContent=`#mv .mvval{display:flex!important;flex-wrap:wrap;gap:4px;margin-top:4px;font-size:11px}
#mv .mvj{display:inline-flex;align-items:center;gap:2px;background:rgba(13,22,35,.72);border-radius:9px;padding:2px 7px 4px;position:relative;cursor:pointer;font-weight:700;text-shadow:none;line-height:1.2}#mv .mvj small{opacity:.65;font-weight:600}
#mv .mvj u{position:absolute;left:7px;right:7px;bottom:2px;height:2px;border-radius:1px;background:rgba(255,255,255,.18);overflow:hidden;text-decoration:none}#mv .mvj s{display:block;height:100%;background:#4fc38a}#mv .mvj.ko s{background:#ff7a6a}#mv .mvj.ko{box-shadow:inset 0 0 0 1.5px #ff7a6a}#mv .mvj.pl s{background:#f2b84b}#mv .mvj.pl{box-shadow:inset 0 0 0 1.5px #f2b84b}
#mvpop .mvinfo>b{display:block;font-size:15px;margin-right:36px}#mvpop .mvinfo p{font-size:12.5px;line-height:1.4}#mvpop .mvval2{color:#f2b84b!important;font-weight:700}
#mvpop .mvupg{display:flex;gap:10px;align-items:center;background:#16263a;border-radius:12px;padding:6px;margin-top:8px}#mvpop .mvupg img{width:48px;height:48px;border-radius:10px;background:#24405e}#mvpop .mvupg.lk img{filter:grayscale(1) brightness(.6)}#mvpop .mvupg b{display:block}#mvpop .mvupg p{margin:2px 0 0;font-size:12px}
#mvpop .mvbuy{margin-right:36px}#mvpop .mvmini{display:flex;gap:8px;align-items:center;margin-right:36px}#mvpop .mvmini img{width:44px;height:44px;border-radius:10px;background:#24405e;flex:none}#mvpop .mvmini b{font-size:14px}#mvpop .mvmini p{margin:1px 0 0;font-size:12px;display:flex;gap:4px;align-items:center;flex-wrap:wrap}#mvpop .mvmini p i{font-style:normal}
#mvpop .mvup2{display:flex;align-items:center;gap:6px;margin-top:6px;font-size:12px;color:#9fb2c6}#mvpop .mvup2 img{width:30px;height:30px;border-radius:8px;background:#24405e}#mvpop .mvup2 span{color:#e8f0f8}#mvpop .mvup2 i{font-style:normal;margin-left:3px}
#mvpop .mvbtn .mvno{width:auto;padding:0 12px;font-size:13px}#mvpop .mvbtn .mvgo svg{width:13px;height:13px;vertical-align:-2px}#mvpop{padding:10px 12px}#mvpop .mvlk2 svg{width:13px;height:13px;vertical-align:-2px;margin-right:4px;color:#ff8a7a}`;document.head.appendChild(st)}
/* gain d'une journée (son ask 13:33 : ×10 faux) : 10 sessions × bonus régularité moyen (1 + 1,5 % × 0..9 → 10,675) + objectif du jour (5 sessions) */
function mvJour(m){const x=Math.round(m*15.675);return typeof mvNice==="function"?mvNice(x):x}
/* ===== CASINO RÉALISTE (son ask 2026-12-14 03:16, réglé 03:22) : affluence ±15 % par session ; chance de la soirée ×0,9 à ×1,1
   + BONUS RÉGULARITÉ +1,5 % par session déjà faite aujourd'hui (max +15 %). Agrandissement = chiffre d'affaires des 7 DERNIERS JOURS ≥ seuil, + le prix. ===== */
const MV_VAR=.09,MV_LUCK=.07; /* son ask 16/12 08:39 : fourchette un peu plus large (avant .06/.04) */
function mvSeuilCA(n){return MV_CAS[n]?MV_CAS[n][0]*120*35:Infinity}
function mvReg(){try{return Math.min(10,pcJour())*.015}catch(e){return 0}}
function mvCA7(){const t0=Date.now()-7*864e5;MVS.cah=(MVS.cah||[]).filter(x=>x.t>=t0);return MVS.cah.reduce((a,x)=>a+x.r,0)}
function mvFourch(ST){const lo=Math.min(ST.places,Math.round(ST.pot*(1-MV_VAR))),hi=Math.min(ST.places,Math.round(ST.pot*(1+MV_VAR))),b=1+mvReg();return{lo,hi,b,rlo:Math.round(lo*ST.moy*(1-MV_LUCK)*b),rhi:Math.round(hi*ST.moy*(1+MV_LUCK)*b),moy:Math.round((lo+hi)/2*ST.moy*b)}}
function mvTirage(){const ST=mvStats(),d=Math.round(ST.pot*(1-MV_VAR+Math.random()*2*MV_VAR)),c=Math.min(ST.places,d),b=1+mvReg(),r=Math.round(c*ST.moy*(1-MV_LUCK+Math.random()*2*MV_LUCK)*b);
 mvCA7();MVS.cah.push({t:Date.now(),r});MVS.ca=(MVS.ca||0)+r;MVS.last={c,r,d,b,t:Date.now()};return r}
mvCasPeut=function(){const n=mvCasN()||1,m=n+1;if(!MV_CAS[m])return false;return mvCA7()>=mvSeuilCA(n)&&MVS.e>=MV_ITEM[mvCC(m)][1]};
mvCasUp=function(){const n=mvCasN()||1,m=n+1;if(!MV_CAS[m])return;const pr=MV_ITEM[mvCC(m)][1],s=mvSeuilCA(n),ca=mvCA7();
 if(ca<s){mvNote('Il faut '+mvFmt(s)+' de chiffre d\'affaires sur 7 jours (tu en es à '+mvFmt(ca)+').');return}if(MVS.e<pr){mvNote('Il te manque '+mvFmt(pr-MVS.e)+'.');return}
 const k=mvCasK(),L=MVS.lots[k];let rb=0;MVS.e-=pr;if(m>=4){L.forEach(c=>{if(c&&!/\d/.test(c))rb+=MV_ITEM[c][1]});L.fill('')}else L.forEach((c,l)=>{if(/\d/.test(c||''))L[l]=''});L[4]=mvCC(m);MVS.e+=rb;
 MVS.cnt[mvCC(m)]=1;mvRec(k,m>=4?-1:4);MVlastC=mvCC(m);MVpop=null;mvApres(MV_ITEM[mvCC(m)][0]+' ouvert !'+(rb?' (bâtiments remboursés : '+mvFmt(rb)+')':''))};
{const p4=mvPanel;mvPanel=function(){const B=MVpop&&MVpop.t==='cas'?MVpop:null;if(B)MVpop=null;p4.apply(this,arguments);const m=document.getElementById('mv');if(!m)return;const ST=mvStats(),F=mvFourch(ST),f=x=>x.toLocaleString('fr-FR');
 const ch=m.querySelector('.mvval [data-mvinfo="cli"]');if(ch)ch.innerHTML=`${MVI_C}${F.lo===F.hi?f(F.lo):f(F.lo)+'–'+f(F.hi)}<small>/${f(ST.places)}</small><u><s style="width:${Math.min(100,ST.places?(F.lo+F.hi)/2/ST.places*100:0)}%"></s></u>`;
 const rc=m.querySelector('.mvval [data-mvinfo="rec"]');if(rc)rc.innerHTML=`${MVI.coin}≈ ${mvFmt(F.moy)}`;
 if(!B)return;MVpop=B;let pp=m.querySelector('#mvpop');if(!pp){pp=document.createElement('div');pp.id='mvpop';m.appendChild(pp)}const n=ST.n,mm=n+1,nx=MV_CAS[mm],th=x=>window.MV3D?`<img src="${MV3D.thumb(x)}" alt="">`:'',s=mvSeuilCA(n),ca=mvCA7(),pr=nx?MV_ITEM[mvCC(mm)][1]:0,okC=ca>=s,ok=okC&&MVS.e>=pr,L=MVS.last;
 pp.innerHTML=`<button type="button" class="mvx" data-mvpopx aria-label="Fermer">✕</button><div class="mvmini">${th(mvCC(n))}<div><small>Niveau ${n} / 10</small><b>${MV_ITEM[mvCC(n)][0]}</b></div></div>
 <div class="mvcard"><p>Recette par session : <b>${mvFmt(MVGAIN.parcours+F.rlo)} à ${mvFmt(MVGAIN.parcours+F.rhi)}</b></p><p>Par jour : <b>≈ ${mvFmt(mvJour(F.moy))}</b></p><p class="mvdim">10 sessions avec les bonus (régularité et objectif du jour). En plus, en jeu libre : <b>+${mvFmt(MVGAIN.serie)}</b> par série de 10 bonnes réponses.</p>${L?`<p class="mvdim">Dernière session : ${mvFmt(L.r)}</p>`:''}${ST.plein?`<p class="mvdim">Ton casino est plein : agrandis-le pour gagner plus.</p>`:''}</div>`+
 (nx?`<div class="mvupg">${th(mvCC(mm))}<div style="flex:1"><small>Agrandir en</small><b>${MV_ITEM[mvCC(mm)][0]}</b><div class="mvcag"><u><s style="width:${Math.min(100,MVS.e/pr*100)}%"></s></u><span>Ton argent : ${mvFmt(MVS.e)} / ${mvFmt(pr)}${MVS.e>=pr?' ✓':''}</span></div></div></div>
 ${!okC?`<button type="button" class="mvgo" disabled>Encore ${mvFmt(s-ca)} sur 7 jours</button>`:ok?`<button type="button" class="mvgo" data-mvcas>Agrandir · ${mvFmt(pr)}</button>`:mvBtnManque('Agrandir',pr,'agrandir le casino')}`:'<p class="mvtip">Niveau maximum. Bravo !</p>');m.classList.add('mvbaron')}}
{const st=document.createElement('style');st.textContent=`#mvpop .mvcard{background:#16263a;border-radius:10px;padding:6px 9px;margin-top:8px}#mvpop .mvcard p{margin:2px 0;font-size:12.5px}#mvpop .mvdim{color:#9fb2c6!important;font-size:11.5px!important}#mvpop .mvdim b{color:#8fffb0}#mvpop .mvmini small{display:block;color:#9fb2c6;font-size:11px}
#mvpop .mvcag{margin-top:4px}#mvpop .mvcag u{display:block;height:6px;border-radius:3px;background:#24405e;overflow:hidden;text-decoration:none}#mvpop .mvcag s{display:block;height:100%;background:#f2b84b}#mvpop .mvcag span{display:block;font-size:11px;color:#cfe0f0;margin-top:2px}`;document.head.appendChild(st)}
/* reprise unique : recette du casino des 7 derniers jours (historique) */
if(!MVS.cav2){const t0=Date.now()-7*864e5;MVS.cah=MVS.cah||[];for(const x of MVS.h||[]){const m=/recette du casino ([\d\s  ]+)/.exec(x.why||'');if(m&&x.t>=t0)MVS.cah.push({t:x.t,r:+m[1].replace(/\D/g,'')})}MVS.cav2=1;try{mvSave()}catch(e){}}
/* LISIBILITÉ (son ask 2026-12-14 03:24) : argent étiqueté, valeur de l'île sous le titre (= le score de l'île), richesse des habitants dans les fiches */
{const p5=mvPanel;mvPanel=function(){p5.apply(this,arguments);const m=document.getElementById('mv');if(!m)return;const so=m.querySelector('.mvsolde');if(so)so.innerHTML=`<small>Argent</small>${mvFmt(MVS.e)}`;
 const t=m.querySelector('.mvtop b');if(t&&t.firstChild&&t.firstChild.nodeType===3){t.firstChild.textContent='Mon casino ';let w=t.querySelector('.mvile');if(!w){w=document.createElement('em');w.className='mvile';t.insertBefore(w,t.querySelector('.mvval'))}w.textContent='Île : '+mvFmt(mvValeur())}}}
function mvRichesse(ST){const m=Math.round(ST.moy||0);return m>=400?'très riches':m>=200?'riches':m>=90?'aisés':'modestes'}
{const i1=mvInfo;mvInfo=function(k,ST){let h=i1(k,ST);if(k==='hab'||k==='rec')h+=`<p class="mvrich">Richesse des habitants : <b>${mvRichesse(ST)}</b> (mise moyenne ${mvFmt(Math.round(ST.moy||0))} par client). Tente 20 €, maison 100 €, villa 600 €, gratte-ciel 400 €, yacht 3 000 €.</p>`;return h}}
{const st=document.createElement('style');st.textContent=`#mv .mvsolde{display:flex;flex-direction:column;align-items:flex-end;line-height:1.05;padding:3px 10px!important}#mv .mvsolde small{font-size:9.5px;font-weight:600;color:#cfe0f0;letter-spacing:.3px}
#mv .mvile{display:inline-block;font-style:normal;font-size:11px;font-weight:700;color:#f2b84b;margin-left:4px;vertical-align:2px}#mvpop .mvrich{color:#cfe0f0}`;document.head.appendChild(st)}
/* ===== SIMPLIFICATION (son ask 2026-12-14 03:31) =====
   1) Valeur de l'île = seulement ce qui est construit (pas les terrains).
   2) Plus de services à jauges : 4 ÉTAPES simples. Pour dépasser N habitants, il faut AU MOINS 1 bâtiment précis. Une éolienne est offerte au départ.
   3) Tous les bâtiments logiques sont constructibles partout (campagne comprise) ; seuls les spéciaux gardent leur terrain (eau, montagne, désert, volcan).
   4) Messages « il faut d'abord… » avec un bouton pour y aller. 5) Jauges du haut sur une ligne. ===== */
mvValeur=function(){let v=0;for(const k in MVS.lots)MVS.lots[k].forEach(c=>{if(c&&MV_ITEM[c])v+=MV_ITEM[c][1]});return v+(MVS.ya||0)*MV_ITEM.Y[1]+(MVS.ba||0)*MV_ITEM.G[1]};
MV_ITEM.z=['Panneaux solaires',600000];MV_LAD.push('z');{const i=MV_LAD.indexOf('g');if(i>=0)MV_LAD.splice(i,1)}MV_LAD.sort((a,b)=>MV_ITEM[a][1]-MV_ITEM[b][1]||a.localeCompare(b));
MV_HAB.f=[4,60];MV_ATT.m=3;MV_ATT.b=2;delete MV_UPG.f;
{const LAND='VPFCBHLMDKNAIEJG',SP={e:'BAHL',L:'BHA',W:'NGM',X:'DE',x:'DE',U:'I',a:'FJ',O:'MNG',p:'BAHL'};for(const c of MV_LAD){if('YG'.includes(c))continue;MV_OK[c]=new Set(SP[c]||LAND)}}
mvLad=function(){return MV_LAD.slice()};
mvDebloque=function(c){if((MVS.cnt[c]||0)>0)return true;return(mvCasN()||1)>=mvNivReq(c)};
const MV_ETAP=[[100,'f','de nourriture : il faut une ferme'],[300,'z','d\'électricité : il faut des panneaux solaires'],[1500,'u','d\'emplois : il faut une usine'],[6000,'q','de plus d\'électricité : il faut une centrale']];
function mvEtape(brut,cnt){for(const [n,c,t] of MV_ETAP){if(brut<=n)break;if((cnt[c]||0)>0||(MVS.etok||[]).includes(c))continue;return{n,c,t}}return null}
mvStats=function(){let hab=0,mise=0,att=0;const cnt=mvCnt();for(const c in cnt){const H=MV_HAB[c];if(H){hab+=H[0]*cnt[c];mise+=H[0]*H[1]*cnt[c]}if(MV_ATT[c])att+=MV_ATT[c]*cnt[c]}
 if(!MVS.etv){MVS.etok=MV_ETAP.filter(([n,c])=>hab>n&&!(cnt[c]>0)).map(x=>x[1]);MVS.etv=1;try{mvSave()}catch(e){}}
 const et=mvEtape(hab,cnt),eff=et?Math.min(hab,et.n):hab,mo=hab?mise/hab:0,ya=MVS.ya||0;att+=Math.min(20,MVS.ba||0)*MV_GATT;
 const base=eff*MV_VISIT+ya*MV_YVIS[0],pot=Math.round(base*(1+att/100)),moy=base?(eff*mo*MV_VISIT+ya*MV_YVIS[0]*MV_YVIS[1])/base:0;
 const n=mvCasN()||1,places=MV_CAS[n][0],clients=Math.min(places,pot),recette=Math.round(clients*moy);return{hab:eff,brut:hab,et,bloq:et&&et.c,att,pot,moy,places,clients,recette,plein:pot>places,n}};
// éolienne offerte au départ (une seule fois)
function mvEolGift(){if(MVS.eolv||!MVS.own.length)return;try{if(!Object.values(MVS.lots).some(L=>L.includes('w'))){const p=mvPlaces('w',false)[0];if(!p)return;mvPoser('w',p);MVS.cnt.w=(MVS.cnt.w||0)+1;MVS.ver=(MVS.ver||0)+1;MVS.v=mvValeur()}}catch(e){return}MVS.eolv=1;mvSave();try{window.MV3D&&MV3D.refresh(true)}catch(e){}}
mvIcones=function(c){const H=MV_HAB[c]?MV_HAB[c][0]:c==='Y'?MV_YVIS[0]:0,A=MV_ATT[c]||(c==='G'?MV_GATT:0),E=MV_ETAP.find(x=>x[1]===c);return(H?`<i>${MVI.hab}+${H}</i>`:'')+(A?`<i>${MVI_A}+${A} %</i>`:'')+(E&&!H?`<i>${f0(E[0])}+ hab.</i>`:'')+(c==='w'?'<i>électricité</i>':'')};
function f0(x){return x.toLocaleString('fr-FR')}
mvEffet=function(c){const H=MV_HAB[c]?MV_HAB[c][0]:c==='Y'?MV_YVIS[0]:0,A=MV_ATT[c]||(c==='G'?MV_GATT:0),E=MV_ETAP.find(x=>x[1]===c);
 return[H?`${MVI.hab}<b>+${H}</b> habitant${H>1?'s':''} sur l'île${c==='Y'?' (riches)':''}`:'',A?`${MVI_A}<b>+${A} %</b> de clients au casino`:'',E?`Nécessaire pour dépasser <b>${f0(E[0])}</b> habitants`:'',c==='w'?'Électricité du village':''].filter(Boolean).join('<br>')||'Décoration'};
mvVente=function(k,l){const L=MVS.lots[k]||[],c=L[l];if(!c||/\d/.test(c))return{ok:false,why:'casino'};const prix=Math.round(MV_ITEM[c][1]*.6);const E=MV_ETAP.find(x=>x[1]===c);
 if(E){const cnt=mvCnt();if((cnt[c]||0)<=1&&!(MVS.etok||[]).includes(c)&&mvStats().brut>E[0])return{ok:false,why:'etape',prix}}return{ok:true,prix}};
mvAnim=function(c){const H=MV_HAB[c]?MV_HAB[c][0]:c==='Y'?MV_YVIS[0]:0,A=MV_ATT[c]||(c==='G'?MV_GATT:0);if(H)mvAnimTxt(`${MVI.hab}+${H}`);else if(A)mvAnimTxt(`${MVI_A}+${A} %`)};
// notes avec bouton « Voir »
var MVgo=null;mvNote=function(t,go){const m=document.getElementById('mv');if(!m)return;let d=m.querySelector('.mvnote');if(!d){d=document.createElement('div');d.className='mvnote';m.appendChild(d)}MVgo=go||null;
 d.innerHTML='<span></span>'+(go?`<button type="button" data-mvgo>${go.l}</button>`:'');d.querySelector('span').textContent=t;d.classList.toggle('btn',!!go);d.classList.remove('vu');void d.offsetWidth;d.classList.add('vu');clearTimeout(mvNote.t);mvNote.t=setTimeout(()=>d.remove(),go?4500:2600)};
const MVGO_CAS={l:'Voir le casino',fn:()=>{MVpop={t:'cas'};MVbar=0;mvPanel()}},mvGoBuy=c=>({l:'Voir',fn:()=>{MVpop={t:'buy',c};MVbar=0;mvPanel()}});
document.addEventListener('click',e=>{if(!e.target.closest('#mv'))return;let q;
 if(e.target.closest('[data-mvgo]')){e.stopPropagation();document.querySelector('#mv .mvnote')?.remove();if(MVgo)MVgo.fn();return}
 if(q=e.target.closest('[data-mvlk]')){const c=q.dataset.mvlk,n=mvNivReq(c);mvNote(MV_ITEM[c][0]+' : bâtiment de luxe. Il faut un casino niveau '+n+' ('+MV_ITEM[mvCC(n)][0]+') pour attirer une clientèle assez riche.',MVGO_CAS);return}
 if(q=e.target.closest('[data-mvupglk]')){const n=+q.dataset.mvupglk;mvNote('Casino niveau '+n+' ('+MV_ITEM[mvCC(n)][0]+') nécessaire.',MVGO_CAS);return}
 if(q=e.target.closest('[data-mvsellko]')){mvNote(q.dataset.mvsellko==='etape'?'Impossible : ta ville en a besoin pour garder ses habitants.':'Impossible de vendre.');return}},true);
// infos : habitants (étapes au lieu des jauges de services)
{const i2=mvInfo;mvInfo=function(k,ST){if(k!=='hab')return i2(k,ST);const et=ST.et;return`<b>${MVI.hab}Habitants : ${f0(ST.hab)}${ST.brut>ST.hab?' / '+f0(ST.brut):''}</b><p>Les logements donnent des habitants (tente +1, maison +4, immeuble +60…).</p>`+
 (et?`<p class="mvko">Ta ville est bloquée à <b>${f0(et.n)}</b> habitants : elle manque ${et.t}.</p><button type="button" class="mvgo" data-mvgobuy="${et.c}">Voir : ${MV_ITEM[et.c][0]}</button>`:`<p>Étapes : ${MV_ETAP.map(([n,c])=>`${f0(n)} hab. → ${MV_ITEM[c][0].toLowerCase()}${(mvCnt()[c]||0)>0||(MVS.etok||[]).includes(c)?' ✓':''}`).join(' · ')}</p>`)+
 `<p class="mvrich">Richesse des habitants : <b>${mvRichesse(ST)}</b> (mise moyenne ${mvFmt(Math.round(ST.moy||0))} par client).</p>`}}
document.addEventListener('click',e=>{const q=e.target.closest('#mv [data-mvgobuy]');if(!q)return;e.stopPropagation();MVpop={t:'buy',c:q.dataset.mvgobuy};MVbar=0;mvPanel()},true);
// jauges du haut : une seule ligne, sous le titre
function mvK(x){x=Math.round(x||0);return x<1000?x+' €':x<1e6?(x/1e3).toFixed(x<1e4?1:0).replace('.',',')+' k€':(x/1e6).toFixed(x<1e7?1:0).replace('.',',')+' M€'}
{const p6=mvPanel;mvPanel=function(){p6.apply(this,arguments);const m=document.getElementById('mv');if(!m)return;mvEolGift();const ST=mvStats(),F=mvFourch(ST);let hd=m.querySelector('#mvhud');if(!hd){hd=document.createElement('div');hd.id='mvhud';m.appendChild(hd)}
 const ph=ST.et?100:Math.min(100,ST.hab/Math.max(1,(MV_ETAP.find(x=>ST.brut<=x[0])||[ST.brut*1.5])[0])*100),pc=Math.min(100,ST.places?(F.lo+F.hi)/2/ST.places*100:0);
 const h=`<span class="mvj${ST.et?' ko':''}" data-mvinfo="hab">${MVI.hab}<em>${f0(ST.hab)}</em><u><s style="width:${ph}%"></s></u></span><span class="mvj${ST.plein?' pl':''}" data-mvinfo="cli">${MVI_C}<em>${F.lo===F.hi?f0(F.lo):f0(F.lo)+'–'+f0(F.hi)}<small>/${f0(ST.places)}</small></em><u><s style="width:${pc}%"></s></u></span><span class="mvj" data-mvinfo="att">${MVI_A}<em>+${ST.att} %</em></span><span class="mvj" data-mvinfo="rec">${MVI.coin}<em>≈${mvK(F.moy+MVGAIN.parcours)}</em></span>`;
 if(hd.dataset.h!==h){hd.innerHTML=h;hd.dataset.h=h}}}
Object.assign(window,{});
{const st=document.createElement('style');st.textContent=`#mv .mvval{display:none!important}
#mvhud{position:absolute;top:calc(env(safe-area-inset-top) + 52px);left:10px;right:58px;z-index:4;display:flex;gap:5px;flex-wrap:nowrap}
#mvhud .mvj{flex:1 1 0;min-width:0;justify-content:center;display:flex;align-items:center;gap:3px;background:rgba(13,22,35,.78);border-radius:11px;padding:4px 6px 6px;position:relative;cursor:pointer;color:#fff;font:700 12px system-ui;white-space:nowrap}
#mvhud .mvj em{font-style:normal;overflow:hidden;text-overflow:ellipsis}#mvhud .mvj small{opacity:.6;font-weight:600;font-size:10.5px}#mvhud .mvic{width:14px;height:14px;flex:none;margin:0}
#mvhud .mvj u{position:absolute;left:8px;right:8px;bottom:2px;height:2px;border-radius:1px;background:rgba(255,255,255,.18);overflow:hidden;text-decoration:none}#mvhud .mvj s{display:block;height:100%;background:#4fc38a}
#mvhud .mvj.ko{box-shadow:inset 0 0 0 1.5px #ff7a6a}#mvhud .mvj.ko s{background:#ff7a6a}#mvhud .mvj.pl{box-shadow:inset 0 0 0 1.5px #f2b84b}#mvhud .mvj.pl s{background:#f2b84b}
#mv .mvnote.btn{pointer-events:auto;display:flex;align-items:center;gap:8px;background:rgba(13,22,35,.82)}#mv .mvnote button{border:0;border-radius:9px;background:#f2b84b;color:#0d1623;font:800 12px system-ui;padding:5px 10px;white-space:nowrap}#mv .mvnote.btn.vu{animation:mvnote2 4.5s ease forwards}@keyframes mvnote2{0%{opacity:0}6%,88%{opacity:1}100%{opacity:0}}
#mvpop .mvko{color:#ff9d8f!important}`;document.head.appendChild(st)}
/* terrains achetables : seulement les 4 voisins collés (haut, bas, gauche, droite), pas en diagonale (son ask 2026-12-14 03:32) */
mvAchetables=function(){const own=new Set(MVS.own),o=[];for(const k of own){const [i,j]=k.split(',').map(Number);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const kk=(i+a)+','+(j+b);if(own.has(kk)||o.some(x=>x.k===kk))continue;if(i+a<0||j+b<0||i+a>=MV_N||j+b>=MV_N)continue;const bb=mvBio(i+a,j+b);if(bb==='~')continue;const prix=mvPrixTer(kk);o.push({k:kk,b:bb,nom:MV_BIO[bb][0],prix,ok:MVS.e>=prix})}}o.sort((a,b)=>a.prix-b.prix);if(!MVS.cadeau&&o.length){o[0].prix=0;o[0].ok=true;o[0].nom+=' (offert)'}return o};
/* ===== BOUTIQUE PAR CATÉGORIES + ATTRACTIONS POKER (son ask 2026-12-14 03:35) : 3 icônes intégrées à gauche de la barre ; plus de barre de progression sur le bouton ===== */
Object.assign(MV_ITEM,{r:['Jardin fleuri',150000],l:['Fontaine',400000],s:['Statue du joueur',1200000],j:['Jeton géant',3000000],d:['As de pique géant',8000000]});
Object.assign(MV_ATT,{r:1,l:2,s:4,j:6,d:10});
{const LAND='VPFCBHLMDKNAIEJG';for(const c of 'rlsjd'){MV_LAD.push(c);MV_OK[c]=new Set(LAND)}MV_LAD.sort((a,b)=>MV_ITEM[a][1]-MV_ITEM[b][1]||a.localeCompare(b))}
const MV_CATS=[['hab','Logements','tcyhkaveoiS','<svg viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="currentColor"/></svg>'],
 ['att','Attractions','prlxsLjndRZOQWXTUJYG','<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="currentColor"/></svg>'],
 ['inf','Équipements','fwzmubqg','<svg viewBox="0 0 24 24"><path d="M13.5 2 5 13.5h6L10 22l8.5-11.5h-6z" fill="currentColor"/></svg>']];
var MVcat=localStorage.getItem('quizpoker.mvcat')||'hab';
function mvCatOf(c){const x=MV_CATS.find(k=>k[2].includes(c));return x?x[0]:'att'}
mvStripHTML=function(th){const L=mvLad().filter(c=>!mvFait(c)&&mvCatOf(c)===MVcat);const ouv=L.filter(c=>mvDebloque(c)),lk=L.find(c=>!mvDebloque(c)),list=L;
 const tabs=`<div class="mvcats">${MV_CATS.map(([k,n,,ic])=>`<button type="button" class="${k===MVcat?'on':''}" data-mvcat="${k}" aria-label="${n}" title="${n}">${ic}</button>`).join('')}</div>`;
 return tabs+list.map(c=>{const [nm,pr]=MV_ITEM[c],l=!mvDebloque(c),ok=!l&&MVS.e>=pr,n=mvCnt()[c]||0;
  return `<div class="mvsc2 ${ok?'ok':''} ${l?'lk':''} ${!l&&!ok?'cher':''}" ${l?`data-mvlk="${c}"`:`data-mvask="${c}"`}><div class="im">${th(c)}${l?`<i class="cad">${MVI.lock}</i>`:''}</div><b>${nm}</b><span>${mvFmt(pr)}</span><em>${l?'':mvIcones(c)}</em>${n?`<small>×${n}</small>`:''}</div>`}).join('')};
document.addEventListener('click',e=>{const q=e.target.closest('#mv [data-mvcat]');if(!q)return;e.stopPropagation();MVcat=q.dataset.mvcat;try{localStorage.setItem('quizpoker.mvcat',MVcat)}catch(x){}const st=document.getElementById('mvstrip');if(st)st.scrollLeft=0;mvPanel()},true);
{const p7=mvPanel;mvPanel=function(){p7.apply(this,arguments);const sx=document.getElementById('mvstrip');if(sx&&!sx.dataset.z){sx.dataset.z=1;sx.scrollLeft=0}const nx=document.getElementById('mvnx');if(nx){nx.style.setProperty('--p','0%');const cb=mvLad().find(c=>mvDebloque(c)&&!(MVS.cnt[c]>0)&&!mvFait(c)&&mvCatOf(c)!=='x'),h=MVbar?'<span class="mvrg" data-me="1"><i class="mvxx">✕</i></span>':cb&&window.MV3D?`<span class="mvrg" data-me="1"><img src="${MV3D.thumb(cb)}" alt=""></span>`:'<span class="mvrg" data-me="1"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M3 21h18M5 21V10l7-5 7 5v11" fill="none" stroke="#0d1623" stroke-width="2.2" stroke-linejoin="round"/><path d="M10 21v-5h4v5" fill="none" stroke="#0d1623" stroke-width="2.2"/><path d="M16 3v4" stroke="#0d1623" stroke-width="2.2" stroke-linecap="round"/></svg></span>';if(nx.dataset.h!==h||!nx.querySelector('[data-me]')){nx.innerHTML=h;nx.dataset.h=h}}}}
{const st=document.createElement('style');st.textContent=`#mv .mvrg{background:#f2b84b!important}#mv .mvrg i{color:#0d1623;font-style:normal;font-weight:800}#mv .mvrg i.mvxx{background:transparent!important;font-size:24px;color:#0d1623}
#mvstrip{scroll-padding-left:46px}#mvstrip .mvcats{scroll-snap-align:none;position:sticky;left:-4px;z-index:2;flex:0 0 38px;display:flex;flex-direction:column;justify-content:center;gap:5px;padding-right:2px;background:linear-gradient(90deg,rgba(13,22,35,.95) 80%,rgba(13,22,35,0))}
#mvstrip .mvcats button{width:34px;height:34px;border:0;border-radius:50%;background:#24405e;color:#9fb2c6;display:grid;place-items:center;padding:0}#mvstrip .mvcats button svg{width:18px;height:18px}#mvstrip .mvcats button.on{background:#f2b84b;color:#0d1623}`;document.head.appendChild(st)}
/* ===== LUXE + DÉPLACER/PIVOTER + LIMITES (son ask 2026-12-14 03:40) ===== */
Object.assign(MV_ITEM,{D:['Restaurant gastronomique',2000000],M:['Manoir',3000000],F:['Club de plage',6000000],P:['Résidence de luxe',12000000],E:['Golf',15000000],H:['Hôtel de luxe',20000000],I:['Héliport',30000000],B:['Marina',40000000]});
Object.assign(MV_HAB,{M:[6,1500],P:[80,900],H:[50,1200]});
Object.assign(MV_ATT,{D:4,F:5,E:8,H:5,I:10,B:12});
{const LAND='VPFCBHLMDKNAIEJG';for(const c of 'DMFPEHIB'){if(!MV_LAD.includes(c))MV_LAD.push(c);MV_OK[c]=new Set('FB'.includes(c)?'BAHL':LAND)}MV_LAD.sort((a,b)=>MV_ITEM[a][1]-MV_ITEM[b][1]||a.localeCompare(b))}
MV_CATS[0][2]+='MP';MV_CATS[1][2]+='DFEHIB';
MV_UPG.v='M';
/* limites : au-delà, ça n'apporte plus rien */
const MV_MAX={f:12,w:6,z:6,g:6,u:8,b:6,q:3,m:12,E:1,I:1,B:2,s:3,j:3,d:2,l:6};
{const f0=mvFait;mvFait=function(c){return f0(c)||(MV_MAX[c]!=null&&(mvCnt()[c]||0)>=MV_MAX[c])}}
{const s0=mvStripHTML;mvStripHTML=function(th){let h=s0(th);const cnt=mvCnt();for(const c in MV_MAX){if((cnt[c]||0)>=MV_MAX[c]&&mvCatOf(c)===MVcat)h+=`<div class="mvsc2 max"><div class="im">${th(c)}</div><b>${MV_ITEM[c][0]}</b>${MV_MAX[c]===1?'<span>Construit</span><em></em>':`<span>Maximum</span><em>${cnt[c]} / ${MV_MAX[c]}</em>`}</div>`}return h}}
/* pivoter / déplacer un bâtiment acheté */
function mvRotK(k,l){return k+'|'+l}
function mvPivoter(k,l){const L=MVS.lots[k]||[];if(L.some(x=>x&&MV_GROS.includes(x)))l=L.findIndex(x=>x&&MV_GROS.includes(x));MVS.rot=MVS.rot||{};const r=mvRotK(k,l);MVS.rot[r]=((MVS.rot[r]||0)+1)%4;MVS.ver=(MVS.ver||0)+1;mvSave();try{MV3D.refresh(true)}catch(e){}mvPanel()}
function mvDeplacer(k,l){const L=MVS.lots[k]||[],c=L[l];if(!c||/\d/.test(c))return;const T=mvPlaces(c,false).filter(p=>!(p.k===k&&(p.l===l||p.l<0)));if(!T.length){mvMsg('Aucun emplacement libre. Achète un terrain.');return}
 MVpop=null;MVbar=0;MVtab='';mvPanel();const m=document.getElementById('mv');let bn=m.querySelector('.mvpinb');if(!bn){bn=document.createElement('div');bn.className='mvpinb';m.appendChild(bn)}
 bn.innerHTML=`Touche le nouvel emplacement de <b>${MV_ITEM[c][0]}</b>.<button type="button" data-mvpinx>Annuler</button>`;
 MV3D.pick(T,p=>{bn.remove();const L2=MVS.lots[p.k]||(MVS.lots[p.k]=new Array(9).fill(''));MVS.rot=MVS.rot||{};const r0=MVS.rot[mvRotK(k,l)]||0;delete MVS.rot[mvRotK(k,l)];
  if(MV_GROS.includes(c)){L.fill('');L2.fill('');L2[4]=c;MVS.rot[mvRotK(p.k,4)]=r0;mvRec(p.k,-1)}else{L[l]='';L2[p.l]=c;MVS.rot[mvRotK(p.k,p.l)]=r0;mvRec(p.k,p.l)}MVlastC=c;mvApres(MV_ITEM[c][0]+' déplacé(e)')})}
{const v0=mvVendre;mvVendre=function(k,l){if(MVS.rot)delete MVS.rot[mvRotK(k,l)];return v0(k,l)}}
{const IR='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 ID='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const p8=mvPanel;mvPanel=function(){const B=MVpop&&MVpop.t==='lot'?{k:MVpop.k,l:MVpop.l}:null;p8.apply(this,arguments);if(!B)return;const pp=document.querySelector('#mv #mvpop');if(!pp||pp.querySelector('.mvmv'))return;const bt=pp.querySelector('.mvbtn');if(!bt)return;
  const d=document.createElement('div');d.className='mvbtn mvmv';d.innerHTML=`<button type="button" class="mvno" data-mvrot>${IR} Pivoter</button><button type="button" class="mvno" data-mvdep>${ID} Déplacer</button>`;bt.before(d)}}
document.addEventListener('click',e=>{if(!e.target.closest('#mv'))return;
 if(e.target.closest('[data-mvrot]')&&MVpop&&MVpop.t==='lot'){e.stopPropagation();mvPivoter(MVpop.k,MVpop.l);return}
 if(e.target.closest('[data-mvdep]')&&MVpop&&MVpop.t==='lot'){e.stopPropagation();mvDeplacer(MVpop.k,MVpop.l);return}},true);
{const st=document.createElement('style');st.textContent=`#mvstrip .mvsc2.ok{border-color:transparent}#mvstrip .mvsc2.max{opacity:.45}#mvstrip .mvsc2.max span{color:#9fb2c6}
#mvpop .mvmv{margin-top:8px}#mvpop .mvmv button{display:inline-flex;align-items:center;justify-content:center;gap:6px}#mvpop .mvmv svg{flex:none}`;document.head.appendChild(st)}
/* ===== MISE MOYENNE + ATTRAIT + HÔTELS (son ask 2026-12-14 03:48) : icône jeton pour la mise, hôtels = clients directs très rentables, l'attrait fait aussi miser plus ===== */
const MVI_M='<svg class="mvic" viewBox="0 0 16 16" aria-hidden="true"><ellipse cx="8" cy="12" rx="6" ry="2.4" fill="#2f9e6a"/><rect x="2" y="9.6" width="12" height="2.4" fill="#2f9e6a"/><ellipse cx="8" cy="9.6" rx="6" ry="2.4" fill="#4fc38a"/><rect x="2" y="6.4" width="12" height="3.2" fill="#2f9e6a"/><ellipse cx="8" cy="6.4" rx="6" ry="2.4" fill="#6fdca6"/><rect x="2" y="3.6" width="12" height="2.8" fill="#2f9e6a"/><ellipse cx="8" cy="3.6" rx="6" ry="2.4" fill="#8ef0be" stroke="#2f9e6a" stroke-width=".6"/></svg>';
const MV_HOT={H:[60,1500]};delete MV_HAB.H;
mvStats=(function(s0){return function(){const ST=s0.apply(this,arguments),cnt=mvCnt();let hc=0,hm=0;for(const c in MV_HOT){const n=cnt[c]||0;hc+=MV_HOT[c][0]*n;hm+=MV_HOT[c][0]*MV_HOT[c][1]*n}
 const base=ST.att>-100?ST.pot/(1+ST.att/100):ST.pot,b2=base+hc,moy0=b2?(base*ST.moy+hm)/b2:0,moy=moy0*(1+ST.att/100),pot=Math.round(b2),clients=Math.min(ST.places,pot);
 return Object.assign(ST,{pot,moy,moy0,clients,recette:Math.round(clients*moy),plein:pot>ST.places,hotel:hc})}})(mvStats);
mvIcones=(function(i0){return function(c){const H=MV_HAB[c],T=MV_HOT[c];let h=i0(c);if(H||T)h+=`<i>${MVI_M}${mvK((H||T)[1])}</i>`;return h}})(mvIcones);
mvInfo=(function(i0){return function(k,ST){const f=x=>x.toLocaleString('fr-FR');
 if(k==='mise')return`<b>${MVI_M}Mise moyenne : ${mvFmt(Math.round(ST.moy))}</b><p>Ce que dépense en moyenne chaque joueur de ton île au casino. Chaque logement a sa mise : tente 20 €, maison 100 €, villa 600 €, manoir 1 500 €. Hôtels : 1 500 €.</p><p>Elle monte avec l'attrait (+${ST.att} %) et le niveau du casino.</p>`;
 if(k==='att')return`<b>${MVI_A}Attrait : +${ST.att} %</b><p>Les attractions rendent ton île agréable : tout le monde dépense plus au casino. <b>+${ST.att} % de mise moyenne.</b></p>`;
 if(k==='rec'){const F=mvFourch(ST);return`<b>${MVI.coin}≈ ${mvFmt(F.moy+MVGAIN.parcours)} par session</b><p>Recette de ton casino à chaque session de travail finie : ${mvFmt(MVGAIN.parcours+F.rlo)} à ${mvFmt(MVGAIN.parcours+F.rhi)}, + ${Math.round((F.b-1)*100)} % de bonus régularité aujourd'hui (+1,5 % par session, max +15 %).</p><p>Pour gagner plus : plus d'habitants, des logements plus riches, de l'attrait, des hôtels.${ST.plein?' <b>Ton casino est plein : agrandis-le.</b>':''}</p>`}
 let h=i0(k,ST).replace(/<p class="mvrich">[\s\S]*?<\/p>/g,'');
 if(k==='rec')h=h.replace(/mise moyenne \([^)]*\)/,'mise moyenne ('+mvFmt(Math.round(ST.moy))+')');return h}})(mvInfo);
{const p9=mvPanel;mvPanel=function(){p9.apply(this,arguments);const hd=document.querySelector('#mv #mvhud');if(hd){const cl=hd.querySelector('[data-mvinfo="cli"]');if(cl)cl.remove()}if(!hd||hd.querySelector('[data-mvinfo="mise"]'))return;const ST=mvStats(),a=hd.querySelector('[data-mvinfo="att"]');if(!a)return;
 const s=document.createElement('span');s.className='mvj';s.dataset.mvinfo='mise';s.innerHTML=`${MVI_M}<em>${mvK(Math.round(ST.moy))}</em>`;a.before(s);hd.dataset.h=''}}
mvEffet=(function(e0){return function(c){let h=e0(c);const H=MV_HAB[c],T=MV_HOT[c],A=MV_ATT[c];
 if(A)h=h.replace(/<b>\+(\d+) %<\/b> de clients au casino/,(m,a)=>`<b>+${a} %</b> de mise moyenne`);
 if(T)h=`Des touristes riches viennent jouer<br>`+h;
 if(H||T)h=h.replace(/^Décoration$/,'')+(h&&h!=='Décoration'?'<br>':'')+`${MVI_M}Mise <b>${mvFmt((H||T)[1])}</b> / client`;return h}})(mvEffet);
{const st=document.createElement('style');st.textContent=`#mvhud{gap:4px!important}#mvhud .mvj{flex:1 1 auto!important;padding:4px 5px 6px!important;font-size:11.5px!important}#mvhud .mvic{width:13px!important;height:13px!important}`;document.head.appendChild(st)}
/* ===== ÉQUIPEMENTS OBLIGATOIRES + PLUS DE CHOIX (son ask 2026-12-14 03:55) : logements = habitants, attractions = attrait, éclair = bâtiments obligatoires (1 seul) pour passer un cap d'habitants ===== */
Object.assign(MV_ITEM,{'β':['Bancs et lampadaires',20000],'α':['Aire de jeux',80000],'δ':['Square',120000],'γ':['Kiosque à musique',250000],'θ':['Maisonnette',120000],'ι':['Petit immeuble',800000],
 A:['Marché',300000],C:['École',1000000],'ζ':['Caserne de pompiers',3000000],N:['Hôpital',8000000],V:['Mairie',12000000],'η':['Gare',60000000]});
Object.assign(MV_HAB,{'θ':[3,60],'ι':[16,90]});Object.assign(MV_ATT,{'β':1,'α':1,'δ':1,'γ':2});
delete MV_HAB.f;delete MV_ATT.m;delete MV_ATT.b;delete MV_UPG.w;delete MV_UPG.m;delete MV_UPG.f;
MV_ETAP.splice(0,MV_ETAP.length,[20,'w','d\'électricité : il faut une éolienne'],[60,'f','de nourriture : il faut une ferme'],[150,'A','de commerces : il faut un marché'],[300,'z','d\'électricité : il faut des panneaux solaires'],[500,'C','d\'une école'],[800,'m','de magasins : il faut des commerces'],[1200,'ζ','de pompiers : il faut une caserne'],[1500,'u','d\'emplois : il faut une usine'],[2500,'N','d\'un hôpital'],[4000,'V','d\'une mairie'],[6000,'q','de plus d\'électricité : il faut une centrale'],[10000,'η','de transports : il faut une gare']);
{const LAND='VPFCBHLMDKNAIEJG';for(const c of 'βαδγθιACζNVη'){if(!MV_LAD.includes(c))MV_LAD.push(c);MV_OK[c]=new Set(LAND)}MV_LAD.sort((a,b)=>MV_ITEM[a][1]-MV_ITEM[b][1]||a.localeCompare(b))}
MV_CATS[0][2]+='θι';MV_CATS[1][2]='βpαδrγlsLjndRZOQWXTUJYGDFEHIB'.split('').filter(c=>MV_ITEM[c]).join('');MV_CATS[2][2]=MV_ETAP.map(x=>x[1]).join('');
MV_CATS[1][3]='<svg viewBox="0 0 24 24"><circle cx="12" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3v14M5 10h14M7 5l10 10M17 5 7 15" stroke="currentColor" stroke-width="1.4"/><path d="M8 21l4-11 4 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
for(const [,c] of MV_ETAP)MV_MAX[c]=1;
{const c0=mvCatOf;mvCatOf=function(c){return 'gb'.includes(c)?'x':c0(c)}}
Object.assign(MV_NIVP,{1:2000000,2:5000000,3:12000000,4:25000000,5:50000000,6:100000000,7:200000000,8:350000000,9:600000000});
/* ville existante : les nouvelles étapes déjà dépassées sont offertes */
if(!MVS.etv2){try{let h=0;const cnt=mvCnt();for(const c in cnt)if(MV_HAB[c])h+=MV_HAB[c][0]*cnt[c];MVS.etok=[...new Set((MVS.etok||[]).concat(MV_ETAP.filter(([n,c])=>h>n&&!(cnt[c]>0)).map(x=>x[1])))];MVS.etv2=1;mvSave()}catch(e){}}
mvIcones=(function(i0){return function(c){return i0(c).replace('<i>électricité</i>','')}})(mvIcones);
mvEffet=(function(e0){return function(c){return e0(c).replace(/(<br>)?Électricité du village/,'')||'Décoration'}})(mvEffet);
/* casino : montrer seulement les bâtiments que le prochain niveau débloque */
{const pA=mvPanel;mvPanel=function(){pA.apply(this,arguments);if(!MVpop||MVpop.t!=='cas')return;const pp=document.querySelector('#mv #mvpop');if(!pp||pp.querySelector('.mvdeb'))return;const n=(mvCasN()||1)+1;if(n>10)return;
 const L=MV_LAD.filter(c=>!/\d/.test(c)&&mvCatOf(c)!=='x'&&mvNivReq(c)===n&&!(MVS.cnt[c]>0));if(!L.length)return;const d=document.createElement('div');d.className='mvdeb';
 d.innerHTML=`<small>Le niveau ${n} débloque</small><div>${L.map(c=>`<span>${window.MV3D?`<img src="${MV3D.thumb(c)}" alt="">`:''}<b>${MV_ITEM[c][0]}</b></span>`).join('')}</div>`;pp.appendChild(d)}}
{const st=document.createElement('style');st.textContent=`#mvpop .mvdeb{margin-top:8px}#mvpop .mvdeb small{display:block;font-size:11px;opacity:.7;margin-bottom:4px}#mvpop .mvdeb div{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px}#mvpop .mvdeb span{flex:0 0 64px;text-align:center;font-size:10px;line-height:1.15}#mvpop .mvdeb img{width:52px;height:52px;border-radius:9px;background:#24405e;display:block;margin:0 auto 2px}`;document.head.appendChild(st)}
/* ===== RÉGLAGES (son ask 2026-12-14 04:00) : terrains moins chers au début, toute la boutique visible (cadenas), le casino agrandi fait aussi miser plus ===== */
mvPrixTer=function(k){const [i,j]=k.split(',').map(Number),ck=(typeof mvCasK==='function'&&mvCasK())||MV_CTR.join(','),[ci,cj]=ck.split(',').map(Number),d=Math.max(1,Math.abs(i-ci)+Math.abs(j-cj)),b=mvBio(i,j),sp='NAI'.includes(b)?3:'MKD'.includes(b)?1.4:1;return mvNice(100000*Math.pow(1.6,d-1)*sp)};
const MV_CASMISE=.05;
mvStats=(function(s0){return function(){const ST=s0.apply(this,arguments),b=1+MV_CASMISE*((ST.n||1)-1);ST.moy*=b;ST.recette=Math.round(ST.clients*ST.moy);return ST}})(mvStats);
{const pB=mvPanel;mvPanel=function(){pB.apply(this,arguments);if(!MVpop||MVpop.t!=='cas')return;const pp=document.querySelector('#mv #mvpop');if(!pp)return;const n=(mvCasN()||1)+1;if(n>10)return;
 const d=pp.querySelector('.mvdeb')||(()=>{const x=document.createElement('div');x.className='mvdeb';pp.appendChild(x);return x})();if(d.dataset.v)return;d.dataset.v=1;
 const L=MV_LAD.filter(c=>!/\d/.test(c)&&mvCatOf(c)!=='x'&&mvNivReq(c)===n&&!(MVS.cnt[c]>0)),pl=MV_CAS[n][0]-MV_CAS[n-1][0];
 d.innerHTML=`<small>Au niveau ${n} (${MV_ITEM[mvCC(n)][0]})</small><p class="mvgn"><span>${MVI.coin}Au moins <b>${mvFmt(mvJour(Math.floor(MV_CAS[n][0]/2)*mvPassM(n)))}</b> / jour</span><span>${MVI_M}<b>+${Math.round(MV_CASMISE*100)} %</b> de mise</span></p>`+(L.length?`<small>Débloque</small><div>${L.map(c=>`<span>${window.MV3D?`<img src="${MV3D.thumb(c)}" alt="">`:''}<b>${MV_ITEM[c][0]}</b></span>`).join('')}</div>`:'')}}
{const st=document.createElement('style');st.textContent=`#mvpop .mvgn{display:flex;gap:12px;margin:0 0 6px;font-size:12.5px}#mvpop .mvgn span{display:flex;align-items:center;gap:4px;white-space:nowrap;flex:none}#mvpop .mvgn b{display:inline}#mvpop .mvgn .mvic{width:15px;height:15px}`;document.head.appendChild(st)}
/* ===== ÉQUIPEMENTS À NIVEAUX (son ask 2026-12-14 04:03, logique Clash of Clans) : 1 bâtiment par type, modeste au début, à améliorer ; chaque palier d'habitants demande un équipement à un niveau ===== */
const MV_EQ={w:['Énergie',[['Éolienne',20000,'w'],['Panneaux solaires',600000,'z'],['Centrale',15000000,'q']]],
 f:['Alimentation',[['Ferme',30000,'f'],['Serres',800000,'g']]],
 A:['Commerce',[['Marché',80000,'A'],['Commerces',1500000,'m'],['Centre commercial',20000000,'μ']]],
 C:['Éducation',[['École',200000,'C'],['Lycée',3000000,'λ'],['Université',30000000,'ν']]],
 'ζ':['Pompiers',[['Petite caserne',300000,'ζ'],['Caserne',4000000,'ξ'],['Grande caserne',40000000,'ο']]],
 N:['Santé',[['Cabinet médical',500000,'π'],['Hôpital',8000000,'ϰ'],['Grand hôpital',60000000,'ρ']]],
 u:['Emplois',[['Usine',1500000,'u']]],
 V:['Mairie',[['Mairie',3000000,'V'],['Hôtel de ville',50000000,'σ']]],
 'η':['Transports',[['Gare',8000000,'η']]]};
const MV_EQREV={};for(const b in MV_EQ)MV_EQ[b][1].forEach(([n,p,m],i)=>{MV_EQREV[m]=[b,i+1]});MV_EQREV.N=['N',2];MV_EQREV.b=null;
const MV_EQOLD={};for(const m in MV_EQREV)if(MV_ITEM[m])MV_EQOLD[m]=MV_ITEM[m][1];
for(const b in MV_EQ)MV_EQ[b][1].forEach(([n,p,m],i)=>{if(i>0||m!==b)MV_ITEM[m]=[n,p]});
function mvEqVis(c){const E=MV_EQ[c];if(!E)return c;const l=Math.max(1,Math.min(E[1].length,(MVS.eq||{})[c]||1));return E[1][l-1][2]}
function mvEqNiv(c){MVS.eq=MVS.eq||{};if(!MVS.eq[c]&&MV_EQ[c]&&Object.values(MVS.lots||{}).some(L=>L.includes(c))){MVS.eq[c]=1;mvEqSync()}return MVS.eq[c]||0}
function mvEqSync(){MVS.eq=MVS.eq||{};for(const b in MV_EQ){const L=MV_EQ[b][1],l=Math.max(1,Math.min(L.length,MVS.eq[b]||1));let cum=0;for(let i=0;i<l;i++)cum+=L[i][1];MV_ITEM[b]=[MVS.eq[b]?L[l-1][0]:L[0][0],MVS.eq[b]?cum:L[0][1]]}MV_LAD.sort((a,b)=>MV_ITEM[a][1]-MV_ITEM[b][1]||a.localeCompare(b))}
Object.assign(MV_ITEM,{c:['Cabane',10000],y:['Campement',30000],'θ':['Maisonnette',60000]});
MV_ETAP.splice(0,MV_ETAP.length,...[[20,'w',1],[60,'f',1],[150,'A',1],[300,'C',1],[500,'ζ',1],[800,'w',2],[1200,'N',1],[1500,'u',1],[2000,'f',2],[2500,'A',2],[3500,'C',2],[4500,'ζ',2],[6000,'V',1],[8000,'N',2],[10000,'w',3],[13000,'η',1],[16000,'A',3],[20000,'C',3],[25000,'ζ',3],[30000,'N',3],[40000,'V',2]].map(([n,c,l])=>[n,c,MV_EQ[c][1][l-1][0]+' (niveau '+l+')',l]));
for(const m of ['z','q','g','m','b','μ','λ','ν','ξ','ο','π','ϰ','ρ','σ']){const i=MV_LAD.indexOf(m);if(i>=0)MV_LAD.splice(i,1)}
MV_CATS[2][2]=Object.keys(MV_EQ).join('');for(const b in MV_EQ){MV_MAX[b]=1;if(!MV_LAD.includes(b))MV_LAD.push(b);MV_OK[b]=MV_OK[b]||new Set('VPFCBHLMDKNAIEJG')}
{const c1=mvCatOf;mvCatOf=function(c){return MV_EQREV[c]&&!MV_EQ[c]||c==='b'?'x':c1(c)}}
/* migration : un seul exemplaire par équipement (le plus évolué), les autres remboursés à 100 % */
function mvEqMig(){if(MVS.eqv||!MVS.own||!MVS.own.length||!Object.keys(MVS.lots||{}).length)return;try{MVS.eq={};let rb=0,nb=0;const best={};for(const k in MVS.lots){const L=MVS.lots[k];L.forEach((x,l)=>{const r=x&&MV_EQREV[x];if(!r)return;const [b,lv]=r;const pr=MV_EQOLD[x]||MV_ITEM[x][1];if(!best[b]||lv>best[b].lv){if(best[b]){rb+=best[b].pr;nb++;MVS.lots[best[b].k][best[b].l]=''}best[b]={k,l,lv,pr}}else{rb+=pr;nb++;L[l]=''}})}
 for(const b in best){MVS.lots[best[b].k][best[b].l]=b;MVS.eq[b]=best[b].lv}let h=0;const cnt=mvCnt();for(const c in cnt)if(MV_HAB[c])h+=MV_HAB[c][0]*cnt[c];MVS.etok2=h;MVS.e+=rb;MVS.eqmsg=nb?nb+' équipements en double remboursés : +'+mvFmt(rb):'';MVS.eqv=1;MVS.ver=(MVS.ver||0)+1;mvEqSync();mvSave()}catch(e){console.error(e)}}
{const li=mvLibreInit;mvLibreInit=function(){const r=li.apply(this,arguments);mvEqMig();return r}}
mvEqSync();
function mvEtape(brut,cnt){for(const [n,c,t,l] of MV_ETAP){if(brut<=n)break;if(n<(MVS.etok2||0))continue;if(mvEqNiv(c)>=l)continue;return{n,c,t,l}}return null}
mvUpgOf=(function(u0){return function(k,l){const c=(MVS.lots[k]||[])[l];if(!MV_EQ[c])return u0(k,l);const lv=Math.max(1,mvEqNiv(c)),nx=MV_EQ[c][1][lv];if(!nx)return null;return{c,n:nx[2],prix:nx[1],ok:mvDebloque(nx[2]),eq:lv+1}}})(mvUpgOf);
mvUpg=(function(g0){return function(k,l){const c=(MVS.lots[k]||[])[l];if(!MV_EQ[c])return g0(k,l);const u=mvUpgOf(k,l);if(!u||!u.ok||MVS.e<u.prix)return;MVS.e-=u.prix;MVS.eq[c]=u.eq;MVS.cnt[u.n]=(MVS.cnt[u.n]||0)+1;mvEqSync();mvRec(k,l);MVlastC=c;MVpop=null;mvApres(MV_ITEM[c][0]+' : niveau '+u.eq)}})(mvUpg);
mvAcheter=(function(a0){return function(c,p){const r=a0(c,p);if(r&&MV_EQ[c]){MVS.eq=MVS.eq||{};MVS.eq[c]=1;mvEqSync();mvSave()}return r}})(mvAcheter);
mvVendre=(function(v0){return function(k,l){const c=(MVS.lots[k]||[])[l];v0(k,l);if(MV_EQ[c]&&!(MVS.lots[k]||[])[l]){MVS.eq[c]=0;mvEqSync();mvSave();try{MV3D.refresh(true)}catch(e){}mvPanel()}}})(mvVendre);
mvVente=(function(v0){return function(k,l){const c=(MVS.lots[k]||[])[l],r=v0(k,l);if(MV_EQ[c]){const h=mvStats().brut;if(MV_ETAP.some(([n,cc,t,lv])=>cc===c&&h>n&&n>=(MVS.etok2||0)))return{ok:false,why:'etape',prix:r.prix};return Object.assign(r,{ok:r.why==='etape'?true:r.ok})}return r}})(mvVente);
mvIcones=(function(i0){return function(c){if(MV_EQ[c]){const lv=mvEqNiv(c),L=MV_EQ[c][1],nx=MV_ETAP.find(x=>x[1]===c&&x[3]>Math.max(lv,0));return(nx?`<i>${MVI.hab}${f0(nx[0])}+</i>`:'')}return i0(c)}})(mvIcones);
mvEffet=(function(e0){return function(c){if(MV_EQ[c]){const nx=MV_ETAP.find(x=>x[1]===c&&x[3]===1);return`${MV_EQ[c][0]} · niveau 1 sur ${MV_EQ[c][1].length}`+(nx?`<br>${MVI.hab}Nécessaire pour dépasser <b>${f0(nx[0])}</b> habitants`:'')}return e0(c)}})(mvEffet);
mvInfo=(function(i0){return function(k,ST){if(k!=='hab')return i0(k,ST);const et=ST.et,f=x=>x.toLocaleString('fr-FR'),nx=MV_ETAP.filter(x=>x[0]>=Math.max(ST.brut,MVS.etok2||0)&&mvEqNiv(x[1])<x[3]).slice(0,3);
 return`<b>${MVI.hab}Habitants : ${f(ST.hab)}${ST.brut>ST.hab?' / '+f(ST.brut):''}</b><p>Les logements donnent des habitants. Pour grandir, ton île a besoin d'équipements (éclair) au bon niveau.</p>`+
 (et?`<p class="mvko">Bloqué à <b>${f(et.n)}</b> habitants : <b>${MV_EQ[et.c][0].toLowerCase()==='mairie'?'la mairie':MV_EQ[et.c][1][0][0]}</b> doit être au <b>niveau ${et.l}</b> (${MV_EQ[et.c][1][et.l-1][0]}).</p><button type="button" class="mvgo" ${mvEqNiv(et.c)?`data-mvgoeq="${et.c}"`:`data-mvgobuy="${et.c}"`}>Voir</button>`:
 (nx.length?`<p>Prochains paliers : ${nx.map(([n,c,t,l])=>`${f(n)} hab. → ${MV_EQ[c][1][l-1][0].toLowerCase()}`).join(' · ')}</p>`:''))}})(mvInfo);
document.addEventListener('click',e=>{const q=e.target.closest('#mv [data-mvgoeq]');if(!q)return;e.stopPropagation();const c=q.dataset.mvgoeq;for(const k in MVS.lots){const l=MVS.lots[k].indexOf(c);if(l>=0){mvTap('lot',{k,l});return}}},true);
{const pE=mvPanel;mvPanel=function(){pE.apply(this,arguments);if(MVS.eqmsg){const t=MVS.eqmsg;MVS.eqmsg='';mvSave();setTimeout(()=>mvNote(t),600)}const pp=document.querySelector('#mv #mvpop');if(pp&&MVpop&&MVpop.t==='lot'){const c=(MVS.lots[MVpop.k]||[])[MVpop.l];if(MV_EQ[c]&&!pp.querySelector('.mveqn')){const b=pp.querySelector('.mvmini b');if(b)b.insertAdjacentHTML('afterend',`<small class="mveqn">${MV_EQ[c][0]} · niveau ${mvEqNiv(c)} / ${MV_EQ[c][1].length}</small>`);const up=pp.querySelector('.mvup2 span');const u=mvUpgOf(MVpop.k,MVpop.l);if(up&&u&&u.eq){const nx=MV_ETAP.find(x=>x[1]===c&&x[3]===u.eq);up.innerHTML=`<b>Niveau ${u.eq} : ${MV_ITEM[u.n][0]}</b>${nx?` ${MVI.hab}${f0(nx[0])}+ habitants`:''}`}}}}}
{const st=document.createElement('style');st.textContent=`#mvpop .mveqn{display:block;font-size:11px;color:#9fb2c6}`;document.head.appendChild(st)}
/* ===== ANIMATION DE L'ARGENT GAGNÉ en fin de travail (son ask 2026-12-14 04:05) ===== */
{const fA=pcFin;pcFin=function(){const x=fA.apply(this,arguments);try{const b=document.querySelector('#pcfin .mvfin b');if(b&&!b.dataset.an){b.dataset.an=1;const fin=b.textContent,v=+(fin.replace(/[^\d]/g,''))||0,box=b.parentNode;box.classList.add('mvfanim');
 const t0=performance.now(),D=1300,stp=t=>{const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);b.textContent='+'+mvFmt(Math.round(v*e/1000)*1000||Math.round(v*e));if(k<1)requestAnimationFrame(stp);else{b.textContent=fin;b.classList.add('mvpop')}};requestAnimationFrame(stp);
 const C='<svg viewBox="0 0 20 20" width="18" height="18"><circle cx="10" cy="10" r="9" fill="#f2b84b" stroke="#c98a12" stroke-width="1.5"/><text x="10" y="14" font-size="10" font-weight="800" text-anchor="middle" fill="#7a4d00">€</text></svg>';
 for(let i=0;i<14;i++){const s=document.createElement('i');s.className='mvcoin';s.innerHTML=C;s.style.left=(10+Math.random()*80)+'%';s.style.animationDelay=(Math.random()*.9)+'s';s.style.setProperty('--dx',(Math.random()*60-30)+'px');box.appendChild(s)}}}catch(e){}return x}}
{const st=document.createElement('style');st.textContent=`.mvfin.mvfanim{position:relative;overflow:hidden}.mvfin b.mvpop{display:inline-block;animation:mvpopk .45s ease}@keyframes mvpopk{50%{transform:scale(1.35)}}
.mvcoin{position:absolute;top:-24px;pointer-events:none;animation:mvcoink 1.4s ease-in forwards;opacity:0}@keyframes mvcoink{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--dx),120px) rotate(360deg)}}`;document.head.appendChild(st)}
/* ===== CASINO = CLIENTÈLE RICHE (son ask 2026-12-14 04:11) : seuls les bâtiments de luxe dépendent du niveau du casino ; le reste = argent seulement ===== */
Object.assign(MV_ITEM,{'κ':['Villa avec piscine',2500000],'φ':['Boîte de nuit',4000000],'χ':['Spa',8000000],'ψ':['Tour de verre',40000000],'τ':['Salle de spectacle',50000000],'ω':['Tour torsadée',90000000]});
Object.assign(MV_HAB,{'κ':[6,1200],'ψ':[400,700],'ω':[600,900]});Object.assign(MV_ATT,{'φ':6,'χ':8,'τ':15});
{const LAND='VPFCBHLMDKNAIEJG';for(const c of 'κφχψτω'){if(!MV_LAD.includes(c))MV_LAD.push(c);MV_OK[c]=new Set(LAND)}MV_LAD.sort((a,b)=>MV_ITEM[a][1]-MV_ITEM[b][1]||a.localeCompare(b))}
MV_CATS[0][2]+='κψω';MV_CATS[1][2]+='φχτ';
const MV_CASREQ={s:2,r:2,j:3,d:4,D:3,M:3,'κ':3,'φ':3,F:4,H:4,'χ':4,Y:4,P:5,E:5,'ψ':5,I:6,'τ':6,B:6,'ω':7,J:7,T:8,U:8};
mvNivReq=function(c){return MV_CASREQ[c]||1};
mvDebloque=function(c){if((MVS.cnt[c]||0)>0)return true;return(mvCasN()||1)>=mvNivReq(c)};
/* lampadaires améliorables (son ask 04:19) */
Object.assign(MV_ITEM,{'ϐ':['Allée éclairée',120000],'ϑ':['Promenade lumineuse',500000]});Object.assign(MV_ATT,{'ϐ':2,'ϑ':4});Object.assign(MV_UPG,{'β':'ϐ','ϐ':'ϑ'});
for(const c of 'ϐϑ')MV_OK[c]=new Set('VPFCBHLMDKNAIEJG');
{const c2=mvCatOf;mvCatOf=function(c){return 'ϐϑ'.includes(c)?'x':c2(c)}}
{const st=document.createElement('style');st.textContent=`#mvpop .mvthl{display:none!important}`;document.head.appendChild(st)}
/* ===== TERRAIN DU CASINO RÉSERVÉ + 2 TERRAINS AU DÉPART (son ask 2026-12-14 04:25) ===== */
{const pl0=mvPlaces;mvPlaces=function(c,o){const R=pl0(c,o);if(/\d|K/.test(c))return R;const ck=mvCasK();return R.filter(p=>p.k!==ck)}}
function mvCasRes(){if(MVS.casres||!MVS.own||!MVS.own.length)return;try{const ck=mvCasK(),L=MVS.lots[ck]||(MVS.lots[ck]=new Array(9).fill(''));let rb=0;
 if(MVS.own.length<2){const a=mvAchetables()[0];if(a){MVS.own.push(a.k);MVS.lots[a.k]=new Array(9).fill('');MVS.cadeau=1}}
 const cas=L.find(x=>/\d|K/.test(x||''))||'1';const autres=L.map((x,l)=>({x,l})).filter(o=>o.x&&!/\d|K/.test(o.x));L.fill('');L[4]=cas;
 for(const {x,l} of autres){const p=mvPlaces(x,false)[0];if(p){const L2=MVS.lots[p.k];if(MV_GROS.includes(x)){L2.fill('');L2[4]=x}else L2[p.l]=x;const r=(MVS.rot||{})[ck+'|'+l];if(r){MVS.rot[p.k+'|'+(MV_GROS.includes(x)?4:p.l)]=r}}else rb+=MV_ITEM[x]?MV_ITEM[x][1]:0}
 if(MVS.rot)for(const k in MVS.rot)if(k.startsWith(ck+'|'))delete MVS.rot[k];
 MVS.e+=rb;if(rb)MVS.eqmsg=(MVS.eqmsg?MVS.eqmsg+' · ':'')+'Le casino a maintenant son terrain : bâtiments sans place remboursés +'+mvFmt(rb);MVS.casres=1;MVS.ver=(MVS.ver||0)+1;mvSave()}catch(e){console.error(e)}}
{const li2=mvLibreInit;mvLibreInit=function(){const r=li2.apply(this,arguments);try{mvCasInit()}catch(e){}mvCasRes();return r}}

/* gains rééquilibrés (son ask 04:31) : la série ne doit pas donner envie de tricher */


/* ===== ÉCHELLE DE SA LOGIQUE (son ask 04:34) : 1 session ≈ 10 000 € (= la recette), 10 sessions dans la journée = 100 000 €, série de 10 = 2 000 € ; prix ÷ 15 ===== */
function mvNice(x){if(x<=0)return 0;const p=Math.pow(10,Math.floor(Math.log10(x))-1);return Math.max(10,Math.round(x/p)*p)}
MVGAIN.parcours=5000;MVGAIN.serie=2000;MVGAIN.objectif=50000;
mvEqSync();
if(MVS.div15&&!MVS.mul15){MVS.e=Math.round((MVS.e||0)*15);MVS.mul15=1;try{MVS.v=mvValeur()}catch(e){}mvSave()}
{const t0=mvTirage;mvTirage=function(){const r=t0.apply(this,arguments);try{const L=MVS.cah[MVS.cah.length-1];if(L)L.r+=MVGAIN.parcours;if(MVS.last)MVS.last.r+=MVGAIN.parcours}catch(e){}return r}}
mvSeuilCA=function(n){return MV_CAS[n]?MV_CAS[n][0]*120*35+175000:Infinity};
/* ===== ÉCONOMIE RÉALISTE (son ask 2026-12-14 03:55) : tripot ≈ 1 000 €/jour au début, palace ≈ 15 M€/jour à la fin ; casino N2/N3 vite atteints ; prix recalés, yacht et aéroport très chers.
   Recette d'une session = joueurs de passage (la moitié des places, mise selon le niveau) + habitants (l'autre moitié, mise de leurs logements × attrait × bonus casino). Plus de somme fixe par session. */
const MV_ECO=[[500,150],[1e4,800],[1e5,5000],[1e6,40000],[1e7,1e6],[1e8,4e7],[5e8,1e9]];
function mvEcoP(x){if(!(x>0))return 0;const A=MV_ECO,l=Math.log10(x);if(x<=A[0][0])return Math.round(x*A[0][1]/A[0][0]);
 for(let i=1;i<A.length;i++)if(x<=A[i][0]||i===A.length-1){const a=Math.log10(A[i-1][0]),b=Math.log10(A[i][0]),fa=Math.log10(A[i-1][1]),fb=Math.log10(A[i][1]);return Math.pow(10,fa+(l-a)/(b-a)*(fb-fa))}}
const MV_CASP={'2':2000,'3':12000,'4':60000,'5':250000,'6':1e6,'7':4e6,'8':1.2e7,'9':3e7,'0':8e7};
{const PL={1:10,2:25,3:60,4:150,5:400,6:1000,7:2500,8:4000,9:8000,10:15000};for(const n in PL)if(MV_CAS[n])MV_CAS[n][0]=PL[n];}
if(!window.MV_ECOOK){window.MV_ECOOK=1;
 for(const c in MV_ITEM){if(/\d/.test(c))continue;MV_ITEM[c][1]=mvNice(mvEcoP(MV_ITEM[c][1]))}
 for(const c in MV_CASP)if(MV_ITEM[c])MV_ITEM[c][1]=MV_CASP[c];
 if(typeof MV_EQOLD!=='undefined')for(const m in MV_EQOLD)MV_EQOLD[m]=mvNice(mvEcoP(MV_EQOLD[m]));
 MV_ITEM.Y[1]=25e6;MV_ITEM.J[1]=5e8;
 for(const b in MV_EQ)MV_EQ[b][1].forEach(L=>{L[1]=mvNice(mvEcoP(L[1]))});
 for(const c in MV_HAB)MV_HAB[c][1]=Math.round(10*Math.pow(MV_HAB[c][1]/20,.3));
 if(MV_HOT.H)MV_HOT.H[1]=150;MV_YVIS[1]=200;
 if(typeof MV_CASREQ!=='undefined')MV_CASREQ.Y=5;
}
try{mvEqSync()}catch(e){}
try{if(typeof MV_LAD!=='undefined'&&Array.isArray(MV_LAD))MV_LAD.sort((a,b)=>(MV_ITEM[a]?MV_ITEM[a][1]:0)-(MV_ITEM[b]?MV_ITEM[b][1]:0))}catch(e){}
function mvPassM(n){return Math.round(20*Math.pow(1.2,(n||1)-1))}
/* recette = passants (moitié des places) + habitants (le reste) */
mvStats=(function(s0){return function(){const ST=s0.apply(this,arguments),n=ST.n||1,cb=1+MV_CASMISE*(n-1);
 const pc=Math.floor(ST.places/2),hp=ST.pot,hc=Math.min(ST.places-pc,hp),mh=(ST.moy0||0)*(1+ST.att/100)*cb,mp=mvPassM(n),clients=pc+hc,moy=clients?(pc*mp+hc*mh)/clients:0;
 return Object.assign(ST,{pot:hp+pc,passants:pc,moyH:mh,moy,clients,recette:Math.round(pc*mp+hc*mh),plein:hp+pc>ST.places})}})(mvStats);
/* la fourchette et le tirage travaillent sur les clients habitants (les passants viennent toujours) */
mvFourch=function(ST){const pc=ST.passants||0,mp=mvPassM(ST.n),pt=ST.pot-pc,cap=ST.places-pc,lo=Math.min(cap,Math.round(pt*(1-MV_VAR))),hi=Math.min(cap,Math.round(pt*(1+MV_VAR))),b=1+mvReg();
 const R=h=>(pc*mp+h*ST.moyH);return{lo:lo+pc,hi:hi+pc,b,rlo:Math.round(R(lo)*(1-MV_LUCK)*b),rhi:Math.round(R(hi)*(1+MV_LUCK)*b),moy:Math.round(R((lo+hi)/2)*b)}};
mvTirage=function(){const ST=mvStats(),pc=ST.passants||0,cap=ST.places-pc,d=Math.round((ST.pot-pc)*(1-MV_VAR+Math.random()*2*MV_VAR)),h=Math.min(cap,d),b=1+mvReg(),r=Math.round((pc*mvPassM(ST.n)+h*ST.moyH)*(1-MV_LUCK+Math.random()*2*MV_LUCK)*b);
 mvCA7();MVS.cah.push({t:Date.now(),r});MVS.ca=(MVS.ca||0)+r;MVS.last={c:pc+h,r,d,b,t:Date.now()};return r};
/* plus de somme fixe : la session rapporte la recette du casino ; série et bonus du jour proportionnels à la recette */
function mvSessMoy(){try{return mvFourch(mvStats()).moy}catch(e){return 100}}
Object.defineProperty(MVGAIN,'parcours',{get:()=>0,set:()=>{},configurable:true});
Object.defineProperty(MVGAIN,'serie',{get:()=>Math.max(20,mvNice(mvSessMoy()*.2)),set:()=>{},configurable:true});
Object.defineProperty(MVGAIN,'objectif',{get:()=>Math.max(500,mvNice(mvSessMoy()*5)),set:()=>{},configurable:true});
{const g0=mvGain;mvGain=function(x,why){if(!(Math.round(x)>0)&&MVrecP&&/parcours fini/.test(why||'')){const r=MVrecP;MVrecP=0;return g0(r,'· recette du casino')}return g0.apply(this,arguments)}}
/* passer le casino au niveau suivant : recette des 7 derniers jours ≥ prix du niveau suivant */
mvSeuilCA=function(n){const m=n+1;return MV_CAS[m]?MV_ITEM[mvCC(m)][1]:Infinity};
/* terrains au prix réel (son ask 10:01) : 100 000 € à côté du casino, plus cher en s éloignant */
mvPrixTer=(function(p0){return function(k){const v=p0(k);return v?mvNice(v):0}})(mvPrixTer);
/* conversion unique de son argent et de son historique de recette à la nouvelle échelle */
if(!MVS.eco2){MVS.eco2=1;if(MVS.e>0)MVS.e=mvNice(mvEcoP(MVS.e));(MVS.cah||[]).forEach(x=>{x.r=Math.round(mvEcoP(x.r))});if(MVS.last&&MVS.last.r)MVS.last.r=Math.round(mvEcoP(MVS.last.r));try{MVS.v=mvValeur()}catch(e){}mvSave()}
mvInfo=(function(i0){return function(k,ST){let h=i0(k,ST);if(k==='rec'){const F=mvFourch(ST);h+=`<p>Par jour ≈ <b>${mvFmt(mvJour(F.moy))}</b> avec 10 sessions et leurs bonus. La moitié des places est prise par des joueurs de passage ; tes habitants remplissent le reste.</p>`}return h}})(mvInfo);
/* mvMot avait disparu (02:25) : chaque gain plantait juste après l'encaissement */
function mvMot(t){return String(t||'').replace(/parcours finis?/g,'session de travail finie').replace(/parcours/g,'sessions de travail').replace(/ta ville/g,'ton île')}
/* campement recalé (son œil 09:52) : entre cabane et maisonnette, prix par habitant et mise logiques */
MV_ITEM.y[1]=1500;if(MV_HAB.y)MV_HAB.y[1]=12;
/* ===== PRIX RÉALISTES (son ask 2026-12-14 09:57) : chaque bâtiment au prix de la vraie vie ; c'est le casino qui fait monter les revenus (agrandir vite, puis rattraper le retard) ===== */
const MV_REAL={t:150,y:3000,c:15000,θ:120000,a:150000,h:300000,k:400000,e:500000,v:1.5e6,κ:3e6,ι:2e6,o:5e6,M:8e6,i:1.5e7,P:4e7,S:1.5e8,ψ:3e8,ω:5e8,
 p:500,β:5000,G:50000,α:50000,δ:150000,ϐ:120000,ϑ:500000,γ:100000,r:80000,l:200000,s:300000,x:500000,j:1e6,L:2e6,d:2e6,D:3e6,φ:5e6,F:8e6,χ:1.5e7,Y:2.5e7,I:1.5e7,R:2e7,n:2e7,E:3e7,O:3e7,B:6e7,H:8e7,τ:8e7,W:1e8,Q:2e8,X:3e8,Z:5e8,U:8e8,J:1.5e9,T:2e9,
 w:50000,z:1e6,q:5e8,f:300000,g:1e6,A:200000,m:5e6,μ:1e8,C:2e6,λ:1.5e7,ν:2e8,ζ:3e6,ξ:1.5e7,ο:5e7,N:500000,π:500000,ϰ:8e7,ρ:3e8,u:1e7,V:5e6,σ:5e7,η:3e7,b:2e8};
for(const c in MV_REAL)if(MV_ITEM[c])MV_ITEM[c][1]=MV_REAL[c];
for(const b in MV_EQ)MV_EQ[b][1].forEach(L=>{if(MV_REAL[L[2]])L[1]=MV_REAL[L[2]]});
Object.assign(MV_CASP,{'2':2000,'3':20000,'4':80000,'5':300000,'6':1e6,'7':4e6,'8':1.2e7,'9':3e7,'0':8e7});for(const c in MV_CASP)if(MV_ITEM[c])MV_ITEM[c][1]=MV_CASP[c];
if(MV_ITEM['2'])MV_ITEM['2'][0]='Salles de poker';
try{mvEqSync()}catch(e){}
try{MV_LAD.sort((a,b)=>(MV_ITEM[a]?MV_ITEM[a][1]:0)-(MV_ITEM[b]?MV_ITEM[b][1]:0))}catch(e){}
/* joueurs de passage : mise par niveau, pour que chaque agrandissement fasse vraiment monter la recette (N2 ≈ 5 000 €/jour avec 10 sessions) */
const MV_PASSM=[20,40,50,55,60,70,75,100,100,100];
mvPassM=function(n){return MV_PASSM[Math.min(9,Math.max(0,(n||1)-1))]};
/* ===== PRIX RÉELS v2 (son ask 10:03 : « une éolienne c'est 5 M mini ») : prix de la vraie vie partout ; les niveaux 1 des équipements sont les petites versions réelles (petite éolienne, petite ferme…) ===== */
Object.assign(MV_REAL,{t:150,y:3000,c:25000,θ:180000,a:120000,h:350000,k:500000,e:600000,v:1.5e6,κ:3e6,ι:3e6,o:1e7,M:8e6,i:2.5e7,P:6e7,S:3e8,ψ:5e8,ω:8e8,
 p:300,β:8000,ϐ:150000,ϑ:800000,α:60000,δ:250000,γ:150000,r:100000,l:300000,s:250000,G:80000,x:1e6,L:3e6,j:500000,d:1e6,D:2e6,φ:5e6,F:6e6,χ:1.2e7,Y:3e7,I:1e7,R:2.5e7,n:3e7,E:4e7,O:5e7,B:8e7,H:1.5e8,τ:1e8,W:1.5e8,Q:2.5e8,X:4e8,Z:6e8,U:1e9,J:2e9,T:3e9,b:3e8,
 w:25000,z:5e6,q:8e8,f:250000,g:3e6,A:150000,m:3e6,μ:1.5e8,C:3e6,λ:2.5e7,ν:3e8,ζ:2e6,ξ:1e7,ο:4e7,N:400000,π:400000,ϰ:1.5e8,ρ:5e8,u:2e7,V:3e6,σ:6e7,η:5e7});
{const NOM={w:'Petite éolienne',z:'Parc éolien',q:'Centrale électrique',f:'Petite ferme',g:'Serres'};
 for(const c in NOM)if(MV_ITEM[c])MV_ITEM[c][0]=NOM[c];
 for(const b in MV_EQ)MV_EQ[b][1].forEach(L=>{if(NOM[L[2]])L[0]=NOM[L[2]]});}
for(const c in MV_REAL)if(MV_ITEM[c])MV_ITEM[c][1]=MV_REAL[c];
for(const b in MV_EQ)MV_EQ[b][1].forEach(L=>{if(MV_REAL[L[2]])L[1]=MV_REAL[L[2]]});
try{MV_ETAP.forEach(e=>{const E=MV_EQ[e[1]],L=E&&E[1][(e[3]||1)-1];if(L)e[2]=L[0]+' (niveau '+(e[3]||1)+')'})}catch(e){}
try{mvEqSync()}catch(e){}
try{MV_LAD.sort((a,b)=>(MV_ITEM[a]?MV_ITEM[a][1]:0)-(MV_ITEM[b]?MV_ITEM[b][1]:0))}catch(e){}
/* avec des logements au prix réel, chaque habitant vient jouer à chaque session (avant : 30 %) */
mvStats=(function(s0){return function(){const ST=s0.apply(this,arguments),pc=ST.passants||0,hp0=ST.pot-pc,hp=Math.round(hp0/MV_VISIT),hc=Math.min(ST.places-pc,hp);
 const rec=Math.round(pc*mvPassM(ST.n)+hc*ST.moyH),cl=pc+hc;return Object.assign(ST,{pot:hp+pc,clients:cl,moy:cl?rec/cl:0,recette:rec,plein:hp+pc>ST.places})}})(mvStats);
/* ===== LAMPADAIRES DES RUES (son ask 10:04, puis 10:44 : chacun s'améliore séparément) : 3 niveaux (simple → double → lanterne de style), prix réel par lampadaire, + attrait ===== */
const MV_LAMP=[['Lampadaire simple',0,0],['Lampadaire double',3000,.5],['Lanterne de style',8000,1]];
function mvLampN(id){return Math.min(3,Math.max(1,((MVS.lampL||{})[id])||1))}
const MVI_LAMP='<svg viewBox="0 0 24 24" width="42" height="42" aria-hidden="true"><rect x="11" y="7" width="2" height="15" rx="1" fill="#3a4048"/><rect x="8" y="21" width="8" height="2" rx="1" fill="#3a4048"/><path d="M8 7h8l-1.5-4h-5z" fill="#1f3b31"/><circle cx="12" cy="8.5" r="2.6" fill="#ffd77a"/></svg>';
function mvLampAtt(){let a=0;for(const id in (MVS.lampL||{}))a+=MV_LAMP[mvLampN(id)-1][2];return Math.round(a*10)/10}
mvStats=(function(s0){return function(){const ST=s0.apply(this,arguments),b=mvLampAtt();if(!b)return ST;const a0=ST.att;ST.att=a0+b;ST.moyH=ST.moyH*(1+ST.att/100)/(1+a0/100);
 const pc=ST.passants||0,hc=Math.max(0,ST.clients-pc),rec=Math.round(pc*mvPassM(ST.n)+hc*ST.moyH);return Object.assign(ST,{recette:rec,moy:ST.clients?rec/ST.clients:0})}})(mvStats);
{const t0=window.mvTap;window.mvTap=function(t,k){if(t!=='lamp')return t0.apply(this,arguments);if(!document.getElementById('mv'))return;MVpop={t:'lamp',k};MVbar=0;MVtab='';mvPanel()}}
function mvLampPop(){const m=document.getElementById('mv');if(!m||!MVpop||MVpop.t!=='lamp')return;let pp=m.querySelector('#mvpop');if(!pp){pp=document.createElement('div');pp.id='mvpop';m.appendChild(pp)}
 const id=MVpop.k,n=mvLampN(id),L=MV_LAMP[n-1],nx=MV_LAMP[n],pr=nx?nx[1]:0;
 pp.innerHTML=`<button type="button" class="mvx" data-mvpopx aria-label="Fermer">✕</button><div class="mvmini">${MVI_LAMP}<div><b>${L[0]}</b><p>Niveau ${n} / 3${L[2]?` · <i>${MVI_A}+${String(L[2]).replace('.',',')} %</i>`:''}</p></div></div>`+
 (nx?`<div class="mvup2">→ <span><b>${nx[0]}</b> ${MVI_A}+${String(nx[2]).replace('.',',')} % d'attrait</span></div><div class="mvbtn">${MVS.e>=pr?`<button type="button" class="mvgo" data-mvlampup>Améliorer · ${mvFmt(pr)}</button>`:mvBtnManque('Améliorer',pr,'améliorer en '+nx[0].toLowerCase())}</div>`:'<p class="mvdim">Niveau maximum.</p>')}
{const p0=mvPanel;mvPanel=function(){const B=MVpop&&MVpop.t==='lamp'?MVpop:null;if(B)MVpop=null;const r=p0.apply(this,arguments);if(B){MVpop=B;mvLampPop()}return r}}
document.addEventListener('click',e=>{const b=e.target.closest('#mv [data-mvlampup]');if(!b||!MVpop||MVpop.t!=='lamp')return;e.stopPropagation();const id=MVpop.k,n=mvLampN(id),nx=MV_LAMP[n];if(!nx||MVS.e<nx[1])return;
 MVS.e-=nx[1];MVS.lampL=MVS.lampL||{};MVS.lampL[id]=n+1;MVS.ver=(MVS.ver||0)+1;mvSave();try{MV3D.refresh(true)}catch(x){}mvPanel()},true);
/* ===== BORD DE L'EAU (son ask 10:09) : pilotis plus cher ; tout ce qui ne se pose qu'au bord de l'eau est visible mais cadenassé tant qu'on n'a pas de terrain adapté, avec l'explication ===== */
MV_REAL.e=2.5e6;if(MV_ITEM.e)MV_ITEM.e[1]=2.5e6;try{MV_LAD.sort((a,b)=>(MV_ITEM[a]?MV_ITEM[a][1]:0)-(MV_ITEM[b]?MV_ITEM[b][1]:0))}catch(e){}
mvLad=function(){return MV_LAD.filter(c=>!'YG'.includes(c))};
{const d0=mvDebloque;mvDebloque=function(c){if(!(MVS.cnt[c]>0)&&!'YG'.includes(c)&&!mvPossible(c))return false;return d0.apply(this,arguments)}}
function mvLieux(c){return[...(MV_OK[c]||[])].map(b=>MV_BIO[b]?MV_BIO[b][0].toLowerCase():'').filter(Boolean)}
window.addEventListener('click',e=>{const q=e.target.closest&&e.target.closest('#mv [data-mvlk]');if(!q)return;const c=q.dataset.mvlk;if(mvPossible(c))return;e.stopPropagation();e.preventDefault();
 if(c==='e'){mvNote('Maison sur pilotis : elle se pose dans le lagon de luxe, au large de la plage sud (12 places). Achète ce terrain de plage pour le débloquer.');return}const L=mvLieux(c),eau=[...(MV_OK[c]||[])].every(b=>'BAHL'.includes(b));mvNote(MV_ITEM[c][0]+(eau?' : se construit seulement au bord de l\'eau':' : il faut un terrain adapté')+' ('+L.slice(0,4).join(', ')+'). Achète un terrain de ce type pour le débloquer.')},true);
/* prix réels v3 (son ask 10:12) : ferme, caserne, école, mairie, parc éolien, immeubles, hôpitaux, centrale recalés sur la vraie vie */
Object.assign(MV_REAL,{f:5e5,ζ:3e6,C:8e6,V:6e6,z:3e7,o:6e6,i:1.2e7,ϰ:2.5e8,ρ:8e8,q:1e9,b:1e9,λ:4e7,ξ:1.5e7,η:8e7});
for(const c in MV_REAL)if(MV_ITEM[c])MV_ITEM[c][1]=MV_REAL[c];
for(const b in MV_EQ)MV_EQ[b][1].forEach(L=>{if(MV_REAL[L[2]])L[1]=MV_REAL[L[2]]});
try{mvEqSync()}catch(e){}try{MV_LAD.sort((a,b)=>(MV_ITEM[a]?MV_ITEM[a][1]:0)-(MV_ITEM[b]?MV_ITEM[b][1]:0))}catch(e){}
/* ===== CASINO AU PRIX RÉEL (son ask 10:14) : agrandissements chers, gains du casino en rapport, capital de départ, et bâtiments bloqués tant que le casino n'est pas assez grand (pour ne jamais dépenser l'argent de l'agrandissement) ===== */
Object.assign(MV_CASP,{'2':150000,'3':500000,'4':2e6,'5':8e6,'6':2.5e7,'7':8e7,'8':2e8,'9':4e8,'0':8e8});for(const c in MV_CASP)if(MV_ITEM[c])MV_ITEM[c][1]=MV_CASP[c];
MV_CAS[9][0]=6000;MV_CAS[10][0]=7500;
MV_PASSM.splice(0,10,20,100,117,133,150,160,160,175,190,200); // passants seuls : 1 k, 12 k, 35 k, 100 k, 300 k, 800 k, 2 M, 3,5 M, 5,7 M, 7,5 M par jour
for(const c in MV_HAB)MV_HAB[c][1]=MV_HAB[c][1]*4;if(MV_HOT.H)MV_HOT.H[1]=400;MV_YVIS[1]=600;
mvSeuilCA=function(){return 0};
const MV_PCAP={1:50000,2:150000,3:700000,4:3e6,5:1e7,6:3e7,7:8e7,8:1.5e8,9:3e8,10:Infinity};
function mvNivPrix(c){const pr=MV_ITEM[c]?MV_ITEM[c][1]:0;for(let n=1;n<=10;n++)if(pr<=MV_PCAP[n])return n;return 10}
mvNivReq=function(c){if(/\d/.test(c))return 1;return Math.max(MV_CASREQ[c]||1,mvNivPrix(c))};
if(!MVS.cap1){MVS.cap1=1;MVS.e=(MVS.e||0)+300000;MVS.h=MVS.h||[];MVS.h.unshift({t:Date.now(),x:300000,why:'· capital de départ',a:[],na:0});mvSave()}
window.addEventListener('click',e=>{const q=e.target.closest&&e.target.closest('#mv [data-mvlk]');if(!q)return;const c=q.dataset.mvlk;if(!mvPossible(c)||MV_CASREQ[c])return;e.stopPropagation();e.preventDefault();
 const n=mvNivReq(c);mvNote(MV_ITEM[c][0]+' : il faut un casino niveau '+n+' ('+MV_ITEM[mvCC(n)][0]+'), pour garder de quoi l\'agrandir.',typeof MVGO_CAS!=='undefined'?MVGO_CAS:undefined)},true);
{const st=document.createElement('style');st.textContent='#mv .mvnote.btn{flex-direction:column;gap:6px;max-width:70%}';document.head.appendChild(st)}
/* plus d'éolienne offerte au départ (son ask 10:19 : prix irréaliste et moche à côté du casino) ; retirée une fois si c'était le cadeau */
mvEolGift=function(){MVS.eolv=1};
function mvEolOff(){if(MVS.eol0||!MVS.own||!MVS.own.length)return;MVS.eol0=1;try{if((MVS.cnt.w||0)<=1){let n=0;for(const k in MVS.lots)MVS.lots[k].forEach((c,l)=>{if(c==='w'){MVS.lots[k][l]='';n++}});if(n){MVS.cnt.w=0;if(MVS.eq)delete MVS.eq.w;MVS.ver=(MVS.ver||0)+1;try{MVS.v=mvValeur()}catch(e){}}}}catch(e){}mvSave()}
mvEolOff();{const li3=mvLibreInit;mvLibreInit=function(){const r=li3.apply(this,arguments);mvEolOff();return r}}
/* énergie réaliste (son ask 10:25 « une éolienne c'est 5 M ») : niveau 1 = groupe électrogène 30 000 €, niveau 2 = éolienne 5 M€, puis parc solaire, centrale */
MV_REAL.w=5e6;MV_REAL['ε']=30000;MV_ITEM['ε']=['Groupe électrogène',30000];
MV_EQ.w[1].splice(0,MV_EQ.w[1].length,['Groupe électrogène',30000,'ε'],['Éolienne',5e6,'w'],['Parc solaire',3e7,'z'],['Centrale électrique',1e9,'q']);
if(MV_ITEM.z)MV_ITEM.z=['Parc solaire',3e7];if(MV_ITEM.q)MV_ITEM.q[1]=1e9;
try{MV_ETAP.forEach(e=>{const E=MV_EQ[e[1]],L=E&&E[1][(e[3]||1)-1];if(L)e[2]=L[0]+' (niveau '+(e[3]||1)+')'})}catch(e){}
try{mvEqSync()}catch(e){}
/* groupe électrogène offert au départ (son ask 10:27), posé au fond du 2e terrain */
function mvGeGift(){if(MVS.ge1||!MVS.own||!MVS.own.length||!Object.keys(MVS.lots||{}).length)return;MVS.ge1=1;try{if(!Object.values(MVS.lots).some(L=>L.includes('w'))){const P=mvPlaces('w',false);const p=P[P.length-1];if(p){mvPoser('w',p);MVS.cnt.w=(MVS.cnt.w||0)+1;MVS.eq=MVS.eq||{};MVS.eq.w=1;MVS.ver=(MVS.ver||0)+1;try{MVS.v=mvValeur()}catch(e){}}}}catch(e){}mvSave();try{window.MV3D&&MV3D.refresh(true)}catch(e){}}
mvGeGift();{const li4=mvLibreInit;mvLibreInit=function(){const r=li4.apply(this,arguments);mvGeGift();return r}}
/* ===== ÉQUIPEMENTS SUPPRIMÉS (son choix 2026-12-14 10:44) : plus d'énergie / ferme / école… ni de paliers de population ; ceux construits sont retirés et remboursés (sauf le groupe offert) ===== */
const MV_EQC=new Set();for(const b in MV_EQ){MV_EQC.add(b);MV_EQ[b][1].forEach(L=>MV_EQC.add(L[2]))}['b','N'].forEach(c=>MV_EQC.add(c));
{const i=MV_CATS.findIndex(k=>k[0]==='inf');if(i>=0)MV_CATS.splice(i,1)}
if(typeof MVcat!=='undefined'&&!MV_CATS.some(k=>k[0]===MVcat))MVcat=MV_CATS[0][0];
{const c3=mvCatOf;mvCatOf=function(c){return MV_EQC.has(c)?'x':c3(c)}}
for(let i=MV_LAD.length-1;i>=0;i--)if(MV_EQC.has(MV_LAD[i]))MV_LAD.splice(i,1);
MV_ETAP.splice(0,MV_ETAP.length);
mvGeGift=function(){MVS.ge1=1};
function mvSansEq(){if(MVS.noeq||!MVS.own||!MVS.own.length||!Object.keys(MVS.lots||{}).length)return;MVS.noeq=1;let rb=0;
 try{for(const k in MVS.lots)MVS.lots[k].forEach((c,l)=>{if(c&&MV_EQC.has(c)){let v=0;try{v=MV_ITEM[c]?MV_ITEM[c][1]:0}catch(e){}if(c==='w'&&MVS.ge1&&(MVS.eq||{}).w<=1)v=0;rb+=v;MVS.lots[k][l]='';if(MVS.cnt[c])MVS.cnt[c]=0}});MVS.eq={};
  if(rb>0){MVS.e+=rb;MVS.h=MVS.h||[];MVS.h.unshift({t:Date.now(),x:rb,why:'· équipements retirés (remboursés)',a:[],na:0})}MVS.ver=(MVS.ver||0)+1;try{MVS.v=mvValeur()}catch(e){}}catch(e){}mvSave();try{window.MV3D&&MV3D.refresh(true)}catch(e){}}
mvSansEq();{const li5=mvLibreInit;mvLibreInit=function(){const r=li5.apply(this,arguments);mvSansEq();return r}}
/* ===== ATTRACTIONS SUPPRIMÉES (son ask 2026-12-14 10:52 : « on garde que les bâtiments et lampadaires ») : retirées et remboursées, l'attrait ne vient plus que des lampadaires ===== */
const MV_HABC=new Set([...(MV_CATS.find(k=>k[0]==='hab')||['','',''])[2]].concat(Object.keys(MV_HAB)));
const mvEstAtt=c=>!!c&&!/\d/.test(c)&&!MV_HABC.has(c);
{const i=MV_CATS.findIndex(k=>k[0]==='att');if(i>=0)MV_CATS.splice(i,1)}
if(typeof MVcat!=='undefined'&&!MV_CATS.some(k=>k[0]===MVcat))MVcat=MV_CATS[0][0];
{const c4=mvCatOf;mvCatOf=function(c){return mvEstAtt(c)?'x':c4(c)}}
for(let i=MV_LAD.length-1;i>=0;i--)if(mvEstAtt(MV_LAD[i]))MV_LAD.splice(i,1);
function mvSansAtt(){if(MVS.noatt||!MVS.own||!MVS.own.length||!Object.keys(MVS.lots||{}).length)return;MVS.noatt=1;let rb=0;
 try{for(const k in MVS.lots)MVS.lots[k].forEach((c,l)=>{if(mvEstAtt(c)){rb+=MV_ITEM[c]?MV_ITEM[c][1]:0;MVS.lots[k][l]='';if(MVS.cnt[c])MVS.cnt[c]=0}});
  if(rb>0){MVS.e+=rb;MVS.h=MVS.h||[];MVS.h.unshift({t:Date.now(),x:rb,why:'· attractions retirées (remboursées)',a:[],na:0})}MVS.ver=(MVS.ver||0)+1;try{MVS.v=mvValeur()}catch(e){}}catch(e){}mvSave();try{window.MV3D&&MV3D.refresh(true)}catch(e){}}
mvSansAtt();{const li6=mvLibreInit;mvLibreInit=function(){const r=li6.apply(this,arguments);mvSansAtt();return r}}
/* lampadaires : l'ancien placement (4 par terrain) est remplacé par le réseau de routes ; anciennes améliorations remboursées une fois */
(function(){if(MVS.lampR)return;MVS.lampR=1;let rb=0;const L=MVS.lampL||{};for(const id in L)if(/^\d+,\d+\|\d+$/.test(id)){const n=mvLampN(id);for(let i=1;i<n;i++)rb+=MV_LAMP[i][1];delete L[id]}
 if(rb>0){MVS.e+=rb;MVS.h=MVS.h||[];MVS.h.unshift({t:Date.now(),x:rb,why:'· lampadaires déplacés (remboursés)',a:[],na:0})}mvSave()})();
/* une seule catégorie et plus d'attractions (son ask 11:01) : pas d'onglet de catégorie dans la boutique, pas de pastille attrait en haut */
{const st=document.createElement('style');st.textContent=`#mvstrip .mvcats{display:none!important}#mvstrip{scroll-padding-left:0!important}#mvhud [data-mvinfo="att"]{display:none!important}`;document.head.appendChild(st)}
/* Salles de poker doivent rapporter plus (son ask 11:02) : passants seuls ≈ 1 k, 30 k, 78 k, 200 k, 560 k, 1,45 M, 3,75 M, 6,2 M, 9,6 M, 12,4 M par jour */
MV_PASSM.splice(0,10,20,250,260,270,280,290,300,310,320,330);
/* ===== VISITE DE L'ÎLE D'UN VOISIN (son ask 11:08) : Luca, jeu fini à 100 % (toute l'île, casino niveau 10, gratte-ciel partout, lanternes partout). Lecture seule : rien n'est sauvegardé, sa propre île est remise au retour ===== */
var MVVIS=null;
function mvLuca(){const L=JSON.parse(JSON.stringify(MVS)),own=[],lots={},lamp={},ck=mvCasK();
 for(let j=0;j<MV_N;j++)for(let i=0;i<MV_N;i++){if(mvBio(i,j)==='~'||mvReserve(i,j))continue;const k=i+','+j;own.push(k);lots[k]=k===ck?['','','','','0','','','','']:new Array(9).fill('S').map((c,l)=>mvNat(k,l)?'':c);for(let n=0;n<4;n++)lamp[k+'|'+n]=3}
 Object.assign(L,{own,lots,lampL:lamp,rot:{},e:2.5e9,rec:[],ya:30,ba:20,ver:(MVS.ver||0)+1e6});L.cnt=mvCntDe(lots);return L}
function mvCntDe(lots){const o={};for(const k in lots)for(const c of lots[k])if(c)o[c]=(o[c]||0)+1;return o}
{const s0=mvSave;mvSave=function(){if(MVVIS)return;return s0.apply(this,arguments)}}
function mvVisite(){if(MVVIS)return;MVVIS=MVS;MVS=mvLuca();MVpop=null;MVtab='';MVbar=0;const m=document.getElementById('mv');if(m)m.classList.add('mvvis');try{MV3D.refresh(true)}catch(e){}mvPanel()}
function mvRetour(){if(!MVVIS)return;MVS=MVVIS;MVVIS=null;MVpop=null;const m=document.getElementById('mv');if(m)m.classList.remove('mvvis');try{MV3D.refresh(true);MV3D.recentrer()}catch(e){}try{mvPanel()}catch(e){}}
{const c0=mvClose;mvClose=function(){if(MVVIS){MVS=MVVIS;MVVIS=null}return c0.apply(this,arguments)}}
{const g0=mvGain;mvGain=function(){if(MVVIS)mvRetour();return g0.apply(this,arguments)}}
{const t0=window.mvTap;window.mvTap=function(){if(MVVIS)return;return t0.apply(this,arguments)}}
{const p0=mvPanel;mvPanel=function(){const r=p0.apply(this,arguments);const m=document.getElementById('mv');if(!m)return r;
 const c=m.querySelector('.mvctl');if(c&&!c.querySelector('[data-mvvis]')){const b=document.createElement('button');b.type='button';b.dataset.mvvis='1';b.setAttribute('aria-label','Visiter une île voisine');b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2c2.9.2 5 2.6 5 5.8"/></svg>';c.appendChild(b)}
 let v=m.querySelector('.mvvisb');if(MVVIS){if(!v){v=document.createElement('div');v.className='mvvisb';v.innerHTML='<b>Île de Luca</b><span>100 % terminée</span><button type="button" data-mvret>Revenir chez moi</button>';m.appendChild(v)}const t=m.querySelector('.mvtop b');if(t&&t.firstChild&&t.firstChild.nodeType===3)t.firstChild.nodeValue='Île de Luca'}
 else{if(v)v.remove();const t=m.querySelector('.mvtop b');if(t&&t.firstChild&&t.firstChild.nodeType===3&&t.firstChild.nodeValue!=='Mon casino')t.firstChild.nodeValue='Mon casino'}return r}}
document.addEventListener('click',e=>{const a=e.target.closest('#mv [data-mvvis]'),r=e.target.closest('#mv [data-mvret]');if(!a&&!r)return;e.stopPropagation();e.preventDefault();if(r)return mvRetour();if(MVVIS)mvRetour();else mvVisite()},true);
{const st=document.createElement('style');st.textContent=`#mv.mvvis .mvnx,#mv.mvvis .mvsheet,#mv.mvvis #mvstrip,#mv.mvvis .mvctl [data-mvt],#mv.mvvis #mvpop{display:none!important}#mv.mvvis .mvctl [data-mvvis]{background:#f2b84b;color:#0d1623}
#mv .mvvisb{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 18px);z-index:6;display:flex;align-items:center;gap:10px;background:rgba(13,22,35,.92);color:#fff;border-radius:14px;padding:8px 8px 8px 14px;font:600 12px system-ui;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.35)}
#mv .mvvisb b{font-size:14px}#mv .mvvisb span{opacity:.65}#mv .mvvisb button{border:0;border-radius:10px;background:#f2b84b;color:#0d1623;font:800 13px system-ui;padding:8px 12px}`;document.head.appendChild(st)}
/* ===== RÉSERVES NATURELLES (son ask 11:14 : paysage de riche, pas tout entassé) : montagnes, sommets, glacier, forêt, jungle, îles et grandes dunes ne s'achètent pas ===== */
const MV_RES='MNGA'; /* 11:21 : forêt, jungle et dunes rouvertes, avec plus d'emplacements laissés à la nature */
function mvReserve(i,j){return MV_RES.includes(mvBio(i,j))}
window.mvRes=mvReserve;
{const a0=mvAchetables;mvAchetables=function(){const own=new Set(MVS.own);const o=a0.apply(this,arguments).filter(x=>{const [i,j]=x.k.split(',').map(Number);return !mvReserve(i,j)||own.has(x.k)});
 if(!MVS.cadeau&&o.length&&!o.some(x=>x.prix===0)){o.sort((a,b)=>a.prix-b.prix);o[0].prix=0;o[0].ok=true;o[0].nom+=' (offert)'}return o}}
/* ===== TROUS DE NATURE (son ask 11:21) : dans chaque terrain, quelques emplacements restent boisés et ne se construisent pas (1 en ville, 2 à la campagne / plage / lac / désert, 3-4 en forêt, jungle, dunes) ===== */
const MV_NATN={C:1,V:1,H:1,P:2,B:2,L:2,D:2,K:2,E:3,F:4,J:4},MV_NATC={};
function mvNat(k,l){if(k===mvCasK())return false;if(!MV_NATC[k]){const [i,j]=k.split(',').map(Number),n=MV_NATN[mvBio(i,j)]||0;MV_NATC[k]=new Set([0,1,2,3,5,6,7,8].sort((a,b)=>mvRnd(i,j,a+40)-mvRnd(i,j,b+40)).slice(0,n))}return MV_NATC[k].has(l)&&!((MVS.lots[k]||[])[l])}
window.mvNat=mvNat;
{const pl1=mvPlaces;mvPlaces=function(c,o){return pl1(c,o).filter(p=>!(p.l>=0&&!p.occ&&mvNat(p.k,p.l)))}}
/* montgolfières retirées (son ask 11:22) : remboursées une fois */
(function(){if(MVS.noba)return;MVS.noba=1;const n=MVS.ba||0;if(n>0&&MV_ITEM.G){const rb=n*MV_ITEM.G[1];MVS.e+=rb;MVS.ba=0;MVS.h=MVS.h||[];MVS.h.unshift({t:Date.now(),x:rb,why:'· montgolfières retirées (remboursées)',a:[],na:0})}MVS.ba=0;mvSave()})();
{const L0=mvLuca;mvLuca=function(){const L=L0.apply(this,arguments);L.ba=0;return L}}
/* ===== ZONAGE (son ask 11:43 : « des gratte-ciel sur la plage, c'est pas too much ? ») : tours seulement en ville / village / port ; immeubles aussi à la campagne et au lac ; le reste (maisons, villas, pilotis…) partout où c'était permis ===== */
{const Z=(codes,bios)=>[...codes].forEach(c=>{if(MV_OK[c])MV_OK[c]=new Set([...MV_OK[c]].filter(b=>bios.includes(b)))});Z('Sψω','CVH');Z('ioιP','CVHPL')}

/* Luca : tours en ville, pilotis sur la plage et au lac, villas / manoirs ailleurs */
{const L1=mvLuca;mvLuca=function(){const L=L1.apply(this,arguments),ck=mvCasK();for(const k in L.lots){if(k===ck)continue;const [i,j]=k.split(',').map(Number),b=mvBio(i,j);
 L.lots[k]=L.lots[k].map((c,l)=>{if(!c)return c;const r=mvRnd(i,j,l+7);if('CVH'.includes(b))return'S';if(b==='B')return r<.75?'e':'κ';if(b==='L')return r<.5?'e':'κ';return r<.4?'M':r<.75?'κ':'v'})}L.cnt=mvCntDe(L.lots);return L}}
/* ===== MESSAGES « IL MANQUE » HARMONISÉS (son ask 11:44) : même bouton grisé avec cadenas que pour un niveau de casino insuffisant ; le toucher explique POURQUOI ===== */
function mvBtnManque(verbe,prix,quoi){return`<button type="button" class="mvgo" data-mvmanque="${prix}" data-q="${String(quoi).replace(/"/g,'')}" style="opacity:.5">${MVI.lock} ${verbe} · ${mvFmt(prix)}</button>`}
document.addEventListener('click',e=>{const q=e.target.closest('#mv [data-mvmanque]');if(!q)return;e.stopPropagation();e.preventDefault();const pr=+q.dataset.mvmanque;mvNote('Pour '+q.dataset.q+', il te manque '+mvFmt(Math.max(0,pr-MVS.e))+' (prix '+mvFmt(pr)+', tu as '+mvFmt(MVS.e)+').')},true);
/* ===== PILOTIS SUR L'EAU (son ask 11:45 : « le petit rond sur le sable fait cheap ; sur l'eau, et seulement à quelques endroits ») =====
   10 emplacements fixes au large de 5 terrains de plage (sud 7,12 / 8,12 / 9,12, est 12,5 / 12,6), reliés à la plage par un ponton.
   Stockés comme MVS.lots['~<terrain>'] (2 places), donc comptés dans habitants / mise / valeur comme les autres bâtiments. */
const MV_PILS=[['7,12',0,1,-2],['7,12',0,1,2],['8,12',0,1,-2],['8,12',0,1,2],['9,12',0,1,-2],['9,12',0,1,2],['12,5',1,0,-2],['12,5',1,0,2],['12,6',1,0,-2],['12,6',1,0,2]];window.MV_PILS=MV_PILS;
const mvPilL=(k,n)=>MV_PILS.filter(s=>s[0]===k).indexOf(n);
{const pl2=mvPlaces;mvPlaces=function(c,o){if(c!=='e')return pl2.apply(this,arguments);const own=new Set(MVS.own),R=[];MV_PILS.forEach(s=>{if(!own.has(s[0]))return;const k='~'+s[0],l=mvPilL(s[0],s);const L=MVS.lots[k]||[];if(!L[l])R.push({k,l});else if(o)R.push({k,l,occ:true})});return R}}
{const po2=mvPossible;mvPossible=function(c){if(c==='e')return MV_PILS.some(s=>MVS.own.includes(s[0]));return po2.apply(this,arguments)}}
{const r0=mvRec;mvRec=function(k){if(String(k).startsWith('~'))return;return r0.apply(this,arguments)}}
for(const b of 'BAHL')if(MV_OK.e)MV_OK.e.add(b);
(function(){if(MVS.pil0||!MVS.lots)return;MVS.pil0=1;let rb=0;for(const k in MVS.lots){if(k.startsWith('~'))continue;MVS.lots[k].forEach((c,l)=>{if(c==='e'){rb+=MV_ITEM.e[1];MVS.lots[k][l]=''}})}
 if(rb>0){MVS.e+=rb;MVS.h=MVS.h||[];MVS.h.unshift({t:Date.now(),x:rb,why:'· maisons sur pilotis déplacées sur l\'eau (remboursées)',a:[],na:0})}mvSave()})();
{const L2=mvLuca;mvLuca=function(){const L=L2.apply(this,arguments);for(const k in L.lots)L.lots[k]=L.lots[k].map(c=>c==='e'?'κ':c);MV_PILS.forEach(s=>{const k='~'+s[0];(L.lots[k]=L.lots[k]||new Array(9).fill(''))[mvPilL(s[0],s)]='e'});L.cnt=mvCntDe(L.lots);return L}}
/* ===== TEXTES À JOUR (son ask 11:48) : plus d'attrait d'attractions, d'équipements (éclair), d'hôtels ni de jauge de population ===== */
{const fm=c=>MV_HAB[c]?mvFmt(MV_HAB[c][1]):'',i9=mvInfo;mvInfo=function(k,ST){ST=ST||mvStats();
 if(k==='hab')return`<b>${MVI.hab}Habitants : ${(ST.hab||0).toLocaleString('fr-FR')}</b><p>Chaque logement accueille des habitants (tente +1, maison +4, immeuble +60…). Ils jouent tous au casino à chaque session.</p>`;
 if(k==='mise')return`<b>${typeof MVI_M!=='undefined'?MVI_M:''}Mise moyenne : ${mvFmt(Math.round(ST.moy||0))}</b><p>Ce que dépense en moyenne chaque joueur de ton île. Chaque logement a sa mise : tente ${fm('t')}, maison ${fm('h')}, villa ${fm('v')}, manoir ${fm('M')}.</p><p>Elle monte avec le niveau du casino (+5 % par niveau) et les lampadaires améliorés (+0,5 % le double, +1 % la lanterne).</p>`;
 if(k==='att'||k==='cli')return mvInfo('rec',ST);
 const r=i9.apply(this,arguments);return typeof r==='string'?r.replace(/Pour gagner plus : [^<]*/,'Pour gagner plus : plus d\'habitants, des logements plus riches, un casino plus grand.'):r}}
{const st=document.createElement('style');st.textContent=`#mvhud .mvj u{display:none!important}#mvhud .mvj.ko,#mvhud .mvj.pl{box-shadow:none!important}`;document.head.appendChild(st)}
/* ===== LAGON DE LUXE (son ask 11:51 : « un truc arrondi au max, comme les îles de luxe / Dubaï ») : remplace les 10 emplacements éparpillés.
   Un ponton circulaire au large de la plage sud (terrain 8,12), 12 villas sur pilotis tout autour, tournées vers le large. Stocké dans MVS.lots['~lagon'] (12 places). */
const MV_LAGON={k:'8,12',n:12};window.MV_LAGON=MV_LAGON;window.MV_PILS=null;
{const pl3=mvPlaces;mvPlaces=function(c,o){if(c!=='e')return pl3.apply(this,arguments);if(!MVS.own.includes(MV_LAGON.k))return[];const L=MVS.lots['~lagon']||[],R=[];for(let l=0;l<MV_LAGON.n;l++){if(!L[l])R.push({k:'~lagon',l});else if(o)R.push({k:'~lagon',l,occ:true})}return R}}
{const po3=mvPossible;mvPossible=function(c){if(c==='e')return MVS.own.includes(MV_LAGON.k);return po3.apply(this,arguments)}}
{const p0=mvPoser;mvPoser=function(c,p){if(p&&p.k==='~lagon'&&!MVS.lots['~lagon'])MVS.lots['~lagon']=new Array(MV_LAGON.n).fill('');return p0.apply(this,arguments)}}
(function(){if(MVS.lag0||!MVS.lots)return;MVS.lag0=1;let rb=0;for(const k in MVS.lots){if(!k.startsWith('~')||k==='~lagon')continue;MVS.lots[k].forEach(c=>{if(c==='e')rb+=MV_ITEM.e[1]});delete MVS.lots[k]}
 if(rb>0){MVS.e+=rb;MVS.h=MVS.h||[];MVS.h.unshift({t:Date.now(),x:rb,why:'· pilotis déplacés vers le lagon (remboursés)',a:[],na:0})}mvSave()})();
{const L3=mvLuca;mvLuca=function(){const L=L3.apply(this,arguments);for(const k in L.lots)if(k.startsWith('~'))delete L.lots[k];L.lots['~lagon']=new Array(MV_LAGON.n).fill('e');L.cnt=mvCntDe(L.lots);return L}}
/* ===== PLAGE DU FOND + EMPLACEMENTS DANS L'EAU (son ask 11:53) : la plage nord-est (12,5 / 12,6, collée à la forêt et aux montagnes) devient réserve ; aucun bâtiment sur un emplacement les pieds dans l'eau ===== */
{const MV_RESK=new Set(['12,5','12,6']);const r0=mvReserve;mvReserve=function(i,j){return MV_RESK.has(i+','+j)||r0(i,j)};window.mvRes=mvReserve}
const mvMouille=(k,l)=>{try{return!k.startsWith('~')&&l>=0&&window.MV3D&&MV3D.lotH&&MV3D.lotH(k,l)<.06}catch(e){return false}};
{const pl4=mvPlaces;mvPlaces=function(c,o){return pl4.apply(this,arguments).filter(p=>p.occ||!mvMouille(p.k,p.l))}}
{const L4=mvLuca;mvLuca=function(){const L=L4.apply(this,arguments);for(const k in L.lots){const [i,j]=k.split(',').map(Number);if(!k.startsWith('~')&&mvReserve(i,j)){delete L.lots[k];L.own=L.own.filter(x=>x!==k);continue}if(!k.startsWith('~'))L.lots[k]=L.lots[k].map((c,l)=>c&&mvMouille(k,l)?'':c)}L.cnt=mvCntDe(L.lots);return L}}
/* ===== ZONAGE v2 (son ask 11:57) : plus de tours au CENTRE (tout terrain à ≤ 3 cases du casino, sauf plage) ; villas avec piscine seulement sur les terrains vallonnés des extrémités (> 3 cases, désert, canyon, dunes, forêt, jungle, lac, campagne) ; rien de tout ça sur le sable ===== */
const MV_TOURS='Sψωioι'+'P',mvDistCas=k=>{const [i,j]=k.split(',').map(Number),[ci,cj]=mvCasK().split(',').map(Number);return Math.max(Math.abs(i-ci),Math.abs(j-cj))};
for(const c of MV_TOURS)if(MV_OK[c])'CVHPFLDKEJ'.split('').forEach(b=>MV_OK[c].add(b));
if(MV_OK['κ'])MV_OK['κ']=new Set('PFLDKEJ'.split(''));
function mvZoneOk(c,k){if(k.startsWith('~'))return true;const [i,j]=k.split(',').map(Number),b=mvBio(i,j),d=mvDistCas(k);
 if(MV_TOURS.includes(c)){if(b==='B')return false;if('Sψω'.includes(c))return'CVH'.includes(b)||d<=3;return'CVHPL'.includes(b)||d<=3}
 if(c==='κ')return b!=='B'&&d>3;return true}
{const pl5=mvPlaces;mvPlaces=function(c,o){return pl5.apply(this,arguments).filter(p=>mvZoneOk(c,p.k))}}
{const L5=mvLuca;mvLuca=function(){const L=L5.apply(this,arguments),ck=mvCasK();for(const k in L.lots){if(k===ck||k.startsWith('~'))continue;const [i,j]=k.split(',').map(Number),b=mvBio(i,j),d=mvDistCas(k);
 L.lots[k]=L.lots[k].map((c,l)=>{if(!c)return c;const r=mvRnd(i,j,l+11);if(b==='B')return'';if('CVH'.includes(b)||d<=3)return'S';return r<.45?'κ':r<.75?'M':'v'})}L.cnt=mvCntDe(L.lots);return L}}
/* ===== PLAGES SANS CONSTRUCTION (son ask 12:41 : l'eau trop proche des maisons) : aucun bâtiment sur un terrain de plage ; plages non achetables sauf celle du lagon ; bâtiments déjà posés remboursés une fois ===== */
for(const c in MV_OK)if(c!=='e'&&MV_OK[c]&&MV_OK[c].delete)MV_OK[c].delete('B');
{const z0=mvZoneOk;mvZoneOk=function(c,k){if(!k.startsWith('~')){const [i,j]=k.split(',').map(Number);if(mvBio(i,j)==='B')return false}return z0.apply(this,arguments)}}
{const a1=mvAchetables;mvAchetables=function(){const own=new Set(MVS.own);return a1.apply(this,arguments).filter(x=>{const [i,j]=x.k.split(',').map(Number);return mvBio(i,j)!=='B'||x.k===MV_LAGON.k||own.has(x.k)})}}
(function(){if(MVS.plage0||!MVS.lots)return;MVS.plage0=1;let rb=0;for(const k in MVS.lots){if(k.startsWith('~'))continue;const [i,j]=k.split(',').map(Number);if(mvBio(i,j)!=='B')continue;MVS.lots[k]=MVS.lots[k].map(c=>{if(c&&MV_ITEM[c]){rb+=MV_ITEM[c][1];return''}return c})}
 if(rb>0){MVS.e+=rb;MVS.h=MVS.h||[];MVS.h.unshift({t:Date.now(),x:rb,why:'· bâtiments retirés des plages (remboursés)',a:[],na:0});MVS.ver=(MVS.ver||0)+1;try{MVS.cnt=mvCntDe(MVS.lots)}catch(e){}}mvSave()})();
/* ===== PAS DE MAISON AU BORD DE L'EAU (son ask 12:44 : encore des maisons « sur la plage » chez Luca) : un emplacement dont l'eau est à moins de ~2,3 m est refusé (sauf lac, où les villas au bord sont voulues) ; Luca en tient compte ; bâtiments déjà posés à ces endroits remboursés une fois ===== */
const mvBordEau=(k,l)=>{try{if(k.startsWith('~')||!window.MV3D||!MV3D.lotEau)return false;const [i,j]=k.split(',').map(Number);if(mvBio(i,j)==='L')return false;return MV3D.lotEau(k,l)<-.02}catch(e){return false}};
{const pl6=mvPlaces;mvPlaces=function(c,o){return pl6.apply(this,arguments).filter(p=>p.occ||!mvBordEau(p.k,p.l))}}
{const L6=mvLuca;mvLuca=function(){const L=L6.apply(this,arguments),ck=mvCasK();for(const k in L.lots){if(k===ck||k.startsWith('~'))continue;L.lots[k]=L.lots[k].map((c,l)=>c&&mvBordEau(k,l)?'':c)}L.cnt=mvCntDe(L.lots);return L}}
function mvSansBord(){if(MVS.eau0||!window.MV3D||!MV3D.lotEau||!MVS.lots)return;MVS.eau0=1;let rb=0;const ck=mvCasK();for(const k in MVS.lots){if(k===ck||k.startsWith('~'))continue;MVS.lots[k]=MVS.lots[k].map((c,l)=>{if(c&&MV_ITEM[c]&&mvBordEau(k,l)){rb+=MV_ITEM[c][1];return''}return c})}
 if(rb>0){MVS.e+=rb;MVS.h=MVS.h||[];MVS.h.unshift({t:Date.now(),x:rb,why:'· bâtiments au bord de l\'eau retirés (remboursés)',a:[],na:0});MVS.ver=(MVS.ver||0)+1;try{MVS.cnt=mvCntDe(MVS.lots);MV3D.refresh(true)}catch(e){}}mvSave()}
setInterval(()=>{if(!MVVIS)mvSansBord()},3000);
/* cadenas du bouton « il manque » à taille fixe (son écran 13:39 : cadenas géant sur « Agrandir ») */
{const st=document.createElement('style');st.textContent='[data-mvmanque] svg,[data-mvmanque] .mvic{width:16px!important;height:16px!important;display:inline-block;vertical-align:-3px;margin-right:4px;flex:none}[data-mvmanque]{display:flex;align-items:center;justify-content:center;gap:2px}';document.head.appendChild(st)}
/* aperçu du prochain niveau en GRAND (son ask 13:41) : casino et bâtiments */
{const st=document.createElement('style');st.textContent='#mvpop .mvupg img{width:92px!important;height:92px!important;border-radius:12px}#mvpop .mvupg{padding:8px}';document.head.appendChild(st)}
/* ===== QUIZ : BOUTON « MOYEN » (son ask 14/12 16:22) : bonne réponse mais incomplète. Compte comme réussie, série plafonnée à 1
   (poids 0,5 contre 1 pour un raté) : la question revient plus tôt qu'une maîtrisée, mais après les ratées et les jamais vues ===== */
function qzMoyBtn(){const k=document.querySelector('#app .act .row button[data-act="res"][data-v="0"]');if(!k||k.parentNode.querySelector('[data-moy]'))return;
 const b=document.createElement('button');b.className='b xl qzmoy';b.dataset.act='res';b.dataset.v='1';b.dataset.moy='1';b.textContent='≈ Moyen';k.after(b)}
new MutationObserver(qzMoyBtn).observe(document.getElementById('app')||document.body,{childList:true,subtree:true});qzMoyBtn();
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-act="res"][data-moy]');if(!b)return;ev.stopPropagation();ev.preventDefault();
 try{const cur=next(),q=byId(cur);if(!q)return;sess.log.push({id:cur,prev:{seen:q.seen,ok:q.ok,ko:q.ko,streak:q.streak,last:q.last,archived:q.archived}});
  sess.res[cur]=true;q.seen++;q.ok=(q.ok||0)+1;q.moy=(q.moy||0)+1;q.last=Date.now();q.streak=Math.min(q.streak||0,1);
  shown=false;save();if(!next())finish();render()}catch(e){console.warn(e)}},true);
{const st=document.createElement('style');st.textContent='#app .act .row .qzmoy{background:#e9a23b;color:#1b1200;border-color:#e9a23b}';document.head.appendChild(st)}
/* ===== STATS EN 3 GROUPES : Préflop / Table / Quiz (bloc du fil « table », en fin de fichier pour voir les constantes des ranges) =====
   Résumé en 3 tuiles en haut (une par groupe), on touche une tuile pour voir le détail de ce groupe seulement.
   Préflop : journal par jour localStorage quizpoker.rgj {date:{spotId:{n,s}}} (s = somme des notes 0/.25/.75/1 de rgRecord). */
window.SGC=1;
const SGK='quizpoker.rgj';let SGJ={};try{SGJ=JSON.parse(localStorage.getItem(SGK))||{}}catch(e){}
const sgSave=()=>{try{localStorage.setItem(SGK,JSON.stringify(SGJ))}catch(e){}};
try{if(!localStorage.getItem(SGK+'.init')){const d=today(),e=SGJ[d]=SGJ[d]||{};Object.entries((RGM&&RGM.h)||{}).forEach(([id,h])=>{if(h.length&&!e[id])e[id]={n:h.length,s:h.reduce((a,b)=>a+b,0)}});sgSave();localStorage.setItem(SGK+'.init','1')}}catch(e){}
if(typeof rgRecord==='function'&&!rgRecord._sg){const r0=rgRecord;rgRecord=function(q){try{if(RGd){const d=today(),e=SGJ[d]=SGJ[d]||{},x=e[RGd.id]=e[RGd.id]||{n:0,s:0};x.n++;x.s+=sgNote(q);sgSave()}}catch(e){}return r0.apply(this,arguments)};rgRecord._sg=1}
const sgPct=(a,n)=>n?Math.round(a/n*100):null;
const sgBar=(nom,p,ok,n,extra)=>{const w=p<90;return`<div class="thb"><span class="nm2"${w?' style="color:var(--ko);font-weight:700"':''}>${nom}</span><div class="bar"><i style="width:${p}%${w?';background:var(--ko)':''}"></i></div><span class="tpc">${p} % <small>(${ok}/${n})</small></span></div>${extra||''}`};
function sgPre(){const d0=tbDeb(tbPer()),id={};Object.entries(SGJ).forEach(([d,e])=>{if(d<d0)return;Object.entries(e).forEach(([k,x])=>{const y=id[k]=id[k]||{n:0,s:0};y.n+=x.n;y.s+=x.s})});
  const base={};Object.entries(id).forEach(([k,x])=>{const b=k.replace(/\d+$/,''),y=base[b]=base[b]||{n:0,s:0,ids:[]};y.n+=x.n;y.s+=x.s;y.ids.push(k)});
  const n=Object.values(id).reduce((a,x)=>a+x.n,0),s=Object.values(id).reduce((a,x)=>a+x.s,0);
  const weak=Object.keys(id).filter(k=>id[k].n&&id[k].s/id[k].n<.9);return{id,base,n,p:sgPct(s,n),weak}}
function sgQuiz(){const d0=tbDeb(tbPer()),H=S.hist.filter(h=>h.d>=d0),n=H.reduce((a,h)=>a+h.total,0),ok=H.reduce((a,h)=>a+h.ok,0);
  const th={};H.forEach(h=>Object.entries(h.th||{}).forEach(([t,x])=>{const e=th[t]=th[t]||{ok:0,n:0};e.ok+=x.ok;e.n+=x.n}));
  const ths=Object.keys(th).filter(t=>th[t].n).map(t=>({t,ok:th[t].ok,n:th[t].n,p:sgPct(th[t].ok,th[t].n)})).sort((a,b)=>{const o=S.tagOrder||[],x=o.indexOf(a.t),y=o.indexOf(b.t);return(x<0?999:x)-(y<0?999:y)});
  return{n,ok,p:sgPct(ok,n),ths,weak:ths.filter(x=>x.p<90)}}
function sgTable(){if(!TBR)return{n:0,p:null,weak:[]};const A=tbAgg().st;let n=0,ok=0;const weak=[];TBR.spots.forEach(s=>{const x=A[s.id];if(!x)return;const m=x.ok+x.ko;n+=m;ok+=x.ok;if(m&&x.ok/m<.9)weak.push(s.id)});return{n,p:sgPct(ok,n),weak}}
const SG_G=[['pre','Préflop','mains'],['table','Post-flop','mains']]; // Quiz retiré des stats (son choix 2026-12-13)
function rPreStats(P){const nb=k=>k.match(/\d+$/)[0];
  if(!P.n)return`<div class="card"><h2>Préflop</h2><p class="muted" style="margin:6px 0 0">Aucune main préflop sur cette période.</p></div>`;
  const bases=Object.keys(RGSP).filter(b=>P.base[b]);
  return`<div class="card"><h2>Préflop</h2><p class="muted" style="margin:2px 0 4px">Par spot, dans l'ordre des ranges. Le % compte « Range sue » et « Hésité » 100, « Raté » 75 moins 10 par case fausse, erreur 0. <b style="color:var(--ko)">En rouge</b> : sous 90 %. Touche un spot pour le détail par tapis.</p>
  ${bases.map(b=>{const x=P.base[b],p=sgPct(x.s,x.n),ids=x.ids.sort((u,v)=>nb(v)-nb(u));return`<details class="tdet" data-sp="rg-${b}"${tbDetOpen.has('rg-'+b)?' open':''}><summary>${sgBar(esc(RGSP[b][0]+' · '+RGSP[b][1]),p,Math.round(x.s),x.n)}</summary><div class="tdlist">${ids.map(k=>{const y=P.id[k],q=sgPct(y.s,y.n);return`<div class="tdrow${q<90?' ko':''}"><span class="tdtx">${nb(k)} BB</span><b>${q} % <small>(${Math.round(y.s)}/${y.n})</small></b></div>`}).join('')}</div></details>`}).join('')}
  ${P.weak.length?`<button class="b main xl" style="width:100%;margin-top:12px" data-sg="rgtravail">Travailler ${P.weak.length>1?'ces spots':'ce spot'} en préflop</button>`:''}</div>`}
function rQuizStats(Q){const streak=streakDays();
  return`<div class="card"><h2>Quiz</h2><p class="muted" style="margin:2px 0 0">${streak?`${streak} jour${streak>1?'s':''} d’affilée 🔥`:''}</p>${tbCourbe('q',tbQuizJours(),'questions')}
  ${Q.ths.length?`<h2 style="margin-top:16px">Par thème</h2><p class="muted" style="margin:2px 0 4px">Dans l'ordre du cours. <b style="color:var(--ko)">En rouge</b> : sous 90 %.</p>${Q.ths.map(x=>sgBar(esc(x.t||'Sans thème'),x.p,x.ok,x.n)).join('')}`:`<p class="muted">Aucune série sur cette période.</p>`}</div>`}
rStats=function(){
  let P={n:0,p:null,weak:[],id:{},base:{}};try{P=sgPre()}catch(e){}
  const T=sgTable(),Q=sgQuiz(),V={pre:P,table:T,quiz:Q};
  let g=TB.sg;if(!V[g]||!SG_G.some(x=>x[0]===g))g=SG_G.map(x=>x[0]).find(k=>V[k].n)||'table';
  const tiles=`<div class="sgt">${SG_G.map(([k,l,u])=>{const x=V[k],w=x.weak.length;return`<button class="sgtile${k===g?' on':''}" data-sg="g" data-id="${k}"><span class="sgn">${l}</span><span class="sgp" style="color:${x.p==null?'var(--muted)':x.p<90?'var(--ko)':'var(--ok)'}">${x.p==null?'–':x.p+' %'}</span><span class="sgs">${x.n} ${u}</span><span class="sgs"${w?' style="color:var(--ko);font-weight:700"':''}>${w?w+' à travailler':x.n?'objectif tenu':''}</span></button>`}).join('')}</div>`;
  let det='';try{det=g==='pre'?rPreStats(P):g==='table'?rTableStats():rQuizStats(Q)}catch(e){console.error(e)}
  return`${tbPerBar()}${tiles}${det}
  ${(()=>{if(typeof SY==='undefined'||!SY.token)return'';let p={};try{p=JSON.parse(localStorage.getItem('quizpoker.pub'))||{}}catch(e){}return p.err?`<div class="card" style="border-color:var(--ko)"><p class="muted" style="margin:0">⚠ Publication publique en échec : ${esc(p.err)}</p></div>`:''})()}${location.hash==='#synchro'?rSync():SY.token&&SY.err?`<div class="card" style="border-color:var(--ko)"><p class="muted" style="margin:0">⚠ Synchro en pause : ${esc(SY.err)}. Ouvre l’adresse du site suivie de <b>#synchro</b> pour la régler.</p></div>`:''}`};
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-sg]');if(!b||view!=='stats')return;
  if(b.dataset.sg==='g'){TB.sg=b.dataset.id;tbSave();rgR()}
  else if(b.dataset.sg==='rgtravail'){const P=sgPre();RGF.s=[...new Set(P.weak.map(k=>k.replace(/\d+$/,'')))];RGF.b=[...new Set(P.weak.map(k=>k.match(/\d+$/)[0]))];try{localStorage.setItem(RGK+'.f',JSON.stringify(RGF))}catch(e){}RGd=null;RGans=null;
    const n=document.querySelector('nav [data-rgnav]');if(n)n.click()}});
(function(){const st=document.createElement('style');st.textContent=`.sgt{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 0 12px}
.sgtile{display:flex;flex-direction:column;align-items:center;gap:1px;padding:9px 4px 8px;border-radius:12px;border:1px solid var(--line);background:var(--card,#fff);color:var(--ink);cursor:pointer;font:inherit}
.sgtile.on{border-color:var(--gold);box-shadow:0 0 0 2px var(--gold)}.sgn{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}.sgtile.on .sgn{color:var(--gold)}
.sgp{font-size:24px;font-weight:800;line-height:1.15}.sgs{font-size:11.5px;color:var(--muted);min-height:14px}`;document.head.appendChild(st)})();
try{if(view==='stats')rgR()}catch(e){console.error(e)}
/* terrains : juste « Terrain à vendre » (son ask 16/12 01:35 : « ville-campagne » n'a pas de sens, tout est collé) */
{const aT=mvAchetables;mvAchetables=function(){const r=aT.apply(this,arguments);try{(r||[]).forEach(x=>{if(x&&x.nom!==undefined)x.nom='Terrain à vendre'})}catch(e){}return r}}

/* ===== JACKPOTS (son ask 15/12 19:14-19:16) =====
   - Bonus des 10 sessions de travail du jour = « Jackpot » = 10 sessions de recette (avant : 5).
   - Jeu libre : 10 bonnes réponses d'affilée = 1/6 d'une session (avant 1/5) ; PAS de pièces par bonne réponse.
   - Jeu libre : jackpots au hasard sur chaque bonne réponse (hors session de travail) :
     mini 1/100 (= 1 session), grand 1/1 000 (= 10 sessions), méga 1/10 000 (= 100 sessions). Compteurs dans MVS.jp. ===== */
const MV_JP=[{k:'mega',p:1e-4,x:100,t:'Méga jackpot'},{k:'grand',p:1e-3,x:10,t:'Grand jackpot'},{k:'mini',p:1e-2,x:1,t:'Mini jackpot'}];
Object.defineProperty(MVGAIN,'serie',{get:()=>Math.max(20,mvNice(mvSessMoy()/6)),set:()=>{},configurable:true});
Object.defineProperty(MVGAIN,'objectif',{get:()=>Math.max(1000,mvNice(mvSessMoy()*10)),set:()=>{},configurable:true});
/* par jour : 10 sessions × régularité moyenne (10,675) + Jackpot du jour (10 sessions) */
mvJour=function(m){const x=Math.round(m*20.675);return typeof mvNice==="function"?mvNice(x):x};
{const o0=pcObjFete;pcObjFete=function(){const r=o0.apply(this,arguments);try{const d=document.querySelector('#pcfin .pcobj');if(d){const t=d.querySelector('.pcot');if(t)t.textContent='Jackpot !';const s=d.querySelector('.pcob small');if(s)s.textContent='Jackpot'}}catch(e){}return r}}
{const p5=mvPanel;mvPanel=function(){const r=p5.apply(this,arguments);try{document.querySelectorAll('#mv .mvdim').forEach(p=>{if(/série de 10/.test(p.textContent))p.innerHTML=`10 sessions avec les bonus (régularité et Jackpot du jour). En plus, en jeu libre : <b>+${mvFmt(MVGAIN.serie)}</b> par série de 10 bonnes réponses, et des jackpots au hasard.`})}catch(e){}return r}}
function mvJackpotFete(j,x){document.getElementById('mvjp')?.remove();const d=document.createElement('div');d.id='mvjp';
 const C='<svg viewBox="0 0 20 20" width="22" height="22"><circle cx="10" cy="10" r="9" fill="#f2b84b" stroke="#c98a12" stroke-width="1.5"/><text x="10" y="14" font-size="10" font-weight="800" text-anchor="middle" fill="#7a4d00">€</text></svg>';
 const n=j.k==='mega'?7:j.k==='grand'?5:3;
 d.innerHTML=`<div class="pcobj mvjpc mvjp-${j.k}"><div class="mvjpco">${C.repeat(n)}</div><div class="pcot">${j.t} !</div><div class="pcos">Jeu libre · ${FLN[j.g]||''}</div><div class="pcob"><small>Gagné</small><b>+0</b></div></div>`;
 document.body.appendChild(d);const b=d.querySelector('.pcob b'),t0=performance.now()+500,D=j.k==='mini'?900:1600;const stp=t=>{const q=Math.max(0,Math.min(1,(t-t0)/D)),e=1-Math.pow(1-q,3);b.textContent='+'+mvFmt(Math.round(x*e));if(q<1)requestAnimationFrame(stp);else b.classList.add('mvpop')};requestAnimationFrame(stp);
 const f=document.createElement('div');f.className='pcconf';const K=['#f2b84b','#00a2c0','#e0577f','#6ac46a','#ffffff','#f47230'],N=j.k==='mega'?140:j.k==='grand'?90:40;
 for(let i=0;i<N;i++){const s=document.createElement('i');s.style.left=Math.random()*100+'%';s.style.background=K[i%K.length];s.style.animationDelay=(Math.random()*1.2)+'s';s.style.animationDuration=(2.2+Math.random()*1.6)+'s';s.style.setProperty('--dx',(Math.random()*160-80)+'px');s.style.setProperty('--r',(Math.random()*900-450)+'deg');if(i%3==0)s.style.borderRadius='50%';f.appendChild(s)}
 document.body.appendChild(f);setTimeout(()=>f.remove(),5200);try{navigator.vibrate&&navigator.vibrate(j.k==='mini'?[60,60,120]:[80,60,80,60,80,60,240])}catch(e){}
 const fin=()=>{d.classList.add('out');setTimeout(()=>d.remove(),400)};d.addEventListener('click',fin);setTimeout(fin,j.k==='mini'?3200:5200)}
{const a1=flAdd;flAdd=function(k,win){const before=FL[k]?FL[k].c:0,x=a1.apply(this,arguments);try{if(win&&!(PC&&PC.step&&PC.step!=='fin')){const r=Math.random();let a=0;const j=MV_JP.find(z=>(a+=z.p)>r);
  MVS.jp=MVS.jp||{};if(j){const g=Math.max(100,mvNice(mvSessMoy()*j.x));MVS.jp[j.k]=(MVS.jp[j.k]||0)+1;window.MVnoToast=1;try{mvGain(g,'· '+j.t.toLowerCase()+' ('+(FLN[k]||k)+')')}finally{window.MVnoToast=0}
   const f=FL[k],serie=f&&f.c>0&&f.c%10===0;setTimeout(()=>mvJackpotFete(Object.assign({g:k},j),g),serie?3200:200)}}}catch(e){console.warn(e)}return x}}
(function(){const s=document.createElement('style');s.textContent=`#mvjp{position:fixed;left:50%;top:calc(90px + env(safe-area-inset-top));transform:translateX(-50%);z-index:99998;width:min(300px,calc(100% - 40px));animation:mvcfin .3s ease-out;transition:opacity .4s,transform .4s}
#mvjp.out{opacity:0;transform:translate(-50%,-12px)}#mvjp .mvjpc{margin:0;box-shadow:0 12px 34px rgba(0,0,0,.4),0 0 0 2px #e9b440 inset}
#mvjp .mvjpco{display:flex;justify-content:center;gap:2px;animation:pcotrk .9s .1s cubic-bezier(.2,1.6,.4,1) both}
#mvjp .pcos{font-size:12px;opacity:.75}#mvjp.mvjp-grand .pcot,#mvjp .mvjp-grand .pcot{font-size:22px}#mvjp .mvjp-mega .pcot{font-size:25px}
#mvjp .mvjp-mega{background:linear-gradient(160deg,#fff7d6,#ffd25a 45%,#e0577f)}`;document.head.appendChild(s)})();

/* ===== CHIFFRES DU HAUT DE L'ÎLE COHÉRENTS (son ask 16/12 01:29 : « 12 personnes × 144 € ≠ 3 600 € ») =====
   Le compteur de personnes montre « habitants +joueurs de passage » (ex. 12 +13) : (12+13) × mise = recette. v2 16/12 01:40 après sa remarque (il voyait encore 12 : le bloc avait été écrasé par un autre fil).
   Recette affichée = joueurs × mise moyenne (exactement le produit). La vraie recette d'une session varie un peu (chance ±, bonus régularité du jour) : dit dans l'info. Économie inchangée. */
function mvJoueurs(ST){return Math.round(ST.clients||0)}
function mvRecBase(ST){return mvJoueurs(ST)*Math.round(ST.moy||0)}
{const pJ=mvPanel;mvPanel=function(){const x=pJ.apply(this,arguments);try{const hd=document.querySelector('#mv #mvhud');if(hd&&!MVVIS){const ST=mvStats(),h=hd.querySelector('[data-mvinfo="hab"] em'),r=hd.querySelector('[data-mvinfo="rec"] em'),m=hd.querySelector('[data-mvinfo="mise"] em');
 if(h){const pc=Math.round(ST.passants||0),hb=Math.max(0,mvJoueurs(ST)-pc);h.innerHTML=f0(hb)+(pc?'<small> +'+f0(pc)+'</small>':'')}if(m)m.textContent=mvK(Math.round(ST.moy||0));if(r)r.textContent=mvK(mvRecBase(ST))}}catch(e){}return x}}
mvEvoVal=function(){const ST=mvStats(),F=mvFourch(ST);return{e:MVS.e,hab:mvJoueurs(ST),mise:Math.round(ST.moy||0),rec:mvRecBase(ST),jour:mvJour(F.moy||0)}};
{const iJ=mvInfo;mvInfo=function(k,ST){ST=ST||mvStats();if(k==='hab'||k==='mise'||k==='rec'){const j=mvJoueurs(ST),pc=Math.round(ST.passants||0),hb=Math.max(0,j-pc),mo=Math.round(ST.moy||0),F=mvFourch(ST),bo=Math.round((F.b-1)*100);
  return`<b>${MVI.coin}${f0(j)} joueurs × ${mvFmt(mo)} = ${mvFmt(j*mo)} par session</b><p>À chaque session de travail finie, <b>${f0(j)} personnes</b> viennent jouer dans ton casino : ${f0(hb)} habitant${hb>1?'s':''} de ton île et ${f0(pc)} joueur${pc>1?'s':''} de passage. Chacun mise en moyenne <b>${mvFmt(mo)}</b>.</p><p>Pour gagner plus : des logements (plus d'habitants, et les beaux logements misent plus) et un casino plus grand (plus de places, joueurs de passage plus riches).</p><p class="mvdim">Chaque session varie un peu (affluence et chance)${bo>0?`, + ${bo} % de bonus régularité aujourd'hui`:', + 1,5 % de bonus par session déjà faite dans la journée'}.</p>`}
 return iJ.apply(this,arguments)}}

/* ===== AMÉLIORATIONS LOGIQUES + CHANTIER (son ask 16/12 01:57 : « on ne transforme pas une tente en cabane dans la vraie vie ») =====
   Une amélioration = un vrai geste sur le MÊME bâtiment, avec son verbe : tente → campement (planter d'autres tentes), cabane → chalet (agrandir),
   maisonnette → maison (ajouter un étage), maison → villa (agrandir), villa → villa avec piscine (creuser une piscine, seulement là où elle est permise),
   petit immeuble → appartements → immeuble (surélever). Le reste ne s'améliore pas : on vend et on construit autre chose.
   Chaque amélioration lance l'animation de chantier 3D (MV3D.chantier, ~3 s). ===== */
['t','c','y','θ','h','k','v','a','e','ι','o','i','S','M','P','κ','ψ','ω'].forEach(c=>{delete MV_UPG[c]});
Object.assign(MV_UPG,{t:'y',c:'k',θ:'h',h:'v',v:'κ',ι:'o',o:'i'});
const MV_UPV={t:'Planter d’autres tentes',c:'Agrandir en chalet',θ:'Ajouter un étage',h:'Agrandir en villa',v:'Creuser une piscine',ι:'Surélever',o:'Surélever'};
mvUpgOf=(function(u0){return function(k,l){const u=u0.apply(this,arguments);try{if(u&&!u.eq&&typeof mvZoneOk==='function'&&!mvZoneOk(u.n,k))return null}catch(e){}return u}})(mvUpgOf);
{const pV=mvPanel;mvPanel=function(){const x=pV.apply(this,arguments);try{const pp=document.querySelector('#mv #mvpop');if(pp&&MVpop&&MVpop.t==='lot'){const c=(MVS.lots[MVpop.k]||[])[MVpop.l],vb=MV_UPV[c];
 if(vb)pp.querySelectorAll('[data-mvupg],[data-mvupglk],[data-mvmanque]').forEach(b=>{b.innerHTML=b.innerHTML.replace('Améliorer',vb)})}}catch(e){}return x}}
mvUpg=(function(g0){return function(k,l){const c0=(MVS.lots[k]||[])[l],e0=MVS.e;const r=g0.apply(this,arguments);try{const c1=(MVS.lots[k]||[])[l];if(c1&&c1!==c0&&MVS.e<e0&&window.MV3D&&MV3D.chantier)setTimeout(()=>{try{MV3D.refresh(true);MV3D.chantier(k,l)}catch(e){}},60)}catch(e){}return r}})(mvUpg);

/* ===== LOGEMENTS RENTABLES DANS L'ORDRE (son ask 16/12 02:05 : « le campement rapporte plus que la cabane, pas normal ») =====
   Mise par habitant revue pour que chaque logement plus cher rapporte plus (habitants × mise croissant avec le prix),
   et que chaque amélioration rapporte toujours plus. Nombre d'habitants par logement inchangé (tente 1, cabane 2…). */
{const MZ={t:30,y:30,c:60,a:70,θ:80,h:90,k:110,v:150,e:400,ι:70,κ:200,o:75,M:450,i:80,P:130,S:100,ψ:116,ω:124};for(const c in MZ)if(MV_HAB[c])MV_HAB[c][1]=MZ[c]}

/* ===== FICHE DU CASINO ALLÉGÉE (son ask 16/12 02:15 : « trop de blabla ; mets plutôt Capacité maximum …… et nombre de personnes ») =====
   Lignes à petits points : capacité maximum, joueurs par session, mise moyenne, recette par session. Agrandir : capacité du niveau suivant seulement. */
{const pC=mvPanel;mvPanel=function(){const x=pC.apply(this,arguments);try{const pp=document.querySelector('#mv #mvpop');if(!pp||MVVIS)return x;const cd=pp.querySelector('.mvcard');if(!cd||!/Recette par session/.test(cd.textContent))return x;
 const ST=mvStats(),n=mvCasN()||1,j=Math.round(ST.clients||0),mo=Math.round(ST.moy||0),R=(a,b)=>`<div class="mvdl"><span>${a}</span><i></i><b>${b}</b></div>`;
 cd.innerHTML=R('Capacité maximum',f0(ST.places)+' personnes')+R('Mise moyenne',mvFmt(mo))+R('Recette par session',mvFmt(j*mo));cd.classList.add('mvdlc');
 const cg=pp.querySelector('.mvcag');if(cg&&MV_CAS[n+1])cg.innerHTML=`<span>Capacité : ${f0(MV_CAS[n+1][0])} personnes</span><span style="display:block;margin-top:2px">Prix : <b style="color:#f2b84b">${mvFmt(MV_ITEM[mvCC(n+1)][1])}</b></span>`;
 pp.querySelectorAll('.mvdeb>small:first-child,.mvdeb .mvgn').forEach(e=>e.remove())}catch(e){}return x}}
(function(){const s=document.createElement('style');s.textContent=`#mvpop .mvdlc{padding:8px 12px}#mvpop .mvdl{display:flex;align-items:baseline;gap:6px;font-size:14px;line-height:1.9}
#mvpop .mvdl span{opacity:.85;white-space:nowrap}#mvpop .mvdl i{flex:1;border-bottom:2px dotted rgba(255,255,255,.28);transform:translateY(-4px)}#mvpop .mvdl b{white-space:nowrap}`;document.head.appendChild(s)})();
/* casino plein (son ask 16/12 02:16) : la priorité est d'agrandir le casino → les constructions possibles n'affichent QUE l'agrandissement */
mvProchains=(function(p0){return function(){try{if(MVVIS)return p0.apply(this,arguments);const ST=mvStats(),n=mvCasN()||1;if(!(ST.plein||ST.pot>ST.places)||!MV_CAS[n+1])return p0.apply(this,arguments);
 const c=mvCC(n+1),p=MV_ITEM[c][1],e=MVS.e,u=mvTh(c),im=u?`<img src="${u}" alt="">`:`<i class="mvpq">${MVI.coin}</i>`;
 const bas=p<=e?`<em><span>tu peux l'agrandir</span><span class="pk">${mvFmt(p)}</span></em>`:`<u><s style="width:${Math.min(100,e/p*100).toFixed(1)}%"></s></u><em><span>il manque ${mvFmt(p-e)}</span><span>${mvFmt(p)}</span></em>`;
 return`<div class="mvsol"><span>Constructions possibles</span><b>${MVI.coin}${mvFmt(e)}</b></div><div class="mvpx ${p<=e?'ok':'nx'}">${im}<div class="mvpm"><b>${MV_ITEM[c][0]}</b>${bas}</div></div>`}catch(x){return p0.apply(this,arguments)}}})(mvProchains);

/* ===== ÎLE 100 % AUTOMATIQUE (son ask 16/12 11:07-11:16) =====
   « On achète systématiquement le 1er truc possible tout le temps (terrain, bâtiment, amélioration ; casino en priorité s'il est plein),
   et tous les bâtiments peuvent s'améliorer entre eux en payant la différence. » But : finir comme l'île de Luca (100 %).
   - mvAuto() : boucle d'achats, appelée à chaque gain (mvAchete, appelé par mvGain) et au chargement.
   - Échelle des logements = tous les logements de la boutique triés par prix ; un logement monte au suivant AUTORISÉ à cet endroit
     (biome MV_OK, zonage mvZoneOk, débloqué par le niveau du casino) en payant la différence. Pas de vente.
   - Casino plein et niveau suivant existant : on garde l'argent pour l'agrandir (rien d'autre n'est acheté).
   - L'île de Luca = « jeu fini » : sur chaque emplacement, le logement le plus cher autorisé (tours torsadées au centre, manoirs ailleurs).
   - Plus de boutons Acheter / Améliorer / Vendre / boutique : tout est automatique. ===== */
function mvEchelle(){return mvLad().filter(c=>mvCatOf(c)==='hab'&&c!=='e'&&MV_HAB[c]).sort((a,b)=>MV_ITEM[a][1]-MV_ITEM[b][1])}
function mvOkIci(n,k,l,deb){try{if(!MV_OK[n]||!MV_OK[n].has(mvBioK(k)))return false;if(typeof mvZoneOk==='function'&&!mvZoneOk(n,k))return false;if(deb&&!mvDebloque(n))return false;if(typeof mvBordEau==='function'&&mvBordEau(k,l))return false;return true}catch(e){return false}}
function mvSuivant(c,k,l){const E=mvEchelle(),p=MV_ITEM[c][1];return E.find(n=>MV_ITEM[n][1]>p&&mvOkIci(n,k,l,true))||null}
function mvCandidats(){const ST=mvStats(),n=mvCasN()||1,C=[];
 if(MV_CAS[n+1]){const pr=MV_ITEM[mvCC(n+1)][1];if(ST.plein||ST.pot>ST.places)return[{t:'cas',p:pr,nom:MV_ITEM[mvCC(n+1)][0],c:mvCC(n+1),prio:1}];C.push({t:'cas',p:pr,nom:MV_ITEM[mvCC(n+1)][0],c:mvCC(n+1)})}
 const ck=mvCasK();for(const k in MVS.lots){if(k===ck||k.startsWith('~'))continue;(MVS.lots[k]||[]).forEach((c,l)=>{if(!c||!MV_HAB[c])return;const s=mvSuivant(c,k,l);if(s)C.push({t:'upg',k,l,c:s,de:c,p:MV_ITEM[s][1]-MV_ITEM[c][1],nom:MV_ITEM[c][0]+' → '+MV_ITEM[s][0]})})}
 const neuf=mvEchelle().find(c=>mvDebloque(c)&&mvPlaces(c,false).length);if(neuf)C.push({t:'new',c:neuf,p:MV_ITEM[neuf][1],nom:MV_ITEM[neuf][0]});
 else{const t=(mvAchetables()||[]).sort((a,b)=>a.prix-b.prix)[0];if(t)C.push({t:'ter',k:t.k,p:t.prix,nom:'Terrain'})}
 return C.sort((a,b)=>a.p-b.p)}
let MVautoT=0;function mvAuto(){const a=[];if(MVVIS)return a;const T0=performance.now();let reste=false;try{for(let it=0;it<3000;it++){if(performance.now()-T0>120){reste=true;break}const C=mvCandidats(),x=C[0];if(!x||MVS.e<x.p)break;
  if(x.t==='cas'){const n=mvCasN()||1,m=n+1,k=mvCasK(),L=MVS.lots[k];let rb=0;MVS.e-=x.p;if(m>=4){L.forEach(c=>{if(c&&!/\d/.test(c))rb+=MV_ITEM[c][1]});L.fill('')}else L.forEach((c,l)=>{if(/\d/.test(c||''))L[l]=''});L[4]=mvCC(m);MVS.e+=rb;MVS.cnt[mvCC(m)]=1;mvRec(k,m>=4?-1:4)}
  else if(x.t==='upg'){MVS.e-=x.p;MVS.lots[x.k][x.l]=x.c;MVS.cnt[x.c]=(MVS.cnt[x.c]||0)+1;mvRec(x.k,x.l)}
  else if(x.t==='new'){const p=mvPlaces(x.c,false)[0];if(!p)break;MVS.e-=x.p;MVS.cnt[x.c]=(MVS.cnt[x.c]||0)+1;mvPoser(x.c,p)}
  else if(x.t==='ter'){MVS.e-=x.p;MVS.own.push(x.k);MVS.lots[x.k]=MVS.lots[x.k]||new Array(9).fill('');mvRec(x.k,-1)}
  a.push(x.nom)}
 if(a.length){MVS.v=mvValeur();MVS.ver=(MVS.ver||0)+1;mvSave()}}catch(e){console.warn(e)}
 if(reste&&!MVautoT)MVautoT=setTimeout(()=>{MVautoT=0;const b=mvAuto();if(b.length){try{window.MV3D&&MV3D.refresh()}catch(e){}try{mvPanel()}catch(e){}}},60);return a}
mvAchete=mvAuto;
/* prochain achat automatique (ligne en bas de l'île + bandeau des constructions) */
function mvProchain(){try{return mvCandidats()[0]||null}catch(e){return null}}
mvProchains=function(){try{if(MVVIS)return'';const x=mvProchain();if(!x)return'';const e=MVS.e,c=x.t==='ter'?'':x.c,u=c?mvTh(c):'',im=u?`<img src="${u}" alt="">`:`<i class="mvpq">${MVI.coin}</i>`;
 return`<div class="mvsol"><span>Prochain achat</span><b>${MVI.coin}${mvFmt(e)}</b></div><div class="mvpx nx">${im}<div class="mvpm"><b>${x.nom}</b><u><s style="width:${Math.min(100,e/x.p*100).toFixed(1)}%"></s></u><em><span>il manque ${mvFmt(Math.max(0,x.p-e))}</span><span>${mvFmt(x.p)}</span></em></div></div>`}catch(e){return''}};
{const pA=mvPanel;mvPanel=function(){const r=pA.apply(this,arguments);try{const m=document.getElementById('mv');if(m&&!MVVIS){let d=m.querySelector('#mvauto');const x=mvProchain();
 if(!x){d&&d.remove();return r}if(!d){d=document.createElement('div');d.id='mvauto';m.appendChild(d)}const p=Math.min(100,MVS.e/x.p*100);
 d.innerHTML=`<small>Prochain</small><b>${x.nom}</b><u><s style="width:${p.toFixed(1)}%"></s></u><em>il manque ${mvFmt(Math.max(0,x.p-MVS.e))}</em>`}}catch(e){}return r}}
/* l'île de Luca = le jeu fini : le logement le plus cher autorisé partout */
mvLuca=(function(L0){return function(){const L=L0.apply(this,arguments),ck=mvCasK(),E=mvEchelle().slice().reverse();for(const k in L.lots){if(k===ck||k.startsWith('~'))continue;
 L.lots[k]=L.lots[k].map((c,l)=>{if(!c||!MV_HAB[c])return c;return E.find(n=>mvOkIci(n,k,l,false))||c})}L.cnt=mvCntDe(L.lots);return L}})(mvLuca);
MVMAX=0;
(function(){const s=document.createElement('style');s.textContent=`#mv #mvpop [data-mvupg],#mv #mvpop [data-mvupglk],#mv #mvpop [data-mvsell],#mv #mvpop [data-mvsellko],#mv #mvpop [data-mvmanque],#mv #mvpop [data-mvcas],#mv #mvpop .mvgo,#mv #mvstrip,#mv .mvbar,#mv [data-mvshop],#mv #mvnx,#mv [data-mv="nx"]{display:none!important}
#mvauto{position:absolute;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 18px);z-index:4;padding:7px 12px 8px;border-radius:12px;background:rgba(13,22,35,.82);color:#fff;font:12px system-ui;pointer-events:none}
#mvauto small{opacity:.65;text-transform:uppercase;letter-spacing:.04em;font-size:10px;margin-right:6px}#mvauto b{font-size:13px}#mvauto u{display:block;height:4px;border-radius:2px;background:rgba(255,255,255,.18);margin:5px 0 3px;overflow:hidden}#mvauto s{display:block;height:100%;background:#f2b84b}#mvauto em{font-style:normal;opacity:.75;font-size:11px}`;document.head.appendChild(s)})();
setTimeout(()=>{try{const a=mvAuto();if(a.length)try{mvPanel()}catch(e){}}catch(e){}},1500);
{const gA=mvGain;mvGain=function(){const r=gA.apply(this,arguments);try{const a=mvAuto();if(a.length){try{window.MV3D&&MV3D.refresh()}catch(e){}try{mvPanel()}catch(e){}}if(Array.isArray(r))r.push(...a)}catch(e){}return r}}
/* fiche d'un bâtiment en lecture seule (son ask 16/12 11:19-11:20) : nom, valeur, personnes, mise, prochain bâtiment ; plus de Pivoter / Déplacer / Vendre / Améliorer */
{const pI=mvPanel;mvPanel=function(){const r=pI.apply(this,arguments);try{const pp=document.querySelector('#mv #mvpop');if(!pp||MVVIS||!MVpop)return r;const X='<button type="button" class="mvx" data-mvpopx aria-label="Fermer">✕</button>',R=(a,b)=>`<div class="mvdl"><span>${a}</span><i></i><b>${b}</b></div>`,th=c=>{const u=mvTh(c);return u?`<img src="${u}" alt="">`:''};
 if(MVpop.t==='lot'){const c=(MVS.lots[MVpop.k]||[])[MVpop.l];if(!c||!MV_ITEM[c]||/\d/.test(c))return r;const H=MV_HAB[c],s=H?mvSuivant(c,MVpop.k,MVpop.l):null;
  pp.innerHTML=X+`<div class="mvmini">${th(c)}<div><small>Bâtiment</small><b>${MV_ITEM[c][0]}</b></div></div><div class="mvcard mvdlc">${R('Valeur',mvFmt(MV_ITEM[c][1]))+(H?R('Personnes',f0(H[0]))+R('Mise moyenne',mvFmt(H[1])):'')}</div>`+(s?`<div class="mvupg">${th(s)}<div style="flex:1"><small>Prochain</small><b>${MV_ITEM[s][0]}</b><div class="mvcag"><span>coût : ${mvFmt(MV_ITEM[s][1]-MV_ITEM[c][1])}</span></div></div></div>`:'')}
 else if(MVpop.t==='ter'){const x=(mvAchetables()||[]).find(a=>a.k===MVpop.k);if(x)pp.innerHTML=X+`<div class="mvmini"><div><small>Terrain à vendre</small><b>${mvFmt(x.prix)}</b></div></div>`}}catch(e){}return r}}

/* ===== PLUS D'ACCÈS À L'ÎLE (son ask 16/12 12:59 : « on retire l'accès, on garde juste Ma progression ») : mvOpen ne fait plus rien, boutons d'entrée masqués. Les gains et achats continuent en coulisse. ===== */
mvOpen=function(){};
(function(){const s=document.createElement('style');s.textContent=`[data-mvopen],[data-mvnav],[data-mvcasopen]{display:none!important}`;document.head.appendChild(s)})();

/* ===== PROGRESSION AU TRAVAIL (son ask 16/12 14:06) : sans l'île, le % avance avec le travail, jamais en arrière.
   Calibrage : 10 parcours + 3 tours des 5 jeux par jour = 100 % en 2 ans ; tout sans faute = environ 18 mois.
   Parcours = 1,175 × les 5 jeux (+17,5 %). Sans faute = +45 % sur l'élément. Jackpots = petits coups de pouce.
   Point de départ = son % actuel (figé au premier chargement). L'économie de l'île continue en coulisse. ===== */
const PRG_K='quizpoker.prog',PRG_BLOC=.0013829,PRG_PARC=.0101556,/* ×10/8 : 8 parcours/jour valent les 10 d avant (son 16/12 18:26) */PRG_SF=.45,PRG_JP={mini:.005,grand:.05,mega:.5},PRG_OBJ=.02;
var PRG=(function(){try{const o=JSON.parse(localStorage.getItem(PRG_K)||'null');if(o&&typeof o.b==='number')return o}catch(e){}
 let b=0;try{b=Math.min(100,100*Math.pow(Math.max(0,mvValMax())/mvMax(),.5))||0}catch(e){}const o={b,x:0,t:Date.now(),log:[]};try{localStorage.setItem(PRG_K,JSON.stringify(o))}catch(e){}return o})();
function prgAdd(v,quoi){if(!(v>0))return;PRG.x+=v;(PRG.log=PRG.log||[]).push({t:Date.now(),v:+v.toFixed(6),q:quoi});PRG.log=PRG.log.slice(-300);try{localStorage.setItem(PRG_K,JSON.stringify(PRG))}catch(e){}}
mvPct=function(){return Math.min(100,PRG.b+PRG.x)};
/* parcours fini : sans faute = quiz, préflop, post-flop, descente justes et coloriage à 100 % du 1er coup */
{const e0=pcEnd;pcEnd=function(){let on=false,sf=false,obj=false;try{if(PC){on=true;const q=PC.q||{},p=PC.pre||{},t=PC.tb||{},d=PC.duo;
 sf=q.ok===q.n&&p.ok===p.n&&t.ok===t.n&&(!d||d.ok===d.n)&&(PC.colDeb==null||PC.colDeb>=100);obj=pcJour()===PCOBJ-1}}catch(e){}
 const x=e0.apply(this,arguments);try{if(on&&pcJour()<=PCOBJ){prgAdd(PRG_PARC*(sf?1+PRG_SF:1),sf?'parcours sans faute':'parcours');if(obj)prgAdd(PRG_OBJ,'jackpot 10 sessions')}}catch(e){}return x}}
/* erreurs des jeux libres Postflop et Descente (Ranges/Préflop table ont déjà fcSt(k).ko) */
{const a0=flAdd;flAdd=function(k,win){const x=a0.apply(this,arguments);try{if((k==='duo'||k==='tb')&&!win&&!fcInPc()&&!fcSt(k).lock){const s=fcSt(k);s.ko=(s.ko||0)+1;fcSave()}}catch(e){}return x}}
/* défi validé */
{const i0=fcInc;fcInc=function(k){let av=0,ko=0;try{const s=fcSt(k);av=s.lock>Date.now();ko=s.ko||0}catch(e){}const x=i0.apply(this,arguments);
 try{if(!av&&fcSt(k).lock>Date.now()&&(fcToday()[k]||0)<=FCOBJ){/* son règle 16/12 16:40 : au-delà de 3 séries par jeu et par jour, rien ne compte en plus */let sf=ko===0;if(k==='col'){const L=((RGcol&&RGcol.log)||[]).filter(z=>!z.pc).slice(-1)[0];sf=!!(L&&L.ess===1&&L.p>=100)}prgAdd(PRG_BLOC*(sf?1+PRG_SF:1),(sf?'défi sans faute ':'défi ')+k)}}catch(e){}return x}}
/* ticket gagnant */
{const m0=mvGain;mvGain=function(g,why){const x=m0.apply(this,arguments);try{const w=String(why||''),j=/ticket/i.test(w)&&(/méga/i.test(w)?'mega':/grand/i.test(w)?'grand':/mini/i.test(w)?'mini':'');if(j)prgAdd(PRG_JP[j],'ticket '+j)}catch(e){}return x}}

/* ===== PROGRESSION : DÉPART À 0 (son ask 16/12 14:12 : l'ancien % venait aussi du capital de départ). Le point de départ = uniquement
   le travail déjà fait (parcours finis + défis validés de l'historique, avant la mise en place), aux mêmes valeurs, sans bonus. ===== */
(function(){try{if(PRG.v>=2)return;const t=PRG.t||Date.now();let b=0;
 ((typeof PCH!=='undefined'&&PCH)||[]).forEach(p=>{if(p&&p.fin&&p.fin<t)b+=PRG_PARC});
 ((typeof FCH!=='undefined'&&FCH)||[]).forEach(h=>{if(h&&h.t1&&h.t1<t)b+=PRG_BLOC});
 PRG.b0=PRG.b;PRG.b=b;PRG.v=2;localStorage.setItem(PRG_K,JSON.stringify(PRG))}catch(e){}})();

/* ===== PROGRESSION : RATTRAPAGE DU JEU LIBRE D'AVANT LES DÉFIS (son ask 16/12 14:14 « mets-moi à niveau ») : avant le 15/12 22:47 les défis
   n'existaient pas. Réponses libres de cette période (préflop RGLOG hors parcours, post-flop TB.st hors parcours) = 1 défi pour 5 réponses. ===== */
(function(){try{if(PRG.v>=3)return;const lim=Date.parse('2026-12-15T21:47:00Z'),P=(typeof PCH!=='undefined'&&PCH)||[];
 let pre=(RGLOG||[]).filter(x=>x&&x.t<lim).length,tb=0;P.forEach(p=>{if(p&&p.fin&&p.fin<lim){pre-=(p.pre&&p.pre.n)||0}});
 try{Object.values(TB.st||{}).forEach(x=>tb+=(x.ok||0)+(x.ko||0));Object.entries(TB.js||{}).forEach(([d,e])=>{if(d>='2026-12-16')Object.values(e).forEach(x=>tb-=(x.ok||0)+(x.ko||0))});
  P.forEach(p=>{if(p&&p.fin&&p.fin<Date.parse('2026-12-15T23:00:00Z'))tb-=(p.tb&&p.tb.n)||0})}catch(e){tb=0}
 const n=Math.floor((Math.max(0,pre)+Math.max(0,tb))/5);PRG.ancien=n;PRG.b+=n*PRG_BLOC;PRG.v=3;localStorage.setItem(PRG_K,JSON.stringify(PRG))}catch(e){}})();

/* ===== FORTUNE EN EUROS (son choix 16/12 14:23, « la baie ») : 100 % = 200 Md€ (île de Luca). Gains fixes = paliers de PROGRESSION AU TRAVAIL × 2 Md€ par % :
   défi 2,8 M€ (sans faute 4 M€), parcours 16,5 M€ (24 M€), jackpot 10 sessions 40 M€, tickets 10 M€ / 100 M€ / 1 Md€.
   Les cartes de pièces affichent ces montants. L'économie cachée de l'île continue à part. La page Travail lit window.prgSolde / prgDernier. ===== */
const PRG_EUR=2e9;
window.prgSolde=function(){return Math.round(mvPct()*PRG_EUR)};
window.prgDernier=function(){const L=(PRG.log||[]).slice(-1)[0];return L?Math.round(L.v*PRG_EUR):0};
function prgDepuis(t){return Math.round((PRG.log||[]).filter(z=>z.t>=t).reduce((a,z)=>a+z.v,0)*PRG_EUR)}
/* parcours : la carte de fin affiche le gain réel en fortune (parcours + jackpot éventuel) */
{const e0=pcEnd;pcEnd=function(){const t=Date.now();const x=e0.apply(this,arguments);try{const g=prgDepuis(t);if(g>0){if(MVlast)MVlast.x=g;else MVlast={x:g,a:[],reel:1}}}catch(e){}return x}}
{const o0=pcObjFete;pcObjFete=function(b){return o0.call(this,Math.round(PRG_OBJ*PRG_EUR))}}
/* défi : la carte de pièces affiche le gain fixe (sans faute compris) */
fcPay=function(k){try{const ST=mvStats(),F=mvFourch(ST);const x=Math.round((MVGAIN.parcours+(F.moy||0))/3/1000)*1000||1000;const t=Date.now();
 window.MVnoToast=1;try{mvGain(x,'· bloc '+FCN[k])}finally{window.MVnoToast=0}
 setTimeout(()=>{try{const g=prgDepuis(t-50)||Math.round(PRG_BLOC*PRG_EUR);mvCoinFete(g,k,0);const s=document.querySelector('#mvcf small');if(s)s.textContent='Défi '+FCN[k]+' validé'}catch(e){}},500)}catch(e){console.warn(e)}};
/* tickets : 10 M€ / 100 M€ / 1 Md€ */
window.FCTK.forEach(z=>{z.x={mini:.1,grand:1,mega:10}[z.k]});
{const t0=fcTicket;fcTicket=function(){const s=mvSessMoy;mvSessMoy=()=>1e8;try{return t0.apply(this,arguments)}finally{mvSessMoy=s}}}
/* « pour ton casino » → « pour ta fortune » sur les cartes de gain */
(function(){const f=()=>{document.querySelectorAll('#mvcf *,#pcfin *').forEach(e=>{if(e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&/ton casino/.test(n.nodeValue)))e.childNodes.forEach(n=>{if(n.nodeType===3)n.nodeValue=n.nodeValue.replace('pour ton casino','pour ta fortune').replace('ton casino','ta fortune')})})};
 new MutationObserver(m=>{if(m.some(r=>[...r.addedNodes].some(n=>n.id==='mvcf'||n.id==='pcfin'||(n.closest&&n.closest('#mvcf,#pcfin')))))f()}).observe(document.body,{childList:true,subtree:true})})();

/* ===== PLUS D'ARGENT NI DE JACKPOTS (son ask 16/12 14:45 : « on retire tout, on garde la barre de progression ») : plus de cartes de pièces,
   de tickets à gratter, de bandeau jackpot des 10 sessions, de « +X € » en fin de parcours. L'économie de l'île tourne encore en coulisse (invisible).
   Progression recalée sans les jackpots : défi ×1,343 (0,00186 %), parcours ×1,343 (0,0109 %) → toujours ≈ 0,137 %/jour = 2 ans. ===== */
mvCoinFete=function(){};fcTicket=function(){};mvToast=function(){};pcObjFete=function(){};
{const a0=prgAdd;prgAdd=function(v,q){q=String(q||'');if(/^ticket|^jackpot/.test(q))return;return a0.call(this,/^parcours|^défi/.test(q)?v*1.343:v,q)}}
(function(){const s=document.createElement('style');s.textContent=`#pcfin .mvfin,#mvcf,#fctk,#mvjp,#pcfin .pcobj{display:none!important}`;document.head.appendChild(s)})();

/* ===== PROGRESSION 3 ANS (son ask 16/12 15:20) : 10 parcours + 3 tours des 5 jeux chaque jour = 100 % en 3 ans ; tout sans faute = ×2 = 18 mois.
   Parcours sans faute = ×2. Jeux : chaque tour du jour (1er, 2e, 3e défi de chaque jeu) compte double si les 5 défis de ce tour sont sans faute.
   Pas de bonus par défi isolé. Recalcul du % déjà acquis avec ces valeurs (bonus seulement là où c'est connu). ===== */
const PRG3_B=.0012383,PRG3_P=.0072748;
function prgVal(q){q=String(q||'');return /^parcours sans faute/.test(q)?2*PRG3_P:/^parcours/.test(q)?PRG3_P:/^défi/.test(q)?PRG3_B:/^tour/.test(q)?5*PRG3_B:0}
function prg3Pose(n,q){PRG.x+=n;(PRG.log=PRG.log||[]).push({t:Date.now(),v:+n.toFixed(7),q:String(q)});PRG.log=PRG.log.slice(-300);try{localStorage.setItem(PRG_K,JSON.stringify(PRG))}catch(e){}}
{prgAdd=function(v,q){const n=prgVal(q);if(!n)return;prg3Pose(n,q);
 const m=/^défi (sans faute )?(\w+)/.exec(String(q));if(m){try{const d=new Date().toDateString(),R=PRG.tours=PRG.tours&&PRG.tours.d===d?PRG.tours:{d,g:{},fait:[]};
  (R.g[m[2]]=R.g[m[2]]||[]).push(m[1]?1:0);const n5=Math.min(...FCORD.map(k=>(R.g[k]||[]).length));
  for(let i=0;i<Math.min(3,n5);i++){if(R.fait.includes(i))continue;R.fait.push(i);if(FCORD.every(k=>R.g[k][i]===1))prg3Pose(5*PRG3_B,'tour '+(i+1)+' sans faute')}
  localStorage.setItem(PRG_K,JSON.stringify(PRG))}catch(e){}}}}
/* recalcul une fois */
(function(){try{if(PRG.v>=4)return;const t=PRG.t||Date.now(),P=(typeof PCH!=='undefined'&&PCH)||[],H=(typeof FCH!=='undefined'&&FCH)||[];
 let b=0;P.forEach(p=>{if(p&&p.fin&&p.fin<t)b+=PRG3_P});H.forEach(h=>{if(h&&h.t1&&h.t1<t)b+=PRG3_B});b+=(PRG.ancien||0)*PRG3_B;
 let x=0;(PRG.log||[]).forEach(z=>{z.v=+prgVal(z.q).toFixed(7);x+=z.v});PRG.log=(PRG.log||[]).filter(z=>z.v>0);
 PRG.b3=[PRG.b,PRG.x];PRG.b=b;PRG.x=x;PRG.v=4;localStorage.setItem(PRG_K,JSON.stringify(PRG))}catch(e){}})();

/* ===== PROGRESSION : OBJECTIF 8 PARCOURS (son ask 16/12 18:26 « 8 comptent comme 10 ») : la valeur réellement utilisée est PRG3_P (bloc 3 ANS),
   pas PRG_PARC → parcours ×10/8 ici aussi (0,0090935 %, sans faute ×2). Rythme inchangé : 3 ans. ===== */
{const v0=prgVal;prgVal=function(q){const n=v0(q);return /^parcours/.test(String(q||''))?n*1.25:n}}

/* ===== PROGRESSION : 6 JEUX (Focus ajouté 16/12 19:33) : 18 défis/jour au lieu de 15 → défi ×15/18 pour garder 3 ans.
   Tour sans faute (les 6 jeux) = toujours +5 anciens défis = 6 nouveaux défis, donc toujours « compte double ». ===== */
{const v0=prgVal;prgVal=function(q){const n=v0(q);return /^défi/.test(String(q||''))?n*15/18:n}}
