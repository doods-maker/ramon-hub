-- v02: + trial e mae_id (no fim) para separar story (mae_id) e reel trial no Metabase.
SELECT
  id,
  account_id,
  tipo,
  tese,
  gancho,
  status,
  COALESCE(agendado_para, updated_at) AS publicado_em,
  permalink,
  alcance,
  salvamentos,
  compartilhamentos,
  curtidas,
  comentarios,
  metricas_em,
  trial,
  mae_id
FROM ramon_pecas
WHERE status = 'publicado'
