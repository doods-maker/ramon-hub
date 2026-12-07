<script setup>
// Story da linha de 88 da lista (P04), na largura 320, com os dados fictícios do mockup.
// Horas relativas ao agora da story: o rótulo do print sai com o dia real da foto.
import { provide, ref } from 'vue';
import LinhaConversa from './LinhaConversa.vue';

const AGORA = Date.now();
provide('agoraDaLista', ref(AGORA));

const seg = AGORA / 1000;
const MIN = 60;
const DIA = 86400;
const WA = { id: 1, channel_type: 'Channel::Whatsapp', auto_create_lead: true };
const ESC = {
  id: 2,
  channel_type: 'Channel::Whatsapp',
  portaria_enabled: true,
};
const SEM_CANAL = { id: 3, channel_type: 'Channel::Instagram' };

const lead = (stage_name, thesis_name, stage_color) => ({
  stage_name,
  thesis_name,
  stage_color,
});
const recebida = content => ({ message_type: 0, content });
const enviada = content => ({ message_type: 1, content });
const linha = (id, nome, extra = {}) => ({
  chat: {
    id,
    status: 'open',
    unread_count: 0,
    messages: [],
    timestamp: seg - 4 * MIN,
    created_at: seg - 2 * DIA,
    first_reply_created_at: seg - DIA,
    meta: { sender: { name: nome } },
    ...extra,
  },
  nome,
  inbox: extra.inbox || WA,
});
// Prazo da 1ª resposta = criada + 300 s; criada há (300 - falta) s.
const comPrazo = (id, nome, falta) =>
  linha(id, nome, {
    created_at: seg - (300 - falta),
    first_reply_created_at: null,
    ramon_lead: lead('Novo', 'Auxílio-acidente', '#8B5CF6'),
    last_non_activity_message: recebida('Oi, vi o anúncio e quero saber'),
  });
const escritorio = (id, nome, assunto, extra = {}) =>
  linha(id, nome, {
    inbox: ESC,
    additional_attributes: { ramon_escritorio: assunto },
    ...extra,
  });

const linhas = [
  linha(11, 'Sônia Wagner', {
    unread_count: 1,
    status: 'pending',
    timestamp: seg - 6 * MIN,
    ramon_lead: lead('Novo', 'Aposentadoria', '#8B5CF6'),
    last_non_activity_message: recebida('Bom dia, consegue me ajudar?'),
  }),
  linha(12, 'Valdir Rosa', {
    status: 'pending',
    timestamp: seg - 40 * MIN,
    ramon_lead: lead('Qualificação', 'Auxílio-acidente', '#0EA5E9'),
    last_non_activity_message: recebida('Sofri o acidente em 2019'),
  }),
  linha(13, 'Rodrigo Pereira', {
    status: 'pending',
    timestamp: seg - 2 * 60 * MIN,
    ramon_lead: lead('Qualificação', 'Isenção de IR', '#0EA5E9'),
    last_non_activity_message: enviada('Pode me mandar o laudo em PDF?'),
  }),
  linha(14, 'Paulo Henrique Lenz', {
    timestamp: seg - DIA,
    meta: {
      sender: { name: 'Paulo Henrique Lenz' },
      assignee: { name: 'Larissa Prado' },
    },
    ramon_lead: lead('Última chance', 'Trabalhista', '#F59E0B'),
    last_non_activity_message: {
      private: true,
      message_type: 1,
      content: 'Ligar de novo amanhã',
    },
  }),
  comPrazo(15, 'Jéssica Moraes', 281),
  comPrazo(16, 'Cristiano Hoffmann', 101),
  comPrazo(17, 'Márcia Duarte', -199),
  linha(18, 'Edson Klein', {
    timestamp: seg - 3 * 60 * MIN,
    meta: {
      sender: { name: 'Edson Klein' },
      assignee: { name: 'Bruno Teixeira' },
    },
    ramon_lead: lead('Reunião marcada', 'Auxílio-acidente', '#14B8A6'),
    last_non_activity_message: recebida('Combinado, até quinta'),
  }),
  linha(19, 'Rogério Lima', {
    status: 'resolved',
    timestamp: seg - 3 * DIA,
    ramon_lead: lead('Perdido', 'Aposentadoria', '#EF4444'),
    last_non_activity_message: recebida('Prefiro deixar para depois'),
  }),
  escritorio(20, 'Rosângela Becker', 'meu_processo', {
    timestamp: seg - 50 * MIN,
    meta: {
      sender: { name: 'Rosângela Becker' },
      assignee: { name: 'Helena Duarte' },
    },
    last_non_activity_message: recebida('Saiu alguma novidade?'),
  }),
  escritorio(21, 'Marli Fernandes', 'recepcao', {
    unread_count: 12,
    timestamp: seg - 9 * MIN,
    last_non_activity_message: recebida('Posso passar aí hoje à tarde?'),
  }),
  escritorio(22, 'João Batista Cardoso', 'meu_processo', {
    timestamp: seg - 5 * 60 * MIN,
    last_non_activity_message: recebida('Obrigado pelo retorno'),
  }),
  linha(23, 'Ademir Costa', {
    timestamp: seg - 9 * DIA,
    ramon_lead: lead('Proposta', 'Isenção de IR', '#6366F1'),
    last_non_activity_message: recebida('Vou conversar com minha esposa'),
  }),
  linha(24, 'Contato novo', {
    inbox: SEM_CANAL,
    timestamp: seg - 20 * MIN,
    last_non_activity_message: recebida('Olá'),
  }),
  linha(25, 'Maria Aparecida dos Santos Bittencourt Kowalski', {
    unread_count: 3,
    timestamp: seg - 15 * MIN,
    ramon_lead: lead('Qualificação', 'Auxílio-acidente', '#0EA5E9'),
    last_non_activity_message: recebida(
      'Bom dia, gostaria de saber se posso enviar os documentos hoje mesmo'
    ),
  }),
];
</script>

<template>
  <Story title="Ramon/Linha da lista" :layout="{ type: 'single' }">
    <Variant title="estados">
      <div class="w-[320px] border-r border-n-weak bg-n-surface-1">
        <LinhaConversa
          v-for="l in linhas"
          :key="l.chat.id"
          :chat="l.chat"
          :inbox="l.inbox"
          :nome="l.nome"
          :ativa="l.chat.id === 12"
        />
      </div>
    </Variant>
  </Story>
</template>
