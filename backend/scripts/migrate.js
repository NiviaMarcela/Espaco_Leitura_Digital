import { readFile } from "node:fs/promises";
import { criarBanco } from "../src/database.js";

const banco = criarBanco();
let conexao;
try {
    conexao = await banco.connect();
    await conexao.query("BEGIN");
    // Impede dois processos de aplicar a mesma migração simultaneamente.
    await conexao.query("SELECT pg_advisory_xact_lock(20261004)");
    await conexao.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
        nome text PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now()
    )`);
    let total = 0;
    for (const nome of ["001_acervo.sql", "002_leitores.sql", "003_baixa_exemplares.sql", "004_emprestimos.sql", "005_devolucoes.sql", "006_autenticacao.sql", "007_perfis_reservas.sql", "008_emprestimos_todos_perfis.sql", "009_perfil_professor.sql", "010_recuperacao_assistida.sql", "011_perfil_funcionario.sql", "012_aprovacao_emprestimos.sql", "013_livro_vivo.sql", "014_administradores_sem_limite.sql", "015_categorias_por_centro.sql", "016_livro_vivo_doacao.sql", "017_bloqueio_login.sql"]) {
        const aplicada = await conexao.query("SELECT nome FROM schema_migrations WHERE nome = $1", [nome]);
        if (aplicada.rowCount === 0) {
            const sql = await readFile(new URL(`../database/${nome}`, import.meta.url), "utf8");
            await conexao.query(sql);
            await conexao.query("INSERT INTO schema_migrations(nome) VALUES ($1)", [nome]);
            total++;
        }
    }
    await conexao.query("COMMIT");
    console.log(total ? `${total} migração(ões) aplicada(s) com sucesso.` : "Banco já atualizado.");
} catch (erro) {
    if (conexao) await conexao.query("ROLLBACK").catch(() => {});
    console.error("Migração não aplicada. Verifique o banco e backend/.env. Código:", erro.code || "SEM_CODIGO");
    process.exitCode = 1;
} finally {
    conexao?.release();
    await banco.end();
}
