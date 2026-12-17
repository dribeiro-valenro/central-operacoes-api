-- 76 · Gestão do time › Apontamentos de ponto › Espelho de ponto (16/12/2026)
-- Folha de ponto exportada do sistema de ponto (1 arquivo .xls por funcionário), lida NO NAVEGADOR.
-- LGPD: CPF, CTPS e série NÃO sobem: só nome, cargo, admissão, quadro de horários, batidas e ocorrências.
-- Cada upload substitui os dias do período do arquivo daquela pessoa.
-- Rodar no SQL Editor do Supabase (uma vez), ANTES de publicar a operacoes-api nova.
begin;

create table if not exists operacoes.ponto_folhas (
  pessoa         text primary key,                 -- nome como vem no relatório de ponto (MAIÚSCULAS)
  pessoa_id      bigint references operacoes.oo_pessoas (id) on delete set null,   -- de-para com o One-on-One
  cargo          text,
  admissao       date,
  quadro         jsonb,                            -- horário contratual por dia da semana: {"1":["08:00-12:00","13:00-18:00"], ...}
  periodo_ini    date,
  periodo_fim    date,
  arquivo        text,
  enviado_em     timestamptz not null default now(),
  enviado_por    text
);

create table if not exists operacoes.ponto_batidas (
  pessoa         text not null references operacoes.ponto_folhas (pessoa) on update cascade on delete cascade,
  dia            date not null,
  batidas        text[] not null default '{}',     -- "07:55","12:15","13:18","18:03" (na ordem)
  manuais        boolean[] not null default '{}',  -- batida marcada (m) no relatório = lançada à mão
  ocorrencia     text,                             -- FERIAS, FERIADO, ABONO, DECLARAÇÃO COMPARECIMENTO…
  trabalhadas_min int,
  abono_min      int,
  previstas_min  int,
  saldo_min      int,
  primary key (pessoa, dia)
);
create index if not exists ponto_batidas_dia_idx on operacoes.ponto_batidas (dia);

alter table operacoes.ponto_folhas  enable row level security;
alter table operacoes.ponto_batidas enable row level security;
revoke all on operacoes.ponto_folhas, operacoes.ponto_batidas from public, anon, authenticated;

commit;
