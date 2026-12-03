require 'rails_helper'

RSpec.describe Ramon::Andamento do
  let(:account) { create(:account) }
  let(:cpf) { '11144477735' }
  let(:joao) do
    { 'id' => 1, 'name' => 'JOAO DA SILVA', 'identification' => '111.444.777-35', 'cellphone' => '(48) 99999-0001',
      'notes' => 'Senha gov.br: 12345' }
  end
  let(:lawsuit) do
    { 'id' => 50, 'process_number' => '5001234-56.2025.8.24.0000', 'type' => 'AUXÍLIO-ACIDENTE - COMUM (B36)', 'stage' => 'ACAO PROTOCOLADA',
      'step' => 'JUDICIAL' }
  end
  let(:andamentos) { [] }
  let(:tarefas) { [] }
  let(:processos) { { cpf => [lawsuit] } }
  let(:clientes) { [joao] }
  let(:advbox) { Ramon::AdvboxFake.new(clientes: clientes, processos: processos, andamentos: { 50 => andamentos }, tarefas: { 50 => tarefas }) }

  def consultar(**ids) = described_class.consultar(account, advbox: advbox, **ids)

  def mov(titulo, dias_atras) = { 'title' => titulo, 'date' => "#{(Date.current - dias_atras).iso8601}T10:00:00" }

  describe 'identificação por telefone' do
    it 'identifica pelo telefone do WhatsApp com 55 e com o 9' do
      r = consultar(telefone: '+5548999990001')
      expect(r.situacao).to eq(:ok)
      expect(r.cliente).to eq(id: 1, primeiro_nome: 'Joao')
    end

    it 'identifica número antigo sem o 9' do
      expect(consultar(telefone: '554899990001').situacao).to eq(:ok)
    end

    it 'acha pelo campo phone quando cellphone está vazio' do
      fixo = joao.except('cellphone').merge('phone' => '(48) 3622-1234')
      advbox = Ramon::AdvboxFake.new(clientes: [fixo], processos: processos)
      expect(described_class.consultar(account, telefone: '554836221234', advbox: advbox).situacao).to eq(:ok)
    end

    it 'descarta casamento parcial do ADVBOX' do
      outro_ddd = joao.merge('cellphone' => '(47) 99999-0001')
      advbox = Ramon::AdvboxFake.new(clientes: [outro_ddd], processos: processos)
      expect(described_class.consultar(account, telefone: '5548999990001', advbox: advbox).situacao).to eq(:nao_identificado)
    end

    it 'telefone compartilhado: varios_clientes, sem nome' do
      irmao = joao.merge('id' => 2, 'name' => 'MARIA DA SILVA', 'identification' => '222.555.888-46')
      advbox = Ramon::AdvboxFake.new(clientes: [joao, irmao], processos: processos)
      r = described_class.consultar(account, telefone: '5548999990001', advbox: advbox)
      expect([r.situacao, r.cliente, r.processos]).to eq([:varios_clientes, nil, []])
    end

    it 'sem DDD não chama o ADVBOX' do
      r = consultar(telefone: '99990001')
      expect(r.situacao).to eq(:nao_identificado)
      expect(advbox.chamadas).to be_empty
    end
  end

  describe 'mesmo_telefone?' do
    it 'compara pelo canônico' do
      expect(described_class.mesmo_telefone?('(48) 99999-0001', '+55 48 9999-90001')).to be(true)
      expect(described_class.mesmo_telefone?('(48) 99999-0001', '(48) 9999-0001')).to be(true)
      expect(described_class.mesmo_telefone?('(48) 99999-0001', '(47) 99999-0001')).to be(false)
      expect(described_class.mesmo_telefone?('', '')).to be(false)
    end
  end

  describe 'identificação por CPF e customer_id' do
    it 'CPF exige igualdade exata' do
      parecido = joao.merge('identification' => '111.444.777-99')
      advbox = Ramon::AdvboxFake.new(clientes: [parecido], processos: processos)
      expect(described_class.consultar(account, cpf: cpf, advbox: advbox).situacao).to eq(:nao_identificado)
    end

    it 'aceita CPF com pontuação' do
      expect(consultar(cpf: '111.444.777-35').situacao).to eq(:ok)
    end

    it 'customer_id busca pelo cadastro' do
      r = consultar(customer_id: 1)
      expect(r.situacao).to eq(:ok)
      expect(advbox.chamadas).to include(:customer)
    end

    it 'customer_id com envelope data' do
      advbox = Ramon::AdvboxFake.new(clientes: clientes, processos: processos, envelope: true)
      r = described_class.consultar(account, customer_id: 1, advbox: advbox)
      expect([r.situacao, r.cliente]).to eq([:ok, { id: 1, primeiro_nome: 'Joao' }])
    end
  end

  describe 'falhas do ADVBOX' do
    it '404 na busca de cliente é nao_identificado, não advbox_fora' do
      expect(consultar(telefone: '5511988887777').situacao).to eq(:nao_identificado)
    end

    it 'sem processo (404)' do
      advbox = Ramon::AdvboxFake.new(clientes: clientes, processos: {})
      expect(described_class.consultar(account, cpf: cpf, advbox: advbox).situacao).to eq(:sem_processo)
    end

    it 'sem processo (lista vazia)' do
      advbox = Ramon::AdvboxFake.new(clientes: clientes, processos: { cpf => [] })
      r = described_class.consultar(account, cpf: cpf, advbox: advbox)
      expect([r.situacao, r.cliente]).to eq([:sem_processo, nil])
    end

    it 'ADVBOX fora' do
      advbox = Ramon::AdvboxFake.new(clientes: clientes, processos: processos, fora: true)
      expect(described_class.consultar(account, cpf: cpf, advbox: advbox).situacao).to eq(:advbox_fora)
    end
  end

  describe 'fatos do processo' do
    context 'with sentença recente' do
      let(:andamentos) { [mov('Sentença proferida', 2)] }

      it 'monta fase, o que esperar V2, delicado e fase_desde' do
        p = consultar(cpf: cpf).processos.first
        expect(p).to include(assunto: 'Auxílio-acidente', fase: 'Justiça', delicado: true,
                             fase_desde: (Date.current - 2).iso8601, compromissos: [])
        expect(p[:o_que_esperar]).to be_nil # delicada: o texto não sai do pacote
        expect(p[:ultimo_marco]).to eq(titulo: 'Saiu uma decisão', data: (Date.current - 2).iso8601)
      end
    end

    context 'with decisão antiga e fase atual de pagamento' do
      let(:andamentos) do
        [{ 'title' => 'Sentença proferida', 'date' => '2026-03-01T10:00:00' },
         { 'title' => 'Início do cumprimento de sentença contra a Fazenda Pública', 'date' => '2026-05-01T10:00:00' }]
      end

      it 'não é delicado e o último marco segue como decisão' do
        p = consultar(cpf: cpf).processos.first
        expect(p[:delicado]).to be(false)
        expect(p[:ultimo_marco]).to eq(titulo: 'Saiu uma decisão', data: '2026-03-01')
      end
    end

    context 'with conclusos para sentença e a chave V2 desligada' do
      let(:andamentos) { [mov('Conclusos para sentença', 2)] }

      it 'não vira "Saiu uma decisão" (marcos sempre pelo V2)' do
        with_modified_env(PORTAL_TEXTOS_V2: nil) do
          expect(consultar(cpf: cpf).processos.first[:ultimo_marco]).to be_nil
        end
      end
    end

    context 'with perícia agendada' do
      let(:quando) { "#{(Date.current + 10).iso8601}T14:00:00" }
      let(:tarefas) { [{ 'task' => 'PERICIA AGENDADA', 'date' => quando, 'notes' => 'PRESENCIAL', 'users' => [] }] }

      it 'vira compromisso com data, hora e formato' do
        p = consultar(cpf: cpf).processos.first
        expect(p[:compromissos]).to eq([{ tipo: 'pericia', quando: quando, formato: 'presencial' }])
      end
    end

    it 'sem andamento cai na fase e no texto padrão' do
      p = consultar(cpf: cpf).processos.first
      expect(p).to include(delicado: false, fase_desde: nil, ultimo_marco: nil)
      expect(p[:o_que_esperar]).to be_present
    end
  end

  describe 'painel_url' do
    it 'só para cliente convidado e não suspenso' do
      with_modified_env(PORTAL_URL: 'https://hub.exemplo/cliente') do
        expect(consultar(cpf: cpf).painel_url).to be_nil

        painel = create(:portal_cliente, account: account, cpf: cpf, convidado_em: Time.current)
        expect(consultar(cpf: cpf).painel_url).to eq('https://hub.exemplo/cliente')

        painel.suspender!
        expect(consultar(cpf: cpf).painel_url).to be_nil
      end
    end
  end

  describe '.senha_provisoria (login do Painel no WhatsApp, pedido do Eduardo 02/12)' do
    let(:painel) { create(:portal_cliente, account: account, advbox_customer_id: 77, convidado_em: Time.current) }

    it 'quem nunca entrou ganha senha nova de 6 dígitos, que passa a valer', :aggregate_failures do
      senha = described_class.senha_provisoria(account, painel.advbox_customer_id)
      expect(senha).to match(/\A\d{6}\z/)
      expect(painel.reload.authenticate_senha(senha)).to be_truthy
    end

    it 'quem já entrou, suspenso, não convidado ou sem cadastro no Painel: não mexe na senha', :aggregate_failures do
      painel.update!(senha: '123456', ultimo_acesso_em: 1.day.ago)
      expect(described_class.senha_provisoria(account, 77)).to be_nil
      expect(painel.reload.authenticate_senha('123456')).to be_truthy
      expect(described_class.senha_provisoria(account, create(:portal_cliente, account: account).advbox_customer_id)).to be_nil
      painel.update!(ultimo_acesso_em: nil)
      painel.suspender!
      expect(described_class.senha_provisoria(account, 77)).to be_nil
      expect(described_class.senha_provisoria(account, 999)).to be_nil
    end
  end

  describe '.buscar_clientes' do
    let(:maria) { { 'id' => 2, 'name' => 'MARIA DA SILVA', 'identification' => '222.555.888-46', 'city' => 'IMBITUBA' } }
    let(:clientes) { [joao.merge('city' => 'TUBARÃO'), maria] }

    def buscar(termo) = described_class.buscar_clientes(termo, advbox: advbox)

    it 'CPF formatado busca por identification e confere exato' do
      expect(buscar('111.444.777-35')).to eq([{ id: 1, nome: 'JOAO DA SILVA', cidade: 'TUBARÃO' }])
    end

    it 'nome sem acento/minúsculo busca por name' do
      expect(buscar('maria').map { |c| c[:id] }).to eq([2])
    end

    it 'termo curto não chama o ADVBOX' do
      expect(buscar('ma')).to eq([])
      expect(advbox.chamadas).to be_empty
    end

    it '404 vira lista vazia; nunca devolve CPF, telefone ou notes', :aggregate_failures do
      expect(buscar('zzzz')).to eq([])
      expect(buscar('joao').first.keys).to eq(%i[id nome cidade])
      expect(buscar('joao').to_s).not_to include('111.444', '99999-0001', 'Senha')
    end

    context 'with mais de 10 homônimos' do
      let(:clientes) { Array.new(12) { |i| maria.merge('id' => 100 + i) } }

      it 'no máximo 10' do
        expect(buscar('maria').size).to eq(10)
      end
    end
  end

  describe '.rascunho (botão Andamento)' do
    let(:agora) { Time.current }

    def rascunho(**ids) = described_class.rascunho(account, advbox: advbox, **ids)

    it 'pelo telefone: ok, "Oi, <nome>!" e senha provisória de quem nunca entrou', :aggregate_failures do
      painel = create(:portal_cliente, account: account, cpf: cpf, advbox_customer_id: 1, convidado_em: agora)
      r = rascunho(telefone: '5548999990001')
      expect(r[:situacao]).to eq('ok')
      expect(r[:texto]).to start_with("Oi, Joao!\n\n")
      senha = r[:texto][/senha provisória: (\d{6})/, 1]
      expect(senha).to be_present
      expect(painel.reload.authenticate_senha(senha)).to be_truthy
    end

    it 'por customer_id: ok e também gera a senha, ignorando o telefone (de ninguém)', :aggregate_failures do
      create(:portal_cliente, account: account, cpf: cpf, advbox_customer_id: 1, convidado_em: agora)
      expect(rascunho(telefone: '5511900000000')).to eq(situacao: 'escolher', texto: nil) # sozinho, esse telefone não acha ninguém
      r = rascunho(customer_id: 1, telefone: '5511900000000')
      expect(r[:situacao]).to eq('ok')
      expect(r[:texto]).to start_with("Oi, Joao!\n\n")
      expect(r[:texto]).to include('senha provisória:')
    end

    it 'quem já entrou: sem senha nova e "me avise que eu te mando uma nova"', :aggregate_failures do
      create(:portal_cliente, account: account, cpf: cpf, advbox_customer_id: 1, convidado_em: agora, ultimo_acesso_em: 1.day.ago)
      texto = rascunho(telefone: '5548999990001')[:texto]
      expect(texto).to include('3. Digite a sua senha')
      expect(texto).not_to include('senha provisória')
      expect(texto).to end_with('Se esqueceu a senha, me avise que eu te mando uma nova.')
    end

    context 'with telefone compartilhado' do
      let(:clientes) { [joao, joao.merge('id' => 2, 'name' => 'MARIA DA SILVA', 'identification' => '222.555.888-46')] }

      it 'varios_clientes: escolher, sem texto' do
        expect(rascunho(telefone: '5548999990001')).to eq(situacao: 'escolher', texto: nil)
      end
    end

    it 'não identificado: escolher, sem texto' do
      expect(rascunho(telefone: '5511988887777')).to eq(situacao: 'escolher', texto: nil)
    end

    it 'sem telefone e sem customer_id: escolher sem chamar o ADVBOX', :aggregate_failures do
      expect(rascunho).to eq(situacao: 'escolher', texto: nil)
      expect(advbox.chamadas).to be_empty
    end

    context 'with cliente sem processo' do
      let(:processos) { {} }

      it 'só a situação' do
        expect(rascunho(customer_id: 1)).to eq(situacao: 'sem_processo', texto: nil)
      end
    end

    it 'ADVBOX fora: só a situação' do
      fora = Ramon::AdvboxFake.new(clientes: clientes, processos: processos, fora: true)
      expect(described_class.rascunho(account, telefone: '5548999990001', advbox: fora)).to eq(situacao: 'advbox_fora', texto: nil)
    end
  end

  it 'nunca expõe notes, CPF ou telefone no resultado' do
    texto = consultar(telefone: '5548999990001').to_h.to_s
    expect(texto).not_to include('Senha')
    expect(texto).not_to include('11144477735', '111.444.777-35')
    expect(texto).not_to include('99999-0001', '999990001')
  end
end
