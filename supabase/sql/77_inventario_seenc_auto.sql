-- 77 · Gestão - Estoque › Inventários: fichas criadas sozinhas a partir do inventário finalizado no Seenc (17/12/2026)
-- origem: 'manual' (lançado na central) ou 'seenc' (robô). seenc_chave = loja|dia|endereço: garante que a mesma contagem não entra 2 vezes.
-- Rodar no SQL Editor do Supabase (uma vez), ANTES de publicar a operacoes-api nova.
begin;
alter table operacoes.est_inventarios add column if not exists origem text not null default 'manual';
alter table operacoes.est_inventarios add column if not exists seenc_chave text;
create unique index if not exists est_inventarios_seenc_chave_idx on operacoes.est_inventarios (seenc_chave) where seenc_chave is not null;
commit;
