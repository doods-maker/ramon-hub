# ponytail: 2-3 consultas por motivo (contagem e uso); o catálogo tem dezenas, não milhares
json.array! @records, partial: 'api/v1/accounts/lost_reasons/lost_reason', as: :lost_reason
