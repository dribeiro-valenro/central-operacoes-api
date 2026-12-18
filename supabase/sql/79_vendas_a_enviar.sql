-- 79 · Vendas a enviar (marketplaces) — 18/12/2026
-- Relatório de vendas do Mercado Livre subido à mão, um por loja. O portal lê o arquivo no navegador e grava só
-- pedido, pacote, data da venda, SKU, quantidade, forma de envio (coleta/flex), situação e data da coleta.
-- NADA do comprador (nome, CPF, endereço) chega ao banco. Full fica de fora. Cada upload substitui o anterior da loja/canal.

create table if not exists operacoes.va_cargas (
  id          bigserial primary key,
  canal       text not null default 'meli',
  loja        text not null,
  gerado_em   timestamptz,                 -- hora em que o marketplace gerou o relatório ("Status das suas vendas em ... às 11:39")
  enviado_em  timestamptz not null default now(),
  enviado_por text,
  arquivo     text,
  itens       int not null default 0,
  unidades    numeric not null default 0,
  resumo      jsonb                        -- contagens do que ficou de fora (Full, devoluções, outros status)
);
create index if not exists va_cargas_loja on operacoes.va_cargas (canal, loja, id desc);

create table if not exists operacoes.va_itens (
  id         bigserial primary key,
  carga_id   bigint not null references operacoes.va_cargas (id) on delete cascade,
  pedido     text not null,                -- N.º de venda
  pacote     text,                         -- n.º do pacote (venda de vários produtos), quando houver
  venda_em   timestamptz,
  sku        text not null,
  qtd        numeric not null,
  forma      text not null check (forma in ('coleta', 'flex')),
  situacao   text,
  coleta_dia date
);
create index if not exists va_itens_carga on operacoes.va_itens (carga_id);
create index if not exists va_itens_sku on operacoes.va_itens (sku);

-- achar rápido se o pedido do marketplace já foi separado no Seenc
create index if not exists seenc_acoes_sep_pedido_mkt on operacoes.seenc_acoes (cnpj_id, pedido_mkt) where tipo = 'separacao';

alter table operacoes.va_cargas enable row level security;
alter table operacoes.va_itens enable row level security;
revoke all on operacoes.va_cargas, operacoes.va_itens from public, anon, authenticated;

-- 79b · 18/12 tarde: justificativa por loja × SKU (casos sem estoque, vão no resumo para o comercial)
create table if not exists operacoes.va_justificativas (
  loja  text not null,
  sku   text not null,
  texto text not null,
  por   text,
  em    timestamptz not null default now(),
  primary key (loja, sku)
);
alter table operacoes.va_justificativas enable row level security;
revoke all on operacoes.va_justificativas from public, anon, authenticated;

-- 79c · 18/12: conferência física do endereço sugerido para troca (o estoque ainda está em inventário: nem todo saldo é real)
create table if not exists operacoes.va_conferencias (
  loja   text not null,
  pos    text not null,
  sku    text not null,
  existe boolean not null,
  por    text,
  em     timestamptz not null default now(),
  primary key (loja, pos, sku)
);
alter table operacoes.va_conferencias enable row level security;
revoke all on operacoes.va_conferencias from public, anon, authenticated;
