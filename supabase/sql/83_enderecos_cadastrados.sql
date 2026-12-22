-- 83 · Endereços cadastrados no Seenc (22/12/2026)
-- Cadastros › Endereços › Endereços de estoque › Exportar planilha (todos os registros), um arquivo por loja (Digos: armazém "Galpão";
-- Cacal e D'Rosa: "Padrão"). Baixado pelo robô (botão na Gestão - Estoque) ou subido à mão. Cada carga substitui a da loja.
-- Serve de base para o % de inventário: todos os prédios cadastrados e ATIVOS, com ou sem saldo (antes: prédios com saldo + croqui do Layout).
-- Não guarda quem criou/imprimiu/alterou (nomes de pessoas): só o endereço e as características dele.
create table if not exists operacoes.est_enderecos_cad (
  cnpj_id      text not null,
  endereco     text not null,          -- AR2-BL2-RUA2-P26-A3 (mesmo formato do estoque por posição)
  predio       text not null,          -- AR2-BL2-RUA2-P26
  tipo         text,                   -- Padrão / Pulmão
  armazem      text,
  ativo        boolean not null default true,
  bloco        text, rua text, num_predio text, andar text, apto text,
  permite_sep  text,
  skus         int,
  unidades     numeric,
  primary key (cnpj_id, endereco)
);
create index if not exists est_enderecos_cad_predio on operacoes.est_enderecos_cad (cnpj_id, predio) where ativo;
create table if not exists operacoes.est_enderecos_cargas (
  id       bigserial primary key,
  cnpj_id  text not null,
  em       timestamptz not null default now(),
  por      text,
  arquivo  text,
  linhas   int,
  ativos   int
);
alter table operacoes.est_enderecos_cad enable row level security;
alter table operacoes.est_enderecos_cargas enable row level security;
revoke all on operacoes.est_enderecos_cad from public, anon, authenticated;
revoke all on operacoes.est_enderecos_cargas from public, anon, authenticated;
