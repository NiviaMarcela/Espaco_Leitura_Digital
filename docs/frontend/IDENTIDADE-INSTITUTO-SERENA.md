# Identidade visual do Instituto Serena

Atualização de 09/12/2026 na branch `nova-identidade-instituto-serena`.

O instituto passou a se chamar **Instituto Serena**. O sistema continua chamado **Espaço de Leitura Digital**. A identidade foi aplicada à página inicial, autenticação, Biblioteca e páginas administrativas.

## Paleta recebida

| Cor | HEX | Aplicação |
| --- | --- | --- |
| Coral | `#FF5246` | Botões principais, menu selecionado e detalhes de destaque |
| Grafite | `#181818` | Navegação, cabeçalhos e texto principal |
| Papel | `#F6F4EF` | Fundo das páginas e texto sobre fundos escuros |
| Petróleo | `#28738A` | Ícones, foco dos campos e detalhes |
| Petróleo escuro | `#194655` | Links, botões secundários e fundos de apoio |
| Preto alternativo | `#101010` | Estados de interação e contraste |
| Lima | `#E8FA75` | Contadores e pequenos destaques |

Coral, grafite e papel predominam. Os botões coral usam texto grafite para facilitar a leitura. Fundos suaves e tons auxiliares complementam a paleta. As cores funcionais de sucesso, alerta, erro e bloqueio continuam diferenciando as situações do sistema.

## Nome e logo provisórios

O nome anterior foi substituído nos textos institucionais, títulos das abas, rodapés e descrição da página inicial. Os espaços que exibiam o logo antigo agora mostram o nome Instituto Serena em texto. Essa identificação não é um logo oficial.

O favicon provisório é um livro nas novas cores. Quando o logo oficial estiver disponível:

1. Salvar o arquivo em `frontend/assets/img/`.
2. Substituir os elementos `.instituto-wordmark` nos arquivos HTML pelo logo com texto alternativo `Instituto Serena`.
3. Ajustar as dimensões para cabeçalho, sidebar e dispositivos móveis em `serena.css`.
4. Se houver um símbolo adequado para favicon, substituir o ícone e atualizar sua versão nas referências HTML.

Os arquivos antigos de imagem permanecem no repositório, mas não são referenciados pelas páginas atuais. Documentos históricos e diagramas anteriores podem conservar o nome antigo.

## Arquivos envolvidos

| Arquivo | Responsabilidade |
| --- | --- |
| `frontend/shared/css/style.css` | Variáveis das cores e estilos compartilhados |
| `frontend/shared/css/serena.css` | Identificação textual, componentes Bootstrap, navegação e acabamentos visuais; carregado depois dos estilos existentes |
| `frontend/pages/*/*.html` | Nome, títulos, favicon e inclusão do tema em todas as páginas |
| `frontend/pages/index/index.css` | Aparência da página pública e componentes do catálogo |
| `frontend/pages/acervo/acervo.css` | Estilos específicos do Acervo |
| `frontend/pages/dashboard/dashboard.css` | Estilos específicos dos indicadores |
| `frontend/assets/favicon/serena-livro.svg` | Ícone provisório de livro para as abas |
| `backend/test/api.test.js` | Expectativa do novo nome no HTML servido pela aplicação |

Rotas, APIs, permissões, formulários e regras de circulação não foram alterados. Não é necessário executar uma migração de banco para esta atualização.

## Validação

A suíte padrão do backend foi executada com sucesso. Ela não substitui os testes de integração que dependem de PostgreSQL configurado. Também foram conferidas as referências locais e a inclusão do tema nas páginas.

A conferência visual no navegador ficou pendente: a ferramenta de prévia não conseguiu acessar o servidor local. Antes de publicar, conferir a página inicial, login, Biblioteca e páginas administrativas em computador e celular, incluindo menus, modais e tags de situação. Caso o navegador ainda mostre a aparência anterior, atualizar com `Ctrl + F5`.
