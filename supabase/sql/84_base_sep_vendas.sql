-- 84 · Base da curva "Separações + Vendas a enviar" (22/12/2026)
-- sepva = separações do Seenc + vendas a enviar ainda não separadas (tela Vendas a enviar); vira o padrão.
-- O "sep" já salvo passa a ser lido como sepva (sem mexer nos dados); quem escolher só Separações fica gravado como sep_so.
alter table operacoes.rs_config drop constraint if exists rs_config_base_curva_check;
alter table operacoes.rs_config add constraint rs_config_base_curva_check check (base_curva = any (array['sep', 'sep_so', 'sepva', 'mix', 'api', 'seenc', 'auto']));
