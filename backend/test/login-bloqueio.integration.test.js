import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { once } from 'node:events';
import pg from 'pg';
import { criarApp } from '../src/app.js';
import { criarRepositorioAutenticacao, MENSAGEM_ACESSO_BLOQUEADO } from '../src/repositories/autenticacao.js';
import { criarRepositorioUsuarios } from '../src/repositories/usuarios.js';
import { criarRepositorioLeitores } from '../src/repositories/leitores.js';

test('PostgreSQL: cinco falhas bloqueiam a conta e somente a gestão autorizada reativa', {
    skip: process.env.RUN_POSTGRES_TESTS !== '1'
}, async t => {
    const schema = `teste_login_${randomUUID().replaceAll('-', '')}`;
    const config = { ...(process.env.DATABASE_URL ? { connectionString: process.env.DATABASE_URL } : {}), connectionTimeoutMillis: 5000 };
    const controle = new pg.Pool(config);
    let banco, servidor, criado = false;
    try {
        await controle.query(`CREATE SCHEMA "${schema}"`); criado = true;
        banco = new pg.Pool({ ...config, options: `-c search_path=${schema}`, max: 15 });
        for (const nome of (await readdir(new URL('../database/', import.meta.url))).filter(n => n.endsWith('.sql')).sort()) {
            await banco.query(await readFile(new URL(`../database/${nome}`, import.meta.url), 'utf8'));
        }
        const auth = criarRepositorioAutenticacao(banco);
        const usuarios = criarRepositorioUsuarios(banco);
        await auth.inicializarAdministrador('gestor@teste.invalid', 'SenhaGestor123');
        const admin = await auth.entrar('gestor@teste.invalid', 'SenhaGestor123');
        let sequencia = 0;
        async function conta(perfil, centroId = 1) {
            const email = `conta${++sequencia}@teste.invalid`;
            if (perfil === 'leitor') await criarRepositorioLeitores(banco).salvar({ nome: 'Leitor teste', tipo: 'Aluno',
                dataNascimento: '2000-01-01', telefone: '85999999999', email, centroId, status: 'Ativo' }, null, 'Inicial123');
            else await usuarios.criar({ nome: 'Equipe teste', email, perfil, centroId, senha: 'Inicial123' });
            const sessao = await auth.entrar(email, 'Inicial123');
            await auth.alterarSenha(sessao.usuario.id, sessao.token, 'Inicial123', 'Correta123');
            return { ...sessao, email };
        }
        const coord = await conta('coordenador');
        const outroCoord = await conta('coordenador', 2);
        servidor = criarApp(banco, () => {}).listen(0, '127.0.0.1');
        await once(servidor, 'listening');
        const base = `http://127.0.0.1:${servidor.address().port}`;
        async function api(path, sessao, dados, method = dados ? 'POST' : 'GET') {
            const r = await fetch(base + '/api' + path, { method,
                headers: { ...(sessao ? { Cookie: `espaco_sessao=${sessao.token}` } : {}), ...(dados ? { 'Content-Type': 'application/json' } : {}) },
                body: dados ? JSON.stringify(dados) : undefined });
            return { status: r.status, body: await r.json() };
        }
        const login = (email, senha = 'Errada123') => api('/auth/login', null, { email, senha });
        const estado = async id => (await banco.query('SELECT ativo,tentativas_login,bloqueado_login_em FROM usuarios WHERE id=$1', [id])).rows[0];

        for (const perfil of ['admin', 'coordenador', 'professor', 'funcionario', 'leitor']) {
            await t.test(`${perfil}: bloqueio persistente, revogação e reativação com escopo`, async () => {
                const alvo = await conta(perfil);
                const id = alvo.usuario.id;
                for (let i = 1; i <= 4; i++) {
                    // Maiúsculas e espaços não criam outra contagem para o mesmo e-mail.
                    assert.equal((await login(` ${alvo.email.toUpperCase()} `)).status, 401);
                    assert.equal((await estado(id)).tentativas_login, i);
                    assert.equal((await estado(id)).ativo, true);
                    assert.equal((await login('gestor@teste.invalid', 'SenhaGestor123')).status, 200);
                }
                // Uma instância nova do repositório mantém as quatro falhas, independentemente do IP.
                await assert.rejects(criarRepositorioAutenticacao(banco).entrar(alvo.email, 'Errada123'), { status: 403, message: MENSAGEM_ACESSO_BLOQUEADO });
                const bloqueado = await estado(id);
                assert.equal(bloqueado.ativo, false); assert.equal(bloqueado.tentativas_login, 5);
                assert.ok(bloqueado.bloqueado_login_em);
                assert.equal(await auth.autenticar(alvo.token), null);
                const negado = await login(alvo.email, 'Correta123');
                assert.equal(negado.status, 403); assert.equal(negado.body.erro, MENSAGEM_ACESSO_BLOQUEADO);
                await usuarios.redefinirSenha(id, 'Redefinida123');
                assert.equal((await login(alvo.email, 'Redefinida123')).status, 403);
                assert.equal((await api(`/usuarios/${id}/status`, outroCoord, { ativo: true }, 'PATCH')).status, 404);
                if (perfil === 'admin') assert.equal((await api(`/usuarios/${id}/status`, coord, { ativo: true }, 'PATCH')).status, 404);
                const gestor = perfil === 'admin' ? admin : coord;
                const lista = (await api('/usuarios', gestor)).body;
                assert.ok(lista.find(u => u.id === id)?.bloqueadoLoginEm);
                assert.equal((await api(`/usuarios/${id}/status`, gestor, { ativo: true }, 'PATCH')).status, 200);
                assert.deepEqual(await estado(id), { ativo: true, tentativas_login: 0, bloqueado_login_em: null });
                assert.equal(await auth.autenticar(alvo.token), null);
                assert.equal((await login(alvo.email, 'Redefinida123')).status, 200);
                assert.equal((await login(alvo.email)).status, 401);
                assert.equal((await estado(id)).tentativas_login, 1);
            });
        }
        await t.test('coordenadores gerenciam leitores dos três Centros sem acessar outro Centro ou administradores', async () => {
            const coordenadores = [coord, outroCoord, await conta('coordenador', 3)];
            const leitores = await Promise.all([1, 2, 3].map(centroId => conta('leitor', centroId)));
            for (let i = 0; i < 3; i++) {
                const gestor = coordenadores[i], alvo = leitores[i], id = alvo.usuario.id, centroId = i + 1;
                const dados = { nome: `Leitor editado ${centroId}`, email: `editado${centroId}@teste.invalid`, centroId };
                // IDs e Centro enviados manualmente não ampliam as permissões.
                for (const negado of [leitores[(i + 1) % 3].usuario.id, admin.usuario.id]) {
                    assert.equal((await api(`/usuarios/${negado}`, gestor, dados, 'PUT')).status, 404);
                    assert.equal((await api(`/usuarios/${negado}/senha`, gestor, { senha: 'Negada123' })).status, 404);
                    for (const ativo of [true, false]) {
                        assert.equal((await api(`/usuarios/${negado}/status`, gestor, { ativo }, 'PATCH')).status, 404);
                    }
                }
                assert.equal((await api(`/usuarios/${id}`, gestor, { ...dados, centroId: centroId % 3 + 1 }, 'PUT')).status, 403);
                assert.equal((await api(`/usuarios/${id}`, gestor, { ...dados, perfil: 'admin' }, 'PUT')).status, 400);
                assert.equal((await api(`/usuarios/${id}`, gestor, { ...dados, leitorId: leitores[(i + 1) % 3].usuario.leitorId }, 'PUT')).status, 400);
                assert.equal((await api(`/usuarios/${id}`, gestor, dados, 'PUT')).status, 200);
                assert.equal(await auth.autenticar(alvo.token), null);
                const gravado = (await banco.query(`SELECT u.nome,u.email,u.perfil,u.leitor_id,u.centro_id,
                    l.nome AS nome_leitor,l.email AS email_leitor,l.centro_id AS centro_leitor
                    FROM usuarios u JOIN leitores l ON l.id=u.leitor_id WHERE u.id=$1`, [id])).rows[0];
                assert.deepEqual(gravado, { nome: dados.nome, email: dados.email, perfil: 'leitor',
                    leitor_id: alvo.usuario.leitorId, centro_id: null, nome_leitor: dados.nome,
                    email_leitor: dados.email, centro_leitor: centroId });
                const sessao = await auth.entrar(dados.email, 'Correta123');
                assert.equal((await api(`/usuarios/${id}/status`, gestor, { ativo: false }, 'PATCH')).status, 200);
                assert.equal(await auth.autenticar(sessao.token), null);
                assert.equal((await login(dados.email, 'Correta123')).status, 403);
                assert.equal((await api(`/usuarios/${id}/senha`, gestor, { senha: 'TemporariaLeitor123' })).status, 200);
                assert.equal((await estado(id)).ativo, false);
                assert.equal((await api(`/usuarios/${id}/status`, gestor, { ativo: true }, 'PATCH')).status, 200);
                const nova = await auth.entrar(dados.email, 'TemporariaLeitor123');
                assert.equal(nova.usuario.trocarSenha, true);
                assert.equal(nova.usuario.centroId, centroId);
                assert.equal(nova.usuario.leitorId, alvo.usuario.leitorId);
                await auth.alterarSenha(id, nova.token, 'TemporariaLeitor123', 'DefinitivaLeitor123');
                assert.equal((await login(dados.email, 'DefinitivaLeitor123')).status, 200);
            }
        });
        await t.test('login correto zera apenas a contagem da própria conta', async () => {
            const a = await conta('leitor'), b = await conta('leitor');
            for (let i = 0; i < 4; i++) { await login(a.email); await login(b.email); }
            assert.equal((await login(a.email, 'Correta123')).status, 200);
            assert.equal((await estado(a.usuario.id)).tentativas_login, 0);
            assert.equal((await estado(b.usuario.id)).tentativas_login, 4);
            assert.equal((await login(b.email)).status, 403);
        });
        await t.test('tentativas concorrentes não ultrapassam cinco nem permitem login depois do bloqueio', async () => {
            const alvo = await conta('professor');
            const resultados = await Promise.all(Array.from({ length: 12 }, () => login(alvo.email)));
            assert.equal(resultados.filter(r => r.status === 401).length, 4);
            assert.equal(resultados.filter(r => r.status === 403).length, 8);
            assert.equal((await estado(alvo.usuario.id)).tentativas_login, 5);
            assert.equal((await login(alvo.email, 'Correta123')).status, 403);
        });
        await t.test('reativação permite um novo ciclo completo mesmo no mesmo IP', async () => {
            const alvo = await conta('leitor');
            for (let ciclo = 0; ciclo < 3; ciclo++) {
                for (let i = 0; i < 4; i++) assert.equal((await login(alvo.email)).status, 401);
                const bloqueado = await login(alvo.email);
                assert.equal(bloqueado.status, 403);
                assert.equal(bloqueado.body.erro, MENSAGEM_ACESSO_BLOQUEADO);
                assert.equal((await api(`/usuarios/${alvo.usuario.id}/status`, coord, { ativo: true }, 'PATCH')).status, 200);
            }
            assert.equal((await login(alvo.email, 'Correta123')).status, 200);
        });
        await t.test('falha ao revogar sessões desfaz o bloqueio e preserva as quatro falhas anteriores', async () => {
            const alvo = await conta('leitor');
            for (let i = 0; i < 4; i++) await login(alvo.email);
            await banco.query(`CREATE FUNCTION falhar_bloqueio() RETURNS trigger LANGUAGE plpgsql AS $$
                BEGIN RAISE EXCEPTION 'Falha simulada no bloqueio'; END $$`);
            await banco.query('CREATE TRIGGER falha_bloqueio BEFORE DELETE ON sessoes FOR EACH STATEMENT EXECUTE FUNCTION falhar_bloqueio()');
            try { await assert.rejects(auth.entrar(alvo.email, 'Errada123'), /Falha simulada no bloqueio/); }
            finally { await banco.query('DROP TRIGGER falha_bloqueio ON sessoes'); }
            assert.deepEqual(await estado(alvo.usuario.id), { ativo: true, tentativas_login: 4, bloqueado_login_em: null });
            assert.ok(await auth.autenticar(alvo.token));
            assert.equal((await login(alvo.email)).status, 403);
        });
        await t.test('conta inativada manualmente exibe a orientação e senha redefinida não a reativa', async () => {
            const alvo = await conta('professor');
            await usuarios.definirAtivo(alvo.usuario.id, false, admin.usuario.id);
            const resultado = await login(alvo.email, 'Correta123');
            assert.equal(resultado.status, 403); assert.equal(resultado.body.erro, MENSAGEM_ACESSO_BLOQUEADO);
            await usuarios.redefinirSenha(alvo.usuario.id, 'NovaSenha123');
            assert.equal((await estado(alvo.usuario.id)).ativo, false);
        });
        await t.test('e-mail inexistente não cria conta nem bloqueia outras pessoas', async () => {
            const antes = (await banco.query('SELECT count(*) FROM usuarios')).rows[0].count;
            for (let i = 0; i < 10; i++) {
                assert.equal((await login('inexistente@teste.invalid')).status, 401);
                assert.equal((await login('gestor@teste.invalid', 'SenhaGestor123')).status, 200);
            }
            assert.equal((await login('inexistente@teste.invalid')).status, 429);
            assert.equal((await banco.query('SELECT count(*) FROM usuarios')).rows[0].count, antes);
        });
        await t.test('recuperação local atende administrador bloqueado mas recusa inativação manual', async () => {
            const alvo = await conta('admin');
            for (let i = 0; i < 5; i++) await login(alvo.email);
            await usuarios.recuperarAdministrador(alvo.email, 'Emergencia123');
            assert.equal((await estado(alvo.usuario.id)).ativo, true);
            assert.equal((await login(alvo.email, 'Emergencia123')).body.trocarSenha, true);
            await usuarios.definirAtivo(alvo.usuario.id, false, admin.usuario.id);
            await assert.rejects(usuarios.recuperarAdministrador(alvo.email, 'NaoAplicar123'), { status: 403 });
            assert.equal((await estado(alvo.usuario.id)).ativo, false);
        });
    } finally {
        if (servidor) await new Promise(resolve => { servidor.close(resolve); servidor.closeAllConnections(); });
        if (banco) await banco.end();
        if (criado) await controle.query(`DROP SCHEMA "${schema}" CASCADE`);
        await controle.end();
    }
});
