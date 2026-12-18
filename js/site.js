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
 <ol class="steps"><li><b>Pague</b><span>Faça a transferência do valor do bilhete para o IBAN abaixo.</span></li><li><b>Preencha</b><span>Escreva o nome completo e o WhatsApp e anexe a foto do comprovativo.</span></li><li><b>Envie no WhatsApp</b><span>Abrimos o WhatsApp com a mensagem pronta para a organização.</span></li><li><b>Receba o PDF</b><span>Depois de aprovado, recebe o código do bilhete no WhatsApp e baixa o PDF em “Meu bilhete”.</span></li></ol>`;
 const pay=`<div class="sh"><h2>Pagamento</h2></div><div class="pay"><div class="price"><span>Valor do bilhete</span><strong>${ST.price?kz(ST.price):"A definir"}</strong><em>por pessoa</em></div>
 <div class="card">${ST.iban?`<div class="kv"><span>IBAN</span><div class="iban"><code id="iban">${esc(fmtIban(ST.iban))}</code><button type="button" class="g" data-copy="${esc(ST.iban)}">Copiar IBAN</button></div></div>${ST.holder?`<div class="kv"><span>Titular da conta</span><b>${esc(ST.holder)}</b></div>`:""}${ST.bank?`<div class="kv"><span>Banco</span><b>${esc(ST.bank)}</b></div>`:""}${ST.note?`<div class="kv"><span>Nota</span><b>${esc(ST.note)}</b></div>`:""}`:`<div class="alert warn">Os dados de pagamento ainda não estão disponíveis. Volte mais tarde ou fale connosco pelo WhatsApp.</div>`}</div></div>`;
 const form=`<div class="sh"><h2>O seu pedido</h2></div>${LOADERR?`<div class="alert bad">${esc(LOADERR)}</div>`:""}
 <form id="tf" class="card form" novalidate><label class="fld">Nome completo<input id="fn" type="text" autocomplete="name" placeholder="O seu nome e apelido" required><small>Nome e apelido. É o nome que vai aparecer no bilhete.</small></label>
 <label class="fld">O seu WhatsApp<input id="fp" type="tel" inputmode="tel" autocomplete="tel" placeholder="9XX XXX XXX" maxlength="20" required><small>Quando o pagamento for confirmado, enviamos o código do bilhete e o PDF de entrada para este número.</small></label>
 <div class="fld"><span>Comprovativo de pagamento</span><label class="drop${file?" has":""}" id="dz"><input id="ff" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" aria-label="Anexar comprovativo"><span class="t">${file?esc(file.name):"Toque para escolher a foto do comprovativo"}</span><span class="s">${file?"Toque para trocar":"JPG, PNG, WEBP ou PDF · até 5 MB"}</span><span id="pv"></span></label></div>
 <p class="errmsg" id="fe" role="alert"></p><button class="big" type="submit" id="fs"${ok&&API.ready()?"":" disabled"}>Enviar pedido</button>${ok?"":'<p class="mu" style="margin:0">O envio abre assim que o preço e o IBAN estiverem definidos.</p>'}</form>`;
 root.innerHTML=hero()+sub+pay+form;
 if(file)showPreview();
}
async function showPreview(){const p=$("#pv");if(!p||!file)return;if(file.type.startsWith("image/")){const u=URL.createObjectURL(file);p.innerHTML=`<img src="${u}" alt="Pré-visualização do comprovativo">`}else p.textContent="PDF seleccionado"}

function sent(r){
 const d=lastSent,msg=`Olá! Acabei de pedir o meu bilhete para a ${EVENT.name}.\n\nNome: ${d.name}\nWhatsApp: ${waShow(d.phone)}\nValor: ${kz(r.price)}\n\nJá enviei o comprovativo de pagamento pelo site.`,url=waLink(ST.whatsapp,msg);
 root.innerHTML=`<div class="sh"><h2>Pedido enviado</h2></div><div class="done"><div class="tick" aria-hidden="true">✓</div>
 <p style="margin:0;font-weight:800;font-size:18px">Obrigado, ${esc(d.name.split(" ")[0])}!</p>
 <p style="margin:0">Falta só um passo: envie a mensagem no WhatsApp para a organização confirmar o seu pagamento. Depois de confirmado, enviamos o código do seu bilhete e o PDF de entrada para o seu WhatsApp (${esc(waShow(d.phone))}).</p>
 <a class="wa" id="wa" href="${esc(url)}" target="_blank" rel="noopener">Enviar no WhatsApp</a>
 <p class="mu" id="wc" style="margin:0"></p>
 <p style="margin:0">Quando o pedido for aprovado, abra <a href="#/consultar" style="text-decoration:underline;font-weight:700">Meu bilhete</a> com o código que vai receber no WhatsApp para ver e baixar o seu bilhete.</p><p style="margin:0"><a href="#/comprar" data-again="1" style="text-decoration:underline;font-weight:700">Fazer outro pedido</a></p></div>`;
 let n=5;const wc=$("#wc");
 const tick=()=>{if(!$("#wc"))return;if(n<=0){location.href=url;return}wc.innerHTML=`A abrir o WhatsApp em ${n}s… <a href="#" id="wcx" style="text-decoration:underline;font-weight:700">Cancelar</a>`;n--;redir=setTimeout(tick,1000)};
 clearTimeout(redir);tick();scrollTo(0,0);
}

function consultar(res,err,vals){
 const s=lastSaved(),v=vals||{code:s.code||""};
 const form=`<div class="sh"><h2>Meu bilhete</h2></div><p class="mu" style="margin:0 0 14px">Escreva o código do bilhete que recebeu no WhatsApp quando o pagamento foi confirmado.</p>
 <form id="cf" class="card form" novalidate><label class="fld">Código do bilhete<input id="cc" type="text" autocapitalize="characters" autocomplete="off" placeholder="TO-XXXXXX" maxlength="20" value="${esc(v.code)}" required></label>
 <p class="errmsg" id="ce" role="alert">${esc(err||"")}</p><button type="submit" id="cs">Ver o meu bilhete</button></form>`;
 let out="";
 if(res&&res.length){
  const w=r=>ST.whatsapp?`<a class="btn g" href="${waLink(ST.whatsapp,`Olá! Quero saber do meu bilhete ${r.code} (${r.full_name}).`)}" target="_blank" rel="noopener">Falar no WhatsApp</a>`:"";
  const msg={pendente:"O seu pagamento ainda está em análise. Assim que for aprovado, o PDF fica disponível aqui.",aprovado:"Pagamento confirmado. Baixe o PDF e apresente-o à entrada do campeonato.",rejeitado:"Não foi possível confirmar este pagamento. Fale connosco pelo WhatsApp para resolver."};
  out=res.map((r,i)=>`<div class="card res" style="margin-top:18px"><div class="top2"><span class="code" style="font:800 18px ui-monospace,Menlo,Consolas,monospace">${esc(r.code)}</span><span class="bd ${r.status}">${{pendente:"Em análise",aprovado:"Aprovado",rejeitado:"Rejeitado"}[r.status]}</span></div>
  <h3>${esc(r.full_name)}</h3><div class="two"><div class="kv" style="margin:0"><span>Valor</span><b>${kz(r.price)}</b></div><div class="kv" style="margin:0"><span>Pedido feito em</span><b>${fdate(r.created_at)}</b></div>${r.status=="aprovado"?`<div class="kv" style="margin:0"><span>Aprovado em</span><b>${fdate(r.decided_at)}</b></div>`:""}</div>
  <p style="margin:0">${msg[r.status]}</p><div class="acts">${r.status=="aprovado"?`<button type="button" class="big" data-dl="${i}">Baixar comprovativo (PDF)</button>`:""}${r.status!="aprovado"?w(r):""}</div></div>`).join("");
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
 const dl=e.target.closest("[data-dl]");if(dl){dl.disabled=true;try{await PDF.ticket(window._res[+dl.dataset.dl],ST)}catch(x){toast("Não foi possível gerar o PDF.")}dl.disabled=false}
});
document.addEventListener("change",e=>{
 if(e.target.id!="ff")return;const f=e.target.files[0];const er=$("#fe");
 if(!f){file=null}else if(!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(f.type)){file=null;e.target.value="";er.textContent="Formato não suportado. Envie JPG, PNG, WEBP ou PDF."}
 else if(f.size>25e6){file=null;e.target.value="";er.textContent="O ficheiro é demasiado grande."}
 else{file=f;er.textContent=""}
 const n=normName($("#fn").value),ph=$("#fp").value;comprar();$("#fn").value=n;$("#fp").value=ph;
});
document.addEventListener("input",e=>{if(e.target.id=="fn"||e.target.id=="fp")e.target.classList.remove("bad")});
document.addEventListener("submit",async e=>{
 if(e.target.id=="tf"){
  e.preventDefault();if(busy)return;const er=$("#fe"),n=$("#fn"),ph=$("#fp");er.textContent="";
  [n,ph].forEach(x=>x.classList.remove("bad"));
  if(!validName(n.value)){n.classList.add("bad");er.textContent="Escreva o nome completo (nome e apelido).";n.focus();return}
  if(!validPhone(ph.value)){ph.classList.add("bad");er.textContent="Número de WhatsApp inválido. Exemplo: 9XX XXX XXX.";ph.focus();return}
  if(!file){er.textContent="Anexe a foto do comprovativo de pagamento.";return}
  busy=true;const bt=$("#fs");bt.disabled=true;bt.textContent="A enviar…";
  try{
   const name=normName(n.value),phone=normPhone(ph.value),r=await API.createTicket({name,phone,file});
   lastSent={name,phone};file=null;sent(r);
  }catch(x){er.textContent=clean(x);bt.disabled=false;bt.textContent="Enviar pedido"}
  busy=false;
 }
 if(e.target.id=="cf"){
  e.preventDefault();const code=$("#cc").value,bt=$("#cs");
  if(!code.trim()){consultar(null,"Escreva o código do bilhete.",{code});return}
  bt.disabled=true;bt.textContent="A consultar…";
  try{const r=await API.lookup(code);if(r.length){try{localStorage.setItem("tb_last",JSON.stringify({code:r[0].code}))}catch(x){}consultar(r,"",{code:r[0].code})}else consultar(null,"Não encontrámos nenhum bilhete com este código. Confira o código que recebeu no WhatsApp.",{code})}
  catch(x){consultar(null,clean(x),{code})}
 }
});
addEventListener("hashchange",render);
document.addEventListener("click",e=>{const a=e.target.closest("#nav a,.brand,[data-again]");if(a&&(a.getAttribute("href")||"").replace(/^.*#/,"#")==(location.hash||"#/comprar")){e.preventDefault();file=null;render();scrollTo(0,0)}});
(async()=>{try{ST=await API.getSettings()}catch(e){LOADERR=clean(e)}render()})();
