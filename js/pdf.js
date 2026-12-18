// Geração de PDFs no modelo da Ficha de Inscrição (jsPDF, ficheiro local em js/vendor). Tudo acontece no navegador.
const PDF={
 G:[21,71,47],GOLD:[201,162,39],INK:[30,30,30],MUTE:[110,110,110],LINE:[140,140,140],SEC:[221,232,224],GREY:[240,240,240],
 _logo:null,
 async logo(){
  if(this._logo)return this._logo;
  const b=await (await fetch("assets/logo-380.png")).blob();this._logo=await blobToDataURL(b);return this._logo;
 },
 new(){const{jsPDF}=window.jspdf;return new jsPDF({unit:"mm",format:"a4"})},
 // Cabeçalho do modelo: logo centrada, título, subtítulo e faixa verde com pontas douradas. Devolve o y seguinte.
 head(d,logo,banner){
  const lw=23,lh=lw*444/380;d.addImage(logo,"PNG",(210-lw)/2,8,lw,lh);
  d.setFont("helvetica","bold");d.setFontSize(15);d.setTextColor(...this.G);d.text((EVENT.org||"Campeonato Interno do ISPTEC").toUpperCase(),105,44,{align:"center"});
  d.setFont("helvetica","normal");d.setFontSize(9.5);d.setTextColor(...this.MUTE);d.text((EVENT.audience?EVENT.audience+"  ·  ":"")+EVENT.name,105,49.5,{align:"center"});
  d.setFillColor(...this.G);d.rect(15,54,180,8.6,"F");d.setFillColor(...this.GOLD);d.rect(15,54,3,8.6,"F");d.rect(192,54,3,8.6,"F");
  d.setFont("helvetica","bold");d.setFontSize(12.5);d.setTextColor(255,255,255);d.text(banner,105,59.9,{align:"center"});
  return 62.6;
 },
 foot(d){d.setFillColor(...this.G);d.rect(0,289.4,210,1.6,"F");d.setFillColor(...this.GOLD);d.rect(0,291,210,6,"F")},
 // Campo do modelo: etiqueta a verde e valor sobre uma linha
 field(d,label,val,x,y,w){
  d.setFont("helvetica","bold");d.setFontSize(10);d.setTextColor(...this.G);d.text(label,x,y);const lx=x+d.getTextWidth(label)+3;
  d.setDrawColor(...this.LINE);d.setLineWidth(.25);d.line(lx,y+1.2,x+w,y+1.2);
  d.setFont("helvetica","bold");d.setFontSize(10.5);d.setTextColor(...this.INK);let t=String(val),fs=10.5;while(d.getTextWidth(t)>x+w-lx-2&&fs>7){fs-=.5;d.setFontSize(fs)}d.text(t,lx+1.5,y-.2);
 },
 grid(d){d.setDrawColor(...this.LINE);d.setLineWidth(.25)},
 bar(d,y,cols,h=8.2){ // cabeçalho verde de tabela
  d.setFillColor(...this.G);d.rect(15,y,180,h,"F");d.setFont("helvetica","bold");d.setFontSize(9.5);d.setTextColor(255,255,255);
  cols.forEach(c=>d.text(c.t,c.al=="c"?c.x+c.w/2:c.x+2.5,y+h/2+1.2,{align:c.al=="c"?"center":"left"}));
 },
 section(d,y,txt,fill){d.setFillColor(...(fill||this.SEC));d.rect(15,y,180,6,"F");d.setDrawColor(...this.LINE);d.setLineWidth(.25);d.rect(15,y,180,6);d.setFont("helvetica","bold");d.setFontSize(8.5);d.setTextColor(...this.G);d.text(txt,17.5,y+4.2)},

 // Comprovativo individual (bilhete aprovado)
 slug(n){return fold(n).replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40)||"bilhete"},
 async ticket(t,s,o={}){
  const d=this.new(),logo=await this.logo();
  if(t.is_test){d.setFont("helvetica","bold");d.setFontSize(110);d.setTextColor(250,224,224);d.text("TESTE",105,175,{angle:35,align:"center"})}
  let y=this.head(d,logo,t.is_test?"COMPROVATIVO DE TESTE · SEM VALIDADE":"COMPROVATIVO DE PAGAMENTO · BILHETE");
  y+=12;this.field(d,"Nome completo:",t.full_name,15,y,180);
  y+=10;this.field(d,"WhatsApp:",t.phone?waShow(t.phone):"—",15,y,85);this.field(d,"Valor pago:",kz(t.price),110,y,85);
  y+=10;this.field(d,"Data do pedido:",fdate(t.created_at),15,y,85);this.field(d,"Data de aprovação:",fdate(t.decided_at),110,y,85);
  // tabela do bilhete
  y+=14;this.bar(d,y,[{t:"CÓDIGO DO BILHETE",x:15,w:100},{t:"ESTADO DO PAGAMENTO",x:115,w:80}]);y+=8.2;
  this.grid(d);d.rect(15,y,180,22);d.line(115,y,115,y+22);
  d.setFont("helvetica","bold");d.setFontSize(32);d.setTextColor(...this.G);d.text(t.code||"—",65,y+14.5,{align:"center"});
  d.setFillColor(...this.G);d.roundedRect(122,y+6,66,10,5,5,"F");d.setFont("helvetica","bold");d.setFontSize(10);d.setTextColor(255,255,255);d.text("PAGAMENTO CONFIRMADO",155,y+12.4,{align:"center"});
  y+=22;this.section(d,y,"DADOS DO EVENTO");y+=6;
  const ev=[["Data",EVENT.date],["Local",EVENT.place],["Horário",EVENT.time]];
  d.setDrawColor(...this.LINE);d.rect(15,y,180,16);d.line(75,y,75,y+16);d.line(135,y,135,y+16);
  ev.forEach(([l,v],i)=>{const x=15+i*60;d.setFont("helvetica","normal");d.setFontSize(8);d.setTextColor(...this.MUTE);d.text(l,x+3,y+5.5);d.setFont("helvetica","bold");d.setFontSize(10);d.setTextColor(...this.INK);d.text(d.splitTextToSize(v,54),x+3,y+11)});
  // caixa de instruções (como a caixa "Responsáveis" do modelo)
  y+=26;d.setDrawColor(...this.G);d.setLineWidth(.5);d.roundedRect(15,y,180,30,3,3);
  d.setFont("helvetica","bold");d.setFontSize(10);d.setTextColor(...this.G);d.text("APRESENTE ESTE COMPROVATIVO À ENTRADA",20,y+8);
  d.setFont("helvetica","italic");d.setFontSize(8.5);d.setTextColor(...this.MUTE);d.text("Pode mostrá-lo no telemóvel ou impresso.",20,y+14);
  d.setFont("helvetica","normal");d.setFontSize(8.5);d.text("Documento emitido em "+fdate(new Date())+"  ·  Bilhete "+(t.code||"")+"  ·  "+t.full_name,20,y+24);
  this.foot(d);const blob=d.output("blob");if(o.save!==false)d.save("Comprovativo-"+this.slug(t.full_name)+".pdf");return blob;
 },

 // Lista numerada de pagamentos confirmados
 async list(items){
  const d=this.new(),logo=await this.logo();
  const rows=[...items].sort((a,b)=>a.full_name.localeCompare(b.full_name,"pt",{sensitivity:"base"}));
  const C=[{t:"Nº",x:15,w:14,al:"c"},{t:"NOME COMPLETO",x:29,w:84},{t:"WHATSAPP",x:113,w:50},{t:"BILHETE",x:163,w:32}],RH=6.6,BOT=278;
  let y=this.head(d,logo,"LISTA DE PAGAMENTOS CONFIRMADOS");
  y+=12;this.field(d,"Total confirmado:",rows.length+(rows.length==1?" pessoa":" pessoas"),15,y,85);this.field(d,"Gerada em:",fdate(new Date()),110,y,85);
  y+=10;this.bar(d,y,C);y+=8.2;this.section(d,y,"PARTICIPANTES COM PAGAMENTO CONFIRMADO (ORDEM ALFABÉTICA)");y+=6;
  const sep=yy=>{this.grid(d);C.slice(1).forEach(c=>d.line(c.x,yy,c.x,yy+RH))};
  rows.forEach((t,i)=>{
   if(y+RH>BOT){this.foot(d);d.addPage();y=16;this.bar(d,y,C);y+=8.2}
   this.grid(d);d.rect(15,y,180,RH);sep(y);
   d.setFont("helvetica","normal");d.setFontSize(9);d.setTextColor(...this.INK);d.text(String(i+1),22,y+4.6,{align:"center"});
   let fs=9.5,nm=t.full_name;d.setFont("helvetica","normal");d.setFontSize(fs);while(d.getTextWidth(nm)>C[1].w-5&&fs>6.5){fs-=.5;d.setFontSize(fs)}
   if(d.getTextWidth(nm)>C[1].w-5){while(d.getTextWidth(nm+"…")>C[1].w-5)nm=nm.slice(0,-1);nm+="…"}
   d.text(nm,C[1].x+2.5,y+4.6);d.setFont("helvetica","normal");d.setFontSize(9.5);d.text(t.phone?waShow(t.phone):"—",C[2].x+2.5,y+4.6);d.setFont("courier","bold");d.setFontSize(9);d.setTextColor(...this.MUTE);d.text(t.code||"—",C[3].x+2.5,y+4.6);
   y+=RH;
  });
  if(!rows.length){this.grid(d);d.rect(15,y,180,RH+4);d.setFont("helvetica","italic");d.setFontSize(9.5);d.setTextColor(...this.MUTE);d.text("Ainda não há pagamentos confirmados.",20,y+6.5)}
  this.foot(d);const n=d.getNumberOfPages();
  for(let p=1;p<=n;p++){d.setPage(p);d.setFont("helvetica","normal");d.setFontSize(8.5);d.setTextColor(...this.MUTE);d.text(EVENT.name+"  ·  Pagamentos confirmados",15,285);d.text("Página "+p+" de "+n,195,285,{align:"right"})}
  d.save("Lista-pagamentos-confirmados-"+new Date().toISOString().slice(0,10)+".pdf");
 }
};
