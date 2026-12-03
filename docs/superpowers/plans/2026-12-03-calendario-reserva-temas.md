# Calendário: reserva de temas 4 semanas à frente — Implementation Plan (PR 6)

**Goal:** a rodada semanal reserva temas (da fila "pronto para pauta" e evergreen) nos horários das próximas 4 semanas conforme o formato, para o Calendário mostrar o plano de um mês. Decisão do Eduardo, 03/12/2026: "Reservar 4 semanas à frente"; itens "aguardando fato" só entram quando o fato acontecer.

## Regras

- Só preenche horário com `tema` = `Pauta livre` (ou vazio), **não** editado à mão (`editado_em` nil), sem roteiro aprovado e não gravado. Os demais são ignorados (e contados).
- A reserva grava `tema` e `tese`; **não** marca `editado_em` (subir o plano de novo pode trocar o tema reservado).
- Só horários futuros da conta do token.

## Task 1 (hub)

- `Ramon::CalendarioConteudo.reservar_temas(account, reservas) -> { reservados:, ignorados: }`, `reservas` = `[{ slot_id, tema, tese? }]`; tema vazio → `Erro`; tudo numa transação.
- API pública: `POST conteudo/slots/temas { reservas: [...] }` → 200 `{ reservados, ignorados }`; `Erro` → 422. Rota registrada no FORK-PONTOS (linha das rotas de conteúdo).
- Specs: reserva em "Pauta livre"; ignora editado à mão / tema já definido / roteiro aprovado / gravado / passado / outra conta; tema vazio 422; token errado 401.

## Task 2 (motor, no PR #3)

- `hub().reservarTemas(reservas)` + CLI `reservar <arquivo.json>`; teste.
- `skills/scan.md` passo 0b: ler o Calendário de **28 dias**; para cada horário "Pauta livre" das semanas 2–4, reservar tema por formato (notícia/novidade → Reel; explicação/passo a passo → carrossel; data/aviso/dado único → estático), vindo da fila `pronto-para-pauta` e de evergreen do PLAYBOOK-SEO, respeitando os 60 dias e a variedade de teses na semana. "Aguardando fato" nunca é reservado.

## Pré-preenchimento (controlador)

- Reservar já 11/01–05/02/2027 (20 horários + Trial Reels) com a fila pronta + evergreen, via `reservar_temas` na VPS depois do deploy.
