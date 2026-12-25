# Senha (gov.br e afins) nunca vai para a IA, também fora do transcript: rascunho, notas do contato e refino.
module Custom::Captain::BaseTaskService
  private

  def make_api_call(messages:, **)
    super(messages: messages.map { |m| m[:content].is_a?(String) ? m.merge(content: Ramon::Pseudonymizer.sem_senha(m[:content])) : m }, **)
  end
end
