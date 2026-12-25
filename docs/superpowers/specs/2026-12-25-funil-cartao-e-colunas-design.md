# Funil: cartão com um alerta só e coluna com a cor da etapa

Aprovado pelo Eduardo em 25/12/2026 (modelo clicável v5, telas "Hoje", "Funil" e "Teses"). Este PR é o Funil; o Hoje e
as Teses vêm em PRs próprios.

## Cartão
- Avatar com a cor cheia do nome e letra branca (`AvatarIniciais` com `forte`), só no cartão do Funil (e, depois, no Hoje).
- Valor só quando existe: some o "Sem valor".
- Dias na etapa contra o limite dela (`lead_stages.stalled_after_days`): "3 de 5 dias"; no limite ou além, em vermelho,
  "16 dias (limite 5)". Etapa sem limite: "3 dias". Primeiro dia: "hoje".
- Documentos viram barra ("3/5") e saem dos ícones de sinal.
- Uma pílula no pé, a primeira que valer:
  1. 1º contato fora do prazo: "Espera há 40 min" (vermelho)
  2. validação do jurídico atrasada (vermelho)
  3. próximo passo: vencido em âmbar, no prazo em cinza
  4. prescrevendo, sem próximo passo (vermelho)
  5. passou do limite, sem próximo passo (vermelho)
  6. "Marcar próximo passo", tracejado: abre o agendamento de follow-up (lead perdido não mostra)
- Borda à esquerda só com alerta: vermelha (1, 2, prescrevendo, passou do limite) ou âmbar (próximo passo vencido).
- Na Lista, o próximo passo vencido também passa a âmbar (uma cor por motivo).
- Sai a barra de etapas: a coluna já diz a etapa. O painel do lead continua com ela.

O próximo passo marcado vence "passou do limite" na pílula porque os dias em vermelho já contam essa parte.

## Coluna
- Topo pintado com a cor da etapa: nome e quantidade; embaixo, total em reais e "% avançam". Sai o rodapé.
- O total continua trocando entre Soma e Ponderado (é o botão do menu). Total zero e etapa sem conversão não aparecem.

## Filas
- Prescrevendo vermelho, Falta documento âmbar, Para eu validar roxo, com ícone.

## Limites por etapa
Novo 2 · Qualificação 5 · Proposta 7 · Assinatura 3 · Documentos 10. Última chance fica em 7.
A migração só troca quem ainda está no valor antigo de fábrica; limite mudado à mão fica como está.
Efeito além da tela: `FunilTempoJob` usa o mesmo número. Proposta passa a esperar 7 dias (era 5) e Assinatura 3 (era 5)
sem resposta antes de ir para Última chance. Fila do dia, vigia, resumo diário e fluxos "lead parado" também seguem o
número novo nas etapas abertas. Documentos (ganho) continua fora de todos eles; o limite vale para o cartão, os alertas da
coluna, o filtro "Parados" e a faixa da conversa, e não vira "Risco de esfriar" no painel.

## Exceções às regras de design (aprovadas no modelo)
- Avatar de cor cheia (D21 é pastel).
- Topo da coluna com cor (D20 punha a soma no rodapé).
