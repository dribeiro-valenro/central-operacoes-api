-- 86 · Falta física com troca sugerida pela Logística (23/12/2026)
-- Quem lança a falta já escolhe, entre as variações com saldo, o par de troca que está na prateleira: o Comercial recebe a sugestão pronta.
alter table operacoes.va_faltas add column if not exists troca_sku text;
alter table operacoes.va_faltas add column if not exists troca_end text;
