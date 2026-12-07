# Mapa dos arquivos do projeto

Inventário dos **133 arquivos versionados** da revisão `8b7a926`, branch `refactor/estrutura-projeto`, analisada em 01/12/2026, mais os três documentos produzidos nesta tarefa. Bibliotecas instaladas em `node_modules`, metadados do Git, arquivos de ambiente privados e arquivos gerados não são código próprio a ser apresentado.

Leia primeiro o [guia técnico e funcional](GUIA-TECNICO-FUNCIONAL.md). Para ensaiar, use o [roteiro de apresentação](ROTEIRO-APRESENTACAO.md).

## 1. Como navegar pela estrutura

```text
Espaco_Leitura_Digital/
├── frontend/
│   ├── pages/           HTML, JavaScript e alguns estilos de cada tela
│   ├── shared/          estilos, sessão e funções compartilhadas
│   └── assets/          imagens da identidade visual e favicon
├── backend/
│   ├── src/
│   │   ├── routes/      endereços da API e coordenação HTTP
│   │   ├── middlewares/ sessão, perfil e escopo por Centro
│   │   ├── validacao/   conferência dos dados recebidos
│   │   └── repositories/ regras e consultas SQL
│   ├── database/       migrações SQL
│   ├── scripts/        instalação e recuperação administrativa
│   └── test/           testes automatizados
└── docs/               documentação do sistema
```

Em uma tela, o **HTML** define os elementos, o **CSS** define a aparência e o **JavaScript** define o comportamento. No servidor, uma **rota** recebe a chamada HTTP, um **middleware** controla acesso e um **repositório** conversa com o PostgreSQL.

## 2. Arquivos da raiz e configuração

| Arquivo | Responsabilidade |
| --- | --- |
| [.gitignore](../.gitignore) | Impede o versionamento de dependências instaladas, arquivos de ambiente, logs e cobertura de testes. Mantém `.env.example` como modelo compartilhável. |
| [README.md](../README.md) | Apresenta o projeto e aponta para a documentação; contém notas de funcionalidades. |
| [FLUXO-PROJETO.bpmn](../FLUXO-PROJETO.bpmn) | Diagrama de processo em XML/BPMN, com o fluxo geral do sistema e participantes. É material de modelagem, não código executado pelo servidor. |
| [package.json](../package.json) | Manifesto da raiz; declara uma dependência `pg`. Não contém os comandos de execução da aplicação. |
| [package-lock.json](../package-lock.json) | Registra a resolução das dependências do manifesto da raiz. |
| [backend/package.json](../backend/package.json) | Manifesto efetivo da API: Node mínimo, ES modules, Express, pg e scripts de execução, testes, migrações e administração. |
| [backend/package-lock.json](../backend/package-lock.json) | Registra as versões e integridade da árvore de dependências do backend para instalações reproduzíveis. |
| [backend/.env.example](../backend/.env.example) | Modelo das variáveis de conexão e porta; cada ambiente deve configurar suas próprias credenciais. Não é o banco de dados. |

O arquivo local `backend/.env`, quando existente, não deve ser versionado ou mostrado na apresentação. O `main: index.js` do manifesto do backend não é a entrada usada pelos comandos atuais: `dev` e `start` executam `src/server.js`.

## 3. Inicialização do backend

| Arquivo | Responsabilidade |
| --- | --- |
| [backend/src/server.js](../backend/src/server.js) | Valida a porta, cria banco e aplicação, inicia o servidor em `127.0.0.1`, programa a expiração de reservas a cada minuto e encerra conexões ao parar. |
| [backend/src/app.js](../backend/src/app.js) | Compõe a aplicação Express. Registra os módulos de rotas, valida JSON/IDs, configura políticas gerais da API, mapeia páginas, entrega arquivos estáticos e trata erros. Recebe o banco por argumento, facilitando os testes. |
| [backend/src/database.js](../backend/src/database.js) | Cria o pool de conexões `pg`, lê a configuração do ambiente, aplica limites/tempos de espera e expõe `query`, `connect` e `end`. Não contém o SQL das funcionalidades. |
| [backend/src/middlewares/sessao.js](../backend/src/middlewares/sessao.js) | Extrai o token do cookie, autentica a requisição, verifica perfil e troca obrigatória de senha, define o Centro permitido e cria repositórios com esse escopo. Também monta o cookie de sessão. |

## 4. Rotas da API

Cada módulo exporta `registrar(app, ctx)`, que recebe a aplicação e suas dependências. O catálogo completo de métodos e endereços está no [guia técnico](GUIA-TECNICO-FUNCIONAL.md#8-catálogo-da-api).

| Arquivo | Responsabilidade |
| --- | --- |
| [backend/src/routes/publico.js](../backend/src/routes/publico.js) | Saúde da API/banco, Centros, catálogo/destaques públicos e cadastro público de leitor com limitação de solicitações. |
| [backend/src/routes/auth.js](../backend/src/routes/auth.js) | Login, logout, identidade da sessão e alteração de senha; controla tentativas de login e emissão/remoção de cookie. |
| [backend/src/routes/recuperacao.js](../backend/src/routes/recuperacao.js) | Solicitação pública de recuperação, resposta genérica, limite de pedidos e consulta/conclusão da fila pelos responsáveis. |
| [backend/src/routes/acervo.js](../backend/src/routes/acervo.js) | Biblioteca, livros, exemplares, baixas e CRUD de categorias. A resposta da Biblioteca remove metadados administrativos de baixa. |
| [backend/src/routes/leitores.js](../backend/src/routes/leitores.js) | Listagem, consulta, cadastro, edição e configuração do acesso de leitores. |
| [backend/src/routes/dashboard.js](../backend/src/routes/dashboard.js) | Endpoint dos indicadores para administrador e coordenador. |
| [backend/src/routes/emprestimos.js](../backend/src/routes/emprestimos.js) | Empréstimos diretos, opções de cadastro, renovação, devolução, relatório, histórico pessoal e conclusão do cadastro pessoal da equipe. |
| [backend/src/routes/reservas.js](../backend/src/routes/reservas.js) | Reservas pessoais, fila administrativa, criação, cancelamento e confirmação de retirada. |
| [backend/src/routes/usuarios.js](../backend/src/routes/usuarios.js) | Gestão de contas, edição, ativação/inativação e redefinição de senha. |
| [backend/src/routes/livro-vivo.js](../backend/src/routes/livro-vivo.js) | Cópias disponíveis para doação, histórico, transferência e retorno, restritos a administrador/coordenador. |

## 5. Repositórios: regras e banco de dados

| Arquivo | Responsabilidade |
| --- | --- |
| [backend/src/repositories/acervo.js](../backend/src/repositories/acervo.js) | Consulta livros e Centros; cadastra/edita obras; cria exemplares; registra baixas; fornece catálogo público. Usa transações e adapta o cadastro de obras/categorias por Centro. |
| [backend/src/repositories/categorias.js](../backend/src/repositories/categorias.js) | Lista categorias com contagem de livros, cria, renomeia e exclui. Verifica Centro e converte duplicidade ou categoria em uso em mensagens de negócio. |
| [backend/src/repositories/leitores.js](../backend/src/repositories/leitores.js) | Consulta e salva leitores, calcula idade, sincroniza e-mail com conta e cria acesso inicial quando solicitado. Protege vínculos da equipe e mudanças de Centro com pendências. |
| [backend/src/repositories/autenticacao.js](../backend/src/repositories/autenticacao.js) | Valida senha, calcula/verifica hash scrypt, cadastra leitor com conta, inicializa o primeiro administrador, cria/valida/revoga sessões e altera/configura senhas. |
| [backend/src/repositories/cadastro-pessoal.js](../backend/src/repositories/cadastro-pessoal.js) | Cria o cadastro de circulação da pessoa da equipe e o vincula à conta existente, mantendo e-mail autenticado e perfil. |
| [backend/src/repositories/usuarios.js](../backend/src/repositories/usuarios.js) | Cria/lista contas e executa edição, ativação/inativação e senha temporária. Restringe o coordenador ao Centro e perfis permitidos, protege o último administrador ativo e revoga sessões após alterações. |
| [backend/src/repositories/recuperacao.js](../backend/src/repositories/recuperacao.js) | Persiste solicitações, evita duplicar pedidos pendentes, filtra a fila e conclui atendimento/encerramento. Exige identidade confirmada para redefinir senha e registra o atendente. |
| [backend/src/repositories/dashboard.js](../backend/src/repositories/dashboard.js) | Agrega os indicadores e os cinco empréstimos recentes numa consulta SQL com escopo por Centro. |
| [backend/src/repositories/reservas.js](../backend/src/repositories/reservas.js) | Controla reservas, expiração, cancelamento e retirada. Bloqueia registros concorrentes, aplica limite de circulação e cria empréstimo com 30 dias a partir da confirmação da retirada. |
| [backend/src/repositories/emprestimos.js](../backend/src/repositories/emprestimos.js) | Define prazo de 30 dias e limite de 10; consulta, cria, renova e devolve empréstimos. Deriva a situação, preserva histórico e controla a versão das alterações. |
| [backend/src/repositories/livro-vivo.js](../backend/src/repositories/livro-vivo.js) | Valida transferências, restringe cada transferência a um Centro, registra autorizador da sessão, dá baixa em lote e registra retornos. Preserva nomes/títulos/códigos no histórico da doação. |

Os repositórios recebem o banco por argumento. Isso permite usar uma conexão real em execução e substitutos controlados nos testes. Não existe ORM escondido nessa camada.

## 6. Validação

| Arquivo | Responsabilidade |
| --- | --- |
| [backend/src/validacao/erros.js](../backend/src/validacao/erros.js) | Cria erros HTTP de negócio e oferece validação básica de texto obrigatório/opcional e tamanho. |
| [backend/src/validacao/acesso.js](../backend/src/validacao/acesso.js) | Confere e normaliza credenciais e valida os campos da troca de senha. |
| [backend/src/validacao/acervo.js](../backend/src/validacao/acervo.js) | Valida dados bibliográficos, ano, URL de capa HTTP/HTTPS, quantidade/Centro dos exemplares e motivo/observação de baixa. |
| [backend/src/validacao/leitores.js](../backend/src/validacao/leitores.js) | Valida nome, tipo, nascimento, contato, Centro e situação. Impede nascimento futuro e não confia em idade calculada pelo cliente. |
| [backend/src/validacao/emprestimos.js](../backend/src/validacao/emprestimos.js) | Valida IDs, observação, versão do empréstimo e condição de devolução; exige descrição quando há dano. |

## 7. Migrações SQL

São aplicadas na ordem cadastrada em `scripts/migrate.js`. A tabela `schema_migrations` impede reaplicar migrações já registradas. Arquivos antigos explicam a evolução; o estado final resulta da sequência inteira.

| Arquivo | Mudança de estrutura |
| --- | --- |
| [backend/database/001_acervo.sql](../backend/database/001_acervo.sql) | Cria Centros, livros e exemplares, códigos/situações e os três Centros iniciais. |
| [backend/database/002_leitores.sql](../backend/database/002_leitores.sql) | Cria leitores e a unicidade de matrícula/código por Centro. |
| [backend/database/003_baixa_exemplares.sql](../backend/database/003_baixa_exemplares.sql) | Acrescenta motivo, observação e data de baixa dos exemplares e suas restrições. |
| [backend/database/004_emprestimos.sql](../backend/database/004_emprestimos.sql) | Cria empréstimos, controle de versão e histórico de renovações; impede dois empréstimos abertos da mesma cópia. |
| [backend/database/005_devolucoes.sql](../backend/database/005_devolucoes.sql) | Cria registro de devolução com condição, observação e atraso, ligado ao empréstimo. |
| [backend/database/006_autenticacao.sql](../backend/database/006_autenticacao.sql) | Cria contas e sessões. Continha a restrição inicial de um administrador, posteriormente substituída. |
| [backend/database/007_perfis_reservas.sql](../backend/database/007_perfis_reservas.sql) | Acrescenta vínculos/perfis administrativos e reservas; instituiu o antigo controle de até quatro vagas de administrador. |
| [backend/database/008_emprestimos_todos_perfis.sql](../backend/database/008_emprestimos_todos_perfis.sql) | Ajusta vínculos para a equipe também possuir cadastro pessoal e participar da circulação. |
| [backend/database/009_perfil_professor.sql](../backend/database/009_perfil_professor.sql) | Inclui professor nas restrições de perfil e vínculo. |
| [backend/database/010_recuperacao_assistida.sql](../backend/database/010_recuperacao_assistida.sql) | Cria solicitações de recuperação, estado do atendimento, responsável e unicidade de pedido pendente por conta. |
| [backend/database/011_perfil_funcionario.sql](../backend/database/011_perfil_funcionario.sql) | Inclui o valor interno `funcionario`, exibido atualmente como Outro. |
| [backend/database/012_aprovacao_emprestimos.sql](../backend/database/012_aprovacao_emprestimos.sql) | Acrescenta o usuário aprovador do empréstimo. |
| [backend/database/013_livro_vivo.sql](../backend/database/013_livro_vivo.sql) | Cria transferências e itens de doação, histórico/retorno e restrições para uma saída ativa por exemplar. As modalidades iniciais foram substituídas pela migração 016. |
| [backend/database/014_administradores_sem_limite.sql](../backend/database/014_administradores_sem_limite.sql) | Remove vagas e limite de administradores, preservando vínculos válidos dos perfis. |
| [backend/database/015_categorias_por_centro.sql](../backend/database/015_categorias_por_centro.sql) | Cria categorias por Centro, separa descrições antes compartilhadas e cria relacionamentos compostos entre categorias, livros e exemplares. |
| [backend/database/016_livro_vivo_doacao.sql](../backend/database/016_livro_vivo_doacao.sql) | Unifica a modalidade em `doacao` e preserva o valor antigo em `modalidade_anterior`. |
| [backend/database/017_bloqueio_login.sql](../backend/database/017_bloqueio_login.sql) | Persiste tentativas de login e bloqueio automático após cinco senhas incorretas. |

## 8. Scripts administrativos

| Arquivo | Responsabilidade |
| --- | --- |
| [backend/scripts/migrate.js](../backend/scripts/migrate.js) | Aplica as migrações pendentes em transação, com bloqueio para evitar dois processos migrando simultaneamente. Não inicia o site. |
| [backend/scripts/criar-admin.js](../backend/scripts/criar-admin.js) | Solicita e-mail e senha em terminal interativo, sem eco da senha, para inicializar o primeiro administrador. |
| [backend/scripts/recuperar-admin.js](../backend/scripts/recuperar-admin.js) | Redefine senha temporária de administrador ativo pelo terminal, para recuperação operacional de acesso. |

## 9. Frontend: arquivos de cada página

O endereço público continua curto, como `/acervo.html`, embora o HTML esteja dentro de uma pasta. A diferença é resolvida pelo Express. Alguns estilos de páginas permanecem em blocos nos HTMLs ou no CSS compartilhado; nem toda página tem seu próprio `.css`.

| Arquivo | Responsabilidade |
| --- | --- |
| [frontend/pages/index/index.html](../frontend/pages/index/index.html) | Estrutura da página inicial, apresentação do Instituto, catálogo/destaques e formulário de cadastro público. |
| [frontend/pages/index/home.js](../frontend/pages/index/home.js) | Busca o catálogo público, constrói carrossel/listas/detalhes, carrega Centros e envia o cadastro de leitor. |
| [frontend/pages/index/index.css](../frontend/pages/index/index.css) | Aparência específica da página inicial e seus componentes de catálogo/apresentação. |
| [frontend/pages/login/login.html](../frontend/pages/login/login.html) | Formulário de login e acesso ao caminho de recuperação. |
| [frontend/pages/login/login.js](../frontend/pages/login/login.js) | Envia credenciais, exibe erro e direciona conforme perfil ou necessidade de trocar senha. |
| [frontend/pages/recuperarSenha/recuperarSenha.html](../frontend/pages/recuperarSenha/recuperarSenha.html) | Formulário de solicitação de ajuda e orientação sobre atendimento pela equipe. |
| [frontend/pages/recuperarSenha/recuperarSenha.js](../frontend/pages/recuperarSenha/recuperarSenha.js) | Envia somente o e-mail para recuperação e apresenta a resposta genérica do servidor. |
| [frontend/pages/alterarSenha/alterarSenha.html](../frontend/pages/alterarSenha/alterarSenha.html) | Campos de senha atual/temporária, nova senha e confirmação. |
| [frontend/pages/alterarSenha/alterarSenha.js](../frontend/pages/alterarSenha/alterarSenha.js) | Consulta a conta, evita envio duplicado, envia troca com identificação esperada da pessoa e trata erros/redirecionamento. |
| [frontend/pages/dashboard/dashboard.html](../frontend/pages/dashboard/dashboard.html) | Estrutura dos indicadores, identificação do Centro e tabela de empréstimos recentes. |
| [frontend/pages/dashboard/dashboard.js](../frontend/pages/dashboard/dashboard.js) | Consulta `/api/dashboard`, formata dados e renderiza indicadores/recentes. |
| [frontend/pages/dashboard/dashboard.css](../frontend/pages/dashboard/dashboard.css) | Estilo específico dos indicadores e componentes do Dashboard. |
| [frontend/pages/biblioteca/biblioteca.html](../frontend/pages/biblioteca/biblioteca.html) | Catálogo, filtros, detalhes, reserva e formulário de cadastro pessoal da equipe. |
| [frontend/pages/biblioteca/biblioteca.js](../frontend/pages/biblioteca/biblioteca.js) | Carrega livros permitidos, filtra/ordena, abre detalhes, seleciona cópia e cria reserva. Solicita completar cadastro pessoal quando necessário. |
| [frontend/pages/meusEmprestimos/meusEmprestimos.html](../frontend/pages/meusEmprestimos/meusEmprestimos.html) | Área pessoal de reservas e histórico de empréstimos, vinculada ao menu Biblioteca. |
| [frontend/pages/meusEmprestimos/meusEmprestimos.js](../frontend/pages/meusEmprestimos/meusEmprestimos.js) | Consulta e renderiza o histórico pessoal; o painel de reservas usa o script compartilhado. |
| [frontend/pages/acervo/acervo.html](../frontend/pages/acervo/acervo.html) | Tabela de gestão e modais de obra, detalhes, exemplares e baixa. O Centro aparece antes do título no cadastro. |
| [frontend/pages/acervo/acervo.js](../frontend/pages/acervo/acervo.js) | Carrega acervo, Centros e categorias; aplica filtros; cadastra/edita obras; adiciona exemplares e registra baixas. |
| [frontend/pages/acervo/acervo.css](../frontend/pages/acervo/acervo.css) | Ajustes visuais específicos de Acervo, filtros, componentes e formulários. |
| [frontend/pages/categorias/categorias.html](../frontend/pages/categorias/categorias.html) | Tela de gerenciamento de categorias por Centro e navegação contextual do Acervo. |
| [frontend/pages/categorias/categorias.js](../frontend/pages/categorias/categorias.js) | Lista, filtra, cria, edita e exclui categorias, exibindo falhas de integridade retornadas pela API. |
| [frontend/pages/leitores/leitores.html](../frontend/pages/leitores/leitores.html) | Tabela/filtros de leitores, modal cadastral e modal para configurar acesso. |
| [frontend/pages/leitores/leitores.js](../frontend/pages/leitores/leitores.js) | Consulta/salva leitores, calcula idade, filtra registros e cria/redefine acesso de leitor pelos endpoints apropriados. |
| [frontend/pages/reservas/reservas.html](../frontend/pages/reservas/reservas.html) | Fila administrativa de reservas aguardando retirada, separada da página Empréstimos. |
| [frontend/pages/reservas/reservas.css](../frontend/pages/reservas/reservas.css) | Destaques e aparência do painel administrativo de reservas. A lógica fica em `frontend/shared/js/reservas.js`. |
| [frontend/pages/emprestimos/emprestimos.html](../frontend/pages/emprestimos/emprestimos.html) | Lista, filtros, novo empréstimo e detalhes/renovação; sem o antigo painel de reservas. |
| [frontend/pages/emprestimos/emprestimos.js](../frontend/pages/emprestimos/emprestimos.js) | Consulta empréstimos/opções, registra empréstimo direto, renova e apresenta situação colorida e histórico. Não oferece o botão de devolver nessa tela. |
| [frontend/pages/devolucoes/devolucoes.html](../frontend/pages/devolucoes/devolucoes.html) | Lista/filtros e formulário para conferir e registrar devolução. |
| [frontend/pages/devolucoes/devolucoes.js](../frontend/pages/devolucoes/devolucoes.js) | Calcula avisos de vencimento/atraso, exibe detalhes e envia a condição do exemplar com a versão atual do empréstimo. |
| [frontend/pages/livroVivo/livroVivo.html](../frontend/pages/livroVivo/livroVivo.html) | Seleção de exemplares, destino da doação, histórico, totais e elementos de impressão. |
| [frontend/pages/livroVivo/livro-vivo.js](../frontend/pages/livroVivo/livro-vivo.js) | Mantém seleção de cópias, envia transferência, registra retorno e filtra histórico/totais. Usa `window.print()` para impressão. |
| [frontend/pages/usuarios/usuarios.html](../frontend/pages/usuarios/usuarios.html) | Formulário de conta, tabela de usuários, situação, modal de senha e fila de recuperação. |
| [frontend/pages/usuarios/usuarios.js](../frontend/pages/usuarios/usuarios.js) | Adapta perfis ao responsável, cria/edita contas, ativa/inativa, redefine senha e atende/encerra pedidos de recuperação. |
| [frontend/pages/Relatorios/Relatorios.html](../frontend/pages/Relatorios/Relatorios.html) | Filtros, indicadores e tabela do relatório de empréstimos com estrutura para impressão. A capitalização de `Relatorios` faz parte do caminho atual. |
| [frontend/pages/Relatorios/relatorios.js](../frontend/pages/Relatorios/relatorios.js) | Obtém empréstimos, filtra por pessoa/período/situação, recalcula totais, colore situações e chama a impressão do navegador. |

## 10. Recursos compartilhados e imagens

| Arquivo | Responsabilidade |
| --- | --- |
| [frontend/shared/css/style.css](../frontend/shared/css/style.css) | Identidade visual comum: navegação, tabelas, cards, formulários, componentes responsivos e ajustes usados por várias páginas. |
| [frontend/shared/js/auth-ui.js](../frontend/shared/js/auth-ui.js) | Consulta a sessão, ajusta menus por perfil, mostra identidade/avatar, oferece troca de senha e logout e carrega contadores de reservas, devoluções e recuperação. Não substitui as permissões do servidor. |
| [frontend/shared/js/datas.mjs](../frontend/shared/js/datas.mjs) | Funções de data civil, dia atual em `America/Fortaleza`, validade de data, idade e soma de dias. Reutilizado no frontend e em repositórios do backend. |
| [frontend/shared/js/reservas.js](../frontend/shared/js/reservas.js) | Renderiza reservas pessoais ou administrativas conforme a página; executa cancelamento e confirmação de retirada quando disponíveis. |
| [frontend/assets/favicon/favicon.svg](../frontend/assets/favicon/favicon.svg) | Ícone vetorial da aba do navegador. |
| [frontend/assets/favicon/logo-instituto.svg](../frontend/assets/favicon/logo-instituto.svg) | Arquivo vetorial da marca do Instituto, mantido junto aos recursos de favicon. |
| [frontend/assets/img/AF_InstitutoJanela_Logo_RGB_VER_NEG1.jpg](../frontend/assets/img/AF_InstitutoJanela_Logo_RGB_VER_NEG1.jpg) | Imagem da identidade visual do Instituto, variante identificada como negativa no arquivo. |
| [frontend/assets/img/AF_InstitutoJanela_Logo_RGB_VER_POS.jpg](../frontend/assets/img/AF_InstitutoJanela_Logo_RGB_VER_POS.jpg) | Imagem da identidade visual do Instituto, variante identificada como positiva no arquivo. |

Esses assets são recursos da identidade visual. Não constituem uma pasta de upload de capas; a funcionalidade de capas locais ainda não existe no código analisado.

## 11. Testes automatizados

Os nomes abaixo descrevem a intenção/cobertura dos testes existentes, não uma garantia de ausência de falhas. A suíte padrão foi executada sem falhas nesta análise. Os testes que exigem `RUN_POSTGRES_TESTS=1` foram deixados desabilitados; não houve execução visual completa em navegador.

| Arquivo | O que verifica |
| --- | --- |
| [backend/test/api.test.js](../backend/test/api.test.js) | Rotas, proteção de páginas/APIs, catálogo público, cadastro, menus, categorias e respostas a erros de conexão/entrada. Usa dependências controladas. |
| [backend/test/autenticacao.test.js](../backend/test/autenticacao.test.js) | Inicialização de administrador, login/cookie, acesso por perfil, histórico pessoal e bloqueio de senha temporária. |
| [backend/test/alterar-senha-ui.test.js](../backend/test/alterar-senha-ui.test.js) | Troca de senha temporária de professor/coordenador, prevenção de envio duplicado e tratamento de rejeição. |
| [backend/test/biblioteca.test.js](../backend/test/biblioteca.test.js) | Filtros/ordenação/limpeza, diferenciação entre catálogo vazio e falha e cadastro pessoal da equipe antes da reserva. |
| [backend/test/categorias-ui.test.js](../backend/test/categorias-ui.test.js) | Cadastro, edição, exclusão e aparição contextual do submenu Categorias. |
| [backend/test/categorias.integration.test.js](../backend/test/categorias.integration.test.js) | Com PostgreSQL: migração de obras compartilhadas, CRUD de categorias, isolamento por Centro e integridade dos vínculos. |
| [backend/test/dashboard.test.js](../backend/test/dashboard.test.js) | Com PostgreSQL: contagens de obras/cópias/leitores/atrasos e limite da lista recente. |
| [backend/test/emprestimos.test.js](../backend/test/emprestimos.test.js) | Datas, validação, limite compartilhado com reservas e condição de devolução; inclui cenários de integração PostgreSQL de circulação. |
| [backend/test/leitores.test.js](../backend/test/leitores.test.js) | Idade, aniversário, ano bissexto e validação de datas/cadastro. |
| [backend/test/livro-vivo-ui.test.js](../backend/test/livro-vivo-ui.test.js) | Seleção preservada durante busca, troca de Centro, totais filtrados, retorno e acesso de menus. |
| [backend/test/livro-vivo.integration.test.js](../backend/test/livro-vivo.integration.test.js) | Com PostgreSQL: transferência, autorização, isolamento, concorrência, retorno, histórico e conversão das modalidades antigas. |
| [backend/test/perfis-reservas.integration.test.js](../backend/test/perfis-reservas.integration.test.js) | Com PostgreSQL: perfis, três Centros, reservas, retirada, limite, concorrência, expiração, equipe, senhas, recuperação e gestão de usuários. |
| [backend/test/postgres.integration.test.js](../backend/test/postgres.integration.test.js) | Com PostgreSQL: persistência e atomicidade de obras e cópias, incluindo regras do acervo. |
| [backend/test/professor-ui.test.js](../backend/test/professor-ui.test.js) | Identificação/avatar e menus por perfil, destino do login e contadores da fila de recuperação. |
| [backend/test/recuperacao-ui.test.js](../backend/test/recuperacao-ui.test.js) | Formulário público de recuperação envia o e-mail e explica o atendimento sem simular envio de mensagem. |
| [backend/test/usuarios-ui.test.js](../backend/test/usuarios-ui.test.js) | Fila de recuperação, edição sem troca de perfil, senha, situação, identidade confirmada e ações locais do coordenador. |
| [backend/test/ler-pagina.js](../backend/test/ler-pagina.js) | Auxiliar que localiza e lê os HTMLs na nova organização de pastas. Não é um caso de teste de funcionalidade. |

## 12. Documentação existente e novos materiais

| Arquivo | Finalidade |
| --- | --- |
| [docs/README.md](../docs/README.md) | Índice de entrada para toda a documentação. |
| [docs/arquitetura.md](../docs/arquitetura.md) | Visão de arquitetura, tecnologias, comunicação, modelo de dados e segurança. |
| [docs/organizacao.md](../docs/organizacao.md) | Convenções e distribuição dos arquivos por pasta. |
| [docs/tutoriais/primeiros-passos.md](../docs/tutoriais/primeiros-passos.md) | Preparação do ambiente, banco, migrações e execução inicial. |
| [docs/tutoriais/TUTORIAL-INSTALACAO-E-USO.md](../docs/tutoriais/TUTORIAL-INSTALACAO-E-USO.md) | Tutorial de instalação/uso mais extenso, produzido em etapas anteriores. |
| [docs/frontend/GUIA-BIBLIOTECA.md](../docs/frontend/GUIA-BIBLIOTECA.md) | Guia da tela de catálogo e integração com o acervo. |
| [docs/backend/README.md](../docs/backend/README.md) | Visão geral do backend, acervo e API. |
| [docs/backend/LEITORES.md](../docs/backend/LEITORES.md) | Regras de cadastro e gestão de leitores. |
| [docs/backend/DASHBOARD.md](../docs/backend/DASHBOARD.md) | Indicadores e consultas do Dashboard. |
| [docs/backend/EMPRESTIMOS.md](../docs/backend/EMPRESTIMOS.md) | Circulação, empréstimos, renovações e prazos. |
| [docs/backend/DEVOLUCOES.md](../docs/backend/DEVOLUCOES.md) | Registro da devolução, condição e encaminhamento de exemplar danificado. |
| [docs/backend/BAIXA-EXEMPLARES.md](../docs/backend/BAIXA-EXEMPLARES.md) | Motivos, registro e comportamento da baixa de cópias. |
| [docs/backend/GUIA-PERFIS-RESERVAS.md](../docs/backend/GUIA-PERFIS-RESERVAS.md) | Perfis, isolamento por Centro e fluxo de reservas. |
| [docs/backend/GUIA-RECUPERACAO-ACESSO.md](../docs/backend/GUIA-RECUPERACAO-ACESSO.md) | Recuperação assistida, senha temporária e procedimentos da equipe. |
| [docs/backend/GUIA-LIVRO-VIVO.md](../docs/backend/GUIA-LIVRO-VIVO.md) | Doações, retorno, permissões, banco e testes do Livro Vivo. |
| [docs/backend/GUIA-CATEGORIAS.md](../docs/backend/GUIA-CATEGORIAS.md) | Categorias persistidas por Centro, regras de edição/exclusão e migração. |
| [docs/GUIA-TECNICO-FUNCIONAL.md](../docs/GUIA-TECNICO-FUNCIONAL.md) | Novo: análise consolidada desta revisão, funcionalidades, permissões, arquitetura, regras atuais e catálogo completo da API. |
| [docs/MAPA-ARQUIVOS.md](../docs/MAPA-ARQUIVOS.md) | Novo: este inventário, explicando a responsabilidade de cada arquivo versionado. |
| [docs/ROTEIRO-APRESENTACAO.md](../docs/ROTEIRO-APRESENTACAO.md) | Novo: sequência de fala, demonstração, perguntas prováveis e checklist de apresentação. |

Os documentos anteriores registram a evolução do sistema e podem conter referências a regras antigas. Para esta apresentação, confira divergências com o código e com o novo guia técnico.

## 13. Quais arquivos mostrar se houver pouco tempo?

| Pergunta da apresentação | Arquivo mais direto |
| --- | --- |
| Como o servidor inicia? | `backend/src/server.js` |
| Onde o Express é configurado? | `backend/src/app.js` |
| Como a página pede dados? | `frontend/pages/biblioteca/biblioteca.js` |
| Onde fica o endereço da reserva? | `backend/src/routes/reservas.js` |
| Quem pode executar uma ação? | `backend/src/middlewares/sessao.js` |
| Onde a reserva é validada e gravada? | `backend/src/repositories/reservas.js` |
| Como conecta ao banco? | `backend/src/database.js` |
| Como as tabelas evoluem? | `backend/scripts/migrate.js` e `backend/database/` |
| Onde comprovar regras por testes? | `backend/test/perfis-reservas.integration.test.js` — distinguir teste existente de teste executado. |

Você não precisa abrir todos os arquivos ao apresentar. Use o mapa para consulta e mostre uma funcionalidade atravessando as camadas; isso demonstra melhor a relação entre elas.
