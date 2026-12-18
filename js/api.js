// Camada de dados: Supabase (produção) ou localStorage (modo local de demonstração)
const LOCAL=!SUPABASE_URL;
const sb=(!LOCAL&&window.supabase)?window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY):null;
const NOCONN="Sem ligação ao servidor. Verifique a internet e tente de novo.";
const L={get:(k,d)=>{try{return JSON.parse(localStorage.getItem("tb_"+k))??d}catch(e){return d}},set:(k,v)=>localStorage.setItem("tb_"+k,JSON.stringify(v))};
const mkCode=()=>{const a="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let s="";for(let i=0;i<6;i++)s+=a[Math.floor(Math.random()*a.length)];return"TO-"+s};
const clean=e=>{const m=(e&&e.message)||String(e);return/Nome completo inv/i.test(m)?"Escreva o nome completo (nome e apelido).":/WhatsApp inv/i.test(m)?"Número de WhatsApp inválido.":/Comprovativo inv/i.test(m)?"Comprovativo inválido. Envie outra foto.":/payload too large|exceeded the maximum/i.test(m)?"O ficheiro é demasiado grande (máx. 5 MB).":/mime/i.test(m)?"Formato não suportado. Envie JPG, PNG, WEBP ou PDF.":/fetch|network|Failed/i.test(m)?NOCONN:m};

const API={
 local:LOCAL, ready:()=>LOCAL||!!sb,
 async getSettings(){
  if(LOCAL)return{...DEFAULT_SETTINGS,...L.get("settings",{})};
  if(!sb)throw new Error(NOCONN);
  const{data,error}=await sb.from("ticket_settings").select("*").eq("id",1).maybeSingle();
  if(error)throw new Error(clean(error));return{...DEFAULT_SETTINGS,...(data||{})};
 },
 async saveSettings(s){
  const row={price:Number(s.price)||0,iban:String(s.iban||"").replace(/\s+/g,"").toUpperCase(),holder:s.holder.trim(),bank:s.bank.trim(),whatsapp:String(s.whatsapp||"").replace(/\D/g,""),note:s.note.trim()};
  if(LOCAL){L.set("settings",row);return row}
  const{error}=await sb.from("ticket_settings").update({...row,updated_at:new Date().toISOString()}).eq("id",1);
  if(error)throw new Error(clean(error));return row;
 },
 async createTicket({name,phone,file}){
  const pr=await prepareProof(file);
  if(pr.blob.size>5e6)throw new Error("O ficheiro é demasiado grande (máx. 5 MB).");
  name=normName(name);phone=normPhone(phone);
  if(LOCAL){
   const s=await API.getSettings(),T=L.get("tickets",[]);let code;do code=mkCode();while(T.some(t=>t.code==code));
   T.unshift({id:uuid(),code,full_name:name,proof_path:await blobToDataURL(pr.blob),price:s.price,phone,is_test:false,pdf_path:null,status:"pendente",created_at:new Date().toISOString(),decided_at:null});
   L.set("tickets",T);return{price:s.price};
  }
  if(!sb)throw new Error(NOCONN);
  const path=uuid()+"."+pr.ext;
  const up=await sb.storage.from("comprovativos").upload(path,pr.blob,{contentType:pr.type,upsert:false});
  if(up.error)throw new Error(clean(up.error));
  const{data,error}=await sb.rpc("criar_bilhete",{p_name:name,p_proof:path,p_phone:phone});
  if(error)throw new Error(clean(error));
  const r=Array.isArray(data)?data[0]:data;return{price:r.o_price};
 },
 // O comprador consulta com o código do bilhete (recebido no WhatsApp quando o pagamento é aprovado). Devolve uma lista com 0 ou 1 bilhete.
 async lookup(code){
  code=String(code||"").trim().toUpperCase().replace(/\s+/g,"");if(/^[A-Z0-9]{6}$/.test(code))code="TO-"+code;
  if(LOCAL){const t=L.get("tickets",[]).find(t=>t.code==code);return t?[{...t}]:[]}
  if(!sb)throw new Error(NOCONN);
  const{data,error}=await sb.rpc("consultar_bilhete",{p_code:code});
  if(error)throw new Error(clean(error));
  return(data||[]).map(r=>({id:r.o_id,code:r.o_code,full_name:r.o_name,phone:r.o_phone,status:r.o_status,price:r.o_price,created_at:r.o_created,decided_at:r.o_decided,is_test:r.o_test}));
 },
 // ---- administração ----
 async session(){
  if(LOCAL)return{email:"modo local"};
  if(!sb)throw new Error(NOCONN);
  const{data}=await sb.auth.getSession();if(!data.session)return null;
  const{data:ok,error}=await sb.rpc("is_admin");if(error||!ok){await sb.auth.signOut();return null}
  return{email:data.session.user.email,id:data.session.user.id};
 },
 async signIn(email,password){
  if(LOCAL)return;if(!sb)throw new Error(NOCONN);
  const{error}=await sb.auth.signInWithPassword({email,password});
  if(error)throw new Error(/not confirmed/i.test(error.message)?"Email ainda não confirmado (Supabase > Authentication > Users).":/invalid login/i.test(error.message)?"Email ou palavra-passe incorrectos.":clean(error));
  const s=await API.session();if(!s)throw new Error("Esta conta não tem permissão de administrador.");
 },
 async signOut(){if(sb)await sb.auth.signOut()},
 async listTickets(){
  if(LOCAL)return L.get("tickets",[]);
  const all=[];for(let from=0;;from+=1000){
   const{data,error}=await sb.from("tickets").select("*").order("created_at",{ascending:false}).range(from,from+999);
   if(error)throw new Error(clean(error));all.push(...data);if(data.length<1000)break}
  return all;
 },
 async setStatus(t,status){
  const at=status=="pendente"?null:new Date().toISOString(),drop=status!="aprovado"&&t.pdf_path&&t.pdf_path!="local"?t.pdf_path:null;
  if(LOCAL){const T=L.get("tickets",[]),x=T.find(x=>x.id==t.id);x.status=status;x.decided_at=at;if(status!="aprovado")x.pdf_path=null;L.set("tickets",T);if(status!="aprovado")t.pdf_path=null;return}
  const{data:u}=await sb.auth.getUser();
  const upd={status,decided_at:at,decided_by:status=="pendente"?null:u.user.id};if(status!="aprovado")upd.pdf_path=null;
  const{error}=await sb.from("tickets").update(upd).eq("id",t.id);
  if(error)throw new Error(clean(error));
  if(status!="aprovado")t.pdf_path=null;
  if(drop)await sb.storage.from("bilhetes-pdf").remove([drop]); // o link antigo deixa de funcionar
 },
 // ---- testes ----
 async createTest({name,phone}){
  const s=await API.getSettings(),row={id:uuid(),code:"TT-"+mkCode().slice(3),full_name:normName(name),phone:normPhone(phone),proof_path:"teste",price:s.price,status:"pendente",is_test:true,pdf_path:null,created_at:new Date().toISOString(),decided_at:null};
  if(LOCAL){const T=L.get("tickets",[]);T.unshift(row);L.set("tickets",T);return row}
  const{data,error}=await sb.from("tickets").insert(row).select().single();if(error)throw new Error(clean(error));return data;
 },
 async setTest(t,v){
  if(LOCAL){const T=L.get("tickets",[]);T.find(x=>x.id==t.id).is_test=v;L.set("tickets",T);return}
  const{error}=await sb.from("tickets").update({is_test:v}).eq("id",t.id);if(error)throw new Error(clean(error));
 },
 async deleteTests(list){
  if(LOCAL){const ids=new Set(list.map(t=>t.id));L.set("tickets",L.get("tickets",[]).filter(t=>!ids.has(t.id)));return}
  const proofs=list.map(t=>t.proof_path).filter(p=>p&&p!="teste"),pdfs=list.map(t=>t.pdf_path).filter(Boolean);
  const{error}=await sb.from("tickets").delete().in("id",list.map(t=>t.id));if(error)throw new Error(clean(error));
  if(proofs.length)await sb.storage.from("comprovativos").remove(proofs);if(pdfs.length)await sb.storage.from("bilhetes-pdf").remove(pdfs);
 },
 // ---- PDF para enviar por WhatsApp ----
 pdfUrl(t){
  if(LOCAL)return location.href.replace(/admin\.html.*$/,"index.html#/consultar");
  return sb.storage.from("bilhetes-pdf").getPublicUrl(t.pdf_path).data.publicUrl;
 },
 async publishPdf(t,blob){
  if(LOCAL){const T=L.get("tickets",[]);T.find(x=>x.id==t.id).pdf_path="local";L.set("tickets",T);t.pdf_path="local";return API.pdfUrl(t)}
  const path="bilhete-"+uuid()+".pdf",up=await sb.storage.from("bilhetes-pdf").upload(path,blob,{contentType:"application/pdf",upsert:false});
  if(up.error)throw new Error(clean(up.error));
  const{error}=await sb.from("tickets").update({pdf_path:path}).eq("id",t.id);if(error)throw new Error(clean(error));
  const old=t.pdf_path;t.pdf_path=path;if(old&&old!="local")await sb.storage.from("bilhetes-pdf").remove([old]);
  return API.pdfUrl(t);
 },
 async proofUrl(t){
  if(t.proof_path=="teste")return null;
  if(LOCAL)return t.proof_path;
  const{data,error}=await sb.storage.from("comprovativos").createSignedUrl(t.proof_path,3600);
  if(error)throw new Error(clean(error));return data.signedUrl;
 }
};
