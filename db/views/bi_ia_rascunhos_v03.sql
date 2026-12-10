-- v03 (IA-24): a mensagem carimbada de cada nota e buscada na PROPRIA conversa (LATERAL pelo indice de
-- conversation_id), em vez de varrer e ler o JSON de todas as mensagens do banco a cada consulta.
-- Mesmas colunas e mesmo resultado da v02; o filtro de conta/data de quem consulta desce ate as notas.
-- Diverge da v02 so em dois casos que o carimbo (Ramon::RascunhoCarimbo) nao produz: carimbo em OUTRA conversa ou
-- ANTERIOR a nota. A v02 casava qualquer mensagem com o nota_id; a v03 nao conta isso como resposta (certo: o
-- carimbo nasce sempre na mesma conversa, depois da nota). Spec: spec/db/bi_ia_views_spec.rb.
-- Notas-rascunho do Assistente e o que o humano fez com elas (metrica D8 / decisao D7).
WITH notas AS (
  SELECT m.id AS nota_id, m.account_id, m.conversation_id, m.inbox_id, m.created_at AS criado_em
  FROM messages m
  WHERE m.private = true AND m.sender_type = 'Captain::Assistant'
    AND m.content LIKE 'RASCUNHO (revisar antes de enviar):%'
)
SELECT n.nota_id, n.account_id, n.conversation_id, n.inbox_id, n.criado_em,
       COALESCE(e.desfecho,
                CASE WHEN EXISTS (SELECT 1 FROM messages i WHERE i.conversation_id = n.conversation_id
                                    AND i.message_type = 0 AND i.created_at > n.criado_em)
                     THEN 'sem_resposta' ELSE 'pendente' END) AS desfecho,
       e.mensagem_id,
       ROUND(EXTRACT(EPOCH FROM (e.enviada_em - n.criado_em)) / 60.0, 1) AS minutos_ate_envio
FROM notas n
LEFT JOIN LATERAL (
  SELECT m.id AS mensagem_id, m.created_at AS enviada_em,
         (m.content_attributes #>> '{}')::jsonb->'ramon_rascunho_ia'->>'desfecho' AS desfecho
  FROM messages m
  WHERE m.conversation_id = n.conversation_id AND m.created_at >= n.criado_em
    AND ((m.content_attributes #>> '{}')::jsonb->'ramon_rascunho_ia'->>'nota_id')::bigint = n.nota_id
  ORDER BY m.created_at
  LIMIT 1
) e ON true
