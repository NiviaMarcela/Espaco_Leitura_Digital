# Bloqueio de acesso após cinco senhas incorretas

Implementação de 06/12/2026. Migração: `017_bloqueio_login.sql`.

## Regra para entrar no sistema

- São permitidos até quatro erros consecutivos. Na **quinta tentativa com senha incorreta**, a conta fica inativa e suas sessões abertas são encerradas.
- A contagem pertence à conta. Trocar de navegador, IP, servidor ou escrever o e-mail com maiúsculas não reinicia as tentativas.
- Um login correto antes de atingir o limite zera somente a contagem daquela conta. Entrar em outra conta não apaga os erros anteriores.
- O bloqueio fica salvo no PostgreSQL e não expira com o tempo nem com o reinício do servidor.
- Depois do bloqueio, até a senha correta é recusada. Redefinir a senha não reativa o acesso.
- A regra vale para Administrador, Coordenador, Educador, Outro e Leitor.
- Formulários inválidos e erros de conexão não são tratados como senha incorreta. E-mails inexistentes não geram nem inativam contas.

Na quinta falha e nas tentativas de entrar com uma conta inativa, a API retorna HTTP 403 e a tela exibe:

> Acesso bloqueado ou inativo, entre em contato com o coordenador do seu centro.

As quatro primeiras falhas retornam HTTP 401 com a mensagem genérica de credenciais inválidas. Não são informadas senhas nem dados cadastrais. Existe uma proteção adicional em memória para e-mails inexistentes: dez falhas por combinação de IP/e-mail em 15 minutos, com limite de entradas e limpeza das entradas expiradas. Esse controle não interfere no novo ciclo de cinco tentativas de uma conta reativada.

## Reativação em Usuários

O bloqueio automático aparece como **Bloqueado (5 tentativas)**. Uma conta inativada pela gestão aparece como **Inativo**. Após verificar a identidade e a situação da pessoa, o responsável usa **Ativar**.

Atualização visual de 07/12/2026: a coluna Situação usa tags arredondadas — vermelha para Bloqueado (5 tentativas), verde para Ativo e cinza para Inativo. O texto acompanha a cor para identificar cada situação.

| Responsável | Contas que pode reativar |
| --- | --- |
| Administrador | Todos os perfis, nos três Centros |
| Coordenador | Coordenador, Educador, Outro e Leitor do próprio Centro |
| Educador, Outro e Leitor | Nenhuma |

Correção de 07/12/2026: o coordenador pode **Editar**, **Ativar/Inativar** e **Redefinir senha** de leitores do próprio Centro na página Usuários, assim como faz com a equipe. Na edição, nome e e-mail são sincronizados entre a conta e o cadastro do leitor; o perfil e o vínculo pessoal são preservados. O coordenador não pode mudar o Centro do leitor nem gerenciar administradores ou contas de outros Centros, inclusive por chamadas diretas à API.

O formulário mostra o perfil Leitor durante a edição, mas não permite alterá-lo. Ao salvar ou cancelar, o cadastro de novos usuários volta às opções Coordenador, Educador e Outro. O cadastro de novos leitores continua na página Leitores. As alterações de conta encerram as sessões anteriores; redefinir senha exige troca da senha temporária no próximo acesso e não reativa automaticamente uma conta inativa.

Ativar zera o contador, remove a identificação do bloqueio e permite um novo ciclo de tentativas. Sessões antigas não são restauradas. Se a senha também foi esquecida, redefini-la é uma ação separada. O status do cadastro de leitor continua independente: um leitor com cadastro inativo também precisa ter esse cadastro ativado em Leitores para entrar.

## Se todos os administradores ficarem bloqueados

O bloqueio automático também pode atingir o último administrador. O coordenador não pode reativar administradores. Nesse caso, o responsável técnico autorizado pode usar o procedimento local de emergência:

```powershell
cd backend
npm run admin:recuperar
```

O comando pede o e-mail e uma nova senha temporária sem exibir a senha no terminal. Ele recupera administradores ativos ou bloqueados automaticamente pelas tentativas, encerra sessões, zera a contagem e exige troca da senha no próximo login. Recusa administradores inativados manualmente e não cria contas nem altera perfis. Não há rota pública para essa operação.

A proteção contra inativar manualmente a própria conta ou o último administrador ativo continua existindo; ela não constitui exceção à regra automática das cinco tentativas.

## Implementação e instalação

- `backend/database/017_bloqueio_login.sql`: adiciona `tentativas_login` e `bloqueado_login_em` à tabela `usuarios`, com restrições para manter bloqueio, contagem e situação consistentes. Contas existentes começam com zero tentativas, mantendo sua situação atual.
- `backend/src/repositories/autenticacao.js`: bloqueia temporariamente a linha da conta durante o login (`FOR UPDATE`), valida a senha, grava o erro ou cria a sessão na mesma transação. A quinta falha grava a inativação e encerra sessões atomicamente. A resposta de senha incorreta é enviada depois do commit, preservando a contagem.
- `backend/src/repositories/usuarios.js`: lista o motivo do bloqueio, aplica os limites do coordenador e limpa o bloqueio na ativação. A recuperação local do administrador usa a mesma transação de alteração e revogação de sessões.
- `backend/src/routes/auth.js`: mantém a proteção adicional para e-mails inexistentes separada por IP/e-mail. Um login bem-sucedido não apaga contadores de outras contas.
- `frontend/pages/login/`: informa a regra, exibe o erro recebido da API e impede envios duplicados enquanto uma tentativa está em andamento.
- `frontend/pages/usuarios/usuarios.js`: mostra o bloqueio e as ações autorizadas para cada conta.
- `backend/scripts/migrate.js` e `backend/scripts/recuperar-admin.js`: registram a migração e disponibilizam a recuperação de emergência.

A migração 017 foi aplicada no banco configurado neste ambiente. Para atualizar outro ambiente, execute `npm run db:migrate` no diretório `backend` antes de usar o novo código. Reinicie o backend caso esteja usando `npm start` e atualize as páginas abertas.

## Validação

Validação de 07/12/2026: a suíte completa com PostgreSQL passou com **133 testes, nenhuma falha e nenhum teste ignorado**. Inclui edição, inativação, ativação e redefinição de senha de leitores pelos coordenadores dos três Centros, sincronização dos dados de conta/leitor, revogação de sessões e recusa de alterações em administradores ou leitores de outro Centro. Também cobre a apresentação das ações e o formulário de edição do leitor no perfil de coordenador.

Os testes usam schemas temporários, sem bloquear contas reais. Cobrem os cinco perfis, quinta falha, persistência entre instâncias, normalização do e-mail, sucesso em outra conta, revogação de sessões, doze tentativas concorrentes, rollback quando a revogação falha, permissões entre Centros, reativações repetidas, contas inativas manualmente e recuperação local de administrador. A interface é exercitada com DOM simulado; não foi feita inspeção visual em navegador.

Para repetir os testes direcionados, no diretório `backend` com PostgreSQL de testes configurado:

```powershell
$env:RUN_POSTGRES_TESTS='1'
node --env-file-if-exists=.env --test test/login-bloqueio.integration.test.js test/login-ui.test.js test/usuarios-ui.test.js
Remove-Item Env:RUN_POSTGRES_TESTS
```
