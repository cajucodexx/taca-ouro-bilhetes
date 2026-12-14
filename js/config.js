// Ligação ao Supabase (a chave PUBLISHABLE pode ficar no site: a segurança vem das políticas RLS do supabase/schema.sql).
// Se deixar SUPABASE_URL vazio, o site corre em "modo local" de demonstração (dados só neste navegador).
const SUPABASE_URL="https://bnsgxmzvxbkpanalslpr.supabase.co";
const SUPABASE_ANON_KEY="sb_publishable_ZKiopoRxH1JSYZFJHoXEww_0USZhssT";

// Dados do evento (aparecem no site e nos PDFs)
const EVENT={org:"Campeonato Interno do ISPTEC",audience:"Turmas do 1.º Ano",name:"Taça de Ouro 2027",sub:"Campeonato Fut 7",date:"16 de Janeiro de 2027",place:"Campo do Colégio Crystal",time:"A partir das 8h"};

// Valores iniciais usados apenas no modo local
const DEFAULT_SETTINGS={price:0,iban:"",holder:"",bank:"",whatsapp:"244933246632",note:""};
