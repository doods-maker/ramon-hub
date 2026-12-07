# PROMPT v7 — A linguagem visual da LiderHub no ramon-hub

> **v7.1 (07/12, restos da verificação):** o cartão de Qualificação do `ia.html#assistente` passou
> a ser **Nilton Pires** (o Edson Pires fica só em Assinatura, no `#dados`); nos menus "Mover para"
> (`funil.html#hover`) e de etapa da conversa (`conversas.html#menu-etapa`), **Documentos e Jurídico**
> levam a dica "pede valor" como Fechado (entrar nelas vindo de etapa aberta também é ganho); na Lista
> do funil a Etapa foi a 139 e a **Tese ficou com 121** a 1440. Prints refeitos: `ia-assistente-*`,
> `funil-hover-*`, `funil-lista-*`, `conversas-menu-etapa-*`. Este prompt é anexo do spec do hub
> `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` (cópia em
> `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md`).
>
> **v7 (07/12, decisões do Eduardo):** etapas do funil decididas: **Desenho 2** da proposta
> (`C:\Users\dudsl\RAdvogados\comercial\docs\2026-12-06-proposta-etapas-funil.md`), em 3 passos
> (seção 9, E1–E3). Colunas Novo · Qualificação · Proposta · Assinatura · Última chance · Fechado ·
> Documentos · Jurídico · Perdido, cores na 5.5 (tokens novos `--rh-stage-proposta` e
> `--rh-stage-assinatura`; saíram os de reunião e o de negociação). Quem atende (IA, SDR, Closer) é o
> responsável do cartão, não coluna; reunião é compromisso no cartão ("Reunião 10/12 14h · Bruno"),
> não etapa; o Closer em documentos ou senha do gov.br entra por atribuição. Barra do cartão com 6
> segmentos (6.3). Saiu a marca "Etapas provisórias". P4 = no topo da lista, P8 = no passo QUANDO,
> P10 = sino no trilho: as sub-rotas e os prints das alternativas ficam só como registro (no index,
> "P4/P8/P10 · alternativa (reprovada)"). Seção 10: P2, P4, P8 e P10 viraram "Respondidas em 07/12" e
> entrou uma pergunta de **negócio**: quem recebe como Closer quando não há reunião (antes do passo 3).
> Prints do mapa refeitos (76 mudaram) e comparações `d24`, `p4` e `p10` remontadas (`p8` não mudou).
>
> **v6 (06/12, respostas do Eduardo às 16 perguntas):** D14 = chips com número (a contagem por
> status entra já, PR 2b de backend) e D23 = desabilitadas, as duas na seção 4.1. Prioridade
> unificada numa só (painel, cartão do funil e conversa; PR 2c de backend, seção 9). A IA não
> tem nome próprio ("IA"). A ligação é gravada, sem aviso nem chip escrito (o aviso é falado). Na
> avaliação 👍/👎, todos da equipe avaliam e só o Eduardo publica. Rótulo do trilho em
> `--rh-text-2`, chip ativo "Pendentes" neutro, chip da IA só com ícone abaixo de 900 de
> conversa (o nome vem inteiro a 842 e na ligação). Etapas do funil marcadas como provisórias
> (proposta à parte). As perguntas 4, 8 e 10 ganharam desenhos de comparação (`p4-*`, `p8-*`,
> `p10-*`). Na seção 10 ficam abertas só a 2, a 4, a 8 e a 10, mais as decisões menores que o
> texto já anotava; as respondidas viraram a tabela "Respondidas em 06/12". Prints do mapa
> refeitos (a `base.css` mudou).
>
> **v5 (06/12, estados desenhados):** o mockup ganhou sub-rotas para o que não cabia na tela
> principal (menus abertos, vazio, carregando, erro, lead perdido, nota privada, "Manter a IA",
> sino aberto, estados do Funil e das Automações, página do Assistente). O `index.html` tem a
> faixa **Estados** abaixo das abas para chegar a cada uma. As ★ das perguntas 7, 10 e 11
> (seção 10) estão desenhadas: chave "Manter a IA" na caixa de resposta, sino no trilho de
> todas as telas e chip da IA de andamento no escritório. Especificação e "Aceite contra os
> prints" de cada estado nas seções 6.0 a 6.5; mapa da seção 0 com as rotas e os prints
> novos; as listas "não desenhado" ficaram só com o que continua sem desenho. CSS repetido
> entre páginas foi para `base.css` (mesmo visual). Prints do mapa refeitos (o trilho mudou).
>
> **v4 (06/12, decisões do Eduardo):** cores de fundo do claro e do escuro = as do hub hoje (a D2
> deixa de ser decisão; selecionado, campo e divisor fraco voltam aos valores do hub); D22 =
> compacta; D24 = botão (o botão de recolher vale também no `ia.html`; prints `d24-*`); fica
> "Eduardo Schlata" no mockup. Saíram da seção 10 as perguntas "cinza de texto se D2 ≠ branco" e
> "nome real no mockup" (as seguintes foram renumeradas). Prints refeitos com as camadas do hub.
> Na verificação do v4, mais quatro camadas voltaram ao valor do hub: menu de Conversas branco no
> claro (`Sidebar.vue` usa `bg-n-background`; só o trilho é #FAFAFA), menu e abas da Intranet em
> `bg-n-solid-1` (branco / #1C1C1C), lista e coluna da conversa em `--surface-1` no escuro (#121212;
> só o painel do lead é #181818) e caixa de resposta em `bg-n-solid-1`. A pergunta do cinza do
> menu (seção 10) ficou só para o rótulo do trilho.
>
> Escrito em 06/12/2026. **v3:** realinhado ao mockup depois da revisão adversarial (claro
> = branco puro com D2 ★ branco; D11 ★ mono; texto 102/118 do hub sem troca; cabeçalho com
> degraus novos e "Pendente + Abrir" na fila da IA; painel na ordem e na identidade atuais;
> Escolha e "Salvo" nas automações; sino, chip da IA no escritório e outras pendências
> viraram perguntas na seção 10; PR 7 dividido em 7a/7b). Checagem final: D22–D24 entraram
> no painel "Decisões" e na seção 4; `ia.html` alinhado a `conversas.html`.
> O Eduardo decide olhando o mockup. Quando ele fechar as decisões D1–D24 (seção 4) e as
> perguntas da seção 10, a versão escolhida de cada uma vira lei. Antes disso vale a opção
> **recomendada**, que é a que o mockup mostra ao abrir (exceções avisadas no texto).

---

## 0. Como usar este prompt

1. Abra uma sessão nova do Claude Code dentro de
   `C:\Users\dudsl\RAdvogados\comercial\projetos\ramon-hub` e cole este arquivo inteiro.
2. **Antes de tocar em qualquer código**, abra o mockup e os prints:
   - Mockup (casca de apresentação com abas, Claro/Escuro e painel "Decisões"):
     `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\index.html`
   - Prints de referência (1440 de largura, gerados do próprio mockup):
     `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\`
   - Abra com a ferramenta Read **pelo menos** o print claro e o escuro da tela do PR em
     que for trabalhar, e o arquivo `.html` dela. Leia `tokens.css` e `base.css` uma vez.
3. Confira a **seção 4**: se a linha "Escolha do Eduardo" de uma decisão estiver
   preenchida, vale a escolha dele; se estiver em branco, vale a ★ recomendada (é a que os
   prints mostram).
4. Implemente **tela por tela** na ordem da seção 9. Cada tela da seção 6 diz o arquivo do
   mockup, os prints e os **critérios de aceite contra o print**.
5. Se o mockup e este texto divergirem num detalhe visual, **vale o mockup**. Se a
   divergência mudar comportamento, **pare e pergunte ao Eduardo**.

**Mapa do mockup** (pasta `…\2026-12-06-liderhub-no-hub\`):

| Tela | Arquivo (abre direto do disco) | Rota no index | Prints (`prints\`) |
|---|---|---|---|
| Conversas · caixa Comercial (padrão: chave "Manter a IA" desligada, sino fechado) | `conversas.html#comercial` | `#conversas-comercial` | `conversas-comercial-claro.png` · `-escuro.png` · `conversas-comercial-painel-fechado.png` (`?lateral=fechado&vista=abertas`) · `conversas-alternativas-claro.png` · `conversas-alternativas-escuro.png` · `conversas-menu-botao.png` (`?menu=botao&recolhido=1`) · `conversas-menu-auto.png` (`?menu=auto`) · `conversas-status-sem-numero.png` (`?status=chips-sem-numero`) · D24, comparação: `d24-fixo.png` (`?menu=fixo`) · `d24-botao-aberto.png` (`?menu=botao&recolhido=0`) · `d24-botao-recolhido.png` (`?menu=botao&recolhido=1`) · `d24-comparacao.png` (os três lado a lado) |
| Conversas · Comercial · sino aberto (6.0 item 4b) | `conversas.html#notificacoes` | `#conversas-notificacoes` | `notificacoes-claro.png` · `notificacoes-escuro.png` |
| Conversas · Comercial · menus abertos (6.1.4) | `conversas.html#menu-etapa` · `#menu-ia` · `#menu-macros` · `#menu-resolver` · `#menu-mais` | `#conversas-menu-etapa` (etc.) | `conversas-menu-etapa-claro.png` · `-escuro.png` · `conversas-menu-ia-claro.png` · `-escuro.png` · `conversas-menu-macros-claro.png` · `-escuro.png` · `conversas-menu-resolver-claro.png` · `-escuro.png` · `conversas-menu-mais-claro.png` · `-escuro.png` |
| Conversas · Comercial · caixa de resposta (6.1.7) | `conversas.html#manter-ia` · `#nota` | `#conversas-manter-ia` · `#conversas-nota` | `conversas-manter-ia-claro.png` · `-escuro.png` · `conversas-nota-claro.png` · `-escuro.png` |
| Conversas · Comercial · vazio, carregando, erro (6.1.2, 6.1.5, 6.1.6) | `conversas.html#vazio` · `#carregando` · `#erro` | `#conversas-vazio` (etc.) | `conversas-vazio-claro.png` · `-escuro.png` · `conversas-carregando-claro.png` · `-escuro.png` · `conversas-erro-claro.png` · `-escuro.png` |
| Conversas · Comercial · alternativas **reprovadas** das perguntas 4 e 10 (decididas em 07/12; só registro) | `conversas.html#filtros-menu` · `#filtros-menu-recolhido` · `#sino-faixa` · `#sino-faixa-aberto` | `#conversas-filtros-menu` · `#conversas-filtros-menu-recolhido` · `#conversas-sino-faixa` · `#conversas-sino-faixa-aberto` | P4: `p4-topo-claro.png` (= `#comercial`) · `p4-menu-claro.png` · `p4-menu-recolhido-claro.png` · `p4-comparacao.png` (os três lado a lado). P10: `p10-trilho-claro.png` · `p10-faixa-claro.png` · `p10-trilho-aberto-claro.png` (= `#notificacoes`) · `p10-faixa-aberto-claro.png` · `p10-comparacao.png` (2×2: fechado e painel aberto). Só claro |
| Conversas · Comercial · lead perdido (D23 = desabilitadas, 6.1.8) | `conversas.html#perdido` (abre desabilitado) · `?abas=somem#perdido` (a de hoje, só para comparar) | `#conversas-perdido` | `conversas-perdido-claro.png` · `-escuro.png` (desabilitadas; iguais a `conversas-perdido-desabilitadas-claro.png` / `-escuro.png`, que ficam) |
| Conversas · caixa do Escritório (com o chip da IA de andamento) | `conversas.html#escritorio` | `#conversas-escritorio` | `conversas-escritorio-claro.png` · `-escuro.png` · `conversas-escritorio-painel-fechado-escuro.png` · `conversas-escritorio-menu-cliente.png` (`?menucliente=aberto`) |
| Funil | `funil.html` (`#solto` = depois de soltar) | `#funil` · `#funil-solto` | `funil-claro.png` · `funil-escuro.png` · `funil-alternativas.png` · `funil-escuro-alternativas.png` · `funil-solto.png` · `index-funil.png` |
| Funil · estados (6.3) | `funil.html#hover` · `#recolhida` (Proposta e Assinatura recolhidas) · `#lista` · `#vazio` (Assinatura sem leads) · `#vazio-filtro` · `#carregando` | `#funil-hover` (etc.) | `funil-hover-claro.png` · `-escuro.png` · `funil-recolhida-claro.png` · `-escuro.png` · `funil-lista-claro.png` · `-escuro.png` · `funil-vazio-claro.png` · `-escuro.png` · `funil-vazio-filtro-claro.png` · `-escuro.png` · `funil-carregando-claro.png` · `-escuro.png` |
| Automações (editor) | `automacoes.html` | `#automacoes` | `automacoes-claro.png` · `-escuro.png` · `-alternativas.png` · `-alternativas-escuro.png` |
| Automações · lista e estados (6.4.0, 6.4, 6.4.1) | `automacoes.html#lista` · `#erro` · `#desligada` · `#executada` | `#automacoes-lista` (etc.) | `automacoes-lista-claro.png` · `-escuro.png` · `automacoes-erro-claro.png` · `-escuro.png` · `automacoes-desligada-claro.png` · `-escuro.png` · `automacoes-executada-claro.png` · `-escuro.png` |
| Automações · pergunta 8 ("Limite por dia", 6.4; decidida em 07/12: no QUANDO = `#limite-quando`; `#limite-cabecalho` é a alternativa reprovada, só registro) | `automacoes.html#limite-quando` · `#limite-cabecalho` | `#automacoes-limite-quando` · `#automacoes-limite-cabecalho` | `p8-quando-claro.png` · `p8-cabecalho-claro.png` · `p8-comparacao.png` (lado a lado). Só claro |
| Ligação (3 estados empilhados) | `ligacao.html` (`#tocando` `#chamada` `#encerrada` rolam até o estado) | `#ligacao` · `#ligacao-tocando` (etc.) | `ligacao-claro.png` · `-escuro.png` · `ligacao-claro-inteira.png` · `ligacao-escuro-inteira.png` · `ligacao-alternativas-inteira.png` · `ligacao-index.png` |
| IA · agente na conversa | `ia.html#conversa` | `#ia-conversa` | `ia-conversa-claro.png` · `-escuro.png` · `-alternativas.png` |
| IA · aprendizado por feedback | `ia.html#aprendizado` | `#ia-aprendizado` | `ia-aprendizado-claro.png` · `-escuro.png` · `-alternativas.png` |
| IA · dados que a IA anota | `ia.html#dados` | `#ia-dados` | `ia-dados-claro.png` · `-escuro.png` · `-alternativas.png` · `index-ia-dados.png` |
| IA · Assistente sobre o funil | `ia.html#assistente` | `#assistente` | `ia-assistente-claro.png` · `-escuro.png` · `-alternativas.png` |
| IA · Assistente (página): início / pensando / rascunho (6.5.4) | `ia.html#assistente-inicio` · `#assistente-pensando` · `#assistente-rascunho` | `#ia-assistente-inicio` (etc.) | `ia-assistente-inicio-claro.png` · `-escuro.png` · `-alternativas.png` · `ia-assistente-pensando-claro.png` · `-escuro.png` · `ia-assistente-rascunho-claro.png` · `-escuro.png` · `-alternativas.png` (as duas alternativas: `?avatar=quadrado&ia=violeta&numeros=tabular&fonte=inter`) |
| Catálogo de componentes | `_componentes.html` | `#componentes` | `_componentes-claro-escuro.png` · `_componentes-alternativas.png` (`?bolha=azul&forma=whatsapp&recebida=cinza&avatar=quadrado&etapa=emoji&iniciais=neutro&naolida=azul&contador=pilula&ia=violeta&fonte=inter&numeros=tabular`; os dois a 1440×5000) |
| Painel "Decisões" aberto | `index.html#conversas-comercial!d` | — | `index-decisoes.png` · `index-decisoes-inteira.png` (1440×3700, a gaveta inteira até a D24) |

- **Estados:** no `index.html`, a faixa **Estados** (logo abaixo das abas) lista as sub-rotas
  da tela atual: "Principal" + menus abertos, vazio, carregando, erro etc. (a vista sem estados
  mostra só "Principal"). Rota no index = `#<tela>-<estado>`; direto do disco =
  `<tela>.html#<estado>`. A rota padrão de cada tela não mudou.
- **Sino:** todas as telas têm o sino no trilho, acima do perfil (pergunta 10, decidida em 07/12).
  O painel aberto só está desenhado em `conversas.html#notificacoes`; nas outras telas o clique
  não abre. A alternativa reprovada "faixa no topo" fica só como registro em Conversas
  (`#sino-faixa`, `#sino-faixa-aberto`).
- **Etapas do funil (decididas em 07/12):** Desenho 2 da proposta
  `C:\Users\dudsl\RAdvogados\comercial\docs\2026-12-06-proposta-etapas-funil.md`:
  Novo · Qualificação · Proposta · Assinatura · Última chance · Fechado · Documentos · Jurídico ·
  Perdido (cores e tokens na 5.5). O mockup usa essas etapas em todas as telas: funil e estados,
  chips das listas, cabeçalho e menu de etapa, painel, catálogo, Assistente e ligação. Quem atende é
  o **responsável** do cartão (no mockup, Larissa Prado = SDR, Bruno Teixeira = Closer, quadrado
  `--rh-ia` = IA). Reunião aparece como **próximo passo** ("Reunião 10/12 14h · Bruno", Sérgio Wagner
  no `funil.html`; Sérgio Lemos no `ia.html#assistente`; Rosana Becker no catálogo) e, depois de
  registrada, como o sinal `users` (Gilmar Schmitt). O Closer chamado para documentos ou senha do
  gov.br aparece como responsável + sinal `user-round-check` (Luciana Back em Assinatura, Terezinha
  Luz em Documentos). A marca "Etapas provisórias" saiu do mockup.
- Print de uma variante: `<tela>.html?tema=dark&bolha=azul#sub` (as chaves são as da
  seção 4). Comando, com o Chrome fechado ou com `--user-data-dir` próprio:
  `"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=<pasta-temp> --window-size=1440,900 --virtual-time-budget=10000 --screenshot=<saida.png> "file:///C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/<tela>.html?tema=light"`.
- Os prints "alternativas" usam as queries listadas em cada tela (seção 6).
- Queries só de `conversas.html` (fora do painel "Decisões", só para print): `vista=abertas`
  (lista do Comercial na vista Abertas), `recolhido=1` / `recolhido=0` (menu recolhido / aberto
  com D24 = botão; vale também no `ia.html`) e
  `menucliente=aberto` (menu ⋯ do painel de cliente).
- O mockup carrega a cópia local do Lucide (`lucide.min.js`, 0.460.0): abre sem rede.
- No `index.html`, a gaveta "Decisões" abre à **esquerda** (botão "Trocar de lado"), mostra em
  cada decisão "aparece em: …" e esmaece a que não muda nada na aba atual (continua clicável).
- `ia.html` usa as mesmas peças de `conversas.html` (Resolver no escritório, Pendente +
  Abrir no comercial, identidade e abas pela D22/D23, botão de recolher o menu da D24,
  Helena Duarte, mesmas contagens). Se
  um dia divergirem, **vale `conversas.html`**.

---

## 1. Papel e missão

Você atua em dois papéis ao mesmo tempo:

- **Especialista sênior em UI/UX** de SaaS B2B (inbox, CRM, design system). Você decide
  com número, defende cada escolha e não aceita "moderno" ou "clean" como argumento.
- **Engenheiro front-end sênior** no fork do Chatwoot v4.15.1 (Vue 3 `<script setup>`,
  Tailwind, Vuex, components-next) chamado ramon-hub. Você conhece os pontos de
  conflito com o upstream e prefere o menor diff.

**Missão:** dar ao hub a linguagem visual e os padrões de interação da LiderHub
(a plataforma que o escritório usa hoje e vai largar) **sem desfazer as decisões de
design que o Eduardo já tomou**. O resultado precisa parecer um produto só: calmo,
denso sem cansar, com cor apenas onde ela informa.

**O mockup manda.** A fonte da verdade visual é
`C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\`
(abrir `index.html`). Este prompt descreve **em palavras exatamente o que o mockup
mostra**: os mesmos tokens (`--rh-*`), as mesmas telas, a mesma microcopy e as
mesmas chaves de decisão (`data-d-*`). Se o mockup e este texto divergirem num
detalhe, vale o mockup. Pare e avise o Eduardo se a divergência mudar comportamento.

**Como o mockup funciona** (para você conferir prints contra ele):
- `<html data-theme="light|dark" data-d-bolha="…" data-d-forma="…" … data-sub="…">`: o
  tema e cada decisão são atributos na raiz (o `mock.js` grava também
  `data-tema="claro|escuro"`; os dois valem). O painel "Decisões" do `index.html` troca os
  valores por `postMessage` e grava em `localStorage`; a query da página vence tudo.
  `mock.DECISOES` (em `mock.js`) é a fonte única dos códigos D1–D24 e dos rótulos. Decisão
  fechada pelo Eduardo leva `decidida: '<valor>'` (a ★ passa a ser a escolha dele e a gaveta
  mostra "✓ Decidido pelo Eduardo"). A D2 saiu de `mock.DECISOES`: a gaveta a mostra travada,
  sem opções.
- Variantes são CSS por `[data-d-chave=valor]`; quando a decisão troca marcação, a tela
  traz as duas versões com `.so-<chave>-<valor>`. `data-sub` = hash da página (sub-tela).
- Tokens: `tokens.css`, em `:root, [data-theme="light"]` e `[data-theme="dark"]`, com os
  nomes da seção 5. Componentes: `base.css` (catálogo no comentário do topo; as peças de
  tela compartilhadas, como cabeçalho da conversa, caixa de resposta, cartão de processo,
  abas da página e faixa de quadros, ficam no fim do arquivo e são **as mesmas** em todas
  as telas).
- Cada tela traz **uma única** etiqueta "Dados de exemplo". Nomes, telefones, CPFs e
  processos são fictícios.
- Ícones: Lucide 0.460 (cópia local `lucide.min.js`), traço 1,75. Fontes: Geist/Geist Mono variáveis (Inter só na
  variante D3).

---

## 2. Contexto

- **ramon-hub:** sistema central da Ramon Antonio Advogados (Tubarão/SC). Reúne
  atendimento WhatsApp com IA, CRM/funil, agenda e automações. Duas caixas:
  - **Comercial:** leads. Ao lado da conversa fica o **painel do lead**.
  - **Escritório:** clientes que já têm processo. Ao lado fica o **painel de cliente
    ADVBOX**, com atribuição por pessoa (ADR 0004).
  - **Nunca** chame o painel lateral de "Painel do Cliente". Esse nome é do portal
    externo (`cliente.ramonantonio.adv.br`).
- **LiderHub:** plataforma de atendimento WhatsApp com CRM e IA. O Eduardo gostou da
  cara dela: caixa de entrada, conversa, painel do contato, funil, IA. A engenharia
  reversa do vídeo está medida nos relatórios (Anexos).
- **Por que agora:** a equipe vai sair da LiderHub e viver no hub. Ele precisa ser
  tão agradável quanto ela, ou melhor.

**O que este trabalho NÃO é:**
1. **Não é trocar a navegação.** Ficam o **trilho + menus** (trilho WorldRail, menu de
   Conversas do Chatwoot e menu da Intranet). O menu único da LiderHub foi
   **reprovado no uso** em 03/10. Não proponha, não copie a estrutura, nem "só para
   testar". Do menu dela leva-se **só a pele do item**.
2. **Não é copiar marca.** Nada de logo, nome, avatar 3D do Estúdio, "Duarte & Prado",
   degradês de vídeo ou vinhetas. Levam-se linguagem visual e padrões de interação.
3. **Não é inventar backend.** O que a LiderHub tem e o hub não tem (ligação, página do
   Assistente, aprendizado por feedback, previsão de fechamento) entra como
   **referência visual para quando o recurso existir**. Cada caso está marcado
   "não existe no hub" na seção 6.
4. **Não é copiar a coreografia do vídeo.** Títulos palavra a palavra, zoom de câmera,
   desfoque do app inteiro e anel do cursor são edição de vídeo (seção 7).

---

## 3. O que faz a LiderHub parecer boa (e como aplicar no hub)

| # | Princípio (medido) | Como aplicar no hub |
|---|---|---|
| P1 | **Camadas de cinza com 2–3% de luminância entre si.** Fundo de trabalho #F7F8FB, superfície branca, rebaixado #EFF0F3, selecionado #E1E2E5. Separa as áreas quase sem borda. | `--rh-canvas` / `--rh-surface` / `--rh-sunken` / `--rh-selected`. **Cores de fundo = as de hoje (decisão do Eduardo, 06/12):** o claro é branco puro e as camadas ficam só onde o hub já tem: trilho e coluna do funil (#FAFAFA), rebaixado e selecionado. As camadas frias da LiderHub não entram. Área de mensagens, quadro do funil, canvas de automação e tela do Assistente ficam em `--rh-canvas`; lista e coluna da conversa em `--rh-list`; painel do lead em `--rh-surface`; cartões em `--rh-card` (tabela da 5.1). No escuro, como hoje: chão, menu, lista e conversa #121212 → painel #181818 → cartão, caixa de resposta e menu da Intranet #1C1C1C → popover #222 (camada acima = mais clara). |
| P2 | **Um azul só (#2563EB)**, reservado a ação primária, foco, seleção e o que está pendente. | Já é o `n-brand` do hub. O azul fica proibido como decoração: a barra de progresso do cartão do funil usa a cor da etapa (D6) e o avatar da IA não é azul (D8). Destaque transitório = `--rh-accent-tint`. |
| P3 | **Cor como informação, em dose pequena.** A etapa aparece como bolinha de 8 px. Etiquetas e status usam tinta de 7–17% com texto escuro do mesmo matiz. A tela nunca fica colorida. | Chip de etapa neutro com bolinha (D5). Etiquetas com a regra fundo 12% / bolinha pura / texto do matiz escurecido (seção 5.4). Status sempre translúcido (regra do hub). |
| P4 | **Tipografia contida, 12–14 px**, hierarquia por **peso (400/500/600) e cinza**, quase nunca por tamanho. | Escala única `--rh-fs-*` (11/12/13/14/16/24/32) que substitui os ~10 tamanhos soltos do ramon (`text-[10.5px]`, `[12.5px]`, `[11.5px]`, `[15px]`…). Nome 14/600, prévia 13/400, meta 12/400. |
| P5 | **Família de raios previsível:** 6 chip, 8 controle, 10 avatar quadrado/bloco de ícone, 12 cartão, 16 composer/popup, 20 bolha, pílula. | `--rh-radius-*`. Regra "canto de dentro = canto de fora − padding" continua valendo. |
| P6 | **Chave–valor alinhado:** ícone 16 + rótulo cinza 13 + valor 13 numa coluna fixa, linhas de ~31 px sem divisor. | Primitivo novo `LINHA_DADO` no kit (`ui.js`). Seções ATENDIMENTO e CASO do painel do lead e todo o painel de cliente ADVBOX usam esse primitivo (D4 = `hibrido`). |
| P7 | **Vazio escrito em cinza, não traço:** "Sem atendente", "Sem valor", "Sem previsão", "Adicionar etiquetas". O cartão mantém sempre o mesmo formato. | Proibido "—" como valor vazio nas telas desta frente. Texto do vazio em `--rh-text-3`, por extenso, via i18n. Hoje o funil mostra "—" no valor (`LeadCard.vue`); trocar por "Sem valor". |
| P8 | **Etapa reconhecível antes da leitura** (emoji na LiderHub). | No hub, bolinha da cor da etapa (D5), porque emoji muda com o sistema operacional e a equipe usa Windows. A cor já vem do banco (`lead_stages.color`). |
| P9 | **Progresso em segmentos:** o cartão mostra em que ponto do funil está, mesmo fora da coluna. | Barra de 4 px segmentada no cartão do funil, reaproveitando `R/components/lead/MiniEsteira.vue` (D6). |
| P10 | **Três linhas fixas por conversa** (quem/quando → o quê → etapa e responsável) e altura constante de 88 px. | Cartão da lista reorganizado (seção 6.1.3). A altura estável também é exigência técnica: a lista é virtual (`virtua`). |
| P11 | **Sombra só no que flutua.** Linhas, chips e cartões em repouso têm no máximo 1 px de sombra. Modal, popover, pílula de chamada e cartão arrastado ganham sombra grande. | `--rh-shadow-xs` em repouso, `--rh-shadow-pop`/`-float`/`-drag` só para flutuantes. No escuro, camada mais clara + borda no lugar da sombra. |
| P12 | **A IA mostra o trabalho sem poluir:** linhas centrais de 12 px, cinza, com check ("leu", "consultou", "guardou"), cartão do dado consultado e confirmação humana antes de falar com o cliente. | Rastro neutro estendendo `RamonEvent.vue` (hoje em iris). Padrão de confirmação adaptado ao princípio de aprovação: a IA **rascunha** e quem envia é a pessoa (seção 6.5.4). |
| P13 | **Movimento curto e sem quique.** Dado que muda é instantâneo; elemento que entra leva 100–270 ms com ease-out; o que muda de lugar leva 320–400 ms; saída é só fade. | Tokens `--rh-dur-*` e `--rh-ease-*` (seção 7) e o bloco `prefers-reduced-motion`, que o hub não tem hoje. |
| P14 | **Estado vazio educado:** ícone num círculo de 40 + título 14/600 + uma frase 12–13. | Estado "Selecione uma conversa" e lista vazia (hoje texto solto) com o mesmo componente. |

---

## 4. Decisões para o Eduardo

Cada linha tem uma chave no mockup. O mockup abre na **recomendada** (★).

> **Cores de fundo: as de hoje, e não mudam** (decisão do Eduardo, 06/12: "quanto as cores,
> fundo claro e escuro, manteremos as cores de hoje, isso não vai mudar"). Chão, superfície,
> cartão, menu/trilho, coluna do funil, rebaixado, selecionado, campo e bordas do claro e do
> escuro são os valores que o hub tem hoje (5.1 e 5.2). A antiga D2 (fundo branco/neutro/frio)
> deixou de ser decisão; o código D2 fica reservado para não renumerar as outras.

Ao implementar, use a recomendada até o Eduardo dizer outra coisa. Depois que ele
decidir, preencha "Escolha do Eduardo" abaixo e registre em `docs/regras-de-design.md`.

**4.1 Quadro de decisão** — idêntico ao painel "Decisões" do `index.html` (mesmos códigos,
rótulos, opções e recomendação; fonte: `mock.DECISOES` em `mock.js`). Valor da opção →
rótulo no painel.

| Código | Decisão (rótulo do painel) | Chave `data-d-*` | Opções | ★ Recomendada | Escolha do Eduardo |
|---|---|---|---|---|---|
| D1 | Bolha enviada | `bolha` | `verde` Verde · `azul` Azul | `verde` | ___ |
| D2 | Cores de fundo (claro e escuro) — **decidida: cores de hoje** | — | sem opções (saiu do painel como escolha; aparece travada) | — | **As de hoje, claro e escuro** (06/12) |
| D3 | Fonte | `fonte` | `geist` Geist · `inter` Inter | `geist` | ___ |
| D4 | Painel do lead | `painel` | `grande` Grande · `linhas` Linhas · `hibrido` Híbrido | `hibrido` | ___ |
| D5 | Ícone da etapa | `etapa` | `bolinha` Bolinha · `emoji` Emoji · `tinta` Tinta | `bolinha` | ___ |
| D6 | Barra de progresso | `progresso` | `etapa` Cor da etapa · `azul` Azul · `neutra` Neutra | `etapa` | ___ |
| D7 | Avatar | `avatar` | `redondo` Redondo · `quadrado` Quadrado · `lider` LiderHub | `redondo` | ___ |
| D8 | Cor única da IA | `ia` | `petroleo` Petróleo · `violeta` Violeta · `azul` Azul | `petroleo` | ___ |
| D9 | Bolha recebida | `recebida` | `branca` Branca · `cinza` Cinza | `branca` | ___ |
| D10 | Forma da bolha | `forma` | `lider` LiderHub · `whatsapp` WhatsApp | `lider` | ___ |
| D11 | Números | `numeros` | `mono` Mono · `tabular` Tabular | `mono` | ___ |
| D12 | Selo de não lidas | `naolida` | `verde` Verde · `azul` Azul | `verde` | ___ |
| D13 | Conversa selecionada | `selecionada` | `fundo` Fundo · `filete` Filete · `nenhum` Nenhum | `fundo` | ___ |
| D14 | Status no topo da lista | `status` | `chips` Chips · `chips-sem-numero` Chips sem número · `dropdown` Dropdown | `chips` | **`chips`** (06/12: chips com número; o endpoint de contagem por status entra já, PR 2b de backend) |
| D15 | Contador do menu | `contador` | `numero` Número · `pilula` Pílula | `numero` | ___ |
| D16 | Largura do painel | `largura` | `340` 340 px · `420` 420 px | `340` | ___ |
| D17 | "Quem atende" | `quematende` | `linha` Linha · `faixa` Faixa | `linha` | ___ |
| D18 | Etapa no cabeçalho | `avancar` | `com` Com · `sem` Sem | `com` | ___ |
| D19 | Arrastar no funil | `arrasto` | `levantar` Levantar · `tracejado` Tracejado | `levantar` | ___ |
| D20 | % da coluna do funil | `pct` | `conversao` Conversão · `fatia` Fatia | `conversao` | ___ |
| D21 | Avatar de iniciais | `iniciais` | `pastel` Pastel · `neutro` Neutro | `pastel` | ___ |
| D22 | Identidade do painel | `identidade` | `centralizada` Centralizada · `compacta` Compacta | `compacta` | **`compacta`** (06/12: "à esquerda com foto menor acho que fica melhor, como na lider") |
| D23 | Abas fora da fase | `abas` | `somem` Somem · `desabilitadas` Desabilitadas | `desabilitadas` | **`desabilitadas`** (06/12: a aba que não vale fica apagada no lugar, com tooltip) |
| D24 | Menu com o painel aberto | `menu` | `fixo` Fixo · `botao` Botão · `auto` Automático | `botao` | **`botao`** (06/12; comparação em `d24-comparacao.png`) |

**Como cada opção aparece no mockup** (o que a alternativa troca, para conferir no print):
- D1 `azul`: `--rh-bubble-out` rgba(37,99,235,.10) / escuro rgba(59,130,246,.22).
- D2: decidida (cores de hoje), sem variante no mockup; as variantes neutro e frio saíram.
- D3 `inter`: `--rh-font-sans` passa a começar por "Inter".
- D4 `linhas`: Etapa (`columns-3` + chip da etapa) e Valor (`circle-dollar-sign`) viram as
  duas primeiras linhas de ATENDIMENTO. `grande`: Etapa e Valor em 2 colunas, depois
  Atendente, Time, Prioridade, Tese e SDR como controles de 40 com rótulo em cima, sem as
  seções recolhíveis (o painel de hoje).
- D5 `emoji`: ✨ Novo · 🔎 Qualificação · 💬 Proposta · ✍️ Assinatura · ⏳ Última chance ·
  ✅ Fechado · 📄 Documentos · ⚖️ Jurídico · ✖️ Perdido.
  `tinta`: pílula tingida pela regra de etiqueta (5.4).
- D6 `azul` / `neutra`: segmentos concluídos em `--rh-accent` / `--rh-text-3`.
- D7 `quadrado`: todos os avatares quadrado-arredondados (25%). `lider`: só lista e bolha
  redondos; cabeçalho e painel quadrados.
- D8 `violeta` / `azul`: `--rh-ia` #6D28D9 / #1D4ED8 (escuro #7C3AED / #2563EB).
- D9 `cinza`: recebida #EFEFEF (escuro #2C2C2C), sem borda.
- D10 `whatsapp`: raio 12 com ponta, hora e ✓✓ **dentro** da bolha; a nota privada leva
  "🔒 hora · autor" dentro da bolha.
- D11 `tabular`: `--rh-num-font` = Geist com `tabular-nums` em horas, contadores e valores.
- D12 `azul`: selo #2563EB com número branco.
- D13 `filete`: fundo `--rh-hover` + filete 2 px `--rh-accent` à esquerda. `nenhum`: sem destaque.
- D14 (decidida = `chips`). `chips-sem-numero` (só para comparar): os 4 chips com ícone + nome,
  sem número, quebrando em 2 linhas em 296. `dropdown`: botão secundário 28 com o status do chip ativo ("◷ Pendentes 9 ⌄") no lugar
  dos chips.
- D15 `pilula`: contador em pílula `--rh-sunken`.
- D16 `420`: `--rh-col-painel` 420.
- D17 `faixa`: faixa neutra de 40 sob a barra de ícones (avatar da IA 20 + "IA atendendo"
  13/500 + "Assumir" à direita) e a linha Atendente sai de ATENDIMENTO.
- D18 `sem`: o seletor de etapa some do cabeçalho.
- D19 `tracejado`: a origem fecha; fantasma com borda tracejada `--rh-accent` +
  `--rh-accent-tint-weak` no destino; imagem nativa a 70% segue o cursor.
- D20 `fatia`: "n · %" passa a ser a parte dos leads do quadro.
- D21 `neutro`: iniciais em `--rh-avatar-neutro` com texto `--rh-text-2`.
- D22 `centralizada` (a de hoje, alternativa): iniciais 72 no centro, nome 20/600 com ficha e ⋯
  ao lado, telefone 15, "Lead desde…" em itálico, ações centralizadas.
- D23 `desabilitadas` (★, decidida): a aba que não vale fica no lugar com opacidade .4 e tooltip
  (só muda algo para lead perdido: `conversas.html#perdido`; em etapa aberta as 7 abas
  aparecem). `somem` (a de hoje, só para comparar): `?abas=somem#perdido`, 6 abas.
- D24 `fixo`: menu de 200 sempre aberto, sem o botão. `botao` (★, decidida): mesmo layout ao abrir, com
  um ghost 28 `panel-left` ao lado de "Conversas" que recolhe e reabre o menu (lembrado; o mesmo
  botão nas telas da IA com o menu de Conversas, `ia.html#conversa` e `#dados`);
  recolhido, "Dados de exemplo" desce para o rodapé da lista. `auto`: com o painel aberto e
  janela < 1680, o menu some sozinho.

**4.2 Detalhe e porquê de cada decisão**

| # | Conflito (LiderHub × hub hoje) | Opções | Recomendação e porquê | Chave do mockup |
|---|---|---|---|---|
| **D1** | Bolha enviada: azul a 10% (LiderHub) × verde WhatsApp #d9fdd3/#005c4b (decisão de 05/10) | verde · azul | ★ **verde.** A equipe e o cliente leem WhatsApp o dia todo: o verde diz "fomos nós" sem esforço, e a regra "verde só no que imita o WhatsApp" fica coerente. O que dá o charme da LiderHub é a **forma** da bolha (D10) e a recebida branca (D9), não o azul. Com azul, a bolha enviada competiria com o azul de ação. | `data-d-bolha="verde\|azul"` |
| **D2** | Fundo e camadas do claro e do escuro | — | **Decidida pelo Eduardo (06/12): as cores de hoje, que não mudam.** Valem os valores atuais do hub (`_ramon-brand.scss` + core): claro branco puro com trilho e coluna do funil #FAFAFA (o menu de Conversas é branco), selecionado `bg-n-alpha-2`, campo `bg-n-alpha-black2`; escuro #121212 (chão, menu, lista, conversa) / #181818 (painel do lead, coluna do funil) / #1C1C1C (cartão, menu da Intranet). O texto 102/118 do hub não troca. As alternativas neutro e frio saíram do mockup. | — |
| **D3** | Fonte: Inter (LiderHub) × Geist + Geist Mono (hub) | geist · inter | ★ **geist.** Já carregada, aprovada e com par mono. As **medidas** da LiderHub valem; a família não. Junto, corrigir o carregamento para a Geist **variável** (`wght@100..900`). Hoje os pesos 420/440/460/520 dos utilitários do Chatwoot caem em 500/600 e o corpo fica mais pesado que o desenhado. | `data-d-fonte="geist\|inter"` |
| **D4** | Painel do lead: rótulo em caixa alta em cima + controles grandes de 40 px (decisão de 05/10, R1–R3) × linhas chave–valor compactas (LiderHub) | grande · linhas · hibrido | ★ **hibrido.** ETAPA e VALOR são as duas ações do funil: ficam **grandes** (40 px, rótulo em cima, lado a lado). Atendente, Time, Prioridade, Canal, SDR, Closer, Tese, DCB, Origem, Etiquetas e "desde" viram **linhas de 32 px** em duas seções recolhíveis, ATENDIMENTO e CASO. A primeira dobra passa de ~5 campos visíveis para ~14 sem perder o atalho das ações. "Linhas" põe tudo em chave–valor (Etapa vira linha); "grande" é o painel de hoje. | `data-d-painel="grande\|linhas\|hibrido"` |
| **D5** | Ícone da etapa nos chips: emoji ✨🔎✅ (LiderHub) × texto "Etapa · Tese · Responsável" (hub) | bolinha · emoji · tinta | ★ **bolinha:** chip neutro (`--rh-sunken`) + bolinha de 6 px na cor da etapa + nome 12/500. Emoji renderiza diferente no Windows (Segoe) e no Mac, não tem cor controlável e exigiria um emoji por etapa no banco. A bolinha usa a cor que já existe em `lead_stages.color`, é a mesma do cabeçalho da coluna do funil e não pinta a lista. "Tinta" é a pílula tingida atual (`.ramon-stage-pill`). | `data-d-etapa="bolinha\|emoji\|tinta"` |
| **D6** | Barra de progresso do cartão do funil: azul cheio (LiderHub) × regra "azul só para ação" | etapa · azul · neutra | ★ **etapa.** Os segmentos concluídos usam a cor da etapa atual (trilho `--rh-sunken`). Mantém a leitura de "quão longe está" sem gastar o azul em decoração. Em busca ou na visão Lista, a cor ainda diz a etapa. "Neutra" usa `--rh-text-3`. | `data-d-progresso="etapa\|azul\|neutra"` |
| **D7** | Avatar: lista redonda e cabeçalho/painel quadrado-arredondado (LiderHub) × quadrado-arredondado 25% em tudo (padrão do Chatwoot) | redondo · quadrado · lider | ★ **redondo:** **pessoa = círculo**; **IA e integrações (ADVBOX, ZapSign) = quadrado-arredondado** (raio 25%). É a regra de significado que a LiderHub usa na conversa (cliente redondo, robô quadrado), aplicada em todo lugar. "Lider" copia a mistura literal, que é inconsistente (a mesma pessoa aparece redonda na lista e quadrada no painel). | `data-d-avatar="redondo\|quadrado\|lider"` |
| **D8** | Cor da IA: o hub usa 3 (teal no "quem atende", iris no `RamonEvent` e no "IA moveu", azul nos ✦ do Copiloto) × LiderHub com uma só (petróleo #08515C) | petroleo · violeta · azul | ★ **petroleo:** quadrado #0B5560 (escuro #0E6B73) com robô #5EEAD4. A cor aparece **só no avatar/identidade da IA**. Todo o resto (rastro, chips de estado) é neutro. Teal é "ganho" no hub; petróleo escuro só no ícone não se confunde com chip de ganho. Azul é ação; violeta não existe na paleta (iris = azul). | `data-d-ia="petroleo\|violeta\|azul"` |
| **D9** | Bolha recebida: branca com borda 1 px (LiderHub) × cinza `n-slate-4` sem borda (hub) | branca · cinza | ★ **branca** (`--rh-bubble-in` + `--rh-bubble-in-border`) sobre o canvas. É a combinação que dá a leveza da conversa da LiderHub. Sobre o chão branco de hoje, a recebida branca continua com borda para não sumir. No escuro: #222 com borda #2C2C2C. | `data-d-recebida="branca\|cinza"` |
| **D10** | Forma da bolha: raio 20 nos 4 cantos, sem rabicho, hora **fora** (LiderHub) × raio 12 com ponta e hora **dentro** (hub) | lider · whatsapp | ★ **lider.** A hora fora tira um elemento de cada bolha, o texto respira e a bolha de uma linha vira uma pílula limpa. Bolhas seguidas do mesmo lado ficam a 4 px e só a última mostra avatar e hora. Na forma WhatsApp, a nota privada leva "🔒 hora · autor" dentro da bolha. | `data-d-forma="lider\|whatsapp"` |
| **D11** | Números: Geist Mono em horários, contadores e valores (regra do hub) × sans com algarismos regulares (LiderHub) | mono · tabular | ★ **mono** (decisão vigente em `regras-de-design.md` e `_ramon-brand.scss`): Geist Mono em horas, contadores, valores e identificadores (protocolo, nº de processo, CPF). **Só o número vai em mono**; o texto em volta fica em Geist ("em chamada · 00:32", "8 leads · R$ 28.800", "Sem valor" em Geist). O nome do autor da nota fica em Geist (`<span class="autor">`). "Tabular" (Geist com `tabular-nums`, sem a cara técnica da mono a 12 px) fica como alternativa. Não mexe em `regras-de-design.md`. | `data-d-numeros="mono\|tabular"` |
| **D12** | Selo de não lidas: azul cheio (LiderHub) × verde WhatsApp translúcido (hub, 06/10) | verde · azul | ★ **verde translúcido** (decisão vigente). Corrigir o contraste: o texto #008069 sobre o fundo a 16% dá 4,1:1 e reprova; passa a #006B57 (5,4:1). Azul cheio quebraria "fundo colorido sempre translúcido". | `data-d-naolida="verde\|azul"` |
| **D13** | Conversa selecionada na lista: nenhum destaque (LiderHub) × `bg-n-alpha-2` + filete azul de 2 px (hub) | fundo · filete · nenhum | ★ **fundo:** linha selecionada em `--rh-selected`, sem filete. Sem destaque nenhum (o vídeo) a pessoa se perde ao voltar da conversa. O filete azul gasta o acento numa coisa que não é ação. | `data-d-selecionada="fundo\|filete\|nenhum"` |
| **D14** | Topo da lista: chips de status com ícone + número (LiderHub) × status escondido num dropdown (hub) | chips · chips-sem-numero · dropdown | ★ **chips:** Abertas · Pendentes · Adiadas · Resolvidas, ícone 14 + número. O chip **ativo** também mostra o nome ("Abertas 24"). Os outros mostram o nome em tooltip. A LiderHub usa só ícone + número, o que é críptico. **Decidida pelo Eduardo (06/12): chips com número.** A contagem por status pede backend (o `conversations/meta` só devolve minhas/não atribuídas/todas): entra já, no **PR 2b** (seção 9), antes do PR 2. `chips-sem-numero` fica só para comparar. | `data-d-status="chips\|chips-sem-numero\|dropdown"` |
| **D15** | Contador no menu de Conversas: número simples à direita, cinza, em negrito no item ativo (LiderHub) × pílula `bg-n-slate-4` (hub) | numero · pilula | ★ **numero.** Menos tinta, a coluna de números alinha e o ativo se destaca pelo peso. A pílula ocupa ~20 px e trunca rótulos longos no menu de 200 ("Todas as conver…", "Reuniões da sem…", "sem-documentac…"). | `data-d-contador="numero\|pilula"` |
| **D16** | Largura do painel lateral: 330 (LiderHub) × 420/480 com lead e 320/360 sem lead (hub) | 340 · 420 | ★ **340 fixo**, com e sem lead. A equipe usa PCs de 1366 px. Com o trilho (78) + menu (200) + lista (320) + painel (420), a conversa fica com 348 px e as bolhas quebram a cada 4 palavras. Com 340, ela ganha 80 px. O híbrido (D4) foi desenhado para caber em 340. A largura parar de mudar entre lead e sem lead também tira o "pulo" do layout. **Atenção:** só o Resumo foi desenhado a 340; Docs, Notas, Scripts, Simular, Atividade e Contrato (com o formulário de CEP) foram feitos para 420/480 (`ConversationSidebar.vue:79`): o aceite do PR 5 cobre cada aba. | `data-d-largura="340\|420"` |
| **D17** | "Quem atende": faixa própria no topo do painel (hub, #294) × topo só com a barra de ícones (LiderHub) | linha · faixa | ★ **linha:** o estado vira a linha **Atendente** da seção ATENDIMENTO ("IA atendendo · Assumir" / "Larissa Prado · Devolver à IA"). O cabeçalho da conversa já mostra o chip da IA. Duas faixas iguais repetem informação e custam ~40 px. | `data-d-quematende="linha\|faixa"` |
| **D18** | Etapa no cabeçalho da conversa: seletor "Etapa ⌄" + botão "›" que avança (LiderHub) × etapa ausente do cabeçalho (hub) | com · sem | ★ **com.** É o atalho mais usado do comercial. O "›" **não é clique cego**: ganho pede valor e dispara a cascata, pular Documentos pede motivo, perda pede motivo. Hoje existem os helpers `entraNoGanho` (`stage.js`) e `usePulaDocumentos`, mas essa orquestração se repete no `KanbanBoard`, no `LeadPanelBody`, no `BulkActionsBar` e no `useRamonLeadHotKeys`; e com o painel fechado o cabeçalho não tem o lead (quem chama `leads/ensureForConversation` é o `LeadConversationPanel.vue:36`). Por isso o PR 3 extrai um `useTrocaEtapa` (seção 9) ou o seletor espera o PR 5. Na caixa do escritório (sem lead) o seletor não aparece. | `data-d-avancar="com\|sem"` |
| **D19** | Arrastar no funil: cartão levanta (2° + sombra) e a vaga de origem fica aberta (LiderHub) × fantasma tracejado iris (hub) | levantar · tracejado | ★ **levantar:** clone em `forceFallback` com `rotate(2deg)` + `--rh-shadow-drag` e reflow de 340 ms ao soltar. O tracejado em iris viola "azul só para ação" e o significado fixo das cores. | `data-d-arrasto="levantar\|tracejado"` |
| **D20** | % no cabeçalho da coluna: fatia do total de contatos (LiderHub, "3 · 25%") × conversão da etapa (hub) | conversao · fatia | ★ **conversao.** "25% dos contatos estão aqui" não muda decisão nenhuma. A taxa de passagem da etapa é acionável e o hub já calcula. O ponderado sai do cabeçalho e vai para o rodapé ("Soma ⌄" troca entre Soma e Ponderado). | `data-d-pct="conversao\|fatia"` |
| **D21** | Avatar de iniciais: 12 matizes pastel por hash do nome (LiderHub) × 6 pares fixos em hex do Chatwoot que ignoram o tema | pastel · neutro | ★ **pastel.** O WhatsApp Cloud não entrega foto (decisão de 05/10), então as iniciais **são o rosto** do cliente na lista, no funil e no painel. A cor estável por nome ajuda a reconhecer. Implementar como matiz a 18% (escuro 24%) com texto do matiz escurecido, ou seja, translúcido: vale nos dois temas e cumpre a regra. | `data-d-iniciais="pastel\|neutro"` |
| **D22** | Identidade no topo do painel: centralizada com foto 72 (hub, 05/10, `LeadPanelBody.vue:796-905`) × compacta à esquerda com avatar 40 (LiderHub) | centralizada · compacta | ★ **compacta — decidida pelo Eduardo (06/12):** "à esquerda com foto menor acho que fica melhor, como na lider". Avatar 40 à esquerda, nome 14/600, telefone 13, ficha e ⋯ ghost 28 à direita, "Lead desde…" 12 sem itálico. Ganha ~60 px de altura na 1ª dobra. Vale também para o painel de cliente ADVBOX. A centralizada (iniciais 72) é a de hoje e fica só para comparar. | `data-d-identidade="centralizada\|compacta"` |
| **D23** | Aba do painel que não vale para o lead: some (hub) × fica desabilitada no lugar (LiderHub) | somem · desabilitadas | ★ **desabilitadas — decidida pelo Eduardo (06/12):** a aba que não vale fica apagada no lugar (opacidade .4, `aria-disabled`, tooltip). `somem` é a de hoje e fica só para comparar (`?abas=somem#perdido`). Ordem atual: Resumo · Docs · Scripts · Notas · Simular · Contrato · Atividade. Contrato aparece em toda etapa aberta e no ganho (`LeadPanelBody.vue:561-567`) e Docs sempre que há tese ou conversa (:559): numa conversa aberta nenhuma aba fica apagada. Só muda algo para lead perdido (Contrato): mockup `conversas.html#perdido` (prints `conversas-perdido-*`). | `data-d-abas="somem\|desabilitadas"` |
| **D24** | Menu de Conversas (200) com o painel do lead aberto: fixo (hub hoje) × some (a LiderHub não tem menu de caixas) | fixo · botao · auto | ★ **botao — decidida pelo Eduardo (06/12).** Abre igual a hoje (conversa 502 a 1440) e um ghost 28 `panel-left` ao lado de "Conversas" recolhe o menu: a conversa vai a ~702 e o cabeçalho volta a ter o rótulo de Abrir e o nome inteiro (Macros fica só ícone abaixo de 720, resposta 15). A escolha fica lembrada. O trilho fica sempre. O botão existe em toda tela com o menu de Conversas e o painel aberto (Conversas e IA A/C). Comparação: `d24-fixo.png` · `d24-botao-aberto.png` · `d24-botao-recolhido.png` · `d24-comparacao.png`. | `data-d-menu="fixo\|botao\|auto"` |

---

## 5. Tokens (a lei da fundação)

**Regras de leitura:**
- `--rh-*` é o nome no mockup. No hub, cada token vira uma das três coisas abaixo:
  - **(a)** uma variável `--ramon-*` em `app/javascript/dashboard/assets/scss/_ramon-brand.scss`,
    no formato de canais RGB ("247 247 247"), com par `:root` / `.dark`;
  - **(b)** uma variável existente do core sobrescrita no mesmo arquivo;
  - **(c)** uma constante em `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js`.
- Para os tokens de cor usados com frequência, acrescente **uma** entrada nomeada em
  `theme/colors.js` dentro de `n:` (como já foi feito com `brand`), para não espalhar
  `bg-[rgb(var(--ramon-…))]`: `n-canvas`, `n-sunken`, `n-selected`, `n-ia`, `n-whats`.
- **Nunca** edite `_next-colors.scss` nem as rampas do core: só sobrescreva no
  `_ramon-brand.scss`, que vem depois.
- Valores com alfa (`rgba`) viram classes Tailwind com opacidade (`bg-n-blue-9/10`) ou
  canais + alfa no SCSS.
- Contraste medido (WCAG) e anotado entre colchetes. Todo texto passa de 4,5:1 nas
  camadas em que é usado.

### 5.1 Neutros e camadas

**Cores de hoje (decisão do Eduardo, 06/12):** todas as camadas abaixo são as que o hub já tem,
no claro e no escuro. Não há variante. Onde o v3 do mockup divergia do hub, vale o hub
(lista de diferenças corrigidas no fim desta seção). Cada região usa a mesma camada que usa hoje:
quem implementa **não troca a classe de fundo de nenhum componente** (Sidebar, ChatList,
ConversationBox, ConversationSidebar, IntranetSidebar, AbasIntranet, ReplyBox).

| Papel | Claro | Escuro | Token mockup | No hub |
|---|---|---|---|---|
| Chão de trabalho (área de mensagens, quadro do funil, canvas de automação, tela do Assistente, cabeçalho de página da Intranet) | #FFFFFF | #121212 | `--rh-canvas` | = `--background-color` (já 255 / 18; páginas da Intranet em `bg-n-background`). Se criar `bg-n-canvas`, é só um apelido: o valor não muda |
| Lista de conversas e coluna da conversa (cabeçalho, mensagens) | #FFFFFF | #121212 | `--rh-list` (dentro de `.lista` e `.conversa`, o `--rh-surface` aponta para ele) | `--surface-1` (já 255 / 18: `ChatList.vue:897`, `ConversationBox.vue:101`, `MessagesView.vue:560`) **(mantém)** |
| Superfície (painel do lead e de cliente, painéis laterais) | #FFFFFF | #181818 | `--rh-surface` | `--surface-2` (já 255 / 24: `ConversationSidebar.vue:72`) **(mantém)** |
| Cartão, bolha recebida, item de dado | #FFFFFF | #1C1C1C | `--rh-card` | `--solid-1` / `CARTAO` (já 255 / 28) |
| Trilho (WorldRail) | #FAFAFA | #121212 | `--rh-rail` | `.ramon-rail` / `--ramon-rail` (já 250 / 18) **(mantém)** |
| Menu de Conversas | #FFFFFF | #121212 | `--rh-menu` | `bg-n-background` do `Sidebar.vue:664` **(mantém; não trocar por `.ramon-rail`)**; borda direita `border-n-weak` (já) |
| Menu e abas da Intranet | #FFFFFF | #1C1C1C | `--rh-intranet` | `bg-n-solid-1` (já: `IntranetSidebar.vue:58`, `AbasIntranet.vue:43`) **(mantém)** |
| Caixa de resposta (moldura) | #FFFFFF | #1C1C1C | `--rh-card` | `.reply-box` `bg-n-solid-1` (já) **(mantém)** |
| Coluna do funil | #FAFAFA | #181818 | `--rh-column` | `--ramon-column` (já 250 / 24) |
| Rebaixado (trilho do segmentado, pílula "Hoje", aba ativa do painel, bloco de ícone, chip neutro, barra de gravação) | #EFEFEF | #282828 | `--rh-sunken` | valores de hoje: claro = `--slate-4` (239, a pílula do contador do menu), escuro = `--solid-3` (40) → `bg-n-sunken` |
| Campo (busca, inputs do kit) | rgba(0,0,0,.04) [≈ #F5F5F5 sobre branco] | rgba(0,0,0,.20) [≈ #0E0E0E sobre a lista #121212] | `--rh-field` | `CAMPO` / `Input` / `TextArea`: `bg-n-alpha-black2` **(mantém, é o de hoje)** |
| Selecionado (item ativo do menu, linha selecionada, quadro ativo) | rgba(196,197,198,.22) [≈ #F2F2F2 sobre branco] | rgba(160,160,160,.12) [≈ #232323 sobre a lista #121212] | `--rh-selected` | `bg-n-alpha-2` **(mantém: é o que a conversa ativa e o item ativo do menu usam hoje)** |
| Hover | rgba(0,0,0,.04) | rgba(255,255,255,.05) | `--rh-hover` | hover de hoje: `bg-n-alpha-1` (claro rgba(215,215,215,.22) ≈ #F6F6F6; escuro na linha da lista `bg-n-alpha-3` ≈ #1E1E1E), praticamente iguais ao mockup. **Não sobrescrever `--alpha-2`**: é o selecionado |
| Popover, menu suspenso, janela | #FFFFFF | #222222 | `--rh-pop` | `--solid-2` / `MENU`, `JANELA` |
| Scrim leve (atrás do popup de ligação) | rgba(0,0,0,.08) | rgba(0,0,0,.40) | `--rh-scrim` | novo; modal comum segue `modal-backdrop-*` |

Diferenças corrigidas no mockup (v3 → v4, para bater com o hub): selecionado #E8E8E8 / #2E2E2E →
`bg-n-alpha-2`; campo #FFFFFF / #1C1C1C → `bg-n-alpha-black2`; divisor fraco #F2F2F2 / #222222 →
`--border-weak` (5.2); menu de Conversas #FAFAFA → branco no claro; menu e abas da Intranet
#FAFAFA / #121212 e #FFFFFF / #181818 → `bg-n-solid-1` (branco / #1C1C1C); lista e cabeçalho da
conversa #181818 → #121212 no escuro; cabeçalho de página da Intranet #181818 → #121212 no escuro;
moldura da caixa de resposta #181818 → #1C1C1C no escuro. As variantes `neutro` e `frio` saíram.
> Placeholder `--rh-placeholder` (#767676) sobre o campo de hoje dá 4,2:1 no claro (é o hub
> de hoje; não muda com esta frente).

### 5.2 Bordas

| Papel | Claro | Escuro | Token | No hub |
|---|---|---|---|---|
| Estrutural (coluna, painel, cabeçalho, cartão, campo) | #EBEBEB | #2C2C2C | `--rh-border` | `--border-weak` (sem mudança) |
| Divisor fraco (linhas da lista, rodapé de coluna) | #EBEBEB | #2C2C2C | `--rh-border-subtle` | = `--border-weak`: o hub divide a lista com `border-n-weak` e não tem borda mais fraca (sem token novo) |
| Forte (hover de campo, botão secundário) | #DCDCDC | #3A3A3A | `--rh-border-strong` | `--border-strong` (sem mudança) |

### 5.3 Texto e ícone

| Papel | Claro | Escuro | Token | No hub |
|---|---|---|---|---|
| Primário (nome, valor, corpo) | #111111 [18,9 surface · 16,9 selected] | #EDEDED [16,0 canvas · 13,4 selected] | `--rh-text-1` | `--slate-12` (sem mudança) |
| Secundário (rótulo, prévia, meta forte) | #666666 [5,7 surface · 5,0 sunken · 5,1 selected] | #AAAAAA [8,1 canvas · 6,3 sunken · 6,8 selected] | `--rh-text-2` | `--slate-11` (sem mudança: 102 / 170) |
| Terciário (hora, contador, vazio "Sem valor", título de seção) | #767676 [4,5 surface/canvas branco] | #888888 [5,3 canvas · 5,0 surface] | `--rh-text-3` | `--slate-10` (sem mudança: 118 / 136) |
| Placeholder | #767676 | #888888 | `--rh-placeholder` | = `--slate-10` (`placeholder:text-n-slate-10` do `CAMPO`) |
| Desabilitado (isento de contraste) | #A3A3A3 | #5C5C5C | `--rh-text-disabled` | `n-slate-8` |
| Ícone inativo | #767676 | #888888 | `--rh-icon` | `text-n-slate-10` |
| Ícone ativo | #111111 | #EDEDED | `--rh-icon-strong` | `text-n-slate-12` |

> **Regra de contraste (nova):** `--rh-text-3` **só sobre surface, card ou canvas
> branco**. Sobre `--rh-sunken`, `--rh-selected`, coluna do funil ou campo cinza, usar
> `--rh-text-2` (no mockup: contagem do segmentado `.seg-n`, contagem da coluna `.col-n`,
> "Soma ⌄", hora da linha selecionada, número do passo pendente do stepper). No escuro vale o
> mesmo (#888 dá 4,2 sobre #282828).
> - Contador do menu (`.mi-n`) e títulos de grupo (`.mg`) ficam em `--rh-text-3` sobre o menu
>   branco (4,54:1; no escuro 5,3 sobre #121212 e 4,8 sobre o menu da Intranet #1C1C1C).
> - Rótulo do trilho (`.rail-rot`, "INTERNOS"/"EXTERNOS"): **`--rh-text-2`** (Eduardo, 06/12).
>   Com `--rh-text-3` sobre o trilho #FAFAFA dava 4,35:1; com #666 passa de 4,5:1.
> - **Sem troca de slate-10/11:** as cores de fundo são as de hoje (decisão de 06/12), e o
>   texto 118/102 (escuro 136/170) continua como está.

### 5.4 Destaque, status, etiquetas

| Papel | Claro | Escuro | Token | No hub |
|---|---|---|---|---|
| Destaque (botão primário, foco, badge de passo ativo) | #2563EB [branco 5,2:1] | #2563EB | `--rh-accent` | `n-brand` / `--blue-9` |
| Hover do primário | #1D4ED8 | #3B82F6 | `--rh-accent-hover` | `--blue-10` |
| Texto/ícone azul | #1D4ED8 | #60A5FA [7,4] | `--rh-accent-text` | `--blue-11` |
| Texto sobre destaque | #FFFFFF | #FFFFFF | `--rh-on-accent` | `text-white` |
| Tinta 10% (faixa "valor mudou", chip de motivo selecionado, sugestão em foco) | rgba(37,99,235,.10) | rgba(59,130,246,.16) | `--rh-accent-tint` | `TOM.blue` (`bg-n-blue-9/[0.08]` → `/10`; escuro `/[0.16]`) |
| Tinta 5% (cartão de versão "vai ao ar") | rgba(37,99,235,.05) | rgba(59,130,246,.10) | `--rh-accent-tint-weak` | `bg-n-blue-9/5` |
| Primário desabilitado | `--rh-accent` com opacidade .5 | idem | (sem token) | `disabled:opacity-50`, como o Button atual (vale para o "Enviar" da 6.1.7 e da 6.5.4) |
| Interruptor desligado (trilho do `.switch`) | #8F8F8F [3,23 sobre branco] | #6B6B6B [3,3 sobre #181818] | `--rh-switch-off` | novo; componente de UI, regra de 3:1 |
| Seleção de texto | rgba(37,99,235,.18) | rgba(96,165,250,.30) | `--rh-selection` | `::selection` em `_ramon-brand.scss` |
| Anel de foco / dado citado | 0 0 0 1.5px #2563EB, 0 0 0 4px rgba(37,99,235,.18) | 0 0 0 1.5px #60A5FA, 0 0 0 4px rgba(96,165,250,.25) | `--rh-ring` | constante `ANEL` no kit (`ring-[1.5px] ring-n-brand` + `shadow`) |
| Sucesso / ganho: texto | #0F766E [4,8 sobre a tinta] | #2DD4BF [6,8] | `--rh-success-fg` | **trocar** `TOM.teal`: o `text-n-teal-11` (#008573) sobre `/15` dá 3,9:1 e reprova |
| Sucesso: fundo | rgba(20,184,166,.14) | rgba(20,184,166,.18) | `--rh-success-bg` | `bg-n-teal-9/15` (mantém) |
| Atenção: texto | #92400E [6,3] | #FBBF24 [7,3] | `--rh-warning-fg` | `TOM.amber` texto (hoje #AB6400 = 4,3:1, reprova) |
| Atenção: fundo | rgba(245,158,11,.16) | rgba(245,158,11,.18) | `--rh-warning-bg` | `bg-n-amber-9/15` |
| Perigo: texto | #B4232F [5,6] | #FF8A8F [6,2] | `--rh-danger-fg` | `TOM.ruby` |
| Perigo: fundo | rgba(229,72,77,.12) | rgba(229,72,77,.18) | `--rh-danger-bg` | `bg-n-ruby-9/10` |
| Chip neutro | fundo `--rh-sunken`, texto `--rh-text-2` [5,0] | idem [6,3] | `--rh-chip-bg` / `--rh-chip-fg` | `CHIP` + `TOM.slate` |
| Selo do WhatsApp (canal) | #25D366 | #25D366 | `--rh-whats` | novo `--ramon-whats` → `n-whats` |
| Não lidas: fundo | rgba(0,168,132,.16) | rgba(0,168,132,.16) | `--rh-unread-bg` | `--ramon-nao-lida` (mantém) |
| Não lidas: número | #006B57 [5,4] | #25D366 [7,2] | `--rh-unread-fg` | `--ramon-nao-lida-texto`: claro **#008069 → #006B57** |

**Etiquetas (tags) e qualquer cor vinda do banco** (`labels.color`, `lead_stages.color`), com a variável `--c`:
- fundo: `color-mix(in srgb, var(--c) 12%, transparent)` (escuro 20%);
- bolinha: `var(--c)` pura, 6 px;
- texto: `color-mix(in srgb, var(--c) 50%, black)` (escuro: `55%, white`). Medido sobre
  branco, #FAFAFA e o selecionado (≈ #F2F2F2) nas cores da paleta abaixo (o 62% só passava no
  branco; a 50%, Proposta (âmbar) dá 5,9 sobre o selecionado e 6,2 sobre #FAFAFA).
- A `.ramon-stage-pill` atual (texto 70% + preto) reprova no âmbar: ajustar para essa regra.
- Raio 6, altura 20, padding 0 6, gap 5, texto 12/500.

### 5.5 Etapas do funil (bolinha; os valores vão no banco)

> **Decididas pelo Eduardo em 07/12: Desenho 2** da proposta
> `C:\Users\dudsl\RAdvogados\comercial\docs\2026-12-06-proposta-etapas-funil.md`
> (leia inteira antes de mexer em etapa). A etapa mostra o **estado da venda**:
> - **quem atende** (IA, SDR, Closer) é o **responsável** do lead (`sdr_id` / `closer_id`, avatar no
>   cartão e coluna "Responsável" da Lista), não coluna;
> - a **reunião é compromisso** (tarefa `meeting`, com lembretes e agenda), não etapa: aparece como
>   próximo passo no cartão (6.3) e, depois de registrada, como sinal;
> - o **Closer** chamado para documentos ou senha do gov.br entra por **atribuição**: antes da
>   assinatura o lead fica em Assinatura; depois, em Documentos.
>
> A troca no hub é em 3 passos (seção 9, E1–E3). Os nomes, a ordem e as cores **vivem no banco da
> VPS** (`lead_stages`, Configuração do Funil): confira antes; a paleta abaixo é aplicada pela tela
> no passo 1 e não muda código. No código, **nunca** achar etapa pelo nome: usar o label
> (`lead_stages.label`, fixo quando a etapa é renomeada) ou `is_won` / `is_lost`. Até o passo 3, as
> duas etapas de reunião continuam no banco: a interface não pode supor 9 colunas.

| Ordem | Etapa | Tipo | Cor (claro = escuro) | Token | Label no hub |
|---|---|---|---|---|---|
| 1 | Novo | aberta | #737373 | `--rh-stage-novo` | `fase-novo` |
| 2 | Qualificação | aberta | #0EA5E9 | `--rh-stage-qualificacao` | `fase-qualificacao` |
| 3 | Proposta | aberta (a Negociação de hoje, renomeada no passo 1) | #F59E0B | `--rh-stage-proposta` | `fase-negociacao` (o label fica) |
| 4 | Assinatura | aberta (nova, passo 2) | #8B5CF6 | `--rh-stage-assinatura` | novo (ex.: `fase-assinatura`; o PR propõe) |
| 5 | Última chance | aberta | #F97316 | `--rh-stage-ultima-chance` | `fase-ultima-chance` |
| 6 | Fechado | ganho (tese sem Documentos) | #14B8A6 | `--rh-stage-fechado` | `fase-fechado` |
| 7 | Documentos | ganho | #D946EF | `--rh-stage-documentos` | `fase-documentos` |
| 8 | Jurídico | ganho (só a contagem) | #0F766E | `--rh-stage-juridico` | `fase-juridico` |
| 9 | Perdido | perda (só a contagem) | #E5484D | `--rh-stage-perdido` | (perda única) |

Saem, no passo 3, Reunião agendada (#6366F1) e Reunião realizada (#8B5CF6, cor que passa para a
Assinatura). Os tokens `--rh-stage-reuniao-agendada`, `--rh-stage-reuniao-realizada` e
`--rh-stage-negociacao` saíram do `tokens.css` do mockup. D5 = emoji: 💬 Proposta, ✍️ Assinatura (4.1).

### 5.6 Bolhas, IA, ligação

| Papel | Claro | Escuro | Token | No hub |
|---|---|---|---|---|
| Bolha enviada (D1 = verde) | #D9FDD3 [texto 17,0] | #005C4B [texto 6,8] | `--rh-bubble-out` | `--ramon-enviada` (mantém) |
| Bolha enviada (D1 = azul) | rgba(37,99,235,.10) | rgba(59,130,246,.22) | `--rh-bubble-out` (alternativa) | — |
| Texto da enviada | #111111 | #EDEDED | `--rh-bubble-out-text` | `text-n-slate-12` |
| Bolha recebida (D9 = branca) | #FFFFFF | #222222 | `--rh-bubble-in` | novo `--ramon-recebida` (hoje `bg-n-slate-4`) |
| Borda da recebida | #E8E8E8 | #2C2C2C | `--rh-bubble-in-border` | novo `--ramon-recebida-borda` |
| Bolha recebida (D9 = cinza) | #EFEFEF, sem borda | #2C2C2C, sem borda | (alternativa) | `bg-n-slate-4` |
| Nota privada | rgba(245,158,11,.15) | rgba(245,158,11,.18) | `--rh-bubble-note` | `bg-n-amber-9/15` (mantém) + rótulo `--rh-warning-fg`; autor em Geist mesmo com D11 = mono |
| Erro de envio | `--rh-danger-bg` | idem | `--rh-bubble-error` | `bg-n-ruby-4` → tinta |
| Recibo lido ✓✓ | #0284C7 [4,1 sobre branco; o #0EA5E9 dava 2,6 e só a cor separava entregue de lido] | #53BDEB | `--rh-read` | `MessageMeta` |
| Pontos do "digitando" (sobre a bolha enviada) | #00A884 | #25D366 | `--rh-typing-dot` | novo |
| Flash "valor mudou" | rgba(37,99,235,.10) | rgba(59,130,246,.18) | `--rh-flash` | classe `.ramon-flash` (seção 7) |
| IA: identidade (D8 = petróleo) | #0B5560 | #0E6B73 | `--rh-ia` | novo `--ramon-ia` → `n-ia` |
| IA: desenho do robô | #5EEAD4 [5,7 sobre `--rh-ia`] | #5EEAD4 | `--rh-ia-glyph` | — |
| IA: check do rastro | #4D7C6F | #7FB3A6 | `--rh-ia-check` | — |
| D8 = violeta / azul | #6D28D9 / #1D4ED8 | #7C3AED / #2563EB | `--rh-ia` (alternativas) | — |
| Degradê do título do Assistente | linear-gradient(90deg,#111111 0%,#1E3A8A 22%,#2563EB 55%,#1D4ED8 100%) | linear-gradient(90deg,#EDEDED 0%,#93C5FD 45%,#60A5FA 100%) | `--rh-grad-titulo` | classe local da página (só se o Assistente existir) |
| Ligação: atender | #15803D [branco 5,0] | #15803D | `--rh-call-accept` | tokens de chamada do upstream (#14745), sobrescritos no `_ramon-brand.scss` |
| Ligação: recusar (fundo/texto) | rgba(220,38,38,.12) / #B42318 [5,5] | rgba(229,72,77,.18) / #FF8A8F | `--rh-call-decline-bg` / `--rh-call-decline-fg` | idem |
| Pílula em chamada | #101118 | #2A2A30 + borda rgba(255,255,255,.08) | `--rh-callbar` | idem (no escuro a pílula preta sumiria: camada mais clara) |
| Botão da pílula | #272731 | #3A3A42 | `--rh-callbar-btn` | idem |
| Texto secundário da pílula | #A1A1AA [7,4] | #A1A1AA [5,6] | `--rh-callbar-text-2` | idem |
| Desligar | #DC2626 [branco 4,8] | #DC2626 | `--rh-call-end` | idem |
| Onda de áudio | #34D399 | #34D399 | `--rh-call-wave` | idem |
| Halo de "tocando" | rgba(37,211,102,.25) | rgba(37,211,102,.30) | `--rh-call-halo` | idem |

**Avatares de iniciais (D21 = pastel).** Hash estável do nome → um de 12 matizes:
rosa #EC4899, âmbar #F59E0B, céu #0EA5E9, teal #14B8A6, índigo #6366F1, laranja #F97316,
violeta #8B5CF6, esmeralda #10B981, ciano #06B6D4, vermelho-laranja #EA580C, azul #3B82F6,
fúcsia #D946EF.
- Fundo: `color-mix(in srgb, var(--c) 18%, white)` (escuro: `24%` sobre `#1C1C1C`).
- Texto 600: `color-mix(in srgb, var(--c) 55%, black)` (escuro: `55%, white`).
- Tokens: `--rh-avatar-hues` (a lista) e `--rh-avatar-neutro` (#EFEFEF / #2E2E2E com
  texto `--rh-text-2`, para D21 = neutro).
- No hub: helper `R/helpers/corDoNome.js` + classe no kit. Não editar os pares fixos
  do `Avatar.vue`; passar a cor por prop/slot ou usar um `AvatarIniciais.vue` ramon.

### 5.7 Tipografia

`--rh-font-sans: "Geist", "Inter", ui-sans-serif, system-ui, sans-serif` ·
`--rh-font-mono: "Geist Mono", ui-monospace, Consolas, monospace`.
No hub: `tailwind.config.js:41-56` (já) + URL variável no `_ramon-brand.scss:10`
(`family=Geist:wght@100..900&family=Geist+Mono:wght@100..900`).

| Token | Tamanho / entrelinha | Pesos | Uso | Constante do kit |
|---|---|---|---|---|
| `--rh-fs-11` | 11 / 16, caixa alta, `--rh-tracking-caps` .06em | 600 | Título de seção (ATENDIMENTO, CASO, QUANDO/SE/ENTÃO), sobrescrito | `SOBRESCRITO` (troca `text-[10.5px]` por 11) |
| `--rh-fs-12` | 12 / 16 | 400 · 500 | Hora, meta, chip, subtítulo de cartão, evento da IA, contador | `TEXTO_META` |
| `--rh-fs-13` | 13 / 20 | 400 · 500 · 600 | Prévia, item de menu, rótulo e valor do painel, botões, nome no cartão do funil | `TEXTO_UI` |
| `--rh-fs-14` | 14 / 20 (UI) · 14 / 22 (corpo da bolha) | 400 · 500 · 600 | Nome na lista e no cabeçalho, corpo de mensagem, título de cartão, valor de dado anotado (14/600) | `TEXTO_NOME`, `TEXTO_CORPO` |
| `--rh-fs-16` | 16 / 24 | 600 | Título de página e de painel ("Funil", "Assistente", "Intranet" no menu) | `TEXTO_TITULO` |
| `--rh-fs-24` | 24 / 32, `--rh-tracking-24` −0,01em | 600 | Nome no popup de ligação, título "Aprender com feedback" | `TEXTO_DESTAQUE` |
| `--rh-fs-32` | 32 / 40, `--rh-tracking-display` −0,02em | 600 | Título da tela inicial do Assistente | local |

- **Formato no mockup:** os `--rh-fs-*` são o pedaço "tamanho/entrelinha" do atalho
  `font` (`--rh-fs-12: 12px/16px`); uso: `font: var(--rh-fw-medium) var(--rh-fs-13) var(--rh-font-sans)`.
  O corpo da bolha usa `--rh-fs-14-corpo` (14px/22px). No hub viram as constantes do kit.
- Exceções de 10 px (marcas minúsculas, não texto corrido): monograma do time, contador da
  aba do painel e rótulo "INTERNOS/EXTERNOS" do trilho (10/600 caps `--rh-text-3`).

- Pesos: `--rh-fw-regular` 400, `--rh-fw-medium` 500, `--rh-fw-semibold` 600. O 700 não
  é usado nestas telas.
- Números (D11 = mono ★): `--rh-num-font` = Geist Mono em horas, contadores, valores e
  identificadores, sempre com `--rh-num` = `tabular-nums`. Só o número vai em mono: o texto ao
  redor fica em Geist (`em chamada · <span class="num">00:32</span>`; "Sem valor" em Geist).
  Com D11 = tabular, `--rh-num-font` = Geist.
- Nome do painel (15/600 na LiderHub) fica em **14/600**: a escala não ganha um degrau
  por causa de um elemento.

### 5.8 Espaço, raios, sombras

**Espaço (grade de 4):** `--rh-sp-1` 4 · `--rh-sp-1-5` 6 · `--rh-sp-2` 8 · `--rh-sp-3` 12 ·
`--rh-sp-4` 16 · `--rh-sp-5` 20 · `--rh-sp-6` 24 · `--rh-sp-8` 32.
- 6 só para ícone→texto dentro de chip ou botão.
- 12 para padding de linha da lista, cartão do funil, cabeçalho e lateral do painel.
- 20 só em bolha de duas linhas e em janela.
- Atualizar a regra "Espaço" de `regras-de-design.md`: a escala passa a ser
  4·6·8·12·16·20·24·32, com esses usos restritos.

| Raio | Valor | Uso | Tailwind |
|---|---|---|---|
| `--rh-radius-xs` | 6 | chip de etapa/etiqueta, aba ativa do painel, bloco interno pequeno | `rounded-md` |
| `--rh-radius-sm` | 8 | botão, campo, item de menu, segmentado, botão "+", enviar | `rounded-lg` |
| `--rh-radius-md` | 10 | avatar quadrado de 36–40, bloco de ícone de 40, bloco interno do cartão de processo | `rounded-[10px]` → constante `RAIO_MEDIO` |
| `--rh-radius-lg` | 12 | cartão, coluna, nó, cartão no fio, popover | `rounded-xl` |
| `--rh-radius-xl` | 16 | composer do Assistente, popup de ligação, cartões grandes | `rounded-2xl` |
| `--rh-radius-bubble` | 20 | bolhas (D10 = lider) | `rounded-[20px]` → `RAIO_BOLHA` |
| `--rh-radius-pill` | 9999 | "Hoje", status, badge, sugestões, pílula de chamada, avatar redondo | `rounded-full` |

| Sombra | Claro | Escuro | Uso |
|---|---|---|---|
| `--rh-shadow-xs` | 0 1px 2px rgba(16,24,40,.05) | none (borda faz o papel) | cartão, bolha, segmento ativo |
| `--rh-shadow-pop` | 0 8px 24px rgba(16,24,40,.10), 0 0 0 1px rgba(0,0,0,.04) | 0 8px 24px rgba(0,0,0,.50), 0 0 0 1px rgba(255,255,255,.06) | popover, menu, cartão-resultado |
| `--rh-shadow-float` | 0 16px 40px rgba(16,24,40,.14) | 0 16px 40px rgba(0,0,0,.60), 0 0 0 1px rgba(255,255,255,.08) | popup de ligação, pílula em chamada |
| `--rh-shadow-drag` | 0 12px 28px -6px rgba(15,23,42,.18), 0 4px 10px -4px rgba(15,23,42,.10) | 0 12px 28px -6px rgba(0,0,0,.60) | cartão arrastado |
| `--rh-shadow-composer` | 0 2px 8px rgba(16,24,40,.04) | none | composer do Assistente |

No hub: `.ramon-drag-lift` e `.ramon-flash` em `_ramon-brand.scss`. As outras via
`shadow-[…]` dentro de constantes do kit, nunca soltas no template.

### 5.9 Tamanhos

| Token | Valor | Uso |
|---|---|---|
| `--rh-avatar-lista` | 40 | cartão da lista |
| `--rh-avatar-cabecalho` | 36 | cabeçalho da conversa |
| `--rh-avatar-painel` | 40 | identidade do painel |
| `--rh-avatar-bolha` | 28 | ao lado da bolha (último do grupo) |
| `--rh-avatar-cartao` | 24 | cartão do funil |
| `--rh-avatar-resp` | 20 | responsável (lista, funil, linha Atendente) |
| `--rh-avatar-evento` | 16 | ícone do rastro da IA / ADVBOX |
| `--rh-avatar-ligacao` | 56 | popup de ligação (+ halo de 4) |
| `--rh-selo` / `--rh-selo-bolha` | 16 (cabeçalho e lista) / 12 (bolha) | selo do WhatsApp (círculo `--rh-whats` com telefone branco, sem o logo da marca) com anel de 2 px da cor do fundo (`--rh-surface`; na linha selecionada, `--rh-selected` pintado sobre `--rh-surface`, porque o selecionado é translúcido; `--rh-canvas` na bolha) |
| `--rh-row-lista` | 88 | linha da lista de conversas (fixa) |
| `--rh-row-dado` | 32 | linha chave–valor do painel |
| `--rh-row-acao` | 28 | linha de evento/ação da IA, item de dropdown compacto |
| `--rh-row-menu` | 32 | item do menu de Conversas (`h-8`, já) |
| `--rh-bar-cabecalho` | 48 | cabeçalho da conversa **e** barra de ícones do painel (alinhadas) |
| `--rh-bar-compacta` | 44 | barra superior do Assistente, cabeçalho de coluna do funil |
| `--rh-bar-pagina` | 52 | cabeçalho de página (Funil, Automações) |
| `--rh-ctl-xs` | 28 | chips de status, botões do cartão de confirmação, ações do painel |
| `--rh-ctl-sm` | 32 | botões do cabeçalho, seletor de etapa, abas de ícone, segmentado |
| `--rh-ctl-md` | 34 | busca e botão "+" da lista |
| `--rh-ctl-lg` | 40 | ETAPA/VALOR grandes (D4), botões do popup de ligação, enviar do Assistente (36 dentro do composer) |
| `--rh-icon-sm` / `--rh-icon-md` / `--rh-icon-tile` | 14 / 16 / 40 | ícones Lucide, **traço 1,75** (`stroke-width` via CSS no ícone). `--rh-icon` é a **cor** do ícone (5.3), não tamanho |
| `--rh-col-trilho` | 78 | trilho WorldRail (`w-[78px]`, já) |
| `--rh-col-menu` | 200 | menu de Conversas (`Sidebar.vue:664`, já) e menu da Intranet |
| `--rh-col-lista` | 320 | lista (`ChatList.vue:900`: hoje 340 / 2xl 412 → 320 / 2xl 380) |
| `--rh-col-painel` | 340 (D16) | painel do lead e de cliente (`ConversationSidebar.vue:72-81`) |
| `--rh-col-kanban` | 280 | coluna do funil (hoje `w-72` = 288) |
| `--rh-bubble-max` / `--rh-bubble-max-px` | 65% / 560 | largura da bolha (o menor dos dois) |
| `--rh-fio-max` | 760 | largura máxima do conteúdo da conversa em telas largas (centrado) |

**Tokens auxiliares do mockup** (existem no `tokens.css`; não mudam valor nenhum acima):

| Token | Claro | Escuro | Para quê |
|---|---|---|---|
| `--rh-num-font` | `--rh-font-mono` | idem | fonte dos números (D11 `tabular` troca para `--rh-font-sans`) |
| `--rh-tag-bg-pct` / `--rh-tag-fg-pct` / `--rh-tag-fg-to` | 12% / 50% / black | 20% / 55% / white | a regra de etiqueta da 5.4 em variáveis (`color-mix` com `--c` por elemento) |
| `--rh-avatar-bg-pct` / `--rh-avatar-bg-mix` / `--rh-avatar-fg-mix` | 18% / white / black | 24% / #1C1C1C / white | a regra do avatar de iniciais da 5.6 |
| `--rh-callbar-text-1` | #FFFFFF | #FFFFFF | nome e ícones sobre a pílula de chamada |
| `--rh-callbar-border` | transparent | rgba(255,255,255,.08) | borda da pílula de chamada |
| `--rh-chip-bg` / `--rh-chip-fg` | `--rh-sunken` / `--rh-text-2` | idem | apelidos do chip neutro |
| `--rh-bubble-error` | `--rh-danger-bg` | idem | apelido da bolha com erro |
| `--rh-fs-14-corpo` / `--rh-tracking-24` | 14px/22px / −0,01em | idem | corpo da bolha / título 24 |

### 5.10 Movimento

| Token | Valor | Uso |
|---|---|---|
| `--rh-dur-instant` | 0 ms | contadores, badges, rótulo de etapa, ícone de status, somas |
| `--rh-dur-exit` | 100 ms | saídas (só opacidade) |
| `--rh-dur-xs` | 100 ms | crossfade de painel/conversa, popover, pílula de chamada |
| `--rh-dur-sm` | 160 ms | nó, cartão ou chip entrando (fade + 8 px) |
| `--rh-dur-md` | 220 ms | valor novo em campo, item lateral |
| `--rh-dur-flash` | 360 ms | faixa "valor mudou": segura 120, esmaece 240 |
| `--rh-dur-layout` | 340 ms | reflow FLIP (lista, coluna do funil) |
| `--rh-dur-float` | 400 ms | popup de ligação |
| `--rh-stagger` | 70 ms | cascata de chips/linhas (150 para blocos grandes) |
| `--rh-spin` | 650 ms | spinner, linear, infinito |
| `--rh-ease-out` | cubic-bezier(.2,.7,.3,1) | entradas |
| `--rh-ease-layout` | cubic-bezier(.55,.05,.35,1) | reflow |
| `--rh-ease-exit` | cubic-bezier(.4,0,1,1) | saídas |

`prefers-reduced-motion: reduce` → `--rh-dur-sm/md/layout/float` e `--rh-stagger` = 0;
sem inclinação no arraste; pontos do "digitando" e halo parados; spinner a 1,5 s;
`scroll-behavior: auto`. Cor de flash e anel continuam (são cor, não movimento).

---

## 6. Especificação tela a tela

**Convenções:**
- `D/` = `app/javascript/dashboard/`; `R/` = `D/routes/dashboard/ramon/`.
- Linhas de arquivo vêm dos relatórios `hub-*.md` (HEAD 095ed91). Confira antes de editar.
- "Ponto de extensão" = onde mexer com menor diff.
- Toda string nova vai em i18n (`RAMON.*`).
- Número descrito como "tabular" = `--rh-num-font` + `tabular-nums`. Com D11 = mono (★),
  isso é Geist Mono só no número; o texto em volta fica em Geist.

### 6.0 Casca comum e peças compartilhadas (valem em todas as telas)

Mockup: `base.css` (blocos "PEÇAS DE TELA COMPARTILHADAS" e, no fim, "PEÇAS QUE SE REPETIAM
NAS PÁGINAS": painel do lead, esqueleto com pulso `.esq-pulso`, item de menu destrutivo,
`.chip-perigo`, tabela densa `.tabela`) + qualquer tela.
Se uma peça aparece em duas telas, é **a mesma** peça, com as mesmas medidas.
Correções da fundação no v6 (valem no aceite de toda tela): no evento do fio (`.evento`), o
avatar de pessoa é **redondo** e o da IA/integração quadrado (D7; o mockup forçava raio 4 em
todos); o texto de erro e de aviso de um nó (`.no-erro`, `.no-aviso`) mantém a cor
`--rh-danger-fg` / `--rh-warning-fg` também dentro do corpo do nó.

1. **Trilho (WorldRail), 78**, `--rh-rail` (#FAFAFA / #121212, como hoje). Só a pele muda: logo, rótulo "INTERNOS"
   (Conversas, Intranet), "EXTERNOS" (AdvBox, Google Agenda, Google Drive), "+" Gerenciar
   atalhos, perfil embaixo. Item ativo = fundo `--rh-selected` + ícone `--rh-icon-strong`
   (hoje é texto iris/azul: aba ativa não é ação). Rótulo 10/600 caps **`--rh-text-2`**
   (hoje 9 px `slate-9`, que reprova contraste; o `--rh-text-3` dava 4,35:1 sobre o #FAFAFA;
   decidido em 06/12). O
   logo continua o PNG do hub (o mockup desenha um bloco "RA" só porque não usa imagem).
   Sino acima do perfil (item 4).
2. **Menu de Conversas, 200**: 6.1.1. Aparece em Conversas, Ligação e IA (A e C).
3. **Menu da Intranet, 200**, `--rh-intranet` (= `bg-n-solid-1` de hoje: branco / #1C1C1C),
   **com borda direita 1 px `--rh-border`** (`border-n-weak`, já existe). O menu de Conversas
   (`--rh-menu`, `bg-n-background` de hoje) também tem essa borda. Título
   "Intranet" 16/600 (padding 6 16 4). Grupos reais do `navIntranet.js`, recolhíveis, com
   a pele do 6.1.1: **Operação** (Hoje, Funil, Agenda, Clientes) · **Gestão** (Marketing,
   Resultados, Atendimento, Painel dos agentes, Configurações) · **Inteligência** (Visão
   geral, Como atende, Teses, Assistentes, Automações, Testar, Histórico). Aparece em
   Funil, Automações e IA (B e D).
4. **Abas da página (`AbasIntranet`)**: faixa `.cab-comp` de **44** no topo da área, fundo
   `--rh-intranet` (= `bg-n-solid-1` de hoje), borda inferior `--rh-border`. Aba 13/500 `--rh-text-2`, padding 0 10;
   ativa 13/600 `--rh-text-1` com sublinhado **2 px `--rh-text-1`** (hoje `border-n-blue-9`:
   aba ativa não é ação, e assim não se confunde com as pílulas de quadro).
   Abas do Funil: "Funil · Radar de prescrição · Pós-venda". Assistentes: "Assistentes ·
   Regras gerais · Skills · Ações da IA · Caixas" (+ "Avaliações", só referência, 6.5.2).
   **A `AbasIntranet` fica sem sino** (ele vai para o trilho, abaixo).

   **Sino no trilho (pergunta 10, decidida pelo Eduardo em 07/12; desenhado em todas as telas).** A
   alternativa reprovada "faixa no topo" fica desenhada só como registro em Conversas
   (`conversas.html#sino-faixa` / `#sino-faixa-aberto`, comparação em `p10-comparacao.png`). Ela
   é a faixa de 40 de hoje (`Dashboard.vue:178-185`) estendida a Conversas: começa depois do
   trilho e do menu (no hub o Sidebar fica fora do `<main>`; com o menu recolhido ela encosta no
   trilho), fundo `--rh-list`, borda inferior, só o sino à direita (botão 32, contador vermelho
   com anel), nenhum sino no trilho; o painel de 360 abre embaixo do sino, encostado à direita
   (`top-full right-0`, como hoje). Custa 40 de altura em toda tela e fica quase vazia. (Reprovada: não implementar.)

   Vale o trilho. Hoje o sino fica numa faixa de 40 sobre todas as telas
   (`Dashboard.vue:178-185`); com a ★, essa faixa sai. O
   `SinoNotificacoes.vue` muda de lugar para o WorldRail, logo acima do avatar do perfil:
   - botão 40×40, raio 10 (`--rh-radius-md`), `margin-top: auto`, 4 até o perfil; ícone
     `bell` 18 `--rh-icon`; hover `--rh-hover`; com o painel aberto, fundo `--rh-selected` e
     ícone `--rh-icon-strong`;
   - contador (o do `SinoNotificacoes.vue` de hoje): pílula de 16 de altura, mín. 16 de
     largura, padding 0 4, a 4 do topo e 23 da esquerda dentro do botão, fundo `--rh-badge-bg`
     (#DC2626, igual nos dois temas: 4,83:1 com branco a 10 px), texto `--rh-badge-fg` 10/600
     em `--rh-num-font`, anel de 2 px em `--rh-rail`, "99+" acima de 99, escondido no zero.
     É a única pílula de cor cheia da casca, de propósito (ver de relance). **Pendente (seção
     10):** vermelho cheio (★, como hoje) × o selo verde translúcido da D12;
   - `aria-label` "Notificações: N não lidas", `aria-haspopup="dialog"`, `aria-expanded`;
   - tokens novos `--rh-badge-bg` / `--rh-badge-fg` (`tokens.css`).

   **4b. Painel do sino** (mockup `conversas.html#notificacoes`, prints
   `notificacoes-claro.png` / `-escuro.png`; amostra estática no catálogo, seção Popover):
   - popover de 360 (hoje `w-[22rem]`) à **direita do trilho**, ancorado embaixo (left = 78 +
     8, bottom 12, altura máx. 100vh − 24), `--rh-pop` + `--rh-shadow-pop`; hoje abre abaixo
     (`top-full right-0`). Mesmos dados e ações do `SinoNotificacoes.vue` (título, corpo,
     quando, destino, PATCH por id, `readAll`, "Ver todas →" para `inbox_view`);
   - cabeçalho de 48: "Notificações" 14/600 + "N não lidas" 12 `--rh-text-3` + link "Marcar
     todas como lidas" (azul: é ação; desabilitado sem não lidas);
   - grupos "Hoje" / "Ontem" 11/600 caps `--rh-text-3` (pelo `last_activity_at`);
   - item: padding 10 12, raio 8, gap 12, hover `--rh-hover`. À esquerda, um visual de 32:
     avatar da pessoa quando vem de alguém (menção; segue D7 e D21), avatar quadrado da IA em
     `--rh-ia` quando vem da IA (D8), senão ícone de 32 com raio 8 e fundo translúcido pelo
     tipo (neutro `--rh-sunken` = atribuição `user-round-plus`; `--rh-warning-*` = lead
     parado/SLA `hourglass`; `--rh-danger-*` = perícia/prazo `calendar-clock`;
     `--rh-success-*` = contrato assinado/pasta pronta `file-check`). O hub mapeia
     `primary_actor_type` / `notification_type` para esse visual;
   - título 13/18 em até 2 linhas (não lida `--rh-text-1` com nomes 600; lida `--rh-text-2`
     com nomes 500); meta 12 `--rh-text-3` em 1 linha (ex.: "Espera sua aprovação antes de
     enviar"); hora 11 `--rh-num-font`; ponto de não lida de 8 em `--rh-unread-fg` (segue a
     D12; hoje é `bg-n-blue-9`, que fere "azul só para ação");
   - rodapé de 44 com "Ver todas →". O toast de 6 s continua, agora perto do trilho.
   - **Não desenhado:** painel vazio ("Nenhuma notificação", `RAMON.SINO.VAZIO`) e o toast.

   **Aceite do sino contra os prints** (todos os prints do mapa + `notificacoes-*.png`):
   - [ ] Sino 40 com raio 10 logo acima do perfil, em Conversas, Funil, Automações, Ligação e
         IA; nenhum sino na `AbasIntranet` nem faixa de 40 no topo.
   - [ ] Contador vermelho cheio "4" com anel na cor do trilho, mono 10/600.
   - [ ] Painel de 360 à direita do trilho, preso embaixo; Hoje/Ontem; 6 tipos com o visual
         certo (avatar de pessoa, IA quadrada em petróleo, ícones neutro/âmbar/vermelho/verde
         translúcidos); não lidas com ponto verde e título em `--rh-text-1`; "Marcar todas
         como lidas" e "Ver todas →".
5. **Cabeçalho da conversa**: 6.1.4, com a **regra de recolhimento** (vale em toda tela
   que mostra conversa).
6. **Caixa de resposta**: 6.1.7.
7. **Cartão de processo (`CartaoProcesso`)**: 6.5.1; o mesmo no fio e no painel de
   cliente ADVBOX.
8. **Faixa de quadros salvos, 44**: 6.3 item 2; a mesma no Funil e no Funil com o
   Assistente aberto.
9. **Larguras a 1440** (para conferir prints): trilho 78 + menu 200 + lista 320 + painel 340
   ⇒ conversa **502**; com o painel fechado ⇒ **842**; com D16 = 420 ⇒ **422**; com o menu
   recolhido (D24 = botão, ★) ⇒ **~702**. Em 1366 (PCs da equipe), 428
   e 768. Funil/Automações: trilho + menu ⇒ área de **1162**.

### 6.1 Conversas: caixa Comercial (`#conversas-comercial`)

> **Mockup:** `conversas.html#comercial`. **Prints:** `conversas-comercial-claro.png`,
> `conversas-comercial-escuro.png`, `conversas-comercial-painel-fechado.png` (`?lateral=fechado&vista=abertas`),
> `conversas-alternativas-claro.png` (`?bolha=azul&forma=whatsapp&recebida=cinza&avatar=lider&etapa=tinta&naolida=azul&selecionada=filete&status=dropdown&contador=pilula&painel=linhas&quematende=faixa&avancar=sem&ia=violeta&numeros=tabular&iniciais=neutro&identidade=centralizada&abas=desabilitadas`),
> `conversas-alternativas-escuro.png` (`?tema=dark&painel=grande&largura=420&etapa=emoji&fonte=inter&bolha=azul`),
> `conversas-menu-botao.png` (`?menu=botao&recolhido=1`, D24 ★ recolhido), `conversas-menu-auto.png`
> (`?menu=auto`; o `conversas-comercial-claro.png` é a D24 ★ ao abrir, com o botão `panel-left`), `conversas-status-sem-numero.png`
> (`?status=chips-sem-numero`). D24 (decidida = botão), comparação: `d24-fixo.png`,
> `d24-botao-aberto.png`, `d24-botao-recolhido.png` e `d24-comparacao.png`.

**Layout (1440 px no mockup):**

| Trilho | Menu de Conversas | Lista | Conversa | Painel do lead |
|---|---|---|---|---|
| 78 | 200 | 320 | flexível | 340 |
| `--rh-rail` | `--rh-menu` | `--rh-list` | `--rh-list` (cabeçalho) + `--rh-canvas` (mensagens), os dois = `--surface-1` | `--rh-surface` |

Claro: trilho #FAFAFA, o resto branco. Escuro: trilho, menu, lista e conversa #121212, painel
#181818. São as camadas de hoje (`Sidebar.vue` `bg-n-background`, `ChatList` e `ConversationBox`
`bg-n-surface-1`, `ConversationSidebar` `bg-n-surface-2`): nenhuma muda.

- Divisória entre menu e lista: borda 1 px `--rh-border` no menu (a que o `Sidebar.vue` já tem).
- Menu de Conversas com o painel do lead aberto: D24 = botão (decidida). Abre como hoje; o ghost 28
  `panel-left` ao lado do título "Conversas" recolhe e reabre o menu (estado lembrado por
  usuário). Recolhido, a conversa fica com ~702 a 1440.
- Lista ↔ conversa ↔ painel: 1 px `--rh-border`.
- Cabeçalho da conversa e barra do painel com 48 px **na mesma linha de base**. A
  LiderHub tem um degrau de 4 px; não copiar.

#### 6.1.1 Menu de Conversas (pele do item; estrutura igual)

- **Item** (`SidebarGroupLeaf.vue`): altura 32, raio 8, recuo 8 dos dois lados, padding 0 8.
  - Ícone Lucide 16 em `--rh-icon`, gap 8, rótulo 13/500 `--rh-text-2`.
  - Contador à direita (D15 = número): 12/500 `--rh-num-font` `--rh-text-3` (4,54:1 sobre o
    menu branco). Zeros aparecem.
- **Estados:**
  - hover: `--rh-hover` (tira o degradê `via-n-slate-3/70`);
  - ativo: `--rh-selected`, rótulo e ícone `--rh-text-1`, contador `--rh-text-1` 600;
  - foco de teclado: `--rh-ring`.
- **Títulos de grupo** ("Pastas", "Times", "Canais", "Etiquetas"): 12/500
  `--rh-text-3`, caixa normal, chevron 12 logo após o texto (gira para "›" quando
  recolhido), recolhível. 16 px de respiro acima. Tira a "linha de árvore" (`TREE_CONNECTOR`).
- **Times:** monograma 10/600 `--rh-text-3` no lugar do ícone: **R** Recepção, **Co**
  Controladoria, **A** Advogados, **Cm** Comercial (as duas com "C" ganham 2 letras
  diferentes; com "Co" nas duas ficariam iguais).
- **Canais:** ícone `message-circle` (Comercial, Escritório), `instagram` (Instagram),
  `users` (Equipe).
- **Etiquetas:** bolinha 6 px na cor da etiqueta (hoje quadradinho de 8); nome como está no
  Chatwoot (slug: "acompanhar", "follow-up-1", "follow-up-2", "sem-documentacao").
- **Itens reais** (não renomear): Todas as conversas · Menções · Participantes (só admin)
  · Não atendidas · Pastas · Times (só admin) · **Canais** (`SIDEBAR.CHANNELS` no pt_BR) ·
  Etiquetas. O corte por papel continua em `R/helpers/menuConversas.js`.
- **Rodapé do menu** (só no mockup): a etiqueta "Dados de exemplo". Não vai para o hub.
- **Busca:** sai do menu e vai para o topo da lista (6.1.2). No menu fica só o
  "Nova conversa" se a lista não tiver o "+" (não duplicar).
- **Arquivos:** `D/components-next/sidebar/SidebarGroupLeaf.vue`, `SidebarGroupHeader.vue:46-51`,
  `SidebarUnreadBadge.vue` (pele do contador). Specs `SidebarGroupLeaf.spec.js` e
  `SidebarSubGroup.spec.js` quebram: atualizar no mesmo PR.

#### 6.1.2 Topo da lista (`D/components/ChatListHeader.vue:58-168`, 168 linhas, seguro)

Ordem vertical, padding lateral 12:

1. **Linha de título, 44 de altura:** "Conversas" 16/600 + chip da caixa atual se houver
   filtro ("Comercial") + ícone ordenar (`arrow-up-down`, botão ghost 28) + ícone layout.
2. **Segmentado de responsável, 32 de altura** (substitui as abas sublinhadas `ChatTypeTabs`):
   - trilho `--rh-sunken`, raio 8, padding 2;
   - segmentos **proporcionais ao conteúdo** (`flex: 1 1 auto`; em terços iguais de 296
     "Não atribuídas 11" não cabe);
   - **o segmentado conta dentro do status do chip ativo.** Comercial com Pendentes ativo
     (padrão do mockup): "Minhas 0" · "Não atribuídas 8" · "Todas 9"; com Abertas
     (`?vista=abertas`): "Minhas 6" · "Não atribuídas 11" · "Todas 24";
   - segmento ativo: no claro `--rh-surface` + `--rh-shadow-xs`; no escuro `--rh-selected`
     (o surface ficaria mais escuro que o trilho); texto 13/600 `--rh-text-1`;
   - inativo: 13/500 `--rh-text-2`; contagem 12 `--rh-num-font` **`--rh-text-2`** (está sobre
     `--rh-sunken`, regra da 5.3).
   - Usa os mesmos dados de `conversationStats` (`ChatList.vue:179-189`).
   - **Pergunta 4 (decidida pelo Eduardo em 07/12): no topo da lista**, como o segmentado acima.
     A alternativa reprovada (no menu da esquerda) fica desenhada só como registro
     (`p4-comparacao.png`); não implementar. No menu (`conversas.html#filtros-menu`):
     "Minhas · Não atribuídas · Todas" saem do segmentado e vão para o topo do menu de Conversas,
     como itens com contador (ícones `user-round`, `user-round-x`, `users`), contando dentro da
     caixa e do chip de status (os mesmos `conversationStats`). Para não duplicar "Todas", o
     item real "Todas as conversas" desce para o topo de Canais (é o "onde = todas as caixas"),
     sem renomear. O "quem" (topo) e o "onde" (Canais) se combinam, então ficam dois itens
     marcados no menu ao mesmo tempo ("Todas" e "Comercial"). Com a D24 = botão e o menu
     recolhido (`#filtros-menu-recolhido`), o filtro some junto e volta como botão secundário
     "👥 Todas ⌄" na linha da busca; a busca encolhe para ~160 (sai o atalho "/", o placeholder
     corta). A ★ continua o segmentado: um lugar só, visível com o menu aberto ou recolhido, e
     sem dois itens marcados no menu. Não desenhados: o menu aberto do botão "Todas ⌄" e a caixa
     do Escritório com os filtros no menu.
3. **Busca + "+", 34 de altura, gap 8:**
   - campo `--rh-field`, borda `--rh-border`, raio 8, lupa 16 `--rh-icon` a 12 da borda;
   - placeholder "Buscar conversas…" `--rh-placeholder`;
   - tecla de atalho "/" à direita (20×20, borda `--rh-border`, raio 4, 11 `--rh-text-3`);
   - foco: borda `--rh-accent` + `--rh-ring`. Abre a busca existente (rota `search` ou Ctrl K).
   - Botão "+" 34×34 `--rh-accent`, raio 8, ícone `plus` 16 branco, tooltip "Nova conversa".
     Reusa `ComposeConversation` (`Sidebar.vue:728`).
4. **Chips de status (D14 = chips com número, decidida em 06/12), 28 de altura, gap 6:**

   | Chip | Ícone | Cor quando ativo | Cor inativo |
   |---|---|---|---|
   | Abertas | `circle-dot` | `--rh-accent-tint` / `--rh-accent-text` | ícone e número `--rh-text-2`, sem fundo |
   | Pendentes | `clock` | `--rh-chip-bg` / `--rh-text-1` (neutro, como Adiadas: no comercial Pendentes é a fila da IA, não alerta; Eduardo, 06/12) | idem |
   | Adiadas | `alarm-clock` | `--rh-chip-bg` / `--rh-text-1` | idem |
   | Resolvidas | `circle-check` | `--rh-success-bg` / `--rh-success-fg` | idem |

   - O chip ativo mostra o nome ("Pendentes 9"); os outros mostram ícone + número e o nome
     em tooltip.
   - **Exemplo do mockup.** Comercial: chips 24 / 9 / 3 / 31 (o menu mostra Comercial 24 =
     Abertas). O chip ativo é **Pendentes**, que é a fila da IA (a IA só atende em
     `pending`, `useQuemAtende.js:26`): só linhas da IA, com o Valdir selecionado. A vista
     Abertas (`?vista=abertas`, print do painel fechado) traz as linhas sem responsável, com
     selo de prazo, e as com responsável; nela nenhuma linha fica selecionada (o Valdir é
     Pendente) e a conversa aberta continua a dele, como no Chatwoot ao trocar de filtro.
     Escritório: 13 / 8 / 1 / 52, chip ativo Pendentes (a Rosângela está Pendente),
     segmentado 2 / 3 / 8 e 8 linhas.
   - À direita, `list-filter` 16 (botão ghost 28) abre o filtro avançado existente
     (`ConversationBasicFilter.vue`).
   - Os números vêm do endpoint de contagem por status do **PR 2b** (seção 9), que entra antes
     do PR 2. A variante sem número (`conversas-status-sem-numero.png`) fica só para comparar.
5. Lista.
6. **Lista vazia** (mockup `conversas.html#vazio`: filtro "Pendentes · Minhas" com 0): o
   mesmo `EstadoVazio` da 6.1.6, a 72 do topo da lista, com uma ilustração em traço de
   120×88 (stroke 1,5; caixa de entrada em `--rh-border-strong`, linhas tracejadas e lupa em
   `--rh-icon`) no lugar do círculo, título "Nenhuma conversa com esses filtros" 14/600,
   texto 13 `--rh-text-2` (máx. 248) que diz quais filtros estão ativos ("Pendentes ·
   Minhas. As pendentes do Comercial estão com a IA.") e o botão secundário 28 "Limpar
   filtros" (`filter-x`), que volta a Todas e tira os filtros avançados.
7. **Falha ao carregar ou atualizar** (mockup `conversas.html#erro`): aviso neutro (`.aviso`,
   `--rh-sunken`, raio 8, 12/16) entre os chips e a lista: `cloud-off` 14 `--rh-danger-fg` +
   "Não foi possível atualizar a lista. Mostrando a de 14:06." (a hora em `--rh-num-font`) +
   link "Tentar de novo". As linhas continuam (a última versão boa); nunca troca a lista por
   uma tela de erro.
8. **Carregando** (mockup `conversas.html#carregando`): 8 esqueletos de linha de 88 com a
   grade real (círculo 40 + nome, hora, prévia, chip 72 e tese), `.esq` em `--rh-sunken`,
   pulso de opacidade 1 → .55 em 1,4 s `--rh-ease-out` (parado com reduced-motion). Sem
   spinner no meio da tela. O mesmo vale para cabeçalho, fio e painel (6.1.4, 6.1.5, 6.1.8).

#### 6.1.3 Cartão da conversa (`D/components/widgets/conversation/ConversationCard.vue:149-319`)

**Grade:** linha de 88 fixa, padding 12, avatar 40 (centro vertical) → gap 12 → coluna
de texto → coluna direita. Divisor 1 px `--rh-border-subtle` de ponta a ponta.

- **Avatar 40 redondo** (D7), iniciais pastel 14/600 (D21). Selo do canal WhatsApp de 16
  no canto inferior direito, anel de 2 px `--rh-surface`, saindo 3 px para fora.
- **Linha 1:** nome **14/600** `--rh-text-1` em todas as linhas, truncado. Hora 12/400
  `--rh-num-font` `--rh-text-3` (`--rh-text-2` na linha selecionada), à direita. Formato:
  - hoje "14:02";
  - ontem "Ontem";
  - semana atual "Seg";
  - antes "28/11".
  - O `horaLista` de `R/helpers/equipe.js:99` devolve a hora ou o rótulo do dia ("ONTEM",
    "dd/MM/yyyy"), não "Seg"/"28/11": pede um helper novo (ou uma opção no `horaLista`) sem
    mudar a Equipe. Trocar o `TimeAgo` relativo.
- **Linha 2:** prévia 13/400 `--rh-text-2`, uma linha com reticências. Se a última
  mensagem é do escritório ou da IA, prefixo "Você: ". Nota privada mantém o ícone de
  cadeado (Lucide `lock` 12). À direita, o selo de não lidas (D12):
  - círculo de 18 (min-width 18, padding 0 5);
  - número 11/600 tabular, "9+" acima de 9.
- **Linha 3:** chip de etapa (D5, 20 de altura: `--rh-chip-bg`, bolinha 6 da etapa, gap 5,
  nome 12/500 `--rh-text-2`) + tese em texto 12 `--rh-text-3` truncada ("Auxílio-acidente").
  À direita, avatar 20 de quem atende (regra em "Dados", abaixo). Sem ninguém, nada.
- **Selo de prazo da 1ª resposta** (aprovado pelo Eduardo em 06/12; só com
  `first_reply_created_at == 0`; linha 3, à direita, antes do avatar): chip 20, raio 6, `timer` 12 + tempo 12/500 `--rh-num-font`,
  contagem regressiva até o prazo. O prazo é **por caixa** e calculado no front:
  `created_at` + `inbox.first_response_sla_minutes` (5 se vazio; é o mesmo que o backend usa
  em `app/services/ramon/cadencia.rb:32`). No mockup, as três linhas sem responsável da vista
  Abertas mostram os três estados.
  - mais de 2 min: `--rh-chip-bg` / `--rh-text-2` ("4:41");
  - 2 min ou menos: `--rh-warning-bg` / `--rh-warning-fg` ("1:41");
  - vencido: `--rh-danger-bg` / `--rh-danger-fg`, formato "+m:ss" ("+3:19");
  - `aria-label` "Prazo da 1ª resposta: faltam 4 min 41 s".
  - Origem: o `SeloPrazo` do #177 (revertido no #181), recuperável com
    `git show ca84cb7f80:app/javascript/dashboard/routes/dashboard/ramon/components/hoje/SeloPrazo.vue`
    (+ `Selo.vue` e spec), com **um** relógio via `provide` no `ConversationList`. Ele já
    recebia `prazoEm` pronto: passa a receber o prazo calculado acima.
- **Etiquetas do Chatwoot** (não-`fase-*`/`tese-*`): saem do cartão (o painel mostra).
  A altura precisa ser estável na lista virtual.
- **Estados:**

  | Estado | Aparência |
  |---|---|
  | normal | como acima |
  | hover | `--rh-hover` |
  | selecionada | D13 = fundo: `--rh-selected`, sem filete (tira o `shadow-[inset_2px_0_0…]`) |
  | não lida | prévia `--rh-text-1` 500, hora `--rh-text-1` 500, selo (o nome já é 600 em toda linha) |
  | foco de teclado | `--rh-ring` inset |
  | carregando | 6 esqueletos de 88 (círculo 40 + 3 barras `--rh-sunken`, raio 4) |
  | vazio | componente de vazio (6.1.6) "Nenhuma conversa aqui" + "Mude o filtro ou a caixa para ver outras conversas." |
  | erro | linha única `--rh-danger-fg` 13 "Não foi possível carregar as conversas." + botão ghost "Tentar de novo" |

- **Dados:** etapa, cor e tese já vêm em `ramon_lead_slim` (`app/models/concerns/ramon_conversa.rb:17-28`).
  - **Quem atende (avatar 20):** estado `ia` ou `rascunho` do `useQuemAtende` → quadrado
    `--rh-ia` com robô; senão, com `meta.assignee`, as iniciais dele; senão o Closer, depois o
    SDR. Tudo do payload da lista (no mockup: Valdir com o quadrado da IA e SDR Larissa).
  - Iniciais, sem foto (consistente com D21): a foto do SDR/Closer não vem no payload
    (`ramon_conversa.rb:25` só tem os nomes). Para ter foto, declarar a mudança no jbuilder
    num PR 2b.
  - Nada de consulta nova por linha (risco de N+1).
- **Ponto de extensão:** transformar `R/components/conversation/LeadLinhaCard.vue` em
  `LinhaEtapaCartao.vue` (chip + tese + avatar). No `ConversationCard.vue`, apenas
  avatar 40, hora absoluta e a troca do selo, atrás de um `computed` como o `equipe`.
  - O cartão expandido (`ConversationCardExpanded.vue`) recebe a mesma pele ou fica
    desligado.
  - Criar a story do cartão condensado (não existe) para o harness.
  - Specs que quebram: `equipeLista.spec.js`, `equipeCaixaETopo.spec.js`, `leadNaConversa.spec.js`.

#### 6.1.4 Cabeçalho da conversa (`D/components/widgets/conversation/ConversationHeader.vue:140-228`)

48 de altura (hoje `h-24 xl:h-12`), padding 0 16, fundo `--rh-list` (o da coluna, `--surface-1`; sem fundo próprio, como hoje), borda inferior
`--rh-border`. Da esquerda para a direita:

1. **Avatar 36** redondo + selo WhatsApp 16. Gap 12.
2. **Nome** 14/600 `--rh-text-1`, truncado com reticências. Abaixo, em 12 `--rh-text-3`,
   a linha do Chatwoot "#212 · Comercial" (protocolo · caixa), também truncável. **Com o
   painel aberto, o subtítulo some** (protocolo e canal já estão em ATENDIMENTO). No
   escritório, com o painel fechado e a conversa abaixo de 780, vira "Conferir andamento · #318".
3. **Seletor de etapa dividido** (D18 = com), altura 32, raio 8, fundo `--rh-field`,
   borda `--rh-border`:
   - **segmento esquerdo:** bolinha 8 da etapa + nome 13/500 `--rh-text-1` + `chevron-down`
     12 `--rh-icon`. Abre a lista de etapas na ordem do funil (dropdown do kit `MENU`, item
     32 com bolinha).
   - **Menu aberto** (mockup `conversas.html#menu-etapa`): 248 de largura, 6 abaixo do botão e
     alinhado à esquerda; busca 32 "Buscar etapa…", título do funil 11/600 caps
     `--rh-text-3` ("FUNIL COMERCIAL"), as etapas abertas em itens de 32 (bolinha 8 + nome
     13/400; com D5 = emoji/tinta, o mesmo chip da lista) e, depois de um divisor, Perdido. A
     etapa atual leva `--rh-selected` e `check` 14 `--rh-icon-strong`. Dica 12 `--rh-text-3`
     à direita nas etapas com gate: "pede valor" em Fechado, Documentos e Jurídico (ganho,
     `entraNoGanho`: entrar em qualquer etapa de ganho vindo de etapa aberta é ganho) e
     "pede motivo" (Perdido), as duas via `useTrocaEtapa`. Com o menu aberto, o lado do nome fica em
     `--rh-hover`.
   - Na etapa **Perdido** o "›" some (não há etapa depois; mockup `#perdido`).
   - **divisor** 1 px `--rh-border`.
   - **segmento direito** 32×32: `chevron-right` 14 `--rh-text-1`, tooltip "Avançar para
     Proposta" (o lead do mockup está em Qualificação).
   - **Para onde o "›" leva:** a próxima etapa de **venda** (Novo → Qualificação → Proposta →
     Assinatura). Última chance é desvio, não avanço (entra por tempo parado ou pelo menu): de
     Assinatura e de Última chance o "›" vai ao **ganho**, na etapa que `Ramon::EtapaDeGanho.entrada`
     escolher (Fechado, ou Documentos se a tese passa por ela), com a janela de valor. Hoje o hub não
     tem "próxima etapa" (o "›" é novo): a regra fica no `useTrocaEtapa`, pela ordem do banco e
     pelos labels, nunca por nome.
   - Os dois chamam o `useTrocaEtapa` do PR 3 (seção 9): ganho com valor e cascata
     (`entraNoGanho`), pular Documentos com motivo (`usePulaDocumentos`), perda com motivo.
     O cabeçalho garante o lead pela store (`leads/ensureForConversation`), porque com o
     painel fechado ninguém mais o carrega.
   - Na **última etapa** (Jurídico) o "›" fica desabilitado, com tooltip "Jurídico é a
     última etapa" (print da Ligação).
   - A largura acompanha o nome.
   - Quando a etapa muda (por pessoa, IA ou automação): flash de 360 ms (seção 7).
   - Sem lead (caixa do escritório): não aparece.
4. **Espaço flexível.**
5. **Chip da IA** (`R/components/conversation/IaDaConversa.vue:144-157`), botão-menu 32,
   padding 0 8, gap 6: ícone 16 + bolinha 6 + rótulo 13/500 + `chevron-down` 12:
   - estados "IA atendendo" (ícone `bot`) / "Só rascunho" / "Pausada" / pessoa (ícone
     `user-round`, rótulo = **primeiro nome**, "Larissa"; tooltip "Larissa atendendo") /
     "Aguardando a equipe";
   - estilo neutro (botão secundário): borda `--rh-border`, fundo `--rh-surface`;
   - **"Manter a IA atendendo"** (`ChaveManterIa.vue`, montada no `ReplyBox.vue:1449`) é
     flag **por mensagem**, que volta ao padrão (decisão de 20/10): "a mensagem que você
     envia agora sai sem tirar a IA". **Fica na caixa de resposta** (6.1.7; decidido pelo
     Eduardo em 06/12), como toggle só de ícone quando a conversa é estreita. Não vai para o
     menu do chip;
   - **menu aberto** (mockup `conversas.html#menu-ia`): `MENU` de 296, 6 abaixo e alinhado à
     direita do chip. Cabeçalho: avatar da IA 28 (D8), nome da IA 13/600 ("IA do Comercial")
     e "Atendendo desde ontem, 19:42" 12 `--rh-text-3` (hora em `--rh-num-font`). Grupo de
     escolha única com itens altos (mín. 44, padding 6 8, título 13/500 + explicação 12
     `--rh-text-3`): "IA atendendo" · "Só rascunho" · "Pausar IA nesta conversa" (os 3 estados
     do `IaDaConversa.vue`); o atual em `--rh-selected` com `check`. Divisor, "Assumir a
     conversa" ("Você vira o atendente e a IA para"; com pessoa atendendo vira "Devolver à
     IA"). Divisor, "Ver o que a IA anotou" (com a contagem; abre os dados anotados, 6.5.3) e
     "Perfil da IA" (`external-link`, leva à seção Inteligência). Esses dois últimos são
     links novos: entram só com o ok do Eduardo (seção 10, decisão menor c). A cor da IA aparece só no avatar do
     cabeçalho;
   - só a bolinha de 6 do estado é colorida: IA = `--rh-ia`, rascunho = `--rh-warning-fg`,
     pausada = `--rh-text-3`, pessoa = `--rh-accent`, aguardando = `--rh-danger-fg`;
   - isso tira o teal/amber/blue/ruby chapados (D8: IA tem uma cor só);
   - **caixa do escritório: o chip fica** (decidido pelo Eduardo em 06/12), mostrando a IA de
     andamento: o `IaDaConversa.vue` não tem lógica de portaria e a IA de andamento atende as
     Pendentes do escritório (`menu_escritorio.rb:1-5`); o chip é o que mostra e controla
     isso. **Desenhado** (`conversas.html#escritorio`, 6.2): mesmo lugar e padrão do
     comercial, rótulo "IA de andamento", `aria-label` "IA de andamento atendendo. Mudar quem
     atende".
6. **Pílula de status**, só leitura: altura 24, raio pílula, fundo `--rh-sunken`, ícone 14
   + texto 12/500 `--rh-text-2`. Nunca some antes de 420 (vira só ícone, 24):
   - "Aberta" (`circle-dot`, ícone `--rh-accent-text`);
   - "Pendente" no comercial = **IA atendendo** (a fila da IA): **neutra**, `clock` com ícone
     e texto `--rh-text-2`. O `--rh-warning-fg` fica só para "Pendente · Conferir andamento"
     do escritório (6.2);
   - "Adiada até 14h" (`alarm-clock`);
   - "Resolvida" (`circle-check`, `--rh-success-fg`).
7. **Macros** (botão 32, borda `--rh-border`, fundo `--rh-surface`, `zap` 16 + "Macros"
   13/500): popover com a lista existente. Componente novo `R/components/conversation/BotaoMacros.vue`
   reusando `D/routes/dashboard/conversation/Macros/List.vue`. Resolve o bug de as
   macros sumirem com o painel do lead aberto.
   - **Menu aberto** (mockup `conversas.html#menu-macros`): popover de 296, 6 abaixo do botão,
     alinhado à direita. Busca 32 "Buscar macro…", grupos 11/600 caps ("COMERCIAL", "TODAS AS
     CAIXAS", por caixa/visibilidade se a API der; senão uma lista só), item alto com `zap` 16
     + nome 13/500 + resumo das ações 12 `--rh-text-3` (montado de `macro.actions`) e rodapé
     de 36 com "Dados de exemplo" (só mockup) e o link "Gerenciar macros" (configurações).
8. **Resolver** dividido, no mesmo padrão do seletor de etapa:
   - "✓ Resolver" (`circle-check` 16 + 13/500) | `chevron-down` (Adiar, Marcar como
     pendente);
   - **IA atendendo ⇒ Pendente + "Abrir" no comercial:** em conversa Pendente do comercial
     (fila da IA) o botão é "Abrir", secundário, `circle-dot`, sem ⌄, com os mesmos degraus
     do Resolver (só ícone abaixo de 640; vai para o ⋯ abaixo de 420);
   - em conversa Pendente da caixa do escritório, o botão é **"Resolver" direto**
     (`circle-check`, sem ⌄), comportamento atual do #383;
   - **só a pele muda** em `D/components/buttons/ResolveAction.vue:190-251` (tirar
     `shadow` e `outline`; a lógica e o fork da caixa do escritório ficam);
   - **⌄ aberto** (mockup `conversas.html#menu-resolver`: conversa Aberta, painel fechado e
     menu recolhido, porque o ⌄ só existe a partir de 900): botão dividido 32 "Resolver | ⌄";
     `MENU` de 232 alinhado à direita com Resolver · "Adiar até…" › · "Marcar como pendente".
     "Adiar até…" abre o submenu de 240 ao lado (à esquerda quando não cabe à direita), título
     "ADIAR ATÉ", com os atalhos de soneca do Chatwoot (Daqui a 1 hora · Amanhã de manhã ·
     Próxima semana) e a data/hora calculada à direita em 12 `--rh-text-3` (só os números em
     `--rh-num-font`: "15:06", "seg, 09:00", "seg, 14/12"); divisor e "Escolher data e hora…"
     (`calendar-days`). No mockup, a lista continua em Pendentes com o Valdir; o cabeçalho
     mostra a mesma conversa já Aberta (diferença mantida de propósito).
9. **⋯** (ghost 32): silenciar, transcrição, "Rodar fluxo" (admin). Arquivo `MoreActions.vue:33-70`.
   - **Menu aberto** (mockup `conversas.html#menu-mais`): `MENU` de 224, 6 abaixo e alinhado à
     direita; itens de 32 com ícone 16; divisor antes do destrutivo, que vai em
     `--rh-danger-fg` no ícone e no texto; o ⋯ aberto fica em `--rh-selected`. O mockup lista
     Atribuir › · Etiquetas › · Silenciar · Exportar conversa · Bloquear contato: **vale a
     pele, não a lista**; os itens são os do `MoreActions.vue` + os que saem do cabeçalho nos
     degraus estreitos (Adiar/Pendente abaixo de 900; pílula e Macros abaixo de 480; Resolver abaixo de 420).
10. **Painel** (ghost 32, `panel-right`): **só aparece com o painel fechado** e o abre.
    Com o painel aberto, quem fecha é o X da barra de ícones do painel (não há dois
    controles para a mesma coisa). Pele do `LeadPanelToggle.vue`. Hoje é um botão "Contato".

- Gap entre botões: 6. Antes do grupo da direita: 8.
- **Regra de recolhimento** (obrigatória: o cabeçalho completo pede ~880 px e a conversa
  tem 502 a 1440 com o painel aberto). Medida pela largura da **coluna da conversa**
  (container query, `container: conv / inline-size` na coluna), nesta ordem:

  | Conversa com menos de | O que muda |
  |---|---|
  | 960 | **só no escritório:** o chip da IA de andamento perde o rótulo (a pílula ainda leva o motivo; assim o nome não trunca a 842) |
  | 900 | Resolver perde o ⌄ (Adiar/Pendente vão para o ⋯); o chip da IA vira ícone + bolinha (44, sem rótulo nem chevron; robô, ou `user-round` com pessoa atendendo), **com o painel aberto ou fechado**: o nome do contato vem inteiro antes do rótulo do chip (Eduardo, 06/12) |
  | 780 | no escritório (painel fechado), a pílula mostra só "Pendente" e o motivo desce para o subtítulo ("Conferir andamento · #318") |
  | 720 | Macros vira só ícone (`zap`, 32×32, tooltip "Macros") |
  | 680 | pílula de status vira só ícone (24×24, `aria-label` "Status: Pendente"); vale no comercial e no escritório |
  | 640 | Resolver / Abrir viram só ícone |
  | 560 | o avatar do cabeçalho some |
  | 480 | pílula de status e Macros vão para o ⋯ (1366 com o painel aberto = 428) |
  | 420 | Resolver/Abrir também vai para o ⋯; a etapa fica bolinha + nome truncado (mín. 96, sem ⌄ e sem ›) |

  **Os degraus 780, 720, 680, 640 e 560 subiram em 06/12** (eram 720, 660, 600, 540 e 520) e entrou o de 480
  pela resposta 15: o nome do contato vem inteiro antes de qualquer rótulo. Conferido no mockup
  em 1440, 1366 e 1280, com o painel aberto, fechado e com o menu recolhido (conversa 342 a 842):
  "Valdir Rosa", "Rogério Lima" e "Rosângela Becker" não truncam. Nome mais longo que isso ainda
  pode truncar; nesse caso, na implementação, o nome cede só depois de pílula, Macros e Abrir
  estarem só ícone.

  Com o **painel aberto** o subtítulo some em qualquer largura. Nunca some: nome (mín. 72),
  seletor de etapa, ⋯. Entre um degrau e outro, quem cede espaço é o nome/subtítulo
  (truncam com reticências; com D16 = 420 o nome fica estreito, um dos motivos do 340).
  Conferir em `conversas-comercial-claro.png` (502: sem avatar, nome, etapa, robô + bolinha,
  pílula e Macros e "Abrir" só ícone, ⋯), `conversas-comercial-painel-fechado.png` (842: nome
  inteiro "Valdir Rosa" e "#212 · Comercial", chip da IA robô + bolinha, o resto com rótulo,
  Resolver/Abrir sem ⌄), `conversas-manter-ia-claro.png` (nome inteiro), `conversas-menu-botao.png`
  (~702: nome inteiro, chip da IA robô + bolinha, Macros só ícone, "Abrir" com rótulo), `ligacao-claro.png` (~790: nome inteiro "Valdir Schmitz", chip `user-round` + bolinha,
  "Aberta", Macros e "Resolver" com rótulo) e `conversas-alternativas-escuro.png` (422). No
  aceite, entra também um print a 1280.
- Pontos de extensão: entram por **uma linha cada** em `ConversationHeader.vue:219-225`
  (`EtapaNoCabecalho.vue`, `BotaoMacros.vue`, pílula de status no próprio componente
  ramon). Registrar em `docs/FORK-PONTOS-DE-REGISTRO.md`.

#### 6.1.5 Área de mensagens (`D/components-next/message/`)

- **Fundo:** `--rh-canvas`. Conteúdo centrado com largura máxima `--rh-fio-max` em telas
  largas; padding 16 laterais.
- **Separador de dia em toda caixa:** pílula 24 de altura, padding 0 10, fundo `--rh-sunken`,
  12/500 `--rh-text-2`, centralizada, 16 acima e abaixo.
  - Rótulos "Hoje", "Ontem", "Seg", "28/11/2026", na caixa normal. Hoje a Equipe usa
    MAIÚSCULAS: alinhar as duas.
  - Ponto de extensão: trocar a condição `isEquipe` em `MessageList.vue:61` por flag
    para todas as caixas. A spec `MessageList.equipe.spec.js` continua.
- **Bolha recebida** (D9 = branca, D10 = lider):
  - fundo `--rh-bubble-in`, borda 1 px `--rh-bubble-in-border`, raio 20 nos 4 cantos;
  - padding 12×14, texto 14/22 `--rh-text-1`, largura máx. `--rh-bubble-max`;
  - avatar 28 redondo do cliente, com selo WhatsApp de 12, alinhado à base, 8 à esquerda
    da bolha;
  - hora 12 tabular `--rh-text-3` **fora**, 4 abaixo, alinhada 6 para dentro da borda
    esquerda.
- **Bolha enviada** (D1 = verde): fundo `--rh-bubble-out`, sem borda, mesmo raio e
  padding, texto `--rh-bubble-out-text`.
  - Avatar 28 à direita: IA = quadrado `--rh-ia` com robô; pessoa = iniciais redondas.
  - Hora + ✓✓ (`--rh-read` quando lida) fora, alinhados à direita.
- **Agrupamento:** bolhas seguidas do mesmo autor a 4 px. Só a última mostra avatar e hora.
  Entre grupos: 16.
- **Nota privada:** fundo `--rh-bubble-note`, rótulo "Nota privada" 11/600 `--rh-warning-fg`
  em cima, mesma forma da bolha. A linha de fora traz cadeado + hora + autor:
  "🔒 13:58 · Larissa Prado" (avatar 28 do autor à direita). A hora segue `--rh-num-font`; o
  nome do autor fica em Geist (`<span class="autor">`), também com D11 = mono. Com D10 =
  whatsapp, cadeado, hora e autor vão para dentro da bolha.
- **Fio:** abre ancorado na última mensagem (lista de baixo para cima).
- **Digitando** (IA ou pessoa):
  - pílula 56×36 com fundo `--rh-bubble-out`, à direita, com o avatar;
  - 3 pontos de 6 `--rh-typing-dot`, gap 4;
  - onda: cada ponto vai de 40% a 100% de opacidade e sobe 2 px em 150 ms, defasagem 110 ms;
  - some quando a bolha nasce, e a bolha entra com fade de 100 ms.
- **Áudio, imagem, arquivo:** mantêm os componentes. Recebem raio 20 (bolha) e 12
  (cartão interno), e a hora fora.
- **Mensagem que falhou** (status `failed` do Chatwoot; mockup `conversas.html#erro`): bolha
  em `--rh-bubble-error`; embaixo, no lugar da hora, "Não enviada · Tentar de novo" com
  `circle-alert` em `--rh-danger-fg`, na fonte sans (D11: só número vai em mono), com o link
  em `--rh-accent-text` (é ação) e `role="alert"`. Com D10 = whatsapp, vai dentro da bolha.
- **Carregando** (mockup `#carregando`): bolhas-esqueleto de 44 e 66 alternadas (raio 20,
  avatar 28), cabeçalho-esqueleto de 48 (avatar 36, duas linhas, bloco do seletor e três
  botões) e a caixa de resposta desabilitada com "Carregando a conversa…".
- **Eventos da IA e cartões de ferramenta:** seção 6.5.1.
- **Pílula "não lidas"** (`MessagesView.vue:538-548`): mesma pílula do separador de dia,
  com texto `--rh-accent-text`.
- **Ponto de extensão:**
  - só os mapas `varaintBaseMap`/`orientationMap` de `Base.vue:55-75` (já fork) e a
    classe da hora em `Base.vue:194-205` / `MessageMeta.vue`;
  - **não espalhar** mudança pelo template: `Base.vue` mudou 56 linhas entre a v4.15.1 e
    a v4.18.0;
  - specs: `Message.equipe.spec.js` e `bubbles/specs/Base.equipe.spec.js` (verificam
    `bg-n-slate-4` na recebida), `MessageMeta.equipe.spec.js`.

#### 6.1.6 Estado vazio "Selecione uma conversa"

Mockup: `conversas.html#vazio` (prints `conversas-vazio-claro.png` / `-escuro.png`), junto
com a lista vazia (6.1.2 item 6); o painel não aparece. Também no catálogo
(`_componentes.html`, classes `.vazio*`), com esqueleto (`.esq`), spinner (`.spin`) e erro.

- Coluna da conversa em `--rh-canvas`.
- Círculo 40 `--rh-sunken` com `message-square` 16 `--rh-icon`, 16 de gap.
- "Selecione uma conversa" 14/600 `--rh-text-1`, 8 de gap.
- "Escolha uma conversa na lista para ver as mensagens e responder." 13/400
  `--rh-text-2`, largura máx. 240, centralizado.
- Componente novo do kit `VAZIO_*` (ou `R/components/EstadoVazio.vue`), reusado na lista
  vazia. Hoje é `EmptyState.vue` do Chatwoot dentro de `ConversationBox.vue:99-145`.

#### 6.1.7 Caixa de resposta (por último)

- Só a pele (mockup: `.cmp` em `base.css`; a mesma em Conversas, Ligação e IA):
  - moldura `--rh-card` (= `.reply-box` `bg-n-solid-1` de hoje: branco / #1C1C1C), borda `--rh-border`, raio 12, `--rh-shadow-composer`,
    padding 6 8 8, margem 4 16 12, largura até `--rh-fio-max` − 32, centrada;
  - **linha de cima:** segmentado 28 "Responder | 🔒 Nota privada" (rótulos 12, cadeado 12)
    à esquerda; à direita, ghost 28 Copiloto (`sparkles`, `--rh-icon`, neutro) e Ampliar
    (`maximize-2`);
  - **campo** 44 de altura, 14/20, placeholder "Escreva para Valdir…  Digite / para
    respostas prontas";
  - **linha de baixo:** ghost 28 emoji · anexo · áudio · Modelos do WhatsApp (`file-text`) ·
    divisor 1×16 · ação da caixa ("Sugerir horários" `calendar-clock` no comercial;
    "Andamento" `file-search` no escritório, `BotaoAndamento.vue`) · ⋯ (assinatura, citar) ·
    espaço · "Enviar" primário 28 (`send-horizontal`), desabilitado com o campo vazio
    (`--rh-accent` com opacidade .5, como o Button atual);
  - com a conversa abaixo de 560, a ação da caixa fica só com o ícone.
- **Nota privada** (mockup `conversas.html#nota`): moldura `--rh-bubble-note` com borda âmbar
  a ~30% (`color-mix` de `--rh-warning-fg`; sugerir o token `--rh-note-border`); o segmentado
  leva fundo âmbar a 10% e "Nota privada" pressionado; placeholder "Nota só para a equipe —
  use @ para mencionar". Na linha de baixo saem áudio, Modelos do WhatsApp, a ação da caixa,
  ⋯, Copiloto e a chave da IA, e entra um ghost "@". À direita, "Só a equipe vê" 12
  `--rh-warning-fg` com cadeado e o primário "Salvar nota" (`lock`).
  - **Lista de menção** (TagAgents do Chatwoot, só pele): popover `--rh-pop` +
    `--rh-shadow-pop`, 272 de largura, acima da caixa, a 8 da borda esquerda dela. Título
    "Mencionar"; itens de 32 com avatar 24 (D7/D21) + nome 13 + função 12 `--rh-text-3` à
    direita; o ativo em `--rh-selected` (função em `--rh-text-2`); rodapé "↑↓ escolhe ·
    Enter menciona". A menção digitada aparece em `--rh-accent-text` 500.
- **Chave "Manter a IA atendendo"** (decidida pelo Eduardo em 06/12, pergunta 7; mockup `conversas.html#manter-ia`
  ligada com a tooltip, e desligada em `#comercial` / `#escritorio`). `ChaveManterIa.vue`
  vira um ghost 28 entre o espaço e o Enviar (6 de distância do Enviar):
  - ícone `bot` 16 com um selo `pin` 12 no canto inferior direito (right −6, bottom −5,
    padding 1,5, raio 50%, fundo `--rh-card`);
  - rótulo "Manter a IA" 12/500 com a coluna da conversa ≥ 640 (container query); abaixo
    disso, 28×28 só com o ícone (a rota padrão mostra assim, a 502);
  - desligada: ghost, ícone `--rh-icon`. Ligada (`aria-pressed="true"`): fundo
    `--rh-selected`, ícone e texto `--rh-icon-strong` / `--rh-text-1`, selo cheio
    (`--rh-icon-strong` com o pin em `--rh-card`). A cor da IA não entra (petróleo só no
    avatar);
  - tooltip invertida no hover e no foco (fundo `--rh-text-1`, texto `--rh-canvas`, raio 8,
    seta de 8; sugerir tokens `--rh-tooltip-bg/fg`): "A mensagem que você envia agora sai sem
    tirar a IA" + 2ª linha "Ligado · vale só para esta mensagem" (volta ao padrão depois do
    envio, decisão de 20/10);
  - só aparece com uma IA atendendo (comercial com IA; escritório com a IA de andamento);
    some com pessoa atendendo, na nota privada e no carregando.
- Mexer só no `<style scoped>` (`ReplyBox.vue:1529-1545`) e no
  `D/components/widgets/WootWriter/ReplyBottomPanel.vue`.
  `ReplyBox.vue` é o maior risco de merge.
- O mockup mostra a caixa nessa pele, mas o PR dela é o último da frente Conversas.

#### 6.1.8 Painel do lead (D4 = hibrido, D16 = 340, D17 = linha)

Casca: `D/components/widgets/conversation/ConversationSidebar.vue:72-81`, largura fixa 340,
`--rh-surface`, borda esquerda `--rh-border`. Abaixo de 768 px, vira gaveta (já).
Corpo: `R/components/lead/LeadPanelBody.vue` (1633 linhas; compartilhado com a gaveta do
Funil, `context="drawer"`: seções que dependem da conversa usam `v-if="inConversation"`).

**1. Barra de ícones, 48** (substitui as três faixas: título "Lead" + faixa quem atende +
nav), padding 0 8, borda inferior `--rh-border`.
- **Abas**, botões 32×32, gap 4, ícone 16, na **ordem atual do hub**:

  | Aba | Ícone |
  |---|---|
  | Resumo | `user` |
  | Docs | `file-check` |
  | Scripts | `message-square-text` |
  | Notas | `sticky-note` |
  | Simular | `calculator` |
  | Contrato | `file-signature` |
  | Atividade | `history` |

- **Aba que não vale: D23 = desabilitadas (decidida pelo Eduardo, 06/12).** A aba fica no
  lugar, apagada (opacidade 40%), na ordem acima. "Somem" é a de hoje e fica só para comparar
  (`?abas=somem#perdido`). Premissa corrigida: o Contrato **não** é "só na fase de contrato". `LeadPanelBody.vue:561-567`
  mostra Contrato em toda etapa aberta e no ganho (Eduardo, 07/11; também com ZapSign
  gerado), e Docs aparece sempre que há tese ou conversa (`:559`). Numa conversa com lead em
  etapa aberta nenhuma aba some; a D23 só muda algo para lead perdido (Contrato), agora
  desenhado em `conversas.html#perdido` (Rogério Lima, vista Abertas). Desabilitadas (★,
  decidida; é o que `#perdido` abre): Contrato fica no lugar com opacidade .4, `aria-disabled` e
  a tooltip "Contrato: só em etapa aberta ou no ganho" (a única tooltip da D23): estreita (160),
  encostada à direita da aba (no mockup `data-lado="fim"`), sem cobrir o nome do contato.
  Prints `conversas-perdido-claro.png` / `-escuro.png`. Somem (`?abas=somem#perdido`): 6 abas.
- **Lead perdido no painel:** "Reabrir lead" no lugar de "Sugerir resposta"; ETAPA "Perdido";
  VALOR "Sem valor" em `--rh-text-3`; logo abaixo de ETAPA/VALOR, o cartão "MOTIVO DA PERDA"
  (motivo + quem/quando, ex. "sem qualidade de segurado · Larissa Prado · 30/11 16:41"). No fio,
  o evento "Larissa Prado moveu para Perdido · sem qualidade de segurado". No mockup a conversa
  segue Aberta (bate com a lista); se o fluxo real resolve ao mover para Perdido, a pílula vira
  Resolvida e o botão, Reabrir.
- **Ativa:** fundo `--rh-sunken`, raio 8, ícone `--rh-icon-strong`. **Inativa:** `--rh-icon`,
  hover `--rh-hover`.
- **Marcadores:** bolinha 6 no canto superior direito (Docs pendente = `--rh-warning-fg`)
  ou contador 10/600 tabular (Notas).
- **Tooltip do kit** com o nome (hoje só `title`).
- **À direita:** X de fechar (ghost 32). Ele vem por slot de
  `R/components/conversation/LeadConversationPanel.vue:72-87`.
- Constante: `NAV_ICONE*` passa a usar esses valores. O ativo deixa o azul translúcido e
  vira `--rh-sunken`, como na LiderHub: aba ativa não é ação.

**2. Identidade — D22 = compacta (decidida pelo Eduardo, 06/12).** O mockup abre na **compacta**
(LiderHub): avatar 40 à esquerda, gap 12, nome 14/600 `--rh-text-1`, telefone 13 `--rh-num-font`
`--rh-text-2` embaixo (clique copia), ficha (`id-card`) e ⋯ (menu atual, com "Não é lead")
ghost 28 à direita, "Lead desde 05 dez 2026 · via Anúncio auxílio-acidente" 12 `--rh-text-3`
sem itálico, padding 14 12 0; ações (item 3) alinhadas à esquerda; selo de prescrição ao lado
quando houver.
- **Centralizada** (a de hoje, só para comparar, `?identidade=centralizada`; decisão de 05/10,
  `LeadPanelBody.vue:796-905`):
- foto/iniciais 72 centralizadas (pastel); padding de cima 16;
- nome 20/600 `--rh-text-1` com os ghosts ficha (`id-card`) e ⋯ (menu atual, com "Não é
  lead") logo ao lado do nome;
- telefone 15 `--rh-num-font` `--rh-text-2` (clique copia, como hoje);
- "Lead desde 05 dez 2026 · via Anúncio auxílio-acidente" 12 `--rh-text-3`, em itálico,
  centralizado;
- ações (item 3) centralizadas;
- selo de prescrição (chip `--rh-danger-*` / `--rh-warning-*`) ao lado, quando houver.

**3. Ações:** linha com dois botões 28 secundários (borda `--rh-border`), "✦ Sugerir
resposta" e "+ Tarefa". O "WhatsApp" fica só na gaveta do funil (`context="drawer"`).
Formulário de tarefa como hoje (`:962-1072`).

**4. Bloco grande** (grade 2 colunas, gap 8, margem 16 0):
- **ETAPA:** sobrescrito 11/600 caps `--rh-text-3`, 6 acima do controle. Controle 40,
  `--rh-field`, borda `--rh-border`, raio 8, bolinha 8 + nome 13/500. Janelas de
  ganho/perda como hoje (`:1077-1150`).
- **VALOR:** controle 40, "R$ 7.200" 14/600 tabular, ou "Sem valor" `--rh-text-3`; selo
  "auto" (chip neutro 18 de altura, texto 11) como hoje (`:1152-1198`); `chevron-down` 12
  à direita nos dois controles.
- `data-testid` mantidos (`panel-stage`, `panel-value-chip`).

**5. Seção ATENDIMENTO** (recolhível, aberta por padrão):
- **Título:** `chevron-down` 12 `--rh-icon` + "ATENDIMENTO" 11/600 caps `--rh-text-3`.
  O texto começa a 28 da borda. 24 acima.
- **Linhas `LINHA_DADO`** (32, sem divisor):
  - ícone 16 `--rh-icon` a 12 da borda;
  - rótulo 13 `--rh-text-2` a 36;
  - valor 13 `--rh-text-1` numa coluna fixa a 132 da borda;
  - vazio em `--rh-text-3`.
- **Hover:** `--rh-hover` na linha inteira, raio 6, recuo 4. O valor editável mostra
  `chevron-down` 12 à direita.
- **Clique** abre popover ancorado (`DropdownMenu` do components-next). Enter/Espaço
  abrem; Esc fecha.

| Ícone | Rótulo | Valor (exemplo) | Vazio |
|---|---|---|---|
| `ticket` | Protocolo | #212 (mono, clique copia) | — |
| `user-check` | Atendente | quadrado IA 20 + "IA atendendo" · link "Assumir" (`--rh-accent-text`, sublinhado no hover) / iniciais 20 + "Larissa Prado" · "Devolver à IA". A linha não é botão (contém o link) | Sem atendente |
| `users` | Time | Comercial | Sem time |
| `signal` | Prioridade | Alta (bolinha `--rh-warning-fg`; Urgente = `--rh-danger-fg`); title "Uma prioridade só: a mesma no cartão do funil e na conversa"; o print mostra esta linha em hover | Sem prioridade |
| `message-circle` | Canal | WhatsApp · Comercial | — |
| `headset` | SDR | iniciais 20 + "Larissa Prado" (só admin troca) | Sem SDR |
| `briefcase` | Closer | iniciais 20 + nome (só admin troca); no mockup, "Sem Closer" | Sem Closer |

**6. Seção CASO:** mesmas regras.

| Ícone | Rótulo | Valor | Vazio |
|---|---|---|---|
| `scale` | Tese | Auxílio-acidente | Escolher tese |
| `calendar-x` | DCB | 14/03/2025 (tabular) | Sem DCB |
| `megaphone` | Origem | Anúncio · Auxílio-acidente | Sem origem |
| `tag` | Etiquetas | chips (5.4), gap 6, quebram linha; "+" ghost 20 no fim | Adicionar etiquetas |
| `hourglass` | Contato desde | 05 dez 2026 (`contact.created_at`) | — |

- **Prioridade única (Eduardo, 06/12):** uma linha "Prioridade" só, e é a mesma que o cartão
  do funil mostra (6.3) e a da conversa. Vale em todas as variantes da D4 (no `grande`, o
  controle de 40 "Prioridade"). Hoje são **dois campos** (conferido no repo, HEAD 095ed91):
  `conversations.priority`, enum do Chatwoot `low/medium/high/urgent`
  (`app/models/conversation.rb:77`), e `leads.lead_priority_id` →
  `lead_priorities` (`name`, `weight`, `position`, por conta; `app/models/lead_priority.rb`),
  cujos nomes vivem no banco. Unificar é backend (**PR 2c**, seção 9). A linha "Prioridade" do
  PR 5 e o sinal de prioridade do cartão (PR 7b) só entram depois do PR 2c; antes dele, não
  mostrar os dois campos como se fossem um.
- Atendente, Time, Prioridade e Etiquetas usam os **mesmos getters e actions** do
  `ConversationAction.vue` (`assignAgent`, `assignTeam`, prioridade, labels), por
  composição. **Não editar** `ConversationAction.vue`, `ContactDetailsItem.vue` nem
  `LabelBox.vue`.
- Componentes novos: `R/components/lead/SecaoAtendimento.vue` e `SecaoCaso.vue`.
- "Mais da conversa" (`:1522-1555`) some: as macros foram para o cabeçalho.

**7. Cartões que continuam** (pele nova, conteúdo igual), em ordem:
1. Próximo passo (`LeadNextAction.vue`, `CARTAO_STATUS` com filete **3 px
   `--rh-warning-fg`** à esquerda): sobrescrito "PRÓXIMO PASSO", texto 13/20, rodapé
   "Sugerido pela IA · hoje" 12 `--rh-text-2`;
2. Resumo da IA (`R/components/conversation/LeadCopilot.vue`):
   - ícone do cabeçalho = quadrado `--rh-ia` 20, não mais ✦ azul;
   - citação `border-l-2 --rh-border`, 13/20, `line-clamp-3` + "ver mais";
3. Documentos (barra de 4 `--rh-accent` sobre `--rh-sunken`: aqui o azul é progresso de
   tarefa, permitido);
4. Andamento, Temperatura, Risco: só quando houver alerta ou dado.

- Todos em `CARTAO` (raio 12, p-4, `--rh-card`, borda `--rh-border`). Gap 12.
- "Dados do contato" (recolhido) continua, com `LINHA_DADO` no lugar de rótulo em cima.
- **Flash "valor mudou":** quando IA, automação ou outra pessoa altera Atendente, Time,
  Etapa ou Etiquetas com o painel aberto:
  - a linha acende `--rh-flash`;
  - o valor novo entra com escala .85→1 + fade, em 220 ms;
  - chips entram em cascata de 70 ms.
  - Gatilho: mudança vinda do WebSocket. Edição local não pisca.
- **Estados do painel:**
  - carregando: esqueleto da barra de abas, da identidade, dos botões, de dois controles de
    40, de uma seção e de 6 linhas de 32 (mockup `conversas.html#carregando`);
  - lead não encontrado: o fluxo atual (`leads/ensureForConversation`);
  - erro: `AVISO` com `--rh-danger-*` "Não foi possível carregar o lead." + "Tentar de novo".
- **Specs:** `LeadPanelBody.spec.js` (90 testes por `data-testid`, contados no HEAD
  095ed91; reconte antes de citar), `LeadConversationPanel.spec.js`,
  `ConversationSidebar.spec.js`, `FaixaQuemAtende.spec.js` (vira a linha Atendente:
  manter o componente e mudar a casca), `LeadPanelToggle.spec.js`. **Manter todos os
  `data-testid`**; os novos seguem o padrão `lead-row-*`.

**Aceite da 6.1 contra os prints** (`conversas-comercial-claro/escuro.png`, painel fechado, alternativas):
- [ ] Colunas 78 / 200 / 320 / flexível / 340; menu com borda direita 1 px;
      ghost 28 `panel-left` ao lado de "Conversas" (D24 = botão) e, recolhido, conversa ~702;
      lista, conversa e painel separados por 1 px `--rh-border`.
- [ ] Cabeçalho da conversa e barra de ícones do painel com 48, mesma linha de base.
- [ ] Menu: "Canais" (não "Caixas de entrada"), monogramas R/Co/A/Cm, contadores como número
      simples, item ativo em `--rh-selected` com contador 600.
- [ ] Linha da lista com 88 px, 3 linhas; nome 600 em todas; não lida com hora e prévia
      em `--rh-text-1` 500 e selo verde; chip ativo Pendentes com segmentado 0 / 8 / 9; na vista
      Abertas (print do painel fechado), prazo da 1ª resposta nos 3 estados (4:41 cinza, 1:41
      âmbar, +3:19 vermelho); IA = quadrado petróleo.
- [ ] Cabeçalho a 502 (painel aberto): sem avatar e sem subtítulo; nome, "● Qualificação ⌄ | ›",
      chip da IA robô + bolinha, pílula "Pendente" só ícone (24, neutra), Macros só ícone,
      "Abrir" só ícone, ⋯; sem botão de painel. A 842 (painel fechado): avatar, nome **inteiro**
      e subtítulo, chip da IA robô + bolinha (sem rótulo, abaixo de 900), pílula "Pendente"
      neutra, Macros, "Abrir" (sem ⌄), ⋯ e o botão do painel. Print extra a 1280.
- [ ] Chip ativo "Pendentes" neutro (`--rh-chip-bg` / `--rh-text-1`), com número nos 4 chips;
      rótulo do trilho em `--rh-text-2`.
- [ ] Fio: "Hoje" em pílula, recebidas brancas com borda e hora fora, enviadas verdes com
      ✓✓, agrupadas a 4 px, eventos em texto 12 sem fundo ("IA anotou a DCB: 14/03/2025 ✓"),
      nota âmbar com "🔒 hora · autor", "digitando" verde com avatar da IA.
- [ ] Caixa de resposta como a 6.1.7 (segmentado em cima, campo 44, ícones embaixo, Enviar
      a 50% com o campo vazio).
- [ ] Painel: abas na ordem Resumo · Docs · Scripts · Notas · Simular · Contrato · Atividade
      (nenhuma some para o Valdir), identidade compacta (D22, decidida), ETAPA/VALOR de 40,
      ATENDIMENTO e CASO em linhas de 32 com valor na coluna de 132 (Closer "Sem Closer"),
      cartões Próximo passo (filete âmbar), Resumo da IA, Documentos (1 de 5).
- [ ] Nos dois temas, nenhum texto abaixo de 4,5:1 (regra da 5.3: `--rh-text-3` só sobre branco).

**Aceite dos estados da 6.1 contra os prints** (claro e escuro de cada rota):
- [ ] `#menu-etapa`: menu de 248 alinhado à esquerda do seletor, busca, "FUNIL COMERCIAL",
      Qualificação em `--rh-selected` com check, "pede valor" em Fechado, Documentos e Jurídico, Perdido separado
      com "pede motivo".
- [ ] `#menu-ia`: 296 alinhado à direita do chip; cabeçalho com o avatar da IA; 3 estados em
      itens de 2 linhas (IA atendendo marcado), "Assumir a conversa", "Ver o que a IA anotou 5"
      e "Perfil da IA".
- [ ] `#menu-macros`: 296 alinhado à direita, busca, grupos COMERCIAL / TODAS AS CAIXAS, itens
      com resumo das ações, rodapé "Gerenciar macros".
- [ ] `#menu-resolver`: painel fechado e menu recolhido, "Resolver | ⌄", menu de 232 e o
      submenu "ADIAR ATÉ" à esquerda com as horas calculadas.
- [ ] `#menu-mais`: 224 alinhado à direita, destrutivo em vermelho depois do divisor, ⋯ em
      `--rh-selected`.
- [ ] `#manter-ia`: chave ligada com rótulo "Manter a IA" e selo de pin cheio, tooltip
      invertida com as duas linhas; na rota padrão, a chave desligada só com o ícone, colada
      ao Enviar.
- [ ] `#nota`: moldura âmbar, segmentado em "Nota privada", ghost "@", "Só a equipe vê" +
      "Salvar nota", lista de menção de 272 acima da caixa.
- [ ] `#vazio`: ilustração em traço, "Nenhuma conversa com esses filtros", filtros ditos no
      texto, "Limpar filtros"; conversa "Selecione uma conversa"; sem painel.
- [ ] `#carregando`: esqueletos nas alturas reais (linha 88, cabeçalho 48, bolhas 44/66,
      linhas do painel 32); sem spinner central.
- [ ] `#erro`: aviso discreto com `cloud-off` e "Tentar de novo" acima da lista; bolha da
      equipe em `--rh-bubble-error` com "Não enviada · Tentar de novo" em sans vermelho.
- [ ] `#perdido`: seletor "Perdido" sem ›, cartão "Motivo da perda", "Reabrir lead", 7 abas
      com Contrato apagado no lugar e a tooltip de 160 encostada à direita, sem cobrir "Rogério
      Lima" (D23 = desabilitadas); com `?abas=somem`, 6 abas.

**Não desenhado na 6.1** (seguir o texto, sem inventar): o menu do chip da IA de andamento no
escritório (é o do comercial com "IA de andamento"), os submenus Atribuir e Etiquetas do ⋯, a
lista de menção já filtrada ("@La") e o chip nos estados "Só rascunho" e "Pausada".

### 6.2 Conversas: caixa do Escritório (`#conversas-escritorio`)

> **Mockup:** `conversas.html#escritorio`. **Prints:** `conversas-escritorio-claro.png`,
> `conversas-escritorio-escuro.png`, `conversas-escritorio-painel-fechado-escuro.png`,
> `conversas-escritorio-menu-cliente.png` (`?menucliente=aberto#escritorio`).
> A mesma caixa aparece em `ia.html#conversa` (6.5.1), com o mesmo painel (onde divergir,
> vale `conversas.html`: seção 0).

Mesma casca, lista, cabeçalho e mensagens da 6.1, com estas diferenças:
- **Lista:** a linha 3 do cartão mostra o chip neutro do **assunto** em vez da etapa:
  "Meu processo" (`scale`) ou "Recepção" (`concierge-bell`) quando conhecido, e o avatar
  da pessoa atribuída (ex.: Helena Duarte, "HD"). Chips 13 / 8 / 1 / 52, chip ativo
  Pendentes (a conversa aberta é Pendente), segmentado "Minhas 2 · Não atribuídas 3 · Todas 8"
  e 8 linhas. O 13 do menu é o chip Abertas, a mesma regra do Comercial.
- **Cabeçalho:** avatar, nome, subtítulo, espaço, **chip da IA**, pílula, Macros, "Resolver",
  ⋯ (e o botão do painel só com o painel fechado); a 502, com o painel aberto: nome, robô +
  bolinha (44), pílula só ícone, Macros só ícone, Resolver só ícone, ⋯:
  - sem seletor de etapa;
  - **chip da IA de andamento** (decidido pelo Eduardo em 06/12, pergunta 11): o mesmo do comercial
    (`IaDaConversa.vue`), botão secundário 32 com `bot`, bolinha `--rh-ia` (D8), rótulo "IA de
    andamento" e ⌄, depois do espaço flexível e antes da pílula. Degraus do comercial com um a
    mais: o rótulo some abaixo de 960 de conversa (a 842, painel fechado, o nome "Rosângela
    Becker" cabe inteiro); com o painel aberto (502), só robô + bolinha;
  - pílula de status com o caso da caixa: "Pendente · Conferir andamento" usa `clock`
    `--rh-warning-fg` (painel fechado e conversa abaixo de 780: só "Pendente" e o motivo vai
    ao subtítulo);
  - em conversa Pendente, **"Resolver" direto** (secundário 32, `circle-check`, sem ⌄), como
    no #383.
- **Bolhas:** a IA de andamento (#371) aparece com o mesmo avatar `--rh-ia`.

**Painel de cliente ADVBOX** (largura 340):
> **Não existe no hub hoje.** Foi feito no #177 (`ClientePanel.vue`, commit `ca84cb7`) e
> revertido inteiro no #181, com o backend `ramon_clientes_controller.rb` e
> `Ramon::ClienteDaConversa`. Hoje, `LeadConversationPanel.vue:107-118` mostra só a frase
> do estado sem lead. Recriar a partir de `git show ca84cb7:…/ClientePanel.vue`, reescrito
> no kit atual (sem `px-[18px]`/`rounded-[9px]`). Backend: recuperar o de `ca84cb7` ou
> reaproveitar `ramon_andamento` (`api/ramonAndamento.js`), sempre via `Ramon::AdvboxCache`
> (não chama fora do expediente; spec com relógio fixo em dia útil 10h SP). PR de
> backend separado do PR de tela.

1. **Barra de ícones, 48:**

   | Aba | Ícone | Estado |
   |---|---|---|
   | Cliente | `user` | ativa |
   | Processos | `scale` | |
   | Conversas | `history` | |
   | Arquivos | `paperclip` | |
   | X | | fechar |

   No topo do corpo, só no mockup, o selo `.aviso-ref` "Não existe no hub: referência visual".
2. **Identidade** (segue a D22, como o painel do lead; compacta, decidida): avatar 40, nome
   14/600, telefone 13 `--rh-text-2`, ⋯ ghost 28 à direita (sem o botão de ficha, que é do
   lead), "Cliente desde mar 2024 · ADVBOX" 12 `--rh-text-3`. Na centralizada (a de hoje):
   iniciais 72, nome 20/600 com o ⋯ ao lado, telefone 15, "Cliente desde" em itálico. "Cliente desde" é correto aqui:
   ele já é cliente.
   - **Menu ⋯:** traz "Encaminhar ao comercial" (`send`,
     `data-testid="lead-panel-encaminhar-comercial"`), que só aparece na triagem da Recepção:
     conversa sem responsável e sem time (`LeadConversationPanel.vue:26-29`); fora disso some.
     No mockup aparece desabilitado com a nota "Só para a Recepção, na triagem: conversa sem
     responsável e sem time", porque a Rosângela já está com a Helena.
3. **Linha de atribuição** (`AVISO` neutro, `--rh-sunken`, raio 8, padding 8 10, 12/400):
   "Atribuída a **Helena Duarte** (Recepção) pela IA · menu Meu processo" + link "Devolver".
   Regra do ADR 0004.
4. **Ações:** dois secundários 28, "Atribuir a…" (`user-plus`) e "Abrir no ADVBOX"
   (`external-link`).
5. **Seção ATENDIMENTO:**

   | Ícone | Rótulo | Valor |
   |---|---|---|
   | `ticket` | Protocolo | #318 (mono) |
   | `user-check` | Atribuída a | iniciais 20 + "Helena Duarte"; 2ª linha 12 `--rh-text-3` "do processo: Dra. Camila Rocha · **Atribuir**" (Atribuir = link `--rh-accent-text`; um botão de 28 não cabe em 340) |
   | `users` | Time | Recepção |
   | `circle-dot` | Status | `clock` 14 `--rh-warning-fg` + "Pendente"; 2ª linha 12 `--rh-text-3` "Conferir andamento" |
   | `message-circle` | Canal | WhatsApp · Escritório |

6. **Seção CLIENTE:**

   | Ícone | Rótulo | Valor |
   |---|---|---|
   | `id-card` | CPF | •••.456.789-•• (mono; clique mostra, para quem tem permissão) |
   | `gavel` | Advogada | Dra. Camila Rocha |
   | `map-pin` | Cidade | Tubarão/SC |
   | `hourglass` | Cliente desde | 12 mar 2024 |

7. **Seção PROCESSOS:** um **`CartaoProcesso`** por processo ativo (o mesmo componente
   do fio, 6.5.1), gap 12, na versão de painel:
   - cabeçalho: ADVBOX 20 + número em mono 14/500, **sem** o prefixo "Processo" (a seção já diz);
   - linha da tese 12 `--rh-text-3`, alinhada ao número: "Auxílio-acidente · Fase: perícia";
   - bloco interno: "● Perícia médica designada" + "12/01/2027, às 9h · Justiça Federal,
     Tubarão/SC" (perícia de processo judicial não é na APS). Sem compromisso: bolinha
     `--rh-text-3` + "Nenhum compromisso marcado" 13/400 `--rh-text-2`;
   - rodapé: "Atualizado hoje, 13:59" 12 `--rh-text-2` à esquerda e link "Ver no ADVBOX"
     (`external-link` 12) à direita.
   - Exemplo do 2º cartão: "Requerimento 2026/118.204 · Isenção de IR · Fase: administrativo".
8. O botão **Andamento** continua na caixa de resposta (`BotaoAndamento.vue`) e não é
   duplicado no painel.

- **Vazios:** "Cliente não encontrado no ADVBOX" + "Buscar por CPF ou nome" (reusa
  `buscar_clientes`). **Fora do expediente:** `AVISO` neutro "Dados do ADVBOX de 18:02.
  Atualiza no próximo horário de expediente."
- **Mensagens ao cliente** neste painel: nenhuma. O texto ao cliente é gate do Eduardo.
- Vazio, carregando, erro e "fora do expediente" **não estão desenhados** no mockup: usar
  o componente de vazio (6.1.6), o esqueleto do painel e o `AVISO` descritos acima.

**Aceite da 6.2 contra os prints** (`conversas-escritorio-*.png`, `ia-conversa-*.png`):
- [ ] Lista com o chip "Meu processo"/"Recepção" no lugar da etapa e o avatar da pessoa
      atribuída (ou o quadrado da IA de andamento); chips 13 / 8 / 1 / 52 com Pendentes ativo;
      segmentado 2 / 3 / 8.
- [ ] Cabeçalho sem etapa: a 502, nome, pílula "Pendente" âmbar só ícone, Macros só ícone,
      Resolver só ícone, ⋯, sem subtítulo; com o painel fechado, "Pendente · Conferir
      andamento" e "Resolver" sem ⌄. Chip da IA de andamento: robô + bolinha a 502; a 842,
      robô + bolinha, sem rótulo nem ⌄, e o nome inteiro; rótulo "IA de andamento" a partir de 960.
- [ ] Painel na ordem: abas Cliente/Processos/Conversas/Arquivos + X; identidade (D22); menu ⋯
      com "Encaminhar ao comercial" só na triagem; aviso de atribuição com "Devolver";
      "Atribuir a…" e "Abrir no ADVBOX"; ATENDIMENTO (com a sugestão "do processo: … ·
      Atribuir" e Status em 2 linhas); CLIENTE (CPF mascarado em mono); PROCESSOS com
      `CartaoProcesso` igual ao do fio, mais tese e rodapé.

### 6.3 Funil (`#funil`)

> **Mockup:** `funil.html` (`funil.html#solto` = estado depois de soltar). **Prints:**
> `funil-claro.png`, `funil-escuro.png`, `funil-solto.png`, `index-funil.png`,
> `funil-alternativas.png` (`?progresso=azul&arrasto=tracejado&pct=fatia&etapa=tinta&iniciais=neutro&avatar=quadrado`),
> `funil-escuro-alternativas.png` (`?tema=dark&progresso=neutra&etapa=emoji&ia=violeta&numeros=mono&fonte=inter`).
> No mockup, clicar (ou Enter) no cartão em arraste solta em Qualificação.
> **Estados (v5):** `funil.html#hover` (ações do cartão e menu "Mover para"), `#recolhida`
> (colunas recolhidas + ⋯ da etapa aberto), `#lista` (vista Lista), `#vazio` (coluna vazia),
> `#vazio-filtro` (filtro sem resultado) e `#carregando`; prints `funil-<estado>-claro.png` /
> `-escuro.png` (seção 0). Uma troca de hash recarrega a página.

**Casca:** trilho (Intranet ativa) + menu da Intranet (Funil ativo) + faixa de abas da
página de 44 (Funil · Radar de prescrição · Pós-venda; sem sino: ele fica no trilho, 6.0
item 4) — 6.0.
A área tem 1162 px a 1440: cabem 3 colunas inteiras e parte da 4ª (rolagem horizontal).

Arquivos: `R/pages/Funil.vue`, `R/components/kanban/KanbanBoard.vue:521-727`, `KanbanColumn.vue`,
`LeadCard.vue:285-515`, `SavedViews.vue`, `FilterChips.vue`. Tudo ramon, com risco de
merge zero.

**Layout:** a página inteira em `--rh-canvas`.

1. **Cabeçalho, 52** (`--rh-canvas`, o fundo da página como hoje; borda inferior `--rh-border`, padding 0 16):
   - à esquerda: "Funil" 16/600 + resumo 13 `--rh-text-3` com os números em tabular
     ("22 leads · R$ 110.400" no mockup; com D11 = mono, só os números vão em mono). É a
     soma dos cartões do quadro ativo (dados de `FilterChips.vue:116-134`);
   - à direita, gap 8:
     - busca: `CAMPO` 32, w 224, encolhe até 160; abaixo disso vira botão secundário 32 só
       com a lupa (`search`). No mockup isso acontece a ~1280 de tela (área < 1050); a 1366
       a busca fica inteira;
     - "Filtros" (secundário 32; com filtro ativo, contador `.filtro-n`: pílula de 18 em
       `--rh-accent`, texto `--rh-on-accent` 11/600 mono; `#vazio-filtro`);
     - segmentado "Colunas · Raias · Lista" (32, padrão 6.1.2);
     - chip "Últimos 30 dias" (secundário 32; abre o filtro de datas existente);
     - "CSV" (ghost);
     - "Novo lead +" (primário 32, `plus` à direita do texto).
2. **Faixa de quadros, 44** (padding 0 16, gap 4, sobre o chão `--rh-canvas`):
   - `SavedViews.vue` em **modo abas**: botões 28, **raio 8** (`--rh-radius-sm`), padding
     0 10, sem o quadradinho de cor; ativo `--rh-selected` 13/600 `--rh-text-1`, inativos
     13/500 `--rh-text-2`, hover `--rh-hover`. Exemplos "Todos", "Auxílio-acidente",
     "Isenção de IR", "Trabalhista", "BPC/LOAS";
   - à direita, "Fila do dia": pílula 28 (raio pílula), padding 0 12, `list-todo` 14,
     `--rh-accent-tint` / `--rh-accent-text`.
   - "Agrupar por" só nas Raias.
3. **Quadro:** rolagem horizontal, padding **0 16 12** (a faixa de quadros já dá o respiro
   de cima), gap 12 entre colunas.

**Coluna** (280, `--rh-column`, borda `--rh-border`, raio 12, padding 0 8 8):
- **Cabeçalho, 44:**
  - bolinha 8 da etapa + nome 13/600 `--rh-text-1` (reticências se faltar espaço) +
    "4 · 62%" 13 tabular **`--rh-text-2`** (sobre a coluna; regra da 5.3) (contagem ·
    conversão, D20). Tooltip do %:
    "Conversão da etapa nos últimos 90 dias" (D20 = fatia: "Parte dos leads do quadro").
    Etapas finais sem conversão (Jurídico, Perdido): **só a contagem**, sem "—" (P7);
    **coluna com 0 leads** também mostra só a contagem, sem taxa, na Conversão e na Fatia, em
    todos os estados (no mockup, Assinatura mostra "0" no `#vazio`);
  - alertas existentes como ícone 14 + número 12/500, texto no tooltip/`aria-label`:
    `timer` `--rh-danger-fg` "1 lead fora do SLA de 1º contato" · `clock` `--rh-warning-fg`
    "1 lead parado há mais de 3 dias" · `hourglass` `--rh-danger-fg` "1 lead com parcelas
    prescrevendo" (hoje é texto, "2 parados");
  - à direita, "+" (novo lead nesta etapa) e "⋯" (`StageHeaderMenu`), ghost 24 com ícone
    14 `--rh-icon`, **juntos (gap 0)** para caber "Última chance 2 · 30%" com o alerta em 254 úteis
    (o espaçador flexível não soma um gap de 8: no mockup, `.col-cab > .grow` com margem −8;
    `funil-recolhida-*.png` mostra o nome inteiro);
  - sem filete colorido no topo (hoje `h-0.5`): a bolinha já diz a cor;
  - sem pílula tingida no nome (D5 = bolinha). Com D5 = emoji ou tinta, bolinha + nome
    viram o chip de etapa.
- **Corpo:** cartões com gap 8, `min-h` 120, rolagem vertical própria (barra escondida);
  o rodapé fica sempre na base da coluna.
- **Rodapé, 36** (`mt-auto`, borda superior `--rh-border-subtle`): "Soma ⌄" 12
  `--rh-text-2` (sobre a coluna; menu: Soma · Ponderado) à esquerda, valor 13/600 tabular `--rh-text-1`
  à direita ("R$ 43.200,00", com centavos). Move o bloco `KanbanColumn.vue:266-290`.
- **Recolhida** (mockup `funil.html#recolhida`, Proposta e Assinatura): botão
  de 40 de largura e altura inteira da coluna (`data-testid="stage-expand"`, title "Expandir
  coluna", `aria-label` "Expandir coluna <etapa>, N leads"): `--rh-column`, borda
  `--rh-border`, raio 12, padding 14 0 12, gap 8, em coluna: bolinha 8, contagem 12
  `--rh-num-font` `--rh-text-2` (`stage-count`), nome em `writing-mode: vertical-rl` 13/600
  `--rh-text-1` e, no pé, `chevrons-left-right` 14 `--rh-icon`. Hover: borda
  `--rh-border-strong` e fundo `--rh-hover`. Sai o filete `h-0.5` do topo
  (`KanbanColumn.vue:166-185`). Alertas da etapa, se houver, como ícone 14 abaixo do nome.
  Como o cabeçalho novo só tem "+" e "⋯", o "Recolher coluna" de hoje (`KanbanColumn.vue:242`)
  vira o 1º item do ⋯ (`StageHeaderMenu`, `fold-horizontal`); o resto do menu segue igual
  (Renomear · Nome para o cliente | Etapa normal ✓ · Marcar como ganho · Marcar como perda |
  Remover etapa em perigo). Continua lembrado em `ramon_kanban_collapsed`.
- **Vazia**, duas regras:
  - coluna sem leads com leads em outras colunas (mockup `funil.html#vazio`): área tracejada
    leve no corpo (1 px dashed `--rh-border-strong`, raio 10, mín. 120, padding 16 12) com
    `hand` 16 `--rh-icon` + "Arraste um lead para cá" 12/16 `--rh-text-2` (sobre a coluna,
    nunca text-3). Substitui `RAMON.KANBAN.COLUMN.EMPTY`. A soma mostra "R$ 0,00";
  - filtro sem resultado, todas as colunas vazias (mockup `funil.html#vazio-filtro`): colunas
    só com o fundo, sem tracejado, e um cartão central de 400 (`--rh-card` +
    `--rh-shadow-pop`, a ~42% da altura do quadro) com `search-x` no círculo do vazio,
    "Nenhum lead com estes filtros" 14/600, "Os N leads do funil ficaram de fora. Tire um
    filtro ou limpe todos." 13 `--rh-text-2`, os filtros ativos como chips com × de 16
    (Quadro, Responsável, Busca…, do `FilterChips.vue`) e "Limpar filtros" (secundário,
    `filter-x`). Resumo do topo "0 de 22 leads · R$ 0". Na Lista, o mesmo cartão substitui
    `RAMON.KANBAN.LIST.EMPTY`.
- **Carregando** (mockup `funil.html#carregando`): as etapas já vieram, então o cabeçalho
  mostra bolinha + nome reais e a contagem/% vira `.esq` de 40×10; o corpo mostra 1 a 3
  esqueletos com a pele do cartão (raio 12, padding 12, `--rh-shadow-xs`): linha 1 círculo 24
  + barras de ~60% e ~45%; linha 2 barra de 64 e, à direita, barra de 28 + círculo 20; linha 3
  barra de ~50%; linha 4 barra de 100%×4; 12 entre as linhas. Rodapé "Soma ⌄" + `.esq` de 84;
  resumo do topo `.esq` de 132. `.esq` = `--rh-sunken`, raio 4, pulso 1 → .55 em 1,4 s
  `--rh-ease-out` (parado com reduced-motion). `aria-busy` no quadro e "Carregando o funil…"
  para leitor de tela. Sem spinner.

**Cartão** (`LeadCard.vue`; `CARTAO !p-3`, raio 12, `--rh-card`, borda `--rh-border`,
`--rh-shadow-xs`):
- **Linha 1:** avatar de iniciais 24 redondo (D21) + gap 10 + nome 13/600 `--rh-text-1`.
  Abaixo, a tese e o detalhe em 12 `--rh-text-3` ("Auxílio-acidente · Joinville").
  Canto superior direito: `message-square` 16 `--rh-icon`, botão ghost 24 que abre a
  conversa e substitui o botão "Conversa".
- **Linha 2** (margem 10): valor 13/600 tabular ("R$ 7.200", sem centavos) ou "Sem valor"
  12 `--rh-text-3`. À direita: `clock` 12 + "3d" 12 tabular `--rh-text-3` (dias na etapa;
  menos de 1 dia = "agora") + avatar do responsável 20. **Quem atende é o responsável, não a
  coluna** (5.5): IA = quadrado `--rh-ia`; SDR ou Closer = iniciais (D21).
- **Linha 3** (margem 8): `calendar` 12 + próximo passo 12 `--rh-text-3` ("Retomar 09/12").
  Vazio: "Sem próximo passo". Atrasado: `--rh-danger-fg` **e** o sufixo "· atrasado"
  ("Retomar 05/12 · atrasado"), para não depender só da cor.
  - **Reunião = compromisso, não etapa (07/12).** Com reunião marcada (tarefa `meeting`), a
    linha 3 mostra a próxima reunião e o Closer: "Reunião 10/12 14h · Bruno" (no mockup, Sérgio
    Wagner em Proposta, com o Bruno como responsável). Marcar reunião **não muda a coluna**;
    registrar a reunião como qualificada leva a Proposta, se ainda não estiver lá (passo 3). A
    proposta não confirmou se o índice de leads já traz a tarefa de reunião ao cartão: conferir
    no código antes de prometer (proposta, seção 6).
  - A LiderHub mostra "previsão de fechamento". **O campo não existe** em `leads` (pede
    migração e API). Fica fora desta frente; a linha usa o próximo passo, que já existe.
- **Linha 4** (margem 10): barra de progresso de 4, raio pílula, segmentos iguais, gap 2,
  recortes em "›" de 3 px. **6 segmentos** (Desenho 2, 07/12): as 5 etapas de venda abertas
  Novo → Qualificação → Proposta → Assinatura → Última chance, + Fechado.
  - Concluídos (até a etapa atual) na cor da etapa (D6), resto `--rh-sunken`.
  - Documentos e Jurídico: cheia. Perdido: vazia.
  - Reusa `R/components/lead/MiniEsteira.vue`, em CSS puro (sem `color-mix` por segmento).
    Hoje ele conta todas as etapas que não são Perdido (o número de segmentos depende do
    banco) e pinta de `bg-n-blue-9`. Muda para: a trilha corta na etapa de ganho
    (`is_won`), Documentos e Jurídico = cheia, a cor da etapa vem por prop (D6), e o
    `specs/MiniEsteira.spec.js` é atualizado. Até o passo 3 (seção 9) as duas etapas de reunião
    continuam no banco e a conta daria 7 (8 depois do passo 2, com a Assinatura): por isso a regra
    é por `is_won` e pela ordem do banco,
    nunca por nome de etapa nem por número fixo de segmentos.
- **Sinais** (hoje ~12):
  - filete de risco à esquerda (`FILETE` ruby/amber) **continua**: é alerta. No mockup:
    `box-shadow: inset 3px 0 0` em `--rh-danger-fg` / `--rh-warning-fg` (não mexe no layout);
  - **prioridade** (prioridade única, 06/12; depende do PR 2c): 1º item da linha de sinais,
    bolinha 6 + nome 11/500 em Geist `--rh-text-2` (`.sin.prio`): "Alta" com bolinha
    `--rh-warning-fg`, "Urgente" com bolinha `--rh-danger-fg`, title "Prioridade: Alta". Média,
    baixa e sem prioridade não aparecem no cartão. É a mesma da linha "Prioridade" do painel. No
    mockup: Rosana Becker (Alta) e Osmar Fernandes (Urgente); campo `pr` nos dados do `funil.html`;
  - pílula de SLA continua, ao lado do nome: 18 de altura, raio 6, `timer` 12 + tempo 11/500
    tabular; "12 min" em `--rh-warning-bg/fg` (restam), "há 2h" em `--rh-danger-bg/fg`
    (estourado); o resto do texto no tooltip ("SLA · restam 12 min");
  - os outros viram uma linha de ícones 14 `--rh-icon` com número 11/500 (gap 10, máx. 3 +
    "+N"), entre as linhas 3 e 4, só quando há sinal: docs `file-check` "2/5" ·
    follow-ups `history` "2" · ZapSign enviado `pen-line` · contrato assinado `badge-check`
    · prescrição `hourglass` · **teve reunião** `users` (depois de registrada; neutro, sem cor
    própria; Gilmar Schmitt) · **Closer atribuído para ajudar** `user-round-check` (documentos
    do contrato ou senha do gov.br, o motivo no tooltip; Luciana Back e Terezinha Luz);
  - "IA moveu · Desfazer" vira chip neutro com quadrado `--rh-ia` 12 (D8), não iris: com
    robô quando foi o agente, com ✦ quando foi o Assistente (6.5.4). "Desfazer" é link.
- **Ações** (mockup `funil.html#hover`: Rosana em hover com "Mover para" aberto; Gilmar com
  foco de teclado). No hover **e** no `:focus-within` do cartão aparece no canto superior
  direito (top 8, right 8) a barra `.lc-acoes`: padding 1, `--rh-card`, borda `--rh-border`,
  raio 8, `--rh-shadow-xs`, com 4 ghost de 28 (raio 6, ícone 16 `--rh-icon`):
  `message-square` "Abrir conversa" (o botão 24 do canto fica embaixo dela),
  `arrow-right-left` "Mover etapa", `user-round-plus` "Atribuir", `ellipsis` "Mais ações"
  (Responder agora, Agendar follow-up, Dossiê 30s, Copiar telefone: os botões de hoje,
  `LeadCard.vue:486-514`). Com a barra à vista, nome e tese truncam (padding-right 84). O
  checkbox de lote (16, raio 4, borda 1,5 `--rh-border-strong`) toma o lugar do avatar; em
  modo lote fica sempre visível. Botão aberto: `--rh-selected` + ícone `--rh-icon-strong`.
  "Mover etapa" abre um menu de 224: "MOVER PARA" 11/600 caps `--rh-text-3`, etapas abertas
  (bolinha 8 + nome; a atual 600 com check), divisor, finais com a dica 11 `--rh-text-3`
  "pede valor" (Fechado, Documentos e Jurídico: as três são ganho vindo de etapa aberta) /
  "pede motivo" (Perdido) (abrem os modais de hoje). Mover e Atribuir reaproveitam as
  ações do `BulkActionsBar` para 1 lead (hoje o cartão não as tem: **ação nova, confirmar com
  o Eduardo**; seção 10, decisão menor d). Nunca no cartão em arraste. Sem azul cheio.
- **Estados:** hover borda `--rh-border-strong`; foco `--rh-ring`; arrastando = D19.
- `data-testid` mantidos (`stage-count`, `stage-total`, `lead-value`, `sla-pill`,
  `pipeline-summary`, `view-toggle-*`).

**Arrastar** (D19 = levantar), em `KanbanColumn.vue`:
- `vuedraggable` com `:animation="340"`, `easing="cubic-bezier(.55,.05,.35,1)"`,
  `:force-fallback="true"`, `drag-class="ramon-drag-lift"`;
- `.ramon-drag-lift { transform: rotate(2deg); box-shadow: var(--rh-shadow-drag); }`;
- a vaga de origem fica aberta até soltar, como **espaço vazio da altura do cartão** (96),
  sem fundo nem borda; o destino fica **sem marcação**;
- ao soltar: troca seca. Contagem, %, soma e barra mudam **na hora**, sem flash e sem contar
  número (o flash é só do painel, seção 7);
- modais de ganho e perda como hoje;
- o `.ramon-drag-ghost` iris sai (`_ramon-brand.scss:149`).

**Desempenho:**
- cada `LeadCard` tem um `setInterval` de 30 s (`LeadCard.vue:163-169`): ao enriquecer o
  cartão, trocar por **um relógio compartilhado** (`provide` no `KanbanBoard`);
- a barra é CSS puro;
- sem sombra animada em repouso.

#### 6.3.1 Vista Lista (`LeadListView.vue`, mockup `funil.html#lista`)

Segmentado em "Lista". Entre a faixa de quadros e a base, margem 0 16 12: caixa `--rh-card`,
borda `--rh-border`, raio 12, `overflow: auto` (o rolador não leva anel; o foco fica nas
linhas); tabela `table-layout: fixed` (pele `.tabela` da `base.css`, a mesma da lista de
Automações).
- Cabeçalho sticky de 36, fundo `--rh-column`, borda inferior, 12/500 `--rh-text-2`. Cada
  título é um botão de ordenar (24, raio 6, hover `--rh-hover`); o ordenado fica 600
  `--rh-text-1` com `chevron-up/down` 12 `--rh-icon-strong` e `aria-sort`. Padrão: Etapa ↑.
- Linhas de 40, borda `--rh-border-subtle`, 13/20 `--rh-text-2`, hover `--rh-hover`.
- Colunas a 1440: ☐ 40 (checkbox 16 sempre visível) · Lead 240 (av 24 + nome 13/500
  `--rh-text-1` + pílula de SLA 18) · Etapa 139 (D5 = bolinha: bolinha 8 + nome; emoji/tinta:
  `.chip-etapa`; cabe "⏳ Última chance" com a D5 = emoji) · Tese (o resto: 121 a 1440, o
  bastante para "Auxílio-acidente" inteiro; o detalhe no title) · Valor 96 à direita (13/600
  `--rh-num-font`, sem centavos, ou "Sem valor" 12 `--rh-text-3`; sai o azul `n-blue-11` e o
  "—") · Responsável 156 (av 20 + nome; IA = quadrado `--rh-ia` + "IA"; **junta SDR e Closer
  de hoje** no responsável da etapa) · Próximo passo 196 (`calendar` 12 + 12 `--rh-text-3`;
  atrasado `--rh-danger-fg` + "· atrasado"; vazio "Sem próximo passo"; cabe inteiro "Reunião
  10/12 14h · Bruno" e "Ajudar com RG/CNH 09/12") · Na etapa 80 à
  direita (12 `--rh-num-font` `--rh-text-3`) · ação 44 (ghost 24 `message-square`, só no
  hover/foco da linha).
- Risco: `box-shadow: inset 3px 0 0` na 1ª célula (`--rh-danger-fg` / `--rh-warning-fg`).
- O telefone sai da tabela (fica no painel). `data-testid` mantidos: `lead-list`,
  `list-row`, `list-value`, `list-select-toggle`, `list-sort-*`.
- **Raias:** a LiderHub (q_024–032) só tem Kanban / Lista / Relatório; o mockup não desenha
  Raias e a `SwimlaneBoard.vue` fica só com a pele.
- A confirmar com o Eduardo: Responsável juntando SDR e Closer, e o telefone fora da tabela
  (seção 10, decisão menor e).

**Não desenhado no mockup** (seguir o texto acima, sem inventar): menus abertos Soma ·
Ponderado, "Últimos 30 dias", "Mais ações" e "Atribuir" do cartão e o menu de linha da
Lista; Raias; animação de reflow ao soltar.

**Aceite da 6.3 contra os prints** (`funil-claro/escuro.png`, `funil-solto.png`, alternativas):
- [ ] Faixa de abas 44 (Funil sublinhado em `--rh-text-1`; sem sino: ele está no trilho) →
      cabeçalho 52 → faixa de quadros 44 → quadro; menu da Intranet com borda direita.
- [ ] Busca de 224 a 1440 e 1366; a 1280, botão só com a lupa.
- [ ] Coluna 280 em `--rh-column`, raio 12; cabeçalho "● Novo 4 · 62%" (números
      `--rh-text-2`) + alertas em ícone + "+ ⋯" juntos; rodapé "Soma ⌄ … R$ 4.800,00".
- [ ] Cartão: iniciais 24 + nome 13/600 + "tese · cidade"; linha 2 valor ou "Sem valor" +
      relógio + dias + responsável 20; linha 3 próximo passo (vermelho com "· atrasado");
      linha de sinais só quando há; barra de 6 segmentos na cor da etapa. Nenhum "—".
- [ ] Colunas na ordem da 5.5 (Novo · Qualificação · Proposta · Assinatura · Última chance ·
      Fechado · Documentos · Jurídico · Perdido); nenhuma coluna de reunião.
- [ ] Reunião como próximo passo ("Reunião 10/12 14h · Bruno", Sérgio Wagner em Proposta);
      sinal `users` no Gilmar Schmitt; Closer (Bruno) responsável com `user-round-check` na
      Luciana Back (Assinatura, RG/CNH) e na Terezinha Luz (Documentos, senha do gov.br).
- [ ] Prioridade no cartão como 1º sinal, bolinha + nome, só Alta (Rosana) e Urgente (Osmar).
- [ ] Coluna com 0 leads só com a contagem ("Assinatura 0" no `#vazio`), sem taxa.
- [ ] Arraste (D19 = levantar): clone girado 2° com `--rh-shadow-drag`, vaga de origem aberta
      (espaço vazio de 96), destino sem marcação; `funil-solto.png` (troca seca, sem flash):
      Novo "3 · 62%" / R$ 0,00 e Qualificação "5 · 48%" / R$ 22.800,00, total do topo igual
      (22 leads).

**Aceite dos estados da 6.3 contra os prints** (claro e escuro):
- [ ] `#hover`: barra de 4 ghost de 28 no canto do cartão em hover e no de foco (anel), sem
      azul cheio; checkbox no lugar do avatar; menu "MOVER PARA" com a atual marcada e as
      dicas "pede valor" (Fechado, Documentos, Jurídico) / "pede motivo" (Perdido).
- [ ] `#recolhida`: faixas de 40 com bolinha, contagem mono, nome girado e
      `chevrons-left-right` no pé; ⋯ da etapa com "Recolher coluna" em 1º.
- [ ] `#vazio`: coluna Assinatura (vazia só neste estado; resumo "20 leads · R$ 96.000") com a
      área tracejada "Arraste um lead para cá" e
      "R$ 0,00".
- [ ] `#vazio-filtro`: "0 de 22 leads · R$ 0", Filtros com o contador 1, colunas só com o
      fundo e o cartão central de 400 com os chips removíveis e "Limpar filtros".
- [ ] `#carregando`: cabeçalho de coluna com bolinha + nome reais e contagem em esqueleto;
      1 a 3 esqueletos de cartão por coluna; sem spinner.
- [ ] `#lista`: cabeçalho sticky de 36, linhas de 40, colunas e larguras da 6.3.1, Valor em
      mono à direita, "Sem valor", atrasado em vermelho com "· atrasado", ação só no hover.

### 6.4 Automações (`#automacoes`)

> **Mockup:** `automacoes.html`. **Prints:** `automacoes-claro.png`, `automacoes-escuro.png`,
> `automacoes-alternativas.png` (`?avatar=quadrado&etapa=emoji&iniciais=neutro&fonte=inter&forma=whatsapp&numeros=mono&contador=pilula`),
> `automacoes-alternativas-escuro.png` (`?tema=dark&etapa=tinta&avatar=lider&forma=whatsapp&largura=420`).
> **Estados (v5):** `automacoes.html#lista` (lista de fluxos, 6.4.0), `#erro` (nó com erro de
> configuração), `#desligada` e `#executada` (histórico de uma execução, 6.4.1); prints
> `automacoes-<estado>-claro.png` / `-escuro.png`. Na lista, as linhas levam a esses estados e
> o "‹ Automações" do editor volta para `#lista`.
> Substitui a pele do editor de **Automações em fluxo** (Intranet → Inteligência →
> Automações). Não mexe nas regras nativas do Chatwoot nem no catálogo "Ações da IA".

#### 6.4.0 Lista de fluxos (`Lista.vue:159-265`, mockup `automacoes.html#lista`)

"Do sistema" usa a mesma pele, sem desenho próprio.
- Cabeçalho 52 (`.cab-pag`): "Automações" 16/600 + dica 13 `--rh-text-3` (`FLUXOS.DICA`,
  trunca) + busca 224 + "Novo fluxo" primário com `plus` à direita.
- Abas 44 sublinhadas em `--rh-text-1` sobre `--rh-canvas` (sem o fundo da `AbasIntranet`):
  "Meus fluxos" / "Do sistema" com a contagem 12 `--rh-num-font` `--rh-text-3`; "Dados de
  exemplo" à direita (só mockup).
- Corpo com padding 16 e gap 16. Quatro números em grade de 4 (gap 12), cartões com padding
  12 14: rótulo 12 `--rh-text-3` (`RESUMO.*`) + número 20/28 500 `--rh-num-font`
  `--rh-text-1` ("9 de 12" com "de 12" 12 `--rh-text-3`); Ligados · Execuções hoje · Esperando
  · Falharam (24h), este em `--rh-danger-fg` quando > 0.
- Tabela (pele `.tabela` da `base.css`) em caixa `--rh-card`, borda e raio 12. Cabeçalho 36 em
  `--rh-column`, 12/500 `--rh-text-2`; linhas de 56, hover `--rh-hover`. Colunas: chave 64
  (switch; desabilitada com title `PUBLIQUE_ANTES` ou "Corrija o passo com erro e publique
  para ligar") · Fluxo (nome 13/500 + 12 `--rh-text-3` "vN · publicada em dd/mm" ou "Rascunho
  · nunca publicado") · Gatilho 250 (ícone 14 em `--rh-node-gatilho` + rótulo 13
  `--rh-text-2`) · Status 132 (chip 20, raio 6, bolinha 6 `currentColor`: Ligada
  `--rh-success-*`, Desligada `--rh-chip-bg` / `--rh-text-2`, Erro `--rh-danger-*` com o
  motivo no title; substitui os selos ok/falhou/desligado) · Última execução 150 (12
  `--rh-num-font` `--rh-text-2`; relativo até 24 h, depois "ontem hh:mm" / "dd/mm hh:mm";
  falha recente "09:40 · falhou" em `--rh-danger-fg`; "Nunca rodou" sans `--rh-text-3`) · Hoje
  96 à direita (13/500 mono; 0 em `--rh-text-3` 400; a barrinha azul `n-blue-9` do "Hoje /
  limite" sai e o limite vai para o title e o painel do QUANDO) · ⋯ 44 no hover.
- A coluna "Esperando" sai da tabela (está no cartão de número). A linha abre o editor; o
  fluxo com falha abre a última execução.

**Casca:** trilho (Intranet ativa) + menu da Intranet com Operação e Gestão recolhidos e
Inteligência aberto, "Automações" ativo com contador 12 (6.0). Canvas de 822 a 1440 com o
painel do passo aberto (340).

**Exemplo do mockup:** QUANDO "Contrato assinado (ZapSign)" · Só na caixa Comercial →
SE "Etiqueta do lead contém Auxílio-acidente" (sim desce; não → SENÃO "Parar") → ENTÃO · 1
"Pedir documentos do auxílio-acidente" (selecionado) → ESCOLHA "Escolha por valor" pela
Origem · 3 casos + outro: o caso "anúncio" desce pelo eixo (rótulo mono no conector);
"CASO · INDICAÇÃO" → "Atribuir a uma pessoa · Camila Rocha · advogada"; "CASO · BALCÃO" →
"Mover etapa · para Documentos"; "OUTRO" → "Parar · Nenhum caso bateu." → ENTÃO · 2
"Atribuir a uma pessoa · Larissa Prado · SDR" (avatar LP). A prévia do painel diz
"Oi, Gilmar!" (o Gilmar Souza de Conversas está em Documentos · Auxílio-acidente · Larissa).

**Zoom:** com o nó de 440 e o padding 16, cinco passos mais os ramos não cabem em 900. O
mockup abre em "ajustar à tela" a **90%** (a barra mostra "90%"). Medir os nós como 440 a
100%, ou 396 no print.

Arquivos: `D/routes/dashboard/captain/automacoes/Editor.vue:305-480`, `Quadro.vue:58-122`,
`NoPasso.vue:151-229`, `fluxo.js` (layout). Ramon. **O motor não muda.**

- **Cabeçalho, 52** (padding 0 16):
  - "‹ Automações" (voltar, 13/500 `--rh-text-2`) + divisor vertical 1×20 `--rh-border`;
  - nome editável 16/600 + selo de versão (chip mono "v3") + selo de estado: "Rascunho"
    (chip neutro com bolinha `--rh-text-3`) ou "Publicado" (`--rh-success-*`) + chip
    "🔒 Só admin" (torna visível a trava atual: só admin edita);
  - alertas âmbar como hoje;
  - à direita: chave "Ativa" (switch 20×36, trilho `--rh-accent` quando ligado) · divisor ·
    Versões (ghost só ícone `history`, `aria-label` "Versões") · "Testar" (ghost com
    `flask-conical`; o rótulo do hub "Testar com um lead…" vai para o tooltip) · indicador
    **"✓ Salvo"** / "Salvando…" (`role="status"`, `check` 12 + 12 `--rh-text-3`, title "O
    editor salva sozinho a cada alteração") · "Publicar v4" (primário, `upload`).
  - **Sem botão "Salvar":** o editor salva sozinho (`Editor.vue`, `salvarSeguro` + autosave;
    i18n `EDITOR.SALVANDO` "salvando…").
  - **"Limite por dia" (pergunta 8, decidida pelo Eduardo em 07/12): no passo QUANDO**, a opção
    (a) abaixo. A (b), no cabeçalho, foi reprovada e fica só como registro. As duas estão desenhadas (`automacoes.html#limite-quando` e `#limite-cabecalho`,
    prints `p8-quando-claro.png`, `p8-cabecalho-claro.png`, `p8-comparacao.png`). O padrão
    (`automacoes.html`, prints `automacoes-*`) ainda não mostra o limite em lugar nenhum.
    Fato do código que pesa na escolha: `limite_dia` é coluna do Fluxo (`fluxo.rb:20/39`),
    separada da versão; salva na hora pelo `salvarSeguro`, como a chave Ativa
    (`Editor.vue:237`), sem passar pelo Publicar. A contagem do dia (`execucoes_hoje`) ignora os
    testes (`ensaio: false`) e zera à meia-noite de São Paulo (`ZONA`, `fluxo.rb:9/37-39`); atingido o
    limite, o disparo pula a execução (`disparo.rb:29/64`). As duas opções são só front, sem
    backend nem migração.
    - **(a) No passo QUANDO** (`#limite-quando`): no painel de 340 do gatilho, depois de "Quando
      roda" e "Só nestas caixas" (rótulos do `ConfigGatilho.vue`), um divisor e o bloco "Limite
      por dia": campo numérico de 72 + "execuções por dia" + "Hoje: 7 de 20" (12, números em
      `--rh-num-font`). Duas ajudas embaixo: "Chegou no limite, o fluxo não roda mais até a
      meia-noite. Testes com um lead não contam. Vazio = sem limite." e, com `zap`, "Vale para o
      fluxo inteiro e na hora, sem publicar (como a chave "Ativa")" (obrigatória: os outros
      campos do painel vão para o rascunho e só valem ao publicar). No nó QUANDO entra a linha
      12 `--rh-text-3` com `gauge` "até 20 por dia · 7 hoje", para o limite não ficar
      escondido. Ganhos: cabeçalho folgado, nome inteiro, "Só admin" com texto. Custos: é
      preciso clicar no gatilho para mudar o limite, e um valor que vale na hora fica no meio de
      campos que só valem ao publicar.
    - **(b) No cabeçalho** (`#limite-cabecalho`): a chave e o limite numa caixinha de 32 com
      borda `--rh-border` e raio 8, no lugar da chave sozinha: "[chave] Ativa | até [20] /dia".
      Campo de 44×24, title "Limite por dia… Hoje: 7 de 20. Zera à meia-noite; testes com um lead
      não contam. Vazio = sem limite"; `aria-label` do grupo "Valem na hora, sem publicar". Para
      caber a 1440 com o menu aberto (área de 1162): "Só admin" vira só o cadeado (chip de 20,
      rótulo no title e no `aria-label`); o nome encolhe até 160 e trunca, com o nome inteiro no
      title; o uso do dia sai da linha e fica só no title. Versões continua só ícone; Testar,
      Salvo e Publicar ficam como estão. Ganhos: o limite sempre à vista, ao lado do outro
      controle que vale na hora, com edição direta como no hub de hoje. Custos: cabeçalho no
      limite (o nome do exemplo cabe com ~30 de sobra; nomes longos truncam), "Só admin" perde o
      texto e o uso do dia só aparece no tooltip.
    - Se o Eduardo escolher (a), a linha do nó entra na rota padrão e os prints `automacoes-*`
      são refeitos. Se escolher (b), o cabeçalho de `#limite-cabecalho` vira o padrão e o aceite
      "nada cortado a 1440" passa a permitir o nome truncado com title. Nenhuma das duas desenha
      ainda o estado "limite do dia atingido" (ex.: "20/20 hoje" em âmbar).
- **Canvas:** `--rh-canvas` com pontos de 1,2 px `--rh-border-strong` a cada 24 px
  (hoje 20 e `--slate-6`). Ao abrir, o fluxo fica centrado ("ajustar à tela").
  - **Barra flutuante** embaixo à esquerda (pele `--rh-surface` + borda, padding 3, raio 8):
    "+ Adicionar passo" · divisor · − zoom atual (12 tabular; "90%" no mockup) + · Ajustar à
    tela (botões 28).
    O "Adicionar passo" sai do canto superior esquerdo, onde colidia com o rótulo QUANDO.
  - **Minimapa** embaixo à direita, 168×112, mesma pele; passo selecionado em `--rh-accent`,
    área visível com borda `--rh-text-3` + `--rh-accent-tint-weak`.
  - Etiqueta "Dados de exemplo" (só mockup) em cima à direita.
- **Rótulos de seção acima de cada nó**, alinhados à esquerda do nó, 6 acima: 11/600 caps
  `--rh-text-3`, "QUANDO", "SE", "ENTÃO · 1", "ESCOLHA", "ENTÃO · 2", "SENÃO"…
- **Nó**, largura **440** (hoje 212; ajustar o espaçamento em `fluxo.js`). Antes do PR 8:
  ★ ao abrir, multiplicar o x salvo por 440/212 **só no front** (o próximo save grava
  escalado, sem migração); a alternativa é um nó de 320.
  - `--rh-card`, borda `--rh-border`, raio 12, padding 16, `--rh-shadow-xs`;
  - bloco de ícone 40, raio 10, `--rh-sunken`, ícone 20 na cor do tipo:

    | Tipo | Cor | Token |
    |---|---|---|
    | Gatilho | #4F46E5 | `--rh-node-gatilho` |
    | Condição | #7C3AED | `--rh-node-condicao` |
    | Mensagem | #0284C7 | `--rh-node-mensagem` |
    | Etapa/etiqueta | #0D9488 | `--rh-node-etapa` |
    | Atribuir | #C026D3 | `--rh-node-atribuir` |
    | Esperar | #525252 | `--rh-node-esperar` |
    | IA | `--rh-ia` | |

    No escuro: as mesmas cores clareadas com `color-mix(… 60%, white)`;
  - ícones por tipo: gatilho ZapSign `signature` · condição `filter` · mensagem `send` ·
    etapa `kanban` · atribuir `user-plus` · parar `octagon-x` (cor de "esperar");
  - título 14/500 `--rh-text-1` = o "Nome do passo" quando preenchido; vazio = o nome da
    ação ("Mover etapa", "Atribuir a uma pessoa"). Sai o cabeçalho pequeno de dentro do nó
    (`CABECALHO.*`): o rótulo ENTÃO · N já cumpre esse papel;
  - detalhe 13 `--rh-text-2` em até 2 linhas, ou chip de etiqueta (5.4) / chip de etapa,
    ou mini-avatar **20** + nome;
  - "⋯" ghost 24 no canto superior direito; hover do nó: borda `--rh-border-strong`;
  - o gatilho perde o `border-l-4` azul (o rótulo QUANDO já diz).
- **Ramo da condição:** o SE sempre tem saídas "sim" e "não" (rótulos mono 11/500
  `--rh-text-3`). "sim" desce pelo eixo; "não" sai do meio do nó para a direita (linha
  horizontal de 32 `--rh-border-strong`) até o rótulo "SENÃO" e um **nó terminal compacto
  de 204** ("Parar" · "Encerra a execução aqui.": padding 8×10, bloco de ícone 28 raio 8,
  título 13/500, detalhe 12). O grupo (440 + 236) fica centrado.
- **Escolha por valor** (`fluxo.js:391`, N casos + "outro"): ícone `git-fork` na cor de
  condição; título "Escolha por valor"; detalhe "pela <campo (chip)> · N casos + outro". O 1º
  caso desce pelo eixo, com o rótulo mono no conector. Os outros e o "outro" saem do meio do
  nó para a direita: stub de 16, tronco vertical, tique de 16, tudo em 1 px
  `--rh-border-strong`. Cada saída vai a um nó compacto de 204 (o mesmo do SENÃO), um
  embaixo do outro com 28 de espaço, com o rótulo 11/600 caps em cima: "CASO · <rótulo>" e
  "OUTRO". O grupo continua com 440 + 236.
- **Conector:** linha 1 px `--rh-border-strong`, altura 56, com botão "+" redondo 24
  (`--rh-surface`, borda `--rh-border`, `plus` 14 `--rh-text-2`) e **seta esmaecida** no pé
  (chevron 5 px, borda 1 px `--rh-border-strong`). O último conector (40) só tem o "+".
  Caminho executado: 2 px `--rh-success-fg` (6.4.1); selecionado `--rh-accent`.
- **Nó de mensagem ao cliente:** traz sempre a linha 12 `--rh-warning-fg` com `file-pen-line`
  "Vai como rascunho: alguém da equipe envia." É a regra atual, agora visível.
- **Painel do passo, 340** (`--rh-col-painel`, `--rh-surface`, borda esquerda):
  - cabeçalho: bloco de ícone 32 (raio 8, `--rh-sunken`, cor do tipo) + tipo do hub
    "Rascunho com texto fixo" 14/600 + "Mensagem ao cliente · passo 3" 12 `--rh-text-3` + X;
  - trava âmbar: caixa `--rh-warning-bg`, raio 8, padding 10×12, `shield-check`
    `--rh-warning-fg`, texto 12/18 `--rh-text-1` = a string atual do hub
    `PAINEL.AVISO_RASCUNHO` ("Sai como nota **RASCUNHO** na conversa. Quem envia é uma
    pessoa."), sem mudar a i18n;
  - campos (rótulo 12/500 `--rh-text-2`, 6 acima do controle, 16 entre blocos): "Nome do
    passo (opcional)" · "Onde o rascunho fica" (seletor) · "Texto" (textarea 172) + "Clique
    numa variável para inserir no texto." + chips mono `{nome}` `{nome_completo}`
    `{responsavel}` `{tese}` `{etapa}`;
  - **"Como chega na conversa"** (sugestão nova, não existe no hub; seção 10, decisão menor h): prévia sobre
    `--rh-canvas` com a bolha de nota "Rascunho · Automação" e os botões "Descartar"
    (secundário xs) e "Colocar na resposta" (primário xs, `text-cursor-input`): o texto vai
    para a caixa de resposta, onde a pessoa revisa e envia. Nunca um "Enviar" direto no
    rascunho (mesma regra do cartão do Assistente, 6.5.4). É onde D10 e D11 aparecem nesta tela;
  - rodapé 44 com borda em cima: "Duplicar" (ghost) e "Excluir passo" (ghost perigo).
  - O campo "Título do rascunho (opcional)" do hub continua: **não desenhado no mockup**,
    fica abaixo de "Onde o rascunho fica". A variante "Do sistema · só leitura" segue como hoje.
- **Estados do nó:** selecionado (borda `--rh-accent` + `--rh-ring`), com erro (borda
  `--rh-danger-fg` + texto do erro 12 abaixo, nunca só cor), desabilitado (opacidade 50%).
- **Com erro de configuração** (mockup `automacoes.html#erro`: fluxo nunca publicado, o
  ENTÃO · 2 "Atribuir a uma pessoa" sem pessoa):
  - nó: borda `--rh-danger-fg`; selecionado também, anel `0 0 0 4px --rh-danger-bg` (o erro
    vence o azul); detalhe vazio em `--rh-text-3` ("Ninguém escolhido") e, abaixo, 12/16
    `--rh-danger-fg` com `circle-alert` 12 e o texto da `validar.js` ("Falta preencher a
    pessoa."); no minimapa, o passo em `--rh-danger-fg`;
  - cabeçalho: no lugar de "v3" + "Rascunho", o chip "Nunca publicado"
    (`EDITOR.SELO_NUNCA`); a chave fica `disabled` (opacidade .5, `not-allowed`) e o rótulo
    "Ativa" vira o motivo: botão 13/500 `--rh-danger-fg` com `circle-alert` 14 + "Corrija N
    passo(s)" (title "Para ativar, corrija N passo(s) marcado(s) em vermelho no quadro e
    publique", `aria-describedby` na chave; o clique foca o 1º nó com erro). "Publicar vN"
    desabilitado com title `EDITOR.ERROS_TITULO` + `ERROS_NOS`. O nome do fluxo pode encolher
    (mín. 160) e truncar a 1440;
  - painel do passo: caixa vermelha (fundo `--rh-danger-bg`, `circle-alert`
    `--rh-danger-fg`, 12/18 `--rh-text-1`, `role="alert"`) "**Falta preencher a pessoa.**
    Enquanto isso, o fluxo não pode ser publicado nem ligado."; o campo com erro leva borda
    `--rh-danger-fg`, `aria-invalid`, `aria-describedby` e a ajuda "Escolha uma pessoa." em
    vermelho com `circle-alert` 12.
- **Desligada** (mockup `automacoes.html#desligada`): chave `aria-checked="false"` e rótulo
  "Desligada". Logo abaixo do cabeçalho, faixa neutra de 40 (padding 0 12 0 16,
  `--rh-sunken`, borda inferior): `power-off` 16 `--rh-text-2` + "**Desligada — nada vai
  rodar.**" 13/600 `--rh-text-1` + frase 13 `--rh-text-2` (trunca) sobre o que deixa de
  acontecer pelo gatilho ("Contratos assinados enquanto ela estiver desligada não passam por
  este fluxo.") + "Ligar" (secundário xs, `power`). Neutra, não âmbar: desligar é escolha.
  Canvas e minimapa a 50%, editáveis, sem passo selecionado. Sem seleção, o painel de 340
  mostra "Execuções recentes" (`EDITOR.EXECUCOES`, subtítulo `EDITOR.SELECIONE`): itens de 48
  (padding 6 8, raio 8, hover `--rh-hover`) com `circle-check` `--rh-success-fg` /
  `circle-x` `--rh-danger-fg` 16, nome do lead 13/500, resumo 12 `--rh-text-3` ("Falhou em
  <passo>", "Concluída · 5 passos") e hora 12 mono à direita (o clique abre a execução);
  vazio = `EDITOR.SEM_EXECUCOES`; embaixo, aviso "Desligada desde <data>". A confirmar com o
  Eduardo: eventos com o fluxo desligado não são reprocessados ao religar (a frase promete) e
  se o hub guarda a hora em que foi desligado (seção 10, decisão menor f).
- **Entrada:** só na inserção de nó novo, fade + 8 px em 160 ms. Ao abrir o editor, nada anima.
- **Specs:** 18 em `captain/automacoes/specs/` (incluindo `i18n.spec.js`, que confere
  en×pt).
- **Não desenhado no mockup:** nó desligado sozinho (`.no.is-off`), o estado "limite do dia
  atingido", o escuro das duas opções do limite e o "Título do rascunho"; clicar num nó não
  troca o painel.

#### 6.4.1 Execução (`Execucao.vue`, mockup `automacoes.html#executada`, #4821 que falhou)

- Cabeçalho 52: voltar + divisor + "Execução #id" 16/600 + chip de status mono (`COR_STATUS`:
  falhou = `--rh-danger-*` com `circle-x`; concluída = `--rh-success-*`; esperando =
  `--rh-warning-*`; rodando/cancelada = neutro) + chip mono "vN" (ou "rascunho") + intervalo
  12 `--rh-num-font` `--rh-text-3` ("04/12 18:20:04 → 18:20:06", `EXECUCAO.INTERVALO`) + chip
  "Só leitura" (`eye`) e, se for ensaio, chip "ensaio". À direita: nome do fluxo 12
  `--rh-text-3` + "Voltar a editar" (secundário, `pencil`).
- Quadro igual ao editor, só leitura: sem "+" nos conectores, sem "Adicionar passo", sem ⋯.
  Cada nó que rodou mostra hora 11/500 `--rh-num-font` `--rh-text-3` + `circle-check` 16
  `--rh-success-fg` (ou `circle-x` 16 `--rh-danger-fg`, com a hora também em vermelho). Nó que
  falhou: borda `--rh-danger-fg` + o erro da trilha. Conector percorrido: 2 px
  `--rh-success-fg`, seta na mesma cor, rótulo de saída `--rh-success-fg` 600. Ramos não
  percorridos e o que vem depois da falha: opacidade .35.
- Painel 340 "Caminho percorrido" (`EXECUCAO.CAMINHO`; `route` 16 num bloco de 32 em
  `--rh-success-bg/fg`; subtítulo "vN · início → fim" mono 12): cartão do lead (borda, raio 12,
  padding 10 12, av 28 + nome 13/500 + "Lead #id · tese" 12 `--rh-text-3` + "Abrir"
  secundário xs); trilha com bolinha de 10 (`--rh-success-fg` ok, `--rh-danger-fg` erro,
  vazada com anel `--rh-border-strong` para o que não rodou), linha vertical de 1
  `--rh-border-strong`, título 13/500, detalhe 12 `--rh-text-2` (erro em `--rh-danger-fg`) e
  hora 12 mono `--rh-text-3` à direita; aviso no fim (esperando = `EXECUCAO.ESPERANDO_ATE` em
  âmbar; erro = "O que rodou antes do erro continua valendo…"). Rodapé 44: "Ver na conversa"
  (ghost). A confirmar com o Eduardo: o motor não desfaz os passos anteriores a uma falha (é o
  que o aviso afirma; seção 10, decisão menor g).

**Aceite da 6.4 contra os prints** (`automacoes-*.png`):
- [ ] Cabeçalho 52 com voltar, nome, v3, Rascunho, Só admin, chave Ativa, Versões, Testar,
      "✓ Salvo", Publicar v4 (sem botão Salvar); nada cortado a 1440 com o menu aberto.
- [ ] Rótulos QUANDO / SE / ENTÃO · N / ESCOLHA / SENÃO / CASO · … / OUTRO 11/600 caps; nós de
      440 (396 no print a 90%) com bloco de ícone 40 na cor do tipo e padding 16; nó terminal
      "Parar" de 204 à direita do SE com "não"; Escolha com o 1º caso no eixo e os outros em
      nós de 204 à direita, presos ao tronco.
- [ ] Conectores de 1 px com "+" redondo e seta; nó selecionado com borda azul + anel; nó de
      mensagem com "Vai como rascunho: alguém da equipe envia."
- [ ] Grade de pontos de 24; barra flutuante embaixo à esquerda; minimapa embaixo à direita.
- [ ] Painel do passo de 340 com trava âmbar, campos, variáveis em mono e prévia.

**Aceite dos estados da 6.4 contra os prints** (claro e escuro):
- [ ] `#lista`: cabeçalho 52 com busca e "Novo fluxo +", abas "Meus fluxos 12 · Do sistema 9",
      4 números (Falharam em vermelho), tabela de linhas de 56 com chave, gatilho com ícone,
      selo Ligada/Desligada/Erro, última execução em mono ("09:40 · falhou" em vermelho) e Hoje
      à direita.
- [ ] `#erro`: chip "Nunca publicado", chave bloqueada com "Corrija 1 passo" em vermelho,
      Publicar desabilitado; nó com borda e anel vermelhos e "Falta preencher a pessoa.";
      minimapa com a barra vermelha; painel com a caixa vermelha e o campo inválido.
- [ ] `#desligada`: chave off com "Desligada", faixa neutra de 40 com "Ligar", fluxo e
      minimapa a 50%, painel "Execuções recentes" com ✓/✗ e horas em mono.
- [ ] `#executada`: "Execução #4821" + "falhou" + intervalo mono + "Só leitura"; hora e ✓/✗ em
      cada nó; caminho em verde de 2 px; ramos não seguidos a 35%; sem "+"; painel "Caminho
      percorrido" com o lead, a trilha e "Ver na conversa".

### 6.5 IA

#### 6.5.1 Agente na conversa (`#ia-conversa`)

> **Mockup:** `ia.html#conversa`. **Prints:** `ia-conversa-claro.png`, `ia-conversa-escuro.png`,
> `ia-conversa-alternativas.png`. As quatro sub-telas da IA usam a mesma query de
> alternativas: `?bolha=azul&forma=whatsapp&recebida=cinza&ia=violeta&avatar=quadrado&painel=linhas&quematende=faixa&arrasto=tracejado&pct=fatia&status=dropdown&avancar=sem&naolida=azul&iniciais=neutro&largura=420&identidade=centralizada`.

Mostrado na caixa do escritório: a IA de andamento (#371) consulta o ADVBOX. Casca, lista,
cabeçalho, caixa de resposta e painel de cliente ADVBOX são os da 6.2 (mesmas peças). No
mockup, a lista e o painel vêm de `conversas.html#escritorio`, com o Osmar Pereira no lugar
da Rosângela (chip "Meu processo", sem a tese; telefone "+55 48 99812-4410"; 2
`CartaoProcesso`) e o fio às 14:04/14:05/14:07 ("Atualizado hoje, 14:05"). Cabeçalho com
"Resolver" direto, identidade compacta, Helena Duarte e contagens 13 / 8 / 1 / 52 com
segmentado 2 / 3 / 8, como a 6.2.
No topo do fio, só no mockup, o selo "Rastro e cartão não existem no hub: referência visual".

**Rastro (eventos de sistema):**
- linha central, **texto 12 `--rh-text-2` solto, sem fundo** (como a LiderHub, q_085),
  altura mín. 20;
- ícone 16: avatar da IA `--rh-ia` (quadrado raio 4) ou o ADVBOX (quadrado 16 raio 3,
  `--rh-card` com contorno 1 px `--rh-border-strong` e letra 9/600);
- gap 6; `check` 12 `--rh-ia-check` no fim;
- ponto médio " · " entre sistema e ação;
- 12 acima e abaixo.
- Sequência real a mostrar:
  1. "IA leu a mensagem ✓";
  2. "Consultando o ADVBOX…" (spinner 12: anel `--rh-sunken` + arco `--rh-accent`,
     `--rh-spin`), que é **substituída no lugar** por "Consultou o ADVBOX · andamentos do
     processo ✓" (no Comercial, o mesmo padrão: "IA anotou a DCB: 14/03/2025 ✓");
  3. cartão do processo;
  4. resposta;
  5. "Guardou Próxima perícia: 12/01, 9h ✓".
- **Ponto de extensão:** estender `D/components-next/message/bubbles/RamonEvent.vue` com
  tipos novos (`tool_lida`, `tool_advbox`, `dado_guardado`), emitidos por
  `app/services/ramon/evento_inline.rb`. Reaproveita a montagem em `Message.vue:682`,
  sem fork novo. A pele deixa o iris e fica neutra. Doc/coach seguem com a mesma pele
  (o coach mantém o âmbar só no ícone).
- **Os eventos não existem hoje** para leitura/consulta/guarda. Backend no mesmo pacote,
  PR separado.

**Cartão de ferramenta (processo):**
- largura até 440, centralizado no fio;
- `--rh-card`, borda `--rh-border`, raio 12, padding 16, `--rh-shadow-xs`;
- cabeçalho: logo ADVBOX 20 (raio 5) + gap 12 + "Processo 5004321-18.2025.4.04.7207"
  14/500 mono (na versão de painel, a linha da tese fica recuada 32, alinhada ao número);
- bloco interno: margem 12 0 0, `--rh-sunken`, raio 10, padding 12. Bolinha 6
  `--rh-accent` + "Perícia médica designada" 13/600; abaixo, recuado 14, "12/01/2027, às
  9h · Justiça Federal, Tubarão/SC" 12 `--rh-text-2`.
- Componente novo `R/components/conversation/CartaoProcesso.vue`, reusado no painel de
  cliente ADVBOX (lá sem o prefixo "Processo", com linha da tese e rodapé a 12 do bloco:
  6.2 item 7).
  Mockup: `.cproc` em `base.css`.

**Resposta da IA:**
- bolha enviada normal (verde) com avatar `--rh-ia`;
- exemplo de texto: "Oi, seu Osmar! Tem novidade, sim: a perícia médica foi marcada
  para 12/01, às 9h, na Justiça Federal de Tubarão. Quer que eu mande a lista do que levar?";
- **streaming:**
  - a bolha nasce no tamanho final, quando o backend souber o tamanho; se não souber,
    cresce sem animar a altura;
  - palavras novas entram em `--rh-text-3` e escurecem para `--rh-text-1` em 100 ms;
  - ✓✓ só no fim.
  - O streaming só vale se o canal entregar parcial. Se não entregar, a bolha nasce
    completa. **Não inventar streaming no backend.**

**👍/👎 na bolha da IA** (não existe; o FAQ de 1 clique A4 é outra coisa):
- na linha de fora da bolha, depois da hora e dos ✓✓: `thumbs-up` / `thumbs-down` 14
  `--rh-icon`, ghost 24, gap 4 (com D10 = whatsapp a hora vai para dentro e a linha fica
  só com os polegares; o avatar acompanha a base da bolha);
- visíveis só em mensagens da IA e só para a equipe (é interface interna);
- 👎 ativo: `--rh-danger-fg`;
- abre o popover "O que não funcionou?" (6.5.2).
- Ponto de extensão: ao lado de `RascunhoAcoes` em `Message.vue:189` (mesmo ponto de fork).

**Rascunho da IA:** `RascunhoCarimbo`/`RascunhoAcoes` continuam com a mesma lógica.
A nota do rascunho recebe a forma da bolha (raio 20) e o carimbo vira chip `--rh-warning-*`
"Rascunho da IA".

**Aceite da 6.5.1 contra os prints** (`ia-conversa-*.png`):
- [ ] Sequência no fio: pergunta → "IA leu a mensagem ✓" → "Consultou o ADVBOX · andamentos
      do processo ✓" → cartão do processo (440, número em mono) → resposta verde com avatar
      petróleo, hora, ✓✓ e 👍/👎 → "Guardou Próxima perícia: 12/01, 9h ✓" → nova pergunta →
      "Consultando o ADVBOX…" com spinner (o estado em andamento; vira "Consultou…" no lugar).
- [ ] Eventos neutros (texto 12 `--rh-text-2` sem fundo, ícone 16, check `--rh-ia-check`):
      nada em iris.
- [ ] Cabeçalho, caixa de resposta e painel idênticos aos da 6.2.

#### 6.5.2 Aprendizado por feedback (`#ia-aprendizado`)

> **Mockup:** `ia.html#aprendizado`. **Prints:** `ia-aprendizado-claro.png`,
> `ia-aprendizado-escuro.png`, `ia-aprendizado-alternativas.png`.
> **Onde vive:** aba nova "Avaliações" (chip "novo") na faixa de abas de **Intranet →
> Inteligência → Assistentes** (6.0 item 4), ao lado de Assistentes · Regras gerais · Skills ·
> Ações da IA · Caixas. Selo "Não existe no hub: referência visual" à direita da faixa.
> Liga ao que existe: Assistentes → Regras e Testar → Casos de teste.

> **Não existe no hub.** O hub tem Regras, Skills, Testar (casos) e Histórico em
> Intranet → Inteligência. Não tem fila de feedback, ajuste automático de regras nem
> versões publicáveis do assistente. Tratar como **referência visual** para quando
> existir. Sem backend nesta frente.

**Quem faz o quê (Eduardo, 06/12):** qualquer pessoa da equipe dá 👍/👎 e o motivo; a IA propõe
a regra; **só o Eduardo aprova e publica** a regra nova (até lá vale a versão no ar). A IA não
tem nome próprio: "IA" (o "IA do Comercial" do mockup diz de qual caixa ela é, não é nome).

Página em `--rh-canvas`, padding 24 16: título "Aprender com feedback" 24/600 centrado +
subtítulo 14 `--rh-text-2` "Qualquer pessoa da equipe avalia a resposta; a IA propõe a regra e
ela só vale depois que o Eduardo publica."; stepper; três cartões lado a lado (`flex: 1`, máx. 360, altura 566,
gap 24, padding 20, `--rh-card`, raio 16, `--rh-shadow-pop`), cada um com um rótulo sobre a
borda superior ("1 · NA CONVERSA", "2 · AVALIAÇÕES", "3 · PUBLICAR": pílula 20, fundo
`--rh-canvas`, contorno `--rh-border`, 11/600 caps `--rh-text-3`).

Stepper:
- círculo 24 + rótulo 14/500, sem conector, gap 40;
- pendente: círculo `--rh-sunken` com número `--rh-text-2` (sobre sunken, regra da 5.3);
- ativo: círculo `--rh-text-1` com número `--rh-surface`;
- concluído: círculo `--rh-success-fg` com `check` em **`--rh-surface`** (branco reprova
  contraste sobre #2DD4BF no escuro).
- Rótulos: "A equipe avalia" · "A IA propõe o ajuste" · "Você publica" (o "você" é o
  Eduardo, o único que publica). O print mostra 1 e 2 concluídos e o 3 ativo (antes de publicar).
- O 3º passo é humano, por causa do princípio de aprovação.

1. **Cartão "Na conversa"**: cabeçalho "Joel Machado" + "Comercial · hoje"; mini-fio com a
   pergunta do cliente ("Quero falar com um advogado, por favor.") e a resposta ruim da IA
   ("Posso resolver isso por aqui mesmo, sem advogado.") com o 👎 ativo em `--rh-danger-fg`;
   abaixo, o **popover "O que não funcionou?"** (320, `--rh-pop`, raio 12, `--rh-shadow-pop`,
   padding 12, ancorado sob o 👎):
   - título 13/600;
   - chips de motivo (pílula 24, borda `--rh-border`, 12 `--rh-text-2`, gap 6, quebram
     linha): "Informação errada" · "Não entendeu o cliente" · "Tom inadequado" ·
     "Devia ter passado para a equipe" · "Prometeu o que não pode";
   - chip selecionado: `--rh-accent-tint`, borda `--rh-accent`, texto `--rh-accent-text`;
   - textarea 64 (`CAMPO` + `TEXTAREA`) com placeholder "O que a IA deveria ter dito?
     (opcional)";
   - rodapé à direita: "Cancelar" (secundário 28) e "Enviar" (primário 28);
   - depois de enviar, linha 12 `--rh-text-3` centralizada: "Obrigado. Isso ajuda a
     melhorar a IA."
2. **Cartão "Avaliações"** ("IA do Comercial · últimos 7 dias" 12 `--rh-text-3`):
   - chips de contagem sem borda: "0 positivas" (neutro), "1 negativa" (`--rh-danger-*`),
     "1 aguardando ajuste" (neutro);
   - primário "Propor ajuste com as avaliações" (`wand-sparkles`);
   - linha de origem (bloco `--rh-canvas`, raio 10, 12): 👎 + "**Larissa Prado** em Joel
     Machado · 16:02" + o motivo entre aspas;
   - linha de atividade: spinner "Lendo as avaliações…" → `check` "Ajuste proposto com 1
     avaliação";
   - **diff de regras:** caixa com borda `--rh-border`, raio 10. Cabeçalho "Regras" 13/600
     + "+1" `--rh-success-fg` + "−0" `--rh-text-3`. Regra existente 12 `--rh-text-2`
     ("Nunca prometer resultado do processo."). Regra nova com fundo `--rh-success-bg`,
     raio 6, texto `--rh-success-fg` "+ Se o cliente pedir para falar com um advogado,
     passar para a equipe."
3. **Cartão do assistente com versões:**
   - avatar `--rh-ia` 32 + "IA do Comercial" 14/600 + "Assistente · Auxílio-acidente" 12
     `--rh-text-3`;
   - dois blocos 48 lado a lado (raio 8): "No ar · versão 3 / 12 regras" (borda
     `--rh-border`) e "Vai ao ar · versão 4 / 13 regras" (`--rh-accent-tint-weak`, borda
     `--rh-accent` a 30%);
   - frase 13 `--rh-text-2`: "A partir da próxima conversa, a IA passa para a equipe
     quando o cliente pedir um advogado.";
   - trava 12 `--rh-text-3` com cadeado: "Só o Eduardo publica. Até lá, vale a versão 3."
     (no hub, a permissão de publicar é só dele; avaliar é de todos);
   - primário "Publicar versão 4" + secundário "Testar com os casos" (`flask-conical`); com o
     cartão estreito (1280), "Testar com os casos" quebra para a linha de baixo (wrap);
   - rodapé (borda em cima): "Depois de publicar:" + selo `--rh-success-*` "✓ No ar · versão 4"
     (o primário vira esse selo depois do clique).
   - Toda alteração de regra que muda o que a IA diz ao cliente segue o gate do Eduardo.

**Aceite da 6.5.2 contra os prints:** faixa de abas com "Avaliações" sublinhada; título
24/600; stepper 2 concluídos + 1 ativo; três cartões de mesma altura com rótulos na borda;
popover com o motivo selecionado em azul translúcido; diff com a regra nova em verde
translúcido; blocos de versão com o "Vai ao ar" em azul 5%.

#### 6.5.3 Dados que a IA anota (`#ia-dados`)

> **Existe em parte.** A Memória do contato (onda A5) está **desligada**; a `QualificacaoViva`
> existe. O cartão abaixo vai no painel do lead, depois do Resumo da IA, **só quando a
> A5 for ligada**. Sem backend novo nesta frente.

> **Mockup:** `ia.html#dados` (caixa Comercial, Joel Machado). **Prints:** `ia-dados-claro.png`,
> `ia-dados-escuro.png`, `ia-dados-alternativas.png`, `index-ia-dados.png`. Casca, cabeçalho
> (a 502, regra de recolhimento), caixa de resposta e painel do lead são os da 6.1: ETAPA e
> VALOR grandes (D4 = híbrido; com `painel=linhas`, Etapa `columns-3` e Valor
> `circle-dollar-sign` entram em ATENDIMENTO), telefone "+55 47 99654-2281", Valor "Sem valor".
> **Só para os 4 itens caberem na primeira dobra**, o mockup tira de ATENDIMENTO Protocolo,
> Time, Prioridade, Canal e Closer, mostra o Resumo da IA em 2 linhas, deixa CASO recolhido e
> omite "Próximo passo" e "Documentos". No hub vale a ordem completa da 6.1.8, com este
> cartão depois do Resumo da IA. Cabeçalho como a 6.1 (Joel com a IA ⇒ pílula "Pendente"
> neutra + "Abrir"), lista na vista Pendentes (24 / 9 / 3 / 31, segmentado 0 / 8 / 9),
> identidade compacta (D22, decidida) e abas na ordem atual. Com a compacta os 4 itens cabem
> na 1ª dobra; com `identidade=centralizada` o 4º ("Data do acidente") fica abaixo e o painel rola.
> A lista tem o ghost `panel-left` da D24 (o mesmo de `ia.html#conversa`).

- **Cartão** `CARTAO`, cabeçalho: avatar `--rh-ia` 20 + "O que a IA anotou" 14/600 + selo
  âmbar "Só com a A5 ligada" (só no mockup).
- **Itens:** altura 56, raio 10, borda `--rh-border`, padding 10 12, gap 8.
  - Quadrado 32 `--rh-accent-tint` com `check` 14 `--rh-accent-text`.
  - Rótulo "Anotado · CPF" 12 `--rh-text-3`; valor **14/600** (mono para CPF/telefone,
    tabular para datas).
- **Exemplos:** "Anotado · Benefício" "Auxílio-acidente" · "Anotado · CPF"
  "•••.456.789-••" (**sempre mascarado** no painel) · "Anotado · Função na época" "Operador
  de prensa" · "Anotado · Data do acidente" "14/03/2025".
- **Item citado** quando a IA usa o dado numa resposta: `--rh-ring` por 1,2 s e saída em
  fade de 240 ms. O print estático mostra o anel no CPF com a marca "Usado às 09:12"
  (11/500 `--rh-accent-text`, à direita do item).
- **No fio:** a IA responde **sem repetir o número** ("o CPF que o senhor mandou ontem já
  está anotado aqui").
- **Entrada:** itens em cascata de 150 ms, `translateX(-16px)` → 0 + fade, 220 ms.
- **Evento no fio:** "Guardou Data do acidente: 14/03/2025 ✓" e "Guardou CPF e Função na
  época ✓" (6.5.1) ligam a conversa ao cartão.

**Aceite da 6.5.3 contra os prints:** itens de 56 (4 na 1ª dobra com D22 = compacta) com quadrado azul translúcido; CPF
mascarado em mono com anel e "Usado às 09:12"; eventos "Guardou…" neutros no fio; resposta
da IA sem o número do CPF.

#### 6.5.4 Assistente (`#assistente`)

> **Não existe no hub como página.** Existe o Copiloto do Chatwoot (lateral,
> `D/components-next/copilot/Copilot.vue`, com atalhos da banca A4). Se for feito, é uma
> **rota nova dentro de Intranet → Inteligência** (`R/helpers/navIntranet.js:169+`),
> **dentro da casca atual (trilho + menu da Intranet)**, reaproveitando o Copiloto como
> motor. Nunca como menu global. Referência visual apenas.

> **Mockup:** `ia.html#assistente` = **o painel do Assistente aberto sobre o Funil**.
> **Prints:** `ia-assistente-claro.png`, `ia-assistente-escuro.png`, `ia-assistente-alternativas.png`.
> **Página do Assistente (v5, desenhada):** `ia.html#assistente-inicio` (início),
> `#assistente-pensando` (consultando o ADVBOX) e `#assistente-rascunho` (resposta + rascunho
> para o cliente); rotas no index `#ia-assistente-inicio` etc.; prints
> `ia-assistente-inicio-claro/escuro/alternativas.png`, `ia-assistente-pensando-claro/escuro.png`,
> `ia-assistente-rascunho-claro/escuro/alternativas.png`. Continua "depois" (seção 9): o
> desenho está pronto para aprovar com o Eduardo.

**No mockup (painel sobre o Funil):**
- Menu da Intranet com o item novo **"Assistente"** em Inteligência (ícone `wand-sparkles`,
  porque `sparkles` já é o de Visão geral, + chip "novo"); Funil continua ativo.
- Funil com faixa de abas, cabeçalho e faixa de quadros (6.3). Com o painel aberto o
  cabeçalho fica só com título + resumo do quadro ("8 leads · R$ 28.800" no quadro
  Auxílio-acidente, sem quebrar linha; com D11 = mono, só os números em mono), busca **só
  ícone** (botão secundário 32, lupa), Filtros, botão **"Assistente"** (secundário com
  `sparkles`, pressionado: fundo `--rh-selected`) e "Novo lead +". Saem o segmentado de
  vista, "Últimos 30 dias" e CSV (não cabem em ~760). Conferido a 1440, 1366 e 1280: cabe e
  o "Novo lead" fica inteiro.
- Colunas com D20 = fatia: 2 · 25% / 3 · 38% / 3 · 38% (8 leads).
- **Painel de 400** à direita, altura inteira, `--rh-surface`, borda esquerda: cabeçalho de
  52 (avatar `--rh-ia` 28 com ✦, "Assistente" 16/600, ghost "Nova conversa"
  `square-pen` e X); fio com padding 16; caixa do pedido no pé (mín. ~96, textarea 44,
  anexo e microfone ghost 28, enviar 36 desabilitado) e a pílula "A IA pode errar. Confira
  os dados importantes." 12 abaixo.
- Sequência do print: pedido em bloco cinza à direita ("Mova a Rosana e o Jair para
  Qualificação e rascunhe um follow-up para a Rosana.") → "Pensou por 2,1 s ⌄" (sem
  "· N consultas": não houve) → "✓ Moveu o lead de etapa · Rosana Becker ⌄" → "✓ Leu a
  conversa · Rosana Becker ⌄" → cartão "Rascunho para Rosana Becker · WhatsApp Comercial"
  (fundo `--rh-canvas`, tabela `--rh-surface` com Conversa #209 · Comercial e Etapa
  Qualificação) esperando a pessoa → spinner "Movendo o lead de etapa · Jair Nunes…" (o
  Assistente segue numa ação que não fala com o cliente).
- No quadro: Rosana já em Qualificação com o chip "IA moveu · Desfazer" (quadrado
  `--rh-ia` com ✦) e o cartão do Jair **no ar** (D19), com a vaga aberta em Novo.

**Página inicial** (mockup `ia.html#assistente-inicio`):
- **Casca:** trilho + menu da Intranet com "Assistente" ativo + **coluna de histórico de 260**
  (`--rh-surface`, borda direita) + área da página. Histórico: cabeçalho de 44 (avatar
  `--rh-ia` 24 com `sparkles` + "Assistente" 14/600 + ghost "Nova conversa" `square-pen`),
  busca pequena "Buscar conversas…", grupos Hoje / Ontem / Últimos 7 dias (11/600 caps), itens
  com a pele do item de menu (32, 13/500, ativo `--rh-selected`) e rodapé com cadeado "Só você
  vê as suas conversas com o Assistente." (o Copiloto já guarda as conversas por usuário). A
  conversa em andamento mostra um spinner de 12 à direita; a que tem rascunho esperando,
  `file-pen-line` 14 `--rh-warning-fg`. Proposta do desenho: a alternativa é um ghost
  "Histórico" na faixa de 44 que abre a lista, sem a coluna (a 1440 a página fica com 902; a
  1280, com 742). Pendente com o Eduardo (seção 10, decisões menores).
- **Área:** `--rh-canvas`; no topo a faixa de 44 com o título da conversa ("Nova conversa" no
  início) à esquerda e o aviso de referência à direita (sem sino: 6.0 item 4).
- **Bloco central** (máx. 640, centrado, ~30 px acima do meio):
  0. **Pílula de aprovação** de 32 (`--rh-surface`, borda `--rh-border`, `--rh-shadow-xs`, 13
     `--rh-text-2`, avatar da IA 20): "Ele consulta e rascunha. **Nada vai ao cliente sem
     você.**" (2ª frase 500 `--rh-text-1`), no lugar do "Ver o Assistente trabalhando" da
     LiderHub.
  1. **Título** 32/600 −0,02em: "Como posso ajudar, Eduardo?", com "posso ajudar" em
     `--rh-grad-titulo` (estático) e o primeiro nome do usuário logado.
  2. **Composer** (largura 100%, mín. 120): `--rh-surface`, borda `--rh-border`, raio 16,
     `--rh-shadow-composer`, padding 12.
     - Placeholder 14 "Pergunte sobre seus leads, conversas e processos…" `--rh-placeholder`.
     - Rodapé interno: `paperclip` e `mic` 16 `--rh-icon` (ghost 28) à esquerda; enviar
       36×36 raio 10 `--rh-accent` com `corner-down-left` branco à direita. Desabilitado
       com o campo vazio (`--rh-accent` com opacidade .5).
     - Anexo: cartão 240×52 `--rh-sunken`, raio 12, quadrado 32 com ícone do tipo.
     - Cresce para baixo na página inicial e para cima no painel.
  3. **Aviso:** pílula 28, `--rh-surface`, borda `--rh-border`, 12 `--rh-text-3`: "A IA
     pode errar. Confira os dados importantes." Fica 12 abaixo do composer **sempre**: o
     composer empurra o aviso, sem sobrepor (o vídeo tem esse defeito).
  4. **Sugestões em cartões** numa grade 2×2 (gap 12): mín. 60, padding 10 12, raio 12,
     `--rh-surface`, borda `--rh-border`; tile de 32 `--rh-sunken` com ícone 16 `--rh-text-2`;
     título 13/500 `--rh-text-1`; linha 12 `--rh-text-3` dizendo de onde vem:
     - "Leads parados há mais de 3 dias" · Funil · Comercial;
     - "Quem tem perícia esta semana" · ADVBOX · agenda dos processos;
     - "Resumo do funil do mês" · Funil · entradas, reuniões e contratos;
     - "Rascunhar follow-up de quem está em Follow-up 1" · Conversas · você revisa antes de
       enviar.
     - Hover/foco: `--rh-accent-tint-weak`, borda `--rh-accent` a 30%. As pílulas de 32 saem.
- **Conversa** (coluna até 760):
  - pedido do usuário em **bloco cinza `--rh-sunken` alinhado à direita** (raio 12,
    padding 10 14, 14/22). Um padrão só, na página e no painel;
  - linhas de raciocínio e ação, altura 28, ícone 16 + gap 8:
    - `brain` + "Pensando…" (`--rh-text-3`);
    - "Pensou por 4,2 s · 3 consultas ⌄" (o "· N consultas" só aparece se houve consulta);
    - spinner + "Movendo o lead de etapa…" (`--rh-text-3`);
    - `circle-check` `--rh-success-fg` + "Moveu o lead de etapa · Rosana Becker ⌄"
      (`--rh-text-1`);
  - **em andamento** (mockup `ia.html#assistente-pensando`): pedido "Veja se o Valdir Rosa já
    é cliente no ADVBOX e rascunhe a resposta sobre o laudo." → "Pensou por 1,6 s ⌄" → "✓ Leu
    a conversa · [avatar 16] Valdir Rosa ⌃" **aberto** → spinner "Consultando o ADVBOX ·
    processos de Valdir Rosa…" → passo planejado "Rascunhar a resposta":
    - linha aberta: fio de 1 px `--rh-border` a 7 do ícone, padding-left 17, tópicos 13/20
      `--rh-text-2` com marcador de 4 `--rh-text-3` (o que a IA leu da conversa #212);
    - nome de pessoa numa linha de ação leva avatar de 16 (D7/D21);
    - passo planejado e ainda não feito: `circle-dashed` `--rh-text-disabled`, texto
      `--rh-text-3`;
    - enquanto trabalha, o enviar vira "Parar" (36, accent, `square` cheio 14, `aria-label`
      "Parar o Assistente");
    - "Consultando o ADVBOX · <o que> de <quem>…" vira "Consultou o ADVBOX · <resultado>"
      quando termina;
  - **cartão de rascunho para o cliente:** **nada vai ao cliente pelo Assistente.**
    - O cartão da LiderHub ("Enviar mensagem ao cliente" + Confirmar) vira o **rascunho com
      título** (mockup `ia.html#assistente-rascunho` e o painel `#assistente`): tile de 28
      raio 8 `--rh-warning-bg` com `file-pen-line` 16 `--rh-warning-fg`, gap 10; título
      13/600 `--rh-text-1` "Rascunho para <contato> · <canal>" (canal = nome da caixa, ex.
      "WhatsApp Comercial"; o trecho do canal não quebra; até 2 linhas no painel de 400);
      embaixo, 12 `--rh-text-3` "Mensagem para o cliente · não enviada".
    - Corpo: só o texto entre aspas, sem o prefixo "Nome:".
    - Tabela `--rh-surface` raio 8 com rótulos **mono** 11 `--rh-text-3`: Conversa (avatar 20
      + #id + caixa), Etapa (chip de etapa) e, quando é resposta, "Responde a" (a mensagem do
      cliente, truncada). Contato e Canal saem (estão no título).
    - Aviso `info` 12 `--rh-text-3`: "Nada é enviado sem você. O texto entra na caixa de
      resposta da conversa #N para você revisar e enviar."
    - Na página, a resposta em texto 14/22 vem antes do cartão e leva copiar / 👍 / 👎 ghost
      24 (ligados ao 6.5.2); o cartão tem no máximo 600.
    - Botões à direita: "Descartar" (secundário 28) e "Colocar na conversa" (primário 28).
    - Depois do clique: "✓ Na conversa como rascunho" `--rh-success-fg` por ~170 ms; o
      cartão recolhe e vira a linha "Criou rascunho · Rosana Becker ⌄" (não desenhado, como o
      anexo no composer e o histórico vazio da primeira vez).
- **Painel do Assistente sobre o funil** (o que o mockup mostra, acima): mesmo conteúdo da
  página, num painel de 400. O título "Assistente" 16/600 usa o avatar `--rh-ia` com glifo
  `sparkles` (D8: a IA tem uma cor só; o agente usa o robô, o Assistente usa o ✦).
  - Quando ele move cartões, o cartão do funil faz a mesma física do arraste humano
    (levanta, voa 300 ms, assenta) e a coluna fecha o vão em 340 ms.

**Aceite da 6.5.4 contra os prints:** casca do Funil intacta (abas, quadros com a mesma
pele da 6.3, barra de 6 segmentos, 3ª coluna Proposta com Sérgio Lemos, o Bruno como
responsável e "Reunião 10/12 14h · Bruno"); painel de 400 com pedido cinza à direita, linhas de
ação de 28, cartão "Rascunho para Rosana Becker · WhatsApp Comercial" com Conversa e Etapa,
"Descartar" e "Colocar na conversa" e o aviso "Nada é enviado sem você…"; nada é enviado ao
cliente pelo Assistente.
- [ ] `#assistente-inicio`: histórico de 260 com grupos e rodapé de privacidade; pílula de
      aprovação; título com "posso ajudar" em gradiente; composer de mín. 120 com enviar a
      50%; aviso logo abaixo; 4 sugestões em cartões 2×2.
- [ ] `#assistente-pensando`: pedido cinza à direita; "Leu a conversa" aberto com o fio e os
      tópicos; spinner "Consultando o ADVBOX…"; passo pendente apagado; "Parar" no lugar do
      enviar; spinner no item do histórico.
- [ ] `#assistente-rascunho`: passos recolhidos; resposta em texto com copiar/👍/👎; cartão
      com título "Rascunho para Valdir Rosa · WhatsApp Comercial", Conversa #212, Etapa e
      "Responde a"; histórico com o ícone âmbar de rascunho esperando.

### 6.6 Ligação (`#ligacao`)

> **Não existe no hub.** O Chatwoot 4.15.1 traz `CallCard`, `FloatingCallWidget`, a bolha
> `VoiceCall` (com transcrição) e o botão no cabeçalho, mas depende de `channel_voice`
> (desligado, `premium: true`, licença enterprise) **e** do WhatsApp Cloud com chamada
> liberada pela Meta (App Review pendente; número oficial depois). Não há aba Ligações,
> gravação nem resumo.
> - **Não editar** `components-next/call/*` nem `VoiceCall.vue` (upstream ativo: #14745,
>   #14636, #14637, #14640, #14579).
> - Quando o recurso existir, o visual entra **sobrescrevendo os tokens de cor da chamada
>   do upstream** em `_ramon-brand.scss` e por **um** componente ramon para a faixa
>   "Recebendo", montado em `ConversationHeader.vue`.
> - **Gravação (Eduardo, 06/12):** a ligação é gravada. O aviso de gravação é **falado** por
>   quem atende; por isso não há aviso escrito nem chip de consentimento sobre gravação em
>   nenhum estado (o mockup não tem nenhum). O player "Gravação" do estado 3 continua.

> **Mockup:** `ligacao.html`. **Prints:** `ligacao-claro.png` / `ligacao-escuro.png` (1ª dobra),
> `ligacao-claro-inteira.png` / `ligacao-escuro-inteira.png` (1440×2540, os 3 estados),
> `ligacao-alternativas-inteira.png` (`?bolha=azul&forma=whatsapp&recebida=cinza&avatar=quadrado&iniciais=neutro&avancar=sem&status=dropdown&fonte=inter&selecionada=filete&naolida=azul&ia=violeta&contador=pilula&etapa=emoji`),
> `ligacao-index.png`.

**Composição do mockup:** faixa da página de 52 ("Ligação", selo "Referência visual — o hub
ainda não tem ligações", "Dados de exemplo", e à direita os atalhos "1 Tocando · 2 Em
chamada · 3 Encerrada" = âncoras `#tocando` `#chamada` `#encerrada`) e **três quadros de
app empilhados** (740 de altura cada, borda `--rh-border`, raio 12, `--rh-shadow-pop`, com um
rótulo discreto acima: número num círculo `--rh-sunken`, nome 13/600 e uma linha 12
`--rh-text-2`). Cada quadro é a casca real: trilho + menu de Conversas (sem Pastas, por
altura) + lista + conversa de ~790 com o **painel fechado**. Cabeçalho e caixa de resposta
são as peças da 6.0 (a ~790, pelos degraus da 6.1.4: chip da pessoa só com `user-round` +
bolinha, abaixo de 900; pílula "Aberta", Macros e "Resolver" com rótulo, Resolver sem ⌄; o
nome "Valdir Schmitz" vem inteiro).
Exemplo: Valdir Schmitz, #231 · Comercial, etapa Jurídico ("›" desabilitado), chip da
Larissa (pessoa atendendo: quem atende a ligação assume a conversa; o nome fica no title
"Larissa atendendo"). Na lista, entre
outros: "Rosana Becker" (lead · Proposta · Auxílio-acidente), "Osni Pereira" (Qualificação ·
Isenção de IR) e "Cláudio Vieira" (Documentos, com o Closer Bruno como responsável).

1. **Tocando:**
   - o quadro inteiro sob `--rh-scrim` (sem desfocar o app; no claro o véu de 8% é sutil e
     quem destaca o popup é a sombra);
   - popup 360, `--rh-pop`, raio 16, `--rh-shadow-float`, padding 16, centrado na largura e
     **a 120 px do topo** do quadro; entra subindo 24 px em 400 ms.
   - Linha de apoio: selo WhatsApp 14 (sem anel) + "Ligação recebida no WhatsApp" 13
     `--rh-text-2`.
   - Avatar 56 (sem selo) com halo de 4 `--rh-call-halo` pulsando (550 ms, vai e volta) +
     gap 12 + nome 24/600 + subtítulo 13 `--rh-text-3`: **"Cliente · Auxílio-acidente"**
     (regra: "Lead" antes de Fechado; "Cliente" de Fechado em diante — Fechado, Documentos,
     Jurídico; no código, a partir da etapa de ganho `is_won`, não pelo nome, porque nome e
     ordem vêm do banco). 12 acima e 16 abaixo do bloco do nome.
   - Botões 40 em 2 colunas, gap 10, raio 8, ícone 16:
     - "Recusar": `--rh-call-decline-bg` / `--rh-call-decline-fg`, `phone-off`;
     - "Atender": `--rh-call-accept`, branco 14/600, `phone`.
   - Faixa sob o cabeçalho da conversa, 32: `--rh-success-bg`, `phone-incoming` 14 + 12/500
     `--rh-success-fg` "Recebendo uma ligação · **Valdir Schmitz**" (nome em 600).
2. **Em chamada:**
   - pílula flutuante **centrada na coluna da conversa, logo abaixo do cabeçalho** (12 px),
     não por cima dele (esconderia o seletor de etapa e o Resolver); 56 de altura, ~520 de
     largura, raio pílula, `--rh-callbar` (+ `--rh-callbar-border` no escuro),
     `--rh-shadow-float`; segue junto se a pessoa trocar de conversa;
   - avatar 36 + nome 14/600 `--rh-callbar-text-1` + "em chamada · 00:32" 12
     `--rh-callbar-text-2` (texto em Geist; só "00:32" em `--rh-num-font`);
   - onda `--rh-call-wave` animada (34 barras de 2 px, gap 2, raio 1, altura 28);
   - botões redondos 36 com ícone `--rh-callbar-text-1`: microfone `--rh-callbar-btn`,
     desligar `--rh-call-end`.
   - No fio, cartão central 440 (`--rh-card`, raio 12): círculo 32 `--rh-success-bg` com
     `phone` `--rh-success-fg` + "Ligação em andamento" 14/500 + "WhatsApp · 00:32" 12
     `--rh-text-3` (só o número em `--rh-num-font`) + onda viva à direita (24 barras, altura 20, `--rh-success-fg`).
   - Ondas: `scaleY(.35→1)`, 900 ms, ease-in-out, vai e volta, defasagem negativa por barra;
     com reduced-motion param em `scaleY(.7)`.
3. **Encerrada:**
   - o mesmo cartão, **com a altura final reservada**: "Ligação atendida" / "Duração 02:47"
     (só "02:47" em `--rh-num-font`);
   - barra de gravação 40, `--rh-sunken`, raio 10, padding 0 12 0 6, gap 10: play redondo 28
     (`--rh-card`, borda `--rh-border`, `play` 14 `--rh-icon-strong`, 2 px para a direita) +
     "Gravação" 13 `--rh-text-2` + onda estática (barras de 2 px, altura 20, `--rh-text-3`,
     ocupa o espaço livre) + "02:47" 12 tabular **`--rh-text-2`** (o terciário fica no limite
     sobre `--rh-sunken`);
   - "Resumo da chamada" 14/600 + chip neutro "🔒 Só a equipe vê";
   - tópicos 14/22 (marcador = bolinha de 4 `currentColor`, recuo 16, gap 2) em cascata de
     250 ms, cada um entrando em `--rh-text-3` e escurecendo para `--rh-text-1` em 600 ms:
     - "Valdir confirmou a perícia de 12/01, às 9h, na APS Tubarão." (perícia
       administrativa: a mensagem dele fala da carta do INSS)
     - "Perguntou quais documentos levar."
     - "Próximo passo: mandar a lista de documentos pelo WhatsApp."
   - "⌄ Transcrição" 13 `--rh-text-2`.
   - Carregando: spinner + "Gerando o resumo da chamada…" (no mockup, como amostra à direita
     do rótulo do estado 3: "Antes do resumo: …").
   - O resumo é texto interno: não vai ao cliente.
- Ficam fora desta referência: aba "Ligações" e filtro "Tocando agora" (estão no vídeo).
- **Não desenhado:** passar de um estado ao outro (Atender não leva ao estado 2; o
  cronômetro não corre; "Transcrição" não abre).

**Aceite da 6.6 contra os prints:** véu sem desfoque; popup 360 a 120 px do topo com
halo, "Cliente · Auxílio-acidente", Recusar/Atender; faixa verde translúcida sob o
cabeçalho; pílula escura centrada na coluna da conversa com onda verde; cartão no fio com a
mesma largura nos estados 2 e 3; gravação + resumo + "Só a equipe vê" + 3 tópicos; nenhum
aviso escrito de gravação; cabeçalho a ~790 com o chip da pessoa só ícone + bolinha, "Aberta",
Macros e "Resolver" com rótulo e o nome inteiro.

---

## 7. Movimento e microinterações

**Coreografia do vídeo. NÃO copiar:**
- títulos palavra a palavra com desfoque;
- a janela subindo 46–57 px ao entrar;
- zoom e panorâmica de câmera;
- cortes secos e fundos em degradê/mesh;
- desfoque do app inteiro atrás do popup;
- anel e trajetória do cursor;
- rastro lilás nos caracteres digitados;
- tempo comprimido (cronômetro e "Pensou por 28,4 s" acelerados).

**Comportamento de interface. Copiar com estes números:**

| Interação | Como | Duração / curva |
|---|---|---|
| Contador, badge, rótulo de etapa, soma, ícone de status | troca seca, nunca anima número | `--rh-dur-instant` |
| Conversa nova no topo da lista | FLIP: a lista desce uma linha (`<TransitionGroup>` com `.x-move`) e a linha nova entra opaca | 340 ms `--rh-ease-layout` (medido 317–333, curva .55,.05,.35,1) |
| Abrir conversa | crossfade conversa + painel sobre o vazio, sem deslizar | 100 ms |
| Não lida → lida | selo some e prévia esmaece | instantâneo |
| Digitando | 3 pontos, cada um 40%→100% + sobe 2 px, defasagem 110 ms, loop; troca seca pela bolha (fade 100 ms) | 150 ms por ponto |
| Valor mudou no painel (Atendente, Time, Etapa) | linha acende `--rh-flash`; valor antigo some; o novo entra com escala .85→1, opacidade .3→1, blur 2px→0 | flash 360 (segura 120, esmaece 240); valor 220 ms `--rh-ease-out` |
| Chip entrando (etiqueta) | escala .9→1 + fade, cascata | 130 ms, `--rh-stagger` 70 ms (a 2ª etiqueta não repete o flash da linha) |
| Arrastar cartão do funil | levanta 2° + `--rh-shadow-drag` em ~120 ms; vaga aberta; ao soltar, assenta em 100 ms e a coluna fecha | assentar 100 ms; reflow 340 ms `--rh-ease-layout` |
| IA move cartão | a mesma física, sem cursor; 2º cartão 400 ms depois | voo 300 ms |
| Nó / cartão / passo novo | fade + `translateY(8px→0)` | 160 ms `--rh-ease-out` |
| Item lateral (dados anotados) | fade + `translateX(-16px→0)`, cascata 150 | 220 ms |
| Status assíncrono | spinner linear → troca seca para check + verbo no passado ("Consultando…" → "Consultou…") | `--rh-spin` 650 ms/volta |
| Esqueleto (carregando) | as mesmas alturas dos componentes reais; pulso de opacidade 1 → .55; sem spinner central | 1,4 s `--rh-ease-out`, loop; parado com reduced-motion |
| Popover / dropdown | fade, sem escala | entra 100, sai 100 `--rh-ease-exit` |
| Dado citado | `--rh-ring` acende em 1 quadro e o brilho espalha | 150 ms; segura 1 s; sai 240 |
| Popup de ligação | sobe 24 px; opacidade completa em 130 | 400 ms `--rh-ease-out` |
| Atender / desligar | popup some por opacidade; pílula desce 12 px + fade; ao desligar, a pílula some por fade | 130 / 140 / 100 ms |
| Cartão de evento (ligação encerrada) | altura final reservada; conteúdo em cascata (gravação → resumo → tópicos a cada 250) | fade 100 ms por bloco |
| Rascunho confirmado (Assistente) | "✓ Na conversa como rascunho", depois vira linha de log, sem animar altura | 170 ms |
| Entrada de página | no máximo `translateY(8px)` + fade (não os 60 px do vídeo) | 200 ms |

**Regras gerais:**
- Nada quica: sem spring, sem overshoot.
- Saída é sempre só opacidade, mais curta que a entrada.
- Nunca `transition-all` em linhas de lista (desempenho; lista sem virtualização no funil).
- `prefers-reduced-motion`: bloco da seção 5.10 em `_ramon-brand.scss`. Hoje não existe
  nenhum no `app/javascript`.

---

## 8. Regras do hub que continuam valendo

1. **Navegação = trilho + menus.** O menu único foi reprovado no uso. Do menu da LiderHub
   leva-se só a pele.
2. **Kit único:** `R/helpers/ui.js` (importado por 158 arquivos, inclusive `components-next/captain/*`)
   + primitivos do `components-next` (Button, Input, Dialog, DropdownMenu, TabBar…).
   Estilo novo = constante nova no kit. Não editar primitivo do Chatwoot. Constantes
   novas previstas:
   - `TEXTO_META`, `TEXTO_UI`, `TEXTO_NOME`, `TEXTO_CORPO`, `TEXTO_TITULO`, `TEXTO_DESTAQUE`;
   - `LINHA_DADO`, `ICONE_DADO`, `ROTULO_DADO`, `VALOR_DADO`, `SECAO_TITULO`;
   - `CHIP_ETAPA`, `CHIP_TAG`, `PILULA_DIA`, `PILULA_STATUS`, `EVENTO_IA`;
   - `CARTAO_FERRAMENTA`, `BOTAO_DIVIDIDO`, `SEGMENTADO`, `SEGMENTO_ATIVO`;
   - `CONTADOR_MENU`, `SELO_NAO_LIDA`, `ANEL`, `RAIO_MEDIO`, `RAIO_BOLHA`;
   - `AVATAR_LISTA`, `AVATAR_RESP`, `AVATAR_IA`.
3. **Só Tailwind.** Nada de hex em classe. Cores em `tailwind.config.js`/`theme/colors.js`
   + variáveis no `_ramon-brand.scss`. Nada de `p-[13px]` fora da escala.
4. **i18n:** sem string solta no template. Texto ramon novo em
   `i18n/locale/en/ramon.json` **e** `pt_BR/ramon.json` (o lint usa o `en` como fonte; o
   CLAUDE.md do hub fala de `en.json` para chaves nativas). Reaproveitar os rótulos nativos
   (`CONVERSATION_SIDEBAR.ASSIGNEE_LABEL`, `TEAM_LABEL`, `CONVERSATION.PRIORITY.TITLE`).
   Atenção ao "@" cru, que quebra em produção.
5. **Eventos custom sempre camelCase.** `<script setup>`, componentes PascalCase.
6. **enterprise/:** mudança em núcleo → procurar o par em `enterprise/` e manter
   compatível (Tailwind lê `enterprise/app/views/**/*.erb`). O SLA nativo
   (`SLACardLabel`) é enterprise: esconder, não remover.
7. **Upstream do Chatwoot:** todo toque novo em arquivo do Chatwoot entra em
   `docs/FORK-PONTOS-DE-REGISTRO.md`. Preferir componente ramon montado por uma linha.
   Nunca editar `_next-colors.scss` nem `colors.js` do core além de entradas novas em `n:`.
8. **Testes:** specs atualizados no mesmo PR (há 67 asserções de classe CSS no ramon).
   `data-testid` preservados. Stories atualizadas: `ConversasContatos.story.vue`,
   `LeadPanelBody.story.vue`, `Funil.story.vue`, `Automacoes.story.vue`, mais a story nova
   do cartão condensado. Lint antes do push (eslint via `node_modules`; Ruby via
   `rubocop-vps`).
9. **Texto ao cliente é gate do Eduardo.** O código sobe; o texto que fala com cliente
   (IA, automação, rascunho do Assistente) só liga com aprovação explícita. Nada de
   promessa de resultado ou de prazo do INSS.
10. **Mudança visual sobe tela por tela,** com prints antes/depois, claro e escuro,
    aprovados pelo Eduardo **antes** do merge (método de 03/10, que funcionou).
    Depois do OK, **merge e deploy por pacote**, sem interromper a cada PR. O comando que
    altera a VPS vai pronto para o Eduardo rodar com `!`. Registrar o que subiu + roteiro
    de smoke em bloco por seção.
11. **Todo PR com as skills do Matt:** `mattpocock-skills:tdd` (componente com lógica:
    teste primeiro), `mattpocock-skills:codebase-design` (seam e módulo profundo antes de
    criar componente), `mattpocock-skills:code-review` (dois eixos, nunca revisão genérica)
    e `mattpocock-skills:pr` (corpo do PR).
12. **Nomes:** painel do lead (Comercial), painel de cliente ADVBOX (Escritório). "Painel
    do Cliente" é só o portal externo. "Antonio" sem acento.
13. **Checklist de `docs/regras-de-design.md`** conferido em cada tela. Atualizar ali as
    duas regras que esta frente muda: escala de espaço (5.8) e "`--rh-text-3` só sobre
    surface, card ou canvas branco" (5.3). A regra de números (mono, D11 ★) não muda.

---

## 9. Plano de execução

**Antes do PR 1:** recriar `tmp/design-harness/` pela receita da memória
`hub-regras-design-cheatsheets.md`:
- vite com `root=tmp/design-harness` e os aliases do `vite.shared`;
- `main.js` monta uma Variant de qualquer `*.story.vue` via `?s=&v=&tema=dark`;
- `import 'dashboard/routes/index'` antes; router de memória + `RouterLink` falso;
- rodar `npx vite --config tmp/design-harness/vite.config.mjs`;
- Chrome headless com `--virtual-time-budget=20000` (com menos, a Geist cai na Courier);
- saída em `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\<pr>\comparar.html`
  (antes | depois | mockup, claro e escuro).
- **Lição:** o print "antes" com `git checkout origin/ramon -- arquivos` só depois de
  commitar, porque já apagou edição não commitada.

**Ordem dos PRs.** Um worktree por PR. Cada PR só sobe com os prints comparados ao
mockup e aprovados.

| # | PR | Escopo | Fora |
|---|---|---|---|
| 1 | `feat(design): tokens LiderHub` | `_ramon-brand.scss` (todas as variáveis da seção 5, pares claro/escuro, Geist variável, slate-10/11 sem mudança, `--ramon-nao-lida-texto`, `.ramon-stage-pill`, `.ramon-drag-lift`, `.ramon-flash`, `::selection`, motion + reduced-motion); `theme/colors.js` (5 entradas `n-*`); `ui.js` (constantes novas + `TOM` com o contraste corrigido); `regras-de-design.md` | nenhuma tela muda de estrutura. Prints amplos: painel do lead, funil, Centro, conversas |
| 2b | `feat(conversas): contagem por status` (backend, **antes do PR 2**; D14 decidida) | ver "Backend que entra já", abaixo | foto do SDR/Closer no jbuilder (opcional, outro PR) |
| 2c | `feat(lead): prioridade única` (backend; antes da linha Prioridade do PR 5 e do sinal do PR 7b) | ver "Backend que entra já", abaixo | |
| 2 | `feat(conversas): lista no padrão LiderHub` | cartão (6.1.3, com o selo de prazo da 1ª resposta recuperado de `ca84cb7` e o SLA da caixa; helper novo de hora "Seg"/"28/11"), topo da lista (6.1.2; chips com ícone + número do PR 2b, chip ativo Pendentes neutro; Minhas/Não atribuídas/Todas no topo da lista, segmentado: pergunta 4, decidida em 07/12), pele do menu de Conversas e do trilho (6.0, 6.1.1; rótulo do trilho `--rh-text-2`; o sino fica no 7a), estado vazio, story do cartão condensado | |
| 3 | `feat(conversas): cabeçalho` | `EtapaNoCabecalho` (garante o lead pela store com `leads/ensureForConversation` e chama um composable **`useTrocaEtapa`**, extraído do `LeadPanelBody` com teste antes, `tdd`, que reúne `entraNoGanho`, a janela de valor, `usePulaDocumentos` e a perda com motivo; ou o seletor passa para depois do PR 5), pílula de status (Pendente neutra no comercial), "Abrir" no comercial e "Resolver" direto no escritório, `BotaoMacros`, pele do Resolver e do chip da IA (também no escritório, decidido), regra de recolhimento (container query, degraus da 6.1.4; o chip da IA fica só ícone abaixo de 900, com o painel aberto ou fechado), botão do painel só com o painel fechado | "Manter a IA atendendo" (fica na caixa de resposta, decidido; PR 9) |
| 4 | `feat(conversas): mensagens` | canvas, bolhas (D1/D9/D10), hora fora, separador de dia em toda caixa, digitando, pele neutra do `RamonEvent` | caixa de resposta |
| 5 | `feat(painel-lead): topo e seções` | barra de ícones 48 + X (ordem atual; aba que não vale fica apagada no lugar, D23 decidida), linha Prioridade única (só depois do PR 2c), identidade compacta (D22, decidida: avatar 40 à esquerda), botão de recolher o menu de Conversas (D24, decidida), bloco ETAPA/VALOR, `SecaoAtendimento`, `SecaoCaso`, `LINHA_DADO`, linha Atendente no lugar da faixa, flash, largura 340 | Dados anotados (A5) |
| 6a | `feat(escritorio): backend do cliente ADVBOX` | recuperar `ramon_clientes_controller` / `Ramon::ClienteDaConversa` de `ca84cb7` (ou `ramon_andamento`), via `AdvboxCache`, spec com relógio fixo | |
| 6b | `feat(escritorio): painel de cliente ADVBOX` | 6.2 completo + `CartaoProcesso` + "Encaminhar ao comercial" no ⋯ (só na triagem) | |
| 7a | `feat(intranet): casca` | pele do menu da Intranet, faixa de abas `AbasIntranet` e o sino no trilho (pergunta 10, decidida em 07/12; 6.0 itens 3 e 4), saindo a faixa de 40 do `Dashboard.vue`. Muda todas as páginas da Intranet: prints de Agenda, Resultados e IA, além do Funil | |
| 7b | `feat(funil): cartão e coluna` | 6.3 (cartão com o sinal de prioridade depois do PR 2c, coluna com 0 leads só com a contagem, rodapé, faixa de quadros, busca que vira lupa, arrasto, `MiniEsteira` por `is_won` com 6 segmentos, reunião como próximo passo na linha 3, sinais `users` e `user-round-check`, relógio compartilhado) | previsão de fechamento (migração própria, se o Eduardo quiser); a troca das etapas no banco e no código (E1–E3, abaixo) |
| 8 | `feat(automacoes): pele QUANDO/SE/ENTÃO` | 6.4 (inclui a Escolha, o indicador "Salvo", o x salvo × 440/212 só no front e o "Limite por dia" no painel do passo QUANDO: pergunta 8, decidida em 07/12, `#limite-quando`; só front) | motor |
| 9 | `feat(conversas): caixa de resposta` | 6.1.7 | |
| 10a | `feat(ia): rastro na conversa` | tipos novos do `RamonEvent` + `evento_inline.rb` + `CartaoProcesso` no fio | |
| 10b | `feat(ia): avaliação 👍/👎` | botões + popover + gravação da avaliação (backend novo); **todos da equipe avaliam** (sem trava de papel no 👍/👎) | ajuste automático de regras e versões (6.5.2); quando existir, publicar regra nova é **só do Eduardo** |
| E1 | Etapas · passo 1 (**sem PR**, pela tela Configuração do Funil) | renomear Negociação → Proposta e aplicar as cores da 5.5; detalhe em "Etapas do funil", abaixo | código |
| E2 | `feat(funil): etapa Assinatura` (PR pequeno) | criar a etapa Assinatura e trocar o destino do ZapSign criado em `FunilRegras.contrato_criado`; detalhe abaixo | tirar as etapas de reunião |
| E3 | `feat(funil): reunião como compromisso` (PR maior; **só depois da pergunta de negócio 17**, seção 10) | tirar Reunião agendada e Reunião realizada e ajustar o que depende delas; detalhe abaixo | filtro "Com reunião" (opcional, outro PR) |
| — | depois | Assistente (6.5.4), Dados anotados (com A5), Ligação (com Meta + `channel_voice`; gravada, sem aviso escrito) | — |

**Backend que entra já** (decisões do Eduardo de 06/12). Conferido no repo (HEAD 095ed91, só
leitura); nomes novos de método, chave ou coluna ficam para o PR propor, sem inventar aqui.

*PR 2b · contagem por status (D14 = chips com número).*
- Hoje: `GET conversations/meta` (`ConversationsController#meta` → `ConversationFinder#perform_meta_only`,
  `app/finders/conversation_finder.rb`) devolve só `mine_count`, `assigned_count`,
  `unassigned_count` e `all_count`. O `set_up` aplica `filter_by_status` **antes** de
  `set_count_for_all_conversations`, por isso não há como contar os outros status.
- O que precisa existir: a contagem de `open`, `pending`, `snoozed` e `resolved` no mesmo recorte
  que a lista usa (caixas permitidas, time, etiquetas, busca e o filtro de permissão do ADR
  0004), **sem** o filtro de status, numa consulta só (`GROUP BY status` ou `COUNT(*) FILTER`, no
  padrão do `set_count_for_all_conversations`), devolvida no `meta` junto das contagens de hoje
  (que não mudam) e levada ao `conversationStats` da store.
- No mockup, os chips contam em "Todas" (Abertas 24 = "Todas 24"); o segmentado conta dentro
  do chip ativo (6.1.2). Seguir isso; se o recorte por responsável mudar a conta, perguntar.
- Aceite: spec do finder (os 4 números batem com a lista filtrada por cada status, com e sem
  caixa, time e etiqueta; agente sem acesso à caixa não conta); o `meta` antigo segue igual
  (os specs de hoje verdes); nenhuma consulta por linha.

*PR 2c · prioridade única (pergunta 3).*
- Hoje são dois campos: `conversations.priority` (enum `low/medium/high/urgent`,
  `app/models/conversation.rb:77`; o Chatwoot ordena e filtra a lista por ele) e
  `leads.lead_priority_id` → `lead_priorities` (`name`, `weight`, `position`, por conta;
  `app/models/lead_priority.rb`), usado no funil, nos filtros do funil, no CSV e no histórico do
  lead (`record_change('lead_priority_id', 'priority_changed')`, `app/models/lead.rb:235`). O
  lead tem `belongs_to :conversation, optional: true`: existe lead sem conversa e conversa sem
  lead (escritório).
- O que precisa existir: **um valor só** que o painel, o cartão do funil e a conversa mostram e
  editam, com um caminho de escrita que mantém o outro campo igual (sem laço entre callbacks),
  e um mapeamento explícito entre as linhas de `lead_priorities` e os 4 valores do enum (hoje
  não existe; nomes e pesos reais estão no banco da VPS: ler antes de escrever o mapa).
- Antes de prometer, confirmar no código onde cada campo é escrito hoje (painel, funil,
  automações, IA, macros do Chatwoot, API) e trazer ao Eduardo a escolha da fonte: manter as
  duas colunas sincronizadas (sem migração) ou migrar para uma (com migração). Não decidir
  sozinho: muda dado e histórico.
- Aceite: mudar a prioridade no painel muda no cartão do funil e na conversa (e o contrário);
  conversa sem lead e lead sem conversa continuam funcionando; o histórico do lead registra a
  troca uma vez só.

**Etapas do funil · Desenho 2 em 3 passos** (decisão do Eduardo, 07/12). Fonte e detalhe:
`C:\Users\dudsl\RAdvogados\comercial\docs\2026-12-06-proposta-etapas-funil.md`
(seções 1, 3 e 4; leia inteira). A proposta leu o código do `ramon-hub` (branch `ramon`, commit
`095ed91`), **não** o banco da VPS: antes de cada passo, ler no banco os nomes, a ordem, as cores e
os labels reais das etapas, os fluxos publicados que usam etapa, os perfis salvos em "Como a IA
atende" e os cartões do Metabase (proposta, seção 6). Os gates das telas (ganho pede valor, perda
pede motivo, pular Documentos pede motivo) usam `is_won` / `is_lost` / `fase-documentos` e não
mudam. Comissão: o SDR recebe pela reunião registrada como qualificada e o Closer pelo contrato apto
com o `closer_id` dele (`extrato_variavel.rb`); nenhum passo muda isso (ver a pergunta 17).

*E1 · passo 1, pela tela, sem código.*
- Renomear Negociação → **Proposta**. O label `fase-negociacao` fica: o código não muda.
- Aplicar as cores da 5.5 (`lead_stages.color`).
- Efeito do nome: o histórico guarda o **nome** da etapa, não o label (`lead_activities`
  `stage_changed`). O `bi_stage_transitions` (Metabase) e a coorte de "qualificados" do painel do SDR
  (`painel_time_sdr.rb`) param de casar com os leads que passaram pela etapa antes da troca.
  Conferir cartão a cartão no Metabase (o time ainda não começou: efeito pequeno).
- Opcional: o "nome para o cliente" de cada etapa, porque o portal mostra a trilha ao cliente
  (`public/portal/show.html.erb`). O texto que o cliente lê é gate do Eduardo.

*E2 · passo 2, PR pequeno `feat(funil): etapa Assinatura`.*
- Criar a etapa **Assinatura** (label novo, ex.: `fase-assinatura`), cor #8B5CF6, logo depois de
  Proposta, por uma rake idempotente no padrão de `Ramon::EtapasPosVenda`.
- `Ramon::FunilRegras.contrato_criado` (peça `zapsign_negociacao`): o destino do ZapSign criado passa
  de `fase-negociacao` para o label novo (uma constante).
- `Ramon::FunilObservador::Aplicar::ETAPAS`: incluir o label novo nas origens de `ultima_chance`.
- `Ramon::FunilTempoJob` (peça `tempo_ultima_chance`): hoje só a Negociação/Proposta parada vai para
  Última chance. Incluir a Assinatura é **código novo**: perguntar ao Eduardo se entra neste PR.
- `stalled_after_days` e `probability` da etapa nova, pela tela.
- `Leads::SeedDefaultConfigService::STAGES`: atualizar (só roda em conta nova; é pela coerência).
- Specs do funil automático. O Perfil da IA continua oferecendo "contrato ZapSign" em Proposta.
- Aceite: ZapSign criado num lead em Qualificação ou Proposta leva o lead a Assinatura; ganho e
  perda saindo de Assinatura passam pelos mesmos gates; nenhuma tela quebra com a etapa nova; cor e
  ordem vêm do banco.

*E3 · passo 3, PR maior `feat(funil): reunião como compromisso`* (tirar Reunião agendada e Reunião
realizada; o que a proposta levantou, seção 4):

| Onde | O que muda |
|---|---|
| `LeadStage::AUTOMATION_LABELS` | Tirar `fase-reuniao-agendada` e `fase-reuniao-realizada` (são protegidas: senão a tela recusa apagar). |
| `Ramon::ReuniaoAgendamento#advance_stage` | Deixar de mover o lead ao marcar a reunião. Tarefa, Closer automático, lembretes, agenda Google e confirmação continuam. |
| `LeadComercial#registrar_reuniao!` / `#etapa_reuniao_realizada` | Registrar a reunião passa a levar a **Proposta** (só para a frente). |
| `Ramon::Fluxos::Reunioes.com_etapa` (`fluxos/reunioes.rb:71`) | Usa `find_by!` em `fase-reuniao-agendada` e **quebra** sem ela: tirar o passo "mover etapa" do modelo ou apontar para outra etapa. |
| Fluxos publicados no banco | Os que movem para essas etapas ou filtram por elas (`de_etapa_ids` / `para_etapa_ids`) passam a falhar com "a etapa escolhida não existe mais". A proposta **não viu quais existem**: listar no banco antes. |
| `Ramon::PerfilIa::PRONTOS` | O marcador "Equilibrada" é `fase-reuniao-agendada`: trocar por `fase-negociacao` ("até a proposta"). Os perfis **salvos** em `account.settings['ia_atendimento']` com esse marcador pedem migração. |
| `Ramon::PerfilIa::Tela` + `LimitesDaEtapa.vue` | "Logística" está presa a `fase-reuniao-agendada`: remapear (ex.: para Proposta). |
| `Ramon::MetaConversoes::LABEL_EVENTO` | `QualifiedLead` e `InitiateCheckout` saem das etapas de reunião. Sugestão da proposta: entrar em Proposta = `QualifiedLead`, entrar em Assinatura = `InitiateCheckout`. A Meta está **desligada**, mas o Eduardo decide antes de ligar (muda o evento de otimização). |
| `Ramon::FunilObservador::Aplicar::ETAPAS` | Tirar `fase-reuniao-realizada` das origens (a origem "depois da reunião" para Última chance passa a ser Proposta). |
| Telas (`LeadPanelBody.vue` `MEETING_STAGE_LABELS`, `LeadPlaybook.vue`, `StageHeaderMenu.vue`) | Ajustes pequenos. O bloco "Qualificada / Não qualificada" do painel já aparece pela tarefa de reunião vencida ou pelo resultado registrado: continua funcionando. |
| Leads nas duas etapas | Remover a etapa pela tela pede o destino e move os leads em segundo plano (`StageMergeJob`): Reunião agendada → Qualificação ou Proposta; Reunião realizada → Proposta. |
| Relatórios | Painel do SDR e extrato: não mudam (usam reunião registrada, falta e resultado). Painel do Closer: não muda. Metabase: os cartões que contam as etapas de reunião pelo nome perdem a série; conferir cartão a cartão. |
| Specs | Muitas fixtures usam esses labels (`perfilIaDados.js`, `ComoIaAtende.spec.js`, `LeadPanelBody.spec.js`…). |
| Opcional | Filtro "Com reunião" no funil (não existe no `FilterChips.vue`). Closer **primeiro** no handoff do gov.br (`Ramon::Documentos::Responsavel.de` escolhe hoje SDR online, depois Closer online): regra nova pequena, só se o Eduardo pedir. |

**Critérios de aceite (verificáveis por print e por inspeção).** Além destes, cada tela da
seção 6 tem o seu bloco "Aceite contra os prints": o PR só sobe com o `comparar.html`
(antes | depois | mockup) batendo com esses itens nos dois temas.

*Tokens (PR 1)*
- [ ] Toda variável da seção 5 existe em `:root` **e** `.dark` com o valor da tabela.
- [ ] `--slate-10`/`--slate-11` sem mudança (118 / 102; escuro 136 / 170) e camadas de fundo
      iguais às de hoje (5.1, 5.2): nenhum valor de fundo, selecionado, campo ou borda muda.
- [ ] Sem `--rh-accent-disabled`: primário desabilitado = `--rh-accent` + `opacity-50`.
- [ ] Geist carregada como variável: no DevTools, um texto com `font-weight: 460`
      renderiza 460, não 500.
- [ ] Nenhum texto das telas tocadas abaixo de 4,5:1 (conferir com o checador do
      DevTools nos dois temas).
- [ ] `prefers-reduced-motion` desliga deslocamento, escala e inclinação.

*Conversas: lista (PR 2)*
- [ ] Linha com exatamente 88 px em todos os estados (com e sem selo, com e sem etapa).
- [ ] Avatar 40 redondo com selo 16; responsável 20 à direita da linha 3; IA = quadrado
      `--rh-ia`.
- [ ] Hora "14:02" / "Ontem" / "Seg" / "28/11" em `--rh-num-font` (Geist Mono com D11 ★);
      a hora da Equipe não muda.
- [ ] Selo de prazo com o SLA de cada caixa (5 min se vazio), só sem 1ª resposta.
- [ ] Selecionada em `--rh-selected`, sem filete; hover `--rh-hover`.
- [ ] Segmentado Minhas/Não atribuídas/Todas com as mesmas contagens das abas antigas.
- [ ] Chips de status com o número do PR 2b, iguais à lista de cada status; Pendentes ativo
      neutro.
- [ ] Busca abre a busca existente; "/" foca a busca; "+" abre Nova conversa.
- [ ] Contador do menu como número simples; ativo em 600.
- [ ] Lista com 300 conversas rola sem salto (lista virtual intacta).

*Conversas: cabeçalho (PR 3)*
- [ ] Altura 48 alinhada com a barra do painel (diferença 0 px no print).
- [ ] "›" em lead de "Assinatura" abre a janela de ganho (valor), não avança direto.
- [ ] "›" com o painel fechado funciona (o lead vem da store).
- [ ] Macros aparecem com o painel do lead aberto.
- [ ] Caixa do escritório: sem seletor de etapa; chip da IA de andamento (decidido em 06/12);
      "Resolver" direto em Pendente.
- [ ] Degraus conferidos a 502, ~702, 842 e num print a 1280; a ~702 e a 842 o nome vem inteiro e o
      chip da IA só com ícone + bolinha.

*Conversas: mensagens (PR 4)*
- [ ] Recebida branca com borda sobre `--rh-canvas`; enviada verde; raio 20; hora fora.
- [ ] Separador "Hoje" em conversa de cliente (não só na Equipe).
- [ ] Nota privada âmbar translúcida com rótulo; spec da Equipe verde.

*Painel do lead (PR 5)*
- [ ] Largura 340 com e sem lead; a primeira dobra (1366×768) mostra identidade,
      ETAPA/VALOR e a seção ATENDIMENTO inteira.
- [ ] Abas na ordem Resumo · Docs · Scripts · Notas · Simular · Contrato · Atividade; a que
      não vale fica apagada no lugar com tooltip (D23 = desabilitadas, decidida).
- [ ] Linha "Prioridade" única (depois do PR 2c): a mesma do cartão do funil e da conversa.
- [ ] **Print de cada aba a 340** (Resumo, Docs, Scripts, Notas, Simular, Contrato com o
      formulário de CEP, Atividade), claro e escuro, sem rolagem horizontal.
- [ ] Atendente, Time, Prioridade e Etiquetas editáveis por popover, com teclado.
- [ ] Mudança vinda do WebSocket pisca a linha (360 ms); edição local não pisca.
- [ ] Os 90 testes de `LeadPanelBody.spec.js` (recontar) verdes, com os `data-testid` antigos.

*Painel de cliente ADVBOX (PR 6)*
- [ ] Mostra cliente, atribuição com "Devolver", processos com o cartão de processo.
- [ ] Fora do expediente, mostra o aviso de dado em cache e não chama o ADVBOX.

*Casca da Intranet (PR 7a)*
- [ ] Prints de Agenda, Resultados, IA e Funil com o menu (borda direita) e a `AbasIntranet`
      (sublinhado `--rh-text-1`), claro e escuro.
- [ ] Sino no lugar decidido, em todas as telas (★ trilho: Conversas também tem sino); sem a
      faixa de 40.

*Funil (PR 7b)*
- [ ] Coluna 280 com rodapé "Soma"; cabeçalho com bolinha + nome + "n · %".
- [ ] Cartão em 4 linhas; "Sem valor" no lugar de "—"; barra segmentada na cor da etapa.
- [ ] Arrastar levanta 2° com sombra; ao soltar, os números trocam no mesmo quadro;
      sem tracejado iris.
- [ ] Um relógio só para todos os cartões (nenhum `setInterval` por cartão).

*Automações (PR 8)*
- [ ] Rótulos QUANDO/SE/ENTÃO/ESCOLHA; nós 440; nó de mensagem com "Vai como rascunho".
- [ ] "Limite por dia" no painel do passo QUANDO (pergunta 8, decidida), salvando na hora como a
      chave Ativa, sem passar pelo Publicar.
- [ ] Fluxo salvo com nó de 212 abre sem sobreposição (x × 440/212 no front).
- [ ] Indicador "Salvo"/"Salvando…" no lugar do botão Salvar.
- [ ] Os 18 specs verdes, inclusive `i18n.spec.js`.

**Fora desta frente:**
- menu único;
- trocar a navegação;
- página do Assistente;
- aprendizado automático e versões do assistente;
- ligação;
- previsão de fechamento;
- foto de contato (a API não entrega);
- modo celular.

---

## 10. Perguntas em aberto e anexos

**Perguntas em aberto:**

- **Pergunta 17 · (de NEGÓCIO, não de design) Quem recebe como Closer quando não há reunião.** Hoje o
  Closer recebe pelo contrato apto com o `closer_id` dele (`extrato_variavel.rb`), e o hub só preenche
  o `closer_id` quando há reunião (marcada ou registrada). Com a reunião deixando de ser o caminho
  padrão (Desenho 2), num lead que a **IA** ou o **SDR** fecham sem reunião ninguém recebe como Closer,
  a menos que alguém atribua um Closer à mão. **Decidir a regra antes do passo 3 (E3, seção 9).** A
  regra é de remuneração (`projetos\operacao-comercial\`, números só via `modelo\modelo.mjs`), não
  de tela: o mockup não muda com ela. Fonte: proposta das etapas, seção 4 ("Fora das etapas").

**Decisões menores pendentes** (já anotadas no texto; até ele decidir, vale o que o mockup mostra):

| # | Decisão | ★ no mockup × alternativa | Onde |
|---|---|---|---|
| a | Contador do sino | vermelho cheio, como hoje (única pílula cheia da casca) × selo verde translúcido da D12 | 6.0 item 4 |
| b | Histórico do Assistente | coluna de 260 ao lado da página × ghost "Histórico" na faixa de 44 que abre a lista (a página fica com 902 a 1440) | 6.5.4 |
| c | Links novos no menu do chip da IA | "Ver o que a IA anotou" e "Perfil da IA" entram × ficam de fora | 6.1.4 item 5 |
| d | Ações no cartão do funil | "Mover etapa" e "Atribuir" para 1 lead (reaproveitam o `BulkActionsBar`; ação nova) × só os botões de hoje | 6.3 |
| e | Vista Lista do funil | Responsável junta SDR e Closer, e o telefone sai da tabela × como hoje | 6.3.1 |
| f | Automação desligada | a frase promete que eventos com o fluxo desligado não são reprocessados ao religar, e "Desligada desde <data>" supõe que o hub guarda a hora: confirmar os dois | 6.4 |
| g | Execução que falhou | o aviso afirma que o motor não desfaz os passos anteriores à falha: confirmar | 6.4.1 |
| h | "Como chega na conversa" no painel do passo | prévia com "Descartar" / "Colocar na resposta" (sugestão nova) × sem prévia | 6.4 |
| i | "IA do Comercial" / "IA de andamento" | ficam como descritor da caixa (não é nome próprio, resposta 1) × só "IA" também aí (~6 pontos em `conversas.html` e `ia.html`) | 6.1.4, 6.5.2 |
| j | Fonte da prioridade única | duas colunas sincronizadas, sem migração × migrar para uma | 9, PR 2c |

**Respondidas em 07/12** (saíram da lista; a resposta já está no prompt e no mockup):

| # | Pergunta | Resposta do Eduardo | Onde está |
|---|---|---|---|
| 2 | Etapas do funil como desenho de processo | Desenho 2 da proposta (`C:\Users\dudsl\RAdvogados\comercial\docs\2026-12-06-proposta-etapas-funil.md`), em 3 passos. Colunas Novo · Qualificação · Proposta · Assinatura · Última chance · Fechado · Documentos · Jurídico · Perdido, com as cores da proposta. Quem atende é o responsável, não coluna; reunião é compromisso no cartão; Closer em documentos ou senha do gov.br por atribuição | seção 0, 5.5, 6.3 (barra de 6, reunião na linha 3, sinais), 9 (E1–E3), pergunta 17; mockup inteiro (`funil.html` e estados, `conversas.html#menu-etapa`, `ia.html#assistente`, `ligacao.html`, catálogo) |
| 4 | Minhas / Não atribuídas / Todas | No topo da lista (o segmentado da Principal) | 6.1.2 item 2, 9 (PR 2); `conversas.html#filtros-menu` / `#filtros-menu-recolhido` e `p4-*` ficam só como registro ("P4 · alternativa (reprovada)" no index) |
| 8 | "Limite por dia" das automações | No passo QUANDO | 6.4 (opção a), 9 (PR 8); `automacoes.html#limite-quando` ("P8 · decidida" no index); `#limite-cabecalho` e `p8-*` ficam só como registro |
| 10 | Sino de notificações | No trilho | seção 0, 6.0 item 4, 9 (PR 7a); `conversas.html#sino-faixa` / `#sino-faixa-aberto` e `p10-*` ficam só como registro |

**Respondidas em 06/12** (saíram da lista; a resposta já está no prompt e no mockup):

| # | Pergunta | Resposta do Eduardo | Onde está |
|---|---|---|---|
| 1 | Nome da IA | Fica só "IA", sem nome próprio | 6.5.2 ("Quem faz o quê"); o mockup já usa só "IA" (nunca "Sofia"); ver a decisão menor i |
| 3 | Prioridade dupla | Unificar numa prioridade só: uma linha no painel, a mesma no cartão do funil e na conversa (exige backend) | 6.1.8 ("Prioridade única"), 6.3 (sinal no cartão), 9 (PR 2c); mockup: linha "Prioridade" com title, cartões da Rosana (Alta) e do Osmar (Urgente) em `funil.html` |
| 5 | Gravação de ligação | Grava; o aviso é falado por quem atende: sem aviso escrito nem chip de consentimento | 6.6 (topo e aceite); `ligacao.html` não tem aviso |
| 6 | Avaliação 👍/👎 | Todos da equipe avaliam; só o Eduardo aprova e publica regra nova | 6.5.2 (subtítulo, stepper "A equipe avalia", trava "Só o Eduardo publica"), 9 (PR 10b); `ia-aprendizado-*.png` |
| 7 | "Manter a IA atendendo" | Ícone na caixa de resposta | 6.1.4 item 5, 6.1.7; `conversas.html#manter-ia`, `conversas-manter-ia-*.png` |
| 9 | Selo de prazo da 1ª resposta | Ok: 5 min, âmbar com 2 min ou menos, vermelho vencido | 6.1.3; `conversas-comercial-painel-fechado.png` (4:41 · 1:41 · +3:19) |
| 11 | Chip da IA no Escritório | Fica | 6.1.4 item 5, 6.2; `conversas.html#escritorio`, `conversas-escritorio-*.png` |
| 12 | Contagem nos chips de status | Criar já (backend) | 4.1 (D14 = `chips`), 4.2, 6.1.2 item 4, 9 (PR 2b) |
| 13 | Rótulo do trilho | Escurecer um tom: `--rh-text-2` | 5.3, 6.0 item 1; `base.css` `.rail-rot` |
| 14 | Chip ativo "Pendentes" | Neutro, igual aos outros filtros | 6.1.2 item 4 (tabela dos chips); `base.css` `.chip-st.is-ativo[data-st="pendentes"]` |
| 15 | Nome do contato inteiro | O chip da IA vira só ícone antes, para o nome não truncar (inclusive a 842 e em `#manter-ia`) | 6.1.4 (regra de recolhimento, degrau 900; o de 760 saiu; os degraus de rótulo subiram para o nome vir inteiro de 342 a 842: 1440, 1366 e 1280, com o painel aberto, fechado e o menu recolhido), 6.6; `conversas-comercial-painel-fechado.png`, `conversas-manter-ia-claro.png`, `ligacao-claro.png` |
| 16 | D23, abas fora da fase | Ficam apagadas no lugar (desabilitadas) | 4.1, 4.2, 6.1.8; `conversas.html#perdido`, `conversas-perdido-*.png` |

Já decididas antes (v4): cores de fundo = as de hoje (D2), D22 = compacta, D24 = botão e o nome
"Eduardo Schlata" fica no mockup.

**Anexos:**
- **Mockup (fonte da verdade visual):**
  `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\index.html`
- **Vídeo da LiderHub:**
  `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-referencia\liderhub-no-ar.mp4`
- **Quadros (~2/s):**
  `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-referencia\quadros\q_001.png … q_125.png`
  - caixa q_004–q_010; conversa + painel q_011–q_016; lista ampliada q_017–q_020;
  - funil q_024–q_032; automações q_036–q_042;
  - ligação q_044–q_047, chamada q_049–q_052, resumo q_053–q_056;
  - Assistente q_063–q_075; agente consulta o ADVBOX q_076–q_085;
  - aprendizado q_087–q_099; dados anotados q_100–q_110; Assistente no funil q_114–q_122.
  - Folha de contato: `…\2026-12-06-liderhub-referencia\folha-de-contato.png`.
- **Relatórios de observação:**
  `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-referencia\relatorios\`
  - `video-tokens-medidos.md` (paleta, tipografia, raios, sombras e bloco `--lh-*`);
  - `video-0-10s-caixa.md`, `video-10-16s-conversa-painel.md`, `video-16-28s-lista-etiquetas.md`;
  - `video-28-37s-funil.md`, `video-37-50s-automacoes-ligacao.md`,
    `video-50-63s-chamada-resumo-agente.md`;
  - `video-movimento.md` (durações e curvas medidas).
  - As observações de perto do painel/cabeçalho e do Assistente (rodada de 06/12) estão
    incorporadas nas seções 3 a 7 deste prompt.
- **Mapas do hub:** no mesmo diretório, `hub-conversas.md`, `hub-painel-contato.md`,
  `hub-funil-automacoes-ligacao-ia.md`, `hub-design-system.md`.
- **Decisões de design vigentes:**
  - `C:\Users\dudsl\.claude\projects\C--Users-dudsl-RAdvogados\memory\hub-visual-branco-preto-minimalista.md`;
  - `C:\Users\dudsl\.claude\projects\C--Users-dudsl-RAdvogados\memory\hub-regras-design-cheatsheets.md`;
  - `C:\Users\dudsl\RAdvogados\comercial\projetos\ramon-hub\docs\regras-de-design.md`.
- **Alvo anterior aprovado (referência do painel de cliente):**
  `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-10-03-hub-branco-preto\hub-v2.html` (~linhas 550–600).
