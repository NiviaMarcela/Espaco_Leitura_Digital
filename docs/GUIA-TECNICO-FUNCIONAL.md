# Espaço de Leitura Digital — guia técnico e funcional

Análise do código em **01/12/2026**, na branch `refactor/estrutura-projeto`, revisão `8b7a926`. Este documento descreve a implementação encontrada, incluindo diferenças em relação a requisitos anteriores. A presença de uma migração no repositório não comprova que ela já foi aplicada em todo ambiente.

Materiais complementares: [mapa de todos os arquivos](MAPA-ARQUIVOS.md) e [roteiro para a apresentação](ROTEIRO-APRESENTACAO.md).

## 1. Qual problema o sistema resolve?

O Instituto Janela para o Mundo possui bibliotecas em três Centros de Educação: Maranhão, Piauí e Bahia. O sistema centraliza o cadastro do acervo, o atendimento aos leitores, a circulação dos exemplares e as doações do projeto Livro Vivo. O acesso é separado por perfil e Centro.

Apesar do nome “Leitura Digital”, o código gerencia principalmente **livros físicos**. A Biblioteca apresenta um catálogo e permite reservar exemplares; não há um leitor de livros digitais ou armazenamento de PDFs das obras.

São três partes integradas:

- **Frontend:** páginas, formulários, tabelas e interações exibidas no navegador.
- **Backend/API:** recebe os pedidos, identifica a pessoa, verifica permissões, aplica regras e acessa o banco.
- **Banco de dados:** mantém os cadastros, sessões e históricos no PostgreSQL.

## 2. Tecnologias: o que cada uma faz

| Tecnologia | O que é | Papel neste projeto |
| --- | --- | --- |
| HTML | Linguagem de marcação | Estrutura títulos, formulários, tabelas, menus e modais. |
| CSS | Linguagem de estilos | Define cores, espaçamento, responsividade e apresentação para impressão. |
| JavaScript | Linguagem de programação | Trata cliques, filtros, validações, requisições e atualização das telas; também implementa o servidor. |
| Bootstrap 5.3.8 | Framework de interface | Fornece grade responsiva, botões, tabelas, badges, modais, carrossel e menu móvel. Carregado por CDN nos HTMLs. |
| Bootstrap Icons 1.11.3 | Biblioteca de ícones | Fornece os ícones visuais utilizados nos menus e ações. |
| Node.js | Ambiente de execução de JavaScript | Executa o backend fora do navegador. O pacote do backend declara Node `>=22.9.0`. |
| Express 5 | Framework web para Node.js | Organiza as rotas HTTP, os middlewares, as respostas JSON e o envio dos arquivos do frontend. A dependência declarada é `^5.3.0`. |
| PostgreSQL | Banco de dados relacional | Armazena os dados e aplica relacionamentos, restrições, transações e bloqueios de concorrência. |
| `pg` | Driver de acesso ao PostgreSQL | Permite ao Node executar SQL parametrizado e reutilizar conexões. O backend declara `^8.16.0`; o lockfile registra as versões resolvidas. |
| `fetch` | API nativa do navegador | Envia as requisições HTTP das telas para o servidor. |
| `node:crypto` | Módulo nativo do Node | Calcula hashes de senha com scrypt, gera tokens aleatórios e compara hashes. |
| `node:test` e `node:assert` | Recursos de testes do Node | Executam os testes automatizados e verificam resultados. |
| npm | Gerenciador de pacotes e comandos | Instala as dependências e executa os scripts definidos no `package.json`. |

**API e framework são conceitos diferentes.** API é a interface de comunicação: neste caso, endereços HTTP que recebem e devolvem dados. Express é a ferramenta usada para implementar essa API. Node é o ambiente que executa Express. PostgreSQL guarda os dados.

O frontend usa JavaScript diretamente, sem React, Angular ou Vue. Existe Bootstrap, portanto a frase mais precisa é “sem framework de aplicação JavaScript no frontend”. Next.js é mencionado como possibilidade futura na descrição do pacote, mas não está implementado. Não há ORM: os repositórios contêm SQL escrito diretamente.

## 3. Arquitetura e caminho de uma requisição

```mermaid
flowchart LR
    A[Pessoa usa a página HTML] --> B[JavaScript chama fetch]
    B -->|HTTP e JSON| C[Express: app e rota]
    C --> D[Middleware: sessão e permissão]
    D --> E[Validação dos dados]
    E --> F[Repositório: regras e SQL]
    F --> G[Driver pg e PostgreSQL]
    G -->|Resultado| F
    F -->|Resposta JSON| B
    B --> H[Tabela ou mensagem atualizada]
```

Esse é um **monólito organizado em camadas**: um servidor Express entrega as páginas e a API. A separação em pastas não cria servidores independentes nem microserviços.

| Camada | Responsabilidade | Exemplo |
| --- | --- | --- |
| Página HTML | Define os elementos que a pessoa usa. | `frontend/pages/biblioteca/biblioteca.html` |
| JavaScript da página | Lê o formulário, chama a API e atualiza o DOM. | `frontend/pages/biblioteca/biblioteca.js` |
| Entrada do servidor | Abre a porta e gerencia o ciclo de execução. | `backend/src/server.js` |
| Composição da aplicação | Registra rotas, arquivos estáticos e tratamento de erros. | `backend/src/app.js` |
| Middleware | Confere sessão, perfil, senha temporária e Centro. | `backend/src/middlewares/sessao.js` |
| Rota | Liga método/endereço ao processamento e à resposta HTTP. | `backend/src/routes/reservas.js` |
| Validação | Rejeita dados inválidos antes da operação. | `backend/src/validacao/emprestimos.js` |
| Repositório | Executa regras, consultas e gravações no banco. | `backend/src/repositories/reservas.js` |
| Migração | Cria ou modifica a estrutura persistente do banco. | `backend/database/007_perfis_reservas.sql` |

Não existem pastas separadas de controllers e services nesta versão: as rotas fazem a coordenação HTTP e os repositórios concentram persistência e parte relevante das regras. Algumas validações específicas, como as de Livro Vivo, estão no próprio repositório.

### Exemplo concreto: reservar um exemplar

1. A Biblioteca carrega os livros por `GET /api/biblioteca`.
2. Ao confirmar uma reserva, o JavaScript envia `POST /api/reservas` com um corpo como `{"exemplarId": 123}`. O número é ilustrativo; deve corresponder a um exemplar real disponível.
3. O middleware identifica a conta pelo cookie da sessão. O backend usa o `leitorId` da sessão, sem confiar em um leitor informado pelo navegador.
4. O repositório verifica vínculo pessoal, leitor ativo, Centro, disponibilidade e limite de circulação.
5. Dentro de uma transação, cria a reserva e muda o exemplar para `Reservado`.
6. O servidor responde com status `201` e os dados da reserva. A tela apresenta a confirmação.

Se duas pessoas tentarem reservar a mesma cópia, os bloqueios e as restrições do banco coordenam a disputa. Uma operação conflitante recebe erro; não deve resultar em duas reservas pendentes do mesmo exemplar.

### Caminho do arquivo não é o endereço da página

O arquivo `frontend/pages/dashboard/dashboard.html` continua sendo servido em `/dashboard.html`. Esse mapeamento é feito em `app.js`. CSS e JavaScript são publicados por `/css`, `/js`, `/assets` e `/pages`.

O servidor inicia em `127.0.0.1`, na porta `3001` por padrão. Para executar o sistema, use o endereço do Express; abrir o HTML como arquivo ou usar apenas Live Server não executa a API nem estabelece esse mesmo fluxo.

## 4. Perfis e permissões atuais

| Recurso | Administrador | Coordenador | Professor | Outro | Leitor |
| --- | --- | --- | --- | --- | --- |
| Biblioteca e reserva pessoal | Três Centros | Próprio Centro | Próprio Centro | Próprio Centro | Próprio Centro |
| Minhas reservas e empréstimos | Próprios registros | Próprios registros | Próprios registros | Próprios registros | Próprios registros |
| Dashboard | Todos os Centros | Próprio Centro | Não | Não | Não |
| Acervo e Categorias | Todos os Centros | Próprio Centro | Próprio Centro | Próprio Centro | Não |
| Leitores | Todos os Centros | Próprio Centro | Próprio Centro | Próprio Centro | Não |
| Reservas administrativas | Todos os Centros | Próprio Centro | Próprio Centro | Próprio Centro | Não |
| Empréstimos, renovações e devoluções | Todos os Centros | Próprio Centro | Próprio Centro | Próprio Centro | Não |
| Livro Vivo | Todos os Centros | Próprio Centro | Não | Não | Não |
| Usuários | Gestão geral | Equipe permitida do próprio Centro | Não | Não | Não |
| Fila de recuperação de acesso | Todos os Centros | Próprio Centro, excluindo administradores | Não | Não | Não |
| Relatórios de empréstimos | Todos os Centros | Próprio Centro | Próprio Centro | Próprio Centro | Não |

Detalhes que fazem diferença:

- Não há limite de quantidade de administradores. A migração 014 removeu o antigo controle de vagas.
- O coordenador pode cadastrar, editar, ativar/inativar e redefinir senhas de **coordenadores, professores e Outro** do seu Centro. Não administra contas de administrador.
- O cadastro e acesso dos leitores também podem ser tratados na tela Leitores pela equipe de gestão. Esse caminho não permite redefinir a senha de contas da equipe.
- No banco e no código, o perfil exibido como **Outro** ainda usa o valor `funcionario`. Isso mantém a compatibilidade dos registros existentes.
- A edição de um usuário mantém seu perfil e seu vínculo pessoal; não é uma operação de promoção de perfil.
- Na inativação manual, não é permitido inativar a própria conta nem deixar o sistema sem um administrador ativo. O bloqueio automático por cinco senhas incorretas vale para todos os perfis, inclusive administradores; existe recuperação técnica local para administradores bloqueados.
- Todos os perfis podem reservar para si. A equipe completa seu cadastro pessoal na Biblioteca quando ainda não possui um vínculo com `leitores`.
- A reserva pessoal do administrador pode usar os três Centros. O cadastro de empréstimo direto, em contrapartida, exige que leitor e exemplar tenham o mesmo Centro.

**Tipo de leitor e perfil de acesso são campos diferentes.** “Aluno” e “Comunidade” classificam a pessoa no cadastro público; ambos criam uma conta com perfil `leitor`. Um tipo “Professor” no cadastro de leitores não concede automaticamente o perfil administrativo `professor`.

## 5. Funcionalidades por tela

### Página inicial

Mostra o catálogo público de todos os Centros, com detalhes de livros e agrupamento por categorias. O frontend usa `/api/catalogo-publico`, seleciona até 12 registros recentes para os destaques e permite abrir listas por categoria. O catálogo público contém descrições das obras, sem lista de exemplares ou dados pessoais dos leitores.

O cadastro público aceita os tipos **Aluno** e **Comunidade**, Centro, data de nascimento, contato, e-mail e senha. A senha deve ter de 8 a 128 caracteres. O cadastro cria leitor e conta em uma transação; uma falha no acesso desfaz também o cadastro do leitor.

O catálogo público não filtra apenas obras disponíveis. Por isso, aparecer na página inicial não garante que exista uma cópia livre para reservar.

### Login, alteração e recuperação de senha

O login valida e-mail/senha, cria a sessão e direciona administrador/coordenador ao Dashboard; professor, Outro e leitor vão à Biblioteca. Contas com senha temporária precisam alterá-la antes de usar as áreas protegidas.

“Esqueceu a senha?” abre uma solicitação para atendimento humano. **Não há envio automático de e-mail.** A resposta pública não informa se a conta existe. Administrador ou coordenador autorizado confere a identidade presencialmente ou por contato conhecido, define uma senha temporária e conclui o pedido. Também pode encerrar um pedido sem redefinir senha.

Redefinir a senha encerra as sessões anteriores. O próximo acesso exige a troca da senha temporária. A confirmação da identidade é uma responsabilidade da equipe; o sistema registra a ação, mas não faz verificação biométrica ou documental automática.

### Dashboard

Apresenta quantidade de registros de livros, exemplares disponíveis, leitores ativos, empréstimos abertos, atrasados e os cinco empréstimos mais recentes. O administrador vê o conjunto dos Centros; o coordenador recebe dados filtrados pelo Centro da sessão.

“Total de livros” é contagem de registros de obras, não quantidade de cópias físicas nem de títulos únicos em todo o Instituto. Uma mesma obra cadastrada em Centros diferentes pode ter registros distintos.

### Biblioteca e histórico pessoal

A Biblioteca consulta o acervo permitido, oferece busca, filtros de categoria/faixa etária/disponibilidade, ordenação, detalhes e reserva de cópia disponível. O submenu **Minhas reservas e empréstimos** exibe as reservas pessoais, permite cancelar as pendentes e apresenta o histórico de empréstimos da própria pessoa.

O menu **Reservas** da gestão é diferente: lista pendências do Centro e oferece confirmação de retirada e cancelamento administrativo.

### Acervo e Categorias

O Acervo cadastra/edita a descrição da obra e adiciona cópias físicas. Os dados incluem título, autor, ISBN, editora, ano, categoria, faixa etária, sinopse e URL da capa. Exemplares possuem código próprio, Centro, localização e situação.

Categorias têm cadastro próprio por Centro, com criação, edição e exclusão. Renomear atualiza os livros vinculados daquele Centro; excluir uma categoria em uso é bloqueado. O submenu Categorias aparece no contexto de Acervo/Categorias.

A baixa de exemplar registra motivo, observação e data, preservando o histórico. Não se dá baixa em exemplar ainda reservado ou emprestado. As capas continuam sendo carregadas de **URLs HTTP/HTTPS**: o upload e armazenamento local das capas ainda não estão implementados.

### Leitores

Cadastra e edita nome, tipo, nascimento, contato, Centro, matrícula/código, turma e situação. A idade é calculada a partir do nascimento, em vez de ser armazenada como um número que fica desatualizado.

É possível criar acesso com senha inicial e configurar/redefinir acesso de leitor. Cadastros pessoais vinculados a contas da equipe não podem ser alterados por esse caminho. A mudança de Centro é bloqueada enquanto houver reservas pendentes ou empréstimos abertos.

### Reservas, empréstimos e devoluções

Uma reserva deixa a cópia indisponível para outras pessoas. A equipe confirma a retirada pela página Reservas, transformando a reserva em empréstimo e registrando quem aprovou. Também existe empréstimo direto pela gestão.

Empréstimos permite consulta, cadastro direto, detalhes e renovação. A devolução é registrada na página Devoluções, onde a equipe confere a condição do exemplar. Em bom estado, a cópia volta a `Disponível`; com dano, fica `Danificado`. Há registro de dias de atraso, condição e observação. Não foi implementado cálculo/cobrança de multa.

As situações recebem etiquetas coloridas. Devoluções também sinaliza empréstimos que vencem nos próximos sete dias.

### Livro Vivo

Administrador ou coordenador seleciona exemplares disponíveis de **um Centro por transferência**, informa a localidade e confirma a doação. O sistema calcula a quantidade pelos exemplares selecionados e registra como autorizador o usuário autenticado; não é um nome livre digitado no formulário.

A transferência registra o histórico e dá baixa automaticamente com o motivo `doação livro vivo`. A modalidade atual é única: **Doação**. Pode haver retorno parcial ou total: cada exemplar recebido volta a ficar disponível, com registro de data e responsável pelo recebimento.

O histórico destaca localidade, quantidade enviada, quantidade retornada e saldo no destino. Os totais acompanham os filtros. Uma mesma cópia pode participar de transferências diferentes depois de retornar; o total enviado conta movimentações, não necessariamente exemplares únicos.

### Usuários e relatórios

Usuários reúne criação de contas, edição, situação ativa/inativa, redefinição de senha e atendimento da fila de recuperação, respeitando o perfil e o Centro.

Correção de 07/12/2026: o coordenador pode editar, ativar/inativar e redefinir a senha de leitores do próprio Centro nessa página, além das contas da equipe. A edição sincroniza nome e e-mail com o cadastro do leitor e preserva o perfil, o vínculo e o Centro. Contas de administradores e de outros Centros continuam fora de seu alcance.

Atualização de 06/12/2026: na quinta senha incorreta consecutiva, a conta fica inativa e as sessões são encerradas. O contador é persistido no banco. A gestão usa **Ativar** para zerar a contagem e liberar o acesso; coordenadores podem reativar equipe e leitores do próprio Centro, sem acesso a administradores. Veja [Bloqueio de login](backend/BLOQUEIO-LOGIN.md).

Relatórios consulta os empréstimos, filtra pessoa/período/situação e destaca “Em aberto”, “Devolvido” e “Inadimplente”. Neste contexto, “Inadimplente” é o rótulo visual de empréstimo atrasado, sem significar dívida financeira calculada.

Os botões de relatório/gerar PDF utilizam `window.print()`: abrem a impressão do navegador, onde pode existir a opção de salvar em PDF. Não há serviço de geração de PDF no backend.

## 6. Regras de circulação que devem ser explicadas corretamente

| Regra | Implementação atual |
| --- | --- |
| Limite pessoal | Até 10 exemplares somando reservas `Pendente` e empréstimos sem devolução. |
| Disponibilidade | A cópia precisa estar disponível; empréstimos, reservas e doações atualizam a situação do exemplar. |
| Retirada de reserva | Até a data da reserva + 7 dias, inclusive. Após essa data, a reserva é cancelada automaticamente e a cópia é liberada. |
| Prazo após reserva | A devolução é prevista para **data da confirmação da retirada + 30 dias**. Reservas pendentes não têm vencimento de empréstimo definido. |
| Empréstimo direto | Devolução prevista para data de criação do empréstimo + 30 dias. |
| Renovação | Nova previsão = dia da renovação + 30 dias; rejeita renovação que não estenda o prazo atual. Preserva o histórico de renovações. |
| Atraso | Empréstimo aberto com previsão de devolução anterior ao dia atual. |
| Conta de circulação | Leitor precisa estar ativo para reservar, retirar e renovar. Leitor inativo ainda pode devolver. |
| Concorrência | Transações, bloqueios de linhas e restrições únicas evitam conflitos nas operações implementadas. |
| Atualização concorrente | Renovação/devolução usam o campo `versao`; uma tela desatualizada recebe conflito e precisa recarregar. |

**Atualização de 06/12/2026:** o prazo foi alinhado ao requisito de 30 dias completos a partir da confirmação da retirada. Backend, mensagens e testes foram ajustados; empréstimos já gravados mantêm suas datas. A mesma atualização tornou atômicas a troca da própria senha e a criação/redefinição de acesso por Leitores. Veja [o registro das correções e da validação](backend/CORRECOES-PRAZO-E-SENHAS.md).

Exemplo ilustrativo: reserva em **01/12/2026**, retirada em **05/12/2026**, devolução prevista em **31/12/2026** na implementação atual. Se o prazo começasse na retirada, seria **04/01/2027**.

A expiração é consultada em operações de circulação e por uma tarefa do servidor a cada 60 segundos quando o banco está configurado. Essa tarefa depende de o servidor estar em execução.

## 7. Banco de dados e relacionamentos

| Tabela | Finalidade |
| --- | --- |
| `centros` | Identifica Maranhão, Piauí e Bahia. |
| `livros` | Descrição bibliográfica vinculada ao Centro. |
| `categorias` | Nomes de categorias de cada Centro. |
| `exemplares` | Cópias físicas, códigos, localização, situação e baixa. |
| `leitores` | Cadastro das pessoas que participam da circulação. |
| `usuarios` | Contas, perfil, senha em hash, situação e vínculo pessoal opcional/obrigatório conforme perfil. |
| `sessoes` | Hash dos tokens de acesso e expiração. |
| `reservas` | Reservas de exemplares, situação e empréstimo gerado pela retirada. |
| `emprestimos` | Retirada, previsão, devolução, versão e aprovador. |
| `renovacoes_emprestimo` | Histórico de mudanças do prazo. |
| `devolucoes` | Condição recebida, observação e dias de atraso. |
| `recuperacoes_acesso` | Solicitações e atendimento de recuperação de conta. |
| `livro_vivo_transferencias` | Destino, Centro, modalidade, data e autorizador da doação. |
| `livro_vivo_itens` | Exemplares transferidos e dados de eventual retorno. |
| `schema_migrations` | Controle das migrações já aplicadas; criada pelo script de migração. |

Uma obra possui vários exemplares. Reservas, empréstimos e doações referenciam **exemplares**, porque duas cópias do mesmo título podem estar em situações diferentes. Um usuário da equipe pode também ter vínculo com um leitor, mantendo o mesmo login e seu perfil administrativo.

A ligação entre livro e categoria usa a chave composta **`(centro_id, categoria)` → `categorias(centro_id, nome)`**. Não existe `categoria_id` em `livros` nesta versão. A migração 015 separa antigas descrições compartilhadas entre Centros e preserva os IDs dos exemplares e seus históricos.

As migrações são evolução histórica, não regras independentes: a 006 limitava administrador e migrações posteriores mudaram isso; a 013 introduziu duas modalidades no Livro Vivo e a 016 unificou em Doação. Para conhecer o estado atual, é necessário considerar a sequência completa.

## 8. Catálogo da API

Foram identificadas **54 rotas da API**, considerando cada combinação de método e caminho. Todos os caminhos abaixo são relativos ao mesmo servidor. `:id` representa um identificador inteiro positivo.

**Acessos usados na tabela:** público = sem login; conta = todos os cinco perfis; gestão = administrador, coordenador, professor e Outro; responsável = administrador e coordenador. As permissões de Centro e de propriedade continuam valendo em todas as operações protegidas. Senha temporária restringe operações até ser alterada.

### Público, autenticação e recuperação

| Método | Caminho | Acesso | Finalidade |
| --- | --- | --- | --- |
| GET | `/api/health` | Público | Verificar se a API responde, sem consultar o banco. |
| GET | `/api/health/db` | Público | Verificar conexão com o PostgreSQL. |
| GET | `/api/centros` | Público/escopo da sessão | Listar todos para visitante/admin; próprio Centro para demais contas autenticadas. |
| GET | `/api/destaques` | Público | Até 12 descrições recentes de obras. |
| GET | `/api/catalogo-publico` | Público | Catálogo descritivo usado pela página inicial. |
| POST | `/api/cadastro-leitor` | Público | Criar leitor e conta pessoal. |
| POST | `/api/auth/login` | Público | Validar credenciais e emitir cookie de sessão. |
| POST | `/api/auth/logout` | Token atual, se houver | Revogar a sessão e limpar cookie. |
| GET | `/api/auth/me` | Sessão válida | Consultar a própria identidade, inclusive necessidade de trocar senha. |
| POST | `/api/auth/change-password` | Conta | Conferir senha atual e definir nova senha. |
| POST | `/api/auth/recuperacao` | Público | Solicitar atendimento sem revelar existência da conta. |
| GET | `/api/recuperacoes` | Responsável | Listar solicitações pendentes permitidas. |
| GET | `/api/recuperacoes/contagem` | Responsável | Contar pendências para o menu. |
| POST | `/api/recuperacoes/:id/concluir` | Responsável | Atender com confirmação de identidade ou encerrar. |

### Catálogo, categorias e leitores

| Método | Caminho | Acesso | Finalidade |
| --- | --- | --- | --- |
| GET | `/api/biblioteca` | Conta | Catálogo com exemplares do escopo permitido, sem metadados internos de baixa. |
| GET | `/api/categorias` | Gestão | Listar categorias e quantidade de livros vinculados. |
| POST | `/api/categorias` | Gestão | Criar categoria no Centro permitido. |
| PUT | `/api/categorias/:id` | Gestão | Renomear categoria. |
| DELETE | `/api/categorias/:id` | Gestão | Excluir categoria sem livros vinculados. |
| GET | `/api/livros` | Gestão | Listar o acervo administrativo. |
| GET | `/api/livros/:id` | Gestão | Consultar uma obra e exemplares. |
| POST | `/api/livros` | Gestão | Criar obra com os exemplares iniciais. |
| PUT | `/api/livros/:id` | Gestão | Editar descrição da obra. |
| POST | `/api/livros/:id/exemplares` | Gestão | Adicionar cópias; separar descrição por Centro quando necessário. |
| POST | `/api/exemplares/:id/baixa` | Gestão | Registrar baixa de uma cópia. |
| GET | `/api/leitores` | Gestão | Listar leitores. |
| GET | `/api/leitores/:id` | Gestão | Consultar um leitor. |
| POST | `/api/leitores` | Gestão | Criar leitor e, opcionalmente, acesso inicial. |
| PUT | `/api/leitores/:id` | Gestão | Editar cadastro permitido. |
| POST | `/api/leitores/:id/acesso` | Gestão | Configurar/redefinir senha de conta de leitor. |

### Circulação, Dashboard e relatórios

| Método | Caminho | Acesso | Finalidade |
| --- | --- | --- | --- |
| GET | `/api/dashboard` | Responsável | Indicadores e empréstimos recentes. |
| POST | `/api/meu-cadastro-emprestimos` | Gestão | Vincular cadastro pessoal à conta da equipe. |
| GET | `/api/meus-emprestimos` | Conta | Histórico pessoal de empréstimos. |
| GET | `/api/minhas-reservas` | Conta | Histórico pessoal de reservas. |
| GET | `/api/reservas` | Gestão | Reservas pendentes do escopo administrativo. |
| POST | `/api/reservas` | Conta | Reservar para a própria pessoa. |
| POST | `/api/reservas/:id/cancelar` | Conta | Cancelar; leitor somente a própria reserva, equipe no escopo permitido. |
| POST | `/api/reservas/:id/retirar` | Gestão | Confirmar retirada e criar empréstimo. |
| GET | `/api/emprestimos/opcoes` | Gestão | Leitores ativos, cópias disponíveis e parâmetros para cadastro direto. |
| GET | `/api/emprestimos` | Gestão | Listar empréstimos. |
| GET | `/api/emprestimos/:id` | Gestão | Detalhar empréstimo, renovações e devolução. |
| POST | `/api/emprestimos` | Gestão | Registrar empréstimo direto. |
| POST | `/api/emprestimos/:id/renovacoes` | Gestão | Renovar prazo com controle de versão. |
| POST | `/api/emprestimos/:id/devolucao` | Gestão | Registrar recebimento e condição da cópia. |
| GET | `/api/relatorios/emprestimos` | Gestão | Dados para os filtros e impressão do relatório. |

### Contas e Livro Vivo

| Método | Caminho | Acesso | Finalidade |
| --- | --- | --- | --- |
| GET | `/api/usuarios` | Responsável | Listar contas permitidas. |
| POST | `/api/usuarios` | Responsável | Criar conta com perfil permitido e senha temporária. |
| PUT | `/api/usuarios/:id` | Responsável | Editar dados mantendo perfil e vínculo pessoal. |
| PATCH | `/api/usuarios/:id/status` | Responsável | Ativar/inativar conta. |
| POST | `/api/usuarios/:id/senha` | Responsável | Redefinir senha temporária e revogar sessões. |
| GET | `/api/livro-vivo/disponiveis` | Responsável | Cópias elegíveis para doação. |
| GET | `/api/livro-vivo` | Responsável | Histórico com itens e retornos. |
| POST | `/api/livro-vivo` | Responsável | Transferir exemplares e registrar baixa. |
| POST | `/api/livro-vivo/:id/retorno` | Responsável | Registrar retorno dos exemplares recebidos. |

### Como interpretar métodos e respostas

`GET` consulta; `POST` cria registros ou executa ações; `PUT` edita os dados definidos pela operação; `PATCH` modifica parcialmente uma informação; `DELETE` exclui. O sistema usa recursos e ações HTTP em estilo REST, com respostas JSON; não é GraphQL.

As gravações exigem `Content-Type: application/json`, inclusive ações sem campos, como logout. O cookie acompanha as chamadas feitas pelo navegador no mesmo endereço.

| Status | Significado no sistema |
| --- | --- |
| 200 | Consulta ou ação concluída com resposta. |
| 201 | Registro criado. |
| 202 | Solicitação de recuperação recebida com mensagem genérica. |
| 204 | Operação concluída sem corpo, como logout. |
| 400 | Dados ou identificador inválidos. |
| 401 | Sessão ausente/inválida ou credenciais incorretas. |
| 403 | Operação/perfil/Centro não permitido, ou troca de senha obrigatória. |
| 404 | Recurso ausente ou não visível no escopo permitido. |
| 409 | Conflito: exemplar ocupado, limite atingido, categoria em uso ou versão antiga. |
| 413 / 415 | Corpo excede o limite / formato enviado não é JSON. |
| 429 | Limite de tentativas ou solicitações atingido. |
| 500 / 503 | Falha interna / indisponibilidade do banco. |

Erros de negócio normalmente retornam `{"erro":"mensagem"}`. Os campos SQL em `snake_case` são frequentemente convertidos para `camelCase` na resposta, por exemplo `centro_id` → `centroId`.

## 9. Segurança e consistência implementadas

- Senhas são armazenadas como **hash com scrypt e salt aleatório**, não em texto puro. Hash não é uma senha reversivelmente criptografada.
- O navegador recebe token aleatório em cookie `HttpOnly`, `SameSite=Lax`, com duração de oito horas; o banco guarda o hash do token. Em produção o cookie recebe `Secure`.
- O backend verifica sessão, perfil e Centro. Ocultar um menu no frontend melhora a interface, mas não substitui autorização na API.
- Consultas SQL passam os valores separadamente, por parâmetros como `$1` e `$2`.
- Reservas, empréstimos, doações e outras gravações relacionadas usam transações: uma falha pode desfazer o conjunto, evitando gravações parciais.
- Há validação de dados, limites de tamanho, controle de tentativas em operações públicas e conferência de `Origin` quando esse cabeçalho é enviado em gravações.
- Os erros enviados ao navegador não expõem senha de conexão ou comandos SQL internos.

Esses mecanismos foram identificados no código; não representam uma certificação ou auditoria completa de segurança.

## 10. Execução e verificação desta análise

Os comandos de aplicação ficam no `backend/package.json` e devem ser usados a partir de `backend`:

| Comando | Finalidade |
| --- | --- |
| `npm install` | Instalar dependências. |
| `npm run db:migrate` | Aplicar a sequência de migrações pendentes no banco configurado. |
| `npm run admin:criar` | Inicializar o primeiro administrador por terminal interativo. Administradores adicionais são criados pelo sistema. |
| `npm run admin:recuperar` | Recuperar acesso de um administrador ativo ou bloqueado automaticamente pelas tentativas, pelo terminal. |
| `npm run dev` | Executar com reinício automático ao alterar arquivos. |
| `npm start` | Iniciar o servidor sem monitoramento de arquivos. |
| `npm test` | Executar a suíte padrão do Node. |

O banco aceita `DATABASE_URL` ou campos `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`. `PORT` define a porta HTTP. Use configuração local própria; não exponha credenciais na apresentação.

Nesta análise foi executado **`node --test --test-reporter=dot`**, no backend, com término sem falhas e código de saída `0`. Os testes de integração condicionados a `RUN_POSTGRES_TESTS=1` não foram habilitados. Não foram aplicadas migrações, criados cadastros reais ou executada uma demonstração visual completa no navegador. Testes de UI existentes usam simulações/inspeções de código; não equivalem a todos os fluxos testados em um navegador real.

## 11. Pontos de atenção e evoluções possíveis

| Ponto observado | Consequência / próxima decisão |
| --- | --- |
| Publicação de `frontend/pages` como pasta estática | Além das rotas protegidas como `/acervo.html`, existe o caminho direto `/pages/acervo/acervo.html`, que é entregue pelo middleware estático sem a mesma guarda de página. As APIs continuam protegidas. Convém separar a publicação de JS/CSS da entrega dos HTMLs protegidos. Constatação por leitura do código, sem teste HTTP adicional nesta análise. |
| Capas por URL externa | Upload local de capas permanece uma evolução futura; a apresentação depende da disponibilidade das imagens externas. |
| Bootstrap/ícones por CDN | Estilos e componentes dependem de acesso à CDN quando não estão no cache. |
| Servidor vinculado a `127.0.0.1` | Execução atual é local; acesso de outros computadores exige planejamento de publicação, HTTPS e configuração apropriada. |
| Listagens completas e filtros no navegador | Paginação e filtros no servidor podem ser necessários com crescimento do acervo. |
| Limitadores auxiliares em memória | Cadastro público, pedidos de recuperação e proteção de login para e-mails inexistentes usam memória. O limite de cinco senhas incorretas de contas existentes é persistido no PostgreSQL. |
| Documentos históricos | Há textos antigos sobre limites, modalidades e nomes de perfis. Para apresentar a revisão analisada, priorize este guia e o código vigente. |

Esses pontos foram registrados como observações, sem alteração das funcionalidades nesta tarefa.
