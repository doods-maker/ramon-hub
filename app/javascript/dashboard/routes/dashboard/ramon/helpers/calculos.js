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
