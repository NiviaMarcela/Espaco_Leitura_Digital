# Diagramas BPMN para apresentação

Material preparado em 01/12/2026 a partir da implementação analisada na branch `refactor/estrutura-projeto`. Os diagramas são modelos descritivos de negócio, não processos executáveis por um motor de automação.

## Arquivos prontos para os slides

Cada diagrama tem a mesma composição em **16:9** e três formatos:

- **`-4k.png`: 3840 × 2160 pixels.** Imagem pronta para inserir no slide.
- **`.svg`: vetorial.** Mantém nitidez ao ampliar e permite trabalhar com diferentes tamanhos de apresentação.
- **`.bpmn`: BPMN 2.0 editável.** Inclui os elementos, as conexões e as coordenadas de apresentação BPMN DI. Pode ser importado em um modelador compatível; tipografia e cores podem variar conforme o editor.

O pacote `BPMN-Espaco-Leitura-Slides.zip` reúne os 15 arquivos finais e este guia. As imagens `-preview.png` são prévias menores para conferência e não fazem parte do pacote.

| Ordem | Conteúdo | PNG 4K | SVG | BPMN |
| --- | --- | --- | --- | --- |
| 01 | Visão geral: portal, acesso, circulação, gestão e Livro Vivo | [Imagem](01-visao-geral-4k.png) | [Vetor](01-visao-geral.svg) | [Editável](01-visao-geral.bpmn) |
| 02 | Acesso: cadastro público, login, senha temporária e permissões | [Imagem](02-acesso-e-perfis-4k.png) | [Vetor](02-acesso-e-perfis.svg) | [Editável](02-acesso-e-perfis.bpmn) |
| 03 | Circulação: reserva, limite, cancelamento/expiração, retirada e devolução | [Imagem](03-reservas-e-emprestimos-4k.png) | [Vetor](03-reservas-e-emprestimos.svg) | [Editável](03-reservas-e-emprestimos.bpmn) |
| 04 | Livro Vivo: doação e processo independente de retorno eventual | [Imagem](04-livro-vivo-4k.png) | [Vetor](04-livro-vivo.svg) | [Editável](04-livro-vivo.bpmn) |
| 05 | Recuperação de acesso: pedido, confirmação de identidade e senha temporária | [Imagem](05-recuperacao-de-acesso-4k.png) | [Vetor](05-recuperacao-de-acesso.svg) | [Editável](05-recuperacao-de-acesso.bpmn) |

## Como usar na apresentação

1. Insira `01-visao-geral-4k.png` no slide de visão geral. A imagem já contém título, legenda e observações.
2. Use os diagramas 02 a 05 em slides separados ao explicar cada funcionalidade. Não reúna todos em uma única imagem pequena.
3. Preserve a proporção 16:9 ao redimensionar. Evite recortar a legenda e as regras do rodapé.
4. Para ampliar detalhes, prefira o SVG quando o editor de apresentações aceitar esse formato.
5. Para alterar o fluxo, edite o BPMN ou o modelo do gerador e gere novamente as imagens. A imagem PNG não contém elementos BPMN editáveis.

As cores seguem a identidade visual do sistema. Elas auxiliam a leitura, mas o significado BPMN vem dos símbolos: círculo de início, círculo de fim com borda espessa, atividade, decisão exclusiva marcada com X e subprocesso resumido marcado com +.

## Como interpretar o nível de detalhe

O diagrama 01 apresenta uma operação de uso do sistema por vez; a pessoa pode repetir o processo para executar outras operações. O caminho de gestão condensa Dashboard, Acervo/Categorias, Leitores, Usuários e Relatórios, conforme as permissões descritas no guia técnico e funcional do projeto.

Nos diagramas com raias, elas indicam o responsável principal: pessoa, sistema/API e equipe. Atividades compostas podem incluir validações e gravações automáticas realizadas pelo sistema em apoio à ação da equipe. A persistência no PostgreSQL não é representada como se o banco fosse uma pessoa responsável.

Os subprocessos com + condensam etapas para manter legibilidade em projeção. São modelos de apresentação; não foram incluídos todos os caminhos de erro HTTP, tentativas repetidas ou campos dos formulários.

### Regras representadas

- Todos os perfis podem reservar para si quando possuem vínculo pessoal ativo. A equipe confirma retirada e registra devolução; isso não é uma permissão administrativa concedida ao leitor.
- Administrador tem acesso aos três Centros. Coordenador, professor, Outro e leitor permanecem no próprio Centro, conforme as operações permitidas.
- Reservas pendentes e empréstimos abertos somam no limite de dez exemplares.
- A retirada da reserva é permitida até a data da reserva + sete dias. O subprocesso de espera representa o período até retirada, cancelamento ou expiração.
- **O código atual calcula o vencimento em reserva + trinta dias.** Isso difere do requisito anterior de contar desde a retirada; o desenho documenta o comportamento encontrado.
- O subprocesso de gestão do empréstimo inclui acompanhamento, eventual renovação e conferência da devolução. A renovação define previsão de trinta dias desde o dia da renovação, quando estende o prazo. A condição recebida resulta em exemplar Disponível ou Danificado.
- Livro Vivo permite somente administrador e coordenador. A pessoa autenticada fica registrada como autorizadora; cada transferência reúne cópias de um único Centro. A baixa registra o motivo `doação livro vivo`.
- Doação e retorno eventual aparecem como dois processos independentes no diagrama 04. Não existe promessa de que toda doação retornará; quando uma cópia retorna, a equipe registra o recebimento e a API a disponibiliza novamente, preservando o histórico.
- A recuperação é assistida, sem envio automático de e-mail. Somente pedidos elegíveis entram na fila, mas a resposta pública é genérica. Sem identidade confirmada, não se redefine a senha. O responsável pode encerrar a solicitação sem redefinição ou aguardar a confirmação; esse tratamento da fila foi condensado no diagrama.

## Verificação e origem

As imagens foram renderizadas e inspecionadas visualmente. A geração confere referências, conexões de início/fim, limites das raias/piscinas e ausência de fluxos de sequência entre piscinas diferentes. Os arquivos XML foram analisados para conferir a correspondência entre elementos e coordenadas. Isso não equivale a uma homologação em todos os modeladores BPMN.

A notação segue os conceitos da [especificação BPMN 2.0.2 da OMG](https://www.omg.org/spec/BPMN/2.0.2/) e as [regras de fluxo de sequência da OMG](https://www.omg.org/bpmn/Samples/Elements/SequenceFlowRules.htm). As regras do negócio vêm do código local, especialmente `backend/src/middlewares/sessao.js`, `backend/src/repositories/reservas.js`, `emprestimos.js`, `livro-vivo.js`, `recuperacao.js` e `autenticacao.js`.

O arquivo histórico `FLUXO-PROJETO.bpmn` na raiz foi preservado. Para esta apresentação, use os modelos desta pasta.

## Manutenção dos materiais

`gerar-diagramas.cjs` contém o modelo, os textos e as posições, gerando tanto SVG quanto BPMN a partir da mesma fonte. `modelo-diagramas.json` é a exportação dessa estrutura para consulta. Esses arquivos são ferramentas de documentação e não fazem parte da execução do sistema.

Para gerar novamente, é necessário Node.js e o pacote `sharp`. O gerador aceita o caminho de uma instalação já disponível, sem exigir alterações nas dependências da aplicação:

```text
node docs/diagramas/gerar-diagramas.cjs <caminho-do-pacote-sharp>
```

Depois de qualquer alteração, inspecione novamente as imagens e atualize o ZIP antes de compartilhar.
