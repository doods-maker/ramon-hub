// Selo do contrato ZapSign ({ status, criado_em, assinado_em, recusado_em }, a fatia que
// Ramon::DossiePassagem.fatia manda): cor + frase. Passagem ao jurídico e Validação de apto.
const K = 'RAMON.FICHA.PASSAGEM.';

// data pura ao meio-dia (sem escorregar de dia no fuso), sem o ano
const diaMes = value => {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00`)
    : new Date(value);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};

export const seloContrato = (t, c) => {
  if (!c) return { cor: 'text-n-slate-11', label: t(`${K}CONTRACT_NONE`) };
  if (c.status === 'signed')
    return {
      cor: 'text-n-teal-11',
      label: c.assinado_em
        ? t(`${K}CONTRACT_SIGNED`, { date: diaMes(c.assinado_em) })
        : t(`${K}CONTRACT_SIGNED_NO_DATE`),
    };
  if (c.status === 'refused')
    return {
      cor: 'text-n-ruby-11',
      label: c.recusado_em
        ? t(`${K}CONTRACT_REFUSED`, { date: diaMes(c.recusado_em) })
        : t(`${K}CONTRACT_REFUSED_NO_DATE`),
    };
  if (c.status === 'cancelado')
    return { cor: 'text-n-slate-11', label: t(`${K}CONTRACT_CANCELLED`) };
  return {
    cor: 'text-n-amber-11',
    label: t(`${K}CONTRACT_SENT`, {
      date: c.criado_em ? diaMes(c.criado_em) : '—',
    }),
  };
};
