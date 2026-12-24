import { withFullI18n } from 'test-i18n';
import settings, { CONFIG_NA_INTRANET } from '../settings.routes';
import { NATIVAS_CONFIG } from '../../ramon/helpers/navIntranet';

withFullI18n();

// algum módulo puxa o router inteiro (routes/index.js), que importa settings.routes de volta
vi.mock('../../../index.js', () => ({ default: {}, router: {} }));

// GL-17: as telas que os cartões de Intranet → Configurações abrem ficam no mundo Intranet,
// com o item Configurações aceso. Respostas prontas e Macros ficam nas Conversas (o agente usa).
const nomes = rotas =>
  rotas.flatMap(r => [r.name, ...nomes(r.children || [])]).filter(Boolean);
const topoCom = nome => settings.routes.find(r => nomes([r]).includes(nome));

describe('telas de configuração no mundo Intranet', () => {
  it('o topo das rotas desses módulos abre na Intranet', () => {
    ['settings_inbox_list', 'settings_teams_list', 'agent_list'].forEach(nome =>
      expect(topoCom(nome).meta.world).toBe('intranet')
    );
  });

  it('Respostas prontas, Macros e Perfil seguem nas Conversas', () => {
    ['canned_list', 'macros_wrapper', 'profile_settings_index'].forEach(nome =>
      expect(topoCom(nome).meta?.world).toBeUndefined()
    );
  });

  it('toda rota com nome desses módulos acende Configurações (navIntranet)', () => {
    const daqui = nomes(CONFIG_NA_INTRANET.flatMap(m => m.routes));
    expect(daqui.filter(n => !NATIVAS_CONFIG.includes(n))).toEqual([]);
  });
});
