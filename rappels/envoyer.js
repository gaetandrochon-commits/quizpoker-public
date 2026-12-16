// Rappels « Mini parcours » (Quiz Poker). Tourne toutes les 5 min (.github/workflows/rappels.yml).
// Toutes les données (clés, abonnements, heures des parcours) sont lues dans le dépôt PRIVÉ via le secret DATA_TOKEN.
// Rien n'est affiché dans le journal (dépôt public). Règle : 1 h après la fin du dernier parcours, puis chaque heure.
const wp=require('web-push');
const T=process.env.DATA_TOKEN,R=process.env.DATA_REPO||'gaetandrochon-commits/quizpoker-data';
if(!T){console.log('Secret DATA_TOKEN absent');process.exit(1)}
const api=(p,o={})=>fetch('https://api.github.com/repos/'+R+'/contents/'+p,Object.assign({},o,{headers:{Authorization:'Bearer '+T,'User-Agent':'quizpoker-rappels',Accept:'application/vnd.github+json'}})).then(r=>r.ok?r.json():null);
const lire=async p=>{const j=await api(p);return j&&j.content?{v:JSON.parse(Buffer.from(j.content,'base64').toString()),sha:j.sha}:null};
(async()=>{try{
 const VV=await lire('notif/vapid.json');if(!VV){console.log('Lecture du dépôt privé refusée : vérifier DATA_TOKEN');process.exit(1)}const V=VV.v;wp.setVapidDetails('https://github.com/gaetandrochon-commits',V.publicKey,V.privateKey);
 const now=Date.now(),paJ=Date.parse(new Date(now).toLocaleString('en-US',{timeZone:'Europe/Paris'})+' UTC'),minJ=now-(paJ%864e5);
 let dernier=0;const jeux={},nbj={};for(const f of (await api('ranges/journal'))||[])if(f.name.endsWith('.json')){const j=await lire('ranges/journal/'+f.name);for(const p of (j&&j.v.parcours)||[])dernier=Math.max(dernier,p.fin||0);for(const h of (j&&j.v.flashcards&&j.v.flashcards.h)||[]){jeux[h.g]=Math.max(jeux[h.g]||0,h.t1||0);if((h.t1||0)>=minJ)nbj[h.g]=(nbj[h.g]||0)+1}}
 /* JEUX LIBRES (son ask 16/12 09:52) : UNE notif quand les 5 jeux libres sont tous redevenus disponibles (3 h après le dernier défi validé), seulement s'ils sont tous en attente. */
 /* 16/12 19:33 (son ask) : un jeu fait 3 fois aujourd'hui est bloqué jusqu'à minuit → ignoré ; si tous le sont, pas de notif (jamais à minuit) */
 try{const G=['col','tp','tb','rg','duo','fo'].filter(k=>(nbj[k]||0)<3);if(!G.length)throw{name:'tous faits'};const T=Math.max(...G.map(k=>(jeux[k]||0)+3*3600e3));const EJ=await lire('notif/etat.json'),ej=EJ?EJ.v:{};
  if(now>=T&&now-T<3*3600e3&&(ej.jeux||0)<T){for(const f of (await api('notif/abonnements'))||[])if(f.name.endsWith('.json')){const a=await lire('notif/abonnements/'+f.name);if(!a||!a.v.sub||a.v.off)continue;
    try{await wp.sendNotification(a.v.sub,JSON.stringify({title:'🃏 Jeux libres prêts',body:'Les 5 défis sont de nouveau disponibles.',url:'/',tag:'jeux'}),{TTL:3000,urgency:'high'})}catch(e){console.log('Envoi refusé',e.statusCode||'')}}
   await api('notif/etat.json',{method:'PUT',body:JSON.stringify({message:'Rappels : jeux libres',content:Buffer.from(JSON.stringify(Object.assign({},ej,{jeux:T}))).toString('base64'),...(EJ?{sha:EJ.sha}:{})})});console.log('OK, rappel jeux envoyé')}}catch(e){if(e.name!=='tous faits')console.log('Erreur jeux',e.name)}
 const ech=dernier+3600e3;if(now<ech){console.log('OK, compteur en cours');return}
 const slot=ech+Math.floor((now-ech)/3600e3)*3600e3,E=await lire('notif/etat.json'),etat=E?E.v:{};
 if((etat.stop||0)>now){console.log('OK, rappels coupés pour aujourd\'hui');return}/* 16/12 23:25 : arrêt manuel du jour (son 8/8 non synchronisé) */
 if((etat.envoye||0)>=slot){console.log('OK, déjà envoyé pour ce créneau');return}
 const pa=Date.parse(new Date(now).toLocaleString('en-US',{timeZone:'Europe/Paris'})+' UTC'),minuit=now-(pa%864e5);let nb=0;
 for(const f of (await api('ranges/journal'))||[])if(f.name.endsWith('.json')){const j=await lire('ranges/journal/'+f.name);for(const p of (j&&j.v.parcours)||[])if(p.fin>=minuit)nb++}
 if(nb>=8){console.log('OK, objectif du jour atteint');return}/* 8 parcours/jour (son choix 16/12 18:26) */
 const relance=now-ech>=3600e3;
 for(const f of (await api('notif/abonnements'))||[])if(f.name.endsWith('.json')){const a=await lire('notif/abonnements/'+f.name);if(!a||!a.v.sub||a.v.off)continue;
  try{await wp.sendNotification(a.v.sub,JSON.stringify({title:'⏰ Au travail',body:(relance?'Toujours là ? ':'Compteur fini, ')+"ta mémoire t'attend : session "+(nb+1)+'/8 du jour (8 min).',url:'/#parcours',tag:'parcours'}),{TTL:3000,urgency:'high'})}catch(e){console.log('Envoi refusé',e.statusCode||'')}}
 await api('notif/etat.json',{method:'PUT',body:JSON.stringify({message:'Rappels : envoi',content:Buffer.from(JSON.stringify(Object.assign({},etat,{envoye:now}))).toString('base64'),...(E?{sha:E.sha}:{})})});console.log('OK, rappel envoyé');
}catch(e){console.log('Erreur',e.name);process.exit(1)}})();
