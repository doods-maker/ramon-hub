# Linha do tempo da aba Notas (CV-10, decisão 11a): as notas do lead e as notas privadas humanas da conversa dele, em
# ordem de data e num formato só (Nota). As notas da conversa só entram para quem vê a conversa (com_conversa:).
# Notas-rascunho da IA ficam de fora: na conversa elas já têm os botões do rascunho (CV-02).
class Ramon::NotasDoLead
  Nota = Struct.new(:id, :body, :author_name, :created_at, :origem, keyword_init: true)

  # ponytail: teto das notas humanas da conversa; paginar se uma conversa passar disso.
  TETO_DA_CONVERSA = 100
  RASCUNHO = 'RASCUNHO (revisar antes de enviar)%'.freeze

  def self.da_nota(note)
    Nota.new(id: note.id, body: note.body, author_name: note.user&.name, created_at: note.created_at, origem: 'lead')
  end

  def initialize(lead, com_conversa:)
    @lead = lead
    @com_conversa = com_conversa
  end

  def perform
    (@lead.lead_notes.includes(:user).map { |note| self.class.da_nota(note) } + da_conversa).sort_by(&:created_at)
  end

  private

  def da_conversa
    return [] unless @com_conversa && @lead.conversation

    humanas.map do |msg|
      Nota.new(id: msg.id, body: msg.content, author_name: msg.sender&.name, created_at: msg.created_at, origem: 'conversa')
    end
  end

  def humanas
    @lead.conversation.messages.where(private: true).where.not(content: [nil, ''])
         .where('sender_type IS DISTINCT FROM ?', 'Captain::Assistant').where.not('content LIKE ?', RASCUNHO)
         .includes(:sender).reorder(:created_at).last(TETO_DA_CONVERSA)
  end
end
