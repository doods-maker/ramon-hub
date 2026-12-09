/* global axios */
import ApiClient from './ApiClient';

class LeadsAPI extends ApiClient {
  constructor() {
    super('leads', { accountScoped: true });
  }

  get(params = {}, { signal } = {}) {
    return axios.get(this.url, { params, signal });
  }

  forConversation(conversationId, { readonly = false } = {}) {
    return axios.post(`${this.url}/for_conversation`, {
      conversation_id: conversationId,
      ...(readonly ? { readonly: true } : {}),
    });
  }

  horariosLivres(leadId) {
    return axios.get(`${this.url}/${leadId}/horarios_livres`);
  }

  getActivities(leadId) {
    return axios.get(`${this.url}/${leadId}/activities`);
  }

  getNotes(leadId) {
    return axios.get(`${this.url}/${leadId}/notes`);
  }

  createNote(leadId, body) {
    return axios.post(`${this.url}/${leadId}/notes`, { body });
  }

  getDossie(leadId) {
    return axios.get(`${this.url}/${leadId}/dossie`);
  }

  // "Dossiê entregue" ao jurídico (idempotente); devolve o dossiê atualizado
  dossieEntregue(leadId) {
    return axios.post(`${this.url}/${leadId}/dossie_entregue`);
  }

  // Desfaz uma ação automática do funil (chip "IA: …" do card); devolve o lead completo
  desfazerFunilAcao(leadId, acaoId) {
    return axios.post(`${this.url}/${leadId}/funil_acoes/${acaoId}/desfazer`);
  }

  simulate(leadId, payload) {
    return axios.post(`${this.url}/${leadId}/simulacao`, payload);
  }

  painel(leadId, payload) {
    return axios.post(`${this.url}/${leadId}/painel`, payload);
  }

  elegibilidade(leadId, payload) {
    return axios.post(`${this.url}/${leadId}/elegibilidade`, payload);
  }

  pensao(leadId, payload) {
    return axios.post(`${this.url}/${leadId}/pensao`, payload);
  }

  maternidade(leadId, payload) {
    return axios.post(`${this.url}/${leadId}/maternidade`, payload);
  }

  uploadCnis(leadId, file, sexo, { excluirSeqs = '', mensalidades = '' } = {}) {
    const data = new FormData();
    data.append('arquivo', file);
    data.append('sexo', sexo);
    if (excluirSeqs) data.append('excluir_seqs', excluirSeqs);
    if (mensalidades) data.append('mensalidades', mensalidades);
    return axios.post(`${this.url}/${leadId}/cnis`, data);
  }

  getCnis(leadId) {
    return axios.get(`${this.url}/${leadId}/cnis`);
  }

  deleteCnis(leadId) {
    return axios.delete(`${this.url}/${leadId}/cnis`);
  }

  // Troca o sexo do segurado guardado no CNIS (sem reanexar o PDF).
  trocarSexoCnis(leadId, sexo) {
    return axios.patch(`${this.url}/${leadId}/cnis`, { sexo });
  }

  liquidacao(leadId, payload) {
    return axios.post(`${this.url}/${leadId}/liquidacao`, payload);
  }

  liquidacaoPdf(leadId, payload) {
    return axios.post(`${this.url}/${leadId}/liquidacao/pdf`, payload, {
      responseType: 'blob',
    });
  }

  planejamento(leadId, payload) {
    return axios.post(`${this.url}/${leadId}/planejamento`, payload);
  }

  planejamentoGerar(leadId, payload) {
    return axios.post(`${this.url}/${leadId}/planejamento/gerar`, payload);
  }

  planejamentoGeracao(leadId, calculoId) {
    return axios.get(`${this.url}/${leadId}/planejamento/geracao`, {
      params: { calculo_id: calculoId },
    });
  }

  planejamentoArquivo(leadId, calculoId, tipo) {
    return axios.get(`${this.url}/${leadId}/planejamento/arquivo`, {
      params: { calculo_id: calculoId, tipo },
      responseType: 'blob',
    });
  }

  createZapsign(leadId, templateId, regenerar = false) {
    return axios.post(`${this.url}/${leadId}/zapsign`, {
      template_id: templateId,
      regenerar,
    });
  }

  zapsignTemplates() {
    return axios.get(`${this.url}/zapsign_templates`);
  }

  zapsignPreview(leadId) {
    return axios.get(`${this.url}/${leadId}/zapsign/preview`);
  }

  saveZapsignDados(leadId, dados) {
    return axios.put(`${this.url}/${leadId}/zapsign/dados`, dados);
  }

  zapsignCep(cep) {
    return axios.get(`${this.url}/zapsign_cep`, { params: { cep } });
  }

  portalLink(leadId) {
    return axios.post(`${this.url}/${leadId}/portal_link`);
  }

  extractColheita(leadId) {
    return axios.post(`${this.url}/${leadId}/colheita`);
  }

  followUpDraft(leadId) {
    return axios.post(`${this.url}/${leadId}/follow_up_draft`);
  }

  // Roteiro da IA no painel (F2): passo a passo + desfecho; data null = lead sem roteiro.
  roteiro(leadId) {
    return axios.get(`${this.url}/${leadId}/roteiro`);
  }

  // Volta no passo que decidiu; devolve o painel novo (422 se ganho/perdido ou em andamento).
  reabrirRoteiro(leadId) {
    return axios.post(`${this.url}/${leadId}/reabrir_roteiro`);
  }

  // resultado: 'qualificada' | 'nao_qualificada' (Closer, base do prêmio do SDR)
  // taskId: a reunião que o "Feito" está fechando (sem ele, o backend fecha
  // a aberta mais antiga até hoje)
  // vouPensar: marca à parte "cliente vai pensar" (Painel do time) — não muda
  // o resultado
  registrarReuniao(leadId, resultado, taskId, vouPensar) {
    return axios.post(`${this.url}/${leadId}/reuniao`, {
      resultado,
      ...(taskId ? { task_id: taskId } : {}),
      ...(vouPensar ? { vou_pensar: true } : {}),
    });
  }

  // Contrato apto (Ramon::ContratoApto): acao = validar | devolver (motivo) |
  // reenviar | designar (userId; null = volta para os advogados da tese)
  apto(leadId, { acao, motivo, userId }) {
    return axios.post(`${this.url}/${leadId}/apto`, {
      acao,
      ...(motivo ? { motivo } : {}),
      ...(acao === 'designar' ? { user_id: userId } : {}),
    });
  }

  // Reunião marcada pelo painel (Closer,
  // rascunho de confirmação nas notas, lembretes internos). Nada vai ao cliente.
  // force: marca mesmo com outra reunião aberta (sem ele o backend dá 409)
  agendarReuniao(leadId, { startsAt, title, force, forceOcupado, formato }) {
    return axios.post(`${this.url}/${leadId}/reuniao_agendada`, {
      starts_at: startsAt,
      title,
      ...(formato ? { formato } : {}),
      ...(force ? { force: true } : {}),
      ...(forceOcupado ? { force_ocupado: true } : {}),
    });
  }

  encaminharComercial(conversationId) {
    return axios.post(`${this.url}/encaminhar_comercial`, {
      conversation_id: conversationId,
    });
  }
}

export default new LeadsAPI();
