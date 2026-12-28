-- 28/12: prova para a baixa pela plataforma (aplicado em produção em 28/12)
alter table operacoes.va_cargas add column if not exists vistos jsonb;
