// Site público: comprar bilhete e consultar/baixar o comprovativo
let ST=DEFAULT_SETTINGS,LOADERR="",file=null,busy=false,redir=null,lastSent=null;
const root=$("#app");
const lastSaved=()=>{try{return JSON.parse(localStorage.getItem("tb_last"))||{}}catch(e){return{}}};

function nav(v){
 $("#nav").innerHTML=[["comprar","ticket","Comprar"],["consultar","search","Meu bilhete"]].map(([k,i,t])=>`<a href="#/${k}" class="${v==k?"on":""}">${ic(i)}<span>${t}</span></a>`).join("");
 $("#fw").innerHTML=ST.whatsapp?`<a href="${waLink(ST.whatsapp,"Olá! Tenho uma dúvida sobre o meu bilhete da Taça de Ouro 2027.")}" target="_blank" rel="noopener">WhatsApp ${esc(waShow(ST.whatsapp))}</a>`:"";
 $("#lb").innerHTML=API.local?'<div class="banner">Modo local de demonstração: os dados ficam só neste navegador.</div>':"";
}
const hero=()=>`<section class="hero slim"><div class="hero-main"><img src="assets/logo-380.png" width="128" height="150" alt="Logótipo Taça de Ouro"><div><p class="kick">${esc(EVENT.sub)} · ${esc(EVENT.name)}</p><h1>Bilhetes</h1><p class="sub">Garanta a sua entrada: pague por transferência, envie o comprovativo e receba o PDF de acesso.</p></div></div>
<dl class="info"><div><dt>Data</dt><dd>${esc(EVENT.date)}</dd></div><div><dt>Local</dt><dd>${esc(EVENT.place)}</dd></div><div><dt>Horário</dt><dd>${esc(EVENT.time)}</dd></div><div><dt>Bilhete</dt><dd>${ST.price?kz(ST.price):"A definir"}</dd></div></dl></section>`;

function comprar(){
 const ok=ST.iban&&ST.price>0,sub=`<div class="sh"><h2>Como funciona</h2></div>
 <ol class="steps"><li><b>Pague</b><span>Faça a transferência do valor do bilhete para o IBAN abaixo.</span></li><li><b>Preencha</b><span>Escreva o nome completo e o nº do BI e anexe a foto do comprovativo.</span></li><li><b>Envie no WhatsApp</b><span>Abrimos o WhatsApp com a mensagem pronta para a organização.</span></li><li><b>Receba o PDF</b><span>Depois de aprovado, baixe o comprovativo em “Meu bilhete” e mostre-o à entrada.</span></li></ol>`;
 const pay=`<div class="sh"><h2>Pagamento</h2></div><div class="pay"><div class="price"><span>Valor do bilhete</span><strong>${ST.price?kz(ST.price):"A definir"}</strong><em>por pessoa</em></div>
 <div class="card">${ST.iban?`<div class="kv"><span>IBAN</span><div class="iban"><code id="iban">${esc(fmtIban(ST.iban))}</code><button type="button" class="g" data-copy="${esc(ST.iban)}">Copiar IBAN</button></div></div>${ST.holder?`<div class="kv"><span>Titular da conta</span><b>${esc(ST.holder)}</b></div>`:""}${ST.bank?`<div class="kv"><span>Banco</span><b>${esc(ST.bank)}</b></div>`:""}${ST.note?`<div class="kv"><span>Nota</span><b>${esc(ST.note)}</b></div>`:""}`:`<div class="alert warn">Os dados de pagamento ainda não estão disponíveis. Volte mais tarde ou fale connosco pelo WhatsApp.</div>`}</div></div>`;
 const form=`<div class="sh"><h2>O seu pedido</h2></div>${LOADERR?`<div class="alert bad">${esc(LOADERR)}</div>`:""}
 <form id="tf" class="card form" novalidate><label class="fld">Nome completo<input id="fn" type="text" autocomplete="name" placeholder="Como está no seu BI" required><small>Nome e apelido, tal como no Bilhete de Identidade.</small></label>
 <label class="fld">Nº do BI<input id="fb" type="text" autocomplete="off" autocapitalize="characters" placeholder="000000000LA000" maxlength="20" required><small>9 números, 2 letras e 3 números (ex.: 000000000LA000).</small></label>
 <label class="fld">O seu WhatsApp<input id="fp" type="tel" inputmode="tel" autocomplete="tel" placeholder="9XX XXX XXX" maxlength="20" required><small>Quando o pagamento for confirmado, enviamos o PDF de entrada para este número.</small></label>
 <div class="fld"><span>Comprovativo de pagamento</span><label class="drop${file?" has":""}" id="dz"><input id="ff" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" aria-label="Anexar comprovativo"><span class="t">${file?esc(file.name):"Toque para escolher a foto do comprovativo"}</span><span class="s">${file?"Toque para trocar":"JPG, PNG, WEBP ou PDF · até 5 MB"}</span><span id="pv"></span></label></div>
 <p class="errmsg" id="fe" role="alert"></p><button class="big" type="submit" id="fs"${ok&&API.ready()?"":" disabled"}>Enviar pedido</button>${ok?"":'<p class="mu" style="margin:0">O envio abre assim que o preço e o IBAN estiverem definidos.</p>'}</form>`;
 root.innerHTML=hero()+sub+pay+form;
 if(file)showPreview();
}
async function showPreview(){const p=$("#pv");if(!p||!file)return;if(file.type.startsWith("image/")){const u=URL.createObjectURL(file);p.innerHTML=`<img src="${u}" alt="Pré-visualização do comprovativo">`}else p.textContent="PDF seleccionado"}

function sent(r){
 const d=lastSent,msg=`Olá! Acabei de pedir o meu bilhete para a ${EVENT.name}.\n\nID do pedido: ${r.code}\nNome: ${d.name}\nBI: ${d.bi}\nValor: ${kz(r.price)}\n\nJá enviei o comprovativo de pagamento pelo site.`,url=waLink(ST.whatsapp,msg);
 root.innerHTML=`<div class="sh"><h2>Pedido enviado</h2></div><div class="done"><div class="tick" aria-hidden="true">✓</div>
 <div class="codebox"><span>O seu ID de pedido</span><strong>${esc(r.code)}</strong></div>
 <p style="margin:0">Falta só um passo: envie a mensagem no WhatsApp para a organização confirmar o seu pagamento. Guarde o ID acima. Depois de confirmado, enviamos o PDF de entrada para o seu WhatsApp (${esc(waShow(d.phone))}).</p>
 <a class="wa" id="wa" href="${esc(url)}" target="_blank" rel="noopener">Enviar no WhatsApp</a>
 <p class="mu" id="wc" style="margin:0"></p>
 <p style="margin:0">Quando o pedido for aprovado, abra <a href="#/consultar" style="text-decoration:underline;font-weight:700">Meu bilhete</a> com o ID e o seu BI para baixar o PDF de entrada.</p><p style="margin:0"><a href="#/comprar" data-again="1" style="text-decoration:underline;font-weight:700">Fazer outro pedido</a></p></div>`;
 let n=5;const wc=$("#wc");
 const tick=()=>{if(!$("#wc"))return;if(n<=0){location.href=url;return}wc.innerHTML=`A abrir o WhatsApp em ${n}s… <a href="#" id="wcx" style="text-decoration:underline;font-weight:700">Cancelar</a>`;n--;redir=setTimeout(tick,1000)};
 clearTimeout(redir);tick();scrollTo(0,0);
}

function consultar(res,err,vals){
 const s=lastSaved(),v=vals||{code:s.code||"",bi:s.bi||""};
 const form=`<div class="sh"><h2>Meu bilhete</h2></div><p class="mu" style="margin:0 0 14px">Escreva o ID do pedido e o seu BI para ver o estado e baixar o comprovativo.</p>
 <form id="cf" class="card form" novalidate><label class="fld">ID do pedido<input id="cc" type="text" autocapitalize="characters" autocomplete="off" placeholder="TO-XXXXXX" value="${esc(v.code)}" required></label>
 <label class="fld">Nº do BI<input id="cb" type="text" autocapitalize="characters" autocomplete="off" placeholder="000000000LA000" value="${esc(v.bi)}" required></label>
 <p class="errmsg" id="ce" role="alert">${esc(err||"")}</p><button type="submit" id="cs">Consultar</button></form>`;
 let out="";
 if(res){
  const w=ST.whatsapp?`<a class="btn g" href="${waLink(ST.whatsapp,`Olá! Quero saber do meu pedido ${res.code} (${res.full_name}).`)}" target="_blank" rel="noopener">Falar no WhatsApp</a>`:"";
  const msg={pendente:"O seu pagamento ainda está em análise. Assim que for aprovado, o PDF fica disponível aqui.",aprovado:"Pagamento confirmado. Baixe o PDF e apresente-o à entrada do campeonato.",rejeitado:"Não foi possível confirmar este pagamento. Fale connosco pelo WhatsApp para resolver."}[res.status];
  out=`<div class="card res" style="margin-top:18px"><div class="top2"><span class="code" style="font:800 18px ui-monospace,Menlo,Consolas,monospace">${esc(res.code)}</span><span class="bd ${res.status}">${{pendente:"Em análise",aprovado:"Aprovado",rejeitado:"Rejeitado"}[res.status]}</span></div>
  <h3>${esc(res.full_name)}</h3><div class="two"><div class="kv"><span>Nº do BI</span><b>${esc(res.bi)}</b></div><div class="kv" style="margin:0"><span>Valor</span><b>${kz(res.price)}</b></div><div class="kv" style="margin:0"><span>Pedido feito em</span><b>${fdate(res.created_at)}</b></div>${res.status=="aprovado"?`<div class="kv" style="margin:0"><span>Aprovado em</span><b>${fdate(res.decided_at)}</b></div>`:""}</div>
  <p style="margin:0">${msg}</p><div class="acts">${res.status=="aprovado"?'<button type="button" class="big" id="dl">Baixar comprovativo (PDF)</button>':""}${res.status!="aprovado"?w:""}</div></div>`;
  window._res=res;
 }
 root.innerHTML=form+out;
}

function render(){
 clearTimeout(redir);const v=(location.hash.replace(/^#\//,"")||"comprar").split("/")[0];nav(v=="consultar"?"consultar":"comprar");
 if(v=="consultar")consultar();else comprar();
}

document.addEventListener("click",async e=>{
 const c=e.target.closest("[data-copy]");if(c){try{await navigator.clipboard.writeText(c.dataset.copy);toast("IBAN copiado")}catch(x){const r=document.createRange();r.selectNodeContents($("#iban"));getSelection().removeAllRanges();getSelection().addRange(r);toast("Seleccione e copie o IBAN")}}
 if(e.target.id=="wcx"){e.preventDefault();clearTimeout(redir);$("#wc").textContent=""}
 if(e.target.id=="dl"){const b=e.target;b.disabled=true;try{await PDF.ticket(window._res,ST)}catch(x){toast("Não foi possível gerar o PDF.")}b.disabled=false}
});
document.addEventListener("change",e=>{
 if(e.target.id!="ff")return;const f=e.target.files[0];const er=$("#fe");
 if(!f){file=null}else if(!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(f.type)){file=null;e.target.value="";er.textContent="Formato não suportado. Envie JPG, PNG, WEBP ou PDF."}
 else if(f.size>25e6){file=null;e.target.value="";er.textContent="O ficheiro é demasiado grande."}
 else{file=f;er.textContent=""}
 const n=normName($("#fn").value),b=$("#fb").value,ph=$("#fp").value;comprar();$("#fn").value=n;$("#fb").value=b;$("#fp").value=ph;
});
document.addEventListener("input",e=>{if(e.target.id=="fb"){const p=e.target.selectionStart;e.target.value=e.target.value.toUpperCase().replace(/\s/g,"");e.target.classList.remove("bad")}if(e.target.id=="fn"||e.target.id=="fp")e.target.classList.remove("bad")});
document.addEventListener("submit",async e=>{
 if(e.target.id=="tf"){
  e.preventDefault();if(busy)return;const er=$("#fe"),n=$("#fn"),b=$("#fb"),ph=$("#fp");er.textContent="";
  [n,b,ph].forEach(x=>x.classList.remove("bad"));
  if(!validName(n.value)){n.classList.add("bad");er.textContent="Escreva o nome completo (nome e apelido).";n.focus();return}
  if(!validBI(b.value)){b.classList.add("bad");er.textContent="Número de BI inválido. Exemplo: 000000000LA000.";b.focus();return}
  if(!validPhone(ph.value)){ph.classList.add("bad");er.textContent="Número de WhatsApp inválido. Exemplo: 9XX XXX XXX.";ph.focus();return}
  if(!file){er.textContent="Anexe a foto do comprovativo de pagamento.";return}
  busy=true;const bt=$("#fs");bt.disabled=true;bt.textContent="A enviar…";
  try{
   const name=normName(n.value),bi=normBI(b.value),phone=normPhone(ph.value),r=await API.createTicket({name,bi,phone,file});
   lastSent={name,bi,phone};localStorage.setItem("tb_last",JSON.stringify({code:r.code,bi}));file=null;sent(r);
  }catch(x){er.textContent=clean(x);bt.disabled=false;bt.textContent="Enviar pedido"}
  busy=false;
 }
 if(e.target.id=="cf"){
  e.preventDefault();const code=$("#cc").value,bi=$("#cb").value,bt=$("#cs");
  if(!code.trim()||!bi.trim()){consultar(null,"Preencha o ID e o BI.",{code,bi});return}
  bt.disabled=true;bt.textContent="A consultar…";
  try{const r=await API.lookup(code,bi);r?consultar(r,"",{code:r.code,bi:r.bi}):consultar(null,"Não encontrámos nenhum pedido com estes dados. Confira o ID e o BI.",{code,bi})}
  catch(x){consultar(null,clean(x),{code,bi})}
 }
});
addEventListener("hashchange",render);
document.addEventListener("click",e=>{const a=e.target.closest("#nav a,.brand,[data-again]");if(a&&(a.getAttribute("href")||"").replace(/^.*#/,"#")==(location.hash||"#/comprar")){e.preventDefault();file=null;render();scrollTo(0,0)}});
(async()=>{try{ST=await API.getSettings()}catch(e){LOADERR=clean(e)}render()})();
