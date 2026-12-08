// Dados fictícios do mockup (conversas.html#escritorio) e do exemplo do plano P10 (Task 3).
// Os advbox_url são fictícios: em produção vêm null e os botões somem.
export const CLIENTE_OK = {
  situacao: 'ok',
  atualizado_em: '2026-12-07T16:59:00Z',
  em_cache: false,
  cliente: {
    id: 1,
    nome: 'ROSÂNGELA BECKER',
    cidade: 'TUBARÃO/SC',
    cpf_mascarado: '•••.456.789-••',
    desde: '2024-03-12',
    advogada: { nome: 'Dra. Camila Rocha', user_id: 7 },
    advbox_url: 'https://advbox.exemplo/cliente/1',
  },
  processos: [
    {
      id: 50,
      numero: '5004321-18.2025.4.04.7207',
      protocolo: null,
      assunto: 'Auxílio-acidente',
      fase: 'Justiça',
      compromisso: {
        tipo: 'pericia',
        quando: '2027-01-12 09:00:00',
        formato: 'presencial',
      },
      ultimo_andamento_em: '2026-12-07 13:59:00',
      advbox_url: 'https://advbox.exemplo/processo/50',
    },
    {
      id: 51,
      numero: null,
      protocolo: '2026/118.204',
      assunto: 'Isenção de IR',
      fase: 'Pedido no INSS',
      compromisso: null,
      ultimo_andamento_em: '2026-12-02',
      advbox_url: null,
    },
  ],
};

// Time em minúsculas, como o Chatwoot grava (Team#name.downcase).
export const CHAT_ESCRITORIO = {
  id: 318,
  inbox_id: 2,
  status: 'pending',
  additional_attributes: { ramon_escritorio: 'meu_processo' },
  meta: {
    sender: {
      id: 77,
      name: 'Rosângela Becker',
      phone_number: '+5548996310742',
    },
    assignee: { id: 9, name: 'Helena Duarte' },
    team: { id: 3, name: 'recepção' },
  },
};

export const INBOX_ESCRITORIO = {
  id: 2,
  name: 'Escritório',
  portaria_enabled: true,
  channel_type: 'Channel::Whatsapp',
};

export const AGORA = new Date('2026-12-07T17:00:00Z');
