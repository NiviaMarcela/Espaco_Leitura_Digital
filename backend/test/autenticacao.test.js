import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import { once } from 'node:events';
import { criarApp } from '../src/app.js';
import { criarRepositorioAutenticacao } from '../src/repositories/autenticacao.js';

const scrypt = promisify(scryptCallback);

test('criação inicial do administrador valida credenciais e não sobrescreve conta existente', async () => {
    const consultas = [];
    const banco = {
        async query(sql, valores = []) {
            consultas.push({ sql, valores });
            if (sql.includes("perfil='admin'")) return { rows: [], rowCount: 0 };
            if (sql.includes('INSERT INTO usuarios')) return { rows: [{ id: 1 }], rowCount: 1 };
            throw new Error(`Consulta inesperada no teste: ${sql}`);
        }
    };
    const autenticacao = criarRepositorioAutenticacao(banco);
    assert.equal(await autenticacao.inicializarAdministrador('  ADMIN@example.org ', 'senha-forte-para-admin'), true);
    assert.match(consultas[1].sql, /ON CONFLICT DO NOTHING RETURNING id/);
    assert.equal(consultas[1].valores[0], 'admin@example.org');
    assert.equal(consultas[1].valores[1].startsWith('scrypt$16384$8$1$'), true);

    const existente = criarRepositorioAutenticacao({
        async query() { return { rows: [{ id: 1 }], rowCount: 1 }; }
    });
    assert.equal(await existente.inicializarAdministrador('admin@example.org', 'senha-forte-para-admin'), false);
    await assert.rejects(autenticacao.inicializarAdministrador('email-invalido', 'senha-forte-para-admin'), { status: 400 });
});

async function hashSenha(senha) {
    const salt = randomBytes(16);
    const derivada = await scrypt(senha, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
    return `scrypt$16384$8$1$${salt.toString('hex')}$${derivada.toString('hex')}`;
}

async function iniciar(t, perfil, trocarSenha = false) {
    const senha = 'senha-temporaria-segura';
    const usuario = {
        id: 8, email: 'leitor@example.org', senha_hash: await hashSenha(senha),
        perfil, centro_id: perfil === 'leitor' ? 1 : null, leitor_id: perfil === 'leitor' ? 42 : null,
        trocar_senha: trocarSenha, nome: perfil === 'leitor' ? 'Leitora Teste' : null,
        ativo: true, tentativas_login: 0, leitor_status: 'Ativo'
    };
    let tokenHash = null;
    const banco = {
        async connect() { return { query: banco.query, release() {} }; },
        async query(sql, valores = []) {
            if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(sql)) return { rows: [], rowCount: 0 };
            if (sql.startsWith('UPDATE usuarios SET tentativas_login=0')) return { rows: [], rowCount: 1 };
            if (sql.includes('FROM usuarios u LEFT JOIN leitores l')) {
                assert.match(sql, /COALESCE\(u\.centro_id,l\.centro_id\) AS centro_id/);
                return { rows: [usuario], rowCount: 1 };
            }
            if (sql.includes('INSERT INTO sessoes')) {
                tokenHash = valores[1];
                return { rows: [], rowCount: 1 };
            }
            if (sql.includes('FROM sessoes s JOIN usuarios u')) {
                assert.match(sql, /COALESCE\(u\.centro_id,l\.centro_id\) AS centro_id/);
                const rows = valores[0] === tokenHash ? [usuario] : [];
                return { rows, rowCount: rows.length };
            }
            if (sql.includes('SELECT senha_hash FROM usuarios')) {
                return { rows: [{ senha_hash: usuario.senha_hash }], rowCount: 1 };
            }
            if (sql.includes('UPDATE usuarios SET senha_hash')) {
                usuario.senha_hash = valores[1];
                usuario.trocar_senha = false;
                return { rows: [{ id: usuario.id }], rowCount: 1 };
            }
            if (sql.includes('DELETE FROM sessoes WHERE usuario_id=$1')) return { rows: [], rowCount: 1 };
            if (sql.includes('FROM livros')) {
                return { rows: [{
                    totalLivros: 1, leitoresAtivos: 1, exemplaresDisponiveis: 1,
                    emprestimosAbertos: 0, emprestimosAtrasados: 0, recentes: []
                }], rowCount: 1 };
            }
            if (sql.includes('WHERE p.leitor_id=$1')) return { rows: [], rowCount: 0 };
            if (sql.includes('FROM leitores l JOIN centros c')) return { rows: [], rowCount: 0 };
            throw new Error(`Consulta inesperada no teste: ${sql}`);
        }
    };
    const servidor = criarApp(banco, () => {}).listen(0, '127.0.0.1');
    await once(servidor, 'listening');
    t.after(() => new Promise(resolve => {
        servidor.close(resolve);
        servidor.closeAllConnections();
    }));
    return {
        senha,
        requisitar: (path, opcoes = {}) => fetch(`http://127.0.0.1:${servidor.address().port}${path}`, opcoes)
    };
}

test('login cria cookie HttpOnly e libera apenas APIs compatíveis com o perfil', async t => {
    const app = await iniciar(t, 'admin');
    assert.equal((await app.requisitar('/api/dashboard')).status, 401);
    const login = await app.requisitar('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'leitor@example.org', senha: app.senha })
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie');
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    const token = cookie.split(';')[0];
    const dashboard = await app.requisitar('/api/dashboard', { headers: { Cookie: token } });
    assert.equal(dashboard.status, 200);
    assert.equal((await dashboard.json()).totalLivros, 1);
    assert.equal((await app.requisitar('/api/leitores', { headers: { Cookie: token } })).status, 200);
});

test('conta de leitor consulta somente seu histórico e não acessa administração', async t => {
    const app = await iniciar(t, 'leitor');
    const login = await app.requisitar('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'leitor@example.org', senha: app.senha })
    });
    const cookie = login.headers.get('set-cookie').split(';')[0];
    const proprio = await app.requisitar('/api/meus-emprestimos', { headers: { Cookie: cookie } });
    assert.equal(proprio.status, 200);
    assert.deepEqual(await proprio.json(), []);
    assert.equal((await app.requisitar('/api/dashboard', { headers: { Cookie: cookie } })).status, 403);
    assert.equal((await app.requisitar('/api/emprestimos', { headers: { Cookie: cookie } })).status, 403);
});

test('senha inicial bloqueia empréstimos até ser trocada', async t => {
    const app = await iniciar(t, 'leitor', true);
    const login = await app.requisitar('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'leitor@example.org', senha: app.senha })
    });
    const cookie = login.headers.get('set-cookie').split(';')[0];
    assert.equal((await app.requisitar('/api/meus-emprestimos', { headers: { Cookie: cookie } })).status, 403);
    const troca = await app.requisitar('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ senhaAtual: app.senha, novaSenha: 'outra-senha-bem-segura-123' })
    });
    assert.equal(troca.status, 200);
    assert.equal((await app.requisitar('/api/meus-emprestimos', { headers: { Cookie: cookie } })).status, 200);
});

test('falha ao encerrar sessões desfaz a troca própria e a redefinição pela tela de Leitores', async t => {
    for (const operacao of ['propria', 'leitor']) {
        await t.test(operacao, async () => {
            const original = { senha_hash: await hashSenha('SenhaOriginal123'), trocar_senha: operacao === 'propria' };
            let estado = { ...original };
            let salvo;
            let liberada = false;
            const consultas = [];
            const conexao = {
                async query(sql, valores = []) {
                    consultas.push(sql);
                    if (sql === 'BEGIN') { salvo = { ...estado }; return { rows: [] }; }
                    if (sql === 'ROLLBACK') { estado = salvo; return { rows: [] }; }
                    if (sql.startsWith('SELECT senha_hash')) return { rows: [{ senha_hash: estado.senha_hash }] };
                    if (sql.includes('FROM leitores WHERE')) return { rows: [{ id: 2, email: 'leitor@teste.invalid', status: 'Ativo' }] };
                    if (sql.startsWith('UPDATE usuarios') || sql.startsWith('INSERT INTO usuarios')) {
                        estado = { senha_hash: valores[1], trocar_senha: operacao === 'leitor' };
                        return { rows: [{ id: 1 }], rowCount: 1 };
                    }
                    if (sql.startsWith('DELETE FROM sessoes')) throw new Error('Falha simulada ao encerrar sessões');
                    throw new Error(`Consulta inesperada: ${sql}`);
                },
                release() { liberada = true; }
            };
            const repo = criarRepositorioAutenticacao({ connect: async () => conexao });
            await assert.rejects(operacao === 'propria'
                ? repo.alterarSenha(1, 'token-simulado', 'SenhaOriginal123', 'SenhaNova123')
                : repo.definirAcessoLeitor(2, 'SenhaNova123', 1), /Falha simulada/);
            assert.deepEqual(estado, original);
            assert.equal(consultas.at(-1), 'ROLLBACK');
            assert.equal(consultas.includes('COMMIT'), false);
            assert.equal(liberada, true);
            assert.ok(consultas.some(sql => sql.includes('FOR UPDATE')));
        });
    }
});
