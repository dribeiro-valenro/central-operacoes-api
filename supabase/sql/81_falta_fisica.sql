-- 81 · Falta física lançada à mão (21/12/2026)
-- O Seenc mostra saldo, mas o par não está na prateleira. Quem separa lança pedido + loja + SKU; a tela Vendas a enviar passa a tratar
-- esse SKU (naquela loja) como SEM ESTOQUE: entra no quadro do Comercial com sugestões de troca. Vale até alguém remover.
create table if not exists operacoes.va_faltas (
  id        bigserial primary key,
  canal     text not null default 'meli',
  loja      text not null,
  pedido    text not null,
  sku       text not null,
  qtd       numeric not null default 1,
  obs       text,
  por       text,
  em        timestamptz not null default now(),
  removido_por text, removido_em timestamptz
);
create unique index if not exists va_faltas_ativa on operacoes.va_faltas (canal, loja, pedido, sku) where removido_em is null;
alter table operacoes.va_faltas enable row level security;
revoke all on operacoes.va_faltas from public, anon, authenticated;
