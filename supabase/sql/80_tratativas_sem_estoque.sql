-- 80 · Tratativas das vendas sem estoque (18/12/2026)
-- Por pedido (marketplace × loja × nº da venda × SKU): o Comercial decide (cancelar ou trocar por outra opção) e a Logística separa e dá o OK.
-- Etapas: aguardando (devolvida pela Logística) → cancelar (Comercial cancela no marketplace) | separar (Logística separa a troca) → concluido.
-- Sem registro = aguardando o Comercial. Guarda uma foto do item (SKU, qtd, envio, coleta) para continuar visível quando sair do relatório.
create table if not exists operacoes.va_tratativas (
  id            bigserial primary key,
  canal         text not null default 'meli',
  loja          text not null,
  pedido        text not null,
  sku           text not null,
  pacote        text,
  qtd           numeric,
  forma         text,
  coleta_dia    date,
  status        text not null check (status in ('aguardando', 'cancelar', 'separar', 'concluido')),
  zerar         boolean not null default false,   -- SKU sem estoque em nenhuma loja: antes de cancelar/separar, zerar o estoque no OMIE e no marketplace
  resultado     text check (resultado in ('cancelado', 'trocado')),
  sku_troca     text,
  endereco      text,
  obs           text,
  decidido_por  text, decidido_em  timestamptz,
  separado_por  text, separado_em  timestamptz,
  concluido_por text, concluido_em timestamptz,
  devolvido_por text, devolvido_em timestamptz, motivo_devolucao text,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (canal, loja, pedido, sku)
);
create index if not exists va_tratativas_status on operacoes.va_tratativas (status, concluido_em);
alter table operacoes.va_tratativas enable row level security;
revoke all on operacoes.va_tratativas from public, anon, authenticated;

-- zerar estoque no OMIE e no marketplace (por loja × SKU: vale para todos os pedidos do SKU). Etapa do quadro entre a decisão e a execução.
create table if not exists operacoes.va_zerar (
  loja     text not null,
  sku      text not null,
  omie_por text, omie_em timestamptz,
  mkt_por  text, mkt_em  timestamptz,
  primary key (loja, sku)
);
alter table operacoes.va_zerar enable row level security;
revoke all on operacoes.va_zerar from public, anon, authenticated;
