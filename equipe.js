/* ============ Duo d'Essence – fonctions équipe (version Firebase) ============ */
const ADMIN_MAILS = ["boutyemiliepro@gmail.com", "boutyemilie1803@gmail.com"];
const EQ = { fs:null, u:null, admin:false, mref:null, cmds:[], unsubCmd:null, membres:[], unsubMem:null, lastStats:"" };

/* ---------- utilitaires ---------- */
const eqEsc = s => String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const moisCourant = () => today().slice(0,7);
const monNom = () => { const n=(REGL.bon&&REGL.bon.nom)||moi()||""; return n==="Moi"?"":n; };
const lienCatalogue = () => location.origin + location.pathname + "?boutique=" + encodeURIComponent(EQ.u.uid);

/* ---------- démarrage après connexion ---------- */
function equipeInit(fs, u, mref, mdata){
  EQ.fs=fs; EQ.u=u; EQ.mref=mref; EQ.admin = ADMIN_MAILS.includes(String(u.email||"").toLowerCase());
  ajouterInterface();
  // commandes reçues depuis le lien catalogue
  EQ.unsubCmd = fs.collection("commandes").where("pour","==",u.uid).onSnapshot(s=>{ EQ.cmds=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.created||"").localeCompare(a.created||"")); renderCmdRecues(); }, ()=>{});
  if(EQ.admin) EQ.unsubMem = fs.collection("membres").onSnapshot(s=>{ EQ.membres=s.docs.map(d=>({...d.data(),uid:d.id})); renderEquipe(); }, ()=>{});
  setTimeout(rappelDuJour, 1500);
}

/* ---------- interface ajoutée ---------- */
function ajouterInterface(){
  if($("v-equipe")) return;
  // onglet équipe (admin)
  if(EQ.admin){
    $("nav").insertAdjacentHTML("beforeend",`<button data-v="equipe">👑 Mon équipe</button>`);
    $("v-regl").insertAdjacentHTML("beforebegin",`<section id="v-equipe" class="hide">
      <h2>👑 Mon équipe</h2>
      <div class="kpis" id="eqKpis"></div>
      <div id="eqListe" style="margin-top:12px"></div>
      <h2>📲 Qui a installé l'appli</h2>
      <p class="muted" style="margin-top:-4px">Toutes les personnes qui ont tapé le code d'équipe. « Retirer » bloque l'accès tout de suite (leurs données restent, tu peux les réintégrer).</p>
      <div id="eqAcces"></div>
    </section>`);
  } else $("v-regl").insertAdjacentHTML("beforebegin",`<section id="v-equipe" class="hide"></section>`);
  // bons : commandes reçues
  $("bonSeg").insertAdjacentHTML("beforeend",`<button data-b="recues">📥 Reçues <span class="badge hide" id="bRec"></span></button>`);
  $("bonInfos").insertAdjacentHTML("afterend",`<div id="bonRecues" class="hide"><h2>📥 Commandes reçues par ton lien catalogue</h2><div id="recList"></div></div>`);
  $("bonSeg").addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return; $("bonRecues").classList.toggle("hide",b.dataset.b!=="recues"); if(b.dataset.b==="recues") ["bonNouveau","bonArchives","bonInfos"].forEach(i=>$(i).classList.add("hide")); });
  $("nav").querySelector('[data-v="bon"]').insertAdjacentHTML("beforeend",` <span class="badge hide" id="bRec2"></span>`);
  // réglages : lien catalogue + partage
  $("v-regl").insertAdjacentHTML("afterbegin",`<h2>🛍️ Mon lien catalogue pour mes clientes</h2>
    <div class="box"><p class="muted" style="margin-top:0">Envoie ce lien à tes clientes : elles voient le catalogue avec photos et prix, choisissent et valident. La commande arrive dans 🧾 Bons de commande → 📥 Reçues.</p>
      <input id="lienCat" readonly style="font-size:12px;margin-bottom:8px">
      <div class="toolbar"><button class="btn or" id="lienCopy">📋 Copier le lien</button><button class="btn" id="lienWa">📲 Envoyer sur WhatsApp</button><button class="btn ghost" id="lienVoir">👀 Voir ma page</button></div>
      <label class="f" style="margin-top:10px">Mon téléphone (pour que les clientes puissent me joindre)<input id="vitTel" type="tel" placeholder="06 12 34 56 78"></label>
      <div style="margin-top:12px;font-weight:600">💳 Moyens de paiement que j'accepte</div>
      <div class="pays" id="vitPay" style="margin-top:6px"></div>
      <label class="f" style="margin-top:8px" id="vitWeroL">Mon numéro Wero<input id="vitWero" type="tel" placeholder="06 12 34 56 78"></label>
      <div class="muted" style="font-size:12px;margin-top:4px">La page prend le nom et la couleur de « Personnaliser mon appli ». Pense à 💾 Enregistrer les réglages après un changement.</div></div>`);
  $("lienCat").value=lienCatalogue();
  $("lienCopy").onclick=async()=>{ try{ await navigator.clipboard.writeText(lienCatalogue()); toast("Lien copié ✓"); }catch(e){ $("lienCat").select(); toast("Sélectionne et copie le lien"); } };
  $("lienWa").onclick=()=>{ window.open("https://wa.me/?text="+encodeURIComponent("Coucou ! 🌿 Voici mon catalogue "+NOM()+" : choisis tes produits et valide, je reçois ta commande directement 😊\n"+lienCatalogue()),"_blank"); };
  $("lienVoir").onclick=()=>window.open(lienCatalogue(),"_blank");
  $("vitTel").value=(REGL.bon&&REGL.bon.tel)||"";
  $("vitTel").addEventListener("change",publierVitrine);
  const B0=REGL.bon||{}; let PV=Array.isArray(B0.payV)?B0.payV.slice():["Espèces","Wero"];
  $("vitWero").value=B0.wero||(EQ.admin?"06 82 02 31 54":"")||B0.tel||"";
  const dessinPay=()=>{ $("vitPay").innerHTML=PAY_V.map(p=>`<button data-p="${p}" class="${PV.includes(p)?"on":""}">${p}</button>`).join(""); $("vitWeroL").classList.toggle("hide",!PV.includes("Wero")); };
  dessinPay();
  const savePay=async()=>{ const bon={...(REGL.bon||{}),payV:PV,wero:$("vitWero").value.trim()}; try{ await store.saveRegl({...REGL,bon}); REGL.bon=bon; publierVitrine(); toast("Paiements enregistrés ✓"); }catch(e){ toast("Pas enregistré, réessaie"); } };
  $("vitPay").addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return; const p=b.dataset.p; PV=PV.includes(p)?PV.filter(x=>x!==p):PAY_V.filter(x=>PV.includes(x)||x===p); dessinPay(); savePay(); });
  $("vitWero").addEventListener("change",savePay);
  $("okRegl").addEventListener("click",()=>setTimeout(publierVitrine,800));
  $("recList").addEventListener("click",clicRecue);
  if($("eqAcces")) $("eqAcces").addEventListener("click",clicAcces);
}

const RUBP="🌸 Parfums";
const RUBS={"🌸 Parfums":["Parfums"],"🧴 Corps & bain":["Corps Hygiène","Gels douche","Crèmes corps","Solaires"],"💄 Maquillage":["Teint","Lèvres","Yeux"],"✨ Visage & cheveux":["Visage","Cheveux"],
  "🏠 Maison":["Diffuseurs","Sprays ambiance","Bougies","Linge","Sols","Surfaces","Vaisselle","Salle de bains","Cuisine","Animaux"],
  "🌿 Bien-être":["Compléments fonctionnels","Compléments sport","Substituts de repas","Huiles essentielles","Huiles végétales","Remèdes et onguents","Ensembles et accessoires"],
  "☕ Alimentaire":["Alimentaire"],"🎁 Accessoires & cadeaux":["Accessoires","Étuis parfums de poche","Emballages cadeaux","Bundle Sportswear","Packs accessoires"]};
const PAY_V=["Espèces","Wero","Virement","Carte bancaire","PayPal","Chèque"];
/* ---------- vitrine publique (infos lues par la page catalogue) ---------- */
async function publierVitrine(){ if(!EQ.fs) return; const t=$("vitTel").value.trim(); if(REGL.bon) REGL.bon.tel=REGL.bon.tel||t;
  try{ await EQ.fs.collection("vitrines").doc(EQ.u.uid).set({nom:NOM(),coul:REGL.coul||"vert",tel:t,vend:monNom(),pay:Array.isArray((REGL.bon||{}).payV)?REGL.bon.payV:["Espèces","Wero"],wero:(REGL.bon||{}).wero||($("vitWero")?$("vitWero").value.trim():""),remises:REGL.remises||{},maj:new Date().toISOString()}); }catch(e){} }

/* ---------- stats partagées ---------- */
function calcStats(){ const mo=moisCourant(); const v=MVTS.filter(m=>m.t==="vente"&&(m.date||"").startsWith(mo)); const s=statsVentes(v);
  const P=paliers(); const pal=P.filter(x=>s.pt>=x[1]).pop();
  return {mois:mo,ca:Math.round(s.ca*100)/100,ben:Math.round(s.ben*100)/100,pt:Math.round(s.pt*100)/100,nb:s.nb,palier:pal?pal[0]:"",maj:new Date().toISOString()}; }
let statsT=null;
function majStats(){ if(!EQ.mref||EQ.lastStats) return; EQ.lastStats="1"; clearTimeout(statsT); statsT=setTimeout(async()=>{
  try{ await EQ.mref.update({nom:monNom(),vu:new Date().toISOString(),stats:firebase.firestore.FieldValue.delete()}); }catch(e){ try{ await EQ.mref.update({nom:monNom(),vu:new Date().toISOString()}); }catch(_){} } },3000); }

/* ---------- commandes reçues ---------- */
function renderCmdRecues(){ const n=EQ.cmds.filter(c=>!c.vu).length; ["bRec","bRec2"].forEach(i=>{ if($(i)){ $(i).textContent=n; $(i).classList.toggle("hide",!n); } });
  if(!$("recList")) return;
  $("recList").innerHTML = EQ.cmds.length ? EQ.cmds.map(c=>{ const t=(c.lines||[]).reduce((a,l)=>a+l.q*l.p,0);
    return `<div class="box" style="margin-bottom:10px;${c.vu?"":"border:2px solid var(--or)"}"><div style="display:flex;justify-content:space-between;gap:8px"><div><b>${eqEsc(c.prenom)} ${eqEsc(c.nom)}</b>${c.vu?"":` <span class="chip" style="background:var(--or);color:#fff">Nouveau</span>`}<div class="muted" style="font-size:12px">${eqEsc(c.tel||"")} · ${fr((c.created||"").slice(0,10))}</div></div><b>${eur(t)}</b></div>
    <ul style="margin:8px 0;padding-left:18px;font-size:13px">${(c.lines||[]).map(l=>{const p=PROD[l.ref]; return `<li>${l.q} × ${eqEsc(p?label(p)+" "+p.fmt:l.ref)} — ${eur(l.p)}</li>`;}).join("")}</ul>${c.paie?`<div style="font-size:13px;margin-bottom:4px">💳 Paiement : <b>${eqEsc(c.paie)}</b></div>`:""}${c.note?`<div class="muted" style="font-size:13px">📝 ${eqEsc(c.note)}</div>`:""}
    <div class="toolbar" style="margin-top:8px"><button class="btn or small" data-rc="bon" data-id="${c.id}">🧾 Créer le bon</button>${c.tel?`<a class="btn ghost small" href="https://wa.me/${waNum(c.tel)}?text=${encodeURIComponent("Coucou "+c.prenom+" ! J'ai bien reçu ta commande, je m'en occupe 😊")}" target="_blank" rel="noopener">📲 Répondre</a>`:""}<button class="btn ghost small" data-rc="del" data-id="${c.id}">🗑️ Supprimer</button></div></div>`; }).join("") : `<div class="empty">Aucune commande reçue pour l'instant. Envoie ton lien catalogue (⚙️ Réglages) à tes clientes 😉</div>`; }
async function clicRecue(e){ const b=e.target.closest("button[data-rc]"); if(!b) return; const c=EQ.cmds.find(x=>x.id===b.dataset.id); if(!c) return; const ref=EQ.fs.collection("commandes").doc(c.id);
  if(b.dataset.rc==="del"){ if(b.dataset.sure!=="1"){ b.dataset.sure="1"; b.textContent="Sûre ? Appuie encore"; return; } try{ await ref.delete(); toast("Commande supprimée"); }catch(err){ toast("Pas supprimé, réessaie"); } return; }
  // créer le bon
  $("bPrenom").value=c.prenom||""; $("bNom2").value=c.nom||""; $("bTel").value=c.tel||""; $("bMail").value=c.email||""; $("bNote").value=c.note||""; $("dBon").value=today();
  PANIER.bon=(c.lines||[]).filter(l=>PROD[l.ref]).map(l=>({ref:l.ref,q:l.q,p:PROD[l.ref].prix})); renderPanier("bon");
  if(c.paie){ const pb=[...document.querySelectorAll("#bPay button")].find(x=>x.dataset.p===c.paie); if(pb) pb.click(); }
  try{ await ref.update({vu:true}); }catch(err){}
  document.querySelector('#bonSeg button[data-b="nouveau"]').click(); toast("Vérifie, choisis le paiement et valide le bon ✓"); window.scrollTo(0,0); }

/* ---------- mon équipe (admin) ---------- */
function renderEquipe(){ if(!$("eqListe")) return; const M=EQ.membres.filter(m=>m.uid!==EQ.u.uid);
  const act=M.filter(m=>!m.bloque), sem=act.filter(m=>m.vu&&m.vu.slice(0,10)>=addJ(today(),-7)).length;
  $("eqKpis").innerHTML=`<div class="kpi"><div class="l">Ont installé l'appli</div><div class="v">${act.length}</div></div><div class="kpi"><div class="l">L'ont ouverte cette semaine</div><div class="v">${sem}</div></div>`;
  $("eqListe").innerHTML="";
  $("eqAcces").innerHTML = M.length ? M.sort((a,b)=>(a.nom||a.email||"").localeCompare(b.nom||b.email||"")).map(m=>`<div class="bonl" style="cursor:default"><div><b>${m.bloque?"🚫":"✅"} ${eqEsc(m.nom||m.email)}</b><div class="muted" style="font-size:12px">${eqEsc(m.email||"")} · installée le ${fr((m.depuis||"").slice(0,10))}${m.vu?" · dernière ouverture le "+fr(m.vu.slice(0,10)):""}${m.bloque?" · <b style='color:var(--rouge)'>accès retiré</b>":""}</div></div><button class="btn ${m.bloque?"":"ghost"} small" data-acc="${m.uid}">${m.bloque?"↩️ Réintégrer":"🚫 Retirer"}</button></div>`).join("") : `<div class="empty">Personne n'a encore installé l'appli avec le code.</div>`; }
async function clicAcces(e){ const b=e.target.closest("button[data-acc]"); if(!b) return; const m=EQ.membres.find(x=>x.uid===b.dataset.acc); if(!m) return;
  if(!m.bloque&&b.dataset.sure!=="1"){ b.dataset.sure="1"; b.textContent="Sûre ? Appuie encore"; return; }
  try{ await EQ.fs.collection("membres").doc(m.uid).update({bloque:!m.bloque}); toast(m.bloque?"Accès rendu ✓":"Accès retiré"); }catch(err){ toast("Pas enregistré, réessaie"); } }

/* ---------- rappel du jour à l'ouverture ---------- */
function rappelDuJour(){ try{ const k="duo-rappel-"+today(); if(localStorage.getItem(k)) return; localStorage.setItem(k,"1"); }catch(e){ return; }
  const rel=relances(), ann=rel.filter(r=>r.type==="anniv").length, du=MVTS.filter(m=>m.t==="vente"&&m.paye===false).reduce((a,m)=>a+(m.lines||[]).reduce((x,l)=>x+l.q*l.p,0),0), rec=EQ.cmds.filter(c=>!c.vu).length;
  const it=[]; if(rel.length-ann) it.push(`📅 <b>${rel.length-ann}</b> cliente(s) à relancer`); if(ann) it.push(`🎂 <b>${ann}</b> anniversaire(s)`); if(du) it.push(`💳 <b>${eur(du)}</b> à encaisser`); if(rec) it.push(`📥 <b>${rec}</b> commande(s) reçue(s) par ton lien`);
  if(!it.length) return;
  ouvrir(`<h3 style="margin-top:0;font-family:'Playfair Display',serif;color:var(--vert)">☀️ Aujourd'hui</h3><div style="display:grid;gap:8px;font-size:16px">${it.map(x=>`<div>${x}</div>`).join("")}</div><div class="toolbar" style="margin-top:14px"><button class="btn or" onclick="document.getElementById('modal').classList.add('hide');allerA('cli')">👥 Voir mes clientes</button>${rec?`<button class="btn" onclick="document.getElementById('modal').classList.add('hide');allerA('bon');document.querySelector('#bonSeg button[data-b=recues]').click()">📥 Commandes</button>`:""}</div>`); }

/* ============ PAGE CATALOGUE CLIENTE ============ */
async function startVitrine(fs, uid){
  document.body.classList.add("vitrine");
  const css=document.createElement("style"); css.textContent=`body.vitrine>header,body.vitrine>nav,body.vitrine main,body.vitrine #offline,body.vitrine #login,body.vitrine #codeBox{display:none!important}
  #vit{max-width:760px;margin:0 auto;padding:0 12px 120px}#vit .vh{background:var(--vert);color:#fff;text-align:center;padding:22px 12px;border-radius:0 0 20px 20px;margin:0 -12px 14px}#vit .vh small{color:var(--or);letter-spacing:3px;text-transform:uppercase;font-size:11px}#vit .vh b{display:block;font-family:'Playfair Display',serif;font-size:26px}
  .vp{display:flex;flex-wrap:wrap;gap:10px;align-items:center;background:#fff;border:1px solid var(--vert-clair);border-radius:12px;padding:8px;margin-bottom:8px}.vp .i{flex:1;min-width:0}.vp .pr{font-weight:700;color:var(--vert);white-space:nowrap}
  .vdb{background:none;border:none;color:var(--vert);font-weight:600;font-size:13px;padding:0;cursor:pointer}.vdt{font-size:13px;line-height:1.45;color:#444;background:var(--creme,#faf6ec);border-radius:8px;padding:8px 10px;margin-top:6px}
  #vCart{position:fixed;left:0;right:0;bottom:0;background:var(--vert);color:#fff;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;z-index:20}`;
  document.head.appendChild(css);
  const div=document.createElement("div"); div.id="vit"; document.body.prepend(div);
  let V={}; try{ const d=await fs.collection("vitrines").doc(uid).get(); if(d.exists) V=d.data(); }catch(e){}
  if(!V.nom&&!V.vend&&!Object.keys(V).length){ div.innerHTML=`<div class="vh"><b>Catalogue</b></div><div class="empty">Ce lien n'est pas (encore) actif. Demande un nouveau lien à ta conseillère 😊</div>`; return; }
  REGL.coul=V.coul||"vert"; REGL.nom=V.nom||""; if(V.remises) REGL.remises={...REGL.remises,...V.remises}; try{ appliquerTheme(); }catch(e){} recalcPrix();
  const CART=[]; let FAMV="", RUB="";
  if(!window.DESC_M){ const sc=document.createElement("script"); sc.src="desc.js"; sc.onload=()=>{ try{ montrer(); }catch(e){} }; document.head.appendChild(sc); }
  const descDe=p=>{ const M=window.DESC_M, U=window.DESC_U; if(!M) return ""; const i=M[p.ref]; return i==null?"":U[i]; };
  const PAYC=Array.isArray(V.pay)?V.pay.filter(p=>typeof p==="string").slice(0,8):["Espèces","Wero"];
  const infoPay=p=> p==="Wero"? (V.wero?`Envoie le montant par <b>Wero</b> au <b>${eqEsc(V.wero)}</b> depuis l'appli de ta banque, en mettant ton prénom en message 😊`:`Ta conseillère t'enverra son numéro Wero.`)
    : p==="Espèces"? `Tu règles en espèces à la remise de ta commande.` : p==="Virement"? `Ta conseillère t'enverra son RIB.` : p==="PayPal"? `Ta conseillère t'enverra son lien PayPal.` : p==="Carte bancaire"? `Paiement par carte à la remise de ta commande.` : p==="Chèque"? `Tu règles par chèque à la remise de ta commande.` : "";
  div.innerHTML=`<div class="vh"><small>${eqEsc(V.nom||"Duo d'Essence")}</small><b>Mon catalogue</b><div style="font-size:13px;opacity:.85">${V.vend?"avec "+eqEsc(V.vend):""}</div></div>
    <div class="search"><input id="vQ" placeholder="🔎 Cherche un parfum, une marque, un produit… (ex : Sauvage, vanille, gel douche)" autocomplete="off"></div>
    <div class="famb" id="vRub" style="margin:10px 0 4px"></div>
    <div class="famb hide" id="vFam" style="margin:6px 0 10px"></div>
    <div id="vRes"></div>
    <div id="vCart" class="hide"><span id="vCartT"></span><button class="btn or" id="vGo">Valider ma commande</button></div>`;
  $("vRub").innerHTML=Object.keys(RUBS).map(k=>`<button data-r="${k}" style="--c:var(--vert)">${k}</button>`).join("");
  $("vFam").innerHTML=Object.entries(FAMD).map(([k,v])=>`<button data-f="${k}" style="--c:${v[0]}">${k}</button>`).join("");
  const carte=p=>`<div class="vp">${thumb(p)}<div class="i"><b style="font-size:14px">${eqEsc(label(p))}</b>${p.rep?`<div class="muted" style="font-size:12px">≈ ${eqEsc(p.rep)}</div>`:""}<div class="muted" style="font-size:12px">${eqEsc(p.fmt||"")}</div></div><span class="pr">${eur(p.prix)}</span><button class="btn small" data-add="${eqEsc(p.ref)}">+</button>${descDe(p)?`<div class="vd" style="flex-basis:100%"><button class="vdb" data-inf="${eqEsc(p.ref)}">ℹ️ Bienfaits</button><div class="vdt hide">${eqEsc(descDe(p))}</div></div>`:""}</div>`;
  const montrer=()=>{ const q=$("vQ").value.trim(); let L=[];
    if(q) L=chercher(q).filter(p=>p.prix>0);
    else if(RUB&&RUB!==RUBP&&!FAMV){ const C=RUBS[RUB]; L=Object.values(PROD).filter(p=>C.includes(p.cat)&&p.prix>0&&!p.arret).map((p,i)=>[p,i]).sort((x,y)=>C.indexOf(x[0].cat)-C.indexOf(y[0].cat)||x[1]-y[1]).map(x=>x[0]); }
    else if(FAMV){ L=Object.entries(FAM).filter(([b,f])=>f[0]===FAMV&&PB[b]).map(([b])=>{ const V=PB[b].filter(p=>!p.arret); return V.find(p=>/70/.test(p.fmt))||V[0]; }).filter(Boolean); }
    $("vRes").innerHTML = L.length ? L.slice(0,q?60:250).map(carte).join("") : `<div class="empty">${q||FAMV||(RUB&&RUB!==RUBP)?"Aucun produit trouvé.":RUB===RUBP?"Choisis une famille de parfum 👆":"Tape le nom d'un produit ou choisis une rubrique 👆"}</div>`; };
  $("vRub").addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return; RUB=b.dataset.r; FAMV=""; $("vQ").value=""; document.querySelectorAll("#vRub button").forEach(x=>x.classList.toggle("on",x===b)); document.querySelectorAll("#vFam button").forEach(x=>x.classList.remove("on")); $("vFam").classList.toggle("hide",RUB!==RUBP); montrer(); });
  $("vQ").addEventListener("input",()=>{ FAMV=""; RUB=""; $("vFam").classList.add("hide"); document.querySelectorAll("#vRub button").forEach(x=>x.classList.remove("on")); document.querySelectorAll("#vFam button").forEach(x=>x.classList.remove("on")); montrer(); });
  $("vFam").addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return; FAMV=b.dataset.f; $("vQ").value=""; document.querySelectorAll("#vFam button").forEach(x=>x.classList.toggle("on",x===b)); montrer(); });
  const majCart=()=>{ const n=CART.reduce((a,l)=>a+l.q,0), t=CART.reduce((a,l)=>a+l.q*l.p,0); $("vCart").classList.toggle("hide",!n); $("vCartT").innerHTML=`🛍️ ${n} article(s) · <b>${eur(t)}</b>`; };
  $("vRes").addEventListener("click",e=>{ const ib=e.target.closest("button[data-inf]"); if(ib){ const t=ib.nextElementSibling; t.classList.toggle("hide"); ib.textContent=t.classList.contains("hide")?"ℹ️ Bienfaits":"▲ Fermer"; return; } const b=e.target.closest("button[data-add]"); if(!b) return; const p=PROD[b.dataset.add]; const ex=CART.find(l=>l.ref===p.ref); if(ex) ex.q++; else CART.push({ref:p.ref,q:1,p:p.prix}); majCart(); toast("Ajouté ✓"); });
  $("vGo").onclick=()=>{ const t=CART.reduce((a,l)=>a+l.q*l.p,0);
    ouvrir(`<h3 style="margin-top:0">🛍️ Ma commande</h3><div id="vLines">${CART.map((l,i)=>{const p=PROD[l.ref]; return `<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><span style="flex:1;font-size:13px">${eqEsc(label(p))} <span class="muted">${eqEsc(p.fmt||"")}</span></span><input type="number" min="0" value="${l.q}" data-i="${i}" style="width:60px"><b style="white-space:nowrap">${eur(l.p)}</b></div>`;}).join("")}</div>
      <div style="text-align:right;font-weight:700;margin:8px 0" id="vTot">Total : ${eur(t)}</div>
      <div class="form2"><label class="f">Prénom *<input id="vPre"></label><label class="f">Nom *<input id="vNom"></label><label class="f">Téléphone *<input id="vTel" type="tel"></label><label class="f">Email<input id="vMail" type="email"></label></div>
      ${PAYC.length?`<div style="margin-top:10px;font-weight:600">💳 Comment veux-tu payer ? *</div><div class="pays" id="vPay" style="margin-top:6px">${PAYC.map(p=>`<button data-p="${eqEsc(p)}">${p==="Wero"?"📱 ":p==="Espèces"?"💶 ":""}${eqEsc(p)}</button>`).join("")}</div><div id="vPayInfo" class="muted" style="font-size:13px;margin-top:6px"></div>`:""}
      <label class="f" style="margin-top:6px">Un message ? (livraison, question…)<textarea id="vNote" style="min-height:50px"></textarea></label>
      <button class="btn or" id="vSend" style="width:100%;margin-top:10px">✓ Envoyer ma commande</button><div id="vMsg" style="color:var(--rouge);margin-top:6px"></div>
      <p class="muted" style="font-size:11px;margin-top:8px">Tes coordonnées servent uniquement à ta conseillère pour traiter ta commande.</p>`);
    let PAYX=""; if($("vPay")) $("vPay").addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return; PAYX=b.dataset.p; document.querySelectorAll("#vPay button").forEach(x=>x.classList.toggle("on",x===b)); $("vPayInfo").innerHTML=infoPay(PAYX); $("vMsg").textContent=""; });
    $("vLines").addEventListener("input",e=>{ const i=e.target.dataset.i; if(i==null) return; CART[i].q=Math.max(0,parseInt(e.target.value,10)||0); $("vTot").textContent="Total : "+eur(CART.reduce((a,l)=>a+l.q*l.p,0)); majCart(); });
    $("vSend").onclick=async()=>{ const L=CART.filter(l=>l.q>0).slice(0,40), pre=$("vPre").value.trim(), nom=$("vNom").value.trim(), tel=$("vTel").value.trim();
      if(!pre||!nom||!tel){ $("vMsg").textContent="Écris ton prénom, ton nom et ton téléphone."; return; } if(!L.length){ $("vMsg").textContent="Ta commande est vide."; return; } if(PAYC.length&&!PAYX){ $("vMsg").textContent="Choisis comment tu veux payer."; return; }
      $("vSend").disabled=true;
      try{ await fs.collection("commandes").add({pour:uid,prenom:pre.slice(0,40),nom:nom.slice(0,40),tel:tel.slice(0,25),email:$("vMail").value.trim().slice(0,80),note:$("vNote").value.trim().slice(0,400),paie:String(PAYX||"").slice(0,30),lines:L.map(l=>({ref:String(l.ref).slice(0,30),q:Math.min(99,l.q),p:Math.round(l.p*100)/100})),created:new Date().toISOString()});
        CART.length=0; majCart();
        $("mBody").innerHTML=`<h3 style="margin-top:0;color:var(--vert2)">✓ Commande envoyée !</h3><p>Merci ${eqEsc(pre)} 💚 ${eqEsc(V.vend||"Ta conseillère")} a bien reçu ta commande et va revenir vers toi très vite.</p>${PAYX?`<div class="box" style="margin-bottom:10px;font-size:14px">💳 Paiement choisi : <b>${eqEsc(PAYX)}</b><br>${infoPay(PAYX)}</div>`:""}${V.tel?`<a class="btn or" style="display:block;text-align:center" href="https://wa.me/${waNum(V.tel)}?text=${encodeURIComponent("Coucou ! Je viens de passer commande sur ton catalogue 😊 ("+pre+" "+nom+")")}" target="_blank" rel="noopener">📲 Prévenir sur WhatsApp</a>`:""}`;
      }catch(e){ $("vMsg").textContent="L'envoi n'a pas marché, réessaie dans un instant."; $("vSend").disabled=false; } }; };
  montrer();
}
function recalcPrix(){ try{ Object.values(PROD).forEach(p=>{ /* le getter prix lit REGL.remises */ }); }catch(e){} }
