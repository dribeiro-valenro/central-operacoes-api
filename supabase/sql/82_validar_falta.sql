-- 82 · Tratativas: validação da Logística antes do Comercial (21/12/2026)
-- Pedido sem estoque entra primeiro em "Validar falta" (Logística confere a prateleira). Confirmado → Aguardando o Comercial;
-- achou o par → concluído com resultado 'achado' (segue a separação normal). Falta física lançada à mão já nasce validada.
alter table operacoes.va_tratativas add column if not exists validado_por text, add column if not exists validado_em timestamptz;
alter table operacoes.va_tratativas drop constraint if exists va_tratativas_resultado_check;
alter table operacoes.va_tratativas add constraint va_tratativas_resultado_check check (resultado in ('cancelado', 'trocado', 'achado'));
