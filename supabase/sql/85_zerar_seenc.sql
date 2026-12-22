-- 85 · Zerar estoque também no Seenc (22/12/2026)
-- Falta física lançada à mão = o Seenc mostra saldo que não existe: além do OMIE e da plataforma, o estoque do Seenc precisa ser acertado.
alter table operacoes.va_zerar add column if not exists seenc_por text;
alter table operacoes.va_zerar add column if not exists seenc_em timestamptz;
