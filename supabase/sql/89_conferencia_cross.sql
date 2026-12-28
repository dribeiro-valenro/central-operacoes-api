-- 28/12: Conferência Extra - Cross (aplicado em produção em 28/12)
alter table operacoes.va_itens add column if not exists envio text;
alter table operacoes.va_cargas add column if not exists cancelados jsonb;
create table if not exists operacoes.cx_bipes (
  id bigserial primary key,
  dia date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  loja text not null, canal text not null,
  codigo text not null, envio text, pedido text,
  resultado text not null,
  detalhe text, por text not null, em timestamptz not null default now());
create index if not exists cx_bipes_dia on operacoes.cx_bipes (dia, loja, canal);
create unique index if not exists cx_bipes_ok_unico on operacoes.cx_bipes (dia, loja, canal, envio) where resultado = 'ok';
alter table operacoes.cx_bipes enable row level security;
alter table operacoes.cx_bipes drop constraint if exists cx_bipes_resultado_check;
alter table operacoes.cx_bipes add constraint cx_bipes_resultado_check check (resultado in ('ok','cancelado','cancelar','troca','pendencia','outra_loja','fora','futura','repetido'));
