require 'rails_helper'

RSpec.describe Ramon::ClienteDaConversa do
  let(:account) { create(:account) }
  let(:inbox) { create(:inbox, account: account, portaria_enabled: true) }
  let(:contato) { create(:contact, account: account, phone_number: '+5548999990001') }
  let(:contact_inbox) { create(:contact_inbox, contact: contato, inbox: inbox) }
  let(:conversa) { create(:conversation, account: account, inbox: inbox, contact: contato, contact_inbox: contact_inbox) }
  let(:joao) { { 'id' => 1, 'name' => 'JOAO DA SILVA', 'identification' => '111.444.777-35', 'cellphone' => '(48) 99999-0001' } }
  let(:maria) { joao.merge('id' => 2, 'name' => 'MARIA DA SILVA', 'identification' => '222.555.888-46') }
  let(:lawsuit) do
    { 'id' => 50, 'process_number' => '5001234-56.2025.8.24.0000', 'type' => 'AUXÍLIO-ACIDENTE - COMUM (B36)', 'stage' => 'ACAO PROTOCOLADA',
      'step' => 'JUDICIAL' }
  end
  let(:clientes) { [joao] }
  let(:advbox) do
    Ramon::AdvboxFake.new(clientes: clientes, processos: { '11144477735' => [lawsuit] }, andamentos: { 50 => [] }, tarefas: { 50 => [] })
  end
  let(:cache) { ActiveSupport::Cache::MemoryStore.new }
  let(:seg10) { Time.zone.parse('2026-12-07 13:00:00 UTC') }
  let(:sab10) { Time.zone.parse('2026-12-05 13:00:00 UTC') }

  before do
    allow(Rails).to receive(:cache).and_return(cache)
    allow(Ramon::AdvboxClient).to receive(:settings).and_raise(Ramon::AdvboxClient::UnavailableError)
  end

  def consultar(agora, **opcoes) = described_class.consultar(conversa, agora: agora, advbox: advbox, **opcoes)

  describe '.expediente?' do
    it 'seg–sex das 7h às 19h59 em SP', :aggregate_failures do
      expect(described_class.expediente?(Time.zone.parse('2026-12-07 09:59:00 UTC'))).to be(false) # 6h59
      expect(described_class.expediente?(Time.zone.parse('2026-12-07 10:00:00 UTC'))).to be(true)  # 7h00
      expect(described_class.expediente?(Time.zone.parse('2026-12-07 22:59:00 UTC'))).to be(true)  # 19h59
      expect(described_class.expediente?(Time.zone.parse('2026-12-07 23:00:00 UTC'))).to be(false) # 20h00
      expect(described_class.expediente?(sab10)).to be(false)
    end
  end

  it 'no expediente busca, guarda e diz quando', :aggregate_failures do
    r = consultar(seg10)
    expect(r).to include(situacao: 'ok', em_cache: false, atualizado_em: '2026-12-07T13:00:00Z')
    expect(r[:cliente][:id]).to eq(1)
  end

  it 'com menos de 15 min não chama de novo; com 15 min chama' do
    consultar(seg10)
    expect { consultar(seg10 + 14.minutes) }.not_to(change { advbox.chamadas.size })
    expect(consultar(seg10 + 15.minutes)[:atualizado_em]).to eq('2026-12-07T13:15:00Z')
  end

  it 'fora do expediente devolve o guardado, marcado em_cache, sem chamar', :aggregate_failures do
    consultar(Time.zone.parse('2026-12-04 21:02:00 UTC')) # sexta 18h02
    r = nil
    expect { r = consultar(sab10) }.not_to(change { advbox.chamadas.size })
    expect(r).to include(situacao: 'ok', em_cache: true, atualizado_em: '2026-12-04T21:02:00Z')
  end

  it 'fora do expediente sem nada guardado: fora_do_expediente e nenhuma chamada' do
    expect(consultar(sab10)).to eq(situacao: 'fora_do_expediente', cliente: nil, processos: [], atualizado_em: nil, em_cache: false)
    expect(advbox.chamadas).to be_empty
  end

  it 'ADVBOX fora no expediente: advbox_fora, sem apagar o guardado' do
    consultar(seg10)
    fora = Ramon::AdvboxFake.new(fora: true)
    expect(described_class.consultar(conversa, agora: seg10 + 20.minutes, advbox: fora)[:situacao]).to eq('advbox_fora')
    expect(consultar(sab10)).to include(situacao: 'ok', em_cache: true, atualizado_em: '2026-12-07T13:00:00Z')
  end

  it 'o mesmo celular em outra grafia usa a mesma chave' do
    consultar(seg10)
    contato.update!(phone_number: '+554899990001') # sem o 9
    expect { consultar(seg10 + 1.minute) }.not_to(change { advbox.chamadas.size })
  end

  context 'with telefone de dois cadastros' do
    let(:clientes) { [joao, maria] }

    it 'escolher também é guardado (não vira o primeiro)', :aggregate_failures do
      expect(consultar(seg10)).to include(situacao: 'escolher', cliente: nil)
      expect { consultar(seg10 + 1.minute) }.not_to(change { advbox.chamadas.size })
      expect(consultar(seg10 + 2.minutes)[:situacao]).to eq('escolher')
    end
  end

  it 'customer_id tem chave própria e chama customer', :aggregate_failures do
    consultar(seg10)
    antes = advbox.chamadas.size
    consultar(seg10, customer_id: 1)
    expect(advbox.chamadas.size).to be > antes
    expect(advbox.chamadas.drop(antes)).to include(:customer)
  end

  it 'ADVBOX fora no expediente: atualizado_em nil, em_cache false e nada gravado', :aggregate_failures do
    allow(cache).to receive(:write)
    fora = Ramon::AdvboxFake.new(fora: true)
    r = described_class.consultar(conversa, agora: seg10, advbox: fora)
    expect(r).to include(situacao: 'advbox_fora', atualizado_em: nil, em_cache: false)
    expect(cache).not_to have_received(:write)
  end

  context 'without telefone' do
    before { contato.update!(phone_number: nil) }

    it 'escolher sem chamar nem ler o cache' do
      expect(consultar(seg10)).to eq(situacao: 'escolher', cliente: nil, processos: [], atualizado_em: nil, em_cache: false)
      expect(advbox.chamadas).to be_empty
    end

    it 'no sábado: escolher (não fora_do_expediente)', :aggregate_failures do
      expect(consultar(sab10)[:situacao]).to eq('escolher')
      expect(advbox.chamadas).to be_empty
    end
  end
end
