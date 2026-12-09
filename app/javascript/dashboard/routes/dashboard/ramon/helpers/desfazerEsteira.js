// HJ-12: o "Desfazer" do Feito e do Adiar (Esteira e Centro). O aviso chama a
// API com a atividade que o done/snooze devolveu; voltando, a tela devolve o
// item (voltarNaTela). Se a API recusar (ex.: Feito de ontem), o aviso diz que
// não deu e a tela fica como está.
import RamonEsteiraAPI from 'dashboard/api/ramonEsteira';
import { oferecerDesfazer } from '../components/AvisoDesfazer.vue';

export const oferecerDesfazerNaEsteira = (frase, atividadeId, voltarNaTela) =>
  oferecerDesfazer(frase, async () => {
    await RamonEsteiraAPI.desfazer(atividadeId);
    voltarNaTela();
  });
