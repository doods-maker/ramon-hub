require 'rails_helper'

# Views versionadas com scenic (Onda 3, Task 9). Sem model dedicado —
# consultamos direto via SQL, do jeito que o Metabase/BI vai consumir.
# A mensagem do Assistente (Captain::Assistant, enterprise/) e inserida por
# insert_all, sem instanciar o sender — assim a spec roda no CI FOSS.
# insert_all grava content_attributes como OBJETO json (o store grava STRING) — a view v2 le os dois.
RSpec.describe 'views bi_ia' do # rubocop:disable RSpec/DescribeClass
  let(:account) { create(:account) }
  let(:inbox) { create(:inbox, account: account) }
  let(:conversation) { create(:conversation, account: account, inbox: inbox) }
  let(:agent) { create(:user, account: account) }

  def sql(query) = ActiveRecord::Base.connection.select_all(query).to_a

  def do_assistente(content, privada: false, content_attributes: {}, created_at: Time.current, conversa: conversation)
    # rubocop:disable Rails/SkipsModelValidations
    id = Message.insert_all([{ account_id: account.id, inbox_id: inbox.id, conversation_id: conversa.id,
                               message_type: 1, private: privada, sender_type: 'Captain::Assistant', sender_id: 1,
                               content: content, content_attributes: content_attributes,
                               created_at: created_at, updated_at: created_at }], returning: :id).first['id']
    # rubocop:enable Rails/SkipsModelValidations
    Message.find(id)
  end

  it 'bi_ia_rascunhos classifica a nota pelo carimbo' do
    create(:message, conversation: conversation, account: account, inbox: inbox, message_type: :incoming, content: 'oi')
    nota = do_assistente("RASCUNHO (revisar antes de enviar):\nOla, tudo bem?", privada: true)
    create(:message, conversation: conversation, account: account, inbox: inbox, message_type: :outgoing, sender: agent,
                     content: 'Ola, tudo bem?')

    linha = sql("SELECT * FROM bi_ia_rascunhos WHERE nota_id = #{nota.id}").first
    expect(linha).to include('desfecho' => 'igual', 'conversation_id' => conversation.id)
    expect(linha['minutos_ate_envio']).to be_present
  end

  # IA-24 (v03): a mensagem carimbada é procurada na própria conversa; nota sem resposta segue pendente.
  it 'bi_ia_rascunhos casa cada nota com a mensagem carimbada da propria conversa', :aggregate_failures do
    outra = create(:conversation, account: account, inbox: inbox)
    create(:message, conversation: conversation, account: account, inbox: inbox, message_type: :incoming, content: 'oi')
    nota = do_assistente("RASCUNHO (revisar antes de enviar):\nOla, pode mandar o laudo?", privada: true)
    sem_resposta = do_assistente("RASCUNHO (revisar antes de enviar):\nBom dia", privada: true, conversa: outra)
    create(:message, conversation: conversation, account: account, inbox: inbox, message_type: :outgoing, sender: agent,
                     content: 'Bom dia, tudo certo por aqui')

    linhas = sql("SELECT nota_id, desfecho FROM bi_ia_rascunhos WHERE account_id = #{account.id}").to_h { |l| [l['nota_id'], l['desfecho']] }
    expect(linhas[nota.id]).to eq('descartado')
    expect(linhas[sem_resposta.id]).to eq('pendente')
  end

  # Casos extremos em que a v03 diverge da v02 (de propósito): o carimbo (Ramon::RascunhoCarimbo) só nasce numa
  # mensagem da MESMA conversa, criada DEPOIS da nota. A v02 casava qualquer mensagem com o nota_id; a v03 ignora o
  # carimbo de outra conversa ou anterior à nota, que não é resposta a esse rascunho. Sem resposta válida, pendente.
  it 'bi_ia_rascunhos v03 ignora carimbo de outra conversa e carimbo anterior a nota', :aggregate_failures do
    outra = create(:conversation, account: account, inbox: inbox)
    terceira = create(:conversation, account: account, inbox: inbox)
    carimbo = ->(nota) { { 'ramon_rascunho_ia' => { 'nota_id' => nota.id, 'desfecho' => 'igual' } } }
    nota_a = do_assistente("RASCUNHO (revisar antes de enviar):\nOla", privada: true, created_at: 10.minutes.ago)
    do_assistente('Ola', content_attributes: carimbo.call(nota_a), conversa: outra)
    nota_b = do_assistente("RASCUNHO (revisar antes de enviar):\nBom dia", privada: true, conversa: terceira)
    do_assistente('Bom dia', content_attributes: carimbo.call(nota_b), conversa: terceira, created_at: 1.hour.ago)

    linhas = sql("SELECT nota_id, desfecho FROM bi_ia_rascunhos WHERE account_id = #{account.id}").to_h { |l| [l['nota_id'], l['desfecho']] }
    expect(linhas[nota_a.id]).to eq('pendente')
    expect(linhas[nota_b.id]).to eq('pendente')
  end

  it 'bi_ia_conversas mede a primeira resposta e marca com_ia' do
    create(:message, conversation: conversation, account: account, inbox: inbox, message_type: :incoming, content: 'oi',
                     created_at: 10.minutes.ago)
    do_assistente('Ola!', content_attributes: { 'ramon_piloto' => { 'modo' => 'piloto_limitado' } })

    linha = sql("SELECT * FROM bi_ia_conversas WHERE conversation_id = #{conversation.id}").first
    expect(linha['com_ia']).to be(true)
    expect(linha['pilotos_enviados']).to eq(1)
    expect(linha['minutos_primeira_resposta'].to_f).to be_between(9, 11)
  end

  it 'bi_ia_conversas nao mede primeira resposta quando o agente falou antes do cliente' do
    create(:message, conversation: conversation, account: account, inbox: inbox, message_type: :outgoing, sender: agent,
                     content: 'Ola, aqui e do escritorio', created_at: 10.minutes.ago)
    create(:message, conversation: conversation, account: account, inbox: inbox, message_type: :incoming, content: 'oi')

    linha = sql("SELECT * FROM bi_ia_conversas WHERE conversation_id = #{conversation.id}").first
    expect(linha['minutos_primeira_resposta']).to be_nil
    expect(linha['com_ia']).to be(false)
  end
end
