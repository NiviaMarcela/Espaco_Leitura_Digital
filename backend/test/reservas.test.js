import test from 'node:test';
import assert from 'node:assert/strict';
import { criarRepositorioReservas } from '../src/repositories/reservas.js';

test('retirada concede 30 dias completos mesmo quando a reserva foi feita dias antes', async () => {
    for (const [dataReserva, retirada, vencimento] of [
        ['2026-12-01', '2026-12-08', '2027-01-07'],
        ['2024-02-22', '2024-02-29', '2024-03-30']
    ]) {
        let emprestimo;
        const reserva = { id: 1, leitorId: 2, exemplarId: 3, dataReserva, status: 'Pendente', dataPrevistaDevolucao: null };
        const conexao = {
            async query(sql, valores = []) {
                if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(sql)) return { rows: [] };
                if (sql.includes('FROM reservas r JOIN leitores l')) return { rows: [{ ...reserva }] };
                if (sql.includes('FROM leitores WHERE')) return { rows: [{ status: 'Ativo', centro_id: 1 }] };
                if (sql.includes('FROM exemplares WHERE')) return { rows: [{ status: 'Reservado', centro_id: 1 }] };
                if (sql.includes('FROM reservas WHERE')) return { rows: [{ status: 'Pendente', expirada: false }] };
                if (sql.includes('INSERT INTO emprestimos')) {
                    emprestimo = valores;
                    return { rows: [{ id: 4 }] };
                }
                if (sql.startsWith('UPDATE reservas')) {
                    Object.assign(reserva, { status: 'Retirada', emprestimoId: 4,
                        dataEmprestimo: emprestimo[2], dataPrevistaDevolucao: emprestimo[3] });
                    return { rows: [] };
                }
                if (sql.startsWith('UPDATE exemplares')) return { rows: [] };
                throw new Error(`Consulta inesperada: ${sql}`);
            },
            release() {}
        };
        const repo = criarRepositorioReservas({ connect: async () => conexao },
            { id: 5, perfil: 'coordenador', centroId: 1 }, () => retirada);
        const resultado = await repo.retirar(1);
        assert.equal(resultado.dataEmprestimo, retirada);
        assert.equal(resultado.dataPrevistaDevolucao, vencimento);
        assert.deepEqual(emprestimo, [2, 3, retirada, vencimento, 5]);
    }
});
