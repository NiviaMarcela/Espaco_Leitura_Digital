# Espaço de Leitura Digital

Sistema de biblioteca do Instituto Serena. Ele gerencia o acervo de obras físicas de três Centros de Educação (Maranhão, Piauí e Bahia): cadastro de livros e exemplares, reservas, empréstimos, devoluções, baixas, contas de acesso e doações pelo Livro Vivo.

A interface usa HTML, CSS, JavaScript e Bootstrap no navegador e conversa com uma API em Node.js/Express que consulta um banco PostgreSQL. Tudo funciona em um único computador por padrão, na porta 3001.

## Mapa da documentação

| Caminho | Conteúdo |
| --- | --- |
| [frontend/IDENTIDADE-INSTITUTO-SERENA.md](frontend/IDENTIDADE-INSTITUTO-SERENA.md) | Paleta, aplicação visual e identificação provisória enquanto o logo oficial não está disponível |
| [backend/BLOQUEIO-LOGIN.md](backend/BLOQUEIO-LOGIN.md) | Bloqueio após cinco senhas incorretas, reativação por Centro e recuperação técnica de administrador |
| [backend/CORRECOES-PRAZO-E-SENHAS.md](backend/CORRECOES-PRAZO-E-SENHAS.md) | Correções de 06/12/2026: 30 dias após a retirada e alterações de senha em transação |
| [frontend/EDUCADOR-E-MENU-USUARIOS.md](frontend/EDUCADOR-E-MENU-USUARIOS.md) | Atualização de 06/12/2026: perfil Educador e acesso a Usuários pelos menus da Biblioteca |
| [GUIA-TECNICO-FUNCIONAL.md](GUIA-TECNICO-FUNCIONAL.md) | Análise de 01/12/2026: funcionalidades atuais, permissões, tecnologias, arquitetura, banco e catálogo completo da API |
| [MAPA-ARQUIVOS.md](MAPA-ARQUIVOS.md) | Responsabilidade de cada arquivo versionado, incluindo telas, backend, migrações, testes e documentação |
| [diagramas/](diagramas/) | Diagramas BPMN para slides: visão geral e quatro fluxos de apoio, com PNG 4K, SVG e BPMN editável |
| [arquitetura.md](arquitetura.md) | Como o sistema funciona: stack, fluxo de uma requisição, modelo de dados, perfis de acesso e segurança |
| [organizacao.md](organizacao.md) | Onde está cada coisa no repositório e as convenções para alterar |
| [tutoriais/primeiros-passos.md](tutoriais/primeiros-passos.md) | Subir o ambiente do zero: banco, migrações, administrador e servidor |
| [tutoriais/TUTORIAL-INSTALACAO-E-USO.md](tutoriais/TUTORIAL-INSTALACAO-E-USO.md) | Tutorial completo de instalação e uso original do projeto |
| [frontend/GUIA-BIBLIOTECA.md](frontend/GUIA-BIBLIOTECA.md) | Como a tela Biblioteca consulta e exibe o acervo |
| [backend/README.md](backend/README.md) | Visão geral do backend, modelo do acervo e endereços da API |
| [backend/EMPRESTIMOS.md](backend/EMPRESTIMOS.md) | Regras e fluxo de empréstimos, renovações e prazos |
| [backend/DEVOLUCOES.md](backend/DEVOLUCOES.md) | Devolução, conferência e baixa por dano |
| [backend/BAIXA-EXEMPLARES.md](backend/BAIXA-EXEMPLARES.md) | Baixa definitiva de exemplares |
| [backend/GUIA-PERFIS-RESERVAS.md](backend/GUIA-PERFIS-RESERVAS.md) | Perfis de acesso e ciclo completo de reservas |
| [backend/GUIA-LIVRO-VIVO.md](backend/GUIA-LIVRO-VIVO.md) | Doação de exemplares a escolas e comunidades |
| [backend/GUIA-CATEGORIAS.md](backend/GUIA-CATEGORIAS.md) | Categorias por Centro no Acervo |
| [backend/GUIA-RECUPERACAO-ACESSO.md](backend/GUIA-RECUPERACAO-ACESSO.md) | Recuperação assistida de senha |
| [backend/LEITORES.md](backend/LEITORES.md) | Cadastro e gestão de leitores |
| [backend/DASHBOARD.md](backend/DASHBOARD.md) | Indicadores da tela inicial de gestão |

Os guias de backend descrevem regras de negócio e testes de cada domínio. Ao alterar uma regra, atualize o guia correspondente no mesmo trabalho.
