import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { MENSAGEM_ACESSO_BLOQUEADO } from '../src/repositories/autenticacao.js';

test('login mostra o bloqueio recebido da API e impede submissão duplicada em andamento', async () => {
    const elementos = new Map();
    const get = id => {
        if (!elementos.has(id)) elementos.set(id, { value: '', disabled: false, textContent: '', eventos: {},
            addEventListener(e, f) { this.eventos[e] = f; }, reportValidity: () => true, focus() {} });
        return elementos.get(id);
    };
    get('emailLogin').value = 'conta@teste.invalid'; get('senhaLogin').value = 'SenhaErrada123';
    let chamadas = 0, responder;
    const contexto = vm.createContext({ document: { getElementById: get }, AbortSignal, URLSearchParams,
        location: { search: '', assign() { assert.fail('Login bloqueado não deve redirecionar'); } },
        fetch: () => { chamadas++; return new Promise(resolve => { responder = resolve; }); } });
    vm.runInContext(readFileSync(new URL('../../frontend/pages/login/login.js', import.meta.url), 'utf8'), contexto);
    const evento = { preventDefault() {} };
    const pendente = get('formLogin').eventos.submit(evento);
    await get('formLogin').eventos.submit(evento);
    assert.equal(chamadas, 1);
    responder({ ok: false, status: 403, text: async () => JSON.stringify({ erro: MENSAGEM_ACESSO_BLOQUEADO }) });
    await pendente;
    assert.equal(get('erroLogin').textContent, MENSAGEM_ACESSO_BLOQUEADO);
    assert.equal(get('entrarLogin').disabled, false);
});
