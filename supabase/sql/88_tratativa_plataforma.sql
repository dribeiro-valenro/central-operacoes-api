-- 28/12: baixa pelo relatório da plataforma (aplicado em produção em 28/12)
alter table operacoes.va_tratativas add column if not exists plataforma_em timestamptz;
comment on column operacoes.va_tratativas.plataforma_em is '28/12: hora do relatório da plataforma (a enviar) em que o pedido já não aparecia: baixa confirmada na plataforma';
