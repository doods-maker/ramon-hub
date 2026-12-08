# frozen_string_literal: true

# Funil automático: chave por peça (off | ensaio | on). Uso: rake ramon:funil:modo[account_id,peca,modo]
namespace :ramon do
  namespace :funil do
    def listar_etapas(account, cor: false)
      account.lead_stages.reload.each do |s|
        puts "#{s.position}. #{s.name} (#{s.label}) #{"#{s.color} " if cor}#{'ganho' if s.is_won}#{'perdido' if s.is_lost}"
      end
    end

    desc 'Muda o modo de uma peca do funil automatico. Uso: rake ramon:funil:modo[account_id,peca,modo]'
    task :modo, [:account_id, :peca, :modo] => :environment do |_task, args|
      account = Account.find(args[:account_id].presence || raise(ArgumentError, 'informe o account_id'))
      Ramon::FunilAutomatico.mudar!(account, args[:peca], args[:modo])
      puts "conta #{account.id}: #{account.settings[Ramon::FunilAutomatico::CHAVE].inspect}"
    end

    desc 'Cria as etapas de ganho Documentos e Juridico depois de Fechado (idempotente). Uso: rake ramon:funil:etapas_pos_venda[account_id]'
    task :etapas_pos_venda, [:account_id] => :environment do |_task, args|
      account = Account.find(args[:account_id].presence || raise(ArgumentError, 'informe o account_id'))
      Ramon::EtapasPosVenda.criar!(account)
      listar_etapas(account)
    end

    desc 'Cria a etapa Assinatura logo depois de Proposta (idempotente). Uso: rake "ramon:funil:etapa_assinatura[account_id,nome_cliente]"'
    task :etapa_assinatura, [:account_id, :nome_cliente] => :environment do |_task, args|
      account = Account.find(args[:account_id].presence || raise(ArgumentError, 'informe o account_id'))
      Ramon::EtapaAssinatura.criar!(account, nome_cliente: args[:nome_cliente].presence)
      listar_etapas(account, cor: true)
    end

    desc 'Alinha a prioridade de leads e conversas (ensaio; grava so com aplicar). Uso: rake ramon:funil:prioridade_unica[account_id,aplicar]'
    task :prioridade_unica, [:account_id, :aplicar] => :environment do |_task, args|
      account = Account.find(args[:account_id].presence || raise(ArgumentError, 'informe o account_id'))
      puts Ramon::PrioridadeUnica::Alinhamento.alinhar!(account, aplicar: args[:aplicar] == 'aplicar').inspect
    end
  end
end
