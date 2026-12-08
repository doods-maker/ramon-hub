# Seguidores por dia × post + prazo para aprovar (hub)

Aprovado pelo Eduardo em 08/12/2026 (prazos propostos aceitos: carrossel/estático 2 dias úteis antes; roteiro de
Reel 3 dias úteis antes; janela de 7 dias).

## 1. Seguidores por dia × o que foi publicado

Por quê: a meta de 2027 é seguidores, e a API não diz quantos seguidores cada Reel trouxe. Com um post por dia
útil, o ganho do dia fica atribuído ao post daquele dia.

- **Coleta:** `Ramon::IgSeguidoresJob` diário (cron `0 8 * * *` = 05:00 BRT, fila `scheduled_jobs`). Sem token ou
  sem `RAMON_CONTEUDO_ACCOUNT_ID` → não faz nada. Lê, para cada um dos **últimos 3 dias** (a Meta atrasa até 48 h,
  então relê e sobrescreve), `GET me/insights?metric=follows_and_unfollows&period=day&metric_type=total_value&
  breakdown=follow_type&since=<início do dia SP>&until=<fim do dia SP>` (graph.instagram.com, token
  `RAMON_IG_PUBLISH_TOKEN`, cliente `Ramon::InstagramPublisher`). `FOLLOWER` = seguiram; `NON_FOLLOWER` = deixaram
  (conferir na doc/resposta real; se vier diferente, ajustar o parser). Conta com < 100 seguidores ou dado vazio →
  não grava aquele dia. Erro num dia não para os outros.
- **Tabela** `ramon_ig_seguidores_dia`: account, data (date, único por conta), seguiram int, deixaram int,
  timestamps. Upsert por [account, data].
- **Grid:** cada post real ganha `seguidores_dia` = seguiram − deixaram do dia (SP) em que saiu, mostrado junto dos
  números (ícone `i-lucide-user-round-plus` ou parecido; só quando há dado). Calculado no endpoint
  `ramon_planner/instagram`, fora do cache de 15 min (uma consulta por período).
- **Metabase:** view `bi_ig_seguidores_dia` (data, dia da semana, seguiram, deixaram, saldo, formato do que saiu
  no dia pelas peças publicadas/feed — se o formato do feed não estiver no banco, só o das peças do hub) — no padrão
  das outras `bi_*` (ver db/views e como o hub cria views com scenic, se usar). O cartão no dashboard de marketing é
  criado depois por script/manual, fora deste PR.

## 2. Prazo para aprovar

- **Faixa no Planner** (mesmo lugar/estilo da faixa de "fila acabando", `FaixaFila.vue`), só nas visões Mês/
  Semana/Lista, quando houver horário nos **próximos 7 dias** perto de vencer:
  - carrossel/estático sem peça aprovada (horário vazio, só rascunhos ou peça reprovada) cujo prazo (início do
    horário − **2 dias úteis**) já chegou ou chega em até 2 dias úteis: "seg 11/01 12h ainda sem opção aprovada —
    aprove até sex 08/01";
  - Reel (não trial) com roteiro não aprovado e prazo = início − **3 dias úteis**: "roteiro de qua 13/01 ainda não
    aprovado — aprove até sex 08/01 para a advogada gravar".
  - Dia útil = seg–sex (feriados fora do escopo; ponytail).
  - Some quando não há nada; clicar num item abre o horário/peça (alvoDoSlot).
- Calculado no front a partir dos dados do período que o Planner já carrega (dias/slots/peca/opcoes/roteiro_aprovado)
  em um helper puro testável (`prazosParaAprovar(dias, agora)`), sem endpoint novo. Se o período carregado não cobrir
  os próximos 7 dias (ex.: mês anterior na tela), a faixa não aparece.

## Anti-objetivos

- Nada aprova sozinho; a faixa só avisa.
- Não chama a Meta no meio de uma tela (o job grava; a tela lê do banco).
