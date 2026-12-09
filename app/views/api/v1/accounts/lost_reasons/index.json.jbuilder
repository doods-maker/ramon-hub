# contagem e uso vêm de LostReason.com_uso (3 consultas, sem N+1)
json.array! @records, partial: 'api/v1/accounts/lost_reasons/lost_reason', as: :lost_reason
