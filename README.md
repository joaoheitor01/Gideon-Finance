# Gideon Finance

Controle financeiro pessoal: entradas, saídas, gastos por categoria e carteira de investimentos em um só lugar.

**No ar:** https://gideon-finance.vercel.app

## O que faz

- **Visão geral:** saldo, taxa de poupança, comparação com o período anterior, fluxo mensal e gastos por categoria
- **Transações:** cadastro, edição, busca, filtros por período, tipo e categoria, e exportação em CSV
- **Investimentos:** ações, FIIs, ETFs, criptomoedas e renda fixa, com atualização de cotações
- **Conta:** e-mail e senha ou Google, recuperação de senha, tema claro e escuro

## Tecnologias

React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Supabase (PostgreSQL com RLS) e Vercel.

## Como rodar

Requer Node 20 ou mais novo.

```bash
npm install
cp .env.example .env   # preencha com os dados do seu projeto Supabase
npm run dev
```

`npm run dev` não executa a função `/api/market`. Para testar as cotações, use `npx vercel dev`.

| Comando | O que faz |
| --- | --- |
| `npm run build` | Verifica os tipos e gera a versão de produção |
| `npm test` | Roda os testes |

## Variáveis de ambiente

| Variável | Onde é usada |
| --- | --- |
| `VITE_SUPABASE_URL` | Navegador e servidor |
| `VITE_SUPABASE_ANON_KEY` | Navegador e servidor (chave pública; quem protege os dados é o RLS) |
| `BRAPI_TOKEN` | Só no servidor. Nunca use o prefixo `VITE_` nela |

## Organização

```
api/                 Função serverless de cotações (mantém o token fora do navegador)
src/lib/             Regras financeiras e formatação, sem React
src/services/        Acesso ao Supabase e à API de cotações
src/hooks/           Estado do servidor com TanStack Query
src/components/      Interface, separada por área
src/pages/           Telas
supabase/migrations/ Alterações do banco
```

## Autor

João Heitor Bertoloto, estudante de Engenharia da Computação no IFMT.
