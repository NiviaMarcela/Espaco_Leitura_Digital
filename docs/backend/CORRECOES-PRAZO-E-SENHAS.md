# Correções do prazo de empréstimo e das alterações de senha

Atualização de 06/12/2026, após a revisão dos requisitos e do código.

## Prazo contado a partir da retirada

O cálculo anterior usava a data da reserva como início dos 30 dias. Agora o empréstimo gerado por uma reserva vence 30 dias corridos após a confirmação da entrega física, no calendário de Fortaleza. Por exemplo: reserva em 01/12, retirada em 08/12 e vencimento em 07/01.

A reserva continua com prazo de retirada de 7 dias. Enquanto estiver pendente, `dataPrevistaDevolucao` é `null` e as telas exibem “30 dias após a retirada”. Depois da retirada, a API apresenta o vencimento gravado no empréstimo, inclusive se houver renovação posterior. Reservas canceladas sem empréstimo não recebem uma data fictícia de devolução.

A mudança vale para confirmações feitas com o código atualizado, inclusive reservas pendentes criadas antes dele. Empréstimos já registrados mantêm seus vencimentos. Não há atualização retroativa nem migração de banco nesta correção. Os limites de circulação, as regras de renovação, a expiração das reservas e as permissões permanecem vigentes.

- `backend/src/repositories/reservas.js`: retorna o prazo apenas quando existe empréstimo e calcula a devolução a partir da data da retirada.
- `frontend/shared/js/reservas.js`: informa o prazo nas listas pessoais e de gestão e na confirmação da retirada.
- `frontend/pages/biblioteca/biblioteca.js` e `frontend/pages/meusEmprestimos/meusEmprestimos.html`: orientações consistentes com o novo cálculo.

Os diagramas exportados para a apresentação anterior são registros daquela versão. A legenda antiga sobre “reserva + 30 dias” não representa a regra atual; use este guia e o guia de perfis para explicar o prazo vigente.

## Alterações de senha em uma transação

Antes, a troca da própria senha e a redefinição pela tela de Leitores gravavam a senha e só depois encerravam sessões, em comandos independentes. Uma falha no encerramento podia deixar a senha alterada, apesar da resposta de erro.

Agora as operações usam uma única conexão e uma transação PostgreSQL. A atualização da senha, a obrigação de troca e a exclusão das sessões são confirmadas juntas. Se uma etapa falhar antes da confirmação, `ROLLBACK` desfaz as alterações, e a conexão é liberada em `finally`.

Na troca da própria senha, `SELECT ... FOR UPDATE` bloqueia temporariamente a linha da conta antes de conferir a senha atual. Isso impede duas trocas com a mesma senha antiga de sobrescreverem uma à outra. A sessão usada para trocar a senha é mantida; as outras são encerradas. O bloqueio interno não altera a situação ativa/inativa da conta.

Na criação ou redefinição pela tela de Leitores, o cadastro do leitor é bloqueado primeiro, seguido da conta na gravação. O Centro, o status do leitor e a restrição que impede redefinir senhas da equipe por essa tela são preservados. A senha fica temporária e todas as sessões anteriores são encerradas. Se a criação de acesso falhar, o cadastro de leitor permanece, mas a nova conta não é gravada parcialmente.

As alterações estão em `backend/src/repositories/autenticacao.js`. As rotas e os formulários mantêm o mesmo contrato. A gestão de Usuários e o atendimento da fila de recuperação já utilizavam transações.

Uma resposta perdida por falha de rede depois do `COMMIT` ainda pode deixar o navegador sem confirmação, mesmo com a operação concluída. Por isso, a orientação existente de testar o login com a nova senha nessa situação continua válida.

## Validação

A suíte padrão (`node --test --test-reporter=spec`) terminou com **76 testes aprovados, nenhuma falha e 8 testes de integração ignorados** por dependerem da habilitação explícita do PostgreSQL. Os dois conjuntos de integração relacionados a esta correção foram habilitados e executados separadamente, conforme abaixo; as contagens se sobrepõem e não devem ser somadas.

Os testes direcionados foram executados com PostgreSQL em schemas temporários, sem modificar os cadastros reais: **36 testes aprovados, sem falhas nem testes ignorados**. Cobrem:

- reserva pendente sem vencimento de empréstimo e retirada no último dia concedendo os 30 dias completos;
- virada de ano e fevereiro bissexto;
- rollback da senha, da obrigação de troca e das sessões quando a revogação falha;
- troca bem-sucedida mantendo somente a sessão atual;
- duas trocas concorrentes com a mesma senha antiga, das quais somente uma é aceita;
- redefinição de acesso do leitor e rollback de uma conta nova;
- isolamento por Centro, perfis, limite de 10 exemplares e demais cenários da suíte de reservas.

As falhas são provocadas somente nos schemas temporários, por um gatilho de teste que recusa a exclusão de sessões. Após cada cenário o gatilho é removido; ao terminar, o schema de teste é excluído.

Arquivos de teste: `backend/test/reservas.test.js`, `backend/test/autenticacao.test.js`, `backend/test/autenticacao-transacoes.integration.test.js` e `backend/test/perfis-reservas.integration.test.js`.

Para repetir os testes direcionados, no diretório `backend`, com PostgreSQL de testes configurado em `.env`:

```powershell
$env:RUN_POSTGRES_TESTS='1'
node --env-file-if-exists=.env --test test/autenticacao.test.js test/reservas.test.js test/autenticacao-transacoes.integration.test.js test/perfis-reservas.integration.test.js
Remove-Item Env:RUN_POSTGRES_TESTS
```

Não foi realizada inspeção visual em navegador nesta alteração.
