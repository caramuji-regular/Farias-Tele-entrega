# Farias Tele Rações — loja virtual

Loja virtual com tele-entrega de rações e produtos pet, com painel administrativo próprio.
React 18 + Vite, Supabase (banco, autenticação e armazenamento de imagens).

<p align="center">
  <img src="docs/previa-loja.jpg" alt="Página inicial da loja Farias Tele Rações no computador" width="78%">
  &nbsp;
  <img src="docs/previa-celular.jpg" alt="Página inicial da loja no celular" width="18%">
</p>

- **Loja**: `/` (página inicial, catálogo, produto, carrinho, checkout, acompanhamento de pedido e páginas institucionais)
- **Painel**: `/admin` (acesso restrito à equipe)

## Como rodar

```bash
npm install
cp .env.example .env   # preencha com a URL e a chave PÚBLICA do Supabase
npm run dev
```

Variáveis (`.env`):

| Variável | O que é |
|---|---|
| `VITE_SUPABASE_URL` | URL do projeto Supabase |
| `VITE_SUPABASE_ANON_KEY` | Chave **pública** (anon/publishable). Nunca use a `service_role` no front-end |
| `VITE_LOJA_SLUG` | Loja exibida em `/` (padrão `farias`) |

Build de produção: `npm run build` (saída em `dist/`). O `vercel.json` já redireciona as rotas para o `index.html`.

## Estrutura

```
src/
  app/            rotas e layout da loja
  components/     ui/ (modal, campos, estados), layout/, home/, produto/, admin/
  config/         variáveis de ambiente e limites (fotos, tamanho de imagem)
  context/        loja (catálogo), carrinho, autenticação, avisos
  hooks/          useAsync, useDebounce, useTitulo…
  integrations/   supabase (cliente e storage), whatsapp, pagamentos (gateway futuro)
  lib/            formatação, preços, status, mensagens de erro
  pages/loja/     páginas da loja
  pages/admin/    painel (carregado só quando alguém abre /admin)
  services/       acesso a dados da loja e do painel
  styles/         tokens (cores/tipografia), base, componentes, loja, admin
supabase/migrations/   esquema, regras de segurança e funções do banco
```

## Banco de dados (Supabase)

Aplique as migrações em ordem no SQL Editor (ou `supabase db push`). `002_seed_demo.sql` é só para ambiente de demonstração; **não** rode em produção.
No projeto atual já estão aplicadas: 001, 003 a 014.

Segurança:
- Todas as tabelas com RLS. Visitantes só leem o que está publicado; a equipe só acessa a própria loja (`minha_loja()`).
- Pedidos, estoque e pagamentos só mudam por funções do banco (`criar_pedido`, `atualizar_status_pedido`, `ajustar_estoque`…), que recalculam preços e validam estoque no servidor — o navegador nunca define o valor do pedido.
- Imagens no bucket `produtos`: leitura pública, envio apenas pela equipe e só na pasta da própria loja; JPG/PNG/WebP até 5 MB.

### Criar o usuário do painel

1. Supabase → Authentication → Users → **Add user** (e-mail e senha, marque “auto confirm”).
2. No SQL Editor:
   ```sql
   insert into usuarios (id, loja_id, papel, nome)
   values ('<id do usuário>', (select id from lojas where slug = 'farias'), 'admin', 'Seu nome');
   ```
   Papéis: `admin` (tudo, inclusive renomear a loja) e `gerente`.

## Pedidos e WhatsApp

O cliente finaliza o pedido no site (gravado no banco, com número) e, na confirmação, envia o resumo pronto para o WhatsApp da loja. A equipe acompanha e atualiza o status em **Painel → Pedidos** (Recebido → Em preparação → Enviado → Concluído); o cliente consulta em “Acompanhar pedido”.

## Pagamentos

Hoje as formas são combinadas com a loja (PIX, dinheiro, cartão na entrega) e ativadas em **Configurações → Pagamento**. Nenhum pagamento é simulado.
Para pagamento online, veja `src/integrations/pagamentos/index.js`: a cobrança deve ser criada por uma Edge Function do Supabase (com a chave secreta do gateway guardada lá) e confirmada por webhook — nunca pelo navegador.

## Pendências da loja (preencher no painel)

- Produtos, fotos e preços reais (Produtos) e marcas (Marcas)
- WhatsApp, endereço, e-mail, logotipo (Configurações → Loja e contato)
- Textos de Sobre, trocas, privacidade e termos (Configurações → Textos). Enquanto vazios, privacidade e termos mostram um **texto-modelo** identificado como tal
- Razão social e CNPJ (Configurações → Dados comerciais)
- Categoria “Medicamentos e outros” está criada **oculta**: publique em Categorias se a loja vender
- Supabase: ativar “Leaked password protection” em Authentication → Policies
