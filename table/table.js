/* ===== CHARGEUR DE SECOURS (19/12) =====
   Le site charge d'abord le code depuis le dépôt privé (propriétaire, synchro active). Si ce chargement dépasse 5 s, il prenait CE fichier
   (vieille version publique) → le propriétaire voyait une ancienne version de l'appli. Désormais :
   - propriétaire (synchro active) : on recharge le code du dépôt privé sans limite courte (60 s, 3 essais) ;
   - visiteurs : le code public est dans table/table-public.js. */
(function(){
 const owner=typeof SY!=='undefined'&&SY&&SY.token&&SY.repo,CK='quizpoker.table.code';
 const inj=(js,css)=>{if(css){const st=document.createElement('style');st.textContent=css;document.head.appendChild(st)}const sc=document.createElement('script');sc.textContent=js+'\n//# sourceURL=table.js';document.body.appendChild(sc);try{window.TABLE_KO=false;if(typeof render==='function')render()}catch(e){}};
 const pub=()=>Promise.all(['table/table-public.js','table/table.css'].map(p=>fetch(PUB_BASE+p,{cache:'no-store'}).then(r=>r.ok?r.text():null).catch(()=>null))).then(([js])=>{if(js)inj(js)});
 if(!owner){pub();return}
 const lit=p=>{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),60000);return fetch(`https://api.github.com/repos/${SY.repo}/contents/${p}`,{cache:'no-store',signal:ctl.signal,headers:{Authorization:'Bearer '+SY.token,Accept:'application/vnd.github.raw'}}).then(r=>{clearTimeout(t);if(!r.ok)throw new Error(r.status);return r.text()})};
 const go=n=>Promise.all([lit('table/table.js'),lit('table/table.css')]).then(([js,css])=>{try{localStorage.setItem(CK,JSON.stringify({js,css}))}catch(e){}inj(js,css)}).catch(()=>{if(n<3)setTimeout(()=>go(n+1),3000);else pub()});
 go(0)})();
