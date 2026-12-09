/* global axios */
import ApiClient from './ApiClient';

class RamonEsteiraAPI extends ApiClient {
  constructor() {
    super('ramon_esteira', { accountScoped: true });
  }

  // fila: 'minha' | 'time'; sem fila, o servidor escolhe pelo papel (SDR/Closer → minha; gestor → time).
  get(fila) {
    return axios.get(this.url, { params: fila ? { fila } : {} });
  }

  done(leadId) {
    return axios.post(`${this.url}/done`, { lead_id: leadId });
  }

  // "Desfazer" do aviso (HJ-12): atividade_id que o done/snooze devolveu.
  desfazer(atividadeId) {
    return axios.delete(`${this.url}/desfazer`, {
      params: { atividade_id: atividadeId },
    });
  }

  // ate: YYYY-MM-DD em que o lead volta à fila (sem ela, amanhã).
  snooze(leadId, taskId, ate) {
    return axios.post(`${this.url}/snooze`, {
      lead_id: leadId,
      task_id: taskId,
      ate,
    });
  }
}

export default new RamonEsteiraAPI();
