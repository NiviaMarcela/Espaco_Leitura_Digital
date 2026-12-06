# Educador e menu Usuários na Biblioteca

Atualização de 06/12/2026.

## Nome do perfil

O perfil antes apresentado como **Professor** passa a aparecer como **Educador** na identificação da pessoa autenticada, na seleção de perfil ao cadastrar contas, na tabela de usuários e na fila de recuperação de acesso. A orientação de erro do cadastro de equipe também utiliza o novo nome.

O identificador interno continua `professor`, preservando as contas existentes, sessões e regras de autorização. Não é necessário executar migração, alterar senhas ou recriar contas. Educador mantém os mesmos acessos do antigo perfil: Biblioteca, Acervo/Categorias, Leitores, Reservas, Empréstimos, Devoluções e Relatórios, somente do seu Centro. Não ganha Dashboard, Livro Vivo ou gestão de Usuários.

Esta alteração se refere ao **perfil de acesso**. O campo **tipo de leitor** é uma classificação independente e não teve seus valores alterados nesta atualização.

## Navegação

O link **Usuários** foi acrescentado aos menus de computador e celular de **Biblioteca** e de seu submenu **Minhas reservas e empréstimos**. Na Biblioteca, ele fica entre Devoluções e Relatórios.

O link utiliza `data-usuarios-only`, já tratado pelo controle compartilhado de interface: aparece apenas para administrador e coordenador. Inclui o contador de pedidos de recuperação de senha usado nas outras telas.

A rota `/usuarios.html` e as APIs de usuários continuam verificando autorização no servidor. O administrador mantém a gestão geral; o coordenador administra os perfis permitidos apenas do próprio Centro.

## Arquivos responsáveis

- `frontend/shared/js/auth-ui.js`: exibe Educador na identificação da sessão e mantém a visibilidade dos menus por perfil.
- `frontend/pages/usuarios/usuarios.html` e `usuarios.js`: seleção de perfil, listagem e fila de recuperação.
- `frontend/pages/biblioteca/biblioteca.html` e `frontend/pages/meusEmprestimos/meusEmprestimos.html`: links de Usuários nos dois formatos de menu.
- `backend/src/repositories/usuarios.js`: terminologia da mensagem de validação do cadastro de equipe.

Os testes de interface existentes foram ampliados para conferir o nome Educador, os links nos dois menus e a visibilidade para os cinco perfis. Eles usam interface simulada e inspeção dos HTMLs; não substituem a conferência visual em navegador.

Validação em 06/12/2026: `node --test --test-reporter=spec`, executado no backend, terminou com 72 verificações aprovadas, nenhuma falha e sete testes de integração com PostgreSQL não habilitados. A suíte também conferiu as rotas e os controles de acesso existentes.
