# FullCar Auto Service

Site institucional em português com carro-conceito em glTF, pedidos de atendimento e painel da oficina. Node.js 24+ e SQLite integrado. O modelo, a iluminação HDR, o visualizador e as fontes são servidos localmente. As atribuições estão em `public/creditos.html` e `public/studio/LICENCAS.txt`.

## Versão para o GitHub Pages

Execute `npm run build:pages` para gerar `dist/fullcar-auto-service/`. A pasta contém os arquivos públicos que vão na raiz da branch `gh-pages`. Nessa versão, o formulário prepara a mensagem para o WhatsApp. A versão Node continua registrando pedidos no SQLite.

## Executar

1. Copie `.env.example` para `.env`.
2. Execute `node password.mjs` e guarde a senha em um gerenciador. Copie apenas o hash gerado para `ADMIN_PASSWORD_HASH` em `.env`.
3. Execute `npm start`. Abra `http://localhost:3000` e acesse `/painel` para administrar.
4. Execute `npm test` para verificar o fluxo de atendimento.

## Configuração da oficina

- A configuração inicial traz a unidade do Setor Negrão de Lima em Goiânia, com dados consultados em 8 de dezembro de 2026 no [perfil fornecido](https://share.google/DHgtim5S2BktjUpjo), na [loja da oficina](https://fullcarautoservice.lojavirtualnuvem.com.br/) e no [Diário Oficial municipal](https://www.goiania.go.gov.br/Download/legislacao/diariooficial/2025/do_20250827_000008609.pdf#page=324). O painel permite atualizar endereço, Place ID, horários comerciais, telefone, WhatsApp, Instagram, nota, contagem e avaliações reais. As avaliações exibidas são trechos do perfil público.
- Cadastre fotos e vídeos autorizados por URL HTTPS. Os três reels do briefing podem ser reproduzidos por incorporação oficial ou abertos no Instagram.
- Defina horários disponíveis por dia da semana. Cada horário comporta um pedido ativo. Pedidos pendentes com hora ocupam o horário até serem tratados no painel. Pedidos sem hora ficam a combinar. Use o painel para editar horários, bloquear datas pontuais e confirmar, cancelar ou reagendar.
- A oficina comunica a confirmação pelo contato informado. O envio público devolve um protocolo. A sincronização com o Google Agenda não envia mensagens a clientes.
- O painel inclui um cadastro manual de avaliações verificadas. Revise os dados periodicamente na origem.

## Google Agenda

Ative a Calendar API num projeto Google Cloud e autorize um cliente OAuth para acesso offline ao calendário da oficina com escopo de eventos. Configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` e `GOOGLE_CALENDAR_ID` no ambiente. O servidor tenta sincronizar alterações periodicamente e registra falhas no painel. Cada evento dura 30 minutos e inclui o protocolo interno. Use um calendário dedicado e horários espaçados de acordo com a duração do atendimento. Revise o resultado em um calendário de teste antes de ativar a integração na operação.

## Hospedagem

O GitHub pode armazenar o código. Para executar o servidor, use hospedagem Node ou Docker com HTTPS e volume persistente. Configure `PUBLIC_ORIGIN` com a origem HTTPS pública exata e proteja as variáveis do servidor. Em Docker, monte o volume em `/app/data` com acesso ao usuário da aplicação. Use uma instância, configure backups do SQLite e defina a retenção dos pedidos e o processo para atender solicitações de titulares. Valide a política de privacidade com a empresa antes de abrir o formulário ao público.

`HOST` assume `127.0.0.1` localmente. O contêiner usa `0.0.0.0:3000`. Faça a terminação TLS em um proxy de confiança. O limite de tentativas considera o endereço da conexão. Atrás de proxy, configure também limitação por visitante no próprio proxy.

A aplicação exige um servidor ativo para o painel e os agendamentos. O GitHub Pages oferece hospedagem estática.

