-- 78 · Pesquisa EAN: cadastro de produtos no layout de importação da Weesu (aba Produto + aba Variações) — 17/12/2026
-- Colunas novas para filtrar na tela; o resto da planilha fica em "dados" (sai no Excel). Custo/preço: a API só mostra a quem edita a Pesquisa EAN.
begin;
alter table operacoes.cad_produtos
  add column if not exists sku_pai text, add column if not exists cor text, add column if not exists tamanho text, add column if not exists referencia text,
  add column if not exists ativo boolean, add column if not exists imagem text, add column if not exists categoria text, add column if not exists grupo text,
  add column if not exists departamento text, add column if not exists fornecedor text, add column if not exists genero text,
  add column if not exists custo numeric, add column if not exists preco numeric, add column if not exists id_weesu text, add column if not exists dados jsonb;
create index if not exists cad_produtos_gtin_idx on operacoes.cad_produtos (gtin);
create index if not exists cad_produtos_pai_idx on operacoes.cad_produtos (cnpj_id, sku_pai);
commit;
