# Os módulos de instrumentação do Chatwoot não terminam com prepend_mod_with, por isso não dá para usar custom/.
Rails.application.config.to_prepare do
  Integrations::LlmInstrumentation.prepend(Ramon::LlmUsoInstrumentacao::Chamada)
  Captain::ToolInstrumentation.prepend(Ramon::LlmUsoInstrumentacao::Sessao)
end
