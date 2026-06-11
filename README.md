# FDV Conveniencia 081

Aplicativo desktop para gestao de conveniencia com produtos, estoque, PDV, caixa, financeiro e relatorios.

## Fase atual

A Fase 1 esta implementada como MVP funcional em HTML, CSS e JavaScript puro, com estrutura Electron e persistencia local-first.

No Electron, os dados sao salvos em um arquivo SQLite local chamado `fdv-081.sqlite`, dentro da pasta de dados do aplicativo no Windows. Ao rodar no navegador com Vite, o app usa `localStorage` apenas como fallback de desenvolvimento.

## Como rodar

Instale as dependencias:

```bash
npm install
```

Rode no navegador:

```bash
npm run dev
```

Rode como aplicativo desktop:

```bash
npm run desktop
```

No modo desktop, a tela `Configuracoes` mostra o caminho do banco SQLite local e a quantidade de alteracoes pendentes para sincronizacao futura.

Gere build web:

```bash
npm run build
```

Valide login e dashboard com Chrome headless:

```bash
npm run verify:app
```

## Login inicial

- `admin` / `admin081`
- `caixa` / `caixa081`
- `estoque` / `estoque081`
- `financeiro` / `financeiro081`

## Proximas fases

O plano completo esta em `docs/FASES.md`.

O schema SQLite planejado para a Fase 2 esta em `docs/database-schema.sql`.
