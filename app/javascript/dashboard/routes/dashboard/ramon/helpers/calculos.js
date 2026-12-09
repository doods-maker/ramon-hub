import { formatBrl } from './currency';

// Rótulo de cada tipo de cálculo (= aba do simulador): Cálculos, "Cálculos deste cliente" e Dossiê.
export const CALCULO_TIPO_LABEL = {
  painel: 'RAMON.SIMULADOR.ABA_POSSIBILIDADES',
  honorario: 'RAMON.SIMULADOR.ABA_HONORARIO',
  elegibilidade: 'RAMON.SIMULADOR.ABA_ELEGIBILIDADE',
  pensao: 'RAMON.SIMULADOR.ABA_PENSAO',
  maternidade: 'RAMON.SIMULADOR.ABA_MATERNIDADE',
  planejamento: 'RAMON.SIMULADOR.ABA_PLANEJAMENTO',
};

export const calculoTipoKey = tipo =>
  CALCULO_TIPO_LABEL[tipo] || 'RAMON.CALCULOS.TITLE';

// Valor principal de um cálculo, sempre estimado ("~R$ 1.500,00").
export const valorCalculo = valor => `~${formatBrl(valor)}`;

// Quando o cálculo rodou ("02/12/2026, 10:00"): Histórico e "Cálculos deste cliente".
export const quandoCalculo = iso =>
  new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
