// Lógica de slots que Mês e Semana dividem: alvo do clique, drop de peça do "Sem data"
// (formato errado e erro do servidor viram aviso) e destaque do buraco enquanto arrasta.
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useAlert } from 'dashboard/composables';
import { alvoDoSlot } from '../../helpers/planner';
import { rotuloFormato } from '../../helpers/calendario';

export const useSlotsDoDia = (props, emit, t) => {
  const sobre = ref(null); // id do buraco sob o arrasto
  const limpar = () => {
    sobre.value = null;
  };
  onMounted(() => document.addEventListener('dragend', limpar));
  onBeforeUnmount(() => document.removeEventListener('dragend', limpar));

  // Só buraco aceita drop, e só editor.
  const aceita = slot => props.podeEditar && !slot.peca;
  const entrar = slot => {
    if (aceita(slot)) sobre.value = slot.id;
  };
  const sair = (evento, slot) => {
    if (!evento.currentTarget?.contains(evento.relatedTarget)) {
      if (sobre.value === slot.id) limpar();
    }
  };
  const soltar = (evento, slot) => {
    limpar();
    if (!aceita(slot)) return;
    let arrasto;
    try {
      arrasto = JSON.parse(evento.dataTransfer.getData('text/plain'));
    } catch {
      return; // arrastou outra coisa
    }
    if (arrasto.formato !== slot.formato) {
      useAlert(
        t('RAMON.PLANNER.FORMATO_ERRADO', {
          formato: rotuloFormato(t, slot.formato),
        })
      );
      return;
    }
    emit('vincular', { pecaId: arrasto.pecaId, slotId: slot.id });
  };

  return {
    abrir: s => emit('abrir', alvoDoSlot(s)),
    aceita,
    sobre,
    entrar,
    sair,
    soltar,
  };
};
