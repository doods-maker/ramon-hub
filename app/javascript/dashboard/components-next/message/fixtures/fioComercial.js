// Fio do mockup conversas.html#comercial (dados fictícios), em snake_case como
// chega da API. `created_at` é relativo a `agoraMs`, no fuso local.
const CAIXA = 1;
const CONVERSA = 101;

const VALDIR = { id: 50, type: 'contact', name: 'Valdir Rosa', thumbnail: '' };
const LARISSA = { id: 12, type: 'user', name: 'Larissa Prado', thumbnail: '' };
const EDUARDO = { id: 1, type: 'user', name: 'Eduardo Schlata', thumbnail: '' };

const URL_LONGA =
  'https://exemplo.invalid/laudos/ortopedia/2026/valdir-rosa-laudo-ortopedista-completo-digitalizado.pdf';

export const fioComercial = (agoraMs, { comFalha, urlLonga } = {}) => {
  const em = (diasAtras, hora, minuto) => {
    const data = new Date(agoraMs);
    data.setDate(data.getDate() - diasAtras);
    data.setHours(hora, minuto, 0, 0);
    return Math.floor(data.getTime() / 1000);
  };
  let id = 9000;
  const msg = (createdAt, content, extra = {}) => {
    id += 1;
    return {
      id,
      content,
      inbox_id: CAIXA,
      conversation_id: CONVERSA,
      message_type: 1,
      content_type: 'text',
      status: 'sent',
      content_attributes: {},
      created_at: createdAt,
      private: false,
      source_id: null,
      sender: null,
      ...extra,
    };
  };
  const valdir = (createdAt, content) =>
    msg(createdAt, content, {
      message_type: 0,
      sender_id: VALDIR.id,
      sender_type: 'Contact',
      sender: VALDIR,
    });
  const ia = (createdAt, content) =>
    msg(createdAt, content, { status: 'read' });
  const evento = (createdAt, content) =>
    msg(createdAt, content, {
      message_type: 2,
      content_attributes: { ramon_event: 'fluxo' },
    });

  const fio = [
    valdir(em(1, 19, 41), 'Boa noite! Vi o anúncio sobre auxílio-acidente.'),
    valdir(
      em(1, 19, 42),
      'Machuquei a mão numa prensa em 2024, fiquei afastado e já voltei a trabalhar. Tenho direito a alguma coisa?'
    ),
    evento(em(1, 19, 42), 'IA leu a mensagem'),
    ia(
      em(1, 19, 42),
      'Boa noite, Valdir! Obrigado por escrever. Para eu entender o seu caso: na época do acidente, qual era exatamente a sua função na empresa?'
    ),
    valdir(
      em(0, 13, 55),
      'Operador de prensa numa metalúrgica aqui de Joinville, de carteira assinada.'
    ),
    valdir(
      em(0, 13, 55),
      'Fiquei uns 4 meses no auxílio-doença e o INSS cortou em março do ano passado.'
    ),
    evento(em(0, 13, 55), 'IA anotou a DCB: 14/03/2025'),
    ia(
      em(0, 13, 56),
      'Entendi. E hoje ficou alguma limitação na mão? Por exemplo, dificuldade para fechar os dedos ou segurar peso.'
    ),
    msg(
      em(0, 13, 58),
      'Perfil bom: CLT e acidente na função. Com o laudo, marco a reunião com o Bruno.',
      {
        private: true,
        sender_id: LARISSA.id,
        sender_type: 'User',
        sender: LARISSA,
      }
    ),
    valdir(
      em(0, 14, 4),
      'Fiquei sem firmeza em dois dedos da mão direita. Tenho o laudo do ortopedista, posso mandar foto?'
    ),
  ];
  if (comFalha) {
    fio.push(
      msg(
        em(0, 14, 6),
        'Pode mandar sim, Valdir! Uma foto nítida do laudo já serve.',
        {
          status: 'failed',
          sender_id: EDUARDO.id,
          sender_type: 'User',
          sender: EDUARDO,
          content_attributes: { external_error: 'Janela de 24 h fechada' },
        }
      )
    );
  }
  if (urlLonga) fio.push(valdir(em(0, 14, 7), URL_LONGA));
  return fio;
};

export default fioComercial;
