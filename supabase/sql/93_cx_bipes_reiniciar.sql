-- 29/12: reiniciar a Conferência Extra (aplicado em produção em 29/12)
alter table operacoes.cx_bipes add column if not exists arquivado_em timestamptz, add column if not exists arquivado_por text;
drop index if exists operacoes.cx_bipes_ok_unico;
create unique index if not exists cx_bipes_ok_unico on operacoes.cx_bipes (dia, loja, canal, envio) where resultado = 'ok' and arquivado_em is null;
