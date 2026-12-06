import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { criarRepositorioAutenticacao } from '../src/repositories/autenticacao.js';
import { criarRepositorioLeitores } from '../src/repositories/leitores.js';

test('PostgreSQL: senhas e revogação de sessões são atômicas e serializam trocas concorrentes', {
    skip: process.env.RUN_POSTGRES_TESTS !== '1'
}, async t => {
    const schema = `teste_senhas_${randomUUID().replaceAll('-', '')}`;
    const config = { ...(process.env.DATABASE_URL ? { connectionString: process.env.DATABASE_URL } : {}), connectionTimeoutMillis: 5000 };
    const controle = new pg.Pool(config);
    let banco;
    let criado = false;
    try {
        await controle.query(`CREATE SCHEMA "${schema}"`);
        criado = true;
        banco = new pg.Pool({ ...config, options: `-c search_path=${schema}`, max: 5 });
        for (const nome of (await readdir(new URL('../database/', import.meta.url))).filter(n => n.endsWith('.sql')).sort()) {
            await banco.query(await readFile(new URL(`../database/${nome}`, import.meta.url), 'utf8'));
        }
        const auth = criarRepositorioAutenticacao(banco);
        const leitores = criarRepositorioLeitores(banco);
        const dados = n => ({ nome: `Leitor ${n}`, tipo: 'Aluno', dataNascimento: '2000-01-01',
            telefone: '85999999999', email: `leitor${n}@teste.invalid`, centroId: 1, status: 'Ativo' });
        const lerConta = async id => (await banco.query('SELECT senha_hash,trocar_senha FROM usuarios WHERE id=$1', [id])).rows[0];
        const contarSessoes = async id => Number((await banco.query('SELECT count(*) AS total FROM sessoes WHERE usuario_id=$1', [id])).rows[0].total);
        // A falha é criada exclusivamente no schema temporário do teste.
        await banco.query(`CREATE FUNCTION falhar_revogacao() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN RAISE EXCEPTION 'Falha de revogação simulada'; END $$`);
        async function comFalha(operacao) {
            await banco.query('CREATE TRIGGER falha_sessoes BEFORE DELETE ON sessoes FOR EACH STATEMENT EXECUTE FUNCTION falhar_revogacao()');
            try { await operacao(); }
            finally { await banco.query('DROP TRIGGER falha_sessoes ON sessoes'); }
        }

        const leitor = await leitores.salvar(dados(1), null, 'Temporaria123');
        const atual = await auth.entrar(dados(1).email, 'Temporaria123');
        const outra = await auth.entrar(dados(1).email, 'Temporaria123');
        const id = atual.usuario.id;

        await t.test('falha na revogação preserva a senha temporária, a obrigação de troca e todas as sessões', async () => {
            const antes = await lerConta(id);
            await comFalha(async () => {
                await assert.rejects(auth.alterarSenha(id, atual.token, 'Temporaria123', 'Definitiva123'), /Falha de revogação simulada/);
            });
            assert.deepEqual(await lerConta(id), antes);
            assert.equal(await contarSessoes(id), 2);
            assert.equal((await auth.autenticar(atual.token)).trocarSenha, true);
            assert.ok(await auth.autenticar(outra.token));
            await assert.rejects(auth.entrar(dados(1).email, 'Definitiva123'), { status: 401 });
        });
        await t.test('sucesso troca a senha, mantém a sessão atual e encerra as outras', async () => {
            await auth.alterarSenha(id, atual.token, 'Temporaria123', 'Definitiva123');
            assert.equal((await lerConta(id)).trocar_senha, false);
            assert.equal(await contarSessoes(id), 1);
            assert.ok(await auth.autenticar(atual.token));
            assert.equal(await auth.autenticar(outra.token), null);
            await assert.rejects(auth.entrar(dados(1).email, 'Temporaria123'), { status: 401 });
            assert.ok(await auth.entrar(dados(1).email, 'Definitiva123'));
        });
        await t.test('duas trocas simultâneas com a mesma senha antiga não sobrescrevem uma à outra', async () => {
            const novas = ['ConcorrenteA123', 'ConcorrenteB123'];
            const resultados = await Promise.allSettled(novas.map(senha => auth.alterarSenha(id, atual.token, 'Definitiva123', senha)));
            assert.equal(resultados.filter(r => r.status === 'fulfilled').length, 1);
            assert.equal(resultados.find(r => r.status === 'rejected').reason.status, 400);
            const vencedor = resultados.findIndex(r => r.status === 'fulfilled');
            assert.ok(await auth.entrar(dados(1).email, novas[vencedor]));
            await assert.rejects(auth.entrar(dados(1).email, novas[1 - vencedor]), { status: 401 });
        });
        await t.test('falha na redefinição pela tela de Leitores preserva a conta e as sessões', async () => {
            const antes = await lerConta(id);
            const sessoes = await contarSessoes(id);
            await comFalha(async () => {
                await assert.rejects(auth.definirAcessoLeitor(leitor.id, 'Redefinida123', 1), /Falha de revogação simulada/);
            });
            assert.deepEqual(await lerConta(id), antes);
            assert.equal(await contarSessoes(id), sessoes);
        });
        await t.test('redefinição bem-sucedida exige troca e encerra todas as sessões', async () => {
            await assert.rejects(auth.definirAcessoLeitor(leitor.id, 'Negada123', 2), { status: 404 });
            await auth.definirAcessoLeitor(leitor.id, 'Redefinida123', 1);
            assert.equal(await contarSessoes(id), 0);
            assert.equal((await auth.entrar(dados(1).email, 'Redefinida123')).usuario.trocarSenha, true);
        });
        await t.test('falha ao criar acesso desfaz a conta nova, preservando o cadastro do leitor', async () => {
            const semConta = await leitores.salvar(dados(2));
            await comFalha(async () => {
                await assert.rejects(auth.definirAcessoLeitor(semConta.id, 'Inicial123', 1), /Falha de revogação simulada/);
            });
            assert.equal((await banco.query('SELECT id FROM usuarios WHERE leitor_id=$1', [semConta.id])).rowCount, 0);
            assert.ok(await leitores.buscar(semConta.id));
            await auth.definirAcessoLeitor(semConta.id, 'Inicial123', 1);
            assert.equal((await auth.entrar(dados(2).email, 'Inicial123')).usuario.trocarSenha, true);
        });
    } finally {
        if (banco) await banco.end();
        if (criado) await controle.query(`DROP SCHEMA "${schema}" CASCADE`);
        await controle.end();
    }
});
