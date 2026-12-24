# custom/: o que é nosso dentro do Chatwoot

O Chatwoot carrega por cima dele os módulos `Custom::<Nome da classe>` desta pasta, do mesmo jeito que faz com
`enterprise/` (`prepend_mod_with`, em `config/initializers/01_inject_enterprise_edition_module.rb`).

**Use quando** a mudança altera uma classe do oficial que já termina com `prepend_mod_with` ou `include_mod_with`.
O arquivo do oficial fica igual ao dele e não conflita na próxima versão.

- Caminho: `custom/app/<services|models|...>/custom/<mesmo caminho da classe>.rb`.
- Sobrescreva o menor método possível e chame `super`; se precisar trocar o método inteiro, escreva o motivo.
- `custom` entra depois do `enterprise`, então vale por cima dos dois.
- Código só nosso, que não altera classe do oficial, continua no namespace `Ramon`.
- Texto de tela do servidor vai em `config/locales/ramon.en.yml` e `ramon.pt_BR.yml`; rota nossa, em `config/routes/ramon_*.rb`.
- Nada de texto que vai ao cliente aqui.
