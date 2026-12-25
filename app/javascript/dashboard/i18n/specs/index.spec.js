import languagesConfig from '../../../../../config/initializers/languages.rb?raw';
import attachmentModel from '../../../../models/attachment.rb?raw'; // FORK(ramon)
import messages from '../index';
import { comTextosDoEscritorio } from '../ramon'; // FORK(ramon)

const localeFiles = import.meta.glob('../locale/*/*.json', {
  eager: true,
  import: 'default',
});

describe('dashboard i18n', () => {
  it('bundles exactly the locales enabled in the backend', () => {
    const enabledLocales = Array.from(
      languagesConfig.matchAll(/iso_639_1_code: '([^']+)', enabled: true/g),
      match => match[1]
    );

    expect(Object.keys(messages).sort()).toEqual(enabledLocales.sort());
  });

  it('merges every file of a bundled locale without overwriting a key', () => {
    Object.entries(localeFiles).forEach(([path, translations]) => {
      const locale = path.split('/')[2];
      if (!messages[locale]) return;

      // FORK(ramon): o esperado é o texto do oficial com os do escritório por cima
      const esperado = comTextosDoEscritorio({
        en: {},
        pt_BR: {},
        [locale]: translations,
      })[locale];
      Object.keys(translations).forEach(key => {
        const value = esperado[key];
        expect(messages[locale][key], `${path} ${key}`).toEqual(value);
      });
    });
  });

  // FORK(ramon): sem o texto, a lista de conversas mostra a chave crua (stories do Instagram)
  it.each(['en', 'pt_BR'])('names every attachment type in %s', locale => {
    const enumDeTipos = attachmentModel.match(
      /enum :file_type, \{([^}]+)\}/
    )[1];
    const tipos = Array.from(enumDeTipos.matchAll(/(\w+): \d+/g), m => m[1]);

    expect(tipos).toContain('ig_story');
    expect(Object.keys(messages[locale].CHAT_LIST.ATTACHMENTS)).toEqual(
      expect.arrayContaining(tipos)
    );
  });
});
