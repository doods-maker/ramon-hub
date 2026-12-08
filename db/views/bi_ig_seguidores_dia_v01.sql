-- v01: seguidores por dia (Ramon::IgSeguidoresJob) × formato das peças do hub publicadas no dia (data em São Paulo).
-- Story fica de fora (mae_id); reel de teste aparece como trial_reel. O formato dos posts feitos fora do hub não está no banco.
SELECT
  s.account_id,
  s.data,
  EXTRACT(ISODOW FROM s.data)::integer AS dia_semana,
  s.seguiram,
  s.deixaram,
  s.seguiram - s.deixaram AS saldo,
  (
    SELECT string_agg(DISTINCT CASE WHEN p.trial THEN 'trial_reel' ELSE p.tipo END, ', ')
    FROM ramon_pecas p
    WHERE p.account_id = s.account_id
      AND p.status = 'publicado'
      AND p.mae_id IS NULL
      AND ((COALESCE(p.agendado_para, p.updated_at) AT TIME ZONE 'UTC') AT TIME ZONE 'America/Sao_Paulo')::date = s.data
  ) AS formatos
FROM ramon_ig_seguidores_dia s
