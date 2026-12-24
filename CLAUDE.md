# ramon-hub — contexto da banca (permanente)

Fork pesado do **Chatwoot v4.15.1** operado pela **Ramon Antonio Advogados** —
o **sistema central do escritório**: CRM/funil de leads, atendimento WhatsApp
com IA, agenda, automações em fluxo, painel do cliente, cálculos, BI.
Repo: `doods-maker/ramon-hub`, branch principal `ramon`. Produção na VPS
(`ssh root@185.194.216.67`; deploy = `git pull` + `docker compose up --build`).

## ⚠️ Regras inegociáveis

- **Merge e deploy autônomos (desde 09/07/2026, ordem do Eduardo):** PR com CI
  100% verde pode ser mergeado e deployado sem OK caso a caso. Contrapartida:
  registrar o que subiu + roteiro de smoke em doc pro Eduardo revisar.
- **Sem ambiente local** (sem Ruby/Postgres na máquina) → quem valida é
  **PR + CI**. CI vermelho não mergeia.
- **ssh de escrita na VPS é barrado para o Claude** → comando que altera a VPS
  vai pronto para o Eduardo rodar com `!`.
- **Texto que fala com cliente é gate do Eduardo:** o código sobe, o texto só
  liga com aprovação explícita.
- **UI/UX segue `docs/regras-de-design.md`, inclusive os Padrões Astryx
  (09/12/2026, ordem do Eduardo):** todo PR que mexe em tela confere a lista
  antes do print claro/escuro, e o corpo do PR tem a seção "Regras de design"
  dizendo o que foi conferido. O que não der para cumprir vira exceção escrita,
  com o motivo. Tela antiga que o PR toca sai do PR mais perto da regra do que
  entrou (sem reescrever o que o PR não toca).

## Código (convenções do Chatwoot que valem aqui)

- **Lint antes do push:** Ruby → `rubocop-vps` (roda na VPS, ~10 s); JS/Vue →
  eslint via `node_modules`. RuboCop com linha de até 150 caracteres.
- **Vue:** Composition API com `<script setup>`; componentes PascalCase;
  **eventos custom SEMPRE camelCase** (kebab-case quebra o eslint);
  bolhas de mensagem em `components-next/`.
- **Estilo:** só classes Tailwind (cores em `tailwind.config.js`).
- **i18n:** sem string solta no template; texto nosso do backend em
  `config/locales/ramon.en.yml` **e** `ramon.pt_BR.yml` (nunca em `en.yml`, que é
  do Chatwoot; vale sobre o `AGENTS.md`); frontend em `en.json` **e** `pt_BR.json`: tela nossa nos
  `ramon*.json`; texto nosso que substitui ou acrescenta algo nos do Chatwoot em
  `i18n/ramon/{en,pt_BR}.json`, nunca nos arquivos de `locale/` do oficial — sem o pt_BR a
  tela da equipe sai em inglês (decisão do Eduardo, 07/12/2026).
- **Enterprise:** mudança em núcleo → procurar o par em `enterprise/` e manter
  compatível.
- **Mudar classe do Chatwoot:** se ela termina com `prepend_mod_with` ou
  `include_mod_with`, a mudança vai em `custom/` (`custom/README.md`), não no arquivo do oficial.
- **Commits:** Conventional Commits (`type(scope): assunto`).

## Lições do fork (não reaprender do zero)

- **Migração nova → regenerar `db/schema.rb` via scratch DB na VPS.**
- **Componente nativo pesado só monta com estado pronto** — `v-if` de
  readiness (ex.: `ConversationBox` só quando ativo).
- **Action Vuex: não desestruturar `state` cru** (quebra no-shadow).

## Onde estão as coisas

- Planos e specs: `docs/superpowers/plans/` e `docs/superpowers/specs/`
  (histórico em `docs/superpowers/_arquivo/`). ADRs: `docs/adr/`.
- Pontos onde o fork toca o Chatwoot: `docs/FORK-PONTOS-DE-REGISTRO.md`.
- Agente do hub (Claude na VPS): `deploy/agente-hub/` — lê o espelho
  `/opt/sede` (skill `/sincronizar-sede`).
- Contexto comercial: `..\..\CLAUDE.md` e `..\..\business-context.md`.
