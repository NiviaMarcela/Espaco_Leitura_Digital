import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// DOM mínimo para exercitar a lógica sem depender de navegador ou PostgreSQL.
// Este teste não verifica aparência nem o comportamento do Bootstrap.
class Elemento {
    constructor(texto = '', valor = '') {
        this.textContent = texto;
        this.value = valor;
        this.children = [];
        this.dataset = {};
        this.checked = false;
        this.eventos = {};
    }
    append(...nos) { this.children.push(...nos); }
    replaceChildren(...nos) { this.children = nos; }
    add(no) { this.append(no); }
    setAttribute() {}
    addEventListener(evento, callback) { this.eventos[evento] = callback; }
    focus() {}
    reset() {}
    reportValidity() { return true; }
}

async function preparar(resposta, extras = {}) {
    const elementos = new Map();
    const get = id => {
        if (!elementos.has(id)) elementos.set(id, new Elemento());
        return elementos.get(id);
    };
    get('ordemBiblioteca').value = 'recentes';
    const contexto = vm.createContext({
        document: { getElementById: get, createElement: () => new Elemento() },
        Option: Elemento, AbortSignal,
        fetch: async () => resposta, ...extras
    });
    vm.runInContext(readFileSync(new URL('../../frontend/pages/biblioteca/biblioteca.js', import.meta.url), 'utf8'), contexto);
    await new Promise(resolve => setImmediate(resolve));
    return { get, executar: codigo => vm.runInContext(codigo, contexto) };
}

const livros = [
    { id: 1, titulo: 'Ciências', autor: 'Ana', categoria: 'Estudo', faixaEtaria: 'Livre', exemplares: [{ codigo: 'EX-0001', status: 'Disponível' }, { codigo: 'EX-0002', status: 'Disponível' }] },
    { id: 2, titulo: 'Aventura', autor: 'Bia', categoria: 'Literatura', faixaEtaria: '6 a 9 anos', exemplares: [{ codigo: 'EX-0003', status: 'Emprestado' }] },
    { id: 3, titulo: 'Sem estoque', autor: 'Caio', categoria: 'Estudo', exemplares: [{ codigo: 'EX-0004', status: 'Baixado' }] }
];

test('catálogo combina busca sem acentos, filtros, ordenação e limpeza', async () => {
    const { get, executar } = await preparar({ ok: true, json: async () => livros });
    const titulos = () => get('tabelaBiblioteca').children.map(linha =>
        linha.children[0].children[0].children[1].children[0].children[0].textContent);
    assert.deepEqual(titulos(), ['Sem estoque', 'Aventura', 'Ciências']);
    const linhaCiencias = get('tabelaBiblioteca').children[2];
    assert.equal(linhaCiencias.children[3].children[0].textContent, 'Disponível');
    assert.deepEqual(
        linhaCiencias.children[3].children[1].children.map(etiqueta => etiqueta.textContent),
        ['EX-0001', 'EX-0002']
    );
    get('buscaBiblioteca').value = 'ciencias';
    executar('aplicarFiltros()');
    assert.deepEqual(titulos(), ['Ciências']);
    get('categoriaBiblioteca').value = 'Literatura';
    executar('aplicarFiltros()');
    assert.match(get('tabelaBiblioteca').children[0].children[0].textContent, /Nenhum livro encontrado/);
    get('limparBiblioteca').eventos.click();
    get('disponiveisBiblioteca').checked = true;
    executar('aplicarFiltros()');
    assert.deepEqual(titulos(), ['Ciências']);
    get('limparBiblioteca').eventos.click();
    get('faixaBiblioteca').value = '6 a 9 anos';
    executar('aplicarFiltros()');
    assert.deepEqual(titulos(), ['Aventura']);
    get('limparBiblioteca').eventos.click();
    get('ordemBiblioteca').value = 'titulo';
    executar('aplicarFiltros()');
    assert.deepEqual(titulos(), ['Aventura', 'Ciências', 'Sem estoque']);
});

test('catálogo distingue banco indisponível de acervo vazio', async () => {
    const falha = await preparar({ ok: false });
    assert.equal(falha.get('recarregarBiblioteca').hidden, false);
    assert.equal(falha.get('buscaBiblioteca').disabled, true);
    assert.match(falha.get('avisoBiblioteca').textContent, /Não foi possível/);
    const vazio = await preparar({ ok: true, json: async () => [] });
    assert.equal(vazio.get('buscaBiblioteca').disabled, false);
    assert.match(vazio.get('tabelaBiblioteca').children[0].children[0].textContent, /Nenhum livro cadastrado/);
});

test('equipe completa cadastro e retorna à reserva usando o mesmo login', async () => {
    let vinculado = false;
    const modais = [], pedidos = [];
    const { get, executar } = await preparar(null, {
        window: {},
        bootstrap: { Modal: { getOrCreateInstance: no => ({
            show: () => modais.push(no), hide: () => no.eventos['hidden.bs.modal']()
        }) } },
        fetch: async (url, opcoes) => {
            if (url === '/api/biblioteca') return { ok:true,json:async()=>livros };
            if (url === '/api/auth/me') return { ok:true,json:async()=>({perfil:'admin',leitorId:vinculado?10:null}) };
            if (url === '/api/centros') return { ok:true,json:async()=>[{id:1,nome:'Maranhão'},{id:2,nome:'Piauí'},{id:3,nome:'Bahia'}] };
            if (url === '/api/meu-cadastro-emprestimos') {
                pedidos.push(JSON.parse(opcoes.body));vinculado=true;
                return {ok:true,json:async()=>({perfil:'admin',leitorId:10})};
            }
            throw new Error('Requisição inesperada: '+url);
        }
    });
    await executar('abrirReserva(livros[0])');
    assert.equal(modais[0],get('modalCadastroPessoal'));
    assert.equal(get('pessoalCentro').children.length,3);
    get('pessoalNome').value='Pessoa';get('pessoalCentro').value='2';
    await get('formCadastroPessoal').eventos.submit({preventDefault(){},target:get('formCadastroPessoal')});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(pedidos[0].centroId,2);assert.equal(pedidos[0].senha,undefined);
    assert.equal(modais[1],get('modalReserva'));
});
