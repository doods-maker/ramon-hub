# Hoje: uma tela só para trabalhar o dia

Modelo aprovado pelo Eduardo em 25/12/2026 (v5). O Hoje deixa de ser um painel de dez blocos e engole a aba Esteira.

## O que a pessoa vê

1. Saudação, data e o anel com os follow-ups feitos sobre a meta do dia.
2. Quatro blocos coloridos, sem contorno, que também filtram (clicar de novo limpa):
   vermelho "Esperam resposta", amarelo "Para retomar", azul "Reuniões", roxo "Sua decisão".
3. "Agora": um lead por vez. Faixa na cor do grupo com o motivo e "Próxima" [P]; avatar de cor cheia, nome, tese, última
   mensagem da conversa (com aviso quando é nossa); "Abrir conversa" [A], "Feito" [F] e "Se não responder, me lembra" [L] (amanhã, em 3 dias, em 1 semana,
   com a data escrita). Reunião não se adia: no lugar do lembrete, "Remarcar".
4. "Depois": a lista dos próximos; clicar traz para o "Agora". Mostra 6 e "Ver mais".
5. Ao lado: "Agenda de hoje", com a linha vermelha do agora, e "Espera a sua decisão" (contratos para validar, peças para
   revisar, sugestões da IA), cada linha abre ali mesmo.
6. Fila vazia: "Tudo em dia por aqui".

As teclas não agem com um campo em foco, com ctrl/alt/meta, com o menu do lembrete aberto ou com a conversa aberta ao lado; no celular elas não aparecem.
"Só os meus" ou "Os do time" fica no "⋯".

## Regras

- **Grupo do item** (quem decide é o `EsteiraBuilder`, campo `grupo`): `responder` se algum motivo é espera de resposta
  (`SLA_BREACH`, `CLIENT_WAITING`, `NEW_FROM_LP`); senão `reuniao` se a tarefa é reunião; senão `retomar`.
- **`CLIENT_WAITING`** (novo): conversa aberta com a equipe, já respondida uma vez, com o cliente falando por último
  (`waiting_since`). Item de espera leva `esperando_desde`.
- **Ordem:** quem espera resposta primeiro; dentro do grupo, a pontuação e o valor de hoje.
- **Feito não esconde quem voltou a falar:** se o cliente escreveu depois do Feito, o lead volta à fila no mesmo dia.
- **O lembrete some sozinho:** chegou mensagem do cliente, o adiamento em aberto acaba e a tarefa dele é concluída, desde que
  ninguém a tenha remarcado depois. O histórico do lead mostra a conclusão.

## Quem vê o quê

| Pessoa | Hoje |
|---|---|
| Administrador | tudo acima |
| SDR, Closer | tudo acima, menos as peças (são tarefas do ADVBOX de quem revisa) |
| Jurídico | "Espera a sua decisão" (contratos e peças) e a agenda do ADVBOX |
| Recepção | atendimentos de hoje e a agenda |

## Para onde foi o resto

Meta pessoal do administrador, números do topo, funil e conversão, time da semana, perdas por tese, histórico e SLA do dia vão para a aba nova
"Funil em números", em Resultados. A rota da Esteira redireciona para o Hoje. Saem: script da tese e última simulação no cartão
(estão no painel da conversa) e o rascunho da IA (está no Copiloto).

## Fora

Reunião de amanhã sem confirmação (o modelo mostra um exemplo): o hub não guarda se o cliente confirmou.
