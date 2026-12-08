import { navegarMenu } from '../navegarMenu';

describe('navegarMenu com duas raízes aninhadas', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('↓ do gatilho cai no 1º item e de um item anda só um', () => {
    document.body.innerHTML = `
      <div id="fora"><div id="dentro">
        <button id="gatilho"></button>
        <div role="menu">
          <button role="menuitem" id="a"></button>
          <button role="menuitem" id="b"></button>
          <button role="menuitem" id="c"></button>
        </div>
      </div></div>`;
    ['fora', 'dentro'].forEach(id =>
      document.getElementById(id).addEventListener('keydown', navegarMenu)
    );
    const tecla = alvo =>
      alvo.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          bubbles: true,
          cancelable: true,
        })
      );
    const gatilho = document.getElementById('gatilho');
    gatilho.focus();
    tecla(gatilho);
    expect(document.activeElement.id).toBe('a');
    tecla(document.activeElement);
    expect(document.activeElement.id).toBe('b');
  });
});
