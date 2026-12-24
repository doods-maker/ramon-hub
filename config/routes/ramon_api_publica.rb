# Captação, .ics da agenda, webhooks, MCP, agente, conteúdo do Instagram e esteira, em /public/api/v1. Carregado por `draw` em config/routes.rb.
# Ramon — captação de leads das landing pages (token via header X-Capture-Token;
# a rota com token no path fica por compatibilidade até as LPs migrarem)
post 'ramon_leads', to: 'ramon_leads#create'
# ramon: legado mantido — token de captação é público (JS das LPs); remover só com log de acesso provando zero uso
post 'ramon_leads/:capture_token', to: 'ramon_leads#create'

# Ramon — .ics da reunião (token assinado; o token pode ter ponto, por isso a restrição em vez de :token.ics)
get 'agenda/:token', to: 'agenda_ics#show', constraints: { token: %r{[^/]+\.ics} }, format: false

# Ramon — webhook do Flowter/ADVBOX (Bearer estático — o Flowter não assina HMAC)
post 'advbox_webhooks', to: 'advbox_webhooks#create'

# Ramon — webhook do ZapSign (assinaturas do painel); segredo fixo no header X-Ramon-Secret
post 'zapsign_webhooks', to: 'zapsign_webhooks#create'

# Ramon — servidor MCP p/ os Claude Cowork (item 29): leitura e escrita
# (AdvBox). GET/DELETE = 405 (sem stream SSE). Token pelo cabeçalho
# X-Mcp-Token (runner do agente) ou via ?token= (conector do claude.ai,
# que não manda cabeçalho; o filter_parameters mascara no log do Rails,
# mas não no do proxy). A rota antiga com o token no PATH foi removida
# 20/07 (vazava o token no log) — connectors migrados.
post 'mcp', to: 'mcp#create'
match 'mcp', to: 'mcp#not_allowed', via: [:get, :delete]

# Ramon — API do agente do hub (Claude na VPS). Token pelo cabeçalho
# X-Agente-Token; ?token= segue aceito para o runner antigo.
get  'agente/contexto',  to: 'agente#contexto'
post 'agente/nota',      to: 'agente#nota'
post 'agente/arquivo',   to: 'agente#arquivo'
post 'agente/execucoes', to: 'agente#execucoes'
# Ramon — conteúdo do Instagram (rotina cloud + worker de montagem). Token no header X-Conteudo-Token.
post 'conteudo/pecas', to: 'conteudo#criar'
post  'conteudo/pecas/proxima',     to: 'conteudo#proxima'
patch 'conteudo/pecas/:id/montada', to: 'conteudo#montada'
patch 'conteudo/pecas/:id/falha',   to: 'conteudo#falha'
patch 'conteudo/pecas/:slug/publicada', to: 'conteudo#publicada'
get  'conteudo/calendario', to: 'conteudo#calendario'
post 'conteudo/roteiros',   to: 'conteudo#roteiro'
post 'conteudo/slots/temas', to: 'conteudo#reservar_temas'
get  'conteudo/temas',      to: 'conteudo#temas'
get  'conteudo/blogs',      to: 'conteudo#blogs'
patch 'conteudo/pecas/:slug/blog', to: 'conteudo#blog'
post 'conteudo/temas',      to: 'conteudo#registrar_temas'
# Hook da esteira: pedidos de permissão (ADR 0014).
post 'esteira/aprovacoes', to: 'esteira_aprovacoes#create'
get 'esteira/aprovacoes/:id', to: 'esteira_aprovacoes#show'
