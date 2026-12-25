require 'rails_helper'

# Os roteiros aprovados (db/seeds/ramon/roteiros) rodando no motor de verdade: cada exemplo é um caminho do rascunho de
# 14/10 e confere, antes de cada resposta, que o motor pergunta exatamente aquele passo (os "vai para" levam ao lugar certo).
RSpec.describe 'Ramon::Roteiro (roteiros semeados)' do # rubocop:disable RSpec/DescribeClass -- Ramon::Roteiro explícito: described_class guarda o módulo antigo após reload
  let(:account) { create(:account) }
  let(:novo) { account.lead_stages.find_by!(name: 'Novo') }
  let(:acidente) { 'Auxílio-acidente (B36)' }
  let(:bpc) { 'BPC/LOAS (idoso ou pessoa com deficiência)' }
  let(:maternidade) { 'Salário-maternidade' }
  let(:trab_acidente) { 'Trabalhista — acidente ou doença do trabalho' }
  let(:trab_ri) { 'Trabalhista — rescisão indireta' }
  let(:trab_vinculo) { 'Trabalhista — reconhecimento de vínculo' }
  let(:trab_ds) { 'Trabalhista — direito suprimido' }
  let(:ir) { 'Isenção de IR por doença grave' }
  let(:b31) { 'Auxílio por incapacidade temporária (auxílio-doença / B31)' }
  let(:b32) { 'Aposentadoria por incapacidade permanente (invalidez / B32)' }
  let(:acrescimo) { 'Acréscimo de 25% (grande invalidez)' }
  let(:aposentadoria) { 'Aposentadoria (idade, tempo, especial, rural e PcD)' }

  before do
    travel_to Time.zone.local(2026, 10, 14, 12)
    Ramon::Roteiro::Seed.new(account).run
  end

  def lead_da(tese)
    create(:lead, account: account, thesis: account.theses.find_by!(name: tese), lead_stage: novo,
                  conversation: create(:conversation, account: account, status: :pending))
  end

  # Responde em ordem; cada par = [chave, valor, saida_id]. Devolve o resultado do último registro.
  def responder(lead, *pares)
    pares.map do |chave, valor, saida_id|
      expect(Ramon::Roteiro.atual(lead.reload)[:passo]&.chave).to eq(chave)
      Ramon::Roteiro.registrar(lead.reload, chave: chave, valor: valor, saida_id: saida_id)
    end.last
  end

  def comuns = [%w[nome Maria], %w[tem_advogado não]]
  def planejamento = 'Planejamento previdenciário'

  it 'semeia 3 passos comuns, 19/10/13 nas previdenciárias, 7 na de IR e 8/5/14/7 nas trabalhistas; rodar de novo não cria nada' do
    contar = ->(nome) { RoteiroPasso.where(account: account, thesis: nome && account.theses.find_by!(name: nome)).count }

    expect([nil, acidente, bpc, maternidade, ir].map(&contar)).to eq([3, 19, 10, 13, 7])
    expect([trab_acidente, trab_ri, trab_vinculo, trab_ds].map(&contar)).to eq([8, 5, 14, 7])
    expect([b31, b32, acrescimo, aposentadoria, planejamento].map(&contar)).to eq([12, 12, 6, 11, 9])

    de_novo = Ramon::Roteiro::Seed.new(account).run
    expect(de_novo).to include(passos_atualizados: 136)
    expect(de_novo).not_to have_key(:passos_criados)
  end

  it 'auxílio-acidente: acidente de carteira, sem aposentadoria, com sequela e sem laudo → qualificado' do
    lead = lead_da(acidente)
    res = responder(lead, *comuns, %w[evento Acidente], ['funcao', 'pedreiro, assentava tijolo'], %w[data_evento 15/03/2025],
                    %w[auxilio_doenca não], ['regime', 'Carteira assinada'], %w[aposentado não],
                    ['sequela', 'dói o ombro e perdeu força', 'limitacao'], ['pedido_inss_data', 'não pediu'],
                    ['ja_pediu_inss', 'Não pediu'], ['laudo', 'Não tem'])

    expect(res[:estado]).to include('desfecho' => 'qualificado')
    expect(res[:mensagem]).to include('vale a pena um advogado olhar')
    expect(lead.conversation.reload.label_list).to include('acidente', 'falta-laudo')
    expect(account.copilot_suggestions.pending.find_by!(lead: lead, kind: 'move_stage').payload)
      .to include('etapa_sugerida' => 'Qualificação')
  end

  it 'auxílio-acidente: doença sem ligação com o trabalho vai para a equipe ver outro benefício (24/12)' do
    res = responder(lead_da(acidente), *comuns, ['evento', 'Doença sem ligação com o trabalho'])

    expect(res[:estado]).to include('desfecho' => 'humano', 'motivo' => include('auxílio-doença ou invalidez'))
    expect(res[:mensagem]).to include('pode haver outro benefício')
  end

  # Regra 11: numa mensagem só o lead conta que está de licença; a ordem em que a IA grava não come pergunta.
  it 'auxílio-acidente: resposta adiantada que pularia a função e a data espera a vez' do
    lead = lead_da(acidente)
    responder(lead, *comuns, %w[evento Acidente])
    adiantado = Ramon::Roteiro.registrar(lead.reload, chave: 'auxilio_doenca', valor: 'sim')

    expect(adiantado[:erro]).to include('funcao')
    expect(Ramon::Roteiro.atual(lead.reload)[:passo].chave).to eq('funcao')
  end

  # Review Focus 4 (D17).
  it 'auxílio-acidente: desempregado sem seguro-desemprego vai para a equipe, não para o Perdido' do
    lead = lead_da(acidente)
    res = responder(lead, *comuns, %w[evento Acidente], %w[funcao pedreiro], %w[data_evento 2025-03-15], %w[auxilio_doenca não],
                    %w[regime Desempregado], %w[teve_carteira_antes sim], %w[ultimo_vinculo 2023-10-15],
                    %w[mais_de_120 Não], %w[desemprego Não])

    expect(res[:estado]).to include('desfecho' => 'humano', 'motivo' => include('Súmula 27'))
    expect(account.copilot_suggestions.pending.where(lead: lead, kind: 'acao')).to be_empty
  end

  it 'auxílio-acidente: sem carteira, por fora, na época → desqualificado sem perguntar mais nada' do
    res = responder(lead_da(acidente), *comuns, %w[evento Acidente], %w[funcao telhadista], %w[data_evento 2025-07-15],
                    %w[auxilio_doenca não], ['regime', 'Sem carteira, por fora'])

    expect(res[:estado]).to include('desfecho' => 'desqualificado', 'aguarda_equipe' => true)
  end

  # Review Focus 4 (D10) e 3 (auxílio-doença pula o vínculo).
  it 'auxílio-acidente: autônomo sem carteira anterior → Perdido sugerido; com auxílio-doença pula o vínculo' do
    lead_autonomo = lead_da(acidente)
    base = [*comuns, %w[evento Acidente], %w[funcao pedreiro], %w[data_evento 2025-03-15]]
    autonomo = responder(lead_autonomo, *base, %w[auxilio_doenca não],
                         ['regime', 'Autônomo ou MEI'], %w[autonomo_carteira_antes não])
    com_auxilio = responder(lead_da(acidente), *base, %w[auxilio_doenca sim], %w[aposentado sim], ['aposentadoria_quando', 'Antes do acidente'])

    expect(autonomo[:estado]).to include('desfecho' => 'desqualificado', 'aguarda_equipe' => true)
    expect(account.copilot_suggestions.pending.find_by!(lead: lead_autonomo, kind: 'acao').payload)
      .to include('lost_reason' => 'Sem viabilidade')
    expect(com_auxilio[:estado]).to include('desfecho' => 'desqualificado', 'motivo' => 'aposentado antes do acidente')
  end

  # A renda vem antes (24/12); idoso pula deficiência, duração e laudo.
  it 'BPC: renda até 1/4 do salário mínimo e 65+ vai direto ao CadÚnico e qualifica' do
    lead = lead_da(bpc)
    res = responder(lead, *comuns, ['para_quem', 'Para a própria pessoa'], %w[recebe_beneficio não], %w[moradores 3],
                    ['renda_total', 'R$ 1.200,00'], %w[nascimento 1955-05-10], %w[cadunico Não])

    expect(res[:estado]).to include('desfecho' => 'qualificado')
    expect(res[:estado].dig('respostas', 'renda_total', 'calc')).to include('resultado' => 'abaixo')
    expect(lead.conversation.reload.label_list).to include('idoso')
  end

  it 'BPC: menos de 65 com deficiência antiga passa pelo laudo e termina no CadÚnico' do
    lead = lead_da(bpc)
    res = responder(lead, *comuns, ['para_quem', 'Para um familiar'], %w[recebe_beneficio não], %w[moradores 3],
                    ['renda_total', 'R$ 1.200,00'], %w[nascimento 1990-05-10], ['deficiencia', 'não anda sozinho', 'tem'],
                    ['duracao', '2 anos ou mais'], ['laudo', 'Não tem'], ['cadunico', 'Sim, atualizado'])

    expect(res[:estado]).to include('desfecho' => 'qualificado')
    expect(lead.conversation.reload.label_list).to include('falta-laudo')
  end

  it 'BPC: corrigir os moradores refaz a conta da renda em vez de seguir com a antiga' do
    lead = lead_da(bpc)
    responder(lead, *comuns, ['para_quem', 'Para um familiar'], %w[recebe_beneficio não], %w[moradores 2], %w[renda_total 1621])
    expect(Ramon::Roteiro.atual(lead.reload)[:passo].chave).to eq('gastos_saude')

    expect(Ramon::Roteiro.registrar(lead, chave: 'moradores', valor: '4')[:proximo].chave).to eq('renda_total')
    expect(Ramon::Roteiro.registrar(lead.reload, chave: 'renda_total', valor: '1621')[:proximo].chave).to eq('nascimento')
  end

  it 'salário-maternidade: "pedi e foi negado" dito cedo não encerra antes da data do parto e do trabalho' do
    lead = lead_da(maternidade)
    responder(lead, *comuns, ['para_quem', 'É a mãe'], ['situacao', 'Bebê já nasceu'], %w[ja_recebeu não])

    expect(Ramon::Roteiro.registrar(lead.reload, chave: 'ja_pediu_inss', valor: 'Pediu e foi negado')[:erro]).to include('data_parto')
  end

  it 'trabalhista: a pergunta aberta da queixa vai sozinha' do
    lead = lead_da(trab_ri)
    responder(lead, *comuns, %w[processo_anterior Não], ['ainda_trabalha', 'Ainda trabalha lá'])

    texto = Ramon::Roteiro.texto_atual(lead.reload)
    expect(texto).to include('chave: queixa')
    expect(texto).not_to include('Pode perguntar junto')
  end

  it 'BPC: renda acima de 1/4 — com gasto de saúde vai para a equipe, sem gasto é desqualificado (D21)' do
    pares = [*comuns, ['para_quem', 'Para um familiar'], %w[recebe_beneficio não],
             %w[moradores 2], %w[renda_total 1621]]

    expect(responder(lead_da(bpc), *pares, %w[gastos_saude sim])[:estado]).to include('desfecho' => 'humano')
    expect(responder(lead_da(bpc), *pares, %w[gastos_saude não])[:estado]).to include('desfecho' => 'desqualificado')
  end

  # Review Focus 3: grávida não passa por "já recebeu"; a data do parto é a prevista pela conta (D28).
  it 'salário-maternidade: grávida que paga o INSS em dia e não pediu → qualificada' do
    res = responder(lead_da(maternidade), *comuns, ['para_quem', 'É a mãe'], %w[situacao Grávida], %w[semanas 30],
                    %w[data_parto 2026-12-23], ['trabalho', 'Paga o INSS por conta e está em dia'],
                    ['pedido_inss_data', 'não pediu'], ['ja_pediu_inss', 'Não pediu'])

    expect(res[:estado]).to include('desfecho' => 'qualificado')
    expect(res[:estado].dig('respostas', 'semanas', 'calc', 'detalhe')).to include('23/12/2026')
  end

  it 'salário-maternidade: desempregada fora do período de graça é desqualificada; rural vai para a equipe' do
    base = [*comuns, ['para_quem', 'É a mãe'], ['situacao', 'Bebê já nasceu'], %w[ja_recebeu não], %w[data_parto 15/06/2026]]
    fora = responder(lead_da(maternidade), *base, ['trabalho', 'Saiu do emprego e ficou desempregada'],
                     %w[ultima_contribuicao 2023-01-15])
    rural = responder(lead_da(maternidade), *base, ['trabalho', 'Trabalhadora rural ou pescadora'])

    expect(fora[:estado]).to include('desfecho' => 'desqualificado')
    expect(rural[:estado]).to include('desfecho' => 'humano', 'motivo' => include('rural'))
  end

  # Teses trabalhistas (rascunho 14/10): prazos pelas calculadoras, a tese não muda dentro do roteiro.
  it 'trabalhista acidente: sequela da lista e dentro dos prazos → qualificado; saiu há mais de 2 anos → equipe (aux.-acidente)' do
    base = [*comuns, %w[processo_anterior Não], ['evento', 'Acidente no trabalho ou no trajeto'],
            %w[funcao soldador], ['sequela', 'perdeu força na mão', 'na_lista'], ['ainda_trabalha', 'Já saiu']]
    lead = lead_da(trab_acidente)
    ok = responder(lead, *base, %w[data_saida 2025-10-15], %w[data_evento 2024-10-15], ['cat_afastamento', 'Só a CAT'])
    prescrito = responder(lead_da(trab_acidente), *base, %w[data_saida 2023-06-15])

    expect(ok[:estado]).to include('desfecho' => 'qualificado')
    expect(lead.conversation.reload.label_list).to include('trab-acidente', 'ver-aux-acidente')
    expect(prescrito[:estado]).to include('desfecho' => 'humano', 'motivo' => include('aux.-acidente'))
  end

  it 'trabalhista rescisão indireta: queixa enquadrada → qualificado; quem já saiu vai para a equipe (outra tese)' do
    base = [*comuns, %w[processo_anterior Não]]
    ri = responder(lead_da(trab_ri), *base, ['ainda_trabalha', 'Ainda trabalha lá'],
                   ['queixa', 'o salário atrasa todo mês'], %w[funcao pedreiro], ['hipotese', 'Salário atrasado (3 meses ou atraso todo mês)'])
    saiu = responder(lead_da(trab_ri), *base, ['ainda_trabalha', 'Já saiu'])

    expect(ri[:estado]).to include('desfecho' => 'qualificado')
    expect(saiu[:estado]).to include('desfecho' => 'humano', 'motivo' => include('outra tese'))
  end

  it 'trabalhista vínculo: a IA julga no fim; saiu há mais de 2 anos é desqualificado' do
    base = [*comuns, %w[processo_anterior Não], ['situacao', 'Sem carteira e já saiu']]
    perguntas = %w[funcao dias_semana tempo_servico pagamento horario ordens faltas substituto pf_ou_pj punicoes].map { |c| [c, 'resposta'] }
    vinculo = responder(lead_da(trab_vinculo), *base, %w[data_saida 2026-03-15], *perguntas, ['julgamento', 'os 4 aparecem', 'vinculo'])
    prescrito = responder(lead_da(trab_vinculo), *base, %w[data_saida 2024-01-15])

    expect(vinculo[:estado]).to include('desfecho' => 'qualificado')
    expect(prescrito[:estado]).to include('desfecho' => 'desqualificado')
  end

  it 'trabalhista direito suprimido: nenhuma hipótese → desqualificado; prazo de 2 anos vencendo → equipe URGENTE' do
    base = [*comuns, %w[processo_anterior Não], ['situacao', 'Tinha carteira e já saiu']]
    nenhuma = responder(lead_da(trab_ds), *base, %w[data_saida 2026-01-15], ['queixa', 'nada de errado'],
                        %w[funcao vendedor], ['tipo_saida', 'Pediu demissão'], %w[hipotese Nenhuma])
    urgente = responder(lead_da(trab_ds), *base, %w[data_saida 2024-12-15])

    expect(nenhuma[:estado]).to include('desfecho' => 'desqualificado')
    expect(urgente[:estado]).to include('desfecho' => 'humano', 'motivo' => start_with('URGENTE'))
  end

  it 'isenção de IR: aposentado do INSS acima do corte, com doença da lista e laudo → qualificado' do
    lead = lead_da(ir)
    res = responder(lead, *comuns, ['aposentado', 'Aposentado ou pensionista do INSS'], ['renda', 'R$ 6.500,00'],
                    ['doenca', 'câncer de mama, operei em 2022', 'da_lista'], %w[diagnostico 2022-03-15],
                    ['pedido_data', 'não pediu'], ['ja_pediu', 'Nunca pediu'], %w[laudo Tem])

    expect(res[:estado]).to include('desfecho' => 'qualificado')
    expect(res[:estado].dig('respostas', 'doenca', 'valor')).to include('câncer')
    expect(lead.conversation.reload.label_list).to include('isencao-ir')
  end

  it 'isenção de IR: renda até o corte vai para a equipe; regime próprio e doença fora da lista são desqualificados' do
    inss = [*comuns, ['aposentado', 'Aposentado ou pensionista do INSS']]
    corte = responder(lead_da(ir), *inss, %w[renda 5000])
    lead_servidor = lead_da(ir)
    servidor = responder(lead_servidor, *comuns, ['aposentado', 'Servidor público aposentado ou pensionista de regime próprio'])
    fora = responder(lead_da(ir), *inss, %w[renda 7000], ['doenca', 'pressão alta controlada', 'fora_da_lista'])

    expect(corte[:estado]).to include('desfecho' => 'humano', 'motivo' => include('restituição'))
    expect(servidor[:estado]).to include('desfecho' => 'desqualificado')
    expect(account.copilot_suggestions.pending.find_by!(lead: lead_servidor, kind: 'acao').payload)
      .to include('lost_reason' => 'Fora da área')
    expect(fora[:estado]).to include('desfecho' => 'desqualificado', 'motivo' => include('lista legal'))
  end

  # Roteiros novos (24/12).
  def historia = [%w[aposentado não], ['historia', 'hérnia de disco, não consigo carregar peso', 'impede'], %w[inicio 2026-08-15]]

  it 'auxílio-doença: carteira, mais de 1 ano de INSS → qualificado; negado há mais de 5 anos vai para a equipe' do
    base = [*comuns, *historia, %w[relacao_trabalho Não], ['trabalho', 'Carteira assinada'], %w[um_ano_inss Sim]]
    ok = responder(lead_da(b31), *base, ['pedido_inss_data', 'não pediu'], ['ja_pediu_inss', 'Não pediu'], %w[laudo Tem])
    antigo = responder(lead_da(b31), *base, %w[pedido_inss_data 03/2019], ['ja_pediu_inss', 'Negado ou cortado há mais de 5 anos'])

    expect(ok[:estado]).to include('desfecho' => 'qualificado')
    expect(antigo[:estado]).to include('desfecho' => 'humano')
  end

  it 'auxílio-doença: sequela do trabalho marca o auxílio-acidente; menos de 1 ano de INSS vai para a equipe, sem desqualificar' do
    lead = lead_da(b31)
    res = responder(lead, *comuns, *historia, ['relacao_trabalho', 'Sim, e ficou sequela'], ['trabalho', 'Por conta própria ou MEI'],
                    ['um_ano_inss', 'Menos de 1 ano'])

    expect(res[:estado]).to include('desfecho' => 'humano', 'motivo' => include('12 contribuições'))
    expect(lead.conversation.reload.label_list).to include('ver-aux-acidente')
  end

  it 'auxílio-doença: sem trabalho dentro do período de graça segue; muito depois é desqualificado; aposentado também' do
    base = [*comuns, *historia, %w[relacao_trabalho Não], ['trabalho', 'Sem trabalho']]
    dentro = responder(lead_da(b31), *base, %w[ultimo_vinculo 2026-03-15])
    fora = responder(lead_da(b31), *base, %w[ultimo_vinculo 2020-03-15])
    aposentado = responder(lead_da(b31), *comuns, %w[aposentado sim])

    expect(dentro[:proximo].chave).to eq('um_ano_inss')
    expect([fora, aposentado].map { |r| r[:estado]['desfecho'] }).to all(eq('desqualificado'))
  end

  it 'invalidez: quem não consegue mais trabalhar em nada ganha só a etiqueta, e o roteiro segue' do
    lead = lead_da(b32)
    res = responder(lead, *comuns, %w[aposentado não], ['historia', 'não consigo mais fazer nada', 'nao_consegue_mais'])

    expect(res[:proximo].chave).to eq('inicio')
    expect(lead.conversation.reload.label_list).to include('possivel-invalidez')
  end

  it 'acréscimo de 25%: só aposentadoria por invalidez com ajuda permanente' do
    ok = responder(lead_da(acrescimo), *comuns, %w[invalidez Sim], ['ajuda', 'para tomar banho e comer', 'precisa'],
                   %w[desde_quando 2025-01-15], ['laudo', 'Não tem'], ['pedido_inss_data', 'não pediu'], ['ja_pediu_inss', 'Não pediu'])
    outra = responder(lead_da(acrescimo), *comuns, ['invalidez', 'Outra aposentadoria'])

    expect(ok[:estado]).to include('desfecho' => 'qualificado')
    expect(outra[:estado]).to include('desfecho' => 'desqualificado')
  end

  it 'aposentadoria: levanta os dados e a oportunidade cruzada só marca a etiqueta; já aposentado vai para a equipe' do
    lead = lead_da(aposentadoria)
    dados = [%w[nascimento 1960-02-10], ['anos_contribuicao', 'uns 8 anos'], ['inicio_trabalho', '1980, parou em 1995'], %w[sexo Mulher],
             ['tipo_trabalho', 'faxineira'], %w[tempo_especial nenhum], ['outros_tempos', 'não']]
    res = responder(lead, *comuns, ['ja_recebe', 'Não recebe'], *dados, ['pedido_inss_data', 'não pediu'], ['ja_pediu_inss', 'Não pediu'],
                    ['oportunidade', 'Ver BPC'])
    lead_revisao = lead_da(aposentadoria)
    revisao = responder(lead_revisao, *comuns, ['ja_recebe', 'Já é aposentado'])

    expect(res[:estado]).to include('desfecho' => 'qualificado')
    expect(res[:mensagem]).to include('CNIS')
    expect(lead.conversation.reload.label_list).to include('ver-bpc')
    expect(revisao[:estado]).to include('desfecho' => 'humano')
    expect(lead_revisao.conversation.reload.label_list).to include('ver-revisao')
  end

  it 'aposentadoria: tipo de trabalho e anos nesse trabalho não saem na mesma mensagem' do
    lead = lead_da(aposentadoria)
    responder(lead, *comuns, ['ja_recebe', 'Não recebe'], %w[nascimento 1970-02-10], ['anos_contribuicao', 'uns 25'],
              %w[inicio_trabalho 1990], %w[sexo Homem])

    expect(Ramon::Roteiro.texto_atual(lead.reload)).not_to include('Pode perguntar junto')
  end

  it 'planejamento: do objetivo à reunião com o Dr. Ramon' do
    res = responder(lead_da(planejamento), *comuns, %w[ja_aposentado não], %w[nascimento 1980-02-10], ['anos_contribuicao', 'uns 20'],
                    %w[inicio_trabalho 1998], %w[sexo Homem], ['objetivo', 'quando posso me aposentar'], %w[tipo_trabalho vendedor],
                    %w[tempo_especial nenhum], ['outros_tempos', 'quartel em 1999'])

    expect(res[:estado]).to include('desfecho' => 'qualificado')
    expect(res[:mensagem]).to include('Dr. Ramon')
  end
end
