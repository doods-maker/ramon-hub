# Páginas públicas da banca e Painel do Cliente. Carregado por `draw` em config/routes.rb.
# Retorno do OAuth do Google Agenda (público; segurança no state)
get 'ramon/google_agenda/callback', to: 'ramon/google_agenda_callbacks#show'
# Portão do painel dos agentes: forward_auth do Caddy (ADR 0013).
get 'ramon_painel_agentes/portao', to: 'ramon/painel_agentes_portao#show'
# Abrir no Drive a peça que a esteira gerou (link do Quadro do painel; mesma sessão do portão).
get 'ramon_painel_agentes/peca', to: 'ramon/painel_agentes_peca#show'
# Ramon — Portal do cliente: página HTML pública com link mágico por lead
# (fora do namespace :public, que força format json; a página é server-rendered ERB)
get 'portal/:token', to: 'public/portal#show', as: :ramon_portal
post 'portal/:token/upload', to: 'public/portal#upload', as: :ramon_portal_upload
# Revisão pública de peça/roteiro: só ver e comentar (token = credencial). Nenhuma outra rota em /r/.
get 'r/:token', to: 'public/ramon_revisao#show', as: :ramon_revisao
post 'r/:token/comentar', to: 'public/ramon_revisao#comentar', as: :ramon_revisao_comentar
# Placar de TV pelo link só de leitura (só os dados da TV, só GET). O token vem no cabeçalho X-Tv-Token, nunca no
# caminho (log); a página é /app/tv#t=<token>.
get 'ramon_tv', to: 'public/ramon_tv#show', as: :ramon_tv_publica

# Painel do Cliente (cliente.ramonantonio.adv.br → Caddy redir / → /cliente).
# Fora do namespace :public (força JSON) e fora de Portal:: (help center).
scope path: 'cliente', module: :cliente, as: :cliente do
  get '/', to: 'sessoes#new', as: :root
  post 'entrar', to: 'sessoes#create', as: :entrar
  get 'esqueci', to: 'sessoes#esqueci', as: :esqueci
  post 'codigo', to: 'sessoes#codigo', as: :codigo
  post 'entrar-codigo', to: 'sessoes#verificar', as: :entrar_codigo
  delete 'sair', to: 'sessoes#destroy', as: :sair
  resource :senha, only: [:edit, :update], controller: 'senhas'
  get 'inicio', to: 'painel#show', as: :inicio
  get 'documentos', to: 'painel#documentos', as: :documentos
  get 'equipe', to: 'painel#equipe', as: :equipe
  get 'conta', to: 'painel#conta', as: :conta
  post 'termos', to: 'painel#aceitar_termos', as: :termos
  post 'ia', to: 'painel#consentir_ia', as: :ia
  get 'boas-vindas', to: 'painel#boas_vindas', as: :boas_vindas
  post 'atualizar', to: 'painel#atualizar', as: :atualizar
  get 'processos/:lawsuit_id', to: 'painel#processo', as: :processo
  post 'processos/:lawsuit_id/envios', to: 'painel#enviar', as: :envios
  get 'assinaturas/:id', to: 'painel#assinatura', as: :assinatura
  get 'assinaturas/:id/baixar', to: 'painel#baixar_assinatura', as: :baixar_assinatura
  get 'envios/:id/arquivo', to: 'painel#baixar_envio', as: :baixar_envio
end
