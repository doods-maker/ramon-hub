import { withFullI18n } from 'test-i18n';
import { mount } from '@vue/test-utils';
import TestarMensagens from '../TestarMensagens.vue';

withFullI18n();

const decisaoDe = decisao => {
  const wrapper = mount(TestarMensagens, {
    props: {
      messages: [{ sender: 'assistant', content: 'Fica R$ 3.000', decisao }],
    },
  });
  return wrapper.find('[data-testid="testar-decisao"]').text();
};

describe('TestarMensagens: decisão do Perfil no Testar', () => {
  it('ação em Rascunho: o motivo é a ação', () => {
    expect(
      decisaoDe({ valor: 'rascunho', motivo: 'acao:citar_honorario' })
    ).toContain('is set to Draft');
  });

  it('limitado pelo marcador: não diz que a ação está em Rascunho', () => {
    const texto = decisaoDe({
      valor: 'rascunho',
      motivo: 'acao:citar_honorario',
      limitado: true,
    });
    expect(texto).toContain('limited by the marker');
    expect(texto).not.toContain('is set to Draft');
  });
});
