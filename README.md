# Taça de Ouro 2027 · Bilhetes

Site à parte para vender os bilhetes de entrada. HTML/CSS/JS simples + Supabase (sem build).

- `index.html` : site público (comprar bilhete e "Meu bilhete" para baixar o PDF)
- `admin.html` : administração (pedidos, pesquisa, aprovar/rejeitar, PDFs, definições)
- `supabase/schema.sql` : tabelas, regras de segurança (RLS), funções e armazenamento dos comprovativos (instalação nova)
- `supabase/migracao-codigo-whatsapp.sql` : actualiza uma base já existente para o modelo actual (sem BI; código do bilhete enviado no WhatsApp)
- `js/config.js` : ligação ao Supabase e dados do evento (data, local, horário) usados no site e nos PDFs

## Instalação (10 minutos)
1. No Supabase (projecto `bnsgxmzvxbkpanalslpr`): **SQL Editor > New query**, cole todo o `supabase/schema.sql` e execute. (Se já tinha executado a versão anterior, execute de novo: acrescenta as colunas novas e o bucket dos PDFs.)
2. Crie os administradores em **Authentication > Users > Add user** (email + palavra-passe, marque *Auto Confirm User*) e autorize-os executando a última linha do schema (a que está comentada), com os seus emails.
3. Confirme em `js/config.js` o `SUPABASE_URL` e a chave `sb_publishable_...` (nunca use a chave secret/service_role).
4. Publique a pasta no Netlify (ou outro alojamento estático).
5. Abra `admin.html`, entre, vá a **Definições** e preencha **preço, IBAN, titular, banco** e o WhatsApp (já vem 244933246632). Enquanto o preço e o IBAN não estiverem definidos, o botão de enviar fica desactivado.

## Fluxo
1. O comprador paga por transferência, preenche o nome completo e o WhatsApp, anexa a foto do comprovativo e envia.
2. O site guarda o pedido (comprovativo em armazenamento privado) e abre o WhatsApp com a mensagem pronta (nome, WhatsApp, valor).
3. O administrador pesquisa por código, nome ou telefone, abre o comprovativo e **aprova** (ou rejeita).
4. Aprovado: o comprador recebe o **código do bilhete** no WhatsApp, abre **Meu bilhete**, escreve o código e baixa o PDF; o administrador também pode gerar o PDF de qualquer bilhete aprovado.
5. Em **Aprovados**, o botão "Gerar lista em PDF" cria a lista numerada (nome, WhatsApp e código) de todos os pagamentos confirmados.

## Enviar o PDF ao WhatsApp do comprador
O formulário pede o WhatsApp do comprador. Ao **aprovar**, o site gera o PDF, publica-o (bucket `bilhetes-pdf`, link impossível de adivinhar) e abre uma janela com o botão **Abrir WhatsApp com o PDF**: o WhatsApp abre na conversa do comprador com a mensagem e o link já escritos; basta carregar em Enviar. Também há "Enviar PDF no WhatsApp" em cada bilhete aprovado (para reenviar). Se reverter ou rejeitar, o link do PDF deixa de funcionar.
(O envio 100% automático, sem o administrador carregar em Enviar, exige a API oficial do WhatsApp Business e um servidor; não é possível só com o site.)

## Modo de teste
- **+ Pedido de teste** (em Pedidos) cria um pedido marcado TESTE, sem comprovativo, para experimentar aprovar e receber o PDF no seu WhatsApp.
- Qualquer pedido feito pelo formulário público pode ser marcado com **Marcar como teste**.
- Pedidos de teste: não contam nas estatísticas, **não entram na lista final em PDF**, e o PDF deles traz a marca "TESTE · SEM VALIDADE". O filtro **Testes** mostra-os e tem o botão **Apagar todos os testes**.

## Notas
- O WhatsApp não aceita anexos por link: a foto do comprovativo vai pelo site (o administrador vê-a em "Comprovativo"); a mensagem leva o nome e o WhatsApp do comprador.
- O formulário pede só nome, WhatsApp e comprovativo (já não há BI). O código do bilhete (TO-XXXXXX) é gerado no servidor ao receber o pedido, mas o comprador só o recebe no WhatsApp quando o pagamento é aprovado.
- Os pedidos só são visíveis aos administradores; o comprador só vê o bilhete de quem tem o código.
- Sem `SUPABASE_URL` o site corre em modo local de demonstração (dados só no navegador).
- A biblioteca de PDF (jsPDF 2.5.2) está em `js/vendor/`, não depende de internet para gerar PDFs.
