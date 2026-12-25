import { ref } from 'vue';
import ChegadasAPI from 'dashboard/api/ramonChegadas';

// As tarefas do ADVBOX de quem está logado: hoje, os próximos 7 dias e as peças da esteira para revisar.
// Uma chamada só por abertura (gasta cota do ADVBOX); a tela divide entre a agenda e "Espera a sua decisão".
export function useMeuDiaAdvbox() {
  const dados = ref({ hoje: [], semana: [], esteira: [] });
  const fora = ref(false);
  // O vazio só depois da resposta (HJ-15): até lá, esqueleto.
  const carregando = ref(true);

  const buscar = async () => {
    carregando.value = true;
    try {
      const { data } = await ChegadasAPI.meuDia();
      dados.value = data.payload;
      fora.value = false;
    } catch {
      fora.value = true;
    } finally {
      carregando.value = false;
    }
  };
  return { dados, fora, carregando, buscar };
}
