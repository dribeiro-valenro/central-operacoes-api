-- 29/12: Gestão - Estoque › Solicitação Inventários (aplicado em produção em 29/12)
create table if not exists operacoes.inv_solicitacoes (
  id bigserial primary key,
  loja text not null default 'DIGOS',
  sku_pai text not null,
  skus text[],
  motivo text,
  status text not null default 'solicitado' check (status in ('solicitado','realizado','omie','plataformas','comercial','cancelado')),
  solicitado_por text not null, solicitado_em timestamptz not null default now(),
  realizado_por text, realizado_em timestamptz,
  omie_por text, omie_em timestamptz,
  plataformas_por text, plataformas_em timestamptz,
  comercial_por text, comercial_em timestamptz,
  cancelado_por text, cancelado_em timestamptz,
  historico jsonb not null default '[]'::jsonb,
  atualizado_em timestamptz not null default now());
create index if not exists inv_solic_status on operacoes.inv_solicitacoes (status, solicitado_em);
alter table operacoes.inv_solicitacoes enable row level security;
