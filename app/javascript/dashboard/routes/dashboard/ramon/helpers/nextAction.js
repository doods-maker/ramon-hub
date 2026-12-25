// "05/12" (data ou ISO); também usada pelos sinais do cartão (cartaoLead).
export const dataCurta = valor =>
  new Date(valor).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  });

// "14h" na hora cheia, "14h30" com minutos.
const horaCurta = date => {
  const minutos = date.getMinutes();
  const resto = minutos ? String(minutos).padStart(2, '0') : '';
  return `${date.getHours()}h${resto}`;
};

// Próximo passo do cartão do Funil (mockup: "Retomar 09/12", "Reunião 10/12 14h
// · Bruno", "Sem próximo passo"). Texto já montado; `atrasado` pinta âmbar.
export const proximoPasso = (lead, t, agora) => {
  const due = lead.next_task_due_at ? new Date(lead.next_task_due_at) : null;
  const temData = due && !Number.isNaN(due.getTime());
  const titulo = lead.next_task_title || '';
  let passo = titulo;
  if (temData && lead.next_task_kind === 'meeting') {
    const params = { data: dataCurta(due), hora: horaCurta(due) };
    const closer = (lead.closer_name || '').trim().split(/\s+/)[0];
    passo = closer
      ? t('RAMON.KANBAN.CARD.PASSO_REUNIAO', { ...params, closer })
      : t('RAMON.KANBAN.CARD.PASSO_REUNIAO_SO', params);
  } else if (temData) {
    passo = [titulo, dataCurta(due)].filter(Boolean).join(' ');
  }
  if (!passo)
    return {
      texto: t('RAMON.KANBAN.CARD.SEM_PROXIMO_PASSO'),
      atrasado: false,
      vazio: true,
    };
  const atrasado = Boolean(temData && due.getTime() < agora);
  return {
    texto: atrasado ? t('RAMON.KANBAN.CARD.PASSO_ATRASADO', { passo }) : passo,
    atrasado,
    vazio: false,
  };
};
