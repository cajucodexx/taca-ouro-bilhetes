// Administração: pedidos, pesquisa, aprovação, envio do PDF por WhatsApp, testes, PDFs e definições
let ME=null,TK=[],SET=DEFAULT_SETTINGS,tab="pedidos",flt="todos",q="",loadErr="";
const root=$("#app"),dlg=$("#dlg");
const LBL={pendente:"Pendente",aprovado:"Aprovado",rejeitado:"Rejeitado"};
const real=t=>!t.is_test;
const inFlt=(t,f)=>f=="todos"||(f=="teste"?t.is_test:real(t)&&t.status==f);
const cnt=f=>TK.filter(t=>inFlt(t,f)).length;
const dupBI=t=>real(t)&&t.status!="rejeitado"&&TK.filter(x=>real(x)&&x.bi==t.bi&&x.status!="rejeitado").length>1;
const approved=()=>TK.filter(t=>real(t)&&t.status=="aprovado").sort((a,b)=>a.full_name.localeCompare(b.full_name,"pt",{sensitivity:"base"}));
function match(t){
 if(!q.trim())return true;const n=fold(q),c=q.trim().toUpperCase().replace(/\s/g,"");
 return t.code.includes(c)||t.code.replace(/^T[OT]-/,"").includes(c)||t.bi.includes(c)||fold(t.full_name).includes(n)||(/^[\d\s+]{5,}$/.test(q.trim())&&(t.phone||"").includes(q.replace(/\D/g,"")));
}
function nav(){
 $("#lb").innerHTML=API.local?'<div class="banner">Modo local de demonstração: os dados ficam só neste navegador e não há login.</div>':"";
 $("#nav").innerHTML=ME?[["pedidos","inbox","Pedidos"],["aprovados","list","Aprovados"],["definicoes","cog","Definições"]].map(([k,i,t])=>`<a href="#${k}" data-tab="${k}" class="${tab==k?"on":""}">${ic(i)}<span>${t}</span></a>`).join("")+(API.local?"":`<a href="#sair" data-out="1">${ic("out")}<span>Sair</span></a>`):"";
}
function login(err=""){
 nav();root.innerHTML=`<div class="sh"><h2>Entrar</h2></div><form id="lf" class="card login form" style="max-width:440px"><label class="fld">Email<input id="le" type="email" required autocomplete="username"></label><label class="fld">Palavra-passe<input id="lp" type="password" required autocomplete="current-password"></label><p class="errmsg" id="lm" role="alert">${esc(err)}</p><button type="submit">Entrar</button></form>`;
}

function card(t){
 return`<article class="tk ${t.status}${t.is_test?" test":""}" data-id="${t.id}"><div class="th"><span class="code">${esc(t.code)}</span><span style="display:flex;gap:6px;align-items:center">${t.is_test?'<span class="tag-test">TESTE</span>':""}<span class="bd ${t.status}">${LBL[t.status]}</span></span></div>
 <h3>${esc(t.full_name)}</h3><div class="meta"><span>BI <b>${esc(t.bi)}</b></span><span>${kz(t.price)}</span>${t.phone?`<span>WhatsApp <b>${esc(waShow(t.phone))}</b></span>`:""}<span>${fdate(t.created_at)}</span>${dupBI(t)?'<span class="dup">BI repetido</span>':""}</div>
 <div class="acts">${t.proof_path!="teste"?'<button type="button" class="g" data-act="proof">Comprovativo</button>':""}${t.status=="pendente"?'<button type="button" class="ok" data-act="aprovado">Aprovar</button><button type="button" class="no" data-act="rejeitado">Rejeitar</button>':""}${t.status=="aprovado"?'<button type="button" data-act="share">Enviar PDF no WhatsApp</button><button type="button" class="g" data-act="pdf">Baixar PDF</button><button type="button" class="g" data-act="pendente">Reverter</button>':""}${t.status=="rejeitado"?'<button type="button" class="g" data-act="pendente">Reverter</button>':""}</div>
 <div class="acts sub"><button type="button" data-act="teste">${t.is_test?"Tirar marca de teste":"Marcar como teste"}</button></div></article>`;
}
const lista=L=>L.length?L.map(card).join(""):`<div class="nodata" style="grid-column:1/-1">${TK.length?"Nenhum pedido encontrado com este filtro ou pesquisa.":"Ainda não há pedidos de bilhetes."}</div>`;

function pedidos(){
 const R=TK.filter(real),L=TK.filter(t=>inFlt(t,flt)&&match(t)),pay=R.filter(t=>t.status=="aprovado").reduce((s,t)=>s+(+t.price||0),0);
 return`<div class="sh"><h2>Pedidos</h2><button type="button" class="g" data-refresh="1" style="order:4">Actualizar</button></div>${loadErr?`<div class="alert bad" style="margin-bottom:14px">${esc(loadErr)}</div>`:""}
 <div class="stats"><div class="stat"><span>Pedidos reais</span><strong>${R.length}</strong></div><div class="stat"><span>Pendentes</span><strong>${R.filter(t=>t.status=="pendente").length}</strong></div><div class="stat"><span>Aprovados</span><strong>${R.filter(t=>t.status=="aprovado").length}</strong></div><div class="stat hl"><span>Total confirmado</span><strong>${kz(pay)}</strong></div></div>
 <div class="bar"><input id="sq" type="search" placeholder="Pesquisar por ID do bilhete, nº do BI, nome ou telefone" value="${esc(q)}" aria-label="Pesquisar" autocomplete="off"><button type="button" class="g" data-newtest="1">+ Pedido de teste</button></div>
 <div class="seg" role="group" aria-label="Filtrar por estado">${[["todos","Todos"],["pendente","Pendentes"],["aprovado","Aprovados"],["rejeitado","Rejeitados"],["teste","Testes"]].map(([k,l])=>`<button type="button" class="${flt==k?"on":""}" data-flt="${k}">${l}<small>${cnt(k)}</small></button>`).join("")}</div>
 ${flt=="teste"?`<div class="alert warn" style="margin-top:14px">Os pedidos de teste não contam nas estatísticas, não entram na lista final em PDF e os PDFs deles trazem a marca “TESTE”. ${cnt("teste")?'<button type="button" class="no" data-deltests="1" style="margin-left:8px">Apagar todos os testes</button>':""}</div>`:""}
 <div id="lst" class="grid" style="margin-top:16px">${lista(L)}</div>`;
}

const atb=(L,V)=>V.length?V.map(t=>`<tr data-id="${t.id}"><td>${L.indexOf(t)+1}</td><td><b>${esc(t.full_name)}</b></td><td style="font-family:ui-monospace,Menlo,Consolas,monospace">${esc(t.bi)}</td><td>${esc(t.code)}</td><td style="text-align:right;white-space:nowrap"><button type="button" class="g" data-act="share" style="min-height:36px;padding:6px 12px">WhatsApp</button> <button type="button" class="g" data-act="pdf" style="min-height:36px;padding:6px 12px">PDF</button></td></tr>`).join(""):`<tr><td colspan="5" class="mu" style="text-align:center">${L.length?"Nada encontrado.":"Ainda não há pagamentos confirmados."}</td></tr>`;
function aprovados(){
 const L=approved(),V=L.filter(match),nt=TK.filter(t=>t.is_test&&t.status=="aprovado").length;
 return`<div class="sh"><h2>Pagamentos confirmados</h2></div>
 <div class="bar"><input id="sq" type="search" placeholder="Pesquisar por ID, BI ou nome" value="${esc(q)}" aria-label="Pesquisar" autocomplete="off"><button type="button" class="big" data-act="list"${L.length?"":" disabled"}>Gerar lista em PDF (${L.length})</button></div>
 ${nt?`<p class="note" style="margin:-6px 0 14px">${nt} pedido(s) de teste aprovado(s) não aparecem nesta lista nem no PDF.</p>`:""}
 <div class="tw num"><table><thead><tr><th>Nº</th><th>Nome completo</th><th>Nº do BI</th><th>Bilhete</th><th></th></tr></thead><tbody id="atb">${atb(L,V)}</tbody></table></div>`;
}

function definicoes(){
 const s=SET;
 return`<div class="sh"><h2>Definições do bilhete</h2></div><p class="mu" style="margin:0 0 14px">Estes dados aparecem no site público. O preço novo só se aplica a pedidos feitos depois de guardar.</p>
 <form id="sf" class="card form" style="max-width:760px" novalidate><div class="setgrid">
 <label class="fld">Preço do bilhete (Kz)<input id="sp" type="number" min="0" step="1" inputmode="numeric" value="${s.price||""}" required></label>
 <label class="fld">WhatsApp da organização<input id="sw" type="text" inputmode="tel" value="${esc(s.whatsapp)}" required><small>Com indicativo, ex.: 244933246632</small></label>
 <label class="fld full">IBAN<input id="si" type="text" autocapitalize="characters" value="${esc(fmtIban(s.iban))}" placeholder="AO06 0000 0000 0000 0000 0000 0" required><small>Formato de Angola: AO06 seguido de 21 números (25 caracteres).</small></label>
 <label class="fld">Titular da conta<input id="sh" type="text" value="${esc(s.holder)}"></label>
 <label class="fld">Banco<input id="sb" type="text" value="${esc(s.bank)}"></label>
 <label class="fld full">Nota para o comprador (opcional)<input id="sn" type="text" value="${esc(s.note)}" placeholder="Ex.: Use o seu nome como descrição da transferência"></label></div>
 <p class="errmsg" id="se" role="alert"></p><button type="submit" class="big" style="justify-self:start">Guardar definições</button></form>`;
}

function render(){nav();if(!ME)return login();root.innerHTML=tab=="aprovados"?aprovados():tab=="definicoes"?definicoes():pedidos()}
async function load(){loadErr="";try{[TK,SET]=await Promise.all([API.listTickets(),API.getSettings()])}catch(e){loadErr=clean(e)}render()}

async function openProof(t){
 dlg.innerHTML=`<div class="dg"><div class="hd"><div><b class="code" style="font:800 16px ui-monospace,Menlo,Consolas,monospace">${esc(t.code)}</b> <span class="bd ${t.status}">${LBL[t.status]}</span><h3 style="margin:6px 0 0;font-size:18px">${esc(t.full_name)}</h3><div class="mu" style="font-weight:600">BI ${esc(t.bi)} · ${kz(t.price)} · ${fdate(t.created_at)}</div></div><button type="button" class="g" data-close="1">Fechar</button></div><div class="pv" id="pv">A carregar…</div><div class="acts" data-id="${t.id}">${t.status!="aprovado"?'<button type="button" class="ok" data-act="aprovado">Aprovar</button>':""}${t.status!="rejeitado"?'<button type="button" class="no" data-act="rejeitado">Rejeitar</button>':""}</div></div>`;
 if(!dlg.open)dlg.showModal();
 try{const u=await API.proofUrl(t);const pv=$("#pv");if(!u){pv.textContent="Pedido de teste: não tem comprovativo.";return}
  pv.innerHTML=/\.pdf(\?|$)|^data:application\/pdf/.test(u)?`<iframe src="${esc(u)}" title="Comprovativo"></iframe>`:`<img src="${esc(u)}" alt="Comprovativo de pagamento de ${esc(t.full_name)}">`;
  if(pv.firstChild.tagName=="IMG")pv.firstChild.onerror=()=>pv.textContent="Não foi possível abrir o comprovativo."}
 catch(e){$("#pv").textContent="Não foi possível abrir o comprovativo: "+clean(e)}
}

// Gera o PDF, publica-o e abre o diálogo para enviar o link ao WhatsApp do comprador (1 clique do administrador)
function shareMsg(t,url){return`${t.is_test?"[TESTE] ":""}Olá ${t.full_name.split(" ")[0]}! ✅ O seu pagamento foi confirmado.\n\nBilhete: ${t.code}\n${EVENT.name} · ${EVENT.date}\n\nBaixe o seu comprovativo em PDF e apresente-o à entrada:\n${url}`}
async function share(t,fresh){
 dlg.innerHTML=`<div class="dg"><div class="hd"><h3 style="margin:0;font-size:18px">${fresh?"Aprovado ✓ · ":""}Enviar PDF ao comprador</h3><button type="button" class="g" data-close="1">Fechar</button></div><p class="mu" style="margin:0" id="shs">A preparar o PDF…</p></div>`;
 if(!dlg.open)dlg.showModal();
 try{
  if(!t.pdf_path||API.local){const blob=await PDF.ticket(t,SET,{save:false});await API.publishPdf(t,blob)}
  const url=API.pdfUrl(t);
  dlg.innerHTML=`<div class="dg"><div class="hd"><div><h3 style="margin:0;font-size:18px">${fresh?"Aprovado ✓ · ":""}Enviar PDF ao comprador</h3><div class="mu" style="font-weight:600">${esc(t.full_name)} · ${esc(t.code)}${t.is_test?" · TESTE":""}</div></div><button type="button" class="g" data-close="1">Fechar</button></div>
  <div class="sharebox"><label class="fld">WhatsApp do comprador<input id="shp" type="tel" inputmode="tel" value="${esc(t.phone||"")}" placeholder="9XX XXX XXX"><small>Se o número estiver errado, corrija aqui antes de enviar.</small></label>
  <a class="wa" id="shw" target="_blank" rel="noopener" href="#">Abrir WhatsApp com o PDF</a>
  <p class="mu" style="margin:0;font-size:13.5px">O WhatsApp abre com a mensagem pronta e o link do PDF: basta carregar em Enviar. Link do PDF:</p><code>${esc(url)}</code>
  <div class="acts"><button type="button" class="g" data-copyurl="${esc(url)}">Copiar link</button><button type="button" class="g" data-act="pdf">Baixar PDF</button></div></div></div>`;
  dlg.querySelector(".dg").dataset.id=t.id;
  const upd=()=>{const a=$("#shw"),p=$("#shp").value;if(validPhone(p)){a.href=waLink(normPhone(p),shareMsg(t,url));a.removeAttribute("aria-disabled");a.style.opacity=1}else{a.href="#";a.setAttribute("aria-disabled","true");a.style.opacity=.5}};
  $("#shp").addEventListener("input",upd);upd();
 }catch(e){$("#shs").textContent="Não foi possível preparar o PDF: "+clean(e)}
}

async function act(a,id){
 const t=TK.find(x=>x.id==id);if(!t)return;
 if(a=="proof")return openProof(t);
 if(a=="pdf"){try{await PDF.ticket(t,SET)}catch(e){toast("Não foi possível gerar o PDF.")}return}
 if(a=="share")return share(t,false);
 if(a=="teste"){try{await API.setTest(t,!t.is_test);t.is_test=!t.is_test;render();toast(t.is_test?"Marcado como teste: sai das estatísticas e da lista final.":"Marca de teste removida.",4200)}catch(e){toast(clean(e),5000)}return}
 if(a=="aprovado"&&!confirm(`Aprovar o bilhete ${t.code} de ${t.full_name}?\nConfirme que o valor e o nome no comprovativo estão correctos.`))return;
 if(a=="rejeitado"&&!confirm(`Rejeitar o pedido ${t.code} de ${t.full_name}?`))return;
 if(a=="pendente"&&!confirm(`Voltar o pedido ${t.code} para pendente?${t.status=="aprovado"?"\nO link do PDF enviado deixa de funcionar.":""}`))return;
 try{await API.setStatus(t,a);t.status=a;t.decided_at=a=="pendente"?null:new Date().toISOString();if(dlg.open)dlg.close();render();
  if(a=="aprovado")await share(t,true);else toast(a=="rejeitado"?"Pedido rejeitado.":"Pedido voltou a pendente.",3800)}
 catch(e){toast(clean(e),5000)}
}
function newTest(){
 dlg.innerHTML=`<div class="dg"><div class="hd"><div><h3 style="margin:0;font-size:18px">Novo pedido de teste</h3><div class="mu" style="font-weight:600">Fica marcado como TESTE: não entra nas estatísticas nem na lista final.</div></div><button type="button" class="g" data-close="1">Fechar</button></div>
 <form id="nt" class="form" novalidate style="max-width:none"><label class="fld">Nome completo<input id="tn" type="text" value="Teste da Organização"></label><label class="fld">Nº do BI<input id="tb" type="text" value="000000000LA000" autocapitalize="characters"></label><label class="fld">WhatsApp para receber o PDF<input id="tp" type="tel" inputmode="tel" placeholder="9XX XXX XXX"><small>Use o seu número para ver a mensagem chegar.</small></label>
 <p class="errmsg" id="te" role="alert"></p><button type="submit" class="big" style="justify-self:start">Criar pedido de teste</button></form></div>`;
 if(!dlg.open)dlg.showModal();
}

document.addEventListener("click",async e=>{
 const T=e.target.closest("[data-tab]");if(T){e.preventDefault();tab=T.dataset.tab;q="";history.replaceState(null,"","#"+tab);render();if(tab!="definicoes")load();return}
 if(e.target.closest("[data-out]")){e.preventDefault();await API.signOut();ME=null;TK=[];render();return}
 if(e.target.closest("[data-close]")){dlg.close();return}
 if(e.target.closest("[data-refresh]")){await load();toast("Actualizado");return}
 if(e.target.closest("[data-newtest]")){newTest();return}
 const cu=e.target.closest("[data-copyurl]");if(cu){try{await navigator.clipboard.writeText(cu.dataset.copyurl);toast("Link copiado")}catch(x){toast("Seleccione e copie o link")}return}
 if(e.target.closest("[data-deltests]")){const L=TK.filter(t=>t.is_test);if(!L.length)return;if(!confirm(`Apagar ${L.length} pedido(s) de teste? Esta acção não pode ser desfeita.`))return;
  try{await API.deleteTests(L);TK=TK.filter(t=>!t.is_test);render();toast("Testes apagados.")}catch(x){toast(clean(x),5000)}return}
 const F=e.target.closest("[data-flt]");if(F){flt=F.dataset.flt;render();return}
 const B=e.target.closest("[data-act]");if(!B)return;const a=B.dataset.act;
 if(a=="list"){B.disabled=true;try{await PDF.list(approved())}catch(x){toast("Não foi possível gerar a lista.")}B.disabled=false;return}
 const id=B.closest("[data-id]")?.dataset.id;if(id)act(a,id);
});
dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close()});
document.addEventListener("input",e=>{
 if(e.target.id=="sq"){q=e.target.value;if(tab=="pedidos")$("#lst").innerHTML=lista(TK.filter(t=>inFlt(t,flt)&&match(t)));else{const L=approved();$("#atb").innerHTML=atb(L,L.filter(match))}}
 if(e.target.id=="si")e.target.value=e.target.value.toUpperCase();
 if(e.target.id=="tb")e.target.value=e.target.value.toUpperCase().replace(/\s/g,"");
});
document.addEventListener("submit",async e=>{
 if(e.target.id=="lf"){e.preventDefault();const m=$("#lm");m.textContent="A entrar…";try{await API.signIn($("#le").value.trim(),$("#lp").value);ME=await API.session();await load()}catch(x){m.textContent=clean(x)}}
 if(e.target.id=="nt"){e.preventDefault();const er=$("#te"),n=$("#tn").value,b=$("#tb").value,p=$("#tp").value;er.textContent="";
  if(!validName(n)){er.textContent="Escreva um nome com nome e apelido.";return}if(!validBI(b)){er.textContent="BI inválido. Exemplo: 000000000LA000.";return}if(!validPhone(p)){er.textContent="WhatsApp inválido. Exemplo: 9XX XXX XXX.";return}
  try{const t=await API.createTest({name:n,bi:b,phone:p});TK.unshift(t);flt="teste";tab="pedidos";dlg.close();render();toast("Pedido de teste criado. Aprove-o para testar o envio do PDF.",4500)}catch(x){er.textContent=clean(x)}}
 if(e.target.id=="sf"){e.preventDefault();const er=$("#se"),iban=$("#si").value.replace(/\s+/g,"").toUpperCase(),w=$("#sw").value.replace(/\D/g,""),p=Number($("#sp").value);er.textContent="";
  if(!(p>0)){er.textContent="Indique um preço maior que zero.";return}
  if(w.length<9){er.textContent="Número de WhatsApp inválido. Inclua o indicativo (244...).";return}
  if(iban.length<15){er.textContent="Indique o IBAN.";return}
  const warn=/^AO\d{23}$/.test(iban)?"":" (atenção: o formato não parece um IBAN de Angola)";
  try{SET=await API.saveSettings({price:p,iban,holder:$("#sh").value,bank:$("#sb").value,whatsapp:w,note:$("#sn").value});render();toast("Definições guardadas"+warn,warn?5000:3200)}catch(x){er.textContent=clean(x)}}
});
addEventListener("hashchange",()=>{const h=location.hash.slice(1);if(["pedidos","aprovados","definicoes"].includes(h)&&h!=tab&&ME){tab=h;render();if(tab!="definicoes")load()}});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&ME&&!dlg.open&&tab!="definicoes"&&!document.activeElement?.matches?.("input,select,textarea"))load()});
(async()=>{
 const h=location.hash.slice(1);if(["pedidos","aprovados","definicoes"].includes(h))tab=h;
 try{ME=await API.session()}catch(e){loadErr=clean(e)}
 if(ME)await load();else login(loadErr);
})();
