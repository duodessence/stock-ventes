/* ============ Duo d'Essence – « Mes produits » : Emilie ajoute un produit, change un prix ou signale un arrêt, pour toute l'équipe ============
   Base : catalogue/produits { items: { <réf>: {nom,fmt,achat,pts,m,cat,base,rep,fam,arret,neuf,maj} } }. Tout le monde lit (page clientes comprise), seule Emilie écrit. */
window.MES_PRODUITS=function(){
  const BASE=new Map(CAT.map(c=>[c[0],c.slice()])); let IT={}, touches=new Set(), pret=false, REF=null, ouvert=null;
  const cherche=row=>{ const cd=CODES[row[1]]||{}, f=FAM[row[1]]; return norm(row[0]+" "+row[1]+" "+row[2]+" "+row[3]+" "+MARQUES[row[5]]+" "+row[6]+" "+(row[8]||"")+" "+[...(cd.old||[]),...(cd.neu||[])].join(" ")+(f?" "+f[1]:"")); };
  function poser(row,arret){
    const i=CAT.findIndex(c=>c[0]===row[0]); if(i>=0) CAT[i]=row; else CAT.push(row);
    let p=PROD[row[0]]; if(!p){ p={ref:row[0]}; Object.defineProperty(p,"prix",{get(){const r=remise(p);return r>=1?p.achat:Math.round(p.achat/(1-r)*100)/100;}}); PROD[row[0]]=p; }
    Object.assign(p,{base:row[1],nom:row[2],fmt:row[3],achat:row[4],marque:MARQUES[row[5]],cat:row[6],pts:row[7]||0,rep:row[8]||"",arret:!!arret});
    const s=PROD_SEARCH.find(x=>x.ref===row[0]), k=cherche(row); if(s) s.k=k; else PROD_SEARCH.push({ref:row[0],k});
  }
  function oter(ref){ const i=CAT.findIndex(c=>c[0]===ref); if(i>=0) CAT.splice(i,1); const j=PROD_SEARCH.findIndex(x=>x.ref===ref); if(j>=0) PROD_SEARCH.splice(j,1); delete PROD[ref]; }
  const ligne=(ref,x)=>{ const b=BASE.get(ref)||[ref,ref,"","",0,0,"Parfums",0,""], n=(v,d)=>v==null||!isFinite(v)?d:+v; const m=n(x.m,b[5]); return [ref,x.base||b[1],x.nom||b[2],x.fmt!=null?x.fmt:b[3],n(x.achat,b[4]),MARQUES[m]?m:b[5],x.cat||b[6],n(x.pts,b[7]),x.rep!=null?x.rep:(b[8]||"")]; };
  function appliquer(items){
    touches.forEach(r=>{ if(!items[r]){ BASE.has(r)?poser(BASE.get(r).slice(),false):oter(r); } }); touches=new Set(Object.keys(items)); IT=items;
    Object.entries(items).forEach(([r,x])=>{ if(!x||typeof x!=="object") return; const l=ligne(r,x); if(x.fam&&FAMD[x.fam]&&!FAM[l[1]]) FAM[l[1]]=[x.fam,x.fam]; poser(l,x.arret); });
    Object.keys(PB).forEach(k=>delete PB[k]); Object.assign(PB,parfumsBase());
  }
  /* un produit arrêté reste visible seulement s'il en reste en stock */
  const chAvant=chercher; chercher=function(q){ const v=document.body.classList.contains("vitrine"); return chAvant(q).filter(p=>p&&(!p.arret||(!v&&(STOCK[p.ref]||0)>0))); };

  const initAvant=equipeInit; equipeInit=function(fs,u,mref,md){ initAvant(fs,u,mref,md); REF=fs.collection("catalogue").doc("produits"); if(EQ.admin) interfaceAdmin();
    REF.onSnapshot(s=>{ pret=true; appliquer((s.exists&&s.data().items)||{}); try{ refresh(); }catch(e){} rendre(); },()=>{ pret=false; rendre(); }); };
  const vitAvant=startVitrine; startVitrine=async function(fs,uid){ try{ const s=await Promise.race([fs.collection("catalogue").doc("produits").get(),new Promise((_,k)=>setTimeout(k,4000))]); if(s.exists) appliquer(s.data().items||{}); }catch(e){} return vitAvant(fs,uid); };

  function interfaceAdmin(){ if($("v-produits")) return;
    const st=document.createElement("style"); st.textContent=".mp-l{display:flex;gap:10px;align-items:center;background:#fff;border:1px solid var(--vert-clair);border-radius:12px;padding:8px 10px;margin:6px 0}.mp-l>div{flex:1;min-width:0}.mp-l.stop{opacity:.6}.mp-f{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mp-f .w{grid-column:1/-1}"; document.head.appendChild(st);
    $("nav").insertAdjacentHTML("beforeend",'<button data-v="produits">🌸 Mes produits</button>');
    $("v-regl").insertAdjacentHTML("beforebegin",`<section id="v-produits" class="hide"><h2>🌸 Mes produits</h2><p class="muted" style="margin-top:-4px">Toi seule vois cette page. Ce que tu changes ici arrive chez toute l'équipe et sur les pages clientes.</p><div class="toolbar"><button class="btn or" id="mpNew">➕ Nouveau parfum ou produit</button></div><div id="mpForm"></div><div class="search" style="margin-top:12px"><input id="mpQ" placeholder="🔎 Chercher un produit à modifier (nom, code…)" autocomplete="off"></div><div id="mpRes"></div><div id="mpMaj"></div></section>`);
    $("mpNew").onclick=()=>formulaire(null); $("mpQ").addEventListener("input",rendre);
    $("v-produits").addEventListener("click",e=>{ const b=e.target.closest("[data-mp]"); if(b) formulaire(b.dataset.mp); });
  }
  const carte=c=>{ const p=PROD[c[0]], x=IT[c[0]]||{}; return p?`<div class="mp-l ${p.arret?"stop":""}"><div><b>${esc(label(p))}</b> ${x.neuf?'<span class="tag">Ajouté</span>':""}${p.arret?'<span class="tag">⛔ Arrêt</span>':""}<div class="muted">${esc(p.fmt)}${p.fmt?" · ":""}réf. ${esc(p.ref)} · achat ${eur(p.achat)} · client ${eur(p.prix)}</div></div><button class="btn small ghost" data-mp="${esc(p.ref)}">✏️</button></div>`:""; };
  function rendre(){ if(!$("mpRes")) return; const q=norm($("mpQ").value).split(/\s+/).filter(Boolean);
    const L=q.length?PROD_SEARCH.filter(s=>q.every(w=>s.k.includes(w))).slice(0,40).map(s=>CAT.find(c=>c[0]===s.ref)).filter(Boolean):[];
    $("mpRes").innerHTML=!q.length?"":L.length?L.map(carte).join(""):'<div class="empty">Aucun produit trouvé.</div>';
    const M=Object.entries(IT).sort((a,b)=>String(b[1].maj||"").localeCompare(String(a[1].maj||""))).map(([r])=>CAT.find(c=>c[0]===r)).filter(Boolean);
    $("mpMaj").innerHTML=!pret?'<div class="empty">⚠️ Je n\'arrive pas à lire tes changements. Vérifie ta connexion.</div>':`<h2>📝 Mes changements (${M.length})</h2>${M.length?M.map(carte).join(""):'<div class="empty">Rien pour l\'instant. Cherche un produit ou ajoutes-en un.</div>'}`; }
  function formulaire(ref){ const c=ref?CAT.find(x=>x[0]===ref):null, x=ref?IT[ref]||{}:{}, r=c||["","","","70 ml","",0,"Parfums","",""], cats=[...new Set([...BASE.values()].map(b=>b[6]))].sort((a,b)=>a.localeCompare(b)), o=(L,v)=>L.map(([k,t])=>`<option value="${esc(k)}"${String(k)===String(v)?" selected":""}>${esc(t)}</option>`).join("");
    const ch=(n,l,v,a="",w="")=>`<label class="f ${w}">${l}<input id="mp_${n}" value="${esc(v)}" ${a}></label>`;
    $("mpForm").innerHTML=`<div class="box" style="margin-top:10px"><h3 style="margin-top:0">${c?"✏️ "+esc(label(PROD[ref])):"➕ Nouveau produit"}</h3><div class="mp-f">
      ${ch("nom","Nom",r[2],"",'w')}${ch("ref","Référence de commande",r[0],c?"disabled":'autocapitalize="characters"')}${ch("base","Code du parfum (ex. 015M)",r[1]===r[0]&&!c?"":r[1])}
      ${ch("fmt","Contenance",r[3])}${ch("achat","Mon prix d'achat (€)",r[4],'inputmode="decimal"')}
      <label class="f">Marque<select id="mp_m">${o(MARQUES.map((m,i)=>[i,m]),r[5])}</select></label><label class="f">Rayon<select id="mp_cat">${o(cats.map(k=>[k,k]),r[6])}</select></label>
      ${ch("pts","Points (PT)",r[7],'inputmode="decimal"')}<label class="f">Famille du parfum<select id="mp_fam">${o([["","—"],...Object.keys(FAMD).map(k=>[k,k])],x.fam||(FAM[r[1]]||[])[0]||"")}</select></label>
      ${ch("rep","Parfum repère",r[8]||"","",'w')}</div>
      <p class="muted" id="mpPx"></p><label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="mp_arret" style="width:20px;height:20px" ${x.arret?"checked":""}> ⛔ Arrêt de production</label><p class="muted" style="margin:4px 0 0">Il disparaît des commandes et du catalogue clientes. Celles qui en ont encore en stock peuvent finir de le vendre.</p>
      <div id="mpErr" style="color:var(--rouge);min-height:20px;margin-top:8px"></div><div class="toolbar"><button class="btn or" id="mpOk">💾 Enregistrer pour toute l'équipe</button><button class="btn ghost" id="mpNo">Annuler</button>${ref&&IT[ref]?`<button class="btn ghost" id="mpDel">${BASE.has(ref)?"↩️ Remettre comme avant":"🗑️ Supprimer"}</button>`:""}</div></div>`;
    const v=n=>$("mp_"+n).value.trim(), num=s=>s===""?NaN:Number(s.replace(",",".").replace(/[€\s]/g,"")), err=t=>$("mpErr").textContent=t;
    const px=()=>{ const a=num(v("achat")), re=remise({nom:v("nom"),marque:MARQUES[+v("m")],cat:v("cat"),ref:v("ref"),base:v("base")}); $("mpPx").textContent=isFinite(a)&&a>0?"Prix cliente calculé avec tes réglages : "+eur(re>=1?a:Math.round(a/(1-re)*100)/100):""; }; ["achat","m","cat"].forEach(n=>$("mp_"+n).addEventListener("input",px)); px();
    $("mpNo").onclick=()=>{ $("mpForm").innerHTML=""; };
    const ecrire=async f=>{ $("mpOk").disabled=true; err("Enregistrement…"); try{ await Promise.race([f(),new Promise((_,k)=>setTimeout(()=>k({lent:1}),12000))]); $("mpForm").innerHTML=""; toast("Enregistré pour toute l'équipe ✓"); }catch(e){ if($("mpOk")) $("mpOk").disabled=false; if($("mpErr")) err(e&&e.lent?"Pas de connexion. Ça partira quand internet reviendra.":/permission/.test((e&&e.code)||"")?"Firebase refuse l'enregistrement : reconnecte-toi avec ton compte pro.":"Pas enregistré, réessaie."); } };
    $("mpOk").onclick=()=>{ const R=(ref||v("ref")).toUpperCase().replace(/\s+/g,""), a=num(v("achat")), pt=v("pts")===""?0:num(v("pts")); if(!v("nom")) return err("Écris le nom."); if(!R||/[\/.]/.test(R)) return err("Écris la référence (sans point ni /)."); if(!ref&&PROD[R]) return err("Cette référence existe déjà : cherche-la pour la modifier."); if(!isFinite(a)||a<=0) return err("Écris ton prix d'achat."); if(!isFinite(pt)||pt<0) return err("Les points ne sont pas bons.");
      const d={nom:v("nom").slice(0,120),base:(v("base")||R).slice(0,20),fmt:v("fmt").slice(0,30),achat:Math.round(a*100)/100,pts:pt,m:+v("m"),cat:v("cat"),rep:v("rep").slice(0,120),fam:v("fam"),arret:$("mp_arret").checked,neuf:!BASE.has(R),maj:new Date().toISOString()}; ecrire(()=>REF.set({items:{[R]:d}},{merge:true})); };
    if($("mpDel")) $("mpDel").onclick=e=>{ const b=e.currentTarget; if(!b.dataset.ok){ b.dataset.ok=1; b.textContent="Sûre ? Touche encore"; return; } ecrire(()=>REF.update(new firebase.firestore.FieldPath("items",ref),firebase.firestore.FieldValue.delete())); };
    $("mpForm").scrollIntoView({behavior:"smooth",block:"start"}); }
};
