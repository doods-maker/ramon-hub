import { navegarMenu, navegarAbas } from '../navegarMenu';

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

describe('navegarAbas (role=tablist)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  const montar = () => {
    document.body.innerHTML = `
      <div role="tablist" id="lista">
        <button role="tab" id="a"></button>
        <button role="tab" id="b" aria-disabled="true"></button>
        <button role="tab" id="c"></button>
      </div>`;
    document.getElementById('lista').addEventListener('keydown', navegarAbas);
  };
  const tecla = key => {
    const ev = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
    });
    document.activeElement.dispatchEvent(ev);
    return ev;
  };

  it('→/← andam com volta, passando pela aba fora da fase (lida, D23)', () => {
    montar();
    document.getElementById('a').focus();
    expect(tecla('ArrowRight').defaultPrevented).toBe(true);
    expect(document.activeElement.id).toBe('b');
    tecla('ArrowRight');
    tecla('ArrowRight');
    expect(document.activeElement.id).toBe('a');
    tecla('ArrowLeft');
    expect(document.activeElement.id).toBe('c');
  });

  it('Home/End vão às pontas; outra tecla passa', () => {
    montar();
    document.getElementById('b').focus();
    tecla('End');
    expect(document.activeElement.id).toBe('c');
    tecla('Home');
    expect(document.activeElement.id).toBe('a');
    expect(tecla('Enter').defaultPrevented).toBe(false);
  });
});
