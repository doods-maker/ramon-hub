require 'rails_helper'

RSpec.describe Ramon::Andamento::Mensagem do
  let(:esperar) { 'Seu processo foi entregue à Justiça e agora está com o juiz. Nós acompanhamos e avisamos você.' }
  let(:processo) do
    { assunto: 'Auxílio-acidente', fase: 'Justiça', fase_desde: '2026-07-29', delicado: false, ultimo_marco: nil,
      o_que_esperar: esperar, compromissos: [] }
  end
  let(:painel) { 'https://cliente.exemplo/cliente' }

  it 'fase, "desde", O que esperar e o login do Painel, cada um no seu lugar (smoke 02/12, Felix)' do
    expect(described_class.texto([processo], painel)).to eq(
      "Auxílio-acidente: seu caso está na Justiça. Está nessa fase desde 29/07/2026.\n" \
      "O que esperar: #{esperar}\n\n" \
      "Você acompanha tudo pelo Painel do Cliente. Para entrar:\n1. Abra: #{painel}\n2. Digite o seu CPF\n3. Digite a sua senha\n" \
      'Se esqueceu a senha ou não recebeu, é só me dizer que a Recepção te manda uma nova.'
    )
  end

  it 'com senha provisória, o passo a passo do convite já leva a senha' do
    expect(described_class.texto([processo], painel, senha: '482913')).to end_with(
      "Você acompanha tudo pelo Painel do Cliente. Para entrar:\n1. Abra: #{painel}\n2. Digite o seu CPF\n" \
      "3. Digite esta senha provisória: 482913\n" \
      'Depois de entrar, você pode trocar a senha por outra fácil de lembrar (só números). Guarde esta senha e não passe para ninguém.'
    )
  end

  it 'último acontecimento vence o "desde"; decisão antiga não diz o que foi decidido', :aggregate_failures do
    pericia = processo.merge(ultimo_marco: { titulo: 'Perícia', data: '2026-09-01' })
    expect(described_class.bloco(pericia, painel))
      .to start_with('Auxílio-acidente: seu caso está na Justiça. O último passo foi perícia, em 01/09/2026.')
    decisao = processo.merge(ultimo_marco: { titulo: 'Saiu uma decisão', data: '2026-09-02' })
    expect(described_class.bloco(decisao, painel)).to include('O último passo foi uma decisão no processo, em 02/09/2026.')
    sem_data = processo.merge(ultimo_marco: { titulo: 'Pedido entregue', data: '' })
    expect(described_class.bloco(sem_data, painel)).to include('O último passo foi pedido entregue.')
    sem_titulo = processo.merge(ultimo_marco: { titulo: '', data: '2026-09-03' })
    expect(described_class.bloco(sem_titulo, painel)).to include('Está nessa fase desde 29/07/2026.')
  end

  it 'perícia marcada com hora e formato; por vídeo a equipe confirma os detalhes', :aggregate_failures do
    pericia = processo.merge(compromissos: [{ tipo: 'pericia', quando: '2026-12-10 09:30:00', formato: 'presencial' }])
    expect(described_class.bloco(pericia, painel))
      .to include("\n📅 Sua perícia está marcada para 10/12/2026 às 9h30, presencial. A equipe confirma o local com você.\n")
    audiencia = processo.merge(compromissos: [{ tipo: 'audiencia', quando: '2026-12-11', formato: 'por vídeo' }])
    expect(described_class.bloco(audiencia, painel))
      .to include('📅 Sua audiência está marcada para 11/12/2026, por vídeo. A equipe confirma os detalhes com você.')
  end

  it 'fase delicada: só a frase da decisão, nada mais do processo' do
    delicado = processo.merge(delicado: true, o_que_esperar: nil, ultimo_marco: { titulo: 'Saiu uma decisão', data: '2026-09-02' })
    expect(described_class.bloco(delicado, painel)).to eq('Auxílio-acidente: saiu uma decisão no seu processo, e a advogada vai te explicar.')
    expect(described_class.bloco(delicado.merge(assunto: nil), painel)).to eq('saiu uma decisão no seu processo, e a advogada vai te explicar.')
  end

  it 'fase delicada com frase própria da etapa (ANALISADO E NAO DISTRIBUIDO, Eduardo 03/12)', :aggregate_failures do
    frase = Ramon::PortalTexto::V2['etapas']['ANALISADO E NAO DISTRIBUIDO']['frase_delicada']
    expect(frase).to eq('a nossa equipe vai entrar em contato com você para conversar sobre o seu caso.')
    delicado = processo.merge(delicado: true, o_que_esperar: nil, frase_delicada: frase)
    expect(described_class.bloco(delicado, painel)).to eq("Auxílio-acidente: #{frase}")
    expect(described_class.frases_delicadas).to include(described_class::DECISAO_DELICADA, frase)
  end

  describe '.rascunho (botão Andamento, voz do escritório)' do
    def resultado(proc = processo, painel_url: nil)
      Ramon::Andamento::Resultado.new(situacao: :ok, cliente: { id: 1, primeiro_nome: 'Maria' }, processos: [proc], painel_url: painel_url)
    end

    it 'nome, texto pronto, sem apresentação nem fecho', :aggregate_failures do
      r = resultado
      expect(described_class.rascunho(r)).to eq("Oi, Maria!\n\n#{described_class.texto([processo], nil)}")
      expect(described_class.rascunho(r)).not_to include('assistente virtual', 'Se quiser falar com a Recepção', '😊')
    end

    it 'fase delicada traz só a frase da decisão daquele processo' do
      delicado = processo.merge(delicado: true, o_que_esperar: nil)
      expect(described_class.rascunho(resultado(delicado)))
        .to eq("Oi, Maria!\n\nAuxílio-acidente: saiu uma decisão no seu processo, e a advogada vai te explicar.")
    end

    it 'sem senha nova: "me avise que eu te mando uma nova"', :aggregate_failures do
      texto = described_class.rascunho(resultado(painel_url: painel))
      expect(texto).to include('3. Digite a sua senha')
      expect(texto).to end_with('Se esqueceu a senha, me avise que eu te mando uma nova.')
      expect(texto).not_to include('a Recepção te manda')
    end

    it 'com senha: passo 3 com a senha provisória' do
      expect(described_class.rascunho(resultado(painel_url: painel), senha: '482913')).to include('3. Digite esta senha provisória: 482913')
    end
  end

  it 'sem acesso ao Painel: sem link e a frase do painel vira o aviso da equipe' do
    docs = processo.merge(fase: 'Documentos', fase_desde: nil,
                          o_que_esperar: 'Pedimos alguns documentos. Veja a lista no seu Painel do Cliente e envie pela câmera.')
    expect(described_class.texto([docs], nil))
      .to eq("Auxílio-acidente: seu caso está na fase de documentos.\n" \
             'O que esperar: Pedimos alguns documentos. A equipe vai te avisar o que for preciso.')
  end
end
