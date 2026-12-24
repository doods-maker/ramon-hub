# Toda chamada de IA instrumentada pelo Chatwoot também vira linha de uso/custo (Ramon::LlmUso, tela Uso e custo).
# Ligado em config/initializers/ramon_llm_uso.rb.
# Dois módulos, e não um: Captain::BaseTaskService inclui os dois do Chatwoot, e um só entraria duas vezes, contando o custo em dobro.
module Ramon::LlmUsoInstrumentacao
  # sobre Integrations::LlmInstrumentation
  module Chamada
    def instrument_llm_call(params, &)
      Ramon::LlmUso.medir(Ramon::LlmUso.de_instrumentacao(params)) { super(params, &) }
    end
  end

  # sobre Captain::ToolInstrumentation
  module Sessao
    private

    def instrument_tool_session(params, &)
      Ramon::LlmUso.medir(Ramon::LlmUso.de_instrumentacao(params)) { super(params, &) }
    end
  end
end
