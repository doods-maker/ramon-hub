import { getReadableInboxByType } from 'dashboard/helper/inbox';

// "WhatsApp · Escritório" se a caixa é WhatsApp; senão só o nome. Sem caixa, vazio.
export const canalDaCaixa = (inbox, t) => {
  if (!inbox) return '';
  const whats =
    getReadableInboxByType(inbox.channel_type, inbox.phone_number) ===
    'whatsapp';
  return whats
    ? `${t('RAMON.LEAD_PANEL.CANAL_WHATSAPP')} · ${inbox.name}`
    : inbox.name;
};
