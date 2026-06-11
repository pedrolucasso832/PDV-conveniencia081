# FDV Conveniencia 081 - Plano por fases

## Fase 1 - Base do aplicativo e MVP operacional local-first

Status: implementada neste repositório.

Entregas:

- Estrutura React + TypeScript + Vite.
- Estrutura Electron para abrir como aplicativo desktop.
- Persistencia local SQLite no desktop.
- Fallback `localStorage` apenas para desenvolvimento no navegador.
- Fila local de pendencias para sincronizacao futura.
- Login com perfis iniciais.
- Menu principal com controle visual por perfil.
- Dashboard administrativo.
- Produtos, categorias e fornecedores em cadastro inicial.
- Estoque com entradas, saídas, ajustes, perdas e devoluções.
- PDV com bipagem por codigo de barras, carrinho, desconto, pagamento e troco.
- Regra de caixa aberto antes da venda.
- Baixa automática de estoque na venda.
- Vendas finalizadas/canceladas sem exclusão definitiva.
- Caixa com abertura, sangria, suprimento e fechamento.
- Financeiro básico com contas a pagar e contas pagas.
- Relatórios básicos de vendas, estoque e financeiro.

Credenciais iniciais:

- `admin` / `admin081`
- `caixa` / `caixa081`
- `estoque` / `estoque081`
- `financeiro` / `financeiro081`

## Fase 2 - Sincronizacao e painel administrativo online

Objetivo: manter o PDV offline no computador e permitir consulta administrativa pelo celular.

Entregas:

- API online para receber dados sincronizados.
- Painel administrativo responsivo para celular.
- Envio da fila local de sincronizacao quando houver internet.
- Controle de conflitos simples por `deviceId` e data de alteracao.
- Hash de senha com algoritmo forte e salt individual.
- Rotina manual de backup.

## Fase 3 - Produto e estoque completo

Objetivo: fechar cadastros e rastreabilidade operacional.

Entregas:

- CRUD completo de categorias.
- CRUD completo de fornecedores.
- Edição avançada de produtos.
- Histórico detalhado por produto.
- Filtros de estoque baixo, sem estoque e validade.
- Importação inicial de produtos por planilha.

## Fase 4 - PDV e caixa profissional

Objetivo: preparar uso diário no balcão.

Entregas:

- Pagamento misto com divisão de valores.
- Fiado ligado a cliente.
- Comprovante simples.
- Permissões finas para cancelamento.
- Sangria/suprimento com motivo obrigatório.
- Fechamento com resumo por forma de pagamento.

## Fase 5 - Financeiro, clientes e fiado

Objetivo: consolidar gestão administrativa.

Entregas:

- Clientes.
- Limite de crédito.
- Saldo devedor.
- Pagamentos parciais.
- Relatório de fiado.
- Despesas recorrentes.
- Centro de custo/categoria financeira.

## Fase 6 - Relatórios, backup e instalador

Objetivo: entregar versão instalável.

Entregas:

- Exportação PDF.
- Exportação Excel.
- Backup automático diário.
- Log de ações importantes.
- Dashboard avançado.
- Geração do instalador Windows.
- Testes finais de operação.
