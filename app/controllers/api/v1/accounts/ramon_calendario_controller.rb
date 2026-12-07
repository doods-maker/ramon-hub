# Tela "Calendário" do Conteúdo: horários planejados por formato, roteiro dos Reels e o plano subido pelo motor.
class Api::V1::Accounts::RamonCalendarioController < Api::V1::Accounts::BaseController
  include RamonRevisaoDoAlvo

  MUDOU = 'O roteiro mudou desde que você abriu. Recarregue antes de aprovar.'.freeze

  before_action :current_account
  before_action :fetch_slot, except: %i[index importar]
  before_action :check_authorization

  def index
    ano, mes = periodo
    return render json: { error: 'Mês inválido.' }, status: :unprocessable_entity unless ano

    dados = Ramon::CalendarioConteudo.mes(Current.account, ano, mes)
    render json: { slots: dados[:slots].map { |s| slot_json(s) }, pecas: dados[:pecas].map { |p| peca_json(p) },
                   pode_editar: policy(:conteudo_slot).update?, formatos: ConteudoSlot::FORMATOS }
  end

  def update
    @slot.assign_attributes(params.permit(:tema, :tese, :formato, :roteiro).to_h.merge(editado_em: Time.current))
    @slot.roteiro_aprovado = false if @slot.roteiro_changed?
    return render json: { error: @slot.errors.full_messages.to_sentence }, status: :unprocessable_entity unless @slot.save

    render json: slot_json(@slot)
  end

  # Aprova o roteiro que a tela mostrou: se o agente reescreveu no meio (`roteiro` diferente do gravado), 409.
  def aprovar_roteiro
    erro = @slot.with_lock { erro_ao_aprovar.tap { |e| @slot.update!(roteiro_aprovado: true) unless e } }
    return render json: erro[:corpo], status: erro[:status] if erro

    render json: slot_json(@slot)
  end

  def marcar_gravado
    @slot.update!(gravado: ActiveModel::Type::Boolean.new.cast(params[:gravado]) == true)
    render json: slot_json(@slot)
  end

  # Com trabalho que seria desfeito: 409 até a tela confirmar (confirmar: true).
  def importar
    confirmar = ActiveModel::Type::Boolean.new.cast(params[:confirmar]) == true
    gravados = Ramon::CalendarioConteudo.importar(Current.account, params.require(:arquivo), confirmar: confirmar)
    render json: { gravados: gravados }
  rescue Ramon::CalendarioConteudo::PrecisaConfirmar => e
    render json: { precisa_confirmar: true, editados: e.editados }, status: :conflict
  rescue Ramon::CalendarioConteudo::Erro => e
    render json: { error: e.message }, status: :unprocessable_entity
  end

  private

  def revisao_alvo = @slot

  def erro_ao_aprovar
    return { corpo: { error: 'Escreva o roteiro antes de aprovar.' }, status: :unprocessable_entity } if @slot.roteiro.blank?

    { corpo: { error: MUDOU }, status: :conflict } if params.key?(:roteiro) && params[:roteiro].to_s != @slot.roteiro.to_s
  end

  def fetch_slot
    @slot = Current.account.conteudo_slots.find(params[:id])
  end

  def check_authorization
    authorize(:conteudo_slot, :"#{action_name}?")
  end

  # [ano, mes] de "AAAA-MM" (padrão: mês atual em São Paulo); nil se inválido.
  def periodo
    return ActiveSupport::TimeZone[Ramon::GradeConteudo::FUSO].now.then { |t| [t.year, t.month] } if params[:mes].blank?

    ano, mes = params[:mes].to_s.match(/\A(\d{4})-(\d{2})\z/)&.captures&.map(&:to_i)
    [ano, mes] if mes&.between?(1, 12)
  end

  def slot_json(slot)
    { id: slot.id, inicio: slot.inicio.iso8601, formato: slot.formato, tema: slot.tema, tese: slot.tese, roteiro: slot.roteiro,
      roteiro_aprovado: slot.roteiro_aprovado, gravado: slot.gravado, novidade: slot.novidade, editado: slot.editado_em.present? }
  end

  def peca_json(peca)
    { id: peca.id, gancho: peca.gancho, tipo: peca.tipo, trial: peca.trial, status: peca.status, agendado_para: peca.agendado_para&.iso8601,
      quando: peca.quando.iso8601, capa: peca.imagens.first, permalink: peca.permalink, slot_id: peca.slot_id }
  end
end
