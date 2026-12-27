-- 87 · Índice para o último inventário de cada SKU (Avaliação de produtos, 27/12/2026)
create index if not exists seenc_acoes_tipo_loja_sku_dia on operacoes.seenc_acoes (tipo, cnpj_id, sku, dia);
