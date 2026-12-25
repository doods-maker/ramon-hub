require 'rails_helper'

RSpec.describe Ramon::FaqParaRevisar do
  {
    'valor' => ['Quanto custa?', 'Os honorários são combinados na reunião.'],
    'prazo' => ['Demora muito?', 'Costuma levar 45 dias.'],
    'promessa' => ['Vou conseguir?', 'Você vai receber o benefício.'],
    'dado_pessoal' => ['Qual o CPF?', 'É 529.982.247-25.']
  }.each do |motivo, (pergunta, resposta)|
    it "#{motivo}: passa pela aprovação" do
      expect(described_class.motivo(pergunta, resposta)).to eq(motivo)
    end
  end

  it 'informação comum entra direto' do
    expect(described_class.motivo('Atendem Joinville?', 'Sim, o atendimento é online.')).to be_nil
  end
end
