// Utilitários partilhados (site público e administração)
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const kz=n=>String(Math.round(Number(n)||0)).replace(/\B(?=(\d{3})+(?!\d))/g,".")+" Kz";
const fdate=d=>d?new Date(d).toLocaleString("pt-PT",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}):"—";
const fday=d=>d?new Date(d).toLocaleDateString("pt-PT",{day:"2-digit",month:"2-digit",year:"numeric"}):"—";
const normBI=s=>String(s||"").replace(/\s+/g,"").toUpperCase();
const validBI=s=>/^\d{9}[A-Z]{2}\d{3}$/.test(normBI(s));
const normName=s=>String(s||"").trim().replace(/\s+/g," ");
const validName=s=>{const n=normName(s);return n.length>=5&&n.length<=120&&n.includes(" ")};
const fold=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const fmtIban=s=>String(s||"").replace(/\s+/g,"").toUpperCase().replace(/(.{4})/g,"$1 ").trim();
const normPhone=s=>{let d=String(s||"").replace(/\D/g,"");if(d.startsWith("00"))d=d.slice(2);if(d.length==9&&d[0]=="9")d="244"+d;return d};
const validPhone=s=>{const d=normPhone(s);return d.startsWith("244")?/^244\d{9}$/.test(d):/^\d{10,15}$/.test(d)};
const uuid=()=>crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c=="x"?r:(r&3|8)).toString(16)});
const waLink=(num,text)=>"https://wa.me/"+String(num||"").replace(/\D/g,"")+"?text="+encodeURIComponent(text);
const waShow=n=>{const d=String(n||"").replace(/\D/g,"");return d.startsWith("244")?"+244 "+d.slice(3).replace(/(\d{3})(\d{3})(\d{3})/,"$1 $2 $3"):"+"+d};

let _t;function toast(m,ms=3200){let t=$("#toast");if(!t){t=document.createElement("div");t.id="toast";t.setAttribute("role","status");t.setAttribute("aria-live","polite");document.body.append(t)}t.textContent=m;t.style.display="block";clearTimeout(_t);_t=setTimeout(()=>t.style.display="none",ms)}

const ICO={
 ticket:'<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
 inbox:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
 cog:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
 out:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'};
const ic=n=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]||""}</svg>`;

// Reduz fotos grandes de telemóvel antes do envio (JPEG até 1600 px). PDFs e imagens pequenas seguem como estão.
async function prepareProof(file){
  if(file.type==="application/pdf")return{blob:file,ext:"pdf",type:"application/pdf"};
  if(!/^image\/(jpeg|png|webp)$/.test(file.type))throw new Error("Formato não suportado. Envie uma foto (JPG, PNG, WEBP) ou um PDF.");
  try{
    const bmp=await createImageBitmap(file),max=1600,k=Math.min(1,max/Math.max(bmp.width,bmp.height));
    if(k===1&&file.size<1.5e6){const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[file.type];return{blob:file,ext,type:file.type}}
    const c=document.createElement("canvas");c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);
    const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);
    const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",.82));
    if(blob)return{blob,ext:"jpg",type:"image/jpeg"};
  }catch(e){}
  if(file.size>5e6)throw new Error("O ficheiro é demasiado grande (máx. 5 MB).");
  const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[file.type];return{blob:file,ext,type:file.type};
}
const blobToDataURL=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(b)});
