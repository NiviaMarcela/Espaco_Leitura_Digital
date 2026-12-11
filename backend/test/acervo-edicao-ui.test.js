import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

// Simula seleção/reset: atribuir uma categoria inexistente resulta em valor vazio.
class Elemento {
    constructor(select = false) {
        this.select = select;
        this.options = [];
        this.children = [];
        this.eventos = {};
        this.dataset = {};
        this.parentElement = { hidden: false };
        this.disabled = false;
        this.hidden = false;
        this._value = '';
        this.textContent = '';
    }
    get value() { return this._value; }
    set value(value) {
        const texto = String(value);
        this._value = !this.select || this.options.some(o => o.value === texto) ? texto : '';
    }
    addEventListener(nome, fn) { this.eventos[nome] = fn; }
    add(opcao) { this.options.push(opcao); }
    replaceChildren(...opcoes) { this.options = opcoes; this.value = opcoes[0]?.value ?? ''; }
    appendChild(filho) { this.children.push(filho); }
    querySelector() { return new Elemento(); }
    querySelectorAll() { return []; }
    focus() {}
    scrollIntoView() {}
}

const centros = [{ id: 1, nome: 'CE Maranhão' }, { id: 2, nome: 'CE Piauí' }, { id: 3, nome: 'CE Bahia' }];
const categorias = [
    { nome: 'Contos', centroId: 1 }, { nome: 'Ciências', centroId: 1 },
    { nome: 'Poesia', centroId: 2 }, { nome: 'História', centroId: 3 }
];
const obras = centros.map((centro, indice) => ({
    id: indice + 10, titulo: `Livro ${indice}`, autor: 'Autora', categoria: ['Contos', 'Poesia', 'História'][indice],
    centroId: centro.id, exemplares: [{ id: indice + 1, centroId: centro.id, centro: centro.nome, status: 'Disponível' }]
}));

async function preparar(centroId = null, livros = obras) {
    const elementos = new Map(), pedidos = [];
    const selects = new Set(['centroLivro', 'centroExemplares', 'filtroCentro', 'filtroCategoria', 'categoriaLivro', 'faixaLivro']);
    const get = id => {
        if (!elementos.has(id)) elementos.set(id, new Elemento(selects.has(id)));
        return elementos.get(id);
    };
    const campos = ['centroLivro', 'tituloLivro', 'autorLivro', 'isbnLivro', 'editoraLivro', 'categoriaLivro', 'anoLivro', 'faixaLivro', 'capaLivro', 'sinopseLivro', 'quantidadeLivro', 'localizacaoLivro'];
    get('formLivro').reset = () => campos.forEach(id => { get(id).value = ''; });
    get('formLivro').reportValidity = () => Boolean(get('categoriaLivro').value);
    let fechamentos = 0;
    const contexto = vm.createContext({
        document: { getElementById: get, createElement: () => new Elemento(), querySelector: () => null },
        Option: class { constructor(text, value) { this.textContent = text; this.value = String(value); } },
        AbortSignal,
        bootstrap: { Modal: { getOrCreateInstance: () => ({ show() {}, hide() { fechamentos++; } }) } },
        fetch: async (url, opcoes) => {
            pedidos.push({ url, ...opcoes });
            let dados;
            if (opcoes.method === 'PUT') {
                const id = Number(url.split('/').at(-1));
                dados = { ...livros.find(l => l.id === id), ...JSON.parse(opcoes.body) };
            } else if (url === '/api/centros') dados = centros.filter(c => centroId === null || c.id === centroId);
            else if (url === '/api/categorias') dados = categorias.filter(c => centroId === null || c.centroId === centroId);
            else if (url === '/api/livros') dados = livros.filter(l => centroId === null || l.centroId === centroId);
            else throw new Error(`Requisição inesperada: ${url}`);
            return { ok: true, json: async () => dados };
        }
    });
    vm.runInContext(readFileSync(new URL('../../frontend/pages/acervo/acervo.js', import.meta.url), 'utf8'), contexto);
    await new Promise(resolve => setImmediate(resolve));
    assert.match(get('avisoAcervo').textContent, /Acervo conectado/);
    return { get, pedidos, editar: id => contexto.editarLivro(id), fechamentos: () => fechamentos };
}

test('administrador abre livros de Centros diferentes com vínculo e categoria preenchidos', async () => {
    const ui = await preparar();
    for (const livro of obras) {
        ui.editar(livro.id);
        assert.equal(ui.get('centroLivro').value, String(livro.centroId));
        assert.equal(ui.get('centroLivro').disabled, true);
        assert.equal(ui.get('centroLivro').parentElement.hidden, false);
        assert.equal(ui.get('categoriaLivro').value, livro.categoria);
        assert.deepEqual(ui.get('categoriaLivro').options.map(o => o.value), ['', ...categorias.filter(c => c.centroId === livro.centroId).map(c => c.nome)]);
    }
    ui.get('novoLivro').eventos.click();
    assert.equal(ui.get('centroLivro').disabled, false);
    assert.equal(ui.get('centroLivro').value, '');
    assert.deepEqual(ui.get('categoriaLivro').options.map(o => o.value), ['']);
    ui.get('centroLivro').value = '1';
    ui.get('centroLivro').eventos.change();
    assert.deepEqual(ui.get('categoriaLivro').options.map(o => o.value), ['', 'Contos', 'Ciências']);
});

for (const perfil of ['administrador', 'coordenador', 'educador']) {
    test(`${perfil}: edição salva nova categoria sem enviar alteração de Centro`, async () => {
        const ui = await preparar(perfil === 'administrador' ? null : 1);
        ui.editar(10);
        assert.equal(ui.get('centroLivro').value, '1');
        assert.equal(ui.get('categoriaLivro').value, 'Contos');
        ui.get('categoriaLivro').value = 'Ciências';
        await ui.get('formLivro').eventos.submit({ preventDefault() {} });
        const pedido = ui.pedidos.find(p => p.method === 'PUT');
        assert.equal(pedido?.url, '/api/livros/10');
        const dados = JSON.parse(pedido.body);
        assert.equal(dados.categoria, 'Ciências');
        assert.equal(Object.hasOwn(dados, 'centroId'), false);
        assert.equal(ui.fechamentos(), 1);
        assert.equal(ui.get('erroFormularioLivro').textContent, '');
        ui.editar(10);
        assert.equal(ui.get('categoriaLivro').value, 'Ciências');
        if (perfil !== 'administrador') {
            ui.get('novoLivro').eventos.click();
            assert.equal(ui.get('centroLivro').value, '1');
            assert.deepEqual(ui.get('categoriaLivro').options.map(o => o.value), ['', 'Contos', 'Ciências']);
        }
    });
}

test('obra antiga sem Centro orienta adicionar exemplares e não inventa vínculo', async () => {
    const ui = await preparar(null, [{ ...obras[0], centroId: null, exemplares: [] }]);
    ui.editar(10);
    assert.equal(ui.get('centroLivro').value, '');
    assert.match(ui.get('erroFormularioLivro').textContent, /Adicione exemplares/);
    assert.deepEqual(ui.get('categoriaLivro').options.map(o => o.value), ['']);
    await ui.get('formLivro').eventos.submit({ preventDefault() {} });
    assert.equal(ui.pedidos.some(p => p.method === 'PUT'), false);
});
