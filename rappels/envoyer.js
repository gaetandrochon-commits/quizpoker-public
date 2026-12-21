// Rappels (Quiz Poker). Tourne chaque minute (.github/workflows/rappels.yml).
// Toutes les données (clés, abonnements, journal) sont lues dans le dépôt PRIVÉ via le secret DATA_TOKEN. Rien n'est affiché dans le journal (dépôt public).
// RÈGLE (son ask 17/12 21:28 : « je suis harcelé », entre 3 et 8 par jour, idéalement ~6) : UNE seule sorte de rappel, envoyé seulement si
//  - il n'a rien joué depuis 2 h (parcours, cards, Focus : toute réponse compte),
//  - le dernier rappel date d'au moins 2 h 30,
//  - on est entre 9 h et 22 h 30 (heure de Paris),
//  - moins de 6 rappels aujourd'hui, et sa journée n'est pas complète (son 17/12 21:33 : Cards et Focus comptent autant) :
//    complète = 5 parcours + paquet Anki du jour fini + Focus validé. Le texte dit ce qui reste. (18/12 : Anki remplace Cards, 5 parcours)
// Journée sans jouer : 9 h, 11 h 30, 14 h, 16 h 30, 19 h, 21 h 30 = 6 rappels. S'il joue, il en reçoit moins.
const wp=require('web-push');
const T=process.env.DATA_TOKEN,R=process.env.DATA_REPO||'gaetandrochon-commits/quizpoker-data';
if(!T){console.log('Secret DATA_TOKEN absent');process.exit(1)}
const api=(p,o={})=>fetch('https://api.github.com/repos/'+R+'/contents/'+p,Object.assign({},o,{headers:{Authorization:'Bearer '+T,'User-Agent':'quizpoker-rappels',Accept:'application/vnd.github+json'}})).then(r=>r.ok?r.json():null);
const lire=async p=>{const j=await api(p);return j&&j.content?{v:JSON.parse(Buffer.from(j.content,'base64').toString()),sha:j.sha}:null};
const CARDS=25,FOCUS=6,INACTIF=2*3600e3,ECART=2.5*3600e3,MAXJ=6,PCOBJ=0/* 18/12 : plus d objectif de parcours */,H0=9*60,H1=22*60+30;
(async()=>{try{
 const now=Date.now(),pa=Date.parse(new Date(now).toLocaleString('en-US',{timeZone:'Europe/Paris'})+' UTC'),minParis=Math.floor((pa%864e5)/6e4),minuit=now-(pa%864e5),jour=new Date(pa).toISOString().slice(0,10);
 if(minParis<H0||minParis>H1){console.log('OK, hors horaires');return}
 const E=await lire('notif/etat.json'),etat=E?E.v:{};
 if((etat.stop||0)>now){console.log('OK, rappels coupés');return}
 const nbj=etat.jour===jour?(etat.nbj||0):0;
 if(nbj>=MAXJ){console.log('OK, maximum du jour atteint');return}
 if(now-(etat.envoye||0)<ECART){console.log('OK, rappel récent');return}
 let pimDer=0,act=0,nb=0,nc=0,nf=0,ncT=CARDS,ank=0;
 for(const f of (await api('ranges/journal'))||[])if(f.name.endsWith('.json')){const j=await lire('ranges/journal/'+f.name);if(!j)continue;const v=j.v;
  for(const p of v.parcours||[]){act=Math.max(act,p.fin||p.t||0);if((p.fin||0)>=minuit)nb++}
  for(const x of v.journal||[])act=Math.max(act,x.t||0);
  for(const x of v.temps||[])act=Math.max(act,x.t||0);
  for(const h of (v.flashcards&&v.flashcards.h)||[]){act=Math.max(act,h.t1||0);if((h.t1||0)>=minuit)nc++}
  if(v.ankj){act=Math.max(act,v.ankj.t||0);if(v.ankj.d===jour){ank=1;nc=v.ankj.f||0;ncT=v.ankj.tot||0}}
  if(v.focus&&v.focus.d===jour)nf=Math.max(nf,v.focus.sp||0);
  for(const x of (v.progression&&v.progression.pim)||[])pimDer=Math.max(pimDer,x.fin||x.t||0)}
/* 21/12 (sa demande) : checkpoint de la semaine. Si aucun test « Images par spot » depuis 7 jours et pas de rappel de ce genre depuis 7 jours,
    UN rappel entre 10 h et 21 h (hors les 2 h après une activité), qui ouvre la feuille du test (/#images). */
 if(minParis>=600&&minParis<=1260&&now-pimDer>=7*864e5&&now-(etat.pimEnv||0)>=7*864e5&&now-act>=INACTIF){
  for(const f of (await api('notif/abonnements'))||[])if(f.name.endsWith('.json')){const a=await lire('notif/abonnements/'+f.name);if(!a||!a.v.sub||a.v.off)continue;
   try{await wp.sendNotification(a.v.sub,JSON.stringify({title:'🧭 Checkpoint de la semaine',body:'Ton tour des images par spot : les 7 spots au hasard, pour voir ton niveau et ton chrono.',url:'/#images',tag:'pim'}),{TTL:3000,urgency:'normal'})}catch(e){console.log('Envoi refusé',e.statusCode||'')}}
  await api('notif/etat.json',{method:'PUT',body:JSON.stringify({message:'Rappels : checkpoint semaine',content:Buffer.from(JSON.stringify(Object.assign({},etat,{pimEnv:now}))).toString('base64'),...(E?{sha:E.sha}:{})})});console.log('OK, checkpoint envoyé');return}
 if(nb>=PCOBJ&&nc>=ncT&&nf>=FOCUS){console.log('OK, journée faite');return}
 const reste=[nb<PCOBJ?'parcours '+(nb+1)+'/'+PCOBJ:'',nc<ncT?(ank?'Anki '+nc+'/'+ncT:'Anki'):'',nf<FOCUS?'Focus '+nf+'/'+FOCUS:''].filter(Boolean).join(' · ');
 if(now-act<INACTIF){console.log('OK, il a joué récemment');return}
 for(const f of (await api('notif/abonnements'))||[])if(f.name.endsWith('.json')){const a=await lire('notif/abonnements/'+f.name);if(!a||!a.v.sub||a.v.off)continue;
  try{await wp.sendNotification(a.v.sub,JSON.stringify({title:'⏰ Au travail',body:"Ta mémoire t'attend · "+reste,url:nb<PCOBJ?'/#parcours':'/',tag:'parcours'}),{TTL:3000,urgency:'normal'})}catch(e){console.log('Envoi refusé',e.statusCode||'')}}
 await api('notif/etat.json',{method:'PUT',body:JSON.stringify({message:'Rappels : envoi',content:Buffer.from(JSON.stringify(Object.assign({},etat,{envoye:now,jour,nbj:nbj+1}))).toString('base64'),...(E?{sha:E.sha}:{})})});console.log('OK, rappel envoyé');
}catch(e){console.log('Erreur',e.name);process.exit(1)}})();
