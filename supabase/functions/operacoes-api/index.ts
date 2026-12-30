// =====================================================================
// Valenro · Central de Operações · Edge Function: operacoes-api
// ---------------------------------------------------------------------
// Única porta de entrada do portal. Faz o login (Supabase Auth),
// confere o perfil em operacoes.usuarios_portal e devolve os dados.
// O portal NÃO recebe nenhuma chave do Supabase.
//
// Publicar com "Verify JWT" DESLIGADO (a própria função valida o token).
//
// Rotas (prefixo .../functions/v1/operacoes-api):
//   POST /login        { login, senha }   -> sessão
//   POST /refresh      { refresh_token }  -> sessão renovada
//   GET  /me
//   GET  /cnpjs
//   GET  /pessoas                    usuários do portal, colaboradores do WMS, histórico (tela pessoas: ver)
//   POST /pessoas/usuario            criar/alterar login, perfil, permissões, senha    (tela pessoas: editar)
//   POST /pessoas/colaborador        função no WMS (operacional, lider, apoio, gestao) (tela pessoas: editar)
//   GET  /full?ini=&fim=             envios Full com expedição no período; sem período: abertos + últimos 45 dias (tela full: ver)
//   GET  /full/eventos?id=N          histórico de um envio                            (tela full: ver)
//   POST /full/envio                 criar (gerir) / alterar envio (editar; plano, loja, pedido e data: gerir)
//   POST /full/envio/excluir         { id }                                           (tela full: gerir)
//   POST /full/coleta                incluir/alterar coleta                           (tela full: editar)
//   POST /full/coleta/excluir        { id }                                           (tela full: editar)
//   POST /full/config                { m3_por_par } m³ por par dos próximos envios     (tela full: gerir)
//   GET  /consolidado?ini=&fim=      produção do time no período (FULL por etapa)       (tela produtividade: ver)
//   GET  /cross/indicadores?ini=&fim=&loja=&base=cross|full|sem_canal|todos&bloco=&operador=  separação do Cross pelo relatório do Seenc (tela produtividade: ver)
//   GET  /alocacao?data=             planejamento do dia + envios em aberto + ritmos    (tela alocacao: ver)
//   GET  /comercial?de=AAAA-MM&ate=  metas, janelas, calendário, veículos e realizado (tela full_comercial: ver)
//   POST /comercial/salvar           { tipo: meta|mes|bloqueio|dias_semana|veiculo|veiculo_excluir, ... } (full_comercial: editar)
//   POST /alocacao/salvar            { data, doc, versao }                              (tela alocacao: editar)
//   GET  /dimensionamento?semana=    time necessário x meta da semana + volumes do sistema (tela alocacao: ver)
//   POST /dimensionamento/salvar     { semana, doc, versao }                            (tela alocacao: editar)
//   POST /pessoas/perfil {id?, nome, descricao, permissoes} · /pessoas/perfil/excluir {id}   (tela pessoas: editar + ser admin)
//   GET  /mkt?dias=30 (quadro) | /mkt?de=AAAA-MM-DD&ate=AAAA-MM-DD (lista/histórico) · /mkt/detalhe?id=   pares emprestados ao Marketing                     (tela mkt: ver)
//   GET  /mkt/estoque?itens=LOJA~SKU~COR~NUM,…   endereços com saldo (último estoque do Seenc), maior primeiro          (tela mkt: ver)
//   GET  /mkt/busca?loja=&q=   SKUs com saldo no último estoque do Seenc (lista do campo SKU da solicitação)                   (tela mkt: ver)
//   POST /mkt/solicitacao (editar) · /mkt/acao {id, acao: separar|entregar|devolver|realocar|cancelar|voltar} (gerir; cancelar a própria: editar)
//   GET  /seenc/resumo?mes=AAAA-MM&tipo=separacao   cobertura dos uploads por dia e loja + totais por operador (tela seenc: ver)
//   POST /seenc/carga {tipo, cnpj_id, periodo_ini, periodo_fim, arquivo, linhas} → id · /seenc/carga/linhas {carga_id, linhas[≤2000]}
//        /seenc/carga/fim {carga_id} · /seenc/carga/excluir {carga_id}                       (tela seenc: editar)
//   (17/12/2026: /separacao e /separacao/coletar saíram com a Inteligência de Separação; a API Weesu não é mais usada)
//   GET  /insumos · /insumos/item?id|codigo · /insumos/movs?de&ate (ver) · POST /insumos/mov {item_id, tipo, qtd|contado, custo_unit, nf, fornecedor, pedido, lote, so_custo, data, obs} · /insumos/nf {data, nf, fornecedor, pedido, so_custo, itens[{item_id, qtd, custo_unit, lote}]} (editar)
//        · GET /insumos/nf?nf&fornecedor (ver) · POST /insumos/item · /insumos/mov/editar {id, …} · /insumos/mov/excluir {id} · /insumos/nf/editar {data, nf, fornecedor, pedido, so_custo, linhas[{id, qtd, custo_unit, lote, excluir} | {novo, item_id, qtd, custo_unit, lote}]} (gerir)
//   GET  /estoque?loja=todas · /estoque/busca?loja&q · POST /estoque/enderecos {loja, posicoes[]} (tela estoque: ver) · POST /estoque/inventario {loja, posicoes[], data, pessoa (login), obs} (editar)
//        · GET /estoque/mapa?bloco=1 (ver) · POST /estoque/bloqueio {bloco, rua, predios[], motivo} · /estoque/bloqueio/liberar {ids} · /estoque/marca {pai, marca} · /estoque/capacidade {bloco, cap_padrao} (editar)
//        · GET /estoque/inventarios?de&ate (ver) · POST /estoque/inventario/itens {ids} (ver) · /estoque/inventario/editar {ids, data?, pessoa?} · /estoque/inventario/excluir {ids} (editar)
//   GET  /vendafunc · /vendafunc/estoque?loja&q · /vendafunc/financeiro?de&ate · /vendafunc/resumo?de=AAAA-MM&ate=AAAA-MM   Venda Funcionários (quadro, estoque para escolher o par, parcelas)
//   POST /vendafunc/salvar · /vendafunc/status {id, status: separado|entregue|cancelado|voltar} · /vendafunc/baixa {parcela_id, pago_em, valor | estornar}
//   GET  /vendas-abertas?loja=todas|DIGOS   vendas Coleta/Flex do marketplace ainda a enviar × saldo físico do Seenc (vendas_abertas: ver)
//   POST /vendas-abertas/tratativa {acao, canal, loja, pedido, sku, ...}   pedido sem estoque: confirmar | achou (Logística valida a falta 1º)
//        · cancelar | trocar (vendas_trat editar) · cancelado (vendas_trat editar)
//        · separado | devolver (vendas_abertas editar) · voltar (vendas_trat editar) — quadro Comercial → Logística
//   POST /vendas-abertas/falta {canal, loja, pedido, sku, qtd, obs} | {id, remover:true} — falta física lançada à mão (vendas_abertas editar)
//   POST /vendas-abertas/zerar {loja, sku, sistema: omie|mkt, feito} — estoque zerado no OMIE / no marketplace (vendas_trat ou vendas_abertas editar)
//   POST /vendas-abertas/conferir {loja, pos, sku, existe: true|false|null} (editar) — confirma no físico o endereço sugerido para troca
//   POST /vendas-abertas/justificativa {loja, sku, texto} (editar) · a lista traz também sugestões de troca (mesmo modelo, nº igual/+1) para o que não tem estoque
//   POST /vendas-abertas/upload {canal, loja, gerado_em, arquivo, itens[≤5000], resumo}   relatório de vendas do ML, só colunas sem dado do comprador (editar)
//   GET  /ressuprimento?loja=DIGOS&dias=28   curva A/B × estoque da área de ressuprimento: o que repor e o que devolver (tela ressuprimento: ver)
//   POST /ressuprimento/arquivo {cnpj_id, sync_id?, linhas[≤5000], fim}   estoque pelo arquivo do Seenc (plano B) · /ressuprimento/config (editar)
//   POST /ressuprimento/vendas {cnpj_id, mes:'AAAA-MM', inicio, fim, linhas[≤5000]}   relatório "Vendas por variação" do Seenc → base da curva (editar)
//   GET  /picking?de=AAAA-MM-DD&ate=AAAA-MM-DD   mapa de separação: itens → posição, pedidos, estoque por rua, importações (tela seenc: ver)
//   POST /picking/carga {cnpj_id, itens[], pedidos[], estoque_rua[], arquivos} importação do dia de uma loja · /picking/excluir {de, ate, cnpj_id?} (tela seenc: editar)
//   GET  /layout                     blocos, versões e catálogo de objetos do layout do galpão (tela layout: ver)
//   GET  /layout/versao?id=          planta de uma versão (objetos colocados) + histórico do bloco (tela layout: ver)
//   POST /layout/bloco | /layout/bloco/excluir | /layout/tipo | /layout/tipo/excluir (tela layout: editar)
//   POST /layout/versao/salvar | /layout/versao/nova | /layout/versao/acao (renomear, principal, excluir) (tela layout: editar)
//   POST /full/janela_padrao         { ini, fim, tolerancia_min, dias } janela padrão da coleta FULL (tela full: gerir)
//   GET  /crachas                    pessoas para crachá (nome, foto, nome do crachá, faixa) (tela pessoas: ver)
//   POST /crachas/salvar             { chave, nome_exibir, faixa } ou avulso { nome, faixa } (tela pessoas: editar)
//   POST /crachas/foto               { chave, foto, foto_mini } (tela pessoas: editar)
//   POST /crachas/excluir            { chave } desativa crachá avulso (tela pessoas: editar)
//   GET  /cross/janelas              janelas combinadas (corte e coleta) por marketplace e loja (tela cross: ver)
//   POST /cross/janela               criar/alterar janela (encerrar_anteriores: true troca a vigente) (tela cross: gerir)
//   POST /cross/janela/excluir       { id } desativa a janela                           (tela cross: gerir)
//   GET  /full/divergencias?envio_id=N | ?abertas=1  divergências da separação          (tela full: ver)
//   POST /full/divergencia           apontar/alterar divergência                        (tela full: editar)
//   POST /full/divergencia/acao      { id, acao: meli|wms|desfazer_meli|desfazer_wms|cancelar } (corrigir: full_plan editar)
//   GET  /full/recebimento?envio_id=N recebimento no MELI de um envio                   (tela full: ver)
//   POST /full/recebimento           salvar recebimento no MELI (CSV + histórico + tarifas) (tela full: editar)
//   GET  /full/recebimentos?ini=&fim= recebimentos do período (indicadores)             (tela full: ver)
//   GET  /full/planos?ini=&fim=      coletas planejadas (padrão: em andamento + 60 dias) (tela full_plan: ver)
//   GET  /full/plano?id=N            coleta planejada com itens e histórico            (tela full_plan: ver)
//   GET  /full/catalogo              MLB + produto + cor já usados (autocompletar)     (tela full_plan: ver)
//   POST /full/plano/salvar          criar/alterar rascunho                            (tela full_plan: editar)
//   POST /full/plano/acao            { id, acao: enviar|puxar|duplicar|cancelar (editar) · devolver|aprovar (gerir) }
//                                    aprovar cria o envio "Programado" na aba Envios
//   GET  /full/plano/itens?envio_id=N itens planejados de um envio (separação)       (tela full: ver)
//   GET  /cross?ini=&fim=            coletas CROSS do período (padrão: hoje)          (tela cross: ver)
//   GET  /cross/coleta?id=N          coleta com assinatura e histórico                (tela cross: ver)
//   POST /cross/coleta               criar/alterar coleta (assinada: só gerir)        (tela cross: editar)
//   POST /cross/coleta/excluir       { id }                                           (tela cross: gerir)
//   GET  /motoristas                 cadastro único de motoristas (CROSS e Full)       (tela motoristas: ver)
//   POST /motorista                  criar/alterar motorista                          (tela motoristas: editar)
//   GET  /oo?rodada=N                painel do time (dados pessoais só a partir de "ver") (tela oo: resumo)
//   GET  /oo/conversa?rodada=&pessoa= tudo de uma pessoa na rodada + arquivos da ficha  (tela oo: ver)
//   GET  /oo/compilado?rodada=N      pontos da rodada (no nível "resumo", sem nomes)   (tela oo: resumo)
//   POST /oo/salvar  { registro, ... }  pessoa | conversa | ponto | meta | acomp (editar) · rodada | area | setor (gerir)
//   POST /oo/excluir { registro, id }   ponto | meta | acomp | arquivo                    (tela oo: editar)
//   POST /oo/arquivo (multipart: pessoa_id, descricao, arquivo)  envia para a ficha  (tela oo: editar)
//   GET  /oo/arquivo?id=N            link temporário (1 min) para abrir o arquivo      (tela oo: ver)
//   ONE-ON-ONE: ninguém tem acesso por padrão (nem admin). Só quem tem "gerir" nele pode liberar para outra pessoa.
//
// Permissões: cada perfil tem um modelo (MODELOS) e cada pessoa pode ter exceções
// (coluna usuarios_portal.permissoes). A checagem é feita AQUI, em toda chamada;
// esconder o menu no portal é só conveniência.
//
// Secrets: OPERACOES_CRON_SECRET (agendamentos do pg_cron: disparo do robô do Seenc).
// OPERACOES_ROBO_SECRET: segredo do robô do GitHub Actions que sobe o relatório "Ações de usuários" do Seenc (/robo/seenc/carga…).
// (17/12/2026: WEESU_CRED_* não são mais lidas — a API Weesu saiu; podem ser apagadas dos Secrets.)
// SUPABASE_SECRET_KEYS (ou SUPABASE_SERVICE_ROLE_KEY) já vem pronto: usado só para criar login e trocar senha.
// Opcional: OPERACOES_DOMINIO_LOGIN (padrão op.valenro.local), usado para
// quem entra só com usuário/PIN: "arthur.magdaleno" -> arthur.magdaleno@op.valenro.local
// SUPABASE_URL, SUPABASE_PUBLISHABLE_KEYS (ou SUPABASE_ANON_KEY) e SUPABASE_DB_URL já vêm prontos.
// =====================================================================
import postgres from 'npm:postgres@3.4.4';
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const HIST_INICIO = '2026-01-01';
const MAX_DIAS = 400;
const DOMINIO = Deno.env.get('OPERACOES_DOMINIO_LOGIN') || 'op.valenro.local';

/* ---------- telas e permissões ---------- */
// Catálogo de telas que exigem permissão. Ao criar uma tela nova no portal, incluir aqui.
const TELAS: Record<string, { nome: string; grupo: string; niveis: string[] }> = {
  produtividade: { nome: 'Produção do time', grupo: 'Logística · Indicadores', niveis: ['ver', 'editar'] },   // editar = vê os números por pessoa
  separacao:     { nome: 'Inteligência de Separação', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar'] },
  ressuprimento: { nome: 'Ressuprimento - Cross', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar'] },
  estoque:       { nome: 'Gestão - Estoque', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar'] },
  insumos:       { nome: 'Gestão - Insumos', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar', 'gerir'] },
  full:          { nome: 'Gestão - FULL', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar', 'gerir'] },
  full_plan:     { nome: 'Planejamento - FULL', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar', 'gerir'] },
  full_comercial: { nome: 'Planejamento comercial - FULL', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar'] },
  cross:         { nome: 'Gestão - CROSS', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar', 'gerir'] },
  abandono:      { nome: 'Abandono de pedidos', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar', 'gerir'] },
  layout:        { nome: 'Layout do galpão', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar'] },
  seenc:         { nome: 'Dados do Seenc (upload)', grupo: 'Logística · Indicadores', niveis: ['ver', 'editar'] },
  motoristas:    { nome: 'Cadastro de motoristas', grupo: 'Logística · Cadastros', niveis: ['ver', 'editar'] },
  oo:            { nome: 'One-on-One', grupo: 'Gestão do time', niveis: ['resumo', 'ver', 'editar', 'gerir'] },
  ponto:         { nome: 'Apontamentos de ponto', grupo: 'Gestão do time', niveis: ['ver', 'editar', 'gerir'] },
  alocacao:      { nome: 'Alocação do time', grupo: 'Gestão do time', niveis: ['ver', 'editar'] },
  mkt:           { nome: 'Marketing (Solicitações)', grupo: 'Marketing', niveis: ['ver', 'editar', 'gerir'] },
  vendas_trat:   { nome: 'Vendas sem estoque · decisão do Comercial', grupo: 'Comercial', niveis: ['ver', 'editar', 'gerir'] },   // gerir: APROVA trocar/cancelar (23/12: só quem for escolhido, ex.: Ana); editar: confirma o cancelamento na plataforma e zera
  vendas_abertas: { nome: 'Vendas a enviar (marketplaces)', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar'] },   // editar: sobe o relatório de vendas
  pesq_ean:      { nome: 'Pesquisa EAN', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar'] },   // ver: bipar e consultar · editar: subir o cadastro de produtos
  transf:        { nome: 'Gestão - Transferências', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar', 'gerir'] },   // editar: lança e avança etapas · gerir: cancela e volta etapa
  vendafunc:     { nome: 'Venda Funcionários (quadro)', grupo: 'Comercial', niveis: ['ver', 'editar', 'gerir'] },        // ver: quadro sem valores · editar: Separado/Entregue · gerir: lança com valores
  vendafunc_fin: { nome: 'Venda Funcionários (financeiro)', grupo: 'Comercial', niveis: ['ver', 'editar'] },              // ver: valores e parcelas · editar: dá baixa
  inv_solic:     { nome: 'Gestão - Estoque · Solicitação de inventários', grupo: 'Logística · Ferramentas', niveis: ['ver', 'editar', 'gerir'] },   // 29/12 · editar: avança Realizado/OMIE/Plataformas · gerir: solicita, valida (Comercial), volta e cancela
  pessoas:       { nome: 'Pessoas e acessos', grupo: 'Administração', niveis: ['ver', 'editar'] },
};
// O que cada perfil recebe por padrão
const MODELOS: Record<string, Record<string, string>> = {
  admin:       { inv_solic: 'gerir', vendas_trat: 'editar', vendas_abertas: 'editar', insumos: 'gerir', estoque: 'editar', vendafunc: 'gerir', vendafunc_fin: 'editar', separacao: 'editar', ressuprimento: 'editar', produtividade: 'editar', full: 'gerir', full_plan: 'gerir', full_comercial: 'editar',  cross: 'gerir',  abandono: 'gerir',  layout: 'editar',  seenc: 'editar',  mkt: 'gerir', transf: 'gerir', pesq_ean: 'editar',  motoristas: 'editar', ponto: 'gerir', alocacao: 'editar',  pessoas: 'editar' },
  lider:       { inv_solic: 'gerir', vendas_trat: 'ver', vendas_abertas: 'editar', insumos: 'gerir', estoque: 'editar', vendafunc: 'editar', vendafunc_fin: 'nenhum', separacao: 'ver', ressuprimento: 'editar', produtividade: 'editar', full: 'gerir', full_plan: 'gerir', full_comercial: 'ver',  cross: 'gerir',  abandono: 'gerir',  layout: 'ver',  seenc: 'ver',  mkt: 'gerir', transf: 'gerir', pesq_ean: 'editar',  motoristas: 'editar', ponto: 'editar', alocacao: 'editar', pessoas: 'nenhum' },
  // Analista: opera as ferramentas e vê os indicadores; não gerencia gente nem exclui registros
  analista:    { inv_solic: 'editar', vendas_trat: 'ver', vendas_abertas: 'editar', insumos: 'editar', estoque: 'ver', vendafunc: 'ver', vendafunc_fin: 'nenhum', separacao: 'ver', ressuprimento: 'ver', produtividade: 'ver',    full: 'editar', full_plan: 'editar', full_comercial: 'nenhum', cross: 'editar', abandono: 'editar',  layout: 'nenhum',  seenc: 'nenhum',  mkt: 'ver', transf: 'editar', pesq_ean: 'editar', motoristas: 'editar', ponto: 'nenhum', alocacao: 'nenhum', pessoas: 'nenhum' },
  operacional: { inv_solic: 'editar', vendas_trat: 'nenhum', vendas_abertas: 'ver', insumos: 'editar', estoque: 'editar', vendafunc: 'editar', vendafunc_fin: 'nenhum', separacao: 'nenhum', ressuprimento: 'ver', produtividade: 'nenhum', full: 'editar', full_plan: 'nenhum', full_comercial: 'nenhum', cross: 'editar', abandono: 'editar',  layout: 'nenhum',  seenc: 'nenhum',  mkt: 'gerir', transf: 'editar', pesq_ean: 'ver', motoristas: 'editar', ponto: 'nenhum', alocacao: 'nenhum', pessoas: 'nenhum' },
  // RH: só o ponto (o resto, se precisar, entra como exceção na pessoa)
  rh:          { inv_solic: 'nenhum', vendas_trat: 'nenhum', vendas_abertas: 'nenhum', insumos: 'nenhum', estoque: 'nenhum', vendafunc: 'nenhum', vendafunc_fin: 'nenhum', separacao: 'nenhum', ressuprimento: 'nenhum', produtividade: 'nenhum', full: 'nenhum', full_plan: 'nenhum', full_comercial: 'nenhum', cross: 'nenhum', abandono: 'nenhum',  layout: 'nenhum',  seenc: 'nenhum',  mkt: 'nenhum', transf: 'nenhum', pesq_ean: 'nenhum', motoristas: 'nenhum', ponto: 'gerir', alocacao: 'nenhum',  pessoas: 'nenhum' },
};
// ver < editar (atualizar etapas e coletas) < gerir (criar/excluir envio, mudar plano, loja, pedido, data)
// "resumo" (só One-on-One): vê o andamento do time e o compilado anônimo, sem abrir a ficha de ninguém
const ORDEM_NIVEL: Record<string, number> = { nenhum: 0, resumo: 0.5, ver: 1, editar: 2, gerir: 3 };
const FUNCOES = ['operacional', 'lider', 'apoio', 'gestao'];

// Mantém só exceções válidas e diferentes do modelo do perfil
function limparExcecoes(perfil: string, p: unknown, modelos: Record<string, Record<string, string>> = MODELOS): Record<string, string> {
  const out: Record<string, string> = {};
  if (!p || typeof p !== 'object') return out;
  for (const [tela, nivel] of Object.entries(p as Record<string, unknown>)) {
    const t = TELAS[tela];
    if (!t || typeof nivel !== 'string' || !['nenhum', ...t.niveis].includes(nivel)) continue;
    if ((modelos[perfil]?.[tela] || 'nenhum') !== nivel) out[tela] = nivel;
  }
  return out;
}
function permissoesEfetivas(perfil: string, excecoes: Record<string, string> | null, modelos: Record<string, Record<string, string>> = MODELOS) {
  const ef: Record<string, string> = {};
  for (const tela of Object.keys(TELAS)) ef[tela] = (excecoes || {})[tela] || modelos[perfil]?.[tela] || 'nenhum';
  if (perfil === 'admin') ef.pessoas = 'editar';   // admin nunca perde o cadastro (evita ficar trancado para fora)
  return ef;
}

const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 4, idle_timeout: 20 });   // 4: os indicadores disparam várias consultas juntas
// Chave pública do projeto: usa a nova (SUPABASE_PUBLISHABLE_KEYS) e, se não houver, a antiga (SUPABASE_ANON_KEY)
function chavePublica(): string {
  const pk = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
  if (pk) {
    try {
      const o = JSON.parse(pk);
      const v = typeof o === 'string' ? o : (o.default ?? Object.values(o)[0]);
      if (v) return String(v);
    } catch (_) { /* usa a antiga */ }
  }
  return Deno.env.get('SUPABASE_ANON_KEY')!;
}

const auth = createClient(Deno.env.get('SUPABASE_URL')!, chavePublica(), {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Chave secreta (só para criar login e trocar senha). Nunca sai desta função.
function chaveSecreta(): string {
  const sk = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (sk) {
    try {
      const o = JSON.parse(sk);
      const v = typeof o === 'string' ? o : (o.default ?? Object.values(o)[0]);
      if (v) return String(v);
    } catch (_) { /* usa a antiga */ }
  }
  const v = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!v) throw new Erro(500, 'Chave secreta do projeto indisponível na Edge Function');
  return v;
}
let _admin: ReturnType<typeof createClient> | null = null;
const adminAuth = () => (_admin ||= createClient(Deno.env.get('SUPABASE_URL')!, chaveSecreta(), {
  auth: { persistSession: false, autoRefreshToken: false },
})).auth.admin;

/* ---------- utilitários ---------- */
const OFFSET = 3 * 3600e3;
const hojeBRT = () => new Date(Date.now() - OFFSET).toISOString().slice(0, 10);
const addDias = (d: string, n: number) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const dataValida = (d: string | null) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);
const difDias = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400e3);

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};
const json = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

class Erro extends Error {
  status: number;
  constructor(status: number, msg: string) { super(msg); this.status = status; }
}

const normalizaLogin = (l: string) => { const x = (l || '').trim().toLowerCase(); return x.includes('@') ? x : `${x}@${DOMINIO}`; };

type Usuario = { login: string; nome: string; perfil: string; permissoes: Record<string, string> };

async function perfilDe(email: string): Promise<Usuario | null> {
  // "permissoes" sai daqui já calculada (modelo do perfil + exceções da pessoa)
  const [u] = await sql<{ login: string; nome: string; perfil: string; permissoes: Record<string, string> | null }[]>`
    select login, nome, perfil, permissoes from operacoes.usuarios_portal where login = ${email.toLowerCase()} and ativo`;
  if (!u) return null;
  const { modelos } = await perfisDb();
  return { login: u.login, nome: u.nome, perfil: u.perfil, permissoes: permissoesEfetivas(u.perfil, u.permissoes, modelos) };
}

async function usuarioDaRequisicao(req: Request, tela?: string, nivel = 'ver') {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) throw new Erro(401, 'Faça login');
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user?.email) throw new Erro(401, 'Sessão expirada');
  const u = await perfilDe(data.user.email);
  if (!u) throw new Erro(403, 'Usuário sem acesso ao portal');
  if (tela && (ORDEM_NIVEL[u.permissoes[tela] || 'nenhum'] < ORDEM_NIVEL[nivel]))
    throw new Erro(403, nivel === 'editar' ? 'Você pode ver esta área, mas não alterar' : 'Seu acesso não inclui esta área');
  return u;
}

// libera se o usuário tiver QUALQUER uma das permissões (ex.: estoque é atualizado pela Gestão - Estoque e pelo Ressuprimento)
async function usuarioComAlguma(req: Request, opcoes: [string, string][], msg = 'Você não pode atualizar o estoque (precisa editar em Gestão - Estoque)') {
  const u = await usuarioDaRequisicao(req);
  if (!opcoes.some(([t, n]) => ORDEM_NIVEL[u.permissoes[t] || 'nenhum'] >= ORDEM_NIVEL[n])) throw new Erro(403, msg);
  return u;
}
const telasPublicas = () => Object.entries(TELAS).map(([id, t]) => ({ id, ...t }));
const sessao = (s: { access_token: string; refresh_token: string; expires_at?: number }, u: Usuario) =>
  ({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at,
     usuario: { nome: u.nome, perfil: u.perfil, login: u.login, permissoes: u.permissoes } });

/* ---------- perfis (no banco; o admin cria e edita em Pessoas e acessos › Perfis) ---------- */
// Perfil de fábrica: o que estiver salvo por cima do padrão (MODELOS); tela nova que não estiver salva usa o padrão.
// Perfil criado: só o que estiver salvo; tela nova entra como "nenhum" até alguém liberar.
let cachePerfis: { em: number; modelos: Record<string, Record<string, string>>; lista: Record<string, unknown>[] } | null = null;
async function perfisDb(forcar = false) {
  if (!forcar && cachePerfis && Date.now() - cachePerfis.em < 30_000) return cachePerfis;
  let lista: Record<string, unknown>[] = [];
  try { lista = await sql`select id, nome, descricao, permissoes, sistema, atualizado_em, atualizado_por from operacoes.perfis order by sistema desc, nome`; }
  catch (_e) { lista = []; }   // antes de rodar o 45: só os perfis de fábrica
  const modelos: Record<string, Record<string, string>> = {};
  for (const id of Object.keys(MODELOS)) modelos[id] = { ...MODELOS[id] };
  for (const p of lista) {
    const id = String(p.id); if (id === 'admin') continue;
    modelos[id] = { ...(p.sistema ? MODELOS[id] || {} : {}), ...((p.permissoes || {}) as Record<string, string>) };
  }
  if (!lista.length) lista = Object.keys(MODELOS).map((id) => ({ id, nome: id, sistema: true, permissoes: null }));
  cachePerfis = { em: Date.now(), modelos, lista };
  return cachePerfis;
}
const slugPerfil = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^[^a-z]+/, '').slice(0, 30);
async function salvarPerfil(eu: Usuario, b: Record<string, unknown>) {
  if (eu.perfil !== 'admin') throw new Erro(403, 'Só um admin cria ou altera perfis');
  const nome = String(b.nome || '').trim().replace(/\s+/g, ' ').slice(0, 40); if (!nome) throw new Erro(400, 'Informe o nome do perfil');
  const descricao = String(b.descricao || '').trim().slice(0, 200) || null;
  const ent = (b.permissoes && typeof b.permissoes === 'object' ? b.permissoes : {}) as Record<string, unknown>, perm: Record<string, string> = {};
  for (const [tela, nivel] of Object.entries(ent)) { const t = TELAS[tela]; if (!t || typeof nivel !== 'string' || !['nenhum', ...t.niveis].includes(nivel)) continue; perm[tela] = nivel; }
  return await sql.begin(async (tx) => {
    const [dupN] = await tx`select id from operacoes.perfis where lower(nome) = lower(${nome}) and id <> ${String(b.id || '')}`;
    if (dupN) throw new Erro(409, 'Já existe um perfil com esse nome');
    if (b.id) {
      const [a] = await tx`select id, nome, permissoes, sistema from operacoes.perfis where id = ${String(b.id)} for update`;
      if (!a) throw new Erro(404, 'Perfil não encontrado');
      if (a.id === 'admin') throw new Erro(400, 'O perfil Admin não é editável: ele sempre tem acesso a tudo');
      // perfil criado: guarda só o que não é "nenhum"; de fábrica: guarda tudo (para poder tirar acesso do padrão)
      const salvar = a.sistema ? perm : Object.fromEntries(Object.entries(perm).filter(([, n]) => n !== 'nenhum'));
      await tx`update operacoes.perfis set nome = ${nome}, descricao = ${descricao}, permissoes = ${tx.json(salvar)}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${a.id}`;
      await auditar(eu.login, 'perfil.alterar', a.id, { nome: a.nome, permissoes: a.permissoes }, { nome, permissoes: salvar }, tx);
      cachePerfis = null;
      return { ok: true, id: a.id };
    }
    let id = slugPerfil(nome); if (id.length < 2) id = 'perfil';
    for (let i = 2; (await tx`select 1 from operacoes.perfis where id = ${id}`).length; i++) id = `${slugPerfil(nome).slice(0, 26) || 'perfil'}_${i}`;
    const salvar = Object.fromEntries(Object.entries(perm).filter(([, n]) => n !== 'nenhum'));
    await tx`insert into operacoes.perfis (id, nome, descricao, permissoes, sistema, criado_por, atualizado_por) values (${id}, ${nome}, ${descricao}, ${tx.json(salvar)}, false, ${eu.login}, ${eu.login})`;
    await auditar(eu.login, 'perfil.criar', id, null, { nome, permissoes: salvar }, tx);
    cachePerfis = null;
    return { ok: true, id };
  });
}
async function excluirPerfil(eu: Usuario, b: Record<string, unknown>) {
  if (eu.perfil !== 'admin') throw new Erro(403, 'Só um admin exclui perfis');
  const [a] = await sql`select id, nome, sistema from operacoes.perfis where id = ${String(b.id || '')}`;
  if (!a) throw new Erro(404, 'Perfil não encontrado');
  if (a.sistema) throw new Erro(400, 'Perfil de fábrica não pode ser excluído (pode ser editado)');
  const [{ n }] = await sql`select count(*)::int as n from operacoes.usuarios_portal where perfil = ${a.id}`;
  if (n) throw new Erro(400, `${n} pessoa(s) usam este perfil: troque o perfil delas antes de excluir`);
  await sql`delete from operacoes.perfis where id = ${a.id}`;
  await auditar(eu.login, 'perfil.excluir', a.id, { nome: a.nome }, null);
  cachePerfis = null;
  return { ok: true };
}

/* ---------- pessoas (cadastro pelo portal) ---------- */
// db: dentro de sql.begin, passe o "tx" — a conexão é uma só (max: 1); usar o sql global ali dentro trava a função esperando outra conexão
async function auditar(por: string, acao: string, alvo: string, antes: unknown, depois: unknown, db: any = sql) {
  await db`insert into operacoes.auditoria (por, acao, alvo, antes, depois)
            values (${por}, ${acao}, ${alvo}, ${antes === null ? null : db.json(antes as never)}, ${depois === null ? null : db.json(depois as never)})`;
}

async function listarPessoas() {
  const usuarios = await sql`
    select up.login, up.nome, up.perfil, up.ativo, up.permissoes, up.colaborador_wms, up.foto,
           up.criado_em, up.atualizado_em, up.atualizado_por, au.last_sign_in_at as ultimo_acesso
    from operacoes.usuarios_portal up
    left join auth.users au on lower(au.email) = up.login
    order by up.ativo desc, up.nome`;
  // Todo nome que já apareceu no WMS + quem foi classificado manualmente
  const colaboradores = await sql`
    with wms as (
      select lower(btrim(usuario)) as u, max(dia) as ultimo,
             sum(separacoes) filter (where dia >= current_date - 60) as sep60,
             array_agg(distinct cnpj_id order by cnpj_id) as lojas
      from (select usuario, dia, separacoes, cnpj_id from operacoes.perf_dia
            -- 17/12: a perf_dia (API Weesu) parou em 11/12; o nome de quem bipa agora vem das ações do Seenc (robô)
            union all select operador, dia, (tipo = 'separacao')::int, cnpj_id from operacoes.seenc_acoes where coalesce(operador, '') <> '') b group by 1)
    select coalesce(w.u, c.usuario) as usuario, c.funcao, coalesce(c.ativo, true) as ativo, c.obs,
           w.ultimo::text as ultimo, coalesce(w.sep60, 0)::int as sep60, coalesce(w.lojas, '{}') as lojas,
           c.atualizado_em
    from wms w full join operacoes.colaboradores c on c.usuario = w.u
    order by coalesce(w.u, c.usuario)`;
  const historico = await sql`
    select em, por, acao, alvo, antes, depois from operacoes.auditoria order by em desc limit 50`;
  const { modelos, lista } = await perfisDb(true);
  return { usuarios, colaboradores, historico, telas: telasPublicas(), modelos, perfis: lista, funcoes: FUNCOES, dominio: DOMINIO };
}

async function salvarUsuario(eu: Usuario, b: Record<string, unknown>) {
  const novo = b.novo === true;
  const login = normalizaLogin(String(b.login || ''));
  if (!/^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(login)) throw new Erro(400, 'Login inválido. Use nome.sobrenome (letras, números, ponto) ou um e-mail.');
  const nome = String(b.nome || '').trim().replace(/\s+/g, ' ');
  if (nome.length < 3) throw new Erro(400, 'Informe o nome');
  const perfil = String(b.perfil || '');
  const { modelos } = await perfisDb(true);
  if (!modelos[perfil]) throw new Erro(400, 'Perfil inválido');
  const permissoes = limparExcecoes(perfil, b.permissoes, modelos);
  const ativo = b.ativo !== false;
  const colab = b.colaborador_wms ? String(b.colaborador_wms).trim().toLowerCase() || null : null;
  const senha = b.senha ? String(b.senha) : '';
  if (senha && senha.length < 6) throw new Erro(400, 'A senha precisa ter pelo menos 6 caracteres');

  // Proteções para não se trancar para fora
  if (login === eu.login) {
    if (!ativo) throw new Erro(400, 'Você não pode desativar o próprio acesso');
    if (perfil !== 'admin' && eu.perfil === 'admin') throw new Erro(400, 'Você não pode tirar o próprio perfil de admin');
  }
  // Só admin cria ou mexe em admin
  const [atual] = await sql`select login, nome, perfil, ativo, permissoes, colaborador_wms from operacoes.usuarios_portal where login = ${login}`;
  if ((perfil === 'admin' || atual?.perfil === 'admin') && eu.perfil !== 'admin') throw new Erro(403, 'Só um admin pode criar ou alterar outro admin');

  // One-on-One: só quem já gerencia pode liberar ou tirar esse acesso (nem admin consegue se dar acesso sozinho)
  const ooAntes = (atual?.permissoes as Record<string, string> | undefined)?.oo || 'nenhum', ooDepois = permissoes.oo || 'nenhum';
  if (ooAntes !== ooDepois && !pode(eu, 'oo', 'gerir')) throw new Erro(403, 'Só quem gerencia o One-on-One pode liberar ou retirar esse acesso');

  if (novo) {
    if (atual) throw new Erro(409, 'Já existe um acesso com esse login. Use Editar.');
    if (!senha) throw new Erro(400, 'Defina a senha inicial');
  } else if (!atual) throw new Erro(404, 'Acesso não encontrado');

  // Login no Supabase Auth: cria se não existir; troca a senha se foi informada
  const [au] = await sql<{ id: string }[]>`select id from auth.users where lower(email) = ${login}`;
  if (!au) {
    if (!senha) throw new Erro(400, 'Esse login ainda não existe no Supabase. Defina uma senha.');
    const { error } = await adminAuth().createUser({ email: login, password: senha, email_confirm: true });
    if (error) throw new Erro(400, `Não foi possível criar o login: ${error.message}`);
  } else if (senha) {
    const { error } = await adminAuth().updateUserById(au.id, { password: senha });
    if (error) throw new Erro(400, `Não foi possível trocar a senha: ${error.message}`);
  }

  const depois = { login, nome, perfil, ativo, permissoes, colaborador_wms: colab };
  await sql`
    insert into operacoes.usuarios_portal (login, nome, perfil, ativo, permissoes, colaborador_wms, atualizado_em, atualizado_por)
    values (${login}, ${nome}, ${perfil}, ${ativo}, ${sql.json(permissoes)}, ${colab}, now(), ${eu.login})
    on conflict (login) do update set nome = excluded.nome, perfil = excluded.perfil, ativo = excluded.ativo,
      permissoes = excluded.permissoes, colaborador_wms = excluded.colaborador_wms,
      atualizado_em = now(), atualizado_por = excluded.atualizado_por`;
  await auditar(eu.login, novo ? 'usuario.criar' : 'usuario.alterar', login, atual || null, depois);
  if (senha && !novo) await auditar(eu.login, 'usuario.senha', login, null, { senha: 'redefinida' });   // a senha em si nunca é gravada
  return { ok: true, login };
}

async function salvarColaborador(eu: Usuario, b: Record<string, unknown>) {
  const usuario = String(b.usuario || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!usuario) throw new Erro(400, 'Informe o colaborador');
  const funcao = String(b.funcao || '');
  if (!FUNCOES.includes(funcao)) throw new Erro(400, 'Função inválida');
  const obs = b.obs ? String(b.obs).trim().slice(0, 200) : null;
  const ativo = b.ativo !== false;
  const [antes] = await sql`select usuario, funcao, ativo, obs from operacoes.colaboradores where usuario = ${usuario}`;
  await sql`
    insert into operacoes.colaboradores (usuario, funcao, ativo, obs, atualizado_em)
    values (${usuario}, ${funcao}, ${ativo}, ${obs}, now())
    on conflict (usuario) do update set funcao = excluded.funcao, ativo = excluded.ativo, obs = excluded.obs, atualizado_em = now()`;
  await auditar(eu.login, 'colaborador.alterar', usuario, antes || null, { usuario, funcao, ativo, obs });
  return { ok: true };
}

/* ---------- produtividade ---------- */
async function produtividade(cnpj: string, ini: string, fim: string) {
  // Leitura inclui lojas desativadas (o histórico delas continua valendo); "faltando" considera só as ativas.
  const todas = await sql<{ id: string; ativo: boolean }[]>`select id, ativo from operacoes.cnpjs`;
  const cnpjs = cnpj === 'todos' ? todas.map((c) => c.id) : todas.filter((c) => c.id === cnpj.toUpperCase()).map((c) => c.id);
  if (!cnpjs.length) throw new Erro(400, 'Loja inválida');
  const ativos = todas.filter((c) => c.ativo && cnpjs.includes(c.id)).map((c) => c.id);
  const hoje = hojeBRT(), ontem = addDias(hoje, -1);

  const linhas = await sql<{ dia: string; usuario: string; sep: number; conf: number; inv: number; aloc: number }[]>`
    -- o mesmo colaborador pode estar escrito diferente em cada loja ("Arthur MAgdaleno" x "Arthur Magdaleno"): normaliza
    select dia::text as dia, initcap(lower(btrim(usuario))) as usuario,
           sum(separacoes)::int as sep, sum(conferencias)::int as conf,
           sum(inventarios)::int as inv, sum(alocacoes)::int as aloc
    from operacoes.perf_dia
    where cnpj_id = any(${cnpjs}) and dia between ${ini}::date and ${fim}::date
    group by 1, 2
    order by 1, 2`;
  const dias: Record<string, unknown[]> = {};
  for (const l of linhas) (dias[l.dia] ||= []).push({ usuario: l.usuario, sep: l.sep, conf: l.conf, inv: l.inv, aloc: l.aloc });

  // dias fechados com coleta ok (inclusive dias sem nenhuma separação, como domingos)
  const ok = await sql<{ dia: string }[]>`
    select dia::text as dia from operacoes.perf_coleta
    where cnpj_id = any(${cnpjs}) and status = 'ok' and dia between ${ini}::date and ${fim}::date
    group by dia having count(*) >= ${Math.max(1, ativos.length)}`;
  for (const o of ok) dias[o.dia] ||= [];

  const fimFechado = fim < ontem ? fim : ontem;
  const [{ faltando }] = await sql<{ faltando: number }[]>`
    select count(*)::int as faltando
    from unnest(${ativos}::text[]) c(id)
    cross join generate_series(greatest(${ini}::date, ${HIST_INICIO}::date), ${fimFechado}::date, interval '1 day') d
    left join operacoes.perf_coleta pc on pc.cnpj_id = c.id and pc.dia = d::date and pc.status = 'ok'
    where pc.cnpj_id is null`;
  const [h] = await sql<{ em: string | null }[]>`
    select min(atualizado_em) as em from operacoes.perf_coleta
    where cnpj_id = any(${cnpjs}) and dia = ${hoje} and status = 'parcial'`;
  const [ue] = await sql`
    select c.nome as cnpj, pc.dia::text as dia, pc.erro, pc.atualizado_em as em
    from operacoes.perf_coleta pc join operacoes.cnpjs c on c.id = pc.cnpj_id
    where pc.cnpj_id = any(${cnpjs}) and pc.status = 'erro'
    order by pc.atualizado_em desc limit 1`;

  // Separações por loja (CNPJ) por dia: para o gráfico empilhado da visão geral
  const lojas = await sql<{ dia: string; cnpj_id: string; sep: number }[]>`
    select dia::text as dia, cnpj_id, sum(separacoes)::int as sep
    from operacoes.perf_dia
    where cnpj_id = any(${cnpjs}) and dia between ${ini}::date and ${fim}::date
    group by dia, cnpj_id`;
  const porCnpj: Record<string, Record<string, number>> = {};
  for (const l of lojas) (porCnpj[l.dia] ||= {})[l.cnpj_id] = l.sep;

  const ordenado: Record<string, unknown[]> = {};
  for (const d of Object.keys(dias).sort()) ordenado[d] = dias[d];
  // Cobertura: quais lojas já têm o dia coletado (para avisar quando um dia está incompleto)
  const cob = await sql<{ dia: string; cnpj_id: string }[]>`
    select dia::text as dia, cnpj_id from operacoes.perf_coleta
    where cnpj_id = any(${cnpjs}) and status in ('ok', 'parcial') and dia between ${ini}::date and ${fim}::date`;
  const lojasOk: Record<string, string[]> = {};
  for (const c of cob) (lojasOk[c.dia] ||= []).push(c.cnpj_id);

  // Função de cada colaborador (operacional, lider, apoio, gestao). Quem não está cadastrado conta como operacional.
  const fs = await sql<{ usuario: string; funcao: string }[]>`
    select usuario, funcao from operacoes.colaboradores where ativo`.catch(() => []);
  const funcoes: Record<string, string> = {};
  for (const f of fs) funcoes[f.usuario] = f.funcao;

  return { cnpj, ini, fim, hoje, hojeEm: h?.em || null, inicioHistorico: HIST_INICIO, dias: ordenado, porCnpj, cnpjs, lojasEsperadas: ativos, lojasOk, funcoes, faltando, ultimoErro: ue || null };
}

/* ---------- envios Full ---------- */
const STATUS_FULL = ['programado', 'separacao', 'ag_conferencia', 'conferencia', 'etiquetagem', 'aguardando_envio', 'expedido', 'cancelado'];
const MOTIVOS_FULL = ['Sem estoque físico', 'Divergência de estoque (WMS x físico)', 'Avaria / qualidade', 'Ajuste do ML no agendamento', 'Erro no plano', 'Outro'];
const pode = (u: Usuario, tela: string, nivel: string) => ORDEM_NIVEL[u.permissoes[tela] || 'nenhum'] >= ORDEM_NIVEL[nivel];
const intOuNull = (v: unknown, campo: string) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) throw new Erro(400, `${campo}: use um número inteiro`);
  return n;
};
const numOuNull = (v: unknown, campo: string, max = 1e7) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(String(v).replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > max) throw new Erro(400, `${campo}: valor inválido`);
  return n;
};
const dataHoraOuNull = (v: unknown, campo: string) => {
  if (!v) return null;
  const t = Date.parse(String(v));
  if (Number.isNaN(t)) throw new Erro(400, `${campo}: data/hora inválida`);
  return new Date(t).toISOString();
};
const PLATAFORMAS_FULL = ['meli', 'shopee', 'amazon', 'magalu'];
// nº do envio: Mercado Livre só números; nas outras plataformas letras e números
const pedidoLimpo = (v: unknown, plat: string) => plat === 'meli' ? String(v ?? '').replace(/\D/g, '') : String(v ?? '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40);
const platOk = (v: unknown) => PLATAFORMAS_FULL.includes(String(v || 'meli')) ? String(v || 'meli') : (() => { throw new Erro(400, 'Plataforma inválida'); })();
const COLS_ENVIO = ['cnpj_id', 'plataforma', 'pedido', 'data_expedicao', 'hora_expedicao', 'pares_plan', 'pares_envio', 'status', 'pct_coleta', 'caixas', 'm3', 'motivo_diferenca', 'observacao'];
const diff = (a: Record<string, unknown>, b: Record<string, unknown>, cols: string[]) => {
  const antes: Record<string, unknown> = {}, depois: Record<string, unknown> = {};
  for (const c of cols) if (String(a[c] ?? '') !== String(b[c] ?? '')) { antes[c] = a[c] ?? null; depois[c] = b[c] ?? null; }
  return Object.keys(depois).length ? { antes, depois } : null;
};
// numeric do Postgres chega como texto: padroniza para comparar e devolver
const numN = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const envioJs = (e: Record<string, unknown>) => ({ ...e, pct_coleta: numN(e.pct_coleta), m3: numN(e.m3), m3_digitado: numN(e.m3_digitado), m3_fator: numN(e.m3_fator) });

async function listarFull(ini: string | null, fim: string | null) {
  const desde = addDias(hojeBRT(), -45);
  const envios = ini && fim ? await sql`
    select id, cnpj_id, plataforma, pedido, data_expedicao::text as data_expedicao, to_char(hora_expedicao, 'HH24:MI') as hora_expedicao,
           pares_plan, pares_envio, status, pct_coleta, caixas, coalesce(m3, round(coalesce(pares_envio, pares_plan) * coalesce(m3_fator, 0.007), 3)) as m3, m3 as m3_digitado, m3_fator,
           case when m3 is not null then 'digitado' when pares_envio is not null then 'pares' else 'plano' end as m3_fonte,
           motivo_diferenca, observacao, status_em, criado_em, criado_por, atualizado_em, atualizado_por,
           (select re.romaneio_id from operacoes.full_romaneio_envios re where re.envio_id = full_envios.id) as romaneio_id,
           data_limite::text as data_limite, (select max(pl.id) from operacoes.full_planos pl where pl.envio_id = full_envios.id) as plano_id,
           (select count(*)::int from operacoes.full_divergencias dv where dv.envio_id = full_envios.id and dv.status = 'aberta') as div_abertas,
           (select json_build_object('status', rc.status_meli, 'dif', rc.processadas - rc.declaradas, 'fim', rc.proc_fim_em) from operacoes.full_recebimentos rc where rc.envio_id = full_envios.id) as meli
    from operacoes.full_envios
    where data_expedicao between ${ini}::date and ${fim}::date
    order by data_expedicao, hora_expedicao nulls last, cnpj_id, id` : await sql`
    select id, cnpj_id, plataforma, pedido, data_expedicao::text as data_expedicao, to_char(hora_expedicao, 'HH24:MI') as hora_expedicao,
           pares_plan, pares_envio, status, pct_coleta, caixas, coalesce(m3, round(coalesce(pares_envio, pares_plan) * coalesce(m3_fator, 0.007), 3)) as m3, m3 as m3_digitado, m3_fator,
           case when m3 is not null then 'digitado' when pares_envio is not null then 'pares' else 'plano' end as m3_fonte,
           motivo_diferenca, observacao, status_em, criado_em, criado_por, atualizado_em, atualizado_por,
           (select re.romaneio_id from operacoes.full_romaneio_envios re where re.envio_id = full_envios.id) as romaneio_id,
           data_limite::text as data_limite, (select max(pl.id) from operacoes.full_planos pl where pl.envio_id = full_envios.id) as plano_id,
           (select count(*)::int from operacoes.full_divergencias dv where dv.envio_id = full_envios.id and dv.status = 'aberta') as div_abertas,
           (select json_build_object('status', rc.status_meli, 'dif', rc.processadas - rc.declaradas, 'fim', rc.proc_fim_em) from operacoes.full_recebimentos rc where rc.envio_id = full_envios.id) as meli
    from operacoes.full_envios
    where status not in ('expedido', 'cancelado') or data_expedicao >= ${desde}::date
    order by data_expedicao, hora_expedicao nulls last, cnpj_id, id`;
  const ids = envios.map((e) => e.id);
  const coletas = ids.length ? await sql`
    select c.id, c.envio_id, c.etapa, c.coletadores, c.cesto, c.pares, c.caixas, c.atualizado_em, c.atualizado_por,
           coalesce((select json_agg(json_build_object('inicio', p.inicio, 'fim', p.fim) order by p.inicio)
                     from operacoes.full_coleta_periodos p where p.coleta_id = c.id), '[]') as periodos
    from operacoes.full_coletas c where c.envio_id = any(${ids}::bigint[])
    order by c.envio_id, (select min(p.inicio) from operacoes.full_coleta_periodos p where p.coleta_id = c.id) nulls last, c.id` : [];
  // sugestões de coletador: quem já coletou Full, quem aparece no WMS nos últimos 90 dias e quem foi classificado
  const nomes = await sql<{ n: string }[]>`
    select unnest(coletadores) as n from operacoes.full_coletas
    union select lower(btrim(operador)) from operacoes.seenc_acoes where dia >= current_date - 90 and tipo = 'separacao' and coalesce(operador, '') <> ''
    union select usuario from operacoes.colaboradores where ativo
    order by 1`;
  const lojas = await sql`select id, nome from operacoes.cnpjs where ativo order by (id <> 'DIGOS'), nome`;
  const [{ f: m3PorPar }] = await sql`select operacoes.m3_por_par()::float8 as f`;
  // alerta de estoque (solicitado × físico do Seenc) nos envios ainda não separados que vieram de um planejamento
  const progr = (envios as any[]).filter((e) => e.status === 'programado' && e.plano_id).map((e) => Number(e.plano_id));
  const PL = progr.length ? await sql`select id, cnpj_id, itens from operacoes.full_planos where id = any(${progr}::bigint[])` : [];
  const AL = await alertasEstoqueFull(PL as any[]);
  return { ini, fim, desde, m3_por_par: m3PorPar, envios: envios.map((e) => ({ ...envioJs(e), estoque_alerta: e.status === 'programado' && e.plano_id ? AL.get(String(e.plano_id)) || null : null })), coletas, coletadores: nomes.map((x) => x.n), lojas, status: STATUS_FULL, motivos: MOTIVOS_FULL, hoje: hojeBRT() };
}

async function salvarEnvio(eu: Usuario, b: Record<string, unknown>) {
  const id = b.id ? Number(b.id) : null;
  const novo: Record<string, unknown> = {
    cnpj_id: String(b.cnpj_id || '').toUpperCase(),
    plataforma: platOk(b.plataforma),
    pedido: pedidoLimpo(b.pedido, platOk(b.plataforma)),
    data_expedicao: String(b.data_expedicao || ''),
    hora_expedicao: b.hora_expedicao ? String(b.hora_expedicao).slice(0, 5) : null,
    pares_plan: intOuNull(b.pares_plan, 'Pares (plano)'),
    pares_envio: intOuNull(b.pares_envio, 'Qtd. pares'),
    status: String(b.status || 'planejado'),
    pct_coleta: numOuNull(b.pct_coleta, '% coleta', 100),
    caixas: intOuNull(b.caixas, 'Caixas'),
    m3: numOuNull(b.m3, 'm³', 1000),
    motivo_diferenca: b.motivo_diferenca ? String(b.motivo_diferenca) : null,
    observacao: b.observacao ? String(b.observacao).trim().slice(0, 500) || null : null,
  };
  if (!novo.pedido) throw new Erro(400, novo.plataforma === 'meli' ? 'Informe o nº do envio (só números)' : 'Informe o nº do envio');
  if (!dataValida(novo.data_expedicao as string)) throw new Erro(400, 'Informe a data de expedição');
  if (novo.hora_expedicao && !/^([01]\d|2[0-3]):[0-5]\d$/.test(novo.hora_expedicao as string)) throw new Erro(400, 'Hora de expedição inválida (use HH:MM)');
  if (novo.pares_plan === null) throw new Erro(400, 'Informe os pares do plano');
  if (!STATUS_FULL.includes(novo.status as string)) throw new Erro(400, 'Status inválido');
  if (novo.motivo_diferenca && !MOTIVOS_FULL.includes(novo.motivo_diferenca as string)) throw new Erro(400, 'Motivo inválido');
  if (novo.status === 'expedido') {
    if (novo.pares_envio === null) throw new Erro(400, 'Para expedir, informe a quantidade de pares enviada');
    if ((novo.pares_envio as number) < (novo.pares_plan as number) && !novo.motivo_diferenca)
      throw new Erro(400, `Saíram ${novo.pares_envio} de ${novo.pares_plan} pares do plano: informe o motivo da diferença`);
  }
  const [loja] = await sql`select id from operacoes.cnpjs where id = ${novo.cnpj_id as string} and ativo`;
  if (!loja) throw new Erro(400, 'Loja inválida');

  return await sql.begin(async (tx) => {
    if (!id) {
      if (!pode(eu, 'full', 'gerir')) throw new Erro(403, 'Só líderes cadastram envios novos');
      const [dup] = await tx`select id from operacoes.full_envios where cnpj_id = ${novo.cnpj_id as string} and pedido = ${novo.pedido as string}`;
      if (dup) throw new Erro(409, 'Esse pedido já está cadastrado para essa loja');
      const linha = { ...novo, criado_por: eu.login, atualizado_por: eu.login };
      const [e] = await tx`
        insert into operacoes.full_envios ${tx(linha as never, ...COLS_ENVIO, 'criado_por', 'atualizado_por')}
        returning id`;
      await tx`insert into operacoes.full_eventos (envio_id, pedido, por, acao, antes, depois)
               values (${e.id}, ${novo.pedido as string}, ${eu.login}, 'envio.criar', null, ${tx.json(novo as never)})`;
      return { ok: true, id: e.id };
    }
    const [atualRaw] = await tx`
      select id, cnpj_id, plataforma, pedido, data_expedicao::text as data_expedicao, to_char(hora_expedicao, 'HH24:MI') as hora_expedicao,
             pares_plan, pares_envio, status, pct_coleta, caixas, m3, motivo_diferenca, observacao, atualizado_em, atualizado_por
      from operacoes.full_envios where id = ${id} for update`;
    if (!atualRaw) throw new Erro(404, 'Envio não encontrado (pode ter sido excluído)');
    const atual = envioJs(atualRaw);
    // controle de versão: se alguém salvou depois que a tela foi aberta, não sobrescreve
    if (b.versao && new Date(String(b.versao)).getTime() !== new Date(atual.atualizado_em as string).getTime())
      throw new Erro(409, `${String(atual.atualizado_por).split('@')[0]} alterou este envio enquanto você editava. Feche e abra de novo para ver a versão atual.`);
    const cab = diff(atual, novo, ['cnpj_id', 'plataforma', 'pedido', 'data_expedicao', 'hora_expedicao', 'pares_plan']);
    if (cab && !pode(eu, 'full', 'gerir')) throw new Erro(403, 'Loja, plataforma, pedido, data/hora e plano só podem ser alterados por um líder');
    const d = diff(atual, novo, COLS_ENVIO);
    if (!d) return { ok: true, id, semMudanca: true };
    const mudouStatus = atual.status !== novo.status;
    await tx`
      update operacoes.full_envios set ${tx(novo as never, ...COLS_ENVIO)},
        status_em = case when ${mudouStatus} then now() else status_em end,
        atualizado_em = now(), atualizado_por = ${eu.login}
      where id = ${id}`;
    if (mudouStatus) await tx`insert into operacoes.full_eventos (envio_id, pedido, por, acao, antes, depois)
      values (${id}, ${novo.pedido as string}, ${eu.login}, 'envio.status', ${tx.json({ status: atual.status })}, ${tx.json({ status: novo.status })})`;
    delete d.antes.status; delete d.depois.status;
    if (Object.keys(d.depois).length) await tx`insert into operacoes.full_eventos (envio_id, pedido, por, acao, antes, depois)
      values (${id}, ${novo.pedido as string}, ${eu.login}, 'envio.alterar', ${tx.json(d.antes as never)}, ${tx.json(d.depois as never)})`;
    return { ok: true, id };
  });
}

/* ---------- FULL: planejamento das coletas (substitui as planilhas COLETAS_FULL) ---------- */
// rascunho -> validacao -> aprovado (cria o envio "programado") | devolvido | cancelado
const faixaDe = (ini: number, fim: number) => Array.from({ length: fim - ini + 1 }, (_, i) => ini + i);
// F feminino · M masculino · I infantil · B baby
const FAIXAS_PLAN: Record<string, number[]> = { F: faixaDe(33, 40), M: faixaDe(37, 44), I: faixaDe(24, 36), B: faixaDe(19, 26) };
const ST_PLAN = ['rascunho', 'validacao', 'devolvido', 'aprovado', 'cancelado'];
const ROT_ST_PLAN: Record<string, string> = { rascunho: 'Rascunho', validacao: 'Em validação', devolvido: 'Devolvido', aprovado: 'Aprovado', cancelado: 'Cancelado' };
type ItemPlan = { mlb: string; produto: string; cor: string; faixa: string; q: Record<string, number>; loja: string | null; end?: string };
const paresItem = (i: ItemPlan) => Object.values(i.q).reduce((t, n) => t + n, 0);
const chaveItem = (i: ItemPlan) => `${i.produto}|${i.cor}|${i.faixa}|${i.loja || ''}`;
const rotItem = (i: ItemPlan) => `${i.produto}${i.cor ? ' ' + i.cor : ''}`;

function limparItensPlan(v: unknown, cnpj: string, lojas: string[]): ItemPlan[] {
  if (!Array.isArray(v)) throw new Erro(400, 'Itens inválidos');
  if (v.length > 300) throw new Erro(400, 'Máximo de 300 linhas por coleta');
  const out: ItemPlan[] = [];
  v.forEach((x: Record<string, unknown>, n: number) => {
    const produto = String(x?.produto ?? '').trim().toUpperCase().replace(/\s+/g, ' ').slice(0, 60);
    const mlb = String(x?.mlb ?? '').replace(/\D/g, '').slice(0, 20);
    const cor = String(x?.cor ?? '').trim().toUpperCase().replace(/\s+/g, ' ').slice(0, 60);
    const faixa = String(x?.faixa ?? '');
    const q: Record<string, number> = {};
    for (const [k, val] of Object.entries((x?.q as Record<string, unknown>) || {})) {
      if (val === null || val === '' || val === undefined) continue;
      const num = Number(val);
      if (!Number.isInteger(num) || num < 0 || num > 9999) throw new Erro(400, `Linha ${n + 1}: quantidade inválida no nº ${k}`);
      if (!/^\d+$/.test(k) || Number(k) < 10 || Number(k) > 50) throw new Erro(400, `Linha ${n + 1}: numeração ${k} inválida (de 10 a 50)`);
      if (num > 0) q[k] = num;
    }
    if (!produto && !mlb && !cor && !Object.keys(q).length) return;   // linha em branco: ignora
    if (!FAIXAS_PLAN[faixa]) throw new Erro(400, `Linha ${n + 1}: grade inválida`);
    if (!produto) throw new Erro(400, `Linha ${n + 1}: informe o produto`);
    let loja = x?.loja ? String(x.loja).toUpperCase() : null;
    if (loja === cnpj) loja = null;
    if (loja && !lojas.includes(loja)) throw new Erro(400, `Linha ${n + 1}: loja do estoque inválida`);
    const end = String(x?.end ?? '').trim().toUpperCase().replace(/\s+/g, ' ').slice(0, 40);
    out.push(end ? { mlb, produto, cor, faixa, q, loja, end } : { mlb, produto, cor, faixa, q, loja });
  });
  return out;
}
const gradesTxt = (g: unknown) => JSON.stringify(Object.fromEntries(Object.entries((g || {}) as Record<string, unknown>).sort()));
// numeração de início e fim de cada grade da coleta: { F: [33, 44] }
function limparGrades(v: unknown) {
  const out: Record<string, [number, number]> = {};
  for (const [f, r] of Object.entries((v && typeof v === 'object' ? v : {}) as Record<string, unknown>)) {
    if (!FAIXAS_PLAN[f] || !Array.isArray(r)) continue;
    const [a, b] = r.map(Number);
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 10 || b > 50 || b < a || b - a > 20) throw new Erro(400, `Grade ${f}: numeração de início e fim inválida (10 a 50, no máximo 21 números)`);
    if (a !== FAIXAS_PLAN[f][0] || b !== FAIXAS_PLAN[f].at(-1)) out[f] = [a, b];
  }
  return out;
}
// histórico legível: o que mudou nas linhas
function diffItensPlan(a: ItemPlan[], b: ItemPlan[]) {
  const L: string[] = [];
  const ma = new Map(a.map((i) => [chaveItem(i), i])), mb = new Map(b.map((i) => [chaveItem(i), i]));
  for (const [k, i] of mb) if (!ma.has(k)) L.push(`+ ${rotItem(i)}${i.loja ? ` (estoque ${i.loja})` : ''}: ${paresItem(i)} pares`);
  for (const [k, i] of ma) if (!mb.has(k)) L.push(`− ${rotItem(i)}: ${paresItem(i)} pares`);
  for (const [k, n] of mb) {
    const o = ma.get(k); if (!o) continue;
    const nums = [...new Set([...Object.keys(o.q), ...Object.keys(n.q)])].sort((x, y) => Number(x) - Number(y));
    const mud = nums.filter((s) => (o.q[s] || 0) !== (n.q[s] || 0)).map((s) => `${s}: ${o.q[s] || 0}→${n.q[s] || 0}`);
    if (mud.length) L.push(`${rotItem(n)}: ${mud.join(', ')} (${paresItem(o)}→${paresItem(n)} pares)`);
    if (o.mlb !== n.mlb) L.push(`${rotItem(n)}: MLB ${o.mlb || '–'}→${n.mlb || '–'}`);
    if ((o.end || '') !== (n.end || '')) L.push(`${rotItem(n)}: endereço ${o.end || '–'}→${n.end || '–'}`);
  }
  return L.slice(0, 60);
}
const SEL_PLAN = (tx: any) => tx`
  id, cnpj_id, plataforma, pedido, data_limite::text as data_limite, data_expedicao::text as data_expedicao, status, pares, linhas,
  observacao, comentario, grades, envio_id, enviado_em, enviado_por, aprovado_em, aprovado_por, criado_em, criado_por, atualizado_em, atualizado_por`;
async function eventoPlan(tx: any, planoId: number, por: string, acao: string, detalhe: unknown) {
  await tx`insert into operacoes.full_plano_eventos (plano_id, por, acao, detalhe) values (${planoId}, ${por}, ${acao}, ${detalhe === null ? null : tx.json(detalhe as never)})`;
}


// ---------- FULL: solicitado × estoque físico do Seenc (17/12) ----------
// O plano tem produto (modelo) + cor (nome) + grade; o Seenc tem SKU "<modelo>-<sigla da cor>-<nº>". A sigla é casada com o nome
// da cor por subsequência (AR ⊂ AREIA, BCOFF ⊂ BRANCO OFF); empate → "cor não identificada" e soma as cores (não alarma à toa).
// Só ALERTA, nunca trava. Vale enquanto a coleta não foi separada (rascunho/validação/devolvida e envio programado).
const semAcentoUp = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const chaveEstFull = (i: Record<string, unknown>, loja: string) => `${String(i.produto || '').trim().toUpperCase()}|${String(i.cor || '').trim().toUpperCase()}|${String(i.loja || loja)}`;
async function estoqueSkusFull(pares: { loja: string; produto: string }[]) {
  const lojas = [...new Set(pares.map((x) => x.loja))].filter((l) => ['DIGOS', 'CACAL', 'DROSA'].includes(l));
  const S = lojas.length ? await syncsEST(lojas) : [], ids = S.map((x) => Number(x.id));
  const pats = [...new Set(pares.map((x) => String(x.produto || '').trim().toUpperCase()).filter((x) => x.length >= 3))].map((x) => x.replace(/[\\%_]/g, (c) => '\\' + c) + '-%');
  const R = ids.length && pats.length ? await sql`select s.cnpj_id as loja, e.sku, sum(e.estq_fisico)::float as q from operacoes.rs_estoque e join operacoes.rs_sync s on s.id = e.sync_id
    where e.sync_id = any(${ids}::bigint[]) and upper(e.sku) like any(${pats}::text[]) group by 1, 2` : [];
  const mapa = new Map<string, Map<string, number>>();
  for (const r of R as any[]) { if (!mapa.has(r.loja)) mapa.set(r.loja, new Map()); mapa.get(r.loja)!.set(String(r.sku).toUpperCase(), Number(r.q) || 0); }
  return { mapa, em: Object.fromEntries(S.map((x) => [x.cnpj_id, x.em])) as Record<string, string> };
}
function avaliarItensFull(itens: Record<string, unknown>[], lojaPadrao: string, mapa: Map<string, Map<string, number>>, em: Record<string, string>) {
  const linhas: Record<string, { sku: string | null; amb: boolean; cores: string[]; t: Record<string, number> }> = {};
  const faltas: { produto: string; cor: string; loja: string; tam: string; pedido: number; fisico: number }[] = [];
  const subseq = (c: string, n: string) => { if (!c || c[0] !== n[0]) return false; let j = 0; for (const ch of n) if (ch === c[j]) j++; return j === c.length; };
  // 1ª passada: siglas que casam com cada linha; a sigla que é a ÚNICA opção de uma cor sai das opções das outras cores do mesmo modelo
  // (ex.: CACAU só casa com CA → CARAMELO, que casaria com CA e CL, fica com CL)
  const dono = new Map<string, string>();
  for (const i of itens) {
    const prod = String(i.produto || '').trim().toUpperCase(), loja = String(i.loja || lojaPadrao), nomeCor = semAcentoUp(i.cor).replace(/[^A-Z]/g, '');
    if (!prod || !nomeCor) continue;
    const ccs = new Set<string>(); for (const sku of (mapa.get(loja) || new Map()).keys()) if (sku.startsWith(prod + '-')) { const r = sku.slice(prod.length + 1).split('-'); r.pop(); ccs.add(r.join('')); }
    const c = [...ccs].filter((x) => subseq(x, nomeCor)), mx = Math.max(0, ...c.map((x) => x.length)), b = c.filter((x) => x.length === mx);
    if (b.length === 1) dono.set(`${loja}|${prod}|${b[0]}`, nomeCor);
  }
  for (const i of itens) {
    const prod = String(i.produto || '').trim().toUpperCase(), loja = String(i.loja || lojaPadrao), k = chaveEstFull(i, lojaPadrao);
    if (!prod || linhas[k] || !em[loja]) continue;
    const nomeCor = semAcentoUp(i.cor).replace(/[^A-Z]/g, ''), porCor = new Map<string, Map<string, number>>();
    for (const [sku, q] of mapa.get(loja) || []) {
      if (!sku.startsWith(prod + '-')) continue;
      const resto = sku.slice(prod.length + 1).split('-'), tam = resto.pop() || '', cc = resto.join('');
      if (!/^\d{2}([.,]5)?$/.test(tam)) continue;
      if (!porCor.has(cc)) porCor.set(cc, new Map()); const m = porCor.get(cc)!; m.set(tam, (m.get(tam) || 0) + q);
    }
    const ccs = [...porCor.keys()], casam0 = nomeCor ? ccs.filter((c) => subseq(c, nomeCor)) : [];
    const livres = casam0.filter((c) => { const d = dono.get(`${loja}|${prod}|${c}`); return !d || d === nomeCor; }), casam = livres.length ? livres : casam0;
    const maior = casam.length ? Math.max(...casam.map((c) => c.length)) : 0, melhores = casam.filter((c) => c.length === maior);
    const usar = melhores.length ? melhores : ccs;   // sem casar nenhuma sigla: soma as cores do modelo (e avisa se forem várias)
    const amb = usar.length > 1, t: Record<string, number> = {};
    for (const c of usar) for (const [tam, q] of porCor.get(c)!) t[tam] = (t[tam] || 0) + q;
    linhas[k] = { sku: usar.length === 1 ? `${prod}-${usar[0]}` : null, amb, cores: amb ? usar : [], t };
  }
  // soma o pedido por linha (a mesma cor pode estar em 2 linhas) e compara
  const ped = new Map<string, number>();
  for (const i of itens) { const k = chaveEstFull(i, lojaPadrao); if (!linhas[k]) continue; for (const [tam, q] of Object.entries((i.q || {}) as Record<string, unknown>)) if (Number(q) > 0) ped.set(`${k}#${tam}`, (ped.get(`${k}#${tam}`) || 0) + Number(q)); }
  for (const [kt, q] of ped) { const [k, tam] = kt.split('#'), L = linhas[k], f = Math.max(0, L.t[tam] || 0); if (q > f) { const [produto, cor, loja] = k.split('|'); faltas.push({ produto, cor, loja, tam, pedido: q, fisico: f }); } }
  return { linhas, faltas, em };
}
async function estoquePlanoFull(b: Record<string, unknown>) {
  const loja = String(b.cnpj_id || '').toUpperCase(), itens = (Array.isArray(b.itens) ? b.itens : []).slice(0, 400) as Record<string, unknown>[];
  if (!['DIGOS', 'CACAL', 'DROSA'].includes(loja)) throw new Erro(400, 'Loja inválida');
  const { mapa, em } = await estoqueSkusFull(itens.map((i) => ({ loja: String(i.loja || loja), produto: String(i.produto || '') })));
  return avaliarItensFull(itens, loja, mapa, em);
}
// resumo por plano (lista de planos e cards de envio): quantas numerações pedem mais do que o Seenc tem
async function alertasEstoqueFull(planos: { id: unknown; cnpj_id: string; itens: unknown }[]) {
  const out = new Map<string, { numeracoes: number; pares: number; linhas: number }>(); if (!planos.length) return out;
  const pares = planos.flatMap((p) => ((p.itens || []) as Record<string, unknown>[]).map((i) => ({ loja: String(i.loja || p.cnpj_id), produto: String(i.produto || '') })));
  const { mapa, em } = await estoqueSkusFull(pares);
  for (const p of planos) { const r = avaliarItensFull((p.itens || []) as Record<string, unknown>[], p.cnpj_id, mapa, em);
    if (r.faltas.length) out.set(String(p.id), { numeracoes: r.faltas.length, pares: r.faltas.reduce((t, f) => t + f.pedido - f.fisico, 0), linhas: new Set(r.faltas.map((f) => `${f.produto}|${f.cor}`)).size }); }
  return out;
}
async function listarPlanos(ini: string | null, fim: string | null) {
  // padrão: tudo que está em andamento + aprovados/cancelados dos últimos 60 dias
  const desde = addDias(hojeBRT(), -60);
  const planos = ini && fim ? await sql`
    select ${SEL_PLAN(sql)}, (select count(*)::int from jsonb_array_elements(itens) i where i->>'loja' is not null) as linhas_outra_loja
    from operacoes.full_planos
    where coalesce(data_expedicao, criado_em::date) between ${ini}::date and ${fim}::date
    order by data_expedicao nulls first, id desc` : await sql`
    select ${SEL_PLAN(sql)}, (select count(*)::int from jsonb_array_elements(itens) i where i->>'loja' is not null) as linhas_outra_loja
    from operacoes.full_planos
    where status in ('rascunho', 'validacao', 'devolvido') or atualizado_em >= ${desde}::date
    order by data_expedicao nulls first, id desc`;
  // alerta de estoque: só nas coletas que ainda não foram separadas
  const ativos = (planos as any[]).filter((p) => ['rascunho', 'validacao', 'devolvido', 'aprovado'].includes(p.status)).map((p) => Number(p.id));
  const IT = ativos.length ? await sql`select p.id, p.cnpj_id, p.itens from operacoes.full_planos p left join operacoes.full_envios e on e.id = p.envio_id
    where p.id = any(${ativos}::bigint[]) and (p.status <> 'aprovado' or e.status = 'programado')` : [];
  const AL = await alertasEstoqueFull(IT as any[]);
  return { planos: (planos as any[]).map((p) => ({ ...p, estoque_alerta: AL.get(String(p.id)) || null })), faixas: FAIXAS_PLAN, hoje: hojeBRT() };
}
async function abrirPlano(id: number) {
  const [p] = await sql`select ${SEL_PLAN(sql)}, itens from operacoes.full_planos where id = ${id}`;
  if (!p) throw new Erro(404, 'Coleta planejada não encontrada');
  const eventos = await sql`select em, por, acao, detalhe from operacoes.full_plano_eventos where plano_id = ${id} order by em desc, id desc limit 200`;
  const envio = p.envio_id ? (await sql`select id, status, pares_envio from operacoes.full_envios where id = ${p.envio_id}`)[0] || null : null;
  return { plano: p, eventos, envio, faixas: FAIXAS_PLAN };
}
// ---------- Gestão - FULL › Detalhado: item a item de cada envio, para achar "esse SKU foi? em qual pedido?" ----------
// três fontes, cada uma numa linha: o plano aprovado (o que era para ir), a conferência do Seenc com forma/perfil/canal Full
// (o que de fato foi bipado, por SKU) e o relatório de recebimento do MELI (o que o marketplace declarou/processou)
async function detalhadoFull(ini: string, fim: string, lojaQ: string | null) {
  const loja = ['DIGOS', 'CACAL', 'DROSA'].includes(String(lojaQ)) ? String(lojaQ) : null;
  const E = await sql`select e.id::text as id, e.cnpj_id, e.plataforma, e.pedido, e.data_expedicao::text as data_expedicao, e.status,
      p.itens as plano, r.itens as meli, r.status_meli
    from operacoes.full_envios e
    left join lateral (select itens from operacoes.full_planos p where p.envio_id = e.id and p.status <> 'cancelado'
      order by (p.status = 'aprovado') desc, p.aprovado_em desc nulls last, p.id desc limit 1) p on true
    left join operacoes.full_recebimentos r on r.envio_id = e.id
    where e.data_expedicao between ${ini}::date and ${fim}::date and (${loja}::text is null or e.cnpj_id = ${loja}::text) and e.status <> 'cancelado'`;
  const porPed = new Map<string, any>(); for (const e of E as any[]) if (e.pedido) porPed.set(`${e.cnpj_id}|${String(e.pedido).replace(/\D/g, '')}`, e);
  // Seenc: conferência para expedição das linhas Full, somada por pedido × SKU (pedido do envio no período ou bipado no período)
  const peds = [...new Set((E as any[]).map((e) => String(e.pedido || '').replace(/\D/g, '')).filter(Boolean))];
  const S = await sql`select a.cnpj_id, a.pedido, max(a.pedido_mkt) as pedido_mkt, a.sku, max(a.produto) as produto, sum(coalesce(a.qtd, a.qtd_solicitada, 0))::float8 as qtd,
      min(a.dia)::text as de, max(a.dia)::text as ate, string_agg(distinct initcap(lower(a.operador)), ', ') as operadores
    from operacoes.seenc_acoes a
    where a.tipo = 'conferencia' and concat_ws(' ', a.forma_entrega, a.perfil, a.canal) ~* 'full' and (${loja}::text is null or a.cnpj_id = ${loja}::text)
      and (a.dia between ${ini}::date and ${fim}::date or regexp_replace(coalesce(a.pedido, ''), '\\D', '', 'g') = any(${peds}::text[]) or regexp_replace(coalesce(a.pedido_mkt, ''), '\\D', '', 'g') = any(${peds}::text[]))
    group by a.cnpj_id, a.pedido, a.sku limit 40000`;
  const linhas: any[] = [];
  const cab = (e: any) => ({ loja: e.cnpj_id, pedido: e.pedido, plataforma: e.plataforma, data: e.data_expedicao, status: e.status, envio_id: e.id });
  for (const e of E as any[]) {
    for (const i of (e.plano || []) as any[]) for (const [tam, q] of Object.entries(i.q || {})) if (Number(q) > 0)
      linhas.push({ ...cab(e), fonte: 'plano', sku: null, produto: i.produto || '', cor: i.cor || '', tam, mlb: i.mlb || '', qtd: Number(q), obs: i.loja && i.loja !== e.cnpj_id ? `estoque da ${i.loja}` : '' });
    for (const i of (e.meli || []) as any[])
      linhas.push({ ...cab(e), fonte: 'meli', sku: i.sku || null, produto: i.variacao || '', cor: '', tam: '', mlb: i.anuncio || i.codigo_ml || '', qtd: Number(i.declaradas) || 0,
        obs: `processadas ${Number(i.processadas) || 0} · aptas ${Number(i.aptas) || 0}${Number(i.nao_aptas) ? ` · não aptas ${i.nao_aptas}` : ''}` });
  }
  for (const x of S as any[]) {
    const e = porPed.get(`${x.cnpj_id}|${String(x.pedido || '').replace(/\D/g, '')}`) || porPed.get(`${x.cnpj_id}|${String(x.pedido_mkt || '').replace(/\D/g, '')}`);
    const sk = String(x.sku || '').toUpperCase(), tam = (sk.match(/-(\d{2}(?:[.,]5)?)$/) || [])[1] || '';
    linhas.push({ ...(e ? cab(e) : { loja: x.cnpj_id, pedido: x.pedido_mkt || x.pedido, plataforma: null, data: x.ate, status: null, envio_id: null }), fonte: 'seenc', sku: sk, produto: x.produto || '', cor: '', tam,
      mlb: '', qtd: Number(x.qtd) || 0, obs: `conferido ${x.de === x.ate ? x.de.split('-').reverse().join('/') : `${x.de.split('-').reverse().join('/')} a ${x.ate.split('-').reverse().join('/')}`} · ${x.operadores || ''}` });
  }
  linhas.sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')) || String(a.pedido || '').localeCompare(String(b.pedido || '')) || a.fonte.localeCompare(b.fonte));
  return { ini, fim, linhas, limite: (S as any[]).length >= 40000 };
}
async function catalogoFull() {
  const rows = await sql`select mlb, produto, cor, faixa, cnpj_id, vezes, endereco from operacoes.full_catalogo order by vezes desc, ultimo_em desc nulls last limit 20000`;
  return { itens: rows.map((r) => [r.mlb, r.produto, r.cor, r.faixa, r.cnpj_id, r.vezes, r.endereco || '']) };
}
const versaoConfere = (b: Record<string, unknown>, atual: Record<string, unknown>) => {
  if (b.versao && new Date(String(b.versao)).getTime() !== new Date(atual.atualizado_em as string).getTime())
    throw new Erro(409, `${String(atual.atualizado_por).split('@')[0]} alterou esta coleta enquanto você editava. Feche e abra de novo para ver a versão atual.`);
};

async function salvarPlano(eu: Usuario, b: Record<string, unknown>) {
  const id = b.id ? Number(b.id) : null;
  const cnpj = String(b.cnpj_id || '').toUpperCase();
  const lojas = (await sql`select id from operacoes.cnpjs where ativo`).map((l) => l.id as string);
  if (!lojas.includes(cnpj)) throw new Erro(400, 'Escolha a loja');
  const plataforma = platOk(b.plataforma);
  const pedido = pedidoLimpo(b.pedido, plataforma) || null;
  const dl = b.data_limite ? String(b.data_limite) : null, de = b.data_expedicao ? String(b.data_expedicao) : null;
  if (dl && !dataValida(dl)) throw new Erro(400, '"Finalizar até": data inválida');
  if (de && !dataValida(de)) throw new Erro(400, 'Data da coleta inválida');
  if (dl && de && dl > de) throw new Erro(400, '"Finalizar até" não pode ser depois do dia da coleta');
  const itens = limparItensPlan(b.itens, cnpj, lojas), grades = limparGrades(b.grades);
  const pares = itens.reduce((t, i) => t + paresItem(i), 0);
  const observacao = b.observacao ? String(b.observacao).trim().slice(0, 500) || null : null;
  const novo = { cnpj_id: cnpj, plataforma, pedido, data_limite: dl, data_expedicao: de, observacao, grades: gradesTxt(grades) };
  return await sql.begin(async (tx) => {
    if (pedido) {
      const [dup] = await tx`select id from operacoes.full_planos where cnpj_id = ${cnpj} and pedido = ${pedido} and status <> 'cancelado' and id <> ${id || 0}`;
      if (dup) throw new Erro(409, `O envio ${pedido} já está na coleta planejada #${dup.id}`);
    }
    if (!id) {
      const [p] = await tx`insert into operacoes.full_planos (cnpj_id, plataforma, pedido, data_limite, data_expedicao, observacao, grades, itens, pares, linhas, criado_por, atualizado_por)
        values (${cnpj}, ${plataforma}, ${pedido}, ${dl}, ${de}, ${observacao}, ${tx.json(grades as never)}, ${tx.json(itens as never)}, ${pares}, ${itens.length}, ${eu.login}, ${eu.login}) returning id, atualizado_em`;
      await eventoPlan(tx, p.id, eu.login, 'criar', { ...novo, pares, linhas: itens.length });
      return { ok: true, id: p.id, versao: p.atualizado_em };
    }
    const [atual] = await tx`select ${SEL_PLAN(tx)}, itens from operacoes.full_planos where id = ${id} for update`;
    if (!atual) throw new Erro(404, 'Coleta planejada não encontrada');
    versaoConfere(b, atual);
    if (['aprovado', 'cancelado'].includes(atual.status)) throw new Erro(409, `Coleta ${ROT_ST_PLAN[atual.status].toLowerCase()}: não dá mais para editar`);
    if (atual.status === 'validacao' && !pode(eu, 'full_plan', 'gerir')) throw new Erro(409, 'Esta coleta está com o gestor para validação. Puxe de volta para editar.');
    const cab = diff({ ...atual, grades: gradesTxt(atual.grades) }, novo, ['cnpj_id', 'plataforma', 'pedido', 'data_limite', 'data_expedicao', 'observacao', 'grades']);
    const linhas = diffItensPlan(atual.itens as ItemPlan[], itens);
    if (!cab && !linhas.length && JSON.stringify(atual.itens) === JSON.stringify(itens)) return { ok: true, id, semMudanca: true, versao: atual.atualizado_em };
    const [p] = await tx`update operacoes.full_planos set cnpj_id = ${cnpj}, pedido = ${pedido}, data_limite = ${dl}, data_expedicao = ${de}, observacao = ${observacao}, plataforma = ${plataforma}, grades = ${tx.json(grades as never)},
        itens = ${tx.json(itens as never)}, pares = ${pares}, linhas = ${itens.length}, atualizado_em = now(), atualizado_por = ${eu.login}
      where id = ${id} returning atualizado_em`;
    if (cab || linhas.length) await eventoPlan(tx, id, eu.login, 'alterar', { ...(cab ? { antes: cab.antes, depois: cab.depois } : {}), linhas, pares: [atual.pares, pares] });
    return { ok: true, id, versao: p.atualizado_em };
  });
}

async function acaoPlano(eu: Usuario, b: Record<string, unknown>) {
  const id = Number(b.id), acao = String(b.acao || ''), comentario = b.comentario ? String(b.comentario).trim().slice(0, 500) : '';
  const gestor = pode(eu, 'full_plan', 'gerir');
  return await sql.begin(async (tx) => {
    const [p] = await tx`select ${SEL_PLAN(tx)}, itens from operacoes.full_planos where id = ${id} for update`;
    if (!p) throw new Erro(404, 'Coleta planejada não encontrada');
    versaoConfere(b, p);
    const muda = async (status: string, extra: Record<string, unknown> = {}, det: Record<string, unknown> = {}) => {
      const campos = { status, ...extra, atualizado_por: eu.login };
      const [r] = await tx`update operacoes.full_planos set ${tx(campos as never, ...Object.keys(campos))}, atualizado_em = now() where id = ${id} returning atualizado_em`;
      await eventoPlan(tx, id, eu.login, acao, { de: p.status, para: status, ...(comentario ? { comentario } : {}), ...det });
      return r;
    };
    if (acao === 'enviar') {
      if (!['rascunho', 'devolvido'].includes(p.status)) throw new Erro(409, 'Só rascunho ou devolvida pode ir para validação');
      if (!p.pares) throw new Erro(400, 'A coleta está sem pares: preencha a grade antes de enviar');
      if (!p.data_expedicao) throw new Erro(400, 'Informe o dia da coleta antes de enviar');
      const r = await muda('validacao', { enviado_em: new Date().toISOString(), enviado_por: eu.login, comentario: null });
      return { ok: true, versao: r.atualizado_em };
    }
    if (acao === 'puxar') {
      if (p.status !== 'validacao') throw new Erro(409, 'A coleta não está em validação');
      if (!gestor && p.enviado_por !== eu.login) throw new Erro(403, 'Só quem enviou (ou o gestor) pode puxar de volta');
      const r = await muda('rascunho'); return { ok: true, versao: r.atualizado_em };
    }
    if (acao === 'devolver') {
      if (!gestor) throw new Erro(403, 'Só o gestor devolve a coleta');
      if (p.status !== 'validacao') throw new Erro(409, 'A coleta não está em validação');
      if (!comentario) throw new Erro(400, 'Escreva o que precisa ser ajustado');
      const r = await muda('devolvido', { comentario }); return { ok: true, versao: r.atualizado_em };
    }
    if (acao === 'cancelar') {
      if (['aprovado', 'cancelado'].includes(p.status)) throw new Erro(409, 'Esta coleta não pode mais ser cancelada');
      if (!gestor && !(p.criado_por === eu.login && p.status === 'rascunho')) throw new Erro(403, 'Só o gestor cancela (ou quem criou, enquanto for rascunho)');
      const r = await muda('cancelado', comentario ? { comentario } : {}); return { ok: true, versao: r.atualizado_em };
    }
    if (acao === 'aprovar') {
      if (!gestor) throw new Erro(403, 'Só o gestor aprova a coleta');
      if (p.status !== 'validacao') throw new Erro(409, 'Só coleta em validação pode ser aprovada');
      // quem montou a coleta pode aprovar a própria (pedido do Douglas em 04/12/2026); fica marcado no histórico do envio
      if (!p.pedido) throw new Erro(400, 'Informe o nº do envio da plataforma antes de aprovar');
      if (!p.data_expedicao) throw new Erro(400, 'Informe o dia da coleta antes de aprovar');
      if (!p.pares) throw new Erro(400, 'A coleta está sem pares');
      const [dup] = await tx`select id, status from operacoes.full_envios where cnpj_id = ${p.cnpj_id} and pedido = ${p.pedido}`;
      if (dup) throw new Erro(409, `ENVIO_EXISTE: O envio ${p.pedido} já existe na aba Envios. Se esta coleta é o planejamento dele, vincule ao envio existente; senão, corrija o nº.`);
      const caixas = Math.ceil(p.pares / 12);
      const obs = [`Planejamento #${id}`, p.observacao].filter(Boolean).join(' · ').slice(0, 500);
      const [e] = await tx`insert into operacoes.full_envios (cnpj_id, plataforma, pedido, data_expedicao, data_limite, pares_plan, status, caixas, observacao, criado_por, atualizado_por)
        values (${p.cnpj_id}, ${p.plataforma || 'meli'}, ${p.pedido}, ${p.data_expedicao}, ${p.data_limite}, ${p.pares}, 'programado', ${caixas}, ${obs}, ${eu.login}, ${eu.login}) returning id`;
      await tx`insert into operacoes.full_eventos (envio_id, pedido, por, acao, antes, depois)
        values (${e.id}, ${p.pedido}, ${eu.login}, 'envio.criar', null, ${tx.json({ origem: 'planejamento', plano_id: id, pares_plan: p.pares, caixas, data_expedicao: p.data_expedicao, data_limite: p.data_limite, montou: p.enviado_por, aprovou_a_propria: p.enviado_por === eu.login } as never)})`;
      await catalogoDoPlano(tx, p);
      const r = await muda('aprovado', { aprovado_em: new Date().toISOString(), aprovado_por: eu.login, envio_id: e.id, comentario: null }, { envio_id: e.id });
      return { ok: true, versao: r.atualizado_em, envio_id: e.id };
    }
    // coleta que já virou envio (cadastrado à mão ou já expedido): liga o planejamento ao envio, sem mexer no envio.
    // Serve para registrar o histórico (o que foi planejado x o que saiu).
    if (acao === 'vincular') {
      if (!gestor) throw new Erro(403, 'Só o gestor vincula a coleta a um envio');
      if (p.status !== 'validacao') throw new Erro(409, 'Só coleta em validação pode ser vinculada');
      // quem montou a coleta pode aprovar a própria (pedido do Douglas em 04/12/2026); fica marcado no histórico do envio
      if (!p.pedido) throw new Erro(400, 'Informe o nº do envio do ML');
      if (!p.pares) throw new Erro(400, 'A coleta está sem pares');
      const [env] = await tx`select id, status, plataforma, data_expedicao::text as data_expedicao from operacoes.full_envios where cnpj_id = ${p.cnpj_id} and pedido = ${p.pedido}`;
      if (!env) throw new Erro(404, `Não existe o envio ${p.pedido} nesta loja: use "Aprovar" para criar o envio`);
      if (env.plataforma !== (p.plataforma || 'meli')) throw new Erro(409, `O envio ${p.pedido} é de outra plataforma (${env.plataforma}): corrija a plataforma da coleta`);
      const [outro] = await tx`select id from operacoes.full_planos where envio_id = ${env.id} and id <> ${id} and status = 'aprovado'`;
      if (outro) throw new Erro(409, `O envio ${p.pedido} já tem o planejamento #${String(outro.id).padStart(4, '0')} vinculado`);
      await catalogoDoPlano(tx, { ...p, data_expedicao: p.data_expedicao || env.data_expedicao });
      await tx`insert into operacoes.full_eventos (envio_id, pedido, por, acao, antes, depois)
        values (${env.id}, ${p.pedido}, ${eu.login}, 'envio.vincular_plano', null, ${tx.json({ plano_id: id, pares_plan_coleta: p.pares } as never)})`;
      const r = await muda('aprovado', { aprovado_em: new Date().toISOString(), aprovado_por: eu.login, envio_id: env.id, comentario: null,
        ...(p.data_expedicao ? {} : { data_expedicao: env.data_expedicao }) }, { envio_id: env.id, vinculado: true, envio_status: env.status });
      return { ok: true, versao: r.atualizado_em, envio_id: env.id };
    }
    if (acao === 'duplicar') {
      const [n] = await tx`insert into operacoes.full_planos (cnpj_id, plataforma, grades, itens, pares, linhas, observacao, criado_por, atualizado_por)
        values (${p.cnpj_id}, ${p.plataforma || 'meli'}, ${tx.json((p.grades || {}) as never)}, ${tx.json(p.itens as never)}, ${p.pares}, ${p.linhas}, null, ${eu.login}, ${eu.login}) returning id`;
      await eventoPlan(tx, n.id, eu.login, 'duplicar', { origem: id, pares: p.pares, linhas: p.linhas });
      return { ok: true, id: n.id };
    }
    throw new Erro(400, 'Ação inválida');
  });
}
// itens do planejamento de um envio (para a separação ver o que montar)
// catálogo: o que foi aprovado passa a sugerir no autocompletar
async function catalogoDoPlano(tx: any, p: Record<string, unknown>) {
  for (const i of p.itens as ItemPlan[]) {
    await tx`insert into operacoes.full_catalogo (mlb, produto, cor, faixa, cnpj_id, vezes, ultimo_em, endereco)
      values (${i.mlb}, ${i.produto}, ${i.cor}, ${i.faixa}, ${i.loja || p.cnpj_id}, 1, ${p.data_expedicao}, ${i.end || null})
      on conflict (mlb, produto, cor) do update set vezes = full_catalogo.vezes + 1, ultimo_em = greatest(full_catalogo.ultimo_em, excluded.ultimo_em), faixa = excluded.faixa, cnpj_id = excluded.cnpj_id,
        endereco = coalesce(excluded.endereco, full_catalogo.endereco)`;
  }
}
async function itensDoEnvio(envioId: number) {
  const [p] = await sql`select id, cnpj_id, pedido, data_limite::text as data_limite, data_expedicao::text as data_expedicao, itens, grades, pares, linhas, aprovado_por, aprovado_em
    from operacoes.full_planos where envio_id = ${envioId} order by id desc limit 1`;
  return { plano: p || null, faixas: FAIXAS_PLAN };
}

async function excluirEnvio(eu: Usuario, id: number) {
  const [e] = await sql`delete from operacoes.full_envios where id = ${id} returning *`;
  if (!e) throw new Erro(404, 'Envio não encontrado');
  await auditarFull(eu, id, e.pedido, 'envio.excluir', e, null);
  await apagarFotos('full_envio', id);
  return { ok: true };
}
async function auditarFull(eu: Usuario, envioId: number, pedido: string, acao: string, antes: unknown, depois: unknown) {
  await sql`insert into operacoes.full_eventos (envio_id, pedido, por, acao, antes, depois)
            values (${envioId}, ${pedido}, ${eu.login}, ${acao}, ${antes === null ? null : sql.json(antes as never)}, ${depois === null ? null : sql.json(depois as never)})`;
}

/* ---------- divergências da separação (logística aponta, analista corrige no MELI e no Seenc) ---------- */
const MOTIVOS_DIV = ['Não localizado no estoque', 'Avariado', 'Em outro endereço / outra loja', 'Quantidade a mais', 'Produto, cor ou tamanho trocado', 'Outro'];
const SEL_DIV = (tx: any) => tx`d.id, d.envio_id, d.plano_id, d.produto, d.cor, d.mlb, d.tamanho, d.qtd_plan, d.qtd_real, d.motivo, d.observacao, d.status,
  d.meli_em, d.meli_por, d.wms_em, d.wms_por, d.criado_em, d.criado_por, d.atualizado_em, d.atualizado_por,
  e.pedido, e.cnpj_id, e.status as envio_status, e.data_expedicao::text as data_expedicao, e.data_limite::text as data_limite`;
async function listarDivergencias(envioId: number | null, abertas: boolean) {
  const divergencias = await sql`select ${SEL_DIV(sql)} from operacoes.full_divergencias d join operacoes.full_envios e on e.id = d.envio_id
    where ${envioId ? sql`d.envio_id = ${envioId}` : sql`true`} and ${abertas ? sql`d.status = 'aberta'` : sql`true`}
    order by d.status = 'aberta' desc, e.data_expedicao, d.criado_em limit 500`;
  // visão do envio inteiro (para bater com o MELI/marketplace): plano aprovado + todas as divergências não canceladas
  const ids = [...new Set(divergencias.map((d) => String(d.envio_id)))];
  const resumos: Record<string, unknown> = {};
  if (ids.length) {
    const envs = await sql`select e.id::text, e.pedido, e.pares_plan, e.pares_envio, e.plataforma, p.itens, p.pares as plano_pares
      from operacoes.full_envios e
      left join lateral (select itens, pares from operacoes.full_planos p where p.envio_id = e.id and p.status = 'aprovado' order by p.aprovado_em desc nulls last limit 1) p on true
      where e.id::text = any(${ids})`;
    const todas = await sql`select envio_id::text, produto, cor, mlb, tamanho, qtd_plan, qtd_real, status from operacoes.full_divergencias
      where status <> 'cancelada' and envio_id::text = any(${ids})`;
    for (const e of envs) resumos[e.id] = {
      pares_plan: e.pares_plan, pares_envio: e.pares_envio, plataforma: e.plataforma, plano_pares: e.plano_pares,
      itens: ((e.itens || []) as Record<string, unknown>[]).map((i) => ({ produto: i.produto, cor: i.cor, mlb: i.mlb, q: i.q })),
      divs: todas.filter((d: any) => d.envio_id === e.id).map(({ envio_id: _x, ...d }: any) => d),
    };
  }
  return { divergencias: divergencias.map((d) => ({ ...d, id: String(d.id), envio_id: String(d.envio_id) })), motivos: MOTIVOS_DIV, resumos };
}
async function salvarDivergencia(eu: Usuario, b: Record<string, unknown>) {
  const txt = (v: unknown, n: number) => String(v ?? '').trim().toUpperCase().replace(/\s+/g, ' ').slice(0, n);
  const novo = { produto: txt(b.produto, 60), cor: txt(b.cor, 60), mlb: String(b.mlb ?? '').replace(/\D/g, '').slice(0, 20), tamanho: txt(b.tamanho, 10),
    qtd_plan: Number(b.qtd_plan), qtd_real: Number(b.qtd_real), motivo: String(b.motivo || ''), observacao: b.observacao ? String(b.observacao).trim().slice(0, 300) : null };
  if (!novo.produto) throw new Erro(400, 'Informe o produto');
  if (!Array.isArray(b.itens)) {
    if (!Number.isInteger(novo.qtd_plan) || novo.qtd_plan < 0 || novo.qtd_plan > 99999) throw new Erro(400, 'Quantidade planejada inválida');
    if (!Number.isInteger(novo.qtd_real) || novo.qtd_real < 0 || novo.qtd_real > 99999) throw new Erro(400, 'Quantidade encontrada inválida');
    if (novo.qtd_plan === novo.qtd_real) throw new Erro(400, 'Planejado e encontrado são iguais: não há divergência');
  }
  if (!MOTIVOS_DIV.includes(novo.motivo)) throw new Erro(400, 'Escolha o motivo');
  if (novo.motivo === 'Outro' && !novo.observacao) throw new Erro(400, 'Motivo "Outro": descreva na observação');
  if (b.id) {
    const [a] = await sql`select d.*, e.pedido from operacoes.full_divergencias d join operacoes.full_envios e on e.id = d.envio_id where d.id = ${Number(b.id)}`;
    if (!a) throw new Erro(404, 'Divergência não encontrada');
    if (a.status !== 'aberta' || a.meli_em || a.wms_em) throw new Erro(400, 'O analista já começou a corrigir: para mudar, peça para ele desfazer a marcação (ou aponte uma nova divergência)');
    await sql`update operacoes.full_divergencias set ${sql(novo as never, 'produto', 'cor', 'mlb', 'tamanho', 'qtd_plan', 'qtd_real', 'motivo', 'observacao')}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${a.id}`;
    await auditarFull(eu, Number(a.envio_id), a.pedido, 'divergencia.alterar', { produto: a.produto, tamanho: a.tamanho, qtd_plan: a.qtd_plan, qtd_real: a.qtd_real }, novo);
    return { ok: true, id: String(a.id) };
  }
  const envioId = Number(b.envio_id);
  const [e] = await sql`select id, pedido, status, (select max(id) from operacoes.full_planos where envio_id = full_envios.id) as plano_id from operacoes.full_envios where id = ${envioId}`;
  // várias numerações de uma vez: { itens: [{ tamanho, qtd_plan, qtd_real }] } com produto, cor, motivo e observação em comum
  if (Array.isArray(b.itens)) {
    if (!e) throw new Erro(404, 'Envio não encontrado');
    if (e.status === 'cancelado') throw new Erro(400, 'Envio cancelado');
    const L = (b.itens as Record<string, unknown>[]).map((x) => ({ tamanho: txt(x.tamanho, 10), qtd_plan: Number(x.qtd_plan), qtd_real: Number(x.qtd_real) })).filter((x) => x.qtd_plan !== x.qtd_real);
    if (!L.length) throw new Erro(400, 'Nenhuma numeração com diferença entre planejado e encontrado');
    if (L.length > 25) throw new Erro(400, 'No máximo 25 numerações por vez');
    for (const x of L) if (!Number.isInteger(x.qtd_plan) || !Number.isInteger(x.qtd_real) || x.qtd_plan < 0 || x.qtd_real < 0) throw new Erro(400, `Nº ${x.tamanho}: quantidade inválida`);
    const ids = await sql.begin(async (tx) => { const out: string[] = [];
      for (const x of L) {
        const [d] = await tx`insert into operacoes.full_divergencias (envio_id, plano_id, produto, cor, mlb, tamanho, qtd_plan, qtd_real, motivo, observacao, criado_por, atualizado_por)
          values (${envioId}, ${e.plano_id}, ${novo.produto}, ${novo.cor}, ${novo.mlb}, ${x.tamanho}, ${x.qtd_plan}, ${x.qtd_real}, ${novo.motivo}, ${novo.observacao}, ${eu.login}, ${eu.login}) returning id`;
        out.push(String(d.id));
      }
      await tx`insert into operacoes.full_eventos (envio_id, pedido, por, acao, antes, depois) values (${envioId}, ${e.pedido}, ${eu.login}, 'divergencia.apontar', null,
        ${tx.json({ produto: novo.produto, cor: novo.cor, motivo: novo.motivo, numeracoes: L } as never)})`;
      return out; });
    return { ok: true, ids, n: ids.length };
  }
  if (!e) throw new Erro(404, 'Envio não encontrado');
  if (e.status === 'cancelado') throw new Erro(400, 'Envio cancelado');
  const [d] = await sql`insert into operacoes.full_divergencias (envio_id, plano_id, produto, cor, mlb, tamanho, qtd_plan, qtd_real, motivo, observacao, criado_por, atualizado_por)
    values (${envioId}, ${e.plano_id}, ${novo.produto}, ${novo.cor}, ${novo.mlb}, ${novo.tamanho}, ${novo.qtd_plan}, ${novo.qtd_real}, ${novo.motivo}, ${novo.observacao}, ${eu.login}, ${eu.login}) returning id`;
  await auditarFull(eu, envioId, e.pedido, 'divergencia.apontar', null, novo);
  return { ok: true, id: String(d.id) };
}
async function acaoDivergencia(eu: Usuario, b: Record<string, unknown>) {
  const acao = String(b.acao || '');
  const [a] = await sql`select d.*, e.pedido from operacoes.full_divergencias d join operacoes.full_envios e on e.id = d.envio_id where d.id = ${Number(b.id)}`;
  if (!a) throw new Erro(404, 'Divergência não encontrada');
  if (['meli', 'wms', 'desfazer_meli', 'desfazer_wms'].includes(acao)) {
    if (!pode(eu, 'full_plan', 'editar')) throw new Erro(403, 'Só o analista do planejamento marca a correção no MELI e no Seenc');
    if (a.status === 'cancelada') throw new Erro(400, 'Divergência cancelada');
    const col = acao.endsWith('meli') ? 'meli' : 'wms', marca = !acao.startsWith('desfazer');
    const [d] = await sql`update operacoes.full_divergencias set ${sql(col + '_em')} = ${marca ? sql`now()` : null}, ${sql(col + '_por')} = ${marca ? eu.login : null}, atualizado_em = now(), atualizado_por = ${eu.login}
      where id = ${a.id} returning meli_em, wms_em`;
    const st = d.meli_em && d.wms_em ? 'corrigida' : 'aberta';
    await sql`update operacoes.full_divergencias set status = ${st} where id = ${a.id}`;
    await auditarFull(eu, Number(a.envio_id), a.pedido, `divergencia.${acao}`, null, { produto: a.produto, tamanho: a.tamanho, status: st });
    return { ok: true, status: st };
  }
  if (acao === 'cancelar') {
    if (!pode(eu, 'full', 'gerir') && a.criado_por !== eu.login) throw new Erro(403, 'Só quem apontou ou um líder cancela');
    await sql`update operacoes.full_divergencias set status = 'cancelada', atualizado_em = now(), atualizado_por = ${eu.login} where id = ${a.id}`;
    await auditarFull(eu, Number(a.envio_id), a.pedido, 'divergencia.cancelar', { produto: a.produto, tamanho: a.tamanho }, null);
    return { ok: true };
  }
  throw new Erro(400, 'Ação inválida');
}

/* ---------- recebimento no Mercado Livre (o que o MELI conferiu, quanto demorou e quanto cobrou) ---------- */
const recJs = (r: Record<string, unknown>) => ({ ...r, envio_id: String(r.envio_id), custo_coleta: numN(r.custo_coleta), volume_m3: numN(r.volume_m3), distancia_km: numN(r.distancia_km), tarifas_extras: numN(r.tarifas_extras) });
async function recebimentoDe(envioId: number) {
  const [r] = await sql`select * from operacoes.full_recebimentos where envio_id = ${envioId}`;
  return { recebimento: r ? recJs(r) : null };
}
async function salvarRecebimento(eu: Usuario, b: Record<string, unknown>) {
  const envioId = Number(b.envio_id);
  const [e] = await sql`select id, pedido from operacoes.full_envios where id = ${envioId}`;
  if (!e) throw new Erro(404, 'Envio não encontrado');
  const ts = (v: unknown, campo: string) => { if (v === null || v === undefined || v === '') return null; const d = new Date(String(v)); if (isNaN(d.getTime())) throw new Erro(400, `${campo}: data inválida`); return d.toISOString(); };
  const nn = (v: unknown, campo: string, int = false) => { if (v === null || v === undefined || v === '') return null; const n = Number(String(v).replace(',', '.')); if (!Number.isFinite(n) || n < 0 || (int && !Number.isInteger(n))) throw new Erro(400, `${campo} inválido`); return n; };
  const itens = Array.isArray(b.itens) ? (b.itens as Record<string, unknown>[]).slice(0, 2000).map((x) => ({
    sku: String(x.sku ?? '').slice(0, 60), codigo_ml: String(x.codigo_ml ?? '').slice(0, 20), anuncio: String(x.anuncio ?? '').replace(/\D/g, '').slice(0, 20), variacao: String(x.variacao ?? '').slice(0, 80),
    declaradas: Number(x.declaradas) || 0, processadas: Number(x.processadas) || 0, aptas: Number(x.aptas) || 0, nao_aptas: Number(x.nao_aptas) || 0, identificar: Number(x.identificar) || 0 })) : [];
  const soma = (k: string) => itens.reduce((t, x) => t + (x as Record<string, number>)[k], 0);
  const n = {
    status_meli: b.status_meli ? String(b.status_meli).slice(0, 60) : null,
    coletado_em: ts(b.coletado_em, 'Coletado'), volumes: nn(b.volumes, 'Volumes', true), recebido_em: ts(b.recebido_em, 'Recebido'),
    proc_inicio_em: ts(b.proc_inicio_em, 'Início do processamento'), proc_fim_em: ts(b.proc_fim_em, 'Fim do processamento'),
    custo_coleta: nn(b.custo_coleta, 'Custo da coleta'), volume_m3: nn(b.volume_m3, 'Volume m³'), distancia_km: nn(b.distancia_km, 'Distância'),
    tarifas_extras: nn(b.tarifas_extras, 'Tarifas adicionais'), tarifas_obs: b.tarifas_obs ? String(b.tarifas_obs).slice(0, 300) : null,
    declaradas: itens.length ? soma('declaradas') : nn(b.declaradas, 'Declaradas', true), processadas: itens.length ? soma('processadas') : nn(b.processadas, 'Processadas', true),
    aptas: itens.length ? soma('aptas') : nn(b.aptas, 'Aptas', true), nao_aptas: itens.length ? soma('nao_aptas') : nn(b.nao_aptas, 'Não aptas', true), identificar: itens.length ? soma('identificar') : nn(b.identificar, 'Para identificar', true),
    arquivo_em: ts(b.arquivo_em, 'Data do arquivo'), observacao: b.observacao ? String(b.observacao).slice(0, 500) : null };
  const ordem = [n.coletado_em, n.recebido_em, n.proc_inicio_em, n.proc_fim_em].filter(Boolean) as string[];
  for (let i = 1; i < ordem.length; i++) if (ordem[i] < ordem[i - 1]) throw new Erro(400, 'As datas precisam seguir a ordem: coletado → recebido → início → fim do processamento');
  const [a] = await sql`select * from operacoes.full_recebimentos where envio_id = ${envioId}`;
  await sql`insert into operacoes.full_recebimentos (envio_id, status_meli, coletado_em, volumes, recebido_em, proc_inicio_em, proc_fim_em, custo_coleta, volume_m3, distancia_km, tarifas_extras, tarifas_obs,
      declaradas, processadas, aptas, nao_aptas, identificar, itens, arquivo_em, observacao, atualizado_por)
    values (${envioId}, ${n.status_meli}, ${n.coletado_em}, ${n.volumes}, ${n.recebido_em}, ${n.proc_inicio_em}, ${n.proc_fim_em}, ${n.custo_coleta}, ${n.volume_m3}, ${n.distancia_km}, ${n.tarifas_extras}, ${n.tarifas_obs},
      ${n.declaradas}, ${n.processadas}, ${n.aptas}, ${n.nao_aptas}, ${n.identificar}, ${sql.json(itens as never)}, ${n.arquivo_em}, ${n.observacao}, ${eu.login})
    on conflict (envio_id) do update set status_meli = excluded.status_meli, coletado_em = excluded.coletado_em, volumes = excluded.volumes, recebido_em = excluded.recebido_em,
      proc_inicio_em = excluded.proc_inicio_em, proc_fim_em = excluded.proc_fim_em, custo_coleta = excluded.custo_coleta, volume_m3 = excluded.volume_m3, distancia_km = excluded.distancia_km,
      tarifas_extras = excluded.tarifas_extras, tarifas_obs = excluded.tarifas_obs, declaradas = excluded.declaradas, processadas = excluded.processadas, aptas = excluded.aptas,
      nao_aptas = excluded.nao_aptas, identificar = excluded.identificar, itens = excluded.itens, arquivo_em = excluded.arquivo_em, observacao = excluded.observacao,
      atualizado_em = now(), atualizado_por = excluded.atualizado_por`;
  const { itens: _i, ...resumo } = n;
  await auditarFull(eu, envioId, e.pedido, 'recebimento.salvar', a ? { declaradas: a.declaradas, processadas: a.processadas, custo_coleta: a.custo_coleta } : null, { ...resumo, linhas: itens.length });
  return { ok: true };
}
async function listarRecebimentos(ini: string, fim: string) {
  const recebimentos = await sql`select r.envio_id, r.status_meli, r.coletado_em, r.volumes, r.recebido_em, r.proc_inicio_em, r.proc_fim_em, r.custo_coleta, r.volume_m3, r.distancia_km, r.tarifas_extras, r.tarifas_obs,
      r.declaradas, r.processadas, r.aptas, r.nao_aptas, r.identificar, r.atualizado_em, r.atualizado_por,
      (select count(*)::int from jsonb_array_elements(r.itens) i where (i->>'processadas')::int <> (i->>'declaradas')::int) as linhas_dif,
      e.id::text as envio, e.pedido, e.cnpj_id, e.plataforma, e.data_expedicao::text as data_expedicao, e.pares_plan, e.pares_envio,
      (select ro.saida_em from operacoes.full_romaneio_envios re join operacoes.full_romaneios ro on ro.id = re.romaneio_id where re.envio_id = e.id) as saida_em,
      (select count(*)::int from operacoes.full_divergencias d where d.envio_id = e.id and d.status <> 'cancelada') as divergencias
    from operacoes.full_envios e left join operacoes.full_recebimentos r on r.envio_id = e.id
    where e.status = 'expedido' and e.data_expedicao between ${ini}::date and ${fim}::date order by e.data_expedicao, e.id`;
  return { ini, fim, recebimentos: recebimentos.map((r) => ({ ...recJs({ ...r, envio_id: r.envio_id ?? null }), envio_id: r.envio_id ? String(r.envio_id) : null })) };
}

// Apontamento de etapa: uma ou mais pessoas trabalhando juntas numa etapa, em um ou mais períodos (pausa, almoço, outro dia).
// separacao / conferencia / etiquetagem são por envio; carregamento é por romaneio (o veículo é carregado de uma vez).
// (a tabela continua se chamando full_coletas: a separação foi a primeira etapa medida)
const ETAPAS_TRAB = ['separacao', 'conferencia', 'etiquetagem', 'carregamento'];
async function salvarColeta(eu: Usuario, b: Record<string, unknown>) {
  const id = b.id ? Number(b.id) : null;
  const etapa = String(b.etapa || 'separacao');
  if (!ETAPAS_TRAB.includes(etapa)) throw new Erro(400, 'Etapa inválida');
  const porRomaneio = etapa === 'carregamento';
  const envioId = porRomaneio ? null : Number(b.envio_id), romaneioId = porRomaneio ? Number(b.romaneio_id) : null;
  const coletadores = [...new Set((Array.isArray(b.coletadores) ? b.coletadores : [])
    .map((x) => String(x || '').trim().toLowerCase().replace(/\s+/g, ' ')).filter(Boolean))];
  if (!coletadores.length) throw new Erro(400, 'Informe quem trabalhou na etapa');
  if (coletadores.length > 10) throw new Erro(400, 'No máximo 10 pessoas por apontamento');
  const cesto = etapa === 'separacao' && b.cesto ? String(b.cesto).trim().slice(0, 40) || null : null;
  const pares = intOuNull(b.pares, 'Pares'), caixas = intOuNull(b.caixas, 'Caixas');
  const periodos = (Array.isArray(b.periodos) ? b.periodos : []).map((p: Record<string, unknown>, i: number) => {
    const inicio = dataHoraOuNull(p?.inicio, `Período ${i + 1}: início`), fim = dataHoraOuNull(p?.fim, `Período ${i + 1}: fim`);
    if (!inicio) throw new Erro(400, `Período ${i + 1}: informe o início`);
    if (fim && fim < inicio) throw new Erro(400, `Período ${i + 1}: o fim está antes do início`);
    return { inicio, fim };
  }).sort((x, y) => x.inicio.localeCompare(y.inicio));
  for (let i = 1; i < periodos.length; i++) {
    const ant = periodos[i - 1];
    if (!ant.fim || ant.fim > periodos[i].inicio) throw new Erro(400, 'Os períodos se sobrepõem (ou há um período sem fim antes de outro)');
  }
  const c = { etapa, coletadores, cesto, pares, caixas, periodos };

  let pedido: string | null = null;
  if (porRomaneio) {
    const [r] = await sql`select id, status from operacoes.full_romaneios where id = ${romaneioId}`;
    if (!r) throw new Erro(404, 'Romaneio não encontrado');
    if (r.status === 'cancelado') throw new Erro(400, 'Romaneio cancelado');
    if (r.status === 'expedido' && !pode(eu, 'full', 'gerir')) throw new Erro(403, 'Veículo já saiu: só um líder mexe no carregamento');
  } else {
    const [e] = await sql`select id, pedido, status from operacoes.full_envios where id = ${envioId}`;
    if (!e) throw new Erro(404, 'Envio não encontrado');
    if (['expedido', 'cancelado'].includes(e.status) && !pode(eu, 'full', 'gerir'))
      throw new Erro(403, 'Envio já fechado: só um líder pode mexer nos apontamentos');
    pedido = e.pedido;
  }

  return await sql.begin(async (tx) => {
    let cid = id, antes = null;
    if (!cid) {
      const [n] = await tx`insert into operacoes.full_coletas (envio_id, romaneio_id, etapa, coletadores, cesto, pares, caixas, criado_por, atualizado_por)
        values (${envioId}, ${romaneioId}, ${etapa}, ${coletadores}, ${cesto}, ${pares}, ${caixas}, ${eu.login}, ${eu.login}) returning id`;
      cid = n.id;
    } else {
      const [a] = await tx`
        select c.etapa, c.coletadores, c.cesto, c.pares, c.caixas,
               coalesce((select json_agg(json_build_object('inicio', p.inicio, 'fim', p.fim) order by p.inicio) from operacoes.full_coleta_periodos p where p.coleta_id = c.id), '[]') as periodos
        from operacoes.full_coletas c
        where c.id = ${cid} and c.envio_id is not distinct from ${envioId}::bigint and c.romaneio_id is not distinct from ${romaneioId}::bigint for update`;
      if (!a) throw new Erro(404, 'Apontamento não encontrado');
      if (a.etapa !== etapa) throw new Erro(400, 'Não dá para trocar a etapa de um apontamento: exclua e lance de novo');
      antes = a;
      await tx`update operacoes.full_coletas set coletadores = ${coletadores}, cesto = ${cesto}, pares = ${pares}, caixas = ${caixas},
               atualizado_em = now(), atualizado_por = ${eu.login} where id = ${cid}`;
      await tx`delete from operacoes.full_coleta_periodos where coleta_id = ${cid}`;
    }
    for (const p of periodos) await tx`insert into operacoes.full_coleta_periodos (coleta_id, inicio, fim) values (${cid}, ${p.inicio}, ${p.fim})`;
    if (porRomaneio) await tx`insert into operacoes.full_romaneio_eventos (romaneio_id, por, acao, antes, depois)
             values (${romaneioId}, ${eu.login}, ${id ? 'carregamento.alterar' : 'carregamento.incluir'}, ${antes ? tx.json(antes as never) : null}, ${tx.json(c as never)})`;
    else await tx`insert into operacoes.full_eventos (envio_id, pedido, por, acao, antes, depois)
             values (${envioId}, ${pedido}, ${eu.login}, ${id ? 'coleta.alterar' : 'coleta.incluir'}, ${antes ? tx.json(antes as never) : null}, ${tx.json(c as never)})`;
    return { ok: true, id: cid };
  });
}

async function excluirColeta(eu: Usuario, id: number) {
  const [a] = await sql`select c.id, c.envio_id, c.romaneio_id, c.etapa, c.coletadores, c.cesto, c.pares, c.caixas,
                               coalesce(e.pedido, '') as pedido, coalesce(e.status, r.status) as status
                        from operacoes.full_coletas c
                        left join operacoes.full_envios e on e.id = c.envio_id
                        left join operacoes.full_romaneios r on r.id = c.romaneio_id
                        where c.id = ${id}`;
  if (!a) throw new Erro(404, 'Apontamento não encontrado');
  if (['expedido', 'cancelado'].includes(a.status) && !pode(eu, 'full', 'gerir'))
    throw new Erro(403, 'Já fechado: só um líder pode mexer nos apontamentos');
  await sql`delete from operacoes.full_coletas where id = ${id}`;
  const antes = { etapa: a.etapa, coletadores: a.coletadores, cesto: a.cesto, pares: a.pares, caixas: a.caixas };
  if (a.romaneio_id) await sql`insert into operacoes.full_romaneio_eventos (romaneio_id, por, acao, antes, depois) values (${a.romaneio_id}, ${eu.login}, 'carregamento.excluir', ${sql.json(antes as never)}, null)`;
  else await auditarFull(eu, a.envio_id, a.pedido, 'coleta.excluir', antes, null);
  return { ok: true };
}

// Tempos e equipe por etapa: apontamentos com algum período começando no intervalo.
// O cálculo (pares por hora-pessoa, crédito dividido pela equipe) é feito no portal.
async function produtividadeFull(ini: string, fim: string) {
  const aps = await sql`
    select c.id, c.etapa, c.envio_id, c.romaneio_id, c.coletadores, c.pares, c.caixas,
           e.pedido, e.cnpj_id, e.pares_plan, e.pares_envio, e.caixas as envio_caixas, e.status as envio_status,
           (select coalesce(sum(coalesce(x.pares_envio, x.pares_plan)), 0)::int from operacoes.full_romaneio_envios re join operacoes.full_envios x on x.id = re.envio_id where re.romaneio_id = c.romaneio_id) as rom_pares,
           (select coalesce(sum(x.caixas), 0)::int from operacoes.full_romaneio_envios re join operacoes.full_envios x on x.id = re.envio_id where re.romaneio_id = c.romaneio_id) as rom_caixas,
           json_agg(json_build_object('inicio', p.inicio, 'fim', p.fim) order by p.inicio) as periodos
    from operacoes.full_coletas c
    join operacoes.full_coleta_periodos p on p.coleta_id = c.id
    left join operacoes.full_envios e on e.id = c.envio_id
    where c.id in (select coleta_id from operacoes.full_coleta_periodos
                   where inicio >= (${ini}::date)::timestamp at time zone 'America/Sao_Paulo'
                     and inicio <  (${fim}::date + 1)::timestamp at time zone 'America/Sao_Paulo')
    group by c.id, e.id
    order by min(p.inicio)`;
  return { ini, fim, apontamentos: aps };
}

// ---------- Ritmo de separação por bloco (17/12): o bloco 4 foi liberado e esgotado antes dos demais? ----------
// Base: relatório de separações do Seenc (robô). Horário = "Separado em" (bipagem) em Brasília; onda = operador × início.
// "Fim do bloco 4" = horário em que 95% dos pares do bloco 4 do dia já tinham sido bipados (o resto costuma ser pedido que entra tarde).
async function ritmoSeparacao(ini: string, fim: string, lojaQ: string, baseQ: string, diaQ: string | null, porPessoa: boolean) {
  const loja = ['DIGOS', 'CACAL', 'DROSA'].includes(lojaQ) ? lojaQ : 'DIGOS', base = ['cross', 'full', 'sem_canal', 'todos'].includes(baseQ) ? baseQ : 'cross';
  const V = (a: string, b: string) => sql`select dia, coalesce(bloco, 0) as bloco, coalesce(rua, 0) as rua, pares, coalesce(feito_em, inicio_em) as t, operador, inicio_em, fim_em, pedido
    from operacoes.vw_seenc_separacao where dia between ${a}::date and ${b}::date and cnpj_id = ${loja} and (${base} = 'todos' or classe = ${base}) and coalesce(feito_em, inicio_em) is not null`;
  const dias = await sql`with v as (${V(ini, fim)}),
    d as (select dia, min(t) filter (where bloco = 4) as b4_ini, percentile_disc(0.95) within group (order by t) filter (where bloco = 4) as b4_fim, max(t) filter (where bloco = 4) as b4_ult,
            min(t) filter (where bloco not in (0, 4)) as out_ini, coalesce(sum(pares) filter (where bloco = 4), 0)::float8 as p4,
            coalesce(sum(pares) filter (where bloco not in (0, 4)), 0)::float8 as pout, coalesce(sum(pares) filter (where bloco = 0), 0)::float8 as p0 from v group by dia),
    a as (select v.dia, coalesce(sum(v.pares) filter (where v.bloco not in (0, 4) and v.t < d.b4_fim), 0)::float8 as pout_antes from v join d using (dia) group by v.dia),
    op as (select dia, operador, inicio_em, pedido, bool_or(bloco = 4) as p4, bool_or(bloco not in (0, 4)) as po, min(t) as t0 from v group by 1, 2, 3, 4),
    o as (select dia, operador, inicio_em, bool_or(p4) as tem4, bool_or(po) as outros, bool_or(po and not p4) as so_outros, min(t0) as t0 from op group by 1, 2, 3),
    w as (select o.dia, count(*)::int as ondas, count(*) filter (where tem4 and so_outros)::int as mistas,
            count(*) filter (where not tem4 and outros and coalesce(o.inicio_em, o.t0) < d.b4_fim)::int as outras_antes from o join d using (dia) group by o.dia)
    select d.dia::text as dia, d.b4_ini, d.b4_fim, d.b4_ult, d.out_ini, d.p4, d.pout, d.p0, a.pout_antes, w.ondas, w.mistas, w.outras_antes
    from d join a using (dia) join w using (dia) order by d.dia`;
  const dia = diaQ && dataValida(diaQ) ? diaQ : ((dias as any[]).at(-1)?.dia || null);
  let detalhe = null;
  if (dia) {
    const min = await sql`with v as (${V(dia, dia)})
      select (extract(hour from t at time zone 'America/Sao_Paulo') * 60 + extract(minute from t at time zone 'America/Sao_Paulo'))::int as m, bloco, rua, sum(pares)::float8 as p
      from v group by 1, 2, 3 order by 1`;
    const ondas = await sql`with v as (${V(dia, dia)})
      select ${porPessoa ? sql`initcap(lower(operador))` : sql`null::text`} as operador, inicio_em, max(fim_em) as fim_em, min(t) as t0, max(t) as t1, sum(pares)::float8 as pares,
        count(distinct pedido)::int as pedidos, jsonb_object_agg(bloco, pb) as blocos,
        count(distinct pedido) filter (where not p4 and po)::int as ped_outros, count(distinct pedido) filter (where p4)::int as ped_b4
      from (select operador, inicio_em, fim_em, t, pares, pedido, bloco, sum(pares) over (partition by operador, inicio_em, bloco) as pb,
              bool_or(bloco = 4) over (partition by operador, inicio_em, pedido) as p4, bool_or(bloco not in (0, 4)) over (partition by operador, inicio_em, pedido) as po from v) x
      group by operador, inicio_em order by min(t)`;
    detalhe = { dia, minutos: (min as any[]).map((r) => [r.m, r.bloco, r.rua, r.p]), ondas };
  }
  return { ini, fim, loja, base, dias, detalhe, por_pessoa: porPessoa };
}


// Produção consolidada do time (por enquanto o FULL; CROSS, inventário e movimentações entram aqui)
// ---------- Indicadores do Cross (Produção do time): relatório "Ações de usuários - separação" do Seenc (Dados do Seenc) ----------
// base: cross (padrão) | full | sem_canal | todos. Pares = quantidade separada no endereço (um item tirado de 2 endereços vira 2 linhas).
// Onda = mesmo operador com o mesmo início e fim de separação (o Seenc separa vários pedidos juntos). Hora efetiva = união das ondas
// do operador no dia (pausa entre ondas não conta). Intervalo entre bipagens = diferença entre "Separado em" seguidos do operador
// no dia (o Seenc grava em minutos); acima de 30 min conta como pausa e fica fora da média.
// Filtro de bloco: as horas efetivas do operador no dia são divididas entre os blocos na proporção dos pares de cada onda
// (a onda passa por mais de um bloco e o relatório não diz quanto tempo ficou em cada um); o intervalo entre bipagens é o que
// termina numa bipagem do bloco. Filtro de operador e números por pessoa: só para quem administra Pessoas e acessos.
async function indicadoresCross(ini: string, fim: string, loja: string, base: string, porPessoa: boolean, blocoQ: string | null = null, opQ: string | null = null, leve = false) {
  // leve = só o que a Visão geral usa (totais, dias, ondas, pessoas). As consultas saem todas juntas (Promise.all) em vez de uma por vez.
  const lj = ['DIGOS', 'CACAL', 'DROSA'].includes(loja) ? loja : 'todos', bs = ['cross', 'full', 'sem_canal', 'todos'].includes(base) ? base : 'cross';
  const bl = blocoQ != null && /^\d{1,2}$/.test(String(blocoQ)) ? Number(blocoQ) : null, op = porPessoa && opQ ? String(opQ).slice(0, 80) : null;
  const pClasses = leve ? [] : sql`select classe, coalesce(canal, '') as canal, coalesce(forma_entrega, '') as forma, coalesce(perfil, '') as perfil,
      count(*)::int as linhas, sum(pares)::float8 as pares, count(distinct pedido)::int as pedidos
    from operacoes.vw_seenc_separacao where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj})
    group by 1, 2, 3, 4 order by 6 desc nulls last`;
  const pBlocos = leve ? [] : sql`select coalesce(bloco, 0) as bloco, sum(pares)::float8 as pares from operacoes.vw_seenc_separacao
    where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj}) and (${bs} = 'todos' or classe = ${bs}) and (${op}::text is null or operador = ${op}::text)
    group by 1 order by 1`;
  const pListaOps = porPessoa && !leve ? sql`select operador, sum(pares)::float8 as pares from operacoes.vw_seenc_separacao
    where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj}) and (${bs} = 'todos' or classe = ${bs}) group by 1 order by 1` : [];
  const pDias = sql`select dia::text as dia, sum(pares)::float8 as pares, count(distinct pedido)::int as pedidos, count(*)::int as linhas, count(distinct operador)::int as operadores,
      min(coalesce(feito_em, inicio_em)) as primeira, max(coalesce(feito_em, fim_em)) as ultima,
      coalesce(sum(pares) filter (where bloco = 4), 0)::float8 as bl4, coalesce(sum(pares) filter (where bloco is null or bloco = 0), 0)::float8 as sem_end,
      count(distinct pedido) filter (where motivo_abandono is not null)::int as abandonos
    from operacoes.vw_seenc_separacao where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj}) and (${bs} = 'todos' or classe = ${bs})
      and (${bl}::int is null or coalesce(bloco, 0) = ${bl}::int) and (${op}::text is null or operador = ${op}::text)
    group by 1 order by 1`;
  // ondas (operador × início × fim) com os pares do bloco filtrado, e intervalos entre bipagens (calculados com todas as bipagens do operador)
  // tb = tempo de bipagem da onda (minutos entre bipagens seguidas de até 30 min + 1 min por trecho). Quando o Seenc grava início e
  // fim quase iguais (ex.: separação do Full), o tempo da onda passa a ser o tempo de bipagem.
  const pOndas = sql`select dia::text as dia, operador, inicio_em, fim_em, sum(pares)::float8 as pares,
      coalesce(sum(pares) filter (where ${bl}::int is null or coalesce(bloco, 0) = ${bl}::int), 0)::float8 as pb,
      count(distinct pedido) filter (where ${bl}::int is null or coalesce(bloco, 0) = ${bl}::int)::int as pedidos,
      min(feito_em) as pbip, (coalesce(sum(g) filter (where g <= 30), 0) + count(*) filter (where feito_em is not null and (g is null or g > 30)))::float8 as tb
    from (select v.*, extract(epoch from feito_em - lag(feito_em) over (partition by dia, operador, inicio_em, fim_em order by feito_em)) / 60 as g
      from operacoes.vw_seenc_separacao v where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj}) and (${bs} = 'todos' or classe = ${bs})
        and (${op}::text is null or operador = ${op}::text)
        and inicio_em is not null and fim_em is not null and fim_em >= inicio_em and fim_em - inicio_em < interval '12 hours') t
    group by 1, 2, 3, 4`;
  const pGaps = sql`select dia::text as dia, operador, count(*) filter (where g <= 30)::int as n, coalesce(sum(g) filter (where g <= 30), 0)::float8 as soma,
      count(*) filter (where g > 30)::int as pausas, coalesce(sum(g) filter (where g > 30), 0)::float8 as pausa_min
    from (select dia, operador, bloco, extract(epoch from feito_em - lag(feito_em) over (partition by dia, operador order by feito_em)) / 60 as g
      from operacoes.vw_seenc_separacao where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj}) and (${bs} = 'todos' or classe = ${bs})
        and (${op}::text is null or operador = ${op}::text) and feito_em is not null and pares > 0) t
    where g is not null and (${bl}::int is null or coalesce(bloco, 0) = ${bl}::int) group by 1, 2`;
  const pOpDia = sql`select dia::text as dia, operador, sum(pares)::float8 as pares, count(distinct pedido)::int as pedidos, count(*)::int as linhas,
      coalesce(sum(pares) filter (where bloco = 4), 0)::float8 as bl4,
      min(coalesce(feito_em, inicio_em)) as primeira, max(coalesce(feito_em, fim_em)) as ultima
    from operacoes.vw_seenc_separacao where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj}) and (${bs} = 'todos' or classe = ${bs})
      and (${bl}::int is null or coalesce(bloco, 0) = ${bl}::int) and (${op}::text is null or operador = ${op}::text)
    group by 1, 2`;
  const pOps = sql`select operador, sum(pares)::float8 as pares, count(distinct pedido)::int as pedidos, count(*)::int as linhas, count(distinct dia)::int as dias
    from operacoes.vw_seenc_separacao where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj}) and (${bs} = 'todos' or classe = ${bs})
      and (${bl}::int is null or coalesce(bloco, 0) = ${bl}::int) and (${op}::text is null or operador = ${op}::text)
    group by 1 order by 1`;
  const pEnderecos = leve ? [] : sql`select coalesce(endereco, '(sem endereço)') as e, bloco, rua, predio, andar, sum(pares)::float8 as pares, count(*)::int as linhas, count(distinct pedido)::int as pedidos
    from operacoes.vw_seenc_separacao where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj}) and (${bs} = 'todos' or classe = ${bs})
      and (${bl}::int is null or coalesce(bloco, 0) = ${bl}::int) and (${op}::text is null or operador = ${op}::text)
    group by 1, 2, 3, 4, 5`;
  const pHoras = leve ? [] : sql`select extract(hour from feito_em at time zone 'America/Sao_Paulo')::int as h, sum(pares)::float8 as pares, count(distinct dia)::int as dias
    from operacoes.vw_seenc_separacao where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj}) and (${bs} = 'todos' or classe = ${bs}) and feito_em is not null
      and (${bl}::int is null or coalesce(bloco, 0) = ${bl}::int) and (${op}::text is null or operador = ${op}::text)
    group by 1 order by 1`;
  const pPerfis = leve ? [] : sql`select coalesce(perfil, '(sem perfil)') as perfil, sum(pares)::float8 as pares, count(distinct pedido)::int as pedidos, count(*)::int as linhas
    from operacoes.vw_seenc_separacao where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj}) and (${bs} = 'todos' or classe = ${bs})
      and (${bl}::int is null or coalesce(bloco, 0) = ${bl}::int) and (${op}::text is null or operador = ${op}::text)
    group by 1 order by 2 desc nulls last`;
  const pAbandonos = leve ? [] : sql`select motivo_abandono as motivo, count(distinct pedido)::int as pedidos, count(*)::int as linhas
    from operacoes.vw_seenc_separacao where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj}) and (${bs} = 'todos' or classe = ${bs}) and motivo_abandono is not null
      and (${bl}::int is null or coalesce(bloco, 0) = ${bl}::int) and (${op}::text is null or operador = ${op}::text)
    group by 1 order by 2 desc`;
  // pedidos que precisaram de mais de um bloco (o separador andou entre blocos): olha o pedido inteiro, mesmo com filtro de bloco
  const pMb = leve ? [] : sql`select count(*)::int as pedidos, count(*) filter (where nb > 1)::int as multi from (select pedido, count(distinct bloco) filter (where bloco > 0) as nb,
      bool_or(${bl}::int is null or coalesce(bloco, 0) = ${bl}::int) as tem
    from operacoes.vw_seenc_separacao where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj}) and (${bs} = 'todos' or classe = ${bs})
      and (${op}::text is null or operador = ${op}::text) group by pedido) t where tem`;
  const pCargas = leve ? [] : sql`select cnpj_id, min(periodo_ini)::text as de, max(periodo_fim)::text as ate, count(*)::int as cargas from operacoes.seenc_cargas
    where tipo = 'separacao' and status = 'ok' and periodo_ini <= ${fim}::date and periodo_fim >= ${ini}::date group by 1`;
  const pPt = sql`select count(distinct pedido)::int as pedidos, count(distinct operador)::int as operadores from operacoes.vw_seenc_separacao
    where dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or cnpj_id = ${lj}) and (${bs} = 'todos' or classe = ${bs})
      and (${bl}::int is null or coalesce(bloco, 0) = ${bl}::int) and (${op}::text is null or operador = ${op}::text)`;
  const [classes, blocos, listaOps, dias, ondas, gaps, opDia, ops, enderecos, horas, perfis, abandonos, mbR, cargas, ptR] = await Promise.all([
    pClasses, pBlocos, pListaOps, pDias, pOndas, pGaps, pOpDia, pOps, pEnderecos, pHoras, pPerfis, pAbandonos, pMb, pCargas, pPt]) as any[];
  const mb = (mbR as any[])[0], pt = (ptR as any[])[0];
  // horas efetivas: união das ondas por dia × operador; com filtro de bloco, só a parte proporcional aos pares do bloco
  const uniao = (iv: [number, number][]) => { iv.sort((a, b) => a[0] - b[0]); let t = 0, a = -1, b = -1; for (const [x, y] of iv) { if (x > b) { if (b > a) t += b - a; a = x; b = y; } else b = Math.max(b, y); } if (b > a) t += b - a; return t / 60e3; };
  const porDO = new Map<string, { iv: [number, number][]; dur: number; durB: number }>(), od: Record<string, { n: number; min: number; ped: number; pares: number }> = {};
  for (const o of ondas as any[]) { const k = `${o.dia}|${o.operador}`, sh = o.pares > 0 ? o.pb / o.pares : 0;
    let a = new Date(o.inicio_em).getTime(), b = new Date(o.fim_em).getTime(), d = (b - a) / 60e3;
    if (Number(o.tb) > d) { if (o.pbip) a = Math.min(a, new Date(o.pbip).getTime()); d = Number(o.tb); b = a + d * 60e3; }
    const x = porDO.get(k) || porDO.set(k, { iv: [], dur: 0, durB: 0 }).get(k)!; x.iv.push([a, b]); x.dur += d; x.durB += d * sh;
    if (o.pb > 0) { const y = od[o.dia] ||= { n: 0, min: 0, ped: 0, pares: 0 }; y.n++; y.min += d; y.ped += o.pedidos; y.pares += o.pb; } }
  const efDO = new Map<string, number>();
  for (const [k, x] of porDO) { const u = uniao(x.iv); efDO.set(k, bl == null ? u : x.dur > 0 ? u * x.durB / x.dur : 0); }
  const efDia: Record<string, number> = {}, efOp: Record<string, number> = {};
  for (const [k, m] of efDO) { const [d, o] = k.split('|'); efDia[d] = (efDia[d] || 0) + m; efOp[o] = (efOp[o] || 0) + m; }
  const gDia: Record<string, any> = {}, gOp: Record<string, any> = {}, gDO: Record<string, any> = {}, gTot = { n: 0, soma: 0, pausas: 0, pausa_min: 0 };
  for (const g of gaps as any[]) { for (const [M, k] of [[gDia, g.dia], [gOp, g.operador], [gDO, `${g.dia}|${g.operador}`]] as [Record<string, any>, string][]) {
      const x = M[k] ||= { n: 0, soma: 0, pausas: 0, pausa_min: 0 }; x.n += g.n; x.soma += g.soma; x.pausas += g.pausas; x.pausa_min += g.pausa_min; }
    gTot.n += g.n; gTot.soma += g.soma; gTot.pausas += g.pausas; gTot.pausa_min += g.pausa_min; }
  // horário da 1ª e da última separação: minutos do dia (Brasília)
  const minDia = (t: any) => { if (!t) return null; const d = new Date(new Date(t).getTime() - 3 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  const hOp: Record<string, { p: number[]; u: number[] }> = {};
  for (const x of opDia as any[]) { const h = hOp[x.operador] ||= { p: [], u: [] }; const p = minDia(x.primeira), u = minDia(x.ultima); if (p != null) h.p.push(p); if (u != null) h.u.push(u); }
  const media = (a: number[]) => a.length ? a.reduce((t, v) => t + v, 0) / a.length : null;
  const tot = (dias as any[]).reduce((t, d) => ({ pares: t.pares + d.pares, linhas: t.linhas + d.linhas, bl4: t.bl4 + d.bl4, sem_end: t.sem_end + d.sem_end }), { pares: 0, linhas: 0, bl4: 0, sem_end: 0 });
  const ondasTot = Object.values(od).reduce((t, x) => ({ n: t.n + x.n, min: t.min + x.min, ped: t.ped + x.ped, pares: t.pares + x.pares }), { n: 0, min: 0, ped: 0, pares: 0 });
  return { ini, fim, loja: lj, base: bs, bloco: bl, operador: op, hoje: hojeBRT(), classes, cargas, blocos, lista_operadores: porPessoa ? listaOps : null,
    tot: { ...tot, pedidos: pt?.pedidos || 0, operadores: pt?.operadores || 0, dias: (dias as any[]).length, horas_ef: Object.values(efDia).reduce((t, v) => t + v, 0) / 60,
      ondas: ondasTot.n, onda_min: ondasTot.n ? ondasTot.min / ondasTot.n : null, onda_pedidos: ondasTot.n ? ondasTot.ped / ondasTot.n : null, onda_pares: ondasTot.n ? ondasTot.pares / ondasTot.n : null,
      gap_min: gTot.n ? gTot.soma / gTot.n : null, pausas: gTot.pausas, pausa_h: gTot.pausa_min / 60,
      primeira_media: media((dias as any[]).map((d) => minDia(d.primeira)).filter((v) => v != null) as number[]),
      ultima_media: media((dias as any[]).map((d) => minDia(d.ultima)).filter((v) => v != null) as number[]),
      multi_bloco: mb?.multi || 0, pedidos_bloco: mb?.pedidos || 0 },
    dias: (dias as any[]).map((d) => ({ ...d, primeira: minDia(d.primeira), ultima: minDia(d.ultima), horas_ef: (efDia[d.dia] || 0) / 60, ondas: od[d.dia]?.n || 0,
      onda_min: od[d.dia]?.n ? od[d.dia].min / od[d.dia].n : null, gap_min: gDia[d.dia]?.n ? gDia[d.dia].soma / gDia[d.dia].n : null, pausas: gDia[d.dia]?.pausas || 0 })),
    horas, enderecos, perfis, abandonos,
    operadores: porPessoa ? (ops as any[]).map((o) => ({ ...o, horas_ef: (efOp[o.operador] || 0) / 60, gap_min: gOp[o.operador]?.n ? gOp[o.operador].soma / gOp[o.operador].n : null,
      pausas: gOp[o.operador]?.pausas || 0, primeira_media: media(hOp[o.operador]?.p || []), ultima_media: media(hOp[o.operador]?.u || []) })) : null,
    // operador × dia (comparativo dia a dia e mês a mês, montado na tela): gap_n/gap_soma para refazer a média ao juntar dias
    matriz: porPessoa ? (opDia as any[]).map((x) => { const k = `${x.dia}|${x.operador}`; return { dia: x.dia, operador: x.operador, pares: x.pares, pedidos: x.pedidos, linhas: x.linhas,
      bl4: x.bl4, horas_ef: (efDO.get(k) || 0) / 60, gap_n: gDO[k]?.n || 0, gap_soma: gDO[k]?.soma || 0, pausas: gDO[k]?.pausas || 0, primeira: minDia(x.primeira), ultima: minDia(x.ultima) }; }) : null };
}
// ---------- Produção do time: Conferência, Alocação e Inventário (relatório "Ações de usuários" do Seenc) ----------
// conferencia: volume = pares conferidos (Quantidade separada); hora efetiva = união dos intervalos "iniciada → finalizada" de cada pedido.
// alocacao: volume = unidades alocadas (Quantidade posterior − anterior); inventario: volume = itens contados (SKU × endereço),
//   divergência = quantidade anterior ≠ posterior (acuracidade = sem divergência ÷ contados).
// movimentacao (15/12/2026): volume = Quantidade movimentada; endereço/bloco = o de DESTINO (para onde o par foi); sem divergência.
// Alocação, movimentação e inventário não têm início/fim: hora efetiva = soma dos intervalos entre registros seguidos de até 30 min + 1 min por trecho.
const PROCS = ['conferencia', 'alocacao', 'movimentacao', 'inventario'];
async function indicadoresProc(proc: string, ini: string, fim: string, loja: string, porPessoa: boolean, blocoQ: string | null = null, opQ: string | null = null, leve = false, baseQ: string | null = null) {
  if (!PROCS.includes(proc)) throw new Erro(400, 'Processo inválido');
  // conferência: Cross × Full pela mesma regra da separação (forma de entrega / perfil / canal com "full" = Full)
  const cls = proc === 'conferencia' && ['cross', 'full', 'sem_canal'].includes(String(baseQ)) ? String(baseQ) : 'todos';
  const lj = ['DIGOS', 'CACAL', 'DROSA'].includes(loja) ? loja : 'todos';
  const bl = proc !== 'conferencia' && blocoQ != null && /^\d{1,2}$/.test(String(blocoQ)) ? Number(blocoQ) : null, op = porPessoa && opQ ? String(opQ).slice(0, 80) : null;
  // linhas do processo no período (a mesma "base" para todas as consultas)
  const base = sql`select a.dia, initcap(lower(a.operador)) as operador, a.inicio_em, a.fim_em, coalesce(a.feito_em, a.fim_em, a.inicio_em) as em, a.pedido,
        coalesce(a.status_pedido, a.dados->>'Status', '') as status, nullif(a.motivo_abandono, '') as motivo, coalesce(a.perfil, '') as perfil, coalesce(a.canal, '') as canal,
        upper(e.ende) as endereco, a.sku,
        substring(upper(e.ende) from '(?:^|-)BL(\\d+)(?:-|$)')::int as bloco, substring(upper(e.ende) from '(?:^|-)RUA(\\d+)(?:-|$)')::int as rua,
        substring(upper(e.ende) from '(?:^|-)P(\\d+)(?:-|$)')::int as predio,
        case when ${proc} = 'movimentacao' then coalesce(a.qtd, 0)
             else coalesce(nullif(replace(regexp_replace(coalesce(a.dados->>'Quantidade anterior', ''), '[^0-9,-]', '', 'g'), ',', '.'), '')::numeric, 0) end as ant,
        coalesce(a.qtd, 0) as pos,
        case when concat_ws(' ', a.forma_entrega, a.perfil, a.canal) ~* 'full' then 'full'
             when coalesce(a.canal, '') = '' and coalesce(a.forma_entrega, '') = '' then 'sem_canal' else 'cross' end as classe,
        case when ${proc} = 'conferencia' then coalesce(a.qtd, a.qtd_solicitada, 0)
             when ${proc} = 'alocacao' then greatest(coalesce(a.qtd, 0) - coalesce(nullif(replace(regexp_replace(coalesce(a.dados->>'Quantidade anterior', ''), '[^0-9,-]', '', 'g'), ',', '.'), '')::numeric, 0), 0)
             when ${proc} = 'movimentacao' then coalesce(a.qtd, 0)
             else 1 end::float8 as vol
      from operacoes.seenc_acoes a
      cross join lateral (select case when ${proc} = 'movimentacao' then coalesce(nullif(a.endereco_destino, ''), a.endereco) else a.endereco end as ende) e
      where a.tipo = ${proc} and a.dia between ${ini}::date and ${fim}::date and (${lj} = 'todos' or a.cnpj_id = ${lj})
        and coalesce(a.operador, '') <> '' and not (${proc} = 'inventario' and coalesce(a.dados->>'Status', '') ~* 'cancel')`;
  const filtro = sql`(${bl}::int is null or coalesce(bloco, 0) = ${bl}::int) and (${op}::text is null or operador = ${op}::text) and (${cls} = 'todos' or classe = ${cls})`;
  const p_classes = proc === 'conferencia' && !leve ? sql`select classe, sum(vol)::float8 as vol, count(distinct pedido)::int as pedidos from (${base}) b
    where (${op}::text is null or operador = ${op}::text) group by 1` : [];
  const p_dias = sql`select dia::text as dia, sum(vol)::float8 as vol, count(*)::int as linhas, count(distinct pedido)::int as pedidos, count(distinct operador)::int as operadores,
      count(distinct endereco)::int as enderecos, min(coalesce(inicio_em, em)) as primeira, max(em) as ultima,
      count(*) filter (where ant <> pos)::int as div, coalesce(sum(pos - ant), 0)::float8 as aj_liq, coalesce(sum(abs(pos - ant)), 0)::float8 as aj_abs,
      count(distinct pedido) filter (where motivo is not null)::int as abandonos, count(distinct pedido) filter (where status ~* 'cancel')::int as cancelados
    from (${base}) b where ${filtro} group by 1 order by 1`;
  const p_opDia = sql`select dia::text as dia, operador, sum(vol)::float8 as vol, count(*)::int as linhas, count(distinct pedido)::int as pedidos,
      count(*) filter (where ant <> pos)::int as div, min(coalesce(inicio_em, em)) as primeira, max(em) as ultima
    from (${base}) b where ${filtro} group by 1, 2`;
  // intervalos entre registros seguidos do operador no dia (acima de 30 min = pausa); trechos = quantos blocos contínuos de trabalho
  const p_gaps = sql`select dia::text as dia, operador, count(*) filter (where g <= 30)::int as n, coalesce(sum(g) filter (where g <= 30), 0)::float8 as soma,
      count(*) filter (where g > 30)::int as pausas, coalesce(sum(g) filter (where g > 30), 0)::float8 as pausa_min, count(*) filter (where g is null or g > 30)::int as trechos
    from (select dia, operador, extract(epoch from em - lag(em) over (partition by dia, operador order by em)) / 60 as g from (${base}) b where ${filtro} and em is not null) t
    group by 1, 2`;
  // conferência: um intervalo por pedido (início → fim da conferência)
  const p_ivs = proc === 'conferencia' ? sql`select dia::text as dia, operador, pedido, min(inicio_em) as a, max(fim_em) as b
    from (${base}) b where ${filtro} and inicio_em is not null and fim_em is not null and fim_em >= inicio_em and fim_em - inicio_em < interval '3 hours'
    group by 1, 2, 3` : [];
  const p_horas = leve ? [] : sql`select extract(hour from em at time zone 'America/Sao_Paulo')::int as h, sum(vol)::float8 as vol, count(distinct dia)::int as dias
    from (${base}) b where ${filtro} and em is not null group by 1 order by 1`;
  const p_enderecos = leve || proc === 'conferencia' ? [] : sql`select coalesce(bloco, 0) as bloco, rua, predio, sum(vol)::float8 as vol, count(*)::int as linhas,
      count(*) filter (where ant <> pos)::int as div, count(distinct endereco)::int as enderecos
    from (${base}) b where ${filtro} group by 1, 2, 3`;
  const p_blocos = leve || proc === 'conferencia' ? [] : sql`select coalesce(bloco, 0) as bloco, sum(vol)::float8 as vol from (${base}) b
    where (${op}::text is null or operador = ${op}::text) group by 1 order by 1`;
  const p_motivos = leve || proc !== 'conferencia' ? [] : sql`select motivo, count(distinct pedido)::int as pedidos from (${base}) b where ${filtro} and motivo is not null group by 1 order by 2 desc`;
  const p_perfis = leve || proc !== 'conferencia' ? [] : sql`select coalesce(nullif(perfil, ''), '(sem perfil)') as perfil, coalesce(nullif(canal, ''), '(sem canal)') as canal,
      sum(vol)::float8 as vol, count(distinct pedido)::int as pedidos from (${base}) b where ${filtro} group by 1, 2 order by 3 desc`;
  const p_skus = leve || proc !== 'inventario' ? [] : sql`select sku, endereco, sum(pos - ant)::float8 as aj, count(*)::int as contagens from (${base}) b
    where ${filtro} and ant <> pos group by 1, 2 order by abs(sum(pos - ant)) desc limit 15`;
  const p_listaOps = porPessoa && !leve ? sql`select operador, sum(vol)::float8 as vol from (${base}) b group by 1 order by 1` : [];
  const p_cargas = leve ? [] : sql`select cnpj_id, min(periodo_ini)::text as de, max(periodo_fim)::text as ate, count(*)::int as cargas from operacoes.seenc_cargas
    where tipo = ${proc} and status = 'ok' and periodo_ini <= ${fim}::date and periodo_fim >= ${ini}::date group by 1`;
  const p_pt = sql`select count(distinct pedido)::int as pedidos, count(distinct operador)::int as operadores, count(distinct endereco)::int as enderecos from (${base}) b where ${filtro}`;
  const [classes, dias, opDia, gaps, ivs, horas, enderecos, blocos, motivos, perfis, skus, listaOps, cargas, ptR] = await Promise.all([p_classes, p_dias, p_opDia, p_gaps, p_ivs, p_horas, p_enderecos, p_blocos, p_motivos, p_perfis, p_skus, p_listaOps, p_cargas, p_pt]) as any[];
  const pt = (ptR as any[])[0];
  // horas efetivas por dia × operador
  const uniao = (iv: [number, number][]) => { iv.sort((x, y) => x[0] - y[0]); let t = 0, a = -1, b = -1; for (const [x, y] of iv) { if (x > b) { if (b > a) t += b - a; a = x; b = y; } else b = Math.max(b, y); } if (b > a) t += b - a; return t / 60e3; };
  const efDO = new Map<string, number>(), tPed: number[] = [];
  if (proc === 'conferencia') {
    const porDO = new Map<string, [number, number][]>();
    for (const x of ivs as any[]) { const a = new Date(x.a).getTime(), b = new Date(x.b).getTime(), k = `${x.dia}|${x.operador}`;
      (porDO.get(k) || porDO.set(k, []).get(k)!).push([a, Math.max(b, a + 60e3)]); tPed.push((b - a) / 60e3); }
    for (const [k, iv] of porDO) efDO.set(k, uniao(iv));
  }
  const gDO: Record<string, any> = {};
  for (const g of gaps as any[]) { const k = `${g.dia}|${g.operador}`; gDO[k] = g;
    if (proc !== 'conferencia') efDO.set(k, Number(g.soma) + Number(g.trechos)); }   // minutos
  const efDia: Record<string, number> = {}, efOp: Record<string, number> = {}, gDia: Record<string, any> = {}, gOp: Record<string, any> = {}, gTot = { n: 0, soma: 0, pausas: 0, pausa_min: 0 };
  for (const [k, m] of efDO) { const [d, o] = k.split('|'); efDia[d] = (efDia[d] || 0) + m; efOp[o] = (efOp[o] || 0) + m; }
  for (const g of gaps as any[]) { for (const [M, k] of [[gDia, g.dia], [gOp, g.operador]] as [Record<string, any>, string][]) { const x = M[k] ||= { n: 0, soma: 0, pausas: 0 }; x.n += g.n; x.soma += g.soma; x.pausas += g.pausas; }
    gTot.n += g.n; gTot.soma += g.soma; gTot.pausas += g.pausas; gTot.pausa_min += g.pausa_min; }
  const minDia = (t: any) => { if (!t) return null; const d = new Date(new Date(t).getTime() - 3 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  const media = (a: number[]) => a.length ? a.reduce((t, v) => t + v, 0) / a.length : null;
  const hOp: Record<string, { p: number[]; u: number[]; dias: number; vol: number; linhas: number; pedidos: number; div: number }> = {};
  for (const x of opDia as any[]) { const h = hOp[x.operador] ||= { p: [], u: [], dias: 0, vol: 0, linhas: 0, pedidos: 0, div: 0 }; const p = minDia(x.primeira), u = minDia(x.ultima);
    if (p != null) h.p.push(p); if (u != null) h.u.push(u); h.dias++; h.vol += x.vol; h.linhas += x.linhas; h.pedidos += x.pedidos; h.div += x.div; }
  const D = dias as any[], S = (k: string) => D.reduce((t, d) => t + Number(d[k] || 0), 0);
  const horasEf = Object.values(efDia).reduce((t, v) => t + v, 0) / 60, linhas = S('linhas'), div = S('div');
  return { proc, ini, fim, loja: lj, bloco: bl, operador: op, base: cls, classes, hoje: hojeBRT(), cargas, blocos, lista_operadores: porPessoa && !leve ? listaOps : null,
    tot: { vol: S('vol'), linhas, pedidos: pt?.pedidos || 0, operadores: pt?.operadores || 0, enderecos: pt?.enderecos || 0, dias: D.length, horas_ef: horasEf,
      por_hora: horasEf ? S('vol') / horasEf : null, gap_min: gTot.n ? gTot.soma / gTot.n : null, pausas: gTot.pausas, pausa_h: gTot.pausa_min / 60,
      primeira_media: media(D.map((d) => minDia(d.primeira)).filter((v) => v != null) as number[]), ultima_media: media(D.map((d) => minDia(d.ultima)).filter((v) => v != null) as number[]),
      tempo_pedido: tPed.length ? tPed.reduce((t, v) => t + v, 0) / tPed.length : null, abandonos: S('abandonos'), cancelados: S('cancelados'),
      div, acuracidade: proc === 'inventario' && linhas ? 1 - div / linhas : null, aj_liq: S('aj_liq'), aj_abs: S('aj_abs') },
    dias: D.map((d) => ({ ...d, primeira: minDia(d.primeira), ultima: minDia(d.ultima), horas_ef: (efDia[d.dia] || 0) / 60, gap_min: gDia[d.dia]?.n ? gDia[d.dia].soma / gDia[d.dia].n : null, pausas: gDia[d.dia]?.pausas || 0 })),
    horas, enderecos, motivos, perfis, skus,
    operadores: porPessoa ? Object.entries(hOp).sort(([a], [b]) => a.localeCompare(b)).map(([o, h]) => ({ operador: o, vol: h.vol, linhas: h.linhas, pedidos: h.pedidos, div: h.div, dias: h.dias,
      horas_ef: (efOp[o] || 0) / 60, gap_min: gOp[o]?.n ? gOp[o].soma / gOp[o].n : null, pausas: gOp[o]?.pausas || 0, primeira_media: media(h.p), ultima_media: media(h.u) })) : null,
    matriz: porPessoa && !leve ? (opDia as any[]).map((x) => { const k = `${x.dia}|${x.operador}`; return { dia: x.dia, operador: x.operador, pares: x.vol, pedidos: proc === 'conferencia' ? x.pedidos : x.linhas, linhas: x.linhas,
      horas_ef: (efDO.get(k) || 0) / 60, gap_n: gDO[k]?.n || 0, gap_soma: gDO[k]?.soma || 0, pausas: gDO[k]?.pausas || 0, primeira: minDia(x.primeira), ultima: minDia(x.ultima) }; }) : null };
}
// Visão geral: os 4 processos lado a lado, no período e na referência (as 4 semanas antes do início), e as horas de cada pessoa por processo
// cache curto em memória (a Edge Function reaproveita a instância entre chamadas próximas)
const CACHE_PROD = new Map<string, { ate: number; p: Promise<any> }>();
function cacheProd(chave: string, ms: number, f: () => Promise<any>) {
  const agora = Date.now(), c = CACHE_PROD.get(chave); if (c && c.ate > agora) return c.p;
  if (CACHE_PROD.size > 200) for (const [k, v] of CACHE_PROD) if (v.ate <= agora) CACHE_PROD.delete(k);
  const p = f().catch((e) => { CACHE_PROD.delete(chave); throw e; }); CACHE_PROD.set(chave, { ate: agora + ms, p }); return p;
}
async function visaoGeralProducao(ini: string, fim: string, loja: string, porPessoa: boolean, refIni: string | null = null, refFim: string | null = null) {
  // referência: o período escolhido para comparar ou, sem escolha, as 4 semanas antes do início
  const rIni = refIni || addDias(ini, -28), rFim = refFim || addDias(ini, -1);
  const resumo = (r: any, sep: boolean) => ({ vol: sep ? r.tot.pares : r.tot.vol, linhas: r.tot.linhas, pedidos: r.tot.pedidos, operadores: r.tot.operadores, dias: r.tot.dias,
    horas_ef: r.tot.horas_ef, por_hora: r.tot.horas_ef ? (sep ? r.tot.pares : r.tot.vol) / r.tot.horas_ef : null, acuracidade: r.tot.acuracidade ?? null, tempo_pedido: r.tot.tempo_pedido ?? null,
    dias_serie: (r.dias || []).map((d: any) => ({ dia: d.dia, vol: sep ? d.pares : d.vol, horas_ef: d.horas_ef, operadores: d.operadores })) });
  const out: Record<string, any> = {}, pessoas: Record<string, Record<string, { vol: number; horas: number; dias: number }>> = {};
  const juntaPessoas = (k: string, ops: any[] | null, sep: boolean) => { for (const o of ops || []) { const p = pessoas[o.operador] ||= {};
    p[k] = { vol: sep ? o.pares : o.vol, horas: o.horas_ef, dias: o.dias }; } };
  // a referência muda pouco: guarda por 30 min; o período, por 2 min (vários abrindo a tela ao mesmo tempo)
  const ref = (k: string, f: () => Promise<any>) => cacheProd(`ref|${k}|${rIni}|${rFim}|${loja}`, 30 * 60e3, f);
  const per = (k: string, f: () => Promise<any>) => cacheProd(`per|${k}|${ini}|${fim}|${loja}|${porPessoa}`, 2 * 60e3, f);
  const tarefas: [string, boolean, Promise<any>, Promise<any>][] = [
    ['sep_cross', true, per('sep_cross', () => indicadoresCross(ini, fim, loja, 'cross', porPessoa, null, null, true)), ref('sep_cross', () => indicadoresCross(rIni, rFim, loja, 'cross', false, null, null, true))],
    ['sep_full', true, per('sep_full', () => indicadoresCross(ini, fim, loja, 'full', porPessoa, null, null, true)), ref('sep_full', () => indicadoresCross(rIni, rFim, loja, 'full', false, null, null, true))],
    ...['conf_cross', 'conf_full'].map((k) => [k, false, per(k, () => indicadoresProc('conferencia', ini, fim, loja, porPessoa, null, null, true, k.slice(5))),
      ref(k, () => indicadoresProc('conferencia', rIni, rFim, loja, false, null, null, true, k.slice(5)))] as [string, boolean, Promise<any>, Promise<any>]),
    ...['alocacao', 'movimentacao', 'inventario'].map((k) => [k, false, per(k, () => indicadoresProc(k, ini, fim, loja, porPessoa, null, null, true)),
      ref(k, () => indicadoresProc(k, rIni, rFim, loja, false, null, null, true))] as [string, boolean, Promise<any>, Promise<any>]),
  ];
  const res = await Promise.all(tarefas.map(([, , p, r]) => Promise.all([p, r])));
  tarefas.forEach(([k, sep], i) => { const [p, r] = res[i]; out[k] = { periodo: resumo(p, sep), ref: resumo(r, sep) }; juntaPessoas(k, p.operadores, sep); });
  return { ini, fim, ref_ini: rIni, ref_fim: rFim, loja, hoje: hojeBRT(), processos: out,
    pessoas: porPessoa ? Object.entries(pessoas).sort(([a], [b]) => a.localeCompare(b)).map(([operador, p]) => ({ operador, ...p })) : null };
}
// ---------- Desempenho do time — fichas Ranking, One-on-one e Equipe (15/12/2026) ----------
// Junta a Produção do time por PESSOA (de-para dos nomes do Seenc), compara cada um com o time em cada ação
// (média = volume do time ÷ horas do time; melhor/pior e posição só entre quem tem ≥ 8 h na ação) e monta a rotina do dia
// (1ª e última bipagem, almoço estimado pela maior pausa entre 10h30 e 15h, outras pausas > 30 min). Ponto entra depois (de-para + arquivo).
const ACOES_DESEMP = [
  { id: 'sep_cross', nome: 'Separação Cross', un: 'pares', indice: false },   // total; no índice entram as partes (loja / bloco da Digos)
  { id: 'sep_full', nome: 'Separação FULL', un: 'pares', indice: true },
  { id: 'conf_cross', nome: 'Conferência Cross', un: 'pares', indice: true },
  { id: 'conf_full', nome: 'Conferência FULL', un: 'pares', indice: true },
  { id: 'alocacao', nome: 'Alocação', un: 'unidades', indice: true },
  { id: 'movimentacao', nome: 'Movimentação', un: 'pares', indice: true },
  { id: 'inventario', nome: 'Inventário', un: 'itens', indice: true },
];
const MIN_HORAS_DESEMP = 8;
async function baseDesemp(ini: string, fim: string, comRotina = true) {
  // mesmas chaves de cache da Visão geral da Produção do time (quem abriu uma tela adianta a outra)
  const per = (k: string, f: () => Promise<any>) => cacheProd(`per|${k}|${ini}|${fim}|todos|true`, 2 * 60e3, f);
  const seg = (k: string, f: () => Promise<any>) => cacheProd(`seg|${k}|${ini}|${fim}`, 2 * 60e3, f);
  const blocos = await sql`select coalesce(bloco, 0)::int as bloco, sum(pares)::float8 as pares from operacoes.vw_seenc_separacao
    where dia between ${ini}::date and ${fim}::date and cnpj_id = 'DIGOS' and classe = 'cross' group by 1 order by 1` as any[];
  const totD = blocos.reduce((t, b) => t + b.pares, 0);
  // Digos aberta por bloco (o Bloco 4 tem outro ritmo); entra bloco com pelo menos 2% dos pares da Digos
  const segs: { id: string; nome: string; loja: string; bloco: number | null }[] = [
    ...blocos.filter((b) => totD && b.pares / totD >= 0.02).map((b) => ({ id: `sep_DIGOS_${b.bloco}`, nome: b.bloco ? `Separação Digos · Bloco ${b.bloco}` : 'Separação Digos · sem endereço', loja: 'DIGOS', bloco: b.bloco })),
    { id: 'sep_CACAL', nome: 'Separação Cacal', loja: 'CACAL', bloco: null }, { id: 'sep_DROSA', nome: "Separação D'Rosa", loja: 'DROSA', bloco: null }];
  const tarefas: [string, boolean, Promise<any>][] = [
    ['sep_cross', true, per('sep_cross', () => indicadoresCross(ini, fim, 'todos', 'cross', true, null, null, true))],
    ['sep_full', true, per('sep_full', () => indicadoresCross(ini, fim, 'todos', 'full', true, null, null, true))],
    ...['conf_cross', 'conf_full'].map((k) => [k, false, per(k, () => indicadoresProc('conferencia', ini, fim, 'todos', true, null, null, true, k.slice(5)))] as [string, boolean, Promise<any>]),
    ...['alocacao', 'movimentacao', 'inventario'].map((k) => [k, false, per(k, () => indicadoresProc(k, ini, fim, 'todos', true, null, null, true))] as [string, boolean, Promise<any>]),
    ...segs.map((g) => [g.id, true, seg(g.id, () => indicadoresCross(ini, fim, g.loja, 'cross', true, g.bloco == null ? null : String(g.bloco), null, true))] as [string, boolean, Promise<any>]),
  ];
  const pOndas = !comRotina ? null : sql`select cnpj_id as loja, operador, count(*)::int as ondas, sum(m)::float8 as min, sum(pedidos)::int as pedidos, sum(pares)::float8 as pares
    from (select cnpj_id, operador, inicio_em, fim_em, extract(epoch from fim_em - inicio_em) / 60 as m, count(distinct pedido) as pedidos, sum(pares) as pares
      from operacoes.vw_seenc_separacao where dia between ${ini}::date and ${fim}::date and classe = 'cross'
        and inicio_em is not null and fim_em >= inicio_em and fim_em - inicio_em < interval '12 hours' group by 1, 2, 3, 4) t group by 1, 2`;
  // rotina: todos os instantes registrados (início, fim, bipagem) de qualquer ação, por pessoa e dia
  const pRotina = !comRotina ? null : sql`with b as (
      select distinct initcap(lower(operador)) as operador, dia, t, tipo from operacoes.seenc_acoes a
        cross join lateral (values (a.inicio_em), (a.fim_em), (a.feito_em)) v(t)
      where a.dia between ${ini}::date and ${fim}::date and t is not null and a.operador is not null
        and a.tipo in ('separacao', 'conferencia', 'alocacao', 'movimentacao', 'inventario')),
    g as (select *, lead(t) over (partition by operador, dia order by t) as prox from b)
    select operador, dia::text as dia, min(t) as primeira, (array_agg(tipo order by t))[1] as tipo_primeira, max(t) as ultima, (array_agg(tipo order by t desc))[1] as tipo_ultima,
      coalesce(json_agg(json_build_object('de', t, 'ate', prox) order by t) filter (where prox - t > interval '30 minutes'), '[]'::json) as pausas,
      -- minutos do dia com registro (hora local): para medir ponto → 1ª bipagem (entrada e volta do almoço) e última bipagem → ponto
      array_agg(distinct ((extract(hour from t at time zone 'America/Sao_Paulo') * 60 + extract(minute from t at time zone 'America/Sao_Paulo'))::int)) as minutos
    from g group by 1, 2`;
  // período de comparação: só os ritmos (sem ondas e rotina do dia)
  const [res, ondas, rotina] = await Promise.all([Promise.all(tarefas.map(([, , p]) => p)), comRotina ? pOndas : [], comRotina ? pRotina : []]);
  const acoes: Record<string, any> = {};
  tarefas.forEach(([k, sep], i) => { const r = res[i];
    acoes[k] = { tot: { vol: sep ? r.tot.pares : r.tot.vol, horas: r.tot.horas_ef, pedidos: r.tot.pedidos, operadores: r.tot.operadores, dias: r.tot.dias, acuracidade: r.tot.acuracidade ?? null,
        onda_min: r.tot.onda_min ?? null, onda_pedidos: r.tot.onda_pedidos ?? null, gap_min: r.tot.gap_min ?? null },
      serie: (r.dias || []).map((d: any) => ({ dia: d.dia, vol: sep ? d.pares : d.vol, horas: d.horas_ef })),
      ops: (r.operadores || []).map((o: any) => ({ operador: o.operador, vol: sep ? o.pares : o.vol, horas: o.horas_ef, dias: o.dias, pedidos: o.pedidos, div: o.div ?? 0, linhas: o.linhas })) }; });
  return { segs, acoes, ondas: ondas as any[], rotina: rotina as any[] };
}
async function fichasDesempenho(ini: string, fim: string, refIni: string | null, refFim: string | null) {
  const n = difDias(ini, fim) + 1, rIni = refIni || addDias(ini, -n), rFim = refFim || addDias(ini, -1);
  const [P, Rf, dep, pessoasOO] = await Promise.all([baseDesemp(ini, fim), baseDesemp(rIni, rFim, false),
    sql`select operador, pessoa_id::int as pessoa_id, juntar_com, ignorar from operacoes.desemp_depara`,
    sql`select id::int as id, nome, funcao, admissao::text as admissao, ativo, foto_mini from operacoes.oo_pessoas order by nome`]) as any[];
  // ponto (16/12): só quem tem a folha ligada a uma pessoa do One-on-One (o Seenc liga pelo de-para do Seenc)
  const pontoRows = await sql`select f.pessoa_id::int as pid, b.dia::text as dia, b.batidas, b.ocorrencia, b.previstas_min, b.trabalhadas_min, b.saldo_min
    from operacoes.ponto_batidas b join operacoes.ponto_folhas f on f.pessoa = b.pessoa
    where f.pessoa_id is not null and b.dia between ${ini}::date and ${fim}::date`.catch(() => []) as any[];
  const D = new Map<string, any>((dep as any[]).map((d) => [d.operador, d])), OO = new Map<number, any>((pessoasOO as any[]).map((p) => [p.id, p]));
  // operador do Seenc → pessoa (chave única). null = ignorar
  const chave = (op: string, prof = 0): { k: string; nome: string; pessoa_id: number | null } | null => {
    const d = D.get(op); if (d?.ignorar) return null;
    if (d?.pessoa_id && OO.has(d.pessoa_id)) return { k: `oo:${d.pessoa_id}`, nome: OO.get(d.pessoa_id).nome, pessoa_id: d.pessoa_id };
    if (d?.juntar_com && prof < 3 && d.juntar_com !== op) return chave(d.juntar_com, prof + 1);
    return { k: `op:${op}`, nome: op, pessoa_id: null };
  };
  const ids = [...ACOES_DESEMP.map((a) => a.id), ...P.segs.map((g: any) => g.id)];
  const infoAcao = (id: string) => ACOES_DESEMP.find((a) => a.id === id) || { id, nome: P.segs.find((g: any) => g.id === id)?.nome || id, un: 'pares', indice: true };
  // soma por pessoa × ação
  const somar = (B: any) => { const M = new Map<string, any>(), nomes = new Map<string, any>();
    for (const id of Object.keys(B.acoes)) for (const o of B.acoes[id].ops) { const c = chave(o.operador); if (!c) continue;
      nomes.set(c.k, c); const x = (M.get(c.k) || M.set(c.k, {}).get(c.k))[id] ||= { vol: 0, horas: 0, dias: 0, pedidos: 0, div: 0, linhas: 0 };
      x.vol += o.vol || 0; x.horas += o.horas || 0; x.dias = Math.max(x.dias, o.dias || 0); x.pedidos += o.pedidos || 0; x.div += o.div || 0; x.linhas += o.linhas || 0; }
    return { M, nomes }; };
  const SP = somar(P), SR = somar(Rf);
  // régua de cada ação: média do time, melhor, pior e posição (0–100) de quem tem ≥ 8 h
  const regua = (S: any, id: string) => { const L: { k: string; r: number; h: number }[] = []; let v = 0, h = 0;
    for (const [k, a] of S.M) { const x = a[id]; if (!x || !x.horas) continue; v += x.vol; h += x.horas; if (x.horas >= MIN_HORAS_DESEMP) L.push({ k, r: x.vol / x.horas, h: x.horas }); }
    L.sort((a, b) => a.r - b.r); const pos = new Map<string, number>(); L.forEach((x, i) => pos.set(x.k, L.length > 1 ? Math.round(i / (L.length - 1) * 100) : 50));
    return { media: h ? v / h : null, melhor: L.length ? L[L.length - 1].r : null, pior: L.length ? L[0].r : null, n: L.length, pos, rank: new Map(L.map((x, i) => [x.k, L.length - i])) }; };
  const RG: Record<string, any> = {}, RGr: Record<string, any> = {};
  for (const id of ids) { RG[id] = regua(SP, id); RGr[id] = regua(SR, id); }
  const indice = (S: any, G: Record<string, any>, k: string) => { let t = 0, h = 0; const a = S.M.get(k) || {};
    for (const id of ids) { if (!infoAcao(id).indice) continue; const x = a[id], p = G[id].pos.get(k); if (!x || p == null) continue; t += p * x.horas; h += x.horas; }
    return h ? Math.round(t / h) : null; };
  // rotina do dia por pessoa
  const minBR = (t: any) => { const d = new Date(new Date(t).getTime() - 3 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  const rot = new Map<string, Map<string, any>>(); const diasTime = new Set<string>();
  for (const r of P.rotina) { const c = chave(r.operador); if (!c) continue; diasTime.add(r.dia);
    const m = rot.get(c.k) || rot.set(c.k, new Map()).get(c.k)!; const x = m.get(r.dia);
    const pa = (typeof r.pausas === 'string' ? JSON.parse(r.pausas) : r.pausas || []).map((z: any) => [minBR(z.de), minBR(z.ate)]);
    const mins = (r.minutos || []).map(Number);
    if (!x) m.set(r.dia, { p: minBR(r.primeira), tp: r.tipo_primeira, u: minBR(r.ultima), tu: r.tipo_ultima, pausas: pa, mins });
    else { if (minBR(r.primeira) < x.p) { x.p = minBR(r.primeira); x.tp = r.tipo_primeira; } if (minBR(r.ultima) > x.u) { x.u = minBR(r.ultima); x.tu = r.tipo_ultima; } x.pausas.push(...pa); x.mins.push(...mins); } }
  for (const m of rot.values()) for (const d of m.values()) d.mins = [...new Set(d.mins as number[])].sort((a, b) => a - b);
  // ponto por pessoa (chave oo:id) e dia
  const hm = (h: string) => { const [a, b] = String(h).split(':').map(Number); return a * 60 + b; };
  const pontoK = new Map<string, Map<string, any>>();
  for (const r of pontoRows) { const k = `oo:${r.pid}`; (pontoK.get(k) || pontoK.set(k, new Map()).get(k)!).set(r.dia, r); }
  const pontoTime = { ent: [] as number[], pre: [] as number[], pos: [] as number[], sai: [] as number[] };
  const LIM = 240;   // acima de 4 h entre ponto e Seenc = outro motivo (dia de folga do Seenc, função fora do sistema): fica fora da média
  const resumoRotina = (m: Map<string, any> | undefined, pm: Map<string, any> | undefined) => { if ((!m || !m.size) && !pm?.size) return null; m ||= new Map();
    const V = [...m.values()], med = (a: number[]) => a.length ? a.reduce((t, v) => t + v, 0) / a.length : null;
    const tp: Record<string, number> = {}; V.forEach((d) => { tp[d.tp] = (tp[d.tp] || 0) + 1; });
    const alm: number[][] = [], outras: number[] = [], nOutras: number[] = [], P = { ent: [] as number[], pre: [] as number[], pos: [] as number[], sai: [] as number[] };
    let diasPonto = 0, semSeenc = 0, semPonto = 0;
    const lista = [...new Set([...m.keys(), ...(pm ? [...pm.keys()] : [])])].sort().map((dia) => {
      const d = m.get(dia), pt = pm?.get(dia), b = (pt?.batidas || []) as string[];
      const pe = b.length >= 2 ? hm(b[0]) : null, ps = b.length >= 2 ? hm(b[b.length - 1]) : null, psa = b.length >= 4 ? hm(b[1]) : null, pv = b.length >= 4 ? hm(b[2]) : null;
      if (pe != null) diasPonto++;
      if (pe != null && !d) semSeenc++; if (d && pm?.size && pe == null && !pt?.ocorrencia) semPonto++;
      let al: number[] | null = null, x: any = {};
      if (d) {
        al = psa != null && pv != null ? [psa, pv] : (d.pausas.filter(([a, b2]: number[]) => a >= 600 && a <= 900 && b2 > a).sort((x1: number[], y1: number[]) => (y1[1] - y1[0]) - (x1[1] - x1[0]))[0] || null);
        if (al) alm.push(al);
        const o = d.pausas.filter((z: number[]) => z[1] > z[0] && !(al && z[0] < al[1] && z[1] > al[0]));
        outras.push(o.reduce((t: number, z: number[]) => t + z[1] - z[0], 0)); nOutras.push(o.length);
        if (pe != null) { const mi = d.mins as number[];
          x.ent = d.p - pe; x.sai = ps! - d.u;
          if (psa != null) { const antes = mi.filter((v) => v <= psa); if (antes.length) x.pre = psa - antes[antes.length - 1]; }
          if (pv != null) { const depois = mi.find((v) => v >= pv); if (depois != null) x.pos = depois - pv; }
          for (const k of ['ent', 'pre', 'pos', 'sai'] as const) if (x[k] != null && Math.abs(x[k]) <= LIM) { (P as any)[k].push(x[k]); (pontoTime as any)[k].push(x[k]); } }
      }
      return { dia, p: d?.p ?? null, tp: d?.tp ?? null, u: d?.u ?? null, tu: d?.tu ?? null, almoco: al, pausas: d ? d.pausas.filter(([a, b2]: number[]) => b2 > a).length : 0,
        ponto: pt ? { b, oc: pt.ocorrencia || null, pe, psa, pv, ps } : null, d_ent: x.ent ?? null, d_pre: x.pre ?? null, d_pos: x.pos ?? null, d_sai: x.sai ?? null };
    });
    return { dias: V.length, primeira: med(V.map((d) => d.p)), ultima: med(V.map((d) => d.u)), tipo_primeira: tp,
      almoco_ini: med(alm.map((a) => a[0])), almoco_fim: med(alm.map((a) => a[1])), almoco_min: med(alm.map((a) => a[1] - a[0])), almoco_dias: alm.length, almoco_fonte: pm?.size ? 'ponto' : 'estimado',
      pausas_dia: med(nOutras), pausas_min_dia: med(outras),
      ponto: pm?.size ? { dias: diasPonto, dias_sem_seenc: semSeenc, dias_sem_ponto: semPonto, ent: med(P.ent), pre_alm: med(P.pre), pos_alm: med(P.pos), sai: med(P.sai),
        n_ent: P.ent.length, n_pos: P.pos.length, n_sai: P.sai.length } : null,
      dias_lista: lista }; };
  // ondas (separação cross) por pessoa e loja
  const ond = new Map<string, Record<string, any>>();
  for (const o of P.ondas) { const c = chave(o.operador); if (!c) continue; const m = ond.get(c.k) || ond.set(c.k, {}).get(c.k)!;
    const x = m[o.loja] ||= { ondas: 0, min: 0, pedidos: 0, pares: 0 }; x.ondas += o.ondas; x.min += o.min; x.pedidos += o.pedidos; x.pares += o.pares; }
  const ondT: Record<string, any> = {}; for (const o of P.ondas) { const x = ondT[o.loja] ||= { ondas: 0, min: 0, pedidos: 0, pares: 0 }; x.ondas += o.ondas; x.min += o.min; x.pedidos += o.pedidos; x.pares += o.pares; }
  const pessoas = [...SP.nomes.values()].map((c: any) => { const a = SP.M.get(c.k) || {}, ar = SR.M.get(c.k) || {}, oo = c.pessoa_id ? OO.get(c.pessoa_id) : null;
    const acs: Record<string, any> = {}; let horas = 0;
    for (const id of ids) { const x = a[id]; if (!x) continue; const xr = ar[id];
      acs[id] = { vol: x.vol, horas: x.horas, dias: x.dias, pedidos: x.pedidos, div: x.div, linhas: x.linhas, ritmo: x.horas ? x.vol / x.horas : null, pos: RG[id].pos.get(c.k) ?? null, rank: RG[id].rank.get(c.k) ?? null,
        pequena: x.horas < MIN_HORAS_DESEMP, ritmo_ref: xr?.horas ? xr.vol / xr.horas : null, horas_ref: xr?.horas || 0 }; }
    for (const id of ACOES_DESEMP.map((z) => z.id)) horas += a[id]?.horas || 0;
    return { chave: c.k, nome: c.nome, pessoa_id: c.pessoa_id, funcao: oo?.funcao || null, admissao: oo?.admissao || null, foto: oo?.foto_mini || null,
      operadores: [...new Set(Object.values(P.acoes).flatMap((A: any) => A.ops.map((o: any) => o.operador)).filter((op) => chave(op)?.k === c.k))],
      horas, indice: indice(SP, RG, c.k), indice_ref: indice(SR, RGr, c.k), acoes: acs, ondas: ond.get(c.k) || {}, rotina: resumoRotina(rot.get(c.k), pontoK.get(c.k)) }; })
    .sort((a, b) => (b.indice ?? -1) - (a.indice ?? -1) || b.horas - a.horas);
  const acoesOut = ids.map((id) => { const i = infoAcao(id), A = P.acoes[id], B = Rf.acoes[id];
    return { id, nome: i.nome, un: i.un, indice: i.indice, seg: id.startsWith('sep_') && !['sep_cross', 'sep_full'].includes(id),
      tot: A?.tot || null, ref: B?.tot || null, media: RG[id].media, melhor: RG[id].melhor, pior: RG[id].pior, n: RG[id].n, media_ref: RGr[id].media, serie: A?.serie || [] }; });
  // nomes do Seenc no período (para o de-para)
  const opsVistos: Record<string, number> = {};
  for (const A of Object.values(P.acoes) as any[]) for (const o of A.ops) opsVistos[o.operador] = (opsVistos[o.operador] || 0) + (o.horas || 0);
  return { ini, fim, ref_ini: rIni, ref_fim: rFim, hoje: hojeBRT(), min_horas: MIN_HORAS_DESEMP, dias_time: diasTime.size,
    acoes: acoesOut, pessoas, ondas_time: ondT,
    ponto: pontoRows.length ? { pessoas: pontoK.size, ent: pontoTime.ent.length ? pontoTime.ent.reduce((t, v) => t + v, 0) / pontoTime.ent.length : null,
      pre_alm: pontoTime.pre.length ? pontoTime.pre.reduce((t, v) => t + v, 0) / pontoTime.pre.length : null, pos_alm: pontoTime.pos.length ? pontoTime.pos.reduce((t, v) => t + v, 0) / pontoTime.pos.length : null,
      sai: pontoTime.sai.length ? pontoTime.sai.reduce((t, v) => t + v, 0) / pontoTime.sai.length : null, dias: pontoTime.ent.length } : null,
    depara: { operadores: Object.entries(opsVistos).sort(([a], [b]) => a.localeCompare(b)).map(([op, h]) => ({ operador: op, horas: h, ...(D.get(op) || {}) })),
      pessoas_oo: (pessoasOO as any[]).filter((p) => p.ativo).map((p) => ({ id: p.id, nome: p.nome, funcao: p.funcao })) } };
}
async function salvarDeparaDesemp(eu: Usuario, b: Record<string, unknown>) {
  const op = String(b.operador || '').trim().slice(0, 80); if (!op) throw new Erro(400, 'Informe o nome do Seenc');
  const pid = Number(b.pessoa_id) || null, junta = String(b.juntar_com || '').trim().slice(0, 80) || null, ign = b.ignorar === true;
  if (pid) { const [p] = await sql`select id from operacoes.oo_pessoas where id = ${pid}`; if (!p) throw new Erro(400, 'Pessoa não encontrada no One-on-One'); }
  if (junta === op) throw new Erro(400, 'Não dá para juntar um nome com ele mesmo');
  if (!pid && !junta && !ign) await sql`delete from operacoes.desemp_depara where operador = ${op}`;
  else await sql`insert into operacoes.desemp_depara (operador, pessoa_id, juntar_com, ignorar, atualizado_em, atualizado_por) values (${op}, ${pid}, ${pid ? null : junta}, ${ign}, now(), ${eu.login})
    on conflict (operador) do update set pessoa_id = excluded.pessoa_id, juntar_com = excluded.juntar_com, ignorar = excluded.ignorar, atualizado_em = now(), atualizado_por = excluded.atualizado_por`;
  CACHE_PROD.forEach((_, k) => { if (k.startsWith('desemp|')) CACHE_PROD.delete(k); });
  await auditar(eu.login, 'desempenho.depara', op, null, { pessoa_id: pid, juntar_com: junta, ignorar: ign });
  return { ok: true };
}
async function consolidado(ini: string, fim: string) {
  const { apontamentos } = await produtividadeFull(ini, fim);
  const expedidos = await sql`
    select data_expedicao::text as data, cnpj_id, count(*)::int as pedidos, coalesce(sum(coalesce(pares_envio, pares_plan)), 0)::int as pares
    from operacoes.full_envios where status = 'expedido' and data_expedicao between ${ini}::date and ${fim}::date
    group by 1, 2 order by 1, 2`;
  return { ini, fim, agora: new Date().toISOString(), full: { apontamentos, expedidos } };
}



/* ---------- FULL: planejamento comercial (meta R$ -> pares -> por dia de embarque -> veículos) ---------- */
const MES_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
async function comercial(de: string, ate: string) {
  const [ay, am] = ate.split('-').map(Number), prox = am === 12 ? `${ay + 1}-01-01` : `${ay}-${String(am + 1).padStart(2, '0')}-01`;
  const ini = `${de}-01`, fimMes = addDias(prox, -1);
  const ant = addDias(ini, -45);   // o mês anterior manda no início da janela
  const metas = await sql`select to_char(mes, 'YYYY-MM') as mes, cnpj_id, meta_valor::float8 as meta_valor, ticket::float8 as ticket, atualizado_em, atualizado_por
    from operacoes.comercial_metas where mes between ${ant}::date and ${fimMes}::date order by mes, cnpj_id`;
  const meses = await sql`select to_char(mes, 'YYYY-MM') as mes, inicio::text as inicio, prazo::text as prazo, observacao from operacoes.comercial_meses where mes between ${ant}::date and ${fimMes}::date`;
  const bloqueios = await sql`select data::text as data, motivo from operacoes.calendario_bloqueios where data between ${ant}::date and ${fimMes}::date + 7 order by data`;
  const [dias] = await sql`select valor from operacoes.config where chave = 'full_dias_sem_embarque'`;
  const veiculos = await sql`select id, nome, capacidade_m3::float8 as capacidade_m3, capacidade_pares, disponiveis, custo_viagem::float8 as custo_viagem, ativo from operacoes.veiculos_perfis order by ativo desc, coalesce(capacidade_m3, capacidade_pares / 143.0) desc`;
  const [{ f: m3PorPar }] = await sql`select operacoes.m3_por_par()::float8 as f`;
  // realizado: pares expedidos por dia e loja; em aberto: programado/andamento pela data de expedição
  const real = await sql`select data_expedicao::text as data, cnpj_id,
      coalesce(sum(case when status = 'expedido' then coalesce(pares_envio, pares_plan) end), 0)::int as expedido,
      coalesce(sum(case when status not in ('expedido', 'cancelado') then coalesce(pares_envio, pares_plan) end), 0)::int as aberto
    from operacoes.full_envios where data_expedicao between ${ant}::date and ${fimMes}::date group by 1, 2 order by 1, 2`;
  const semanas = await sql`select semana::text as semana, veiculos, veiculos_dia, observacao, atualizado_em, atualizado_por from operacoes.comercial_semanas where semana between ${ant}::date - 7 and ${fimMes}::date`;
  const [simOp] = await sql`select valor from operacoes.config where chave = 'full_sim_opcoes'`;
  // frete realizado: romaneios que saíram, com o perfil do veículo, o custo e o que levaram
  const fretes = await sql`select r.id, r.data::text as data, r.status, r.veiculo_perfil_id, r.custo_frete::float8 as custo, v.nome as perfil,
      v.capacidade_m3::float8 as cap_m3, v.capacidade_pares as cap_pares,
      coalesce(sum(coalesce(e.pares_envio, e.pares_plan)), 0)::int as pares,
      coalesce(sum(coalesce(e.m3, round(coalesce(e.pares_envio, e.pares_plan) * coalesce(e.m3_fator, 0.007), 3))), 0)::float8 as m3
    from operacoes.full_romaneios r left join operacoes.veiculos_perfis v on v.id = r.veiculo_perfil_id
    left join operacoes.full_romaneio_envios re on re.romaneio_id = r.id left join operacoes.full_envios e on e.id = re.envio_id
    where r.status <> 'cancelado' and r.data between ${ant}::date and ${fimMes}::date
    group by r.id, v.id order by r.data, r.id`;
  return { de, ate, metas, meses, bloqueios, dias_sem_embarque: dias?.valor ?? [0, 6], veiculos, semanas, fretes, sim_opcoes: simOp?.valor ?? { todo_dia: true, limite_dia: null }, m3_por_par: m3PorPar, real, hoje: hojeBRT() };
}
async function salvarComercial(eu: Usuario, b: Record<string, unknown>) {
  const t = String(b.tipo || '');
  const ev = (d: unknown) => sql`insert into operacoes.comercial_eventos (por, tipo, detalhe) values (${eu.login}, ${t}, ${sql.json(d as never)})`;
  const num = (v: unknown, campo: string, min = 0) => { const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(/\./g, '').replace(',', '.')); if (!Number.isFinite(n) || n < min) throw new Erro(400, `${campo} inválido`); return n; };
  if (t === 'meta') {
    const mes = String(b.mes || ''), loja = String(b.cnpj_id || '').toUpperCase();
    if (!MES_RE.test(mes)) throw new Erro(400, 'Mês inválido');
    const [l] = await sql`select id from operacoes.cnpjs where id = ${loja}`; if (!l) throw new Erro(400, 'Loja inválida');
    if (b.excluir) { await sql`delete from operacoes.comercial_metas where mes = ${mes + '-01'}::date and cnpj_id = ${loja}`; await ev({ mes, loja, excluir: true }); return { ok: true }; }
    const meta = num(b.meta_valor, 'Meta'), ticket = num(b.ticket, 'Ticket médio', 0.01);
    if (ticket <= 0) throw new Erro(400, 'Ticket médio precisa ser maior que zero');
    await sql`insert into operacoes.comercial_metas (mes, cnpj_id, meta_valor, ticket, atualizado_por) values (${mes + '-01'}::date, ${loja}, ${meta}, ${ticket}, ${eu.login})
      on conflict (mes, cnpj_id) do update set meta_valor = excluded.meta_valor, ticket = excluded.ticket, atualizado_em = now(), atualizado_por = excluded.atualizado_por`;
    await ev({ mes, loja, meta, ticket }); return { ok: true };
  }
  if (t === 'mes') {
    const mes = String(b.mes || ''); if (!MES_RE.test(mes)) throw new Erro(400, 'Mês inválido');
    const inicio = b.inicio ? String(b.inicio) : null, prazo = b.prazo ? String(b.prazo) : null;
    if ((inicio && !dataValida(inicio)) || (prazo && !dataValida(prazo))) throw new Erro(400, 'Data inválida');
    if (inicio && prazo && prazo < inicio) throw new Erro(400, 'O prazo precisa ser depois do início');
    await sql`insert into operacoes.comercial_meses (mes, inicio, prazo, observacao, atualizado_por) values (${mes + '-01'}::date, ${inicio}, ${prazo}, ${b.observacao ? String(b.observacao).slice(0, 300) : null}, ${eu.login})
      on conflict (mes) do update set inicio = excluded.inicio, prazo = excluded.prazo, observacao = excluded.observacao, atualizado_em = now(), atualizado_por = excluded.atualizado_por`;
    await ev({ mes, inicio, prazo }); return { ok: true };
  }
  if (t === 'bloqueio') {
    const data = String(b.data || ''); if (!dataValida(data)) throw new Erro(400, 'Data inválida');
    if (b.excluir) { await sql`delete from operacoes.calendario_bloqueios where data = ${data}::date`; await ev({ data, excluir: true }); return { ok: true }; }
    const motivo = String(b.motivo || '').trim().slice(0, 80) || 'Sem embarque';
    await sql`insert into operacoes.calendario_bloqueios (data, motivo, criado_por) values (${data}::date, ${motivo}, ${eu.login}) on conflict (data) do update set motivo = excluded.motivo`;
    await ev({ data, motivo }); return { ok: true };
  }
  if (t === 'dias_semana') {
    const d = Array.isArray(b.dias) ? [...new Set((b.dias as unknown[]).map(Number).filter((x) => Number.isInteger(x) && x >= 0 && x <= 6))].sort() : [];
    if (d.length > 6) throw new Erro(400, 'Deixe pelo menos um dia da semana com embarque');
    await sql`insert into operacoes.config (chave, valor, atualizado_em, atualizado_por) values ('full_dias_sem_embarque', ${sql.json(d as never)}, now(), ${eu.login})
      on conflict (chave) do update set valor = excluded.valor, atualizado_em = now(), atualizado_por = excluded.atualizado_por`;
    await ev({ dias: d }); return { ok: true };
  }
  if (t === 'veiculo') {
    const nome = String(b.nome || '').trim().slice(0, 40); if (!nome) throw new Erro(400, 'Dê um nome ao veículo');
    const m3 = b.capacidade_m3 === '' || b.capacidade_m3 == null ? null : num(b.capacidade_m3, 'Capacidade m³', 0.001);
    const pares = b.capacidade_pares === '' || b.capacidade_pares == null ? null : Math.round(num(b.capacidade_pares, 'Capacidade em pares', 1));
    const disp = b.disponiveis === '' || b.disponiveis == null ? null : Math.round(num(b.disponiveis, 'Disponíveis'));
    const custo = b.custo_viagem === '' || b.custo_viagem == null ? null : num(b.custo_viagem, 'Custo por viagem');
    if (!m3 && !pares) throw new Erro(400, 'Informe a capacidade em m³ ou em pares');
    const ativo = b.ativo !== false;
    if (b.id) await sql`update operacoes.veiculos_perfis set nome = ${nome}, capacidade_m3 = ${m3}, capacidade_pares = ${pares}, disponiveis = ${disp}, custo_viagem = ${custo}, ativo = ${ativo}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${Number(b.id)}`;
    else await sql`insert into operacoes.veiculos_perfis (nome, capacidade_m3, capacidade_pares, disponiveis, custo_viagem, ativo, atualizado_por) values (${nome}, ${m3}, ${pares}, ${disp}, ${custo}, ${ativo}, ${eu.login})`;
    await ev({ nome, m3, pares, disp, custo, ativo }); return { ok: true };
  }
  if (t === 'semana') {
    const semana = String(b.semana || '');
    if (!dataValida(semana) || new Date(semana + 'T12:00:00Z').getUTCDay() !== 1) throw new Erro(400, 'Semana inválida (use a segunda-feira)');
    const v: Record<string, number> = {};
    for (const [k, q] of Object.entries((b.veiculos || {}) as Record<string, unknown>)) { const n = Number(q); if (Number.isInteger(n) && n > 0 && n <= 50) v[String(Number(k))] = n; else if (q !== '' && q != null && n !== 0) throw new Erro(400, 'Quantidade de veículos inválida'); }
    // por dia: { "AAAA-MM-DD": { id: qtd } }, só datas desta semana (segunda a domingo)
    let vd: Record<string, Record<string, number>> | null = null;
    if (b.veiculos_dia && typeof b.veiculos_dia === 'object') {
      vd = {};
      const fimSem = addDias(semana, 6);
      for (const [d, m] of Object.entries(b.veiculos_dia as Record<string, Record<string, unknown>>)) {
        if (!dataValida(d) || d < semana || d > fimSem) throw new Erro(400, `Dia fora da semana: ${d}`);
        const x: Record<string, number> = {};
        for (const [k, q] of Object.entries(m || {})) { const n = Number(q); if (!Number.isInteger(n) || n < 0 || n > 20) throw new Erro(400, 'Quantidade de veículos inválida (0 a 20 por dia)'); if (n > 0) x[String(Number(k))] = n; }
        vd[d] = x;
      }
      if (!Object.values(vd).some((x) => Object.keys(x).length)) vd = b.limpar ? null : vd;
    }
    if (!Object.keys(v).length && !vd && b.limpar) { await sql`delete from operacoes.comercial_semanas where semana = ${semana}::date`; await ev({ semana, limpar: true }); return { ok: true }; }
    await sql`insert into operacoes.comercial_semanas (semana, veiculos, veiculos_dia, observacao, atualizado_por) values (${semana}::date, ${sql.json((vd ? {} : v) as never)}, ${vd ? sql.json(vd as never) : null}, ${b.observacao ? String(b.observacao).slice(0, 200) : null}, ${eu.login})
      on conflict (semana) do update set veiculos = excluded.veiculos, veiculos_dia = excluded.veiculos_dia, observacao = excluded.observacao, atualizado_em = now(), atualizado_por = excluded.atualizado_por`;
    await ev({ semana, veiculos: vd ? undefined : v, veiculos_dia: vd ?? undefined, cenario: b.cenario ? String(b.cenario).slice(0, 40) : undefined }); return { ok: true };
  }
  if (t === 'sim_opcoes') {
    const lim = b.limite_dia === '' || b.limite_dia == null ? null : Math.round(num(b.limite_dia, 'Limite de pares por dia', 1));
    const o = { todo_dia: b.todo_dia !== false, limite_dia: lim };
    await sql`insert into operacoes.config (chave, valor, atualizado_em, atualizado_por) values ('full_sim_opcoes', ${sql.json(o as never)}, now(), ${eu.login})
      on conflict (chave) do update set valor = excluded.valor, atualizado_em = now(), atualizado_por = excluded.atualizado_por`;
    await ev(o); return { ok: true };
  }
  if (t === 'veiculo_excluir') { await sql`delete from operacoes.veiculos_perfis where id = ${Number(b.id)}`; await ev({ id: b.id }); return { ok: true }; }
  throw new Erro(400, 'Operação inválida');
}

/* ---------- alocação do time: planejamento do dia (quem faz o quê, de que horas a que horas) ---------- */
const TIPOS_BLOCO = ['separacao', 'conferencia', 'carregamento', 'cross', 'inventario', 'movimentacao', 'recebimento', 'outro'];
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
async function ritmosHistoricos() {
  // pares por hora-pessoa dos últimos 30 dias, pelos apontamentos do FULL (base para o cálculo de duração)
  const fim = hojeBRT(), ini = addDias(fim, -29);
  const { apontamentos } = await produtividadeFull(ini, fim);
  const soma: Record<string, { pares: number; hp: number }> = {};
  for (const a of apontamentos as Record<string, unknown>[]) {
    const etapa = String(a.etapa || 'separacao');
    if (!['separacao', 'conferencia'].includes(etapa)) continue;
    const per = (a.periodos as { inicio: string; fim: string | null }[]).filter((x) => x.fim);
    const min = per.reduce((t, x) => t + (Date.parse(x.fim!) - Date.parse(x.inicio)) / 60e3, 0);
    const pares = Number(a.pares ?? (etapa === 'separacao' ? 0 : (a.pares_envio ?? a.pares_plan))) || 0;
    if (!min || !pares) continue;
    const n = (a.coletadores as string[]).length || 1;
    const x = soma[etapa] ||= { pares: 0, hp: 0 };
    x.pares += pares; x.hp += (min / 60) * n;
  }
  return Object.fromEntries(Object.entries(soma).map(([k, v]) => [k, v.hp ? Math.round(v.pares / v.hp) : null]));
}
async function alocacaoDia(data: string) {
  const [d] = await sql`select doc, atualizado_em, atualizado_por from operacoes.alocacao_dias where data = ${data}::date`;
  const envios = await sql`
    select e.id, e.cnpj_id, e.plataforma, e.pedido, e.status, e.pares_plan, e.pares_envio, e.data_expedicao::text as data_expedicao,
           to_char(e.hora_expedicao, 'HH24:MI') as hora_expedicao, e.data_limite::text as data_limite,
           coalesce((select sum(c.pares) from operacoes.full_coletas c where c.envio_id = e.id and coalesce(c.etapa, 'separacao') = 'separacao'), 0)::int as separados
    from operacoes.full_envios e
    where e.status in ('programado', 'separacao', 'ag_conferencia', 'conferencia', 'etiquetagem', 'aguardando_envio') or e.data_expedicao = ${data}::date
    order by e.data_expedicao, e.hora_expedicao nulls last, e.id`;
  const pessoas = await sql<{ n: string }[]>`
    select usuario as n from operacoes.colaboradores where ativo and coalesce(funcao, 'operacional') in ('operacional', 'lider', 'apoio')
    union select unnest(coletadores) from operacoes.full_coletas where criado_em >= now() - interval '60 days'
    order by 1`;
  const eventos = await sql`select em, por, resumo from operacoes.alocacao_eventos where data = ${data}::date order by em desc limit 30`;
  return { data, doc: d?.doc || null, versao: d?.atualizado_em || null, atualizado_por: d?.atualizado_por || null,
    envios, pessoas: pessoas.map((x) => x.n).filter(Boolean), ritmos_hist: await ritmosHistoricos(), eventos, hoje: hojeBRT() };
}
async function salvarAlocacao(eu: Usuario, b: Record<string, unknown>) {
  const data = String(b.data || '');
  if (!dataValida(data)) throw new Erro(400, 'Data inválida');
  const doc = (b.doc || {}) as Record<string, unknown>;
  if (JSON.stringify(doc).length > 200_000) throw new Erro(400, 'Planejamento grande demais');
  const blocos = Array.isArray(doc.blocos) ? doc.blocos as Record<string, unknown>[] : [];
  if (blocos.length > 300) throw new Erro(400, 'Máximo de 300 blocos no dia');
  for (const x of blocos) {
    if (!TIPOS_BLOCO.includes(String(x.tipo))) throw new Erro(400, 'Tipo de atividade inválido');
    if (!HM.test(String(x.ini)) || !HM.test(String(x.fim)) || String(x.fim) <= String(x.ini)) throw new Erro(400, `"${x.titulo || x.tipo}": horário inválido (o fim precisa ser depois do início)`);
    if (!Array.isArray(x.pessoas)) throw new Erro(400, 'Pessoas inválidas');
  }
  for (const k of ['jornada', 'almoco']) { const j = doc[k] as Record<string, string> | undefined; if (j && (!HM.test(j.ini) || !HM.test(j.fim) || j.fim <= j.ini)) throw new Erro(400, `${k === 'almoco' ? 'Almoço' : 'Jornada'}: horário inválido`); }
  return await sql.begin(async (tx) => {
    const [atual] = await tx`select atualizado_em, atualizado_por from operacoes.alocacao_dias where data = ${data}::date for update`;
    if (atual && b.versao !== undefined && b.versao !== null && new Date(String(b.versao)).getTime() !== new Date(atual.atualizado_em).getTime())
      throw new Erro(409, `${String(atual.atualizado_por).split('@')[0]} alterou o planejamento deste dia enquanto você editava. Recarregue para ver a versão atual.`);
    if (atual && (b.versao === undefined || b.versao === null)) throw new Erro(409, 'Já existe planejamento para este dia. Recarregue a tela.');
    const [r] = await tx`insert into operacoes.alocacao_dias (data, doc, atualizado_por) values (${data}::date, ${tx.json(doc as never)}, ${eu.login})
      on conflict (data) do update set doc = excluded.doc, atualizado_em = now(), atualizado_por = excluded.atualizado_por returning atualizado_em`;
    await tx`insert into operacoes.alocacao_eventos (data, por, resumo) values (${data}::date, ${eu.login}, ${String(b.resumo || 'alterou o planejamento').slice(0, 300)})`;
    return { ok: true, versao: r.atualizado_em };
  });
}

/* ---------- time necessário x meta (dimensionamento da semana) ---------- */
async function dimensionamento(semana: string) {
  const fim = addDias(semana, 6), h0 = addDias(hojeBRT(), -28);
  const [d] = await sql`select doc, atualizado_em, atualizado_por from operacoes.dimensionamento_semanas where semana = ${semana}::date`;
  // modelo: a última semana salva antes desta (atividades, metas e parâmetros; os volumes não vão)
  const [m] = await sql`select doc from operacoes.dimensionamento_semanas where semana < ${semana}::date order by semana desc limit 1`;
  const [m2] = m ? [m] : await sql`select doc from operacoes.dimensionamento_semanas order by semana limit 1`;
  // volumes do sistema: pares do FULL com expedição no dia; médias de 4 semanas por dia da semana (pedidos separados/conferidos e pacotes CROSS)
  const full = await sql`select data_expedicao::text as data, coalesce(sum(coalesce(pares_envio, pares_plan)), 0)::int as pares
    from operacoes.full_envios where status <> 'cancelado' and data_expedicao between ${semana}::date and ${fim}::date group by 1 order by 1`;
  const pedidos = await sql`select extract(isodow from dia)::int as dow, round(avg(sep))::int as sep, round(avg(conf))::int as conf
    -- 17/12: mesma conta da antiga perf_dia (API Weesu), agora pelas ações do Seenc: separações e conferências = linhas (item × pedido)
    from (select dia, count(*) filter (where tipo = 'separacao') as sep, count(*) filter (where tipo = 'conferencia') as conf
      from operacoes.seenc_acoes where tipo in ('separacao', 'conferencia') and dia >= ${h0}::date and dia < ${hojeBRT()}::date group by dia) x group by 1`;
  const cross = await sql`select extract(isodow from data)::int as dow, round(avg(t))::int as pacotes
    from (select data, sum(total) as t from operacoes.cross_coletas where data >= ${h0}::date and data < ${hojeBRT()}::date group by data) x group by 1`;
  // pessoas operacionais ativas: quem trabalhou nas últimas 4 semanas (WMS e apontamentos do FULL), sem líderes, gestão e inativos
  const [{ n }] = await sql`select count(*)::int as n from (
      select lower(btrim(operador)) as u from operacoes.seenc_acoes where dia >= ${h0}::date and coalesce(operador, '') <> ''
      union select lower(btrim(x)) from operacoes.full_coletas, unnest(coletadores) x where criado_em >= ${h0}::date
      union select usuario from operacoes.colaboradores where ativo and funcao in ('operacional', 'apoio')) p
    where not exists (select 1 from operacoes.colaboradores c where c.usuario = p.u and (not c.ativo or c.funcao in ('lider', 'gestao')))`;
  const eventos = await sql`select em, por, resumo from operacoes.dimensionamento_eventos where semana = ${semana}::date order by em desc limit 30`;
  return { semana, doc: d?.doc || null, versao: d?.atualizado_em || null, atualizado_por: d?.atualizado_por || null, modelo: m2?.doc || null,
    full, pedidos_hist: pedidos, cross_hist: cross, pessoas_ativas: n, ritmos_hist: await ritmosHistoricos(), eventos, hoje: hojeBRT() };
}
async function salvarDimensionamento(eu: Usuario, b: Record<string, unknown>) {
  const semana = String(b.semana || '');
  if (!dataValida(semana) || new Date(semana + 'T12:00:00Z').getUTCDay() !== 1) throw new Erro(400, 'Semana inválida (use a segunda-feira)');
  const doc = (b.doc || {}) as Record<string, unknown>;
  if (JSON.stringify(doc).length > 100_000) throw new Erro(400, 'Planejamento grande demais');
  const at = Array.isArray(doc.atividades) ? doc.atividades as Record<string, unknown>[] : [];
  if (at.length > 40) throw new Erro(400, 'Máximo de 40 atividades');
  for (const x of at) {
    if (!String(x.nome || '').trim()) throw new Erro(400, 'Atividade sem nome');
    if (x.modo !== 'fixo' && !(Number(x.meta) > 0)) throw new Erro(400, `"${x.nome}": informe a meta por hora-pessoa`);
  }
  const hd = Number(doc.horas_dia); if (!(hd > 0 && hd <= 16)) throw new Erro(400, 'Horas produtivas por pessoa inválidas');
  return await sql.begin(async (tx) => {
    const [atual] = await tx`select atualizado_em, atualizado_por from operacoes.dimensionamento_semanas where semana = ${semana}::date for update`;
    if (atual && b.versao && new Date(String(b.versao)).getTime() !== new Date(atual.atualizado_em).getTime())
      throw new Erro(409, `${String(atual.atualizado_por).split('@')[0]} alterou esta semana enquanto você editava. Recarregue para ver a versão atual.`);
    if (atual && !b.versao) throw new Erro(409, 'Já existe dimensionamento para esta semana. Recarregue a tela.');
    const [r] = await tx`insert into operacoes.dimensionamento_semanas (semana, doc, atualizado_por) values (${semana}::date, ${tx.json(doc as never)}, ${eu.login})
      on conflict (semana) do update set doc = excluded.doc, atualizado_em = now(), atualizado_por = excluded.atualizado_por returning atualizado_em`;
    await tx`insert into operacoes.dimensionamento_eventos (semana, por, resumo) values (${semana}::date, ${eu.login}, ${String(b.resumo || 'alterou').slice(0, 300)})`;
    return { ok: true, versao: r.atualizado_em };
  });
}

/* ---------- layout do galpão (blocos, catálogo de objetos, versões) ---------- */
const CATS_LAYOUT = ['movel', 'estrutura', 'zona', 'marcacao'];
const GIRA_CANTO: Record<string, string> = { nw: 'ne', ne: 'se', se: 'sw', sw: 'nw' };
// forma do objeto: ret · circ · L (com o recorte de um canto). Devolve null no corte se não for L.
function formaLayout(forma: unknown, corte: unknown, w: number, d: number, ajustar = false) {
  const f = ['circ', 'L'].includes(String(forma)) ? String(forma) : 'ret';
  if (f !== 'L') return { forma: f, corte: null };
  const c = (corte && typeof corte === 'object' ? corte : {}) as Record<string, unknown>;
  const canto = ['nw', 'ne', 'sw', 'se'].includes(String(c.canto)) ? String(c.canto) : 'ne';
  let cw = Math.round(Number(c.w) * 100) / 100, cd = Math.round(Number(c.d) * 100) / 100;
  if (ajustar) {   // na planta: recorte maior que o objeto é ajustado em vez de recusar o salvamento
    if (!(w > 0.1 && d > 0.1)) return { forma: 'ret', corte: null };
    cw = Math.min(Math.max(0.05, cw || w / 2), Math.round((w - 0.05) * 100) / 100); cd = Math.min(Math.max(0.05, cd || d / 2), Math.round((d - 0.05) * 100) / 100);
  }
  if (!(cw > 0 && cw < w) || !(cd > 0 && cd < d)) throw new Erro(400, 'O recorte do L precisa ser menor que a largura e a profundidade');
  return { forma: f, corte: { canto, w: cw, d: cd } };
}
const corOk = (v: unknown) => /^#[0-9a-fA-F]{6}$/.test(String(v || ''));
const medida = (v: unknown, campo: string, min: number, max: number) => {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(',', '.'));
  if (!Number.isFinite(n) || n < min || n > max) throw new Erro(400, `${campo}: informe um valor entre ${String(min).replace('.', ',')} e ${max} m`);
  return Math.round(n * 100) / 100;
};
async function eventoLayout(tx: any, eu: Usuario, blocoId: number | null, versaoId: number | null, resumo: string) {
  await tx`insert into operacoes.layout_eventos (bloco_id, versao_id, por, resumo) values (${blocoId}, ${versaoId}, ${eu.login}, ${resumo.slice(0, 300)})`;
}
async function layoutGeral() {
  const blocos = await sql`select id::text, nome, largura_m::float8 as largura_m, profundidade_m::float8 as profundidade_m, lados, obs, ordem, atualizado_em, atualizado_por
    from operacoes.layout_blocos where ativo order by ordem, nome`;
  const versoes = await sql`select id::text, bloco_id::text, nome, principal, atualizado_em, atualizado_por, jsonb_array_length(coalesce(doc->'itens', '[]'::jsonb))::int as n_itens
    from operacoes.layout_versoes where ativo order by bloco_id, principal desc, id`;
  const tipos = await sql`select id::text, nome, largura_m::float8 as largura_m, profundidade_m::float8 as profundidade_m, altura_m::float8 as altura_m, cor, categoria, obs, forma, corte
    from operacoes.layout_tipos where ativo order by categoria, nome`;
  return { blocos: blocos.map((b: any) => ({ ...b, versoes: versoes.filter((v: any) => v.bloco_id === b.id) })), tipos };
}
async function layoutVersao(id: number) {
  const [v] = await sql`select v.id::text, v.bloco_id::text, v.nome, v.principal, v.doc, v.atualizado_em, v.atualizado_por
    from operacoes.layout_versoes v where v.id = ${id} and v.ativo`;
  if (!v) throw new Erro(404, 'Versão não encontrada');
  const eventos = await sql`select em, por, resumo from operacoes.layout_eventos where bloco_id = ${v.bloco_id} order by em desc limit 30`;
  return { versao: v, eventos };
}
function docLayoutValido(doc: unknown) {
  const d = (doc && typeof doc === 'object' ? doc : {}) as Record<string, unknown>;
  if (JSON.stringify(d).length > 400_000) throw new Erro(400, 'Planta grande demais');
  const itens = Array.isArray(d.itens) ? d.itens as Record<string, unknown>[] : [];
  if (itens.length > 2000) throw new Erro(400, 'Máximo de 2.000 objetos por planta');
  const out = itens.map((x) => {
    const n = (k: string, min: number, max: number) => { const v = Number(x[k]); if (!Number.isFinite(v) || v < min || v > max) throw new Erro(400, `Objeto "${String(x.nome || '').slice(0, 40)}": ${k} inválido`); return Math.round(v * 100) / 100; };
    return {
      id: String(x.id || '').slice(0, 40) || crypto.randomUUID().slice(0, 8),
      tipo_id: x.tipo_id ? String(x.tipo_id).slice(0, 20) : null,
      nome: String(x.nome || 'Objeto').trim().slice(0, 60),
      x: n('x', -50, 600), y: n('y', -50, 600), w: n('w', 0.05, 500), d: n('d', 0.05, 500),
      cor: corOk(x.cor) ? String(x.cor) : '#9aa7b3',
      cat: CATS_LAYOUT.includes(String(x.cat)) ? String(x.cat) : 'movel',
      ...(x.trava ? { trava: true } : {}),
      ...(x.obs ? { obs: String(x.obs).slice(0, 200) } : {}),
      ...((f) => f.forma === 'ret' ? {} : f.corte ? f : { forma: f.forma })(formaLayout(x.forma, x.corte, n('w', 0.05, 500), n('d', 0.05, 500), true)),
    };
  });
  return { itens: out, ...(d.notas ? { notas: String(d.notas).slice(0, 2000) } : {}) };
}
async function salvarBlocoLayout(eu: Usuario, b: Record<string, unknown>) {
  const nome = String(b.nome || '').trim().slice(0, 80); if (!nome) throw new Erro(400, 'Informe o nome do bloco');
  const larg = medida(b.largura_m, 'Largura', 0.5, 500), prof = medida(b.profundidade_m, 'Profundidade', 0.5, 500);
  const l = (b.lados || {}) as Record<string, unknown>, lados: Record<string, string> = {};
  for (const k of ['topo', 'base', 'esq', 'dir']) { const v = String(l[k] || '').trim().slice(0, 50); if (v) lados[k] = v; }
  const obs = String(b.obs || '').trim().slice(0, 1000) || null, ordem = Number.isInteger(Number(b.ordem)) ? Number(b.ordem) : 0;
  return await sql.begin(async (tx) => {
    const [dup] = await tx`select id from operacoes.layout_blocos where ativo and lower(nome) = lower(${nome}) and id <> ${Number(b.id) || 0}`;
    if (dup) throw new Erro(409, 'Já existe um bloco com esse nome');
    if (b.id) {
      const [r] = await tx`update operacoes.layout_blocos set nome = ${nome}, largura_m = ${larg}, profundidade_m = ${prof}, lados = ${tx.json(lados)}, obs = ${obs}, ordem = ${ordem},
        atualizado_em = now(), atualizado_por = ${eu.login} where id = ${Number(b.id)} and ativo returning id::text`;
      if (!r) throw new Erro(404, 'Bloco não encontrado');
      await eventoLayout(tx, eu, Number(b.id), null, `alterou o bloco: ${nome} ${larg} x ${prof} m`);
      return { ok: true, id: r.id };
    }
    const [r] = await tx`insert into operacoes.layout_blocos (nome, largura_m, profundidade_m, lados, obs, ordem, criado_por, atualizado_por)
      values (${nome}, ${larg}, ${prof}, ${tx.json(lados)}, ${obs}, ${ordem}, ${eu.login}, ${eu.login}) returning id`;
    const [v] = await tx`insert into operacoes.layout_versoes (bloco_id, nome, principal, criado_por, atualizado_por) values (${r.id}, 'Atual', true, ${eu.login}, ${eu.login}) returning id::text`;
    await eventoLayout(tx, eu, Number(r.id), Number(v.id), `criou o bloco ${nome} (${larg} x ${prof} m)`);
    return { ok: true, id: String(r.id), versao_id: v.id };
  });
}
async function excluirBlocoLayout(eu: Usuario, b: Record<string, unknown>) {
  const [r] = await sql`update operacoes.layout_blocos set ativo = false, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${Number(b.id)} and ativo returning nome`;
  if (!r) throw new Erro(404, 'Bloco não encontrado');
  await eventoLayout(sql, eu, Number(b.id), null, `excluiu o bloco ${r.nome}`);
  return { ok: true };
}
async function salvarTipoLayout(eu: Usuario, b: Record<string, unknown>) {
  const nome = String(b.nome || '').trim().slice(0, 60); if (!nome) throw new Erro(400, 'Informe o nome do objeto');
  const larg = medida(b.largura_m, 'Largura', 0.05, 200), prof = medida(b.profundidade_m, 'Profundidade', 0.05, 200);
  const alt = b.altura_m === null || b.altura_m === undefined || b.altura_m === '' ? null : medida(b.altura_m, 'Altura', 0.01, 30);
  if (!corOk(b.cor)) throw new Erro(400, 'Cor inválida');
  const cat = String(b.categoria || 'movel'); if (!CATS_LAYOUT.includes(cat)) throw new Erro(400, 'Categoria inválida');
  const obs = String(b.obs || '').trim().slice(0, 300) || null;
  const fm = formaLayout(b.forma, b.corte, larg, prof);
  return await sql.begin(async (tx) => {
    const [dup] = await tx`select id from operacoes.layout_tipos where ativo and lower(nome) = lower(${nome}) and id <> ${Number(b.id) || 0}`;
    if (dup) throw new Erro(409, 'Já existe um objeto com esse nome no catálogo');
    if (!b.id) {
      const [r] = await tx`insert into operacoes.layout_tipos (nome, largura_m, profundidade_m, altura_m, cor, categoria, obs, forma, corte, criado_por, atualizado_por)
        values (${nome}, ${larg}, ${prof}, ${alt}, ${String(b.cor)}, ${cat}, ${obs}, ${fm.forma}, ${fm.corte ? tx.json(fm.corte) : null}, ${eu.login}, ${eu.login}) returning id::text`;
      await eventoLayout(tx, eu, null, null, `cadastrou o objeto ${nome} (${larg} x ${prof} m)`);
      return { ok: true, id: r.id, atualizados: 0 };
    }
    const [ant] = await tx`select nome, largura_m::float8 as l, profundidade_m::float8 as p from operacoes.layout_tipos where id = ${Number(b.id)} and ativo for update`;
    if (!ant) throw new Erro(404, 'Objeto não encontrado');
    await tx`update operacoes.layout_tipos set nome = ${nome}, largura_m = ${larg}, profundidade_m = ${prof}, altura_m = ${alt}, cor = ${String(b.cor)}, categoria = ${cat}, obs = ${obs},
      forma = ${fm.forma}, corte = ${fm.corte ? tx.json(fm.corte) : null}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${Number(b.id)}`;
    // opcional: leva nome, medida e cor para os objetos já colocados nas plantas (girados continuam girados)
    let atualizados = 0;
    if (b.propagar) {
      const vs = await tx`select id, doc from operacoes.layout_versoes where ativo and doc->'itens' @> ${tx.json([{ tipo_id: String(b.id) }])}`;
      for (const v of vs) {
        const itens = ((v.doc?.itens || []) as Record<string, unknown>[]).map((x) => {
          if (String(x.tipo_id) !== String(b.id)) return x;
          atualizados++;
          const girado = Math.abs(Number(x.w) - ant.p) < 0.005 && Math.abs(Number(x.d) - ant.l) < 0.005 && ant.l !== ant.p;
          const y: Record<string, unknown> = { ...x, nome: x.nome === ant.nome ? nome : x.nome, w: girado ? prof : larg, d: girado ? larg : prof, cor: String(b.cor), cat };
          delete y.forma; delete y.corte;
          if (fm.forma !== 'ret') y.forma = fm.forma;
          if (fm.corte) y.corte = girado ? { canto: GIRA_CANTO[fm.corte.canto], w: fm.corte.d, d: fm.corte.w } : fm.corte;
          return y;
        });
        await tx`update operacoes.layout_versoes set doc = ${tx.json({ ...v.doc, itens } as never)}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${v.id}`;
      }
    }
    await eventoLayout(tx, eu, null, null, `alterou o objeto ${nome} (${larg} x ${prof} m)${atualizados ? `, atualizou ${atualizados} na(s) planta(s)` : ''}`);
    return { ok: true, id: String(b.id), atualizados };
  });
}
async function excluirTipoLayout(eu: Usuario, b: Record<string, unknown>) {
  const [r] = await sql`update operacoes.layout_tipos set ativo = false, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${Number(b.id)} and ativo returning nome`;
  if (!r) throw new Erro(404, 'Objeto não encontrado');
  await eventoLayout(sql, eu, null, null, `tirou ${r.nome} do catálogo (os já colocados continuam nas plantas)`);
  return { ok: true };
}
async function salvarVersaoLayout(eu: Usuario, b: Record<string, unknown>) {
  const id = Number(b.id); if (!id) throw new Erro(400, 'Versão inválida');
  const doc = docLayoutValido(b.doc);
  return await sql.begin(async (tx) => {
    const [atual] = await tx`select bloco_id, atualizado_em, atualizado_por from operacoes.layout_versoes where id = ${id} and ativo for update`;
    if (!atual) throw new Erro(404, 'Versão não encontrada');
    if (!b.versao || new Date(String(b.versao)).getTime() !== new Date(atual.atualizado_em).getTime())
      throw new Erro(409, `${String(atual.atualizado_por).split('@')[0]} alterou esta planta enquanto você editava. Recarregue para ver a versão atual.`);
    const [r] = await tx`update operacoes.layout_versoes set doc = ${tx.json(doc as never)}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id} returning atualizado_em`;
    await eventoLayout(tx, eu, Number(atual.bloco_id), id, String(b.resumo || 'alterou a planta'));
    return { ok: true, versao: r.atualizado_em };
  });
}
async function novaVersaoLayout(eu: Usuario, b: Record<string, unknown>) {
  const nome = String(b.nome || '').trim().slice(0, 60); if (!nome) throw new Erro(400, 'Informe o nome da versão');
  return await sql.begin(async (tx) => {
    const [bl] = await tx`select id from operacoes.layout_blocos where id = ${Number(b.bloco_id)} and ativo`;
    if (!bl) throw new Erro(404, 'Bloco não encontrado');
    const [{ n }] = await tx`select count(*)::int as n from operacoes.layout_versoes where bloco_id = ${bl.id} and ativo`;
    if (n >= 20) throw new Erro(400, 'Máximo de 20 versões por bloco: exclua as que não usa mais');
    let doc: unknown = { itens: [] };
    if (b.copiar_de) { const [o] = await tx`select doc from operacoes.layout_versoes where id = ${Number(b.copiar_de)} and bloco_id = ${bl.id} and ativo`; if (o) doc = o.doc; }
    const [v] = await tx`insert into operacoes.layout_versoes (bloco_id, nome, principal, doc, criado_por, atualizado_por)
      values (${bl.id}, ${nome}, ${n === 0}, ${tx.json(doc as never)}, ${eu.login}, ${eu.login}) returning id::text`;
    await eventoLayout(tx, eu, Number(bl.id), Number(v.id), `criou a versão ${nome}${b.copiar_de ? ' (cópia)' : ''}`);
    return { ok: true, id: v.id };
  });
}
async function acaoVersaoLayout(eu: Usuario, b: Record<string, unknown>) {
  const id = Number(b.id), acao = String(b.acao || '');
  return await sql.begin(async (tx) => {
    const [v] = await tx`select id, bloco_id, nome, principal from operacoes.layout_versoes where id = ${id} and ativo for update`;
    if (!v) throw new Erro(404, 'Versão não encontrada');
    if (acao === 'renomear') {
      const nome = String(b.nome || '').trim().slice(0, 60); if (!nome) throw new Erro(400, 'Informe o nome');
      await tx`update operacoes.layout_versoes set nome = ${nome} where id = ${id}`;
      await eventoLayout(tx, eu, Number(v.bloco_id), id, `renomeou a versão ${v.nome} para ${nome}`);
    } else if (acao === 'principal') {
      await tx`update operacoes.layout_versoes set principal = false where bloco_id = ${v.bloco_id} and principal`;
      await tx`update operacoes.layout_versoes set principal = true where id = ${id}`;
      await eventoLayout(tx, eu, Number(v.bloco_id), id, `marcou ${v.nome} como o layout vigente`);
    } else if (acao === 'excluir') {
      if (v.principal) throw new Erro(400, 'Esta é a versão vigente: marque outra como vigente antes de excluir');
      await tx`update operacoes.layout_versoes set ativo = false where id = ${id}`;
      await eventoLayout(tx, eu, Number(v.bloco_id), id, `excluiu a versão ${v.nome}`);
    } else throw new Erro(400, 'Ação inválida');
    return { ok: true };
  });
}

/* ---------- dados do Seenc (upload do relatório "Ações do usuário", por loja e período) ---------- */
const TIPOS_SEENC = ['separacao', 'conferencia', 'movimentacao', 'alocacao', 'inventario', 'recebimento', 'expedicao', 'outro'];
const COLS_SEENC = ['tipo', 'cnpj_id', 'chave', 'dia', 'operador', 'inicio_em', 'fim_em', 'feito_em', 'pedido', 'pedido_mkt', 'data_venda', 'status_pedido', 'conta', 'canal',
  'forma_entrega', 'perfil', 'motivo_abandono', 'sku', 'gtin', 'produto', 'qtd_solicitada', 'qtd', 'endereco', 'qtd_endereco', 'endereco_destino', 'dados', 'hash', 'carga_id'] as const;
const ehDia = (v: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(new Date(`${v}T12:00:00Z`).getTime());
// a linha original do relatório (coluna -> valor), para os tipos sem modelo fixo; texto curto e sem objeto aninhado
function dadosSeenc(v: unknown) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const o: Record<string, string> = {};
  for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 60)) { const t = String(x ?? '').trim(); if (t) o[String(k).slice(0, 60)] = t.slice(0, 200); }
  return Object.keys(o).length ? o : null;
}
async function novaCargaSeenc(eu: Usuario, b: Record<string, unknown>) {
  const tipo = String(b.tipo || ''); if (!TIPOS_SEENC.includes(tipo)) throw new Erro(400, 'Tipo de relatório inválido');
  const cnpj = String(b.cnpj_id || '').toUpperCase();
  const [c] = await sql`select id from operacoes.cnpjs where id = ${cnpj}`; if (!c) throw new Erro(400, 'Loja inválida');
  if (!ehDia(b.periodo_ini) || !ehDia(b.periodo_fim) || String(b.periodo_fim) < String(b.periodo_ini)) throw new Erro(400, 'Período do relatório inválido');
  if (String(b.periodo_fim) > hojeBRT()) throw new Erro(400, 'O período não pode terminar depois de hoje');
  const [r] = await sql`insert into operacoes.seenc_cargas (tipo, cnpj_id, periodo_ini, periodo_fim, arquivo, linhas_arquivo, criado_por)
    values (${tipo}, ${cnpj}, ${String(b.periodo_ini)}, ${String(b.periodo_fim)}, ${String(b.arquivo || '').slice(0, 200) || null}, ${Math.max(0, Number(b.linhas) || 0)}, ${eu.login}) returning id::text`;
  return { ok: true, id: r.id };
}
async function linhasCargaSeenc(eu: Usuario, b: Record<string, unknown>) {
  const [c] = await sql`select id, tipo, cnpj_id from operacoes.seenc_cargas where id = ${Number(b.carga_id)} and status = 'enviando'`;
  if (!c) throw new Erro(404, 'Carga não encontrada ou já concluída');
  const lista = Array.isArray(b.linhas) ? b.linhas as Record<string, unknown>[] : [];
  if (!lista.length) return { novas: 0, atualizadas: 0, iguais: 0 };
  if (lista.length > 2000) throw new Erro(400, 'Envie no máximo 2.000 linhas por vez');
  const txt = (v: unknown, n: number) => v === null || v === undefined || String(v).trim() === '' ? null : String(v).trim().replace(/\s+/g, ' ').slice(0, n);
  const ts = (v: unknown) => { if (!v) return null; const d = new Date(String(v)); return Number.isNaN(d.getTime()) ? null : d.toISOString(); };
  const num = (v: unknown) => { if (v === null || v === undefined || v === '') return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 100) / 100 : null; };
  const porChave = new Map<string, Record<string, unknown>>();
  for (const x of lista) {
    const chave = txt(x.chave, 300), operador = txt(x.operador, 80);
    if (!chave || !operador || !ehDia(x.dia)) throw new Erro(400, 'Linha sem chave, operador ou dia: o arquivo foi lido errado');
    if (String(x.cnpj_id || c.cnpj_id).toUpperCase() !== c.cnpj_id) throw new Erro(400, `Há linhas de outra loja (${x.cnpj_id}) nesta carga de ${c.cnpj_id}`);
    const r: Record<string, unknown> = {
      tipo: c.tipo, cnpj_id: c.cnpj_id, chave, dia: String(x.dia), operador,
      inicio_em: ts(x.inicio_em), fim_em: ts(x.fim_em), feito_em: ts(x.feito_em),
      pedido: txt(x.pedido, 40), pedido_mkt: txt(x.pedido_mkt, 60), data_venda: ehDia(x.data_venda) ? String(x.data_venda) : null,
      status_pedido: txt(x.status_pedido, 60), conta: txt(x.conta, 60), canal: txt(x.canal, 60), forma_entrega: txt(x.forma_entrega, 80),
      perfil: txt(x.perfil, 60), motivo_abandono: txt(x.motivo_abandono, 200), sku: txt(x.sku, 80), gtin: txt(x.gtin, 20), produto: txt(x.produto, 200),
      qtd_solicitada: num(x.qtd_solicitada), qtd: num(x.qtd), endereco: txt(x.endereco, 60), qtd_endereco: num(x.qtd_endereco),
      endereco_destino: txt(x.endereco_destino, 60), dados: dadosSeenc(x.dados),
    };
    const bytes = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(JSON.stringify(r)));
    r.hash = [...new Uint8Array(bytes)].map((n) => n.toString(16).padStart(2, '0')).join('');
    r.carga_id = c.id;
    if (r.dados) r.dados = sql.json(r.dados as never);   // jsonb (o hash acima usou o objeto puro)
    porChave.set(chave, r);   // a mesma chave duas vezes no arquivo: vale a última
  }
  const linhas = [...porChave.values()];
  const ret = await sql`insert into operacoes.seenc_acoes ${sql(linhas as never, ...COLS_SEENC)}
    on conflict (tipo, cnpj_id, chave) do update set
      dia = excluded.dia, operador = excluded.operador, inicio_em = excluded.inicio_em, fim_em = excluded.fim_em, feito_em = excluded.feito_em,
      pedido = excluded.pedido, pedido_mkt = excluded.pedido_mkt, data_venda = excluded.data_venda, status_pedido = excluded.status_pedido,
      conta = excluded.conta, canal = excluded.canal, forma_entrega = excluded.forma_entrega, perfil = excluded.perfil, motivo_abandono = excluded.motivo_abandono,
      sku = excluded.sku, gtin = excluded.gtin, produto = excluded.produto, qtd_solicitada = excluded.qtd_solicitada, qtd = excluded.qtd,
      endereco = excluded.endereco, qtd_endereco = excluded.qtd_endereco, endereco_destino = excluded.endereco_destino, dados = excluded.dados, hash = excluded.hash, carga_id = excluded.carga_id, atualizado_em = now()
    where operacoes.seenc_acoes.hash is distinct from excluded.hash
    returning (xmax = 0) as novo`;
  const novas = ret.filter((x: any) => x.novo).length, atualizadas = ret.length - novas, iguais = lista.length - ret.length;
  await sql`update operacoes.seenc_cargas set novas = novas + ${novas}, atualizadas = atualizadas + ${atualizadas}, iguais = iguais + ${iguais} where id = ${c.id}`;
  return { novas, atualizadas, iguais };
}
async function fimCargaSeenc(eu: Usuario, b: Record<string, unknown>) {
  const [r] = await sql`update operacoes.seenc_cargas set status = 'ok', concluido_em = now() where id = ${Number(b.carga_id)} and status = 'enviando'
    returning id::text, tipo, cnpj_id, periodo_ini::text, periodo_fim::text, novas, atualizadas, iguais`;
  if (!r) throw new Erro(404, 'Carga não encontrada ou já concluída');
  await auditar(eu.login, 'seenc_carga', `${r.tipo} ${r.cnpj_id} ${r.periodo_ini}..${r.periodo_fim}`, null, { novas: r.novas, atualizadas: r.atualizadas, iguais: r.iguais });
  // inventário do Seenc carregado: vira ficha na central (sem duplicar). Erro aqui nunca derruba a carga do robô.
  let inventarios = null;
  if (r.tipo === 'inventario') try { inventarios = await importarInvSeencEST(r.periodo_ini, r.periodo_fim, 'robô Seenc'); } catch (e) { console.error('importar inventários do Seenc', e); }
  return { ok: true, carga: r, inventarios };
}
async function excluirCargaSeenc(eu: Usuario, b: Record<string, unknown>) {
  return await sql.begin(async (tx) => {
    const [c] = await tx`select id, tipo, cnpj_id, periodo_ini::text, periodo_fim::text from operacoes.seenc_cargas where id = ${Number(b.carga_id)} for update`;
    if (!c) throw new Erro(404, 'Carga não encontrada');
    // tira as linhas que esta carga gravou por último (as que outra carga mais nova atualizou ficam com a outra)
    const del = await tx`delete from operacoes.seenc_acoes where carga_id = ${c.id} returning 1`;
    await tx`delete from operacoes.seenc_cargas where id = ${c.id}`;
    await auditar(eu.login, 'seenc_carga_excluir', `${c.tipo} ${c.cnpj_id} ${c.periodo_ini}..${c.periodo_fim}`, { linhas: del.length }, null, tx);
    return { ok: true, linhas: del.length };
  });
}

// ---------- Mapa de separação (picking) ----------
// O portal cruza no navegador (item → posição com maior saldo do SKU no estoque da MESMA loja) e manda só o resultado.
const txtPk = (v: unknown, n: number) => { const t = String(v ?? '').trim(); return t ? t.slice(0, n) : null; };
const numPkApi = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const SIT_PK = ['ok', 'sem', 'zerado', 'semarq'];
async function cargaPicking(eu: Usuario, b: Record<string, unknown>) {
  const cnpj = String(b.cnpj_id || '').toUpperCase();
  const [c] = await sql`select id from operacoes.cnpjs where id = ${cnpj}`; if (!c) throw new Erro(400, 'Loja inválida');
  const dia = hojeBRT();
  const brutos = (Array.isArray(b.itens) ? b.itens : []) as Record<string, unknown>[];
  const peds = (Array.isArray(b.pedidos) ? b.pedidos : []) as Record<string, unknown>[];
  const est = (Array.isArray(b.estoque_rua) ? b.estoque_rua : []) as Record<string, unknown>[];
  if (brutos.length > 30000 || peds.length > 30000 || est.length > 5000) throw new Erro(400, 'Arquivo grande demais para uma importação');
  if (!brutos.length && !peds.length && !est.length) throw new Erro(400, 'Nada para importar');
  // um item por pedido + SKU (soma a quantidade se o arquivo repetir a linha)
  const mapa = new Map<string, Record<string, unknown>>();
  for (const x of brutos) {
    const pedido = txtPk(x.pedido, 60), sku = txtPk(x.sku, 80); if (!pedido || !sku) continue;
    const k = `${pedido}|${sku.toUpperCase()}`, q = Math.max(0, numPkApi(x.qtd)) || 1, ant = mapa.get(k);
    if (ant) { ant.qtd = Number(ant.qtd) + q; continue; }
    const sit = SIT_PK.includes(String(x.st)) ? String(x.st) : 'sem';
    mapa.set(k, { dia, cnpj_id: cnpj, pedido, sku: sku.toUpperCase(), produto: txtPk(x.produto, 200), qtd: q, mkt: txtPk(x.mkt, 60), conta: txtPk(x.conta, 60),
      forma: txtPk(x.forma, 80), prazo: txtPk(x.prazo, 20), situacao: sit, posicao: sit === 'ok' ? txtPk(x.pos, 40) : null, ar: sit === 'ok' ? txtPk(x.ar, 5) : null,
      bloco: sit === 'ok' ? txtPk(x.bloco, 5) : null, rua: sit === 'ok' ? txtPk(x.rua, 5) : null, predio: sit === 'ok' ? txtPk(x.predio, 5) : null,
      saldo: sit === 'ok' ? numPkApi(x.saldo) : null, outras: Math.max(0, Math.round(numPkApi(x.outras))), saldo_zerado: numPkApi(x.saldoZer) || null });
  }
  const itens = [...mapa.values()];
  const pedidos = [...new Map(peds.map((x) => [txtPk(x.pedido, 60), x])).entries()].filter(([k]) => k).map(([pedido, x]) => ({
    dia, cnpj_id: cnpj, pedido, mkt: txtPk(x.mkt, 60), conta: txtPk(x.conta, 60), forma: txtPk(x.forma, 80), prazo: txtPk(x.prazo, 20), n_itens: Math.max(0, Math.round(numPkApi(x.itens))) || null }));
  return await sql.begin(async (tx: any) => {
    const [cg] = await tx`insert into operacoes.pk_cargas (dia, cnpj_id, itens, pedidos, com_estoque, arquivos, criado_por)
      values (${dia}, ${cnpj}, ${itens.length}, ${pedidos.length}, ${est.length > 0}, ${tx.json((Array.isArray(b.arquivos) ? b.arquivos : []).slice(0, 10).map((a: unknown) => String(a).slice(0, 200)))}, ${eu.login}) returning id`;
    for (let i = 0; i < itens.length; i += 1000) {
      const lote = itens.slice(i, i + 1000).map((x) => ({ ...x, carga_id: cg.id }));
      await tx`insert into operacoes.pk_itens ${tx(lote as never, 'dia', 'cnpj_id', 'pedido', 'sku', 'produto', 'qtd', 'mkt', 'conta', 'forma', 'prazo', 'situacao', 'posicao', 'ar', 'bloco', 'rua', 'predio', 'saldo', 'outras', 'saldo_zerado', 'carga_id')}
        on conflict (dia, cnpj_id, pedido, sku) do update set produto = excluded.produto, qtd = excluded.qtd, mkt = excluded.mkt, conta = excluded.conta, forma = excluded.forma,
          prazo = excluded.prazo, situacao = excluded.situacao, posicao = excluded.posicao, ar = excluded.ar, bloco = excluded.bloco, rua = excluded.rua, predio = excluded.predio,
          saldo = excluded.saldo, outras = excluded.outras, saldo_zerado = excluded.saldo_zerado, carga_id = excluded.carga_id`;
    }
    for (let i = 0; i < pedidos.length; i += 1000) {
      const lote = pedidos.slice(i, i + 1000).map((x) => ({ ...x, carga_id: cg.id }));
      await tx`insert into operacoes.pk_pedidos ${tx(lote as never, 'dia', 'cnpj_id', 'pedido', 'mkt', 'conta', 'forma', 'prazo', 'n_itens', 'carga_id')}
        on conflict (dia, cnpj_id, pedido) do update set mkt = excluded.mkt, conta = excluded.conta, forma = excluded.forma, prazo = excluded.prazo, n_itens = excluded.n_itens, carga_id = excluded.carga_id`;
    }
    if (est.length) {
      await tx`delete from operacoes.pk_estoque_rua where dia = ${dia} and cnpj_id = ${cnpj}`;
      const ruas = [...new Map(est.map((x) => [`${txtPk(x.ar, 5) || ''}|${txtPk(x.bloco, 5) || ''}|${txtPk(x.rua, 5) || ''}`, x])).values()].map((x) => ({
        dia, cnpj_id: cnpj, ar: txtPk(x.ar, 5) || '', bloco: txtPk(x.bloco, 5) || '', rua: txtPk(x.rua, 5) || '', posicoes: Math.round(numPkApi(x.posicoes)), skus: Math.round(numPkApi(x.skus)),
        pares: numPkApi(x.pares), zerado: x.zerado === true, carga_id: cg.id }));
      for (let i = 0; i < ruas.length; i += 1000) await tx`insert into operacoes.pk_estoque_rua ${tx(ruas.slice(i, i + 1000) as never, 'dia', 'cnpj_id', 'ar', 'bloco', 'rua', 'posicoes', 'skus', 'pares', 'zerado', 'carga_id')}`;
    }
    await auditar(eu.login, 'picking_carga', `${cnpj} ${dia}`, null, { itens: itens.length, pedidos: pedidos.length, ruas: est.length }, tx);
    return { ok: true, carga_id: String(cg.id), dia, itens: itens.length, pedidos: pedidos.length };
  });
}
async function listarPicking(de: string | null, ate: string | null) {
  const fim = ehDia(ate) ? String(ate) : hojeBRT(), ini = ehDia(de) ? String(de) : fim;
  if (ini > fim) throw new Erro(400, 'Período inválido');
  if ((new Date(`${fim}T12:00:00Z`).getTime() - new Date(`${ini}T12:00:00Z`).getTime()) / 86400000 > 92) throw new Erro(400, 'Escolha um período de até 3 meses');
  const cargas = await sql`select id::text, dia::text, cnpj_id, itens, pedidos, com_estoque, criado_em, criado_por from operacoes.pk_cargas where dia between ${ini}::date and ${fim}::date order by id`;
  const itens = await sql`select dia::text, cnpj_id, pedido, sku, produto, qtd::float8 as qtd, mkt, conta, forma, prazo, situacao, posicao, ar, bloco, rua, predio,
      saldo::float8 as saldo, outras, saldo_zerado::float8 as saldo_zerado, carga_id::text as carga_id
    from operacoes.pk_itens where dia between ${ini}::date and ${fim}::date`;
  const pedidos = await sql`select dia::text, cnpj_id, pedido, mkt, conta, forma, prazo, n_itens, carga_id::text as carga_id from operacoes.pk_pedidos where dia between ${ini}::date and ${fim}::date`;
  const estoque = await sql`select dia::text, cnpj_id, ar, bloco, rua, posicoes, skus, pares::float8 as pares, zerado from operacoes.pk_estoque_rua where dia between ${ini}::date and ${fim}::date`;
  // colunas + linhas (compacto: o período pode ter dezenas de milhares de itens)
  const CI = ['dia', 'cnpj_id', 'pedido', 'sku', 'produto', 'qtd', 'mkt', 'conta', 'forma', 'prazo', 'situacao', 'posicao', 'ar', 'bloco', 'rua', 'predio', 'saldo', 'outras', 'saldo_zerado', 'carga_id'];
  const CP = ['dia', 'cnpj_id', 'pedido', 'mkt', 'conta', 'forma', 'prazo', 'n_itens', 'carga_id'];
  return { de: ini, ate: fim, hoje: hojeBRT(), cargas, estoque,
    itens: { cols: CI, linhas: itens.map((r: any) => CI.map((k) => r[k])) }, pedidos: { cols: CP, linhas: pedidos.map((r: any) => CP.map((k) => r[k])) } };
}
async function excluirPicking(eu: Usuario, b: Record<string, unknown>) {
  if (!ehDia(b.de) || !ehDia(b.ate) || String(b.de) > String(b.ate)) throw new Erro(400, 'Período inválido');
  const cnpj = b.cnpj_id ? String(b.cnpj_id).toUpperCase() : null;
  return await sql.begin(async (tx: any) => {
    const de = String(b.de), ate = String(b.ate);
    const it = await tx`delete from operacoes.pk_itens where dia between ${de}::date and ${ate}::date and (${cnpj}::text is null or cnpj_id = ${cnpj}) returning 1`;
    const pe = await tx`delete from operacoes.pk_pedidos where dia between ${de}::date and ${ate}::date and (${cnpj}::text is null or cnpj_id = ${cnpj}) returning 1`;
    await tx`delete from operacoes.pk_estoque_rua where dia between ${de}::date and ${ate}::date and (${cnpj}::text is null or cnpj_id = ${cnpj})`;
    const cg = await tx`delete from operacoes.pk_cargas where dia between ${de}::date and ${ate}::date and (${cnpj}::text is null or cnpj_id = ${cnpj}) returning 1`;
    await auditar(eu.login, 'picking_excluir', `${b.de}..${b.ate} ${cnpj || 'todas'}`, { itens: it.length, pedidos: pe.length, cargas: cg.length }, null, tx);
    return { ok: true, itens: it.length, pedidos: pe.length, cargas: cg.length };
  });
}

// ================= Inteligência de Separação (etapa 1): pedidos da API Weesu =================
// orders/items traz uma linha por item já com o cabeçalho do pedido (conta, canal, forma, status) → pedidos E pares numa consulta só.
// Sem dado pessoal: nome, cidade e CEP do cliente são descartados aqui. Full (fulfillment = S) não passa pelo CD: fica de fora.
const WEESU_API = 'https://api.weesutech.com.br', WEESU_ITENS = '/partner/v1/reports/orders/items';
// os mesmos secrets que a operacoes-coletar já usa (Edge Functions › Secrets valem para o projeto todo)
const LOJAS_WEESU: Record<string, string> = { DIGOS: 'WEESU_CRED_DIGOS', CACAL: 'WEESU_CRED_CACAL', DROSA: 'WEESU_CRED_DROSA' };
const semAcentoIS = (t: unknown) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
const isoDowIS = (d: string) => new Date(d + 'T12:00:00Z').getUTCDay() || 7;
const dormirIS = (ms: number) => new Promise((r) => setTimeout(r, ms));
// horário de Brasília (UTC−3, sem horário de verão) de um instante ISO → { dia: 'AAAA-MM-DD', hm: 'HH:MM' }
const brtIS = (iso: unknown) => { const t = new Date(String(iso || '')); if (isNaN(t.getTime())) return null;
  const b = new Date(t.getTime() - 3 * 3600e3).toISOString(); return { dia: b.slice(0, 10), hm: b.slice(11, 16) }; };
type JanelaIS = { canal_id: string; cnpj_id: string | null; sequencia: number; dias: number[]; corte_dias: number; hora_corte: string | null; coleta_ini: string; vigente_de: string; vigente_ate: string | null };
// dia/coleta pelo CROSS: o pedido sai na primeira coleta (a partir do dia da aprovação) cujo corte — (dia da coleta − corte_dias) às hora_corte — ainda não tinha passado
// quando ele foi aprovado. Em cada coleta do dia, a janela da loja tem preferência sobre a de "todas as lojas" (mesma regra da tela de janelas).
function diaColetaIS(J: JanelaIS[], canal: string | null, loja: string, aprov: { dia: string; hm: string } | null) {
  if (!canal || !aprov) return { dia: null, seq: null };
  const doCanal = J.filter((j) => j.canal_id === canal && (!j.cnpj_id || j.cnpj_id === loja)); if (!doCanal.length) return { dia: null, seq: null };
  for (let k = 0; k <= 14; k++) {
    const d = addDias(aprov.dia, k), dow = isoDowIS(d);
    const valem = doCanal.filter((j) => j.dias.includes(dow) && j.vigente_de <= d && (!j.vigente_ate || j.vigente_ate >= d));
    const seqs = [...new Set(valem.map((j) => j.sequencia))].sort((a, b) => a - b);
    for (const seq of seqs) {
      const j = valem.find((x) => x.sequencia === seq && x.cnpj_id === loja) || valem.find((x) => x.sequencia === seq && !x.cnpj_id)!;
      const corteDia = addDias(d, -(j.corte_dias || 0)), corteHm = j.hora_corte || j.coleta_ini;
      if (`${aprov.dia} ${aprov.hm}` <= `${corteDia} ${corteHm}`) return { dia: d, seq };
    }
  }
  return { dia: null, seq: null };
}
async function contextoIS() {
  const J = await sql`select canal_id, cnpj_id, sequencia, dias, corte_dias, to_char(hora_corte, 'HH24:MI') as hora_corte, to_char(coleta_ini, 'HH24:MI') as coleta_ini,
      vigente_de::text as vigente_de, vigente_ate::text as vigente_ate from operacoes.cross_janelas where ativo` as unknown as JanelaIS[];
  const canais = await sql`select id, formas_api from operacoes.cross_canais where ativo`;
  const formaCanal = new Map<string, string>(); canais.forEach((c: any) => (c.formas_api || []).forEach((f: string) => formaCanal.set(semAcentoIS(f), c.id)));
  return { J, formaCanal };
}
// mudou o vínculo de formas ou as janelas: recalcula marketplace e dia de coleta dos itens dos últimos 15 dias
async function religarFormasIS() {
  const { J, formaCanal } = await contextoIS();
  const L = await sql`select cnpj_id, pedido, item, forma, aprovado_em from operacoes.is_itens where data_venda >= current_date - 15`;
  const novos = L.map((x: any) => { const canal = formaCanal.get(semAcentoIS(x.forma)) || null, dc = diaColetaIS(J, canal, x.cnpj_id, brtIS(x.aprovado_em));
    return { cnpj_id: x.cnpj_id, pedido: x.pedido, item: x.item, canal_id: canal, dia_coleta: dc.dia, seq_coleta: dc.seq }; });
  for (let i = 0; i < novos.length; i += 1000)
    await sql`update operacoes.is_itens t set canal_id = v.canal_id, dia_coleta = v.dia_coleta::date, seq_coleta = v.seq_coleta::int
      from (select * from jsonb_to_recordset(${sql.json(novos.slice(i, i + 1000) as never)}) as x(cnpj_id text, pedido bigint, item int, canal_id text, dia_coleta text, seq_coleta int)) v
      where t.cnpj_id = v.cnpj_id and t.pedido = v.pedido and t.item = v.item`;
  return novos.length;
}
// 17/12/2026: a busca de pedidos na API Weesu (Inteligência de Separação) e a tela saíram: a Weesu mudou a API e ela não é mais usada.
// Os pedidos que já estavam em is_itens / is_itens_full continuam só como histórico (leitura).

// ================= Vendas a enviar (marketplaces) — 18/12/2026 =================
// Relatório de vendas do Mercado Livre subido à mão (um por loja). O navegador lê o arquivo e manda só pedido, pacote, SKU, qtd,
// forma (coleta/flex), situação e data da coleta: nada do comprador. Full fica de fora. Cada upload substitui a foto da loja/canal.
// Serve para (1) achar venda sem saldo físico antes da coleta e (2) carteira do ressuprimento da Digos (o que já foi vendido e não separado).
const CANAIS_VA = ['meli', 'shopee', 'shein', 'tiktok'], LOJAS_VA = ['DIGOS', 'CACAL', 'DROSA'];
const JANELA_CARTEIRA_VA = 3;   // ressuprimento: entra na carteira o que tem coleta até hoje + 3 dias (ou sem data)
// ---- Conferência Extra - Cross (28/12, Douglas): bipar as etiquetas dos pacotes separados contra o relatório "a enviar" da plataforma,
// por loja e plataforma. Mostra o que falta, o que foi cancelado e o que é de outra loja. Usa os relatórios subidos em Pendências de Envio.
// Nada do comprador: só envio (código de barras), pedido, SKU, qtd, forma e coleta.
const RESULTADOS_CX = ['ok', 'cancelado', 'cancelar', 'troca', 'pendencia', 'outra_loja', 'fora', 'futura', 'repetido'];
// 28/12: pedidos bipados como conferidos na Conferência Extra (últimos 3 dias), com todos os pedidos/pacotes do envio:
// Pendências de Envio avisa quando um pedido "a cancelar" ou sem decisão já foi separado/conferido
// 29/12 (Douglas): Pendências › Transferir de outra loja: onde está cada SKU, por loja e endereço (último estoque do Seenc de cada loja)
async function enderecosSkuVA(skusQ: string | null) {
  const skus = [...new Set(String(skusQ || '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean))].slice(0, 300);
  if (!skus.length) return { linhas: [] };
  const L = await sql`select cnpj_id as loja, sku, path_endereco as pos, sum(estq_fisico)::float as q from operacoes.rs_estoque
    where sync_id in (select max(id) from operacoes.rs_sync where status = 'ok' group by cnpj_id) and sku = any(${skus}::text[])
    group by 1, 2, 3 having sum(estq_fisico) > 0 order by 2, 1, 4 desc` as any[];
  return { linhas: L };
}
// ---- 29/12 (Douglas): Gestão - Estoque › Solicitação Inventários (kanban) ----
// solicitado (pede: líder comercial/logístico = inv_solic gerir) → realizado (Seenc) → omie → plataformas (Logística = editar) → comercial (gerir)
const ETAPAS_INV = ['solicitado', 'realizado', 'omie', 'plataformas', 'comercial'];
async function listaInvSol() {
  const L = await sql`select * from operacoes.inv_solicitacoes where status not in ('comercial', 'cancelado') or atualizado_em > now() - interval '30 days' order by solicitado_em desc limit 500` as any[];
  // prova do Seenc: inventários dos SKUs (ou de todas as variações do pai) feitos depois da solicitação, na loja pedida
  const abertos = L.filter((x) => x.status === 'solicitado' || x.status === 'realizado');
  const ev: Record<string, any> = {};
  for (const x of abertos) {
    const [r] = await sql`select count(distinct a.sku)::int as skus, count(distinct a.endereco)::int as enderecos, max(a.feito_em) as em, coalesce(sum(a.qtd), 0)::float as pares
      from operacoes.seenc_acoes a where a.tipo = 'inventario' and a.cnpj_id = ${x.loja} and a.dia >= (${x.solicitado_em}::timestamptz at time zone 'America/Sao_Paulo')::date
        and (a.sku = any(${x.skus || []}::text[]) or (${x.skus === null} and a.sku in (select sku from operacoes.cad_produtos where sku_pai = ${x.sku_pai})))`;
    if (r?.skus) ev[x.id] = r;
  }
  const pais = [...new Set(L.map((x) => x.sku_pai))];
  const nomes = pais.length ? await sql`select distinct on (sku_pai) sku_pai, nome, modelo from operacoes.cad_produtos where sku_pai = any(${pais}::text[]) order by sku_pai, ativo desc nulls last` as any[] : [];
  const vars = pais.length ? await sql`select sku_pai, count(distinct sku)::int as n from operacoes.cad_produtos where sku_pai = any(${pais}::text[]) group by 1` as any[] : [];
  return { itens: L, seenc: ev, nomes: Object.fromEntries(nomes.map((n) => [n.sku_pai, n.nome || n.modelo])), variacoes: Object.fromEntries(vars.map((v) => [v.sku_pai, v.n])) };
}
async function variacoesInvSol(q: string | null) {
  const s = String(q || '').trim().toUpperCase(); if (s.length < 3) return { pai: null, variacoes: [] };
  const [p] = await sql`select sku_pai from operacoes.cad_produtos where sku_pai = ${s} or sku = ${s} limit 1` as any[];
  const pai = p?.sku_pai || null; if (!pai) return { pai: null, variacoes: [] };
  const V = await sql`select distinct on (sku) sku, cor, tamanho, nome, ativo from operacoes.cad_produtos where sku_pai = ${pai} order by sku, ativo desc nulls last` as any[];
  return { pai, variacoes: V };
}
async function criarInvSol(eu: Usuario, b: any) {
  const loja = String(b.loja || 'DIGOS').toUpperCase(); if (!['DIGOS', 'CACAL', 'DROSA'].includes(loja)) throw new Erro(400, 'Loja inválida');
  const pai = String(b.sku_pai || '').trim().toUpperCase(); if (!pai) throw new Erro(400, 'Informe o SKU pai');
  const [ok] = await sql`select 1 from operacoes.cad_produtos where sku_pai = ${pai} limit 1`; if (!ok) throw new Erro(400, 'SKU pai não encontrado no cadastro de produtos');
  const skus = Array.isArray(b.skus) && b.skus.length ? [...new Set(b.skus.map((s: unknown) => String(s).trim().toUpperCase()).filter(Boolean))].slice(0, 200) : null;
  const [r] = await sql`insert into operacoes.inv_solicitacoes (loja, sku_pai, skus, motivo, solicitado_por, historico)
    values (${loja}, ${pai}, ${skus}, ${String(b.motivo || '').trim().slice(0, 500) || null}, ${eu.login},
      ${sql.json([{ para: 'solicitado', por: eu.login, em: new Date().toISOString() }])}) returning *`;
  return { item: r };
}
async function etapaInvSol(eu: Usuario, b: any) {
  const id = Number(b.id), para = String(b.para || ''); if (!id) throw new Erro(400, 'Solicitação inválida');
  const [a] = await sql`select * from operacoes.inv_solicitacoes where id = ${id}` as any[]; if (!a) throw new Erro(404, 'Solicitação não encontrada');
  const de = a.status, i = ETAPAS_INV.indexOf(de), j = ETAPAS_INV.indexOf(para), obs = String(b.obs || '').trim().slice(0, 300) || null;
  if (para === 'cancelado') { if (!pode(eu, 'inv_solic', 'gerir')) throw new Erro(403, 'Só quem solicita pode cancelar'); }
  else if (j < 0 || i < 0) throw new Erro(400, 'Etapa inválida');
  else if (j === i + 1) {   // avançar
    if (para === 'comercial' ? !pode(eu, 'inv_solic', 'gerir') : !pode(eu, 'inv_solic', 'editar')) throw new Erro(403, para === 'comercial' ? 'A validação comercial é de quem solicita (líder comercial/logístico)' : 'Você não pode avançar esta etapa');
  } else if (j === i - 1) { if (!pode(eu, 'inv_solic', 'gerir')) throw new Erro(403, 'Só a liderança volta etapa'); }
  else throw new Erro(409, `Esta solicitação já mudou de etapa (agora: ${de})`);
  const volta = j >= 0 && j < i, col = (e: string) => e === 'cancelado' ? 'cancelado' : e;
  const h = [...(a.historico || []), { de, para, por: eu.login, em: new Date().toISOString(), obs, volta: volta || undefined }];
  const [r] = await sql`update operacoes.inv_solicitacoes set status = ${para}, historico = ${sql.json(h)}, atualizado_em = now(),
      realizado_por = case when ${para} = 'realizado' then ${eu.login} when ${volta} and ${de} = 'realizado' then null else realizado_por end,
      realizado_em = case when ${para} = 'realizado' then now() when ${volta} and ${de} = 'realizado' then null else realizado_em end,
      omie_por = case when ${para} = 'omie' then ${eu.login} when ${volta} and ${de} = 'omie' then null else omie_por end,
      omie_em = case when ${para} = 'omie' then now() when ${volta} and ${de} = 'omie' then null else omie_em end,
      plataformas_por = case when ${para} = 'plataformas' then ${eu.login} when ${volta} and ${de} = 'plataformas' then null else plataformas_por end,
      plataformas_em = case when ${para} = 'plataformas' then now() when ${volta} and ${de} = 'plataformas' then null else plataformas_em end,
      comercial_por = case when ${para} = 'comercial' then ${eu.login} when ${volta} and ${de} = 'comercial' then null else comercial_por end,
      comercial_em = case when ${para} = 'comercial' then now() when ${volta} and ${de} = 'comercial' then null else comercial_em end,
      cancelado_por = case when ${para} = 'cancelado' then ${eu.login} else cancelado_por end,
      cancelado_em = case when ${para} = 'cancelado' then now() else cancelado_em end
    where id = ${id} and status = ${de} returning *`;
  if (!r) throw new Erro(409, 'Alguém mudou esta solicitação agora: recarregue');
  void col; return { item: r };
}
// ---- 29/12 (Douglas): Gestão - Estoque › Sugestão - Corrugados ----
// Digos, prateleiras (Bloco 2 e Bloco 4), SKUs com pouca/nenhuma saída (separações do Seenc) nos últimos N dias. A montagem das caixas é no portal.
async function corrugadosEST(diasQ: string | null, maxQ: string | null) {
  const dias = Math.min(Math.max(Number(diasQ) || 30, 7), 180), max = Math.min(Math.max(Number(maxQ) || 0, 0), 50), de = addDias(hojeBRT(), -dias);
  const L = await sql`with u as (select max(id) as id from operacoes.rs_sync where status = 'ok' and cnpj_id = 'DIGOS'),
      est as (select e.sku, e.path_endereco as pos, sum(e.estq_fisico)::float as q from operacoes.rs_estoque e, u
        where e.sync_id = u.id and e.path_endereco ~ '(^|-)BL(2|4)-' group by 1, 2 having sum(e.estq_fisico) > 0),
      sai as (select sku, coalesce(sum(qtd), 0)::float as q, max(dia) as ult from operacoes.seenc_acoes
        where tipo = 'separacao' and cnpj_id = 'DIGOS' and dia >= ${de}::date and coalesce(motivo_abandono, '') = '' and sku in (select sku from est) group by 1),
      ult as (select sku, max(dia) as ult from operacoes.seenc_acoes where tipo = 'separacao' and cnpj_id = 'DIGOS' and coalesce(motivo_abandono, '') = '' and sku in (select sku from est) group by 1),
      alo as (select sku, max(dia) as ult from operacoes.seenc_acoes where tipo = 'alocacao' and cnpj_id = 'DIGOS' and sku in (select sku from est) group by 1),
      meta as (select distinct on (sku) sku, sku_pai, cor, tamanho, nome, marca from operacoes.cad_produtos where sku in (select sku from est) order by sku, ativo desc nulls last)
    select est.sku, est.pos, est.q, coalesce(sai.q, 0) as saidas, ult.ult::text as ult_saida, alo.ult::text as ult_alocacao,
      m.sku_pai, m.cor, m.tamanho, m.nome, m.marca
    from est left join sai on sai.sku = est.sku left join ult on ult.sku = est.sku left join alo on alo.sku = est.sku left join meta m on m.sku = est.sku
    where coalesce(sai.q, 0) <= ${max}` as any[];
  const [sy] = await sql`select coalesce(fim, atualizado_em) as em from operacoes.rs_sync where status = 'ok' and cnpj_id = 'DIGOS' order by id desc limit 1` as any[];
  return { dias, max, de, estoque_em: sy?.em || null, linhas: L };
}
// 30/12 (Douglas): Pendências › Relatório - Resumo: trocas e cancelamentos decididos no período (data da decisão do Comercial)
async function relatorioVA(deQ: string | null, ateQ: string | null) {
  const re = /^\d{4}-\d{2}-\d{2}$/, ate = re.test(String(ateQ)) ? String(ateQ) : hojeBRT(), de = re.test(String(deQ)) ? String(deQ) : ate;
  if (de > ate) throw new Erro(400, 'A data inicial é depois da final');
  const L = await sql`select id, canal, loja, pedido, pacote, sku, qtd::float as qtd, forma, coleta_dia::text as coleta_dia, status, resultado, sku_troca,
      decidido_por, decidido_em, concluido_por, concluido_em, plataforma_em
    from operacoes.va_tratativas
    where decidido_em is not null and (decidido_em at time zone 'America/Sao_Paulo')::date between ${de}::date and ${ate}::date
      and (status = 'cancelar' or resultado = 'cancelado' or (sku_troca is not null and (status = 'separar' or resultado = 'trocado')))
    order by decidido_em` as any[];
  return { de, ate, itens: L };
}
async function conferidosCX(lojas: string[]) {
  return await sql`select distinct b.loja, b.canal, x.pedido, b.envio, b.em, b.por from operacoes.cx_bipes b
    cross join lateral (select b.pedido union select i.pedido from operacoes.va_itens i join operacoes.va_cargas c on c.id = i.carga_id
        where c.loja = b.loja and c.canal = b.canal and b.envio is not null and i.envio = b.envio
      union select i.pacote from operacoes.va_itens i join operacoes.va_cargas c on c.id = i.carga_id
        where c.loja = b.loja and c.canal = b.canal and b.envio is not null and i.envio = b.envio and i.pacote is not null) x(pedido)
    where b.resultado = 'ok' and b.arquivado_em is null and b.dia >= ${addDias(hojeBRT(), -3)}::date and b.loja = any(${lojas}::text[]) and x.pedido is not null` as any[];
}
async function conferenciaCX(lojaQ: string | null, canalQ: string | null) {
  const loja = String(lojaQ || '').toUpperCase(), canal = String(canalQ || 'meli');
  if (!LOJAS_VA.includes(loja) || !CANAIS_VA.includes(canal)) throw new Erro(400, 'Escolha a loja e a plataforma');
  const cargas = await sql`select distinct on (loja) id, loja, gerado_em, enviado_em, enviado_por, arquivo, cancelados from operacoes.va_cargas
    where canal = ${canal} order by loja, id desc` as any[];
  const minha = cargas.find((c) => c.loja === loja) || null, ids = cargas.map((c) => c.id);
  const itens = ids.length ? await sql`select c.loja, i.envio, i.pedido, i.pacote, i.sku, i.qtd::float as qtd, i.forma, i.situacao, i.coleta_dia::text as coleta_dia
    from operacoes.va_itens i join operacoes.va_cargas c on c.id = i.carga_id where i.carga_id = any(${ids}::bigint[])` as any[] : [];
  const bipes = await sql`select id, codigo, envio, pedido, resultado, detalhe, por, em from operacoes.cx_bipes
    where dia = ${hojeBRT()}::date and loja = ${loja} and canal = ${canal} and arquivado_em is null order by em` as any[];
  const [rein] = await sql`select max(arquivado_em) as em, (array_agg(arquivado_por order by arquivado_em desc))[1] as por, count(*)::int as n from operacoes.cx_bipes
    where dia = ${hojeBRT()}::date and loja = ${loja} and canal = ${canal} and arquivado_em is not null` as any[];
  // 28/12: cruza com as tratativas de Pendências de Envio: o Comercial pode ter decidido cancelar e ainda não ter cancelado na plataforma
  // (o pacote não pode sair), ou trocado o par (conferir o SKU do pacote), ou a falta ainda estar sem decisão.
  const trat = await sql`select pedido, pacote, sku, status, resultado, sku_troca, decidido_por, decidido_em from operacoes.va_tratativas
    where loja = ${loja} and canal = ${canal} and (status <> 'concluido' or (concluido_em > now() - interval '15 days' and resultado in ('cancelado', 'trocado')))` as any[];
  return { loja, canal, hoje: hojeBRT(), tratativas: trat, reiniciada: rein?.n ? rein : null,
    relatorio: minha ? { gerado_em: minha.gerado_em, enviado_em: minha.enviado_em, enviado_por: minha.enviado_por, arquivo: minha.arquivo } : null,
    itens: itens.filter((i) => i.loja === loja).map(({ loja: _l, ...i }) => i),
    cancelados: minha?.cancelados || [],
    // envio/pedido das outras lojas na mesma plataforma (pacote trocado de loja)
    outras: [...itens.filter((i) => i.loja !== loja).map((i) => ({ loja: i.loja, envio: i.envio, pedido: i.pedido, pacote: i.pacote })),
      ...cargas.filter((c) => c.loja !== loja).flatMap((c) => (c.cancelados || []).map((x: any) => ({ loja: c.loja, envio: x.envio, pedido: x.pedido, cancelado: true })))],
    bipes };
}
async function biparCX(eu: Usuario, b: any) {
  const loja = String(b.loja || '').toUpperCase(), canal = String(b.canal || 'meli'), res = String(b.resultado || '');
  if (!LOJAS_VA.includes(loja) || !CANAIS_VA.includes(canal) || !RESULTADOS_CX.includes(res)) throw new Erro(400, 'Bipe inválido');
  const txt = (v: unknown, n: number) => { const x = String(v ?? '').trim(); return x ? x.slice(0, n) : null; };
  const codigo = txt(b.codigo, 120); if (!codigo) throw new Erro(400, 'Código vazio');
  const envio = txt(b.envio, 40), pedido = txt(b.pedido, 30);
  if (res === 'ok' && envio) {
    const [ja] = await sql`select por, em from operacoes.cx_bipes where dia = ${hojeBRT()}::date and loja = ${loja} and canal = ${canal} and envio = ${envio} and resultado = 'ok' and arquivado_em is null`;
    if (ja) { const [r] = await sql`insert into operacoes.cx_bipes (loja, canal, codigo, envio, pedido, resultado, detalhe, por) values (${loja}, ${canal}, ${codigo}, ${envio}, ${pedido}, 'repetido', ${`já bipado por ${ja.por}`}, ${eu.login}) returning *`;
      return { repetido: true, ja, bipe: r }; }
  }
  const [r] = await sql`insert into operacoes.cx_bipes (loja, canal, codigo, envio, pedido, resultado, detalhe, por)
    values (${loja}, ${canal}, ${codigo}, ${envio}, ${pedido}, ${res}, ${txt(b.detalhe, 200)}, ${eu.login}) returning *`;
  return { bipe: r };
}
// 29/12 (Douglas): reiniciar a conferência do dia (loja + plataforma). Os bipes não são apagados: ficam arquivados (quem e quando).
async function reiniciarCX(eu: Usuario, b: any) {
  const loja = String(b.loja || '').toUpperCase(), canal = String(b.canal || 'meli');
  if (!LOJAS_VA.includes(loja) || !CANAIS_VA.includes(canal)) throw new Erro(400, 'Escolha a loja e a plataforma');
  const r = await sql`update operacoes.cx_bipes set arquivado_em = now(), arquivado_por = ${eu.login}
    where dia = ${hojeBRT()}::date and loja = ${loja} and canal = ${canal} and arquivado_em is null returning id`;
  await auditar(eu.login, 'cross_conf.reiniciar', `${loja}|${canal}|${hojeBRT()}`, null, { bipes: r.length });
  return { ok: true, arquivados: r.length };
}
async function desfazerCX(eu: Usuario, b: any) {
  const id = Number(b.id); if (!id) throw new Erro(400, 'Bipe inválido');
  const [r] = await sql`delete from operacoes.cx_bipes where id = ${id} and dia = ${hojeBRT()}::date returning id`;
  if (!r) throw new Erro(404, 'Bipe não encontrado (só dá para desfazer os de hoje)');
  await auditar(eu.login, 'cross_conf.desfazer', String(id), null, null);
  return { ok: true };
}
async function subirVendasAbertasVA(eu: Usuario, b: any) {
  const canal = String(b.canal || 'meli'); if (!CANAIS_VA.includes(canal)) throw new Erro(400, 'Canal inválido');
  const loja = String(b.loja || '').toUpperCase(); if (!LOJAS_VA.includes(loja)) throw new Erro(400, 'Loja inválida');
  // Cacal e D'Rosa vendem só no Mercado Livre: qualquer outra plataforma é Digos (18/12, Douglas)
  if (canal !== 'meli' && loja !== 'DIGOS') throw new Erro(400, 'Fora do Mercado Livre, só a Digos vende: o relatório é sempre da Digos');
  const it = Array.isArray(b.itens) ? b.itens : []; if (it.length > 5000) throw new Erro(400, 'No máximo 5.000 itens por relatório');
  const g = b.gerado_em ? new Date(String(b.gerado_em)) : null, gerado = g && !isNaN(+g) ? g.toISOString() : null;
  const txt = (v: unknown, n: number) => { const x = String(v ?? '').trim(); return x ? x.slice(0, n) : null; };
  const data = (v: unknown) => { const d = v ? new Date(String(v)) : null; return d && !isNaN(+d) ? d.toISOString() : null; };
  const rows = it.map((i: any) => ({ pedido: txt(i.pedido, 30), pacote: txt(i.pacote, 30), envio: txt(i.envio, 40), venda_em: data(i.venda_em), sku: (txt(i.sku, 80) || '').toUpperCase(),
      qtd: Number(i.qtd) || 0, forma: String(i.forma), situacao: txt(i.situacao, 160), coleta_dia: /^\d{4}-\d{2}-\d{2}$/.test(String(i.coleta_dia || '')) ? String(i.coleta_dia) : null }))
    .filter((r: any) => r.pedido && r.sku && r.qtd > 0 && r.qtd < 1000 && ['coleta', 'flex'].includes(r.forma));
  const resumo = b.resumo && typeof b.resumo === 'object' ? JSON.parse(JSON.stringify(b.resumo).slice(0, 20000)) : null;
  const r = await sql.begin(async (tx: any) => {
    // não deixa um relatório mais velho por cima de um mais novo
    const [ult] = await tx`select gerado_em from operacoes.va_cargas where canal = ${canal} and loja = ${loja} order by id desc limit 1`;
    if (gerado && ult?.gerado_em && +new Date(ult.gerado_em) > +new Date(gerado))
      throw new Erro(409, `Já existe um relatório mais novo desta loja (gerado em ${new Date(+new Date(ult.gerado_em) - 3 * 3600e3).toISOString().slice(0, 16).replace('T', ' ')}). Baixe um novo no Mercado Livre.`);
    const uni = rows.reduce((t: number, x: any) => t + x.qtd, 0);
    // 28/12: cancelados do relatório (só envio + pedido) para a Conferência Extra avisar quando alguém bipar um pacote cancelado
    const canc = (Array.isArray(b.cancelados) ? b.cancelados : []).slice(0, 5000).map((x: any) => ({ envio: txt(x?.envio, 40), pedido: txt(x?.pedido, 30) })).filter((x: any) => x.envio || x.pedido);
    // 28/12: pedidos do relatório que NÃO estão a enviar (cancelado / enviado / outro): prova para a baixa pela plataforma
    const vis = (Array.isArray(b.vistos) ? b.vistos : []).slice(0, 20000).map((x: any) => ({ pedido: txt(x?.pedido, 30), cat: ['cancelado', 'enviado', 'outro'].includes(String(x?.cat)) ? String(x.cat) : 'outro' })).filter((x: any) => x.pedido);
    const [c] = await tx`insert into operacoes.va_cargas (canal, loja, gerado_em, enviado_por, arquivo, itens, unidades, resumo, cancelados, vistos)
      values (${canal}, ${loja}, ${gerado}, ${eu.login}, ${txt(b.arquivo, 200)}, ${rows.length}, ${uni}, ${resumo ? tx.json(resumo) : null}, ${canc.length ? tx.json(canc) : null}, ${vis.length ? tx.json(vis) : null}) returning id`;
    if (rows.length) await tx`insert into operacoes.va_itens (carga_id, pedido, pacote, envio, venda_em, sku, qtd, forma, situacao, coleta_dia)
      select ${c.id}, x.pedido, x.pacote, x.envio, x.venda_em, x.sku, x.qtd, x.forma, x.situacao, x.coleta_dia
      from jsonb_to_recordset(${tx.json(rows)}::jsonb) as x(pedido text, pacote text, envio text, venda_em timestamptz, sku text, qtd numeric, forma text, situacao text, coleta_dia date)`;
    await tx`delete from operacoes.va_cargas where canal = ${canal} and loja = ${loja} and id <> ${c.id}`;
    return { carga_id: Number(c.id), itens: rows.length, unidades: uni, descartados: it.length - rows.length };
  });
  await auditar(eu.login, 'vendas_abertas.upload', `${canal}:${loja}`, null, { ...r, gerado_em: gerado, arquivo: txt(b.arquivo, 200) });
  return r;
}
// itens da última foto de cada loja, marcando o que o Seenc já separou (pedido do marketplace + SKU, sem abandono, últimos 60 dias)
async function itensAbertosVA(lojas: string[]) {
  return await sql`with it as (select c.loja, c.canal, i.pedido, i.pacote, i.venda_em, i.sku, i.qtd::float as qtd, i.forma, i.situacao, i.coleta_dia::text as coleta_dia
        from operacoes.va_itens i join operacoes.va_cargas c on c.id = i.carga_id where c.loja = any(${lojas}::text[])),
      sep as (select s.cnpj_id, s.pedido_mkt, upper(s.sku) as sku, max(coalesce(s.fim_em, s.feito_em)) as em from operacoes.seenc_acoes s
        where s.tipo = 'separacao' and s.cnpj_id = any(${lojas}::text[]) and s.dia >= current_date - 60 and nullif(s.motivo_abandono, '') is null
          and s.pedido_mkt in (select pedido from it union select pacote from it where pacote is not null) group by 1, 2, 3)
    -- 21/12: num pacote do ML (vários produtos), o Seenc guarda o pedido inteiro com o n.º de venda de UM dos itens. Então o item conta
    -- como separado se o Seenc separou o SKU dele em qualquer n.º do mesmo pacote (o dele, o do pacote ou o de outro item do pacote)
    select it.*, (select max(sp.em) from sep sp where sp.cnpj_id = it.loja and sp.sku = it.sku and (sp.pedido_mkt = it.pedido or sp.pedido_mkt = it.pacote
        or (it.pacote is not null and sp.pedido_mkt in (select i2.pedido from it i2 where i2.loja = it.loja and i2.pacote = it.pacote)))) as separado_em
    from it` as any[];
}
async function listarVendasAbertasVA(lojaQ: string | null) {
  const lojas = lojaQ && LOJAS_VA.includes(lojaQ.toUpperCase()) ? [lojaQ.toUpperCase()] : LOJAS_VA;
  const cargas = await sql`select id, canal, loja, gerado_em, enviado_em, enviado_por, arquivo, itens, unidades::float as unidades, resumo
    from operacoes.va_cargas where loja = any(${lojas}::text[]) order by loja, canal`;
  const itens = await itensAbertosVA(lojas);
  // saldo físico do Seenc (estoque atual de cada loja) dos SKUs vendidos: todas as lojas (para sugerir transferência) e, na Digos, quanto está na área
  // faltas físicas lançadas à mão (o Seenc diz que tem, a prateleira não): o SKU entra como sem estoque e ganha sugestões
  const faltas = await sql`select id, canal, loja, pedido, sku, qtd::float as qtd, obs, por, em, troca_sku, troca_end from operacoes.va_faltas where removido_em is null and loja = any(${lojas}::text[]) order by id` as any[];
  const skus = [...new Set([...itens.map((i) => i.sku), ...faltas.map((f) => f.sku)])];
  const est = skus.length ? await sql`select e.cnpj_id as loja, e.sku, e.path_endereco as pos, sum(e.estq_fisico)::float as q from operacoes.rs_estoque e
      where e.sku = any(${skus}::text[]) and e.sync_id in (select max(id) from operacoes.rs_sync where status = 'ok' group by cnpj_id) group by 1, 2, 3` as any[] : [];
  const sync = await sql`select distinct on (cnpj_id) cnpj_id as loja, coalesce(fim, inicio) as em from operacoes.rs_sync where status = 'ok' order by cnpj_id, id desc`;
  const cfgs = await sql`select cnpj_id, areas from operacoes.rs_config`;
  const areas = new Map((cfgs as any[]).map((c) => [c.cnpj_id, (c.areas || []) as string[]]));
  const estoque: Record<string, Record<string, { fisico: number; area: number }>> = {};
  for (const e of est) { const z = ((estoque[e.sku] ||= {})[e.loja] ||= { fisico: 0, area: 0 }); z.fisico += e.q; if (naAreaRS(e.pos, areas.get(e.loja) || [])) z.area += e.q; }
  // separações: a última carga do robô (ou arquivo) de cada loja
  const sepC = await sql`select distinct on (cnpj_id) cnpj_id as loja, coalesce(concluido_em, criado_em) as em from operacoes.seenc_cargas
    where tipo = 'separacao' and status = 'ok' and cnpj_id = any(${lojas}::text[]) order by cnpj_id, coalesce(concluido_em, criado_em) desc`;
  const just = skus.length ? await sql`select loja, sku, texto, por, em from operacoes.va_justificativas where sku = any(${skus}::text[]) and loja = any(${lojas}::text[])` : [];
  // sem estoque em nenhuma loja → sugestões de troca
  const zerados = [...new Set([...skus.filter((k) => !Object.values(estoque[k] || {}).some((v) => v.fisico > 0)), ...faltas.map((f) => f.sku)])];
  return { lojas, cargas, itens, estoque, estoque_em: Object.fromEntries((sync as any[]).map((s) => [s.loja, s.em])),
    separacoes_em: Object.fromEntries((sepC as any[]).map((s) => [s.loja, s.em])), justificativas: just, sugestoes: await sugestoesVA(zerados), fechadas_seenc: await fecharPeloSeencVA(lojas), tratativas: await tratativasVA(lojas), faltas, conferidos_cx: await conferidosCX(lojas),
    zerar: await sql`select loja, sku, omie_por, omie_em, mkt_por, mkt_em, seenc_por, seenc_em from operacoes.va_zerar where loja = any(${lojas}::text[])
      and (sku = any(${skus}::text[]) or sku in (select sku from operacoes.va_tratativas where status <> 'concluido' or concluido_em > now() - interval '15 days'))`,
    janela_carteira: JANELA_CARTEIRA_VA, hoje: hojeBRT() };
}
// ---- sugestões de troca para o que não tem estoque em nenhuma loja (18/12, regra do Douglas):
// mesmo modelo (SKU pai do cadastro); numeração igual (outra cor) ou 1 número acima (qualquer cor); com saldo físico em alguma loja.
// Ordem: mesma cor 1 nº acima → cor da mesma família (mesmo nº, depois +1) → família vizinha → as outras cores. A família é uma aproximação pelo nome da cor.
const FAMILIAS_COR_VA: [string, RegExp][] = [
  ['preto', /preto|black|negro|onix|ônix/], ['cinza', /cinza|grafite|chumbo|prata|silver|gray|grey|fume/],
  ['branco', /branco|white|off|gelo|perola|pérola|marfim/], ['bege', /bege|nude|areia|creme|natural|palha|amendoa|amêndoa|blush|camel/],
  ['marrom', /marrom|avela|avelã|castanha|chocolate|cafe|café|castanho|caramelo|conhaque|whisky|tabaco|cacau|mel|cognac|brown|terra|havana|ferrugem/],
  ['vermelho', /vermelho|vinho|bordo|bordô|marsala|cereja|red/], ['rosa', /rosa|pink|lilas|lilás|nude rosa|salmao|salmão/],
  ['azul', /azul|marinho|navy|jeans|blue|indigo/], ['verde', /verde|militar|oliva|musgo|green/], ['amarelo', /amarelo|mostarda|laranja|yellow|orange/],
  ['metal', /ouro|dourado|gold|bronze|cobre|rose gold|metal/] ];
const VIZINHAS_VA: Record<string, string[]> = { preto: ['cinza'], cinza: ['preto', 'branco'], branco: ['bege', 'cinza'], bege: ['branco', 'marrom'], marrom: ['bege', 'vermelho'],
  vermelho: ['marrom', 'rosa'], rosa: ['vermelho', 'bege'], azul: ['cinza'], verde: ['marrom'], amarelo: ['bege'], metal: ['bege'] };
const familiaCorVA = (cor: unknown) => { const c = semAcentoIS(cor); for (const [f, rx] of FAMILIAS_COR_VA) if (rx.test(c) || rx.test(String(cor || '').toLowerCase())) return f; return null; };
const numTamVA = (t: unknown) => { const m = String(t ?? '').match(/\d+(?:[.,]\d+)?/); return m ? Number(m[0].replace(',', '.')) : null; };
async function sugestoesVA(skus: string[]) {
  if (!skus.length) return {};
  const meta = await sql`select distinct on (sku) sku, sku_pai, cor, tamanho from operacoes.cad_produtos where sku = any(${skus}::text[]) and sku_pai is not null order by sku, ativo desc nulls last`;
  const pais = [...new Set((meta as any[]).map((m) => m.sku_pai))]; if (!pais.length) return {};
  // por endereço: a sugestão já diz onde buscar (Bloco 4 = área de separação da Digos primeiro, depois o endereço com mais saldo)
  const cand = await sql`select c.sku, c.sku_pai, c.cor, c.tamanho, e.loja, e.pos, e.q from (select distinct on (sku) sku, sku_pai, cor, tamanho from operacoes.cad_produtos
        where sku_pai = any(${pais}::text[]) order by sku, ativo desc nulls last) c
      join (select cnpj_id as loja, sku, path_endereco as pos, sum(estq_fisico)::float as q from operacoes.rs_estoque
        where sync_id in (select max(id) from operacoes.rs_sync where status = 'ok' group by cnpj_id) group by 1, 2, 3 having sum(estq_fisico) > 0) e on e.sku = c.sku` as any[];
  const porPai = new Map<string, Map<string, any>>();
  for (const c of cand) { const m = porPai.get(c.sku_pai) || porPai.set(c.sku_pai, new Map()).get(c.sku_pai)!;
    const x = m.get(c.sku) || m.set(c.sku, { sku: c.sku, cor: c.cor, tamanho: c.tamanho, n: numTamVA(c.tamanho), estoque: {} as Record<string, number>, enderecos: [] as any[] }).get(c.sku);
    x.estoque[c.loja] = (x.estoque[c.loja] || 0) + c.q; x.enderecos.push({ loja: c.loja, pos: c.pos, q: c.q, bl4: /(^|-)BL4(-|$)/.test(c.pos) }); }
  const R: Record<string, any> = {};
  for (const m of meta as any[]) {
    const n = numTamVA(m.tamanho) ?? numTamVA(String(m.sku).split('-').pop()), fam = familiaCorVA(m.cor), cor = semAcentoIS(m.cor);
    if (n == null) { R[m.sku] = { pai: m.sku_pai, cor: m.cor, tamanho: m.tamanho, opcoes: [] }; continue; }
    const ops = [...(porPai.get(m.sku_pai)?.values() || [])].filter((c) => c.sku !== m.sku && c.n != null && (c.n === n + 1 || (c.n === n && semAcentoIS(c.cor) !== cor)))
      .map((c) => { const mesma = semAcentoIS(c.cor) === cor, f = familiaCorVA(c.cor);
        const prox = mesma ? 'mesma' : fam && f === fam ? 'familia' : fam && f && VIZINHAS_VA[fam]?.includes(f) ? 'vizinha' : 'diferente';
        const ord = (mesma ? 0 : prox === 'familia' ? 1 : prox === 'vizinha' ? 3 : 5) + (c.n === n || mesma ? 0 : 1);
        const enderecos = [...c.enderecos].sort((a: any, b: any) => (b.bl4 ? 1 : 0) - (a.bl4 ? 1 : 0) || b.q - a.q).slice(0, 4);   // a ordem final (conferido) é feita depois
        return { sku: c.sku, cor: c.cor, tamanho: c.tamanho, acima: c.n > n, prox, estoque: c.estoque, enderecos, total: Object.values(c.estoque as Record<string, number>).reduce((t, q) => t + q, 0), ord }; })
      .sort((a, b) => a.ord - b.ord || b.total - a.total).slice(0, 16).map(({ ord, ...x }) => x);   // a tela filtra (nº acima liga/desliga) e mostra até 8
    // 21/12: todas as variações do mesmo modelo com saldo (qualquer cor e número), para o Comercial escolher numa lista em vez de digitar
    const variantes = [...(porPai.get(m.sku_pai)?.values() || [])].filter((c) => c.sku !== m.sku)
      .map((c) => { const f = familiaCorVA(c.cor), mesma = semAcentoIS(c.cor) === cor;
        return { sku: c.sku, cor: c.cor, tamanho: c.tamanho, n: c.n, prox: mesma ? 'mesma' : fam && f === fam ? 'familia' : fam && f && VIZINHAS_VA[fam]?.includes(f) ? 'vizinha' : 'diferente',
          estoque: c.estoque, enderecos: [...c.enderecos].sort((a: any, b: any) => (b.bl4 ? 1 : 0) - (a.bl4 ? 1 : 0) || b.q - a.q).slice(0, 4),
          total: Object.values(c.estoque as Record<string, number>).reduce((t, q) => t + q, 0) }; })
      .sort((a, b) => Math.abs((a.n ?? 99) - n) - Math.abs((b.n ?? 99) - n) || (a.n ?? 0) - (b.n ?? 0) || String(a.cor).localeCompare(String(b.cor))).slice(0, 60);
    R[m.sku] = { pai: m.sku_pai, cor: m.cor, tamanho: m.tamanho, n, opcoes: ops, variantes };
  }
  // conferência física de cada endereço sugerido (quem foi ver e se o par estava lá); "não achou" vai para o fim da lista
  const sk = [...new Set(Object.values(R).flatMap((r: any) => [...r.opcoes, ...(r.variantes || [])].map((o: any) => o.sku)))];
  const CF = sk.length ? await sql`select loja, pos, sku, existe, por, em from operacoes.va_conferencias where sku = any(${sk}::text[]) and em > now() - interval '30 days'` as any[] : [];
  const cf = new Map(CF.map((c) => [`${c.loja}|${c.pos}|${c.sku}`, { existe: c.existe, por: c.por, em: c.em }]));
  for (const r of Object.values(R) as any[]) for (const o of [...r.opcoes, ...(r.variantes || [])]) {
    for (const e of o.enderecos) e.conf = cf.get(`${e.loja}|${e.pos}|${o.sku}`) || null;
    o.enderecos.sort((a: any, b: any) => (a.conf?.existe === false ? 1 : 0) - (b.conf?.existe === false ? 1 : 0) || (b.conf?.existe ? 1 : 0) - (a.conf?.existe ? 1 : 0) || (b.bl4 ? 1 : 0) - (a.bl4 ? 1 : 0) || b.q - a.q);
  }
  return R;
}
// ---- tratativas dos pedidos sem estoque (18/12): o Comercial decide, a Logística separa e dá o OK (quadro como o das Transferências)
// 21/12: o Seenc fecha sozinho o que já aconteceu lá (a Logística não precisa marcar):
//  · Trocar → separado: existe separação (sem abandono) do pedido (n.º da venda, do pacote ou de outro item do pacote) e o pedido não está
//    cancelado no Seenc. Se o SKU separado foi o da troca (ou outro), resultado 'trocado'; se foi o próprio SKU original, o par existia:
//    resultado 'achado' (aconteceu em 21/12 na D'Rosa: separado às 9h32, antes da decisão das 12h13).
//  · Cancelado: o status do pedido no Seenc (status_pedido das ações) está "Cancelado" — encerra em qualquer etapa depois da validação
//    (o cancelamento vem antes: um pedido cancelado não fecha como separado).
// O nome de quem separou não é gravado: fica "Seenc".
async function fecharPeloSeencVA(lojas: string[]) {
  const can = await sql`with c as (
      select distinct t.id from operacoes.va_tratativas t
      join operacoes.seenc_acoes s on s.tipo = 'separacao' and s.cnpj_id = t.loja and s.status_pedido ~* 'cancel'
        and (s.pedido_mkt = t.pedido or s.pedido_mkt = t.pacote)
        and s.dia >= current_date - 30 and s.dia >= (coalesce(t.decidido_em, t.criado_em) at time zone 'America/Sao_Paulo')::date - 7
      where t.status in ('aguardando', 'cancelar', 'separar') and t.loja = any(${lojas}::text[]))   -- pedido cancelado no Seenc: encerra em qualquer etapa já decidida/validada
    update operacoes.va_tratativas t set status = 'concluido', resultado = 'cancelado', concluido_por = 'Seenc', concluido_em = now(), atualizado_em = now()
    from c where t.id = c.id returning t.id` as any[];
  const sep = await sql`with m as (
      select t.id, min(coalesce(s.fim_em, s.feito_em)) as em, bool_or(upper(s.sku) <> upper(t.sku)) as outro_sku
      from operacoes.va_tratativas t
      join operacoes.seenc_acoes s on s.tipo = 'separacao' and s.cnpj_id = t.loja and nullif(s.motivo_abandono, '') is null and s.dia >= current_date - 30
        and s.dia >= (coalesce(t.decidido_em, t.criado_em) at time zone 'America/Sao_Paulo')::date - 7
        and coalesce(s.status_pedido, '') !~* 'cancel'
        and (s.pedido_mkt = t.pedido or s.pedido_mkt = t.pacote
             or (t.pacote is not null and s.pedido_mkt in (select i.pedido from operacoes.va_itens i where i.pacote = t.pacote)))
      where t.status = 'separar' and t.loja = any(${lojas}::text[])
      group by t.id)
    update operacoes.va_tratativas t set status = 'concluido', resultado = case when m.outro_sku then 'trocado' else 'achado' end,
      separado_por = 'Seenc', separado_em = m.em, concluido_por = 'Seenc', concluido_em = greatest(m.em, coalesce(t.decidido_em, m.em)), atualizado_em = now(),
      obs = case when m.outro_sku then t.obs else concat_ws(' · ', t.obs, 'Seenc separou o SKU original (o par existia)') end
    from m where t.id = m.id returning t.id` as any[];
  // 28/12 (Douglas): baixa pela PLATAFORMA. Trocas às vezes só têm baixa no marketplace (não passam pela separação do Seenc).
  // O pedido sumiu do último relatório "a enviar" da loja/canal, gerado DEPOIS da decisão → foi enviado (Separar) ou cancelado (Cancelar).
  // Grava plataforma_em em tudo que já foi decidido (inclusive o que foi concluído à mão: vira a tag "validado no relatório da plataforma").
  // Proteções: o relatório tem itens; a coleta do pedido já chegou na data do relatório (se subirem só o relatório de hoje, os
  // pedidos de coleta futura não somem por engano).
  // 28/12 (erro achado pelo Douglas): no ML, sumir do relatório não basta — um Excel baixado com filtro ("Prontas para enviar") ou uma
  // situação que o leitor não reconhecia (troca do ML) fechava tratativa à toa. No ML agora precisa de PROVA:
  //  · Cancelar: o pedido aparece como cancelado no relatório (lista de cancelados/vistos);
  //  · Separar/trocado: aparece como enviado, OU sumiu de um relatório completo (que traz cancelados) e não aparece com outra situação.
  // Shopee, Shein e TikTok seguem a regra do sumiço (os relatórios delas só trazem o a enviar).
  const plat = await sql`with ult as (select distinct on (loja, canal) id, loja, canal, coalesce(gerado_em, enviado_em) as em, itens,
          coalesce(cancelados, '[]'::jsonb) as canc, coalesce(vistos, '[]'::jsonb) as vis
        from operacoes.va_cargas where loja = any(${lojas}::text[]) order by loja, canal, id desc),
      c0 as (select t.*, u.em, u.canc, u.vis, u.canal as ucanal,
          exists (select 1 from operacoes.va_itens i where i.carga_id = u.id and (i.pedido in (t.pedido, t.pacote) or i.pacote in (t.pedido, t.pacote))) as no_rel,
          exists (select 1 from jsonb_array_elements(u.canc) x where x->>'pedido' in (t.pedido, t.pacote))
            or exists (select 1 from jsonb_array_elements(u.vis) x where x->>'pedido' in (t.pedido, t.pacote) and x->>'cat' = 'cancelado') as viu_canc,
          exists (select 1 from jsonb_array_elements(u.vis) x where x->>'pedido' in (t.pedido, t.pacote) and x->>'cat' = 'enviado') as viu_env,
          exists (select 1 from jsonb_array_elements(u.vis) x where x->>'pedido' in (t.pedido, t.pacote)) as viu
        from operacoes.va_tratativas t join ult u on u.loja = t.loja and u.canal = t.canal and u.itens > 0
        where t.plataforma_em is null
          and (t.status in ('cancelar', 'separar') or (t.status = 'concluido' and t.concluido_em > now() - interval '15 days'))
          and u.em > coalesce(t.decidido_em, t.validado_em, t.criado_em)
          and (t.coleta_dia is null or t.coleta_dia <= (u.em at time zone 'America/Sao_Paulo')::date)),
      m as (select id, em from c0 where not no_rel and (
          ucanal <> 'meli'
          or ((status = 'cancelar' or resultado = 'cancelado') and viu_canc)
          or ((status = 'separar' or resultado in ('trocado', 'achado')) and (viu_env or (not viu and jsonb_array_length(canc) > 0 and jsonb_array_length(vis) > 0)))))   -- vistos vazio = relatório subido pela versão antiga: sem prova
    update operacoes.va_tratativas t set plataforma_em = m.em, atualizado_em = now(),
      status = 'concluido',
      resultado = case when t.status = 'concluido' then t.resultado when t.status = 'cancelar' then 'cancelado' when t.sku_troca is null then 'achado' else 'trocado' end,
      separado_por = case when t.status = 'separar' then 'Plataforma' else t.separado_por end,
      separado_em = case when t.status = 'separar' then m.em else t.separado_em end,
      concluido_por = case when t.status = 'concluido' then t.concluido_por else 'Plataforma' end,
      concluido_em = case when t.status = 'concluido' then t.concluido_em else greatest(m.em, coalesce(t.decidido_em, t.validado_em, m.em)) end
    from m where t.id = m.id returning t.id, (t.concluido_por = 'Plataforma') as fechou` as any[];
  return sep.length + can.length + plat.filter((x: any) => x.fechou).length;
}
async function tratativasVA(lojas: string[]) {
  return await sql`select id, canal, loja, pedido, sku, pacote, qtd::float as qtd, forma, coleta_dia::text as coleta_dia, status, zerar, resultado, sku_troca, endereco, obs, validado_por, validado_em, plataforma_em,
      decidido_por, decidido_em, separado_por, separado_em, concluido_por, concluido_em, devolvido_por, devolvido_em, motivo_devolucao, atualizado_em
    from operacoes.va_tratativas where loja = any(${lojas}::text[]) and (status <> 'concluido' or concluido_em > now() - interval '15 days') order by id` as any[];
}
async function tratativaVA(eu: Usuario, b: any) {
  const acao = String(b.acao || ''), canal = String(b.canal || 'meli'), loja = String(b.loja || '').toUpperCase();
  const pedido = String(b.pedido || '').trim().slice(0, 30), sku = String(b.sku || '').trim().toUpperCase().slice(0, 80);
  if (!LOJAS_VA.includes(loja) || !CANAIS_VA.includes(canal) || !pedido || !sku) throw new Erro(400, 'Pedido inválido');
  const com = pode(eu, 'vendas_trat', 'editar'), aprova = pode(eu, 'vendas_trat', 'gerir'), log = pode(eu, 'vendas_abertas', 'editar');
  const txt = (v: unknown, n: number) => { const x = String(v ?? '').trim(); return x ? x.slice(0, n) : null; };
  return await sql.begin(async (tx: any) => {
    const [a] = await tx`select * from operacoes.va_tratativas where canal = ${canal} and loja = ${loja} and pedido = ${pedido} and sku = ${sku} for update`;
    let st = a?.status || 'validar';   // 21/12: sem registro = a Logística ainda não validou a falta na prateleira
    // 23/12: sem registro, mas a Logística conferiu na prateleira um par de troca do mesmo modelo (✓ está lá) → já está com o Comercial
    // (a tela mostra o cartão em "Aguardando o Comercial"; antes o servidor recusava com "agora: validar")
    // 30/12 (Douglas): removido o atalho de 23/12 (par de troca já conferido → direto para o Comercial). Todo pedido novo passa pela
    // validação da Logística na prateleira, mesmo que outro pedido do mesmo SKU já tenha sido conferido.
    const exige = (ok: boolean, msg: string) => { if (!ok) throw new Erro(403, msg); };
    const etapa = (...v: string[]) => { if (!v.includes(st)) throw new Erro(409, `Este pedido já mudou de etapa (agora: ${st}). Recarregue a tela.`); };
    let r: any;
    // 21/12: zerar OMIE/marketplace não trava mais o cancelamento nem a separação: é marcado no mesmo cartão e o quadro só dá o pedido
    // como concluído quando as duas coisas estiverem feitas
    const foto = { pacote: txt(b.pacote, 30), qtd: Number(b.qtd) || null, forma: ['coleta', 'flex'].includes(String(b.forma)) ? String(b.forma) : null, coleta: /^\d{4}-\d{2}-\d{2}$/.test(String(b.coleta_dia || '')) ? String(b.coleta_dia) : null };
    if (acao === 'confirmar' || acao === 'achou') {
      // 1ª etapa (21/12): a Logística confere a prateleira. Confirmou a falta → fila do Comercial.
      // 28/12 (Douglas): achou o par NÃO encerra: vai para "Separar · Logística" (sem SKU de troca) até transferir, se for o caso, e separar no Seenc.
      // Fecha no "✓ Separado" ou sozinho quando o Seenc separar o SKU original (resultado 'achado').
      exige(log, 'Só a Logística (Vendas a enviar · editar) valida a falta');
      if (acao === 'achou') etapa('validar', 'aguardando'); else etapa('validar');   // 28/12: a Logística pode achar o par mesmo com o pedido já no Comercial
      const novo = acao === 'confirmar' ? 'aguardando' : 'separar';
      [r] = a ? await tx`update operacoes.va_tratativas set status = ${novo}, resultado = null, zerar = case when ${acao} = 'achou' then false else zerar end, sku_troca = case when ${acao} = 'achou' then null else sku_troca end,
            obs = coalesce(${txt(b.obs, 500)}, obs), validado_por = ${eu.login}, validado_em = now(), concluido_por = null, concluido_em = null, atualizado_em = now() where id = ${a.id} returning *`
        : await tx`insert into operacoes.va_tratativas (canal, loja, pedido, sku, pacote, qtd, forma, coleta_dia, status, obs, validado_por, validado_em)
            values (${canal}, ${loja}, ${pedido}, ${sku}, ${foto.pacote}, ${foto.qtd}, ${foto.forma}, ${foto.coleta}, ${novo}, ${txt(b.obs, 500)}, ${eu.login}, now()) returning *`;
    } else if (acao === 'cancelar' || acao === 'trocar') {
      exige(aprova, 'Só quem aprova trocas e cancelamentos decide (Vendas sem estoque · gerir)'); etapa('aguardando');
      const troca = acao === 'trocar' ? txt(b.sku_troca, 80)?.toUpperCase() : null; if (acao === 'trocar' && !troca) throw new Erro(400, 'Escolha a opção de troca');
      const novo = acao === 'cancelar' ? 'cancelar' : 'separar', zerar = b.zerar === true;
      [r] = a ? await tx`update operacoes.va_tratativas set status = ${novo}, zerar = ${zerar}, resultado = null, sku_troca = ${troca}, endereco = ${txt(b.endereco, 120)}, obs = ${txt(b.obs, 500)},
            decidido_por = ${eu.login}, decidido_em = now(), separado_por = null, separado_em = null, concluido_por = null, concluido_em = null, atualizado_em = now() where id = ${a.id} returning *`
        : await tx`insert into operacoes.va_tratativas (canal, loja, pedido, sku, pacote, qtd, forma, coleta_dia, status, zerar, sku_troca, endereco, obs, decidido_por, decidido_em)
            values (${canal}, ${loja}, ${pedido}, ${sku}, ${foto.pacote}, ${foto.qtd}, ${foto.forma}, ${foto.coleta}, ${novo}, ${zerar}, ${troca}, ${txt(b.endereco, 120)}, ${txt(b.obs, 500)}, ${eu.login}, now()) returning *`;
    } else if (acao === 'cancelado') {
      exige(com, 'Só o Comercial confirma o cancelamento'); etapa('cancelar');   // 21/12: não espera o zerar (vai junto no cartão)
      [r] = await tx`update operacoes.va_tratativas set status = 'concluido', resultado = 'cancelado', concluido_por = ${eu.login}, concluido_em = now(), atualizado_em = now() where id = ${a.id} returning *`;
    } else if (acao === 'separado') {
      exige(log, 'Só a Logística (Vendas a enviar · editar) dá o OK da separação'); etapa('separar');
      [r] = await tx`update operacoes.va_tratativas set status = 'concluido', resultado = case when sku_troca is null then 'achado' else 'trocado' end, separado_por = ${eu.login}, separado_em = now(), concluido_por = ${eu.login}, concluido_em = now(),
          endereco = coalesce(${txt(b.endereco, 120)}, endereco), atualizado_em = now() where id = ${a.id} returning *`;
    } else if (acao === 'devolver') {
      exige(log, 'Só a Logística devolve ao Comercial'); etapa('separar');
      const mot = txt(b.motivo, 300); if (!mot) throw new Erro(400, 'Diga o motivo (ex.: não achei o par no endereço)');
      [r] = await tx`update operacoes.va_tratativas set status = 'aguardando', devolvido_por = ${eu.login}, devolvido_em = now(), motivo_devolucao = ${mot}, atualizado_em = now() where id = ${a.id} returning *`;
    } else if (acao === 'reabrir') {
      // 28/12: par achado que foi para Concluído sem separar (antes do "Achei o par" ir para Separar): volta para Separar · Logística
      exige(log, 'Só a Logística reabre'); etapa('concluido'); if (a.resultado !== 'achado') throw new Erro(409, 'Só dá para reabrir um par achado');
      [r] = await tx`update operacoes.va_tratativas set status = 'separar', resultado = null, sku_troca = null, zerar = false, separado_por = null, separado_em = null, plataforma_em = null,
          concluido_por = null, concluido_em = null, atualizado_em = now() where id = ${a.id} returning *`;
    } else if (acao === 'voltar') {
      exige(com, 'Só o Comercial volta a decisão'); etapa('cancelar', 'separar');
      [r] = await tx`update operacoes.va_tratativas set status = 'aguardando', atualizado_em = now() where id = ${a.id} returning *`;
    } else throw new Erro(400, 'Ação inválida');
    await auditar(eu.login, `vendas_abertas.tratativa.${acao}`, `${canal}:${loja}:${pedido}:${sku}`, a ? { status: a.status, sku_troca: a.sku_troca } : null, { status: r.status, resultado: r.resultado, sku_troca: r.sku_troca }, tx);
    return { ok: true, tratativa: { ...r, id: Number(r.id), qtd: r.qtd == null ? null : Number(r.qtd) } };
  });
}
// Busca de SKU pelo começo do código (lançar falta física): variações cadastradas da loja com o saldo físico atual no Seenc.
async function skusVA(loja0: string | null, q0: string | null) {
  const loja = String(loja0 || '').toUpperCase(), q = String(q0 || '').trim().toUpperCase().replace(/[%_\\]/g, '');
  if (!LOJAS_VA.includes(loja)) throw new Erro(400, 'Loja inválida');
  if (q.length < 4) return { skus: [] };
  const skus = await sql`select p.sku, max(p.nome) as nome, max(p.cor) as cor, max(p.tamanho) as tamanho, max(p.sku_pai) as sku_pai,
      coalesce((select sum(e.estq_fisico) from operacoes.rs_estoque e where e.sku = p.sku and e.cnpj_id = ${loja}
        and e.sync_id = (select max(id) from operacoes.rs_sync where status = 'ok' and cnpj_id = ${loja})), 0)::float as saldo
    from operacoes.cad_produtos p where p.cnpj_id = ${loja} and upper(p.sku) like ${q + '%'} group by p.sku order by p.sku limit 200`;
  return { skus, mais: skus.length >= 200 };
}
async function faltaVA(eu: Usuario, b: any) {
  if (b.remover) {   // 23/12: cancelar o lançamento também tira a tratativa que ele abriu, se o Comercial ainda não decidiu
    const [f] = await sql`select id, canal, loja, sku, pedido from operacoes.va_faltas where id = ${Number(b.id) || 0} and removido_em is null`;
    if (!f) throw new Erro(404, 'Falta não encontrada (já removida?)');
    const [t] = await sql`select status, decidido_em from operacoes.va_tratativas where canal = ${f.canal} and loja = ${f.loja} and pedido = ${f.pedido} and sku = ${f.sku}`;
    if (t && (t.status !== 'aguardando' || t.decidido_em)) throw new Erro(409, 'O Comercial já decidiu este pedido: volte a etapa no quadro antes de cancelar o lançamento.');
    await sql.begin(async (tx: any) => {
      await tx`update operacoes.va_faltas set removido_por = ${eu.login}, removido_em = now() where id = ${f.id}`;
      if (t) await tx`delete from operacoes.va_tratativas where canal = ${f.canal} and loja = ${f.loja} and pedido = ${f.pedido} and sku = ${f.sku} and status = 'aguardando' and decidido_em is null`;
    });
    await auditar(eu.login, 'vendas_abertas.falta.remover', `${f.loja}:${f.pedido}:${f.sku}`, null, null); return { ok: true };
  }
  const canal = String(b.canal || 'meli'), loja = canal === 'meli' ? String(b.loja || '').toUpperCase() : 'DIGOS';
  const pedido = String(b.pedido || '').trim().slice(0, 30), sku = String(b.sku || '').trim().toUpperCase().slice(0, 80), qtd = Number(b.qtd) || 1;
  if (!CANAIS_VA.includes(canal) || !LOJAS_VA.includes(loja)) throw new Erro(400, 'Plataforma ou loja inválida');
  if (!pedido || !sku || qtd <= 0 || qtd > 999) throw new Erro(400, 'Informe o n.º do pedido, o SKU e a quantidade');
  const trS = String(b.troca_sku || '').trim().toUpperCase().slice(0, 80) || null, trE = trS ? String(b.troca_end || '').trim().slice(0, 120) || null : null;
  if (trS === sku) throw new Erro(400, 'A troca sugerida é o próprio SKU que faltou');
  const [r] = await sql`insert into operacoes.va_faltas (canal, loja, pedido, sku, qtd, obs, por, troca_sku, troca_end) values (${canal}, ${loja}, ${pedido}, ${sku}, ${qtd}, ${String(b.obs || '').trim().slice(0, 300) || null}, ${eu.login}, ${trS}, ${trE})
    on conflict (canal, loja, pedido, sku) where removido_em is null do update set qtd = excluded.qtd, obs = excluded.obs, por = excluded.por, em = now(), troca_sku = excluded.troca_sku, troca_end = excluded.troca_end
    returning id, canal, loja, pedido, sku, qtd::float as qtd, obs, por, em, troca_sku, troca_end`;
  await sql`insert into operacoes.va_tratativas (canal, loja, pedido, sku, qtd, status, obs, validado_por, validado_em)
    values (${canal}, ${loja}, ${pedido}, ${sku}, ${qtd}, 'aguardando', ${'Falta física lançada' + (r.obs ? `: ${r.obs}` : '')}, ${eu.login}, now())
    on conflict (canal, loja, pedido, sku) do nothing`;
  await auditar(eu.login, 'vendas_abertas.falta', `${loja}:${pedido}:${sku}`, null, { qtd, obs: r.obs });
  return { ok: true, falta: r };
}
// 22/12: aba "Zerar estoque" — todo o histórico de SKUs que precisam de ajuste nos sistemas, um por loja+SKU:
// tratativas em que o Comercial marcou zerar (menos "par encontrado") + faltas físicas lançadas à mão (essas também no Seenc).
async function listaZerarVA(lojaQ: string | null) {
  const lojas = !lojaQ || lojaQ === 'todas' ? LOJAS_VA : LOJAS_VA.filter((l) => l === String(lojaQ).toUpperCase());
  const L = await sql`with base as (
      select t.loja, upper(t.sku) as sku, t.canal, t.pedido, coalesce(t.decidido_em, t.validado_em, t.criado_em) as em, false as manual
        from operacoes.va_tratativas t where t.zerar and coalesce(t.resultado, '') <> 'achado' and t.loja = any(${lojas}::text[])
      union all
      select f.loja, upper(f.sku), f.canal, f.pedido, f.em, true from operacoes.va_faltas f
        where f.removido_em is null and f.loja = any(${lojas}::text[])
          and not exists (select 1 from operacoes.va_tratativas t where t.canal = f.canal and t.loja = f.loja and t.pedido = f.pedido and t.sku = f.sku and (t.resultado = 'achado' or (t.status = 'separar' and t.sku_troca is null))))
    select b.loja, b.sku, array_agg(distinct b.pedido) as pedidos, array_agg(distinct b.canal) as canais, bool_or(b.manual) as manual, min(b.em) as desde,
      (select max(p.nome) from operacoes.cad_produtos p where p.cnpj_id = b.loja and p.sku = b.sku) as nome,
      z.omie_em, z.omie_por, z.mkt_em, z.mkt_por, z.seenc_em, z.seenc_por
    from base b left join operacoes.va_zerar z on z.loja = b.loja and z.sku = b.sku
    group by b.loja, b.sku, z.omie_em, z.omie_por, z.mkt_em, z.mkt_por, z.seenc_em, z.seenc_por order by min(b.em) desc limit 3000`;
  return { itens: L };
}
async function zerarVA(eu: Usuario, b: any) {
  const loja = String(b.loja || '').toUpperCase(), sku = String(b.sku || '').trim().toUpperCase().slice(0, 80), sis = String(b.sistema || '');
  if (!LOJAS_VA.includes(loja) || !sku || !['omie', 'mkt', 'seenc'].includes(sis)) throw new Erro(400, 'Loja, SKU ou sistema inválido');
  const feito = b.feito !== false, por = feito ? eu.login : null;
  // 22/12: Seenc (falta física lançada à mão: o Seenc mostra saldo que não existe)
  const [r] = sis === 'seenc'
    ? await sql`insert into operacoes.va_zerar (loja, sku, seenc_por, seenc_em) values (${loja}, ${sku}, ${por}, ${feito ? sql`now()` : null})
        on conflict (loja, sku) do update set seenc_por = excluded.seenc_por, seenc_em = excluded.seenc_em returning *`
    : sis === 'omie'
    ? await sql`insert into operacoes.va_zerar (loja, sku, omie_por, omie_em) values (${loja}, ${sku}, ${por}, ${feito ? sql`now()` : null})
        on conflict (loja, sku) do update set omie_por = excluded.omie_por, omie_em = excluded.omie_em returning *`
    : await sql`insert into operacoes.va_zerar (loja, sku, mkt_por, mkt_em) values (${loja}, ${sku}, ${por}, ${feito ? sql`now()` : null})
        on conflict (loja, sku) do update set mkt_por = excluded.mkt_por, mkt_em = excluded.mkt_em returning *`;
  await auditar(eu.login, `vendas_abertas.zerar.${sis}`, `${loja}:${sku}`, null, { feito });
  return { ok: true, zerar: r };
}
async function conferirVA(eu: Usuario, b: any) {
  const loja = String(b.loja || '').toUpperCase(), pos = String(b.pos || '').trim().toUpperCase().slice(0, 80), sku = String(b.sku || '').trim().toUpperCase().slice(0, 80);
  if (!LOJAS_VA.includes(loja) || !pos || !sku) throw new Erro(400, 'Loja, endereço ou SKU inválido');
  if (b.existe === null || b.existe === undefined) { await sql`delete from operacoes.va_conferencias where loja = ${loja} and pos = ${pos} and sku = ${sku}`; return { ok: true, conf: null }; }
  const existe = !!b.existe;
  const [r] = await sql`insert into operacoes.va_conferencias (loja, pos, sku, existe, por) values (${loja}, ${pos}, ${sku}, ${existe}, ${eu.login})
    on conflict (loja, pos, sku) do update set existe = excluded.existe, por = excluded.por, em = now() returning existe, por, em`;
  await auditar(eu.login, 'vendas_abertas.conferir', `${loja}:${pos}:${sku}`, null, { existe });
  return { ok: true, conf: r };
}
async function justificarVA(eu: Usuario, b: any) {
  const loja = String(b.loja || '').toUpperCase(), sku = String(b.sku || '').trim().toUpperCase().slice(0, 80), texto = String(b.texto ?? '').trim().slice(0, 500);
  if (!LOJAS_VA.includes(loja) || !sku) throw new Erro(400, 'Loja ou SKU inválido');
  if (!texto) { await sql`delete from operacoes.va_justificativas where loja = ${loja} and sku = ${sku}`; return { ok: true, texto: null }; }
  const [r] = await sql`insert into operacoes.va_justificativas (loja, sku, texto, por) values (${loja}, ${sku}, ${texto}, ${eu.login})
    on conflict (loja, sku) do update set texto = excluded.texto, por = excluded.por, em = now() returning texto, por, em`;
  await auditar(eu.login, 'vendas_abertas.justificativa', `${loja}:${sku}`, null, { texto });
  return { ok: true, ...r };
}
// carteira do ressuprimento (só Digos): vendido no marketplace, ainda não separado no Seenc, com coleta até hoje + JANELA (ou sem data)
async function carteiraVA(loja: string, hoje: string) {
  const ate = addDias(hoje, JANELA_CARTEIRA_VA);
  const [c] = await sql`select max(gerado_em) as gerado_em, count(*)::int as cargas from operacoes.va_cargas where loja = ${loja}`;
  // 22/12: a tela mostra de onde vem (cada plataforma subida em Vendas a enviar) e o que ficou para depois da janela
  const CG = await sql`select canal, gerado_em, itens, unidades::float as unidades from operacoes.va_cargas where loja = ${loja} order by canal` as any[];
  // 23/12: pedido cancelado ou trocado no quadro não vai mais sair com este SKU: fora da carteira ("par encontrado" continua)
  const FT = new Set((await sql`select canal, pedido, sku from operacoes.va_tratativas where loja = ${loja} and status = 'concluido' and resultado in ('cancelado', 'trocado')` as any[]).map((x) => `${x.canal}|${x.pedido}|${x.sku}`));
  const T = (await itensAbertosVA([loja])).filter((i) => !i.separado_em && !FT.has(`${i.canal || 'meli'}|${i.pedido}|${i.sku}`));
  const I = T.filter((i) => !i.coleta_dia || i.coleta_dia <= ate), depois = T.filter((i) => i.coleta_dia && i.coleta_dia > ate);
  const porCanal: Record<string, number> = {}; for (const i of I) porCanal[i.canal || 'meli'] = (porCanal[i.canal || 'meli'] || 0) + i.qtd;
  const m = new Map<string, { sku: string; pares: number; produto: null; cor: null; tamanho: null }>();
  for (const i of I) { const x = m.get(i.sku) || { sku: i.sku, pares: 0, produto: null, cor: null, tamanho: null }; x.pares += i.qtd; m.set(i.sku, x); }
  return { linhas: [...m.values()], info: { fonte: 'mkt', pedidos: new Set(I.map((i) => i.pacote || i.pedido)).size, pares: I.reduce((t, i) => t + i.qtd, 0),
    ate, janela: JANELA_CARTEIRA_VA, gerado_em: c?.gerado_em || null, cargas: c?.cargas || 0,
    por_canal: porCanal, relatorios: CG.map((x) => ({ canal: x.canal, gerado_em: x.gerado_em, unidades: x.unidades })),
    depois: { pares: depois.reduce((t, i) => t + i.qtd, 0), pedidos: new Set(depois.map((i) => i.pacote || i.pedido)).size },
    sem_data: I.filter((i) => !i.coleta_dia).reduce((t, i) => t + i.qtd, 0) } };
}

// ================= Ressuprimento - Cross: curva A/B na área de ressuprimento de cada loja =================
// Estoque por endereço (Weesu stock/address, uma credencial por loja) + demanda dos pedidos (is_itens) →
// o que levar para a área (Digos: Bloco 4) e o que devolver aos outros blocos. Estoque de uma loja nunca atende outra.
const WEESU_ESTOQUE = '/partner/v1/reports/wms/variations/stock/address', LIMITE_RS = 100;   // a Weesu devolve no máximo 100 por página
const normEndRS = (s: unknown) => String(s ?? '').toUpperCase().replace(/\s+/g, '');
// endereço está na área? prefixo casado por segmento: "BL4" pega AR2-BL4-RUA1-P6-A1, mas não BL40
const escRegexRS = (s: string) => s.replace(/[.*+?^$()|[\]\\{}]/g, (c) => '\\' + c);
const naAreaRS = (path: string, areas: string[]) => areas.some((a) => { const p = normEndRS(a); return !!p && new RegExp('(^|[-/])' + escRegexRS(p) + '($|[-/])').test(path); });
async function gravarLinhasRS(syncId: number, loja: string, L: { cod_endereco?: unknown; path_endereco: unknown; armazem?: unknown; cod_variacao?: unknown; sku: unknown; gtin?: unknown; estq_fisico: unknown; produto?: unknown }[]) {
  const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : null; };
  const rows = L.map((r) => ({ sync_id: syncId, cnpj_id: loja, cod_endereco: num(r.cod_endereco), path_endereco: normEndRS(r.path_endereco).slice(0, 80),
      armazem: r.armazem ? String(r.armazem).slice(0, 40) : null, cod_variacao: num(r.cod_variacao), sku: String(r.sku ?? '').trim().toUpperCase().slice(0, 80),
      gtin: r.gtin ? String(r.gtin).slice(0, 30) : null, estq_fisico: Number(r.estq_fisico) || 0, produto: r.produto ? String(r.produto).slice(0, 200) : null }))
    .filter((r) => r.path_endereco && r.sku && r.estq_fisico > 0);   // só o que tem saldo
  for (let i = 0; i < rows.length; i += 1000)
    await sql`insert into operacoes.rs_estoque ${sql(rows.slice(i, i + 1000) as never, 'sync_id', 'cnpj_id', 'cod_endereco', 'path_endereco', 'armazem', 'cod_variacao', 'sku', 'gtin', 'estq_fisico', 'produto')}`;
  return rows.length;
}
// fechou uma atualização completa: ela passa a valer e as anteriores da loja são apagadas
// Vale sempre o retrato MAIS RECENTE (pelo início): se, enquanto a API buscava em etapas, alguém subiu o arquivo do Seenc,
// o arquivo é mais novo e a busca da API é descartada ao terminar.
async function concluirSyncRS(syncId: number, loja: string) {
  return await sql.begin(async (tx: any) => {
    const [este] = await tx`select inicio from operacoes.rs_sync where id = ${syncId}`;
    const [novo] = await tx`select id from operacoes.rs_sync where cnpj_id = ${loja} and id <> ${syncId} and status = 'ok' and inicio > ${este.inicio} limit 1`;
    if (novo) {
      await tx`update operacoes.rs_sync set status = 'descartada', fim = now(), atualizado_em = now(), erro = 'descartada: já havia um estoque mais recente (arquivo do Seenc)' where id = ${syncId}`;
      await tx`delete from operacoes.rs_estoque where sync_id = ${syncId}`;
      return false;
    }
    await tx`update operacoes.rs_sync set status = 'ok', fim = now(), atualizado_em = now(), erro = null where id = ${syncId}`;
    // as buscas com erro ficam guardadas (2 dias) para dar para ver o motivo mesmo depois de alguém subir o arquivo
    await tx`delete from operacoes.rs_sync where cnpj_id = ${loja} and id <> ${syncId} and status in ('ok', 'parcial', 'rodando', 'descartada')`;
    // foto de ABERTURA do dia por SKU × bloco: a primeira atualização completa do dia (a da madrugada) — é o bloco 4 como a separação
    // da manhã encontra. Uploads durante o dia não trocam a foto (o ressuprimento da tarde só aparece na foto do dia seguinte).
    const dia = hojeBRT();
    const [jaTem] = await tx`select 1 from operacoes.rs_estoque_dia where cnpj_id = ${loja} and dia = ${dia}::date limit 1`;
    if (!jaTem) await tx`insert into operacoes.rs_estoque_dia (cnpj_id, dia, sku, bloco, q, foto_em)
      select ${loja}, ${dia}::date, sku, coalesce(substring(path_endereco from '(?:^|-)BL(\\d+)(?:-|$)'), '?'), sum(estq_fisico), now() from operacoes.rs_estoque
      where sync_id = ${syncId} group by 3, 4 having sum(estq_fisico) <> 0`;
    await tx`delete from operacoes.rs_estoque_dia where cnpj_id = ${loja} and dia < ${addDias(dia, -180)}::date`;
    return true;
  });
}
// 17/12/2026: o estoque pela API Weesu (stock/address) saiu: quem atualiza é o robô do Seenc ou o arquivo "Estoque alocado por posição".
async function cargaArquivoRS(eu: Usuario, b: any) {
  const loja = String(b.cnpj_id || ''); if (!LOJAS_WEESU[loja]) throw new Erro(400, 'Loja inválida');
  const linhas = Array.isArray(b.linhas) ? b.linhas.slice(0, 5000) : [];
  let id = Number(b.sync_id) || 0;
  if (!id && !b.forcar) {
    // arquivo da loja errada? compara os SKUs com o último estoque desta loja
    const skus = [...new Set(linhas.map((l: any) => String(l.sku ?? '').trim().toUpperCase()).filter(Boolean))];
    const [u] = await sql`select id from operacoes.rs_sync where cnpj_id = ${loja} and status = 'ok' order by id desc limit 1`;
    if (u && skus.length >= 50) {
      const [c] = await sql`select count(distinct sku)::int as n, count(distinct sku) filter (where sku = any(${skus}::text[]))::int as m from operacoes.rs_estoque where sync_id = ${u.id}`;
      const pct = c.n >= 200 ? Math.round(c.m / skus.length * 100) : 100;
      if (pct < 20) throw new Erro(409, `CONFERIR_LOJA|Só ${pct}% dos SKUs deste arquivo aparecem no estoque atual de ${loja}. Ele é mesmo dessa loja?`);
    }
  }
  if (!id) {
    const [s] = await sql`insert into operacoes.rs_sync (cnpj_id, origem, status, arquivo, por) values (${loja}, 'arquivo', 'parcial', ${String(b.arquivo || '').slice(0, 120) || null}, ${eu.login}) returning id`;
    id = Number(s.id);
  } else {
    const [s] = await sql`select cnpj_id, status from operacoes.rs_sync where id = ${id}`;
    if (!s || s.cnpj_id !== loja || s.status !== 'parcial') throw new Erro(400, 'Importação não encontrada (recomece)');
  }
  const n = await gravarLinhasRS(id, loja, linhas.map((l: any) => ({ path_endereco: l.pos, sku: l.sku, gtin: l.gtin, estq_fisico: l.qtd, armazem: l.ar, produto: l.produto })));
  await sql`update operacoes.rs_sync set linhas = linhas + ${n}, atualizado_em = now() where id = ${id}`;
  if (b.fim) { await concluirSyncRS(id, loja); await auditar(eu.login, 'ressuprimento.arquivo', loja, null, { sync_id: id, arquivo: b.arquivo }); }
  return { ok: true, sync_id: id, gravadas: n };
}
// relatório "Vendas por variação" do Seenc (mês fechado, só cross): base alternativa da curva
async function cargaVendasRS(eu: Usuario, b: any) {
  const loja = String(b.cnpj_id || ''); if (!LOJAS_WEESU[loja]) throw new Erro(400, 'Loja inválida');
  const mes = String(b.mes || ''); if (!/^\d{4}-\d{2}$/.test(mes)) throw new Erro(400, 'Informe o mês do relatório (AAAA-MM)');
  // dias cobertos: mês fechado = dias do mês; mês corrente = até hoje (o relatório do mês em andamento vai até a data em que foi gerado)
  const [yy, mm] = mes.split('-').map(Number), diasMes = new Date(Date.UTC(yy, mm, 0)).getUTCDate(), hojeS = hojeBRT();
  if (mes > hojeS.slice(0, 7)) throw new Erro(400, 'Esse mês ainda não começou');
  // o robô informa os dias cobertos (ex.: rodando às 6h, o mês corrente vai até ontem); se não vier, mês corrente = até hoje
  const diasInf = Math.round(Number(b.dias));
  const dias = Number.isFinite(diasInf) && diasInf >= 1 && diasInf <= diasMes ? diasInf : mes === hojeS.slice(0, 7) ? Math.max(1, Number(hojeS.slice(8, 10))) : diasMes;
  const linhas = (Array.isArray(b.linhas) ? b.linhas.slice(0, 5000) : []).map((l: any) => ({ cnpj_id: loja, mes: `${mes}-01`, dias, sku: String(l.sku ?? '').trim().toUpperCase().slice(0, 80),
      ean: l.ean && !/sem/i.test(String(l.ean)) ? String(l.ean).slice(0, 30) : null, produto: l.produto ? String(l.produto).slice(0, 200) : null,
      quantidade: Number(l.qtd) || 0, pedidos: Number(l.pedidos) || null, carregado_por: eu.login }))
    .filter((l: any) => l.sku && l.quantidade > 0);
  // o mesmo SKU duas vezes no arquivo: soma
  const m = new Map<string, any>(); for (const l of linhas) { const x = m.get(l.sku); if (x) { x.quantidade += l.quantidade; x.pedidos = (x.pedidos || 0) + (l.pedidos || 0); } else m.set(l.sku, l); }
  const L = [...m.values()];
  if (b.inicio) await sql`delete from operacoes.rs_vendas where cnpj_id = ${loja} and mes = ${mes + '-01'}::date`;
  for (let i = 0; i < L.length; i += 1000)
    await sql`insert into operacoes.rs_vendas ${sql(L.slice(i, i + 1000) as never, 'cnpj_id', 'mes', 'dias', 'sku', 'ean', 'produto', 'quantidade', 'pedidos', 'carregado_por')}
      on conflict (cnpj_id, mes, sku) do update set quantidade = operacoes.rs_vendas.quantidade + excluded.quantidade, pedidos = coalesce(operacoes.rs_vendas.pedidos, 0) + coalesce(excluded.pedidos, 0), carregado_em = now()`;
  if (b.fim) await auditar(eu.login, 'ressuprimento.vendas', loja, null, { mes, arquivo: b.arquivo || null });
  return { ok: true, gravadas: L.length, dias };
}
async function salvarConfigRS(eu: Usuario, b: any) {
  const loja = String(b.cnpj_id || ''); if (!LOJAS_WEESU[loja]) throw new Erro(400, 'Loja inválida');
  const n = (v: unknown, a: number, z: number, nome: string) => { const x = Number(String(v ?? '').replace(',', '.')); if (!Number.isFinite(x) || x < a || x > z) throw new Erro(400, `${nome}: use um valor entre ${a} e ${z}`); return x; };
  const areas = [...new Set((Array.isArray(b.areas) ? b.areas : String(b.areas || '').split(/[,;\n]/)).map(normEndRS).filter(Boolean))].slice(0, 20) as string[];
  if (!areas.length) throw new Erro(400, 'Informe ao menos um endereço da área (ex.: BL4)');
  const dc = (x: unknown, nome: string) => x === '' || x == null ? null : Math.round(n(x, 7, 120, nome));
  const v = { areas, dias_curva: Math.round(n(b.dias_curva, 7, 120, 'Janela da classificação ABC')), dias_a: dc(b.dias_a, 'Dias de venda da curva A'), dias_b: dc(b.dias_b, 'Dias de venda da curva B'), dias_c: dc(b.dias_c, 'Dias de venda da curva C'),
    base_curva: gravaBaseRS(b.base_curva), corte_a: n(b.corte_a, 50, 95, 'Corte A'), corte_b: n(b.corte_b, 60, 100, 'Corte B'),
    cobertura_a: n(b.cobertura_a, 0.5, 10, 'Cobertura A'), cobertura_b: n(b.cobertura_b, 0, 10, 'Cobertura B'), cobertura_c: n(b.cobertura_c ?? 0, 0, 10, 'Cobertura C'), minimo_sku: Math.round(n(b.minimo_sku ?? 1, 0, 50, 'Mínimo por SKU')),
    capacidade_pares: b.capacidade_pares === '' || b.capacidade_pares == null ? null : Math.round(n(b.capacidade_pares, 1, 1e6, 'Capacidade')),
    mapa: String(b.mapa ?? '').trim().slice(0, 2000) || null, bloqueios: String(b.bloqueios ?? '').trim().slice(0, 2000) || null,
    cap_andares: String(b.cap_andares ?? '').split(/[,;\s]+/).filter(Boolean).map((x) => Math.round(n(x, 1, 10000, 'Capacidade do andar'))).slice(0, 10) };
  if (v.bloqueios && !bloqueiosRS(v.bloqueios).length) throw new Erro(400, 'Não entendi os bloqueios. Use uma regra por linha, ex.: R4 · R5 P3 · R6 P1-4 A3 · A3');
  if (v.mapa && !v.cap_andares.length) throw new Erro(400, 'Com mapa, informe a capacidade de cada andar (ex.: 80, 80, 20)');
  if (v.mapa && !mapaRS(v.mapa, v.cap_andares).length) throw new Erro(400, 'Não entendi o mapa. Use uma rua por linha, ex.: 1: 1-12 (rua 1, prédios 1 a 12)');
  if (v.corte_b <= v.corte_a) throw new Erro(400, 'O corte B precisa ser maior que o A (ex.: A 80%, B 95%)');
  const [antes] = await sql`select * from operacoes.rs_config where cnpj_id = ${loja}`;
  await sql`insert into operacoes.rs_config (cnpj_id, areas, dias_curva, dias_a, dias_b, dias_c, base_curva, corte_a, corte_b, cobertura_a, cobertura_b, cobertura_c, minimo_sku, capacidade_pares, mapa, bloqueios, cap_andares, atualizado_em, atualizado_por)
    values (${loja}, ${v.areas}, ${v.dias_curva}, ${v.dias_a}, ${v.dias_b}, ${v.dias_c}, ${v.base_curva}, ${v.corte_a}, ${v.corte_b}, ${v.cobertura_a}, ${v.cobertura_b}, ${v.cobertura_c}, ${v.minimo_sku}, ${v.capacidade_pares}, ${v.mapa}, ${v.bloqueios}, ${v.cap_andares}, now(), ${eu.login})
    on conflict (cnpj_id) do update set areas = excluded.areas, dias_curva = excluded.dias_curva, dias_a = excluded.dias_a, dias_b = excluded.dias_b, dias_c = excluded.dias_c, base_curva = excluded.base_curva,
      corte_a = excluded.corte_a, corte_b = excluded.corte_b,
      cobertura_a = excluded.cobertura_a, cobertura_b = excluded.cobertura_b, cobertura_c = excluded.cobertura_c, minimo_sku = excluded.minimo_sku, capacidade_pares = excluded.capacidade_pares,
      mapa = excluded.mapa, bloqueios = excluded.bloqueios, cap_andares = excluded.cap_andares, atualizado_em = now(), atualizado_por = excluded.atualizado_por`;
  await auditar(eu.login, 'ressuprimento.config', loja, antes || null, v);
  return { ok: true };
}
// mapa da área: "1: 1-12; 2: 1-10, 14" → rua 1 prédios 1..12, rua 2 prédios 1..10 e 14. Cada prédio tem os andares de cap_andares.
// A ORDEM das linhas é a preferência: escreva primeiro as ruas mais perto da expedição (o destino é preenchido nessa ordem).
function mapaRS(txt: string | null, caps: number[]) {
  const P: { rua: number; predio: number; andar: number; cap: number; ordem: number }[] = [];
  if (!txt || !caps.length) return P;
  for (const parte of String(txt).toUpperCase().split(/[;\n]+/)) {
    const m = parte.match(/^\s*(?:RUA|R)?\s*(\d+)\s*[:=]\s*(.+)$/); if (!m) continue;
    const rua = Number(m[1]), ordem = P.find((x) => x.rua === rua)?.ordem ?? new Set(P.map((x) => x.rua)).size;
    for (const f of m[2].split(',')) {
      const r = f.replace(/P/g, '').match(/^\s*(\d+)\s*(?:(?:-|A|ATE|ATÉ)\s*(\d+))?\s*$/); if (!r) continue;
      const a = Number(r[1]), b = Number(r[2] ?? r[1]);
      for (let p = Math.min(a, b); p <= Math.max(a, b) && p - Math.min(a, b) < 200; p++) caps.forEach((cap, i) => P.push({ rua, predio: p, andar: i + 1, cap, ordem }));
    }
  }
  return P;
}
// bloqueios: uma regra por linha (ou separadas por ;): "R4" rua inteira · "R5 P3" um prédio · "R6 P1-4 A3" andar 3 dos prédios 1 a 4 ·
// "A3" o andar 3 de todo o bloco. O que vier depois de # é o motivo (só para lembrar). Posição bloqueada não recebe nada; o que já está nela fica.
function bloqueiosRS(txt: string | null) {
  const faixa = (s: string | undefined) => { if (!s) return null; const o = new Set<number>();
    for (const f of s.split(',')) { const m = f.match(/^(\d+)(?:-(\d+))?$/); if (!m) continue; const a = Number(m[1]), b = Number(m[2] ?? m[1]); for (let i = Math.min(a, b); i <= Math.max(a, b) && i - Math.min(a, b) < 200; i++) o.add(i); }
    return o.size ? o : null; };
  const R: { rua: Set<number> | null; predio: Set<number> | null; andar: Set<number> | null; txt: string }[] = [];
  for (const linha of String(txt || '').split(/[;\n]+/)) {
    const [regra, motivo] = linha.split('#'), s = regra.toUpperCase().replace(/RUA/g, 'R').replace(/\s+/g, ' ').trim(); if (!s) continue;
    const g = (k: string) => (s.match(new RegExp(`(?:^|\\s)${k}\\s*([\\d,\\-]+)`)) || [])[1];
    const r = { rua: faixa(g('R')), predio: faixa(g('P')), andar: faixa(g('A')), txt: (regra.trim() + (motivo ? ` (${motivo.trim()})` : '')).slice(0, 80) };
    if (r.rua || r.predio || r.andar) R.push(r);
  }
  return R;
}
const ANDAR_CURVA_RS: Record<string, number[]> = { A: [2, 1, 3], B: [1, 2, 3], C: [3, 2, 1] };   // andar preferido de cada curva (o 2 é o da altura do peito)
const posRS = (path: string) => { const g = (re: RegExp) => { const m = path.match(re); return m ? Number(m[1]) : null; };
  return { rua: g(/(?:^|-)(?:RUA|R)(\d+)(?=-|$)/), predio: g(/(?:^|-)P(\d+)(?=-|$)/), andar: g(/(?:^|-)AP?(\d+)(?=-|$)/) }; };
// A conta do dia para uma loja. dias (opcional) sobrepõe os dias da curva só nesta consulta.
// Vendas de uma janela de N dias (até ontem) juntando as duas fontes SEM duplicar:
// dias a partir do 1º dia com pedidos na API → API; dias antes disso → relatório mensal do Seenc, proporcional aos dias do mês dentro da janela.
async function vendasMixRS(loja: string, hoje: string, n: number, apiDe: string | null) {
  const fim = addDias(hoje, -1), ini = addDias(hoje, -n), m = new Map<string, { pares: number; pedidos: number; produto: string | null; cor: string | null; tamanho: string | null }>();
  const soma = (sku: string, q: number, ped: number, x: any) => { const e = m.get(sku) || { pares: 0, pedidos: 0, produto: null, cor: null, tamanho: null }; e.pares += q; e.pedidos += ped;
    e.produto ||= x.produto || null; e.cor ||= x.cor || null; e.tamanho ||= x.tamanho || null; m.set(sku, e); };
  let diasApi = 0, diasSeenc = 0, pedidosApi = 0, pedidosSeenc = 0; const mesesUsados: string[] = [];
  const corte = apiDe && apiDe > ini ? apiDe : ini;   // da data de corte em diante = API
  if (apiDe && corte <= fim) {
    const A = await sql`select sku, sum(quantidade)::float as q, count(distinct pedido)::int as ped, max(produto) as produto, max(cor) as cor, max(tamanho) as tamanho
      from operacoes.is_itens where cnpj_id = ${loja} and sku is not null and coalesce(cod_status, 0) <> 17 and data_venda between ${corte}::date and ${fim}::date group by sku`;
    for (const a of A as any[]) soma(a.sku, Number(a.q), Number(a.ped), a);
    const [d] = await sql`select count(distinct data_venda)::int as d, count(distinct pedido)::int as p from operacoes.is_itens where cnpj_id = ${loja} and sku is not null
      and coalesce(cod_status, 0) <> 17 and data_venda between ${corte}::date and ${fim}::date`;
    diasApi = d?.d || 0; pedidosApi = d?.p || 0;
  }
  const fimSeenc = apiDe ? addDias(apiDe, -1) : fim;
  if (ini <= fimSeenc) {
    const M = await sql`select mes::text as mes, coalesce(max(dias), extract(day from (mes + interval '1 month' - interval '1 day'))::int) as dias from operacoes.rs_vendas
      where cnpj_id = ${loja} and mes <= ${fimSeenc}::date and mes + interval '1 month' > ${ini}::date group by mes`;
    for (const mm of M as any[]) {
      const m1 = String(mm.mes).slice(0, 10), mFim = addDias(m1, Number(mm.dias) - 1);
      const a = ini > m1 ? ini : m1, b = fimSeenc < mFim ? fimSeenc : mFim; if (a > b) continue;
      const dd = Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1, peso = dd / Number(mm.dias);
      diasSeenc += dd; mesesUsados.push(`${m1.slice(0, 7)} (${dd} d)`);
      const V = await sql`select sku, quantidade::float as q, coalesce(pedidos, 0)::float as ped, produto from operacoes.rs_vendas where cnpj_id = ${loja} and mes = ${m1}::date`;
      for (const v of V as any[]) { soma(v.sku, Number(v.q) * peso, Number(v.ped) * peso, v); pedidosSeenc += Number(v.ped) * peso; }
    }
  }
  return { vendas: m, dias: diasApi + diasSeenc, diasApi, diasSeenc, de: ini, ate: fim, apiDe: apiDe && corte <= fim ? corte : null, meses: mesesUsados, pedidosApi, pedidosSeenc: Math.round(pedidosSeenc) };
}
// 09/12/2026: base "sep" (padrão) = pares SEPARADOS no Cross (Ações de usuários › Separações, trazidas pelo robô), por dia.
// Saem: Full (remessa em lote, não é demanda do dia), sem canal, separação abandonada. Validado em nov/2026: separado ÷ vendido
// = 107% Digos, 98% Cacal, 92% D'Rosa (correlação por SKU 0,96 / 0,97 / 0,77).
// A janela vai até hoje: o parcial de hoje (robô das 12:41) entra com a fração do dia já trabalhada (7h–17h), para não puxar a média para baixo.
const DIA_OP_INI = 7, DIA_OP_FIM = 17;
async function separacoesRS(loja: string, hoje: string, dias: number) {
  const ini = addDias(hoje, -dias);
  const filtro = sql`tipo = 'separacao' and cnpj_id = ${loja} and dia between ${ini}::date and ${hoje}::date and sku is not null and nullif(motivo_abandono, '') is null
    and concat_ws(' ', forma_entrega, perfil, canal) !~* 'full' and not (coalesce(canal, '') = '' and coalesce(forma_entrega, '') = '')`;
  const [S, [d]] = await Promise.all([
    sql`select upper(sku) as sku, sum(coalesce(qtd_endereco, qtd, 0))::float as pares, count(distinct pedido)::int as pedidos, max(produto) as produto
      from operacoes.seenc_acoes where ${filtro} group by 1`,
    sql`select count(distinct dia) filter (where dia < ${hoje}::date)::int as dias, min(dia)::text as de,
        count(*) filter (where dia = ${hoje}::date)::int as linhas_hoje, coalesce(sum(coalesce(qtd_endereco, qtd, 0)) filter (where dia = ${hoje}::date), 0)::float as pares_hoje,
        max(coalesce(fim_em, feito_em, inicio_em)) filter (where dia = ${hoje}::date) as ultima_hoje
      from operacoes.seenc_acoes where ${filtro}`]) as any[][];
  let frac = 0;
  if (d?.ultima_hoje) { const h = new Date(+new Date(d.ultima_hoje) - 3 * 3600e3); const hh = h.getUTCHours() + h.getUTCMinutes() / 60;
    frac = Math.min(1, Math.max(0, (hh - DIA_OP_INI) / (DIA_OP_FIM - DIA_OP_INI))); }
  const vendas = new Map<string, { pares: number; pedidos: number; produto: string | null; cor: null; tamanho: null }>();
  for (const x of S) vendas.set(x.sku, { pares: Number(x.pares), pedidos: Number(x.pedidos), produto: x.produto || null, cor: null, tamanho: null });
  const diasF = Math.round(((d?.dias || 0) + frac) * 100) / 100;
  return { vendas, dias: diasF, diasCompletos: d?.dias || 0, de: ini, ate: hoje, diasApi: 0, diasSeenc: diasF, apiDe: null, meses: [] as string[], pedidosApi: 0, pedidosSeenc: 0,
    hoje: { pares: Number(d?.pares_hoje || 0), ultima: d?.ultima_hoje || null, fracao: frac } };
}
// vendas Full (pedidos com fulfillment = S, que não passam pelo CD) por SKU num período: só entram na curva quando o usuário liga "incluir Full"
async function vendasFullRS(loja: string, de: string, ate: string) {
  const F = await sql`select sku, sum(quantidade)::float as pares, count(distinct pedido)::int as pedidos, max(produto) as produto from operacoes.is_itens_full
    where cnpj_id = ${loja} and sku is not null and coalesce(cod_status, 0) <> 17 and data_venda between ${de}::date and ${ate}::date group by sku`;
  const [r] = await sql`select min(data_venda)::text as desde, count(distinct data_venda) filter (where data_venda between ${de}::date and ${ate}::date)::int as dias,
      count(distinct pedido) filter (where data_venda between ${de}::date and ${ate}::date and coalesce(cod_status, 0) <> 17)::int as pedidos
    from operacoes.is_itens_full where cnpj_id = ${loja}`;
  const m = new Map<string, { pares: number; pedidos: number; produto: string | null }>((F as any[]).map((f) => [f.sku, { pares: Number(f.pares), pedidos: Number(f.pedidos), produto: f.produto }]));
  return { m, desde: r?.desde || null, dias: r?.dias || 0, pedidos: r?.pedidos || 0, pares: [...m.values()].reduce((t, v) => t + v.pares, 0) };
}
// base da curva: valor salvo (rs_config) ↔ valor da tela. Tela: sepva | sep | mix | api | seenc. Salvo: "sep"/"auto"/"mix" antigos = sepva; sep_so = só Separações.
const baseSalvaRS = (v: unknown) => { const s = String(v || ''); return s === 'sep_so' ? 'sep' : ['api', 'seenc'].includes(s) ? s : 'sepva'; };
const gravaBaseRS = (v: unknown) => { const s = String(v || ''); return s === 'sep' ? 'sep_so' : ['sepva', 'api', 'seenc', 'mix'].includes(s) ? s : 'sepva'; };
async function calcularRS(loja: string, diasQ: number | null, baseQ: string | null = null, fullQ = false) {
  if (!LOJAS_WEESU[loja]) throw new Erro(400, 'Loja inválida');
  const hoje = hojeBRT();
  const [cfgRow] = await sql`select * from operacoes.rs_config where cnpj_id = ${loja}`;
  const cfg = { areas: (cfgRow?.areas || []) as string[], dias_curva: Number(cfgRow?.dias_curva || 28), corte_a: Number(cfgRow?.corte_a || 80), corte_b: Number(cfgRow?.corte_b || 95),
    cobertura_a: Number(cfgRow?.cobertura_a ?? 2), cobertura_b: Number(cfgRow?.cobertura_b ?? 1), cobertura_c: Number(cfgRow?.cobertura_c ?? 0), minimo_sku: Number(cfgRow?.minimo_sku ?? 1),
    dias_a: cfgRow?.dias_a == null ? null : Number(cfgRow.dias_a), dias_b: cfgRow?.dias_b == null ? null : Number(cfgRow.dias_b), dias_c: cfgRow?.dias_c == null ? null : Number(cfgRow.dias_c),
    base_curva: String(cfgRow?.base_curva || 'auto'),
    capacidade_pares: cfgRow?.capacidade_pares == null ? null : Number(cfgRow.capacidade_pares),
    mapa: cfgRow?.mapa || '', bloqueios: cfgRow?.bloqueios || '', cap_andares: ((cfgRow?.cap_andares || []) as number[]).map(Number),
    atualizado_em: cfgRow?.atualizado_em || null, atualizado_por: cfgRow?.atualizado_por || null };
  const dias = Math.min(120, Math.max(3, diasQ || cfg.dias_curva));
  const MAPA = mapaRS(cfg.mapa, cfg.cap_andares);
  const capArea = MAPA.length ? MAPA.reduce((t, p) => t + p.cap, 0) : cfg.capacidade_pares;   // com mapa, a capacidade é a soma das posições
  const BLQ0 = bloqueiosRS(cfg.bloqueios);
  const capBloq = MAPA.filter((m) => BLQ0.some((b) => (!b.rua || b.rua.has(m.rua)) && (!b.predio || b.predio.has(m.predio)) && (!b.andar || b.andar.has(m.andar)))).reduce((t, p) => t + p.cap, 0);
  const ini = addDias(hoje, -dias), fimD = addDias(hoje, -1);
  // dias com dado de verdade (a coleta de pedidos começou há pouco; o histórico chega de madrugada)
  const [cob] = await sql`select count(distinct data_venda)::int as dias_com_dado, min(data_venda)::text as primeiro from operacoes.is_itens
    where cnpj_id = ${loja} and data_venda between ${ini}::date and ${fimD}::date`;
  // base da curva: pedidos da API (dias corridos) ou o relatório mensal do Seenc. Automático: o relatório, enquanto a API tiver menos de 14 dias.
  const meses = await sql`select mes::text as mes, count(*)::int as skus, sum(quantidade)::float as pares, max(carregado_em) as carregado_em, max(carregado_por) as carregado_por,
      coalesce(max(dias), extract(day from (mes + interval '1 month' - interval '1 day'))::int) as dias
    from operacoes.rs_vendas where cnpj_id = ${loja} group by mes order by mes desc limit 6`;
  // fonte das vendas: a escolhida na tela agora (só para ver) ou a salva nos parâmetros; "auto" = relatório do Seenc enquanto a API tiver menos de 14 dias
  // "mix" (padrão) = API + Seenc sem duplicar; "auto" antigo vira mix
  // 09/12/2026: padrão = separações (Douglas). "mix" salvo antes vira "sep"; as outras continuam escolhíveis para comparar
  // 22/12: padrão = Separações + Vendas a enviar (sepva). O "sep" salvo antes vale como sepva; "só Separações" fica salvo como sep_so.
  const salvaRS = baseSalvaRS(cfg.base_curva);
  const pedida = ['api', 'seenc', 'mix', 'sep', 'sepva'].includes(String(baseQ)) ? String(baseQ) : salvaRS;
  const base = pedida === 'seenc' ? (meses.length ? 'seenc' : 'api') : pedida === 'api' ? 'api' : pedida === 'sep' ? 'sep' : pedida === 'sepva' ? 'sepva' : 'mix';
  // vendas a enviar ainda não separadas (todas as plataformas subidas em Vendas a enviar): somam na curva quando a base é sepva
  const FTva = base === 'sepva' ? new Set((await sql`select canal, pedido, sku from operacoes.va_tratativas where loja = ${loja} and status = 'concluido' and resultado in ('cancelado', 'trocado')` as any[]).map((x) => `${x.canal}|${x.pedido}|${x.sku}`)) : new Set();
  const VA = base === 'sepva' ? (await itensAbertosVA([loja])).filter((i: any) => !i.separado_em && !FTva.has(`${i.canal || 'meli'}|${i.pedido}|${i.sku}`)) : [];
  const somaVA = (vendas: Map<string, any>) => { for (const i of VA) { const v = vendas.get(i.sku) || { pares: 0, pedidos: 0, produto: null, cor: null, tamanho: null };
    v.pares += Number(i.qtd) || 0; v.pedidos += 1; vendas.set(i.sku, v); } };
  const [apiIni] = await sql`select min(data_venda)::text as d from operacoes.is_itens where cnpj_id = ${loja}`;
  let diasDado = Math.max(1, cob?.dias_com_dado || 0), mesBase: string | null = null;
  let baseInfo: Record<string, unknown> = { fonte: 'api', de: ini, ate: fimD, dias: cob?.dias_com_dado || 0, primeiro: cob?.primeiro || null };
  let dem: any[]; let mix: Awaited<ReturnType<typeof vendasMixRS>> | null = null, apiParadaRS: string | null | undefined = undefined;
  if (base === 'sep' || base === 'sepva') {
    mix = await separacoesRS(loja, hoje, dias) as any;
    if (base === 'sepva') somaVA(mix!.vendas);
    diasDado = Math.max(1, mix!.dias);
    const sp = mix as any;
    baseInfo = { fonte: 'sep', de: sp.de, ate: sp.ate, dias: sp.dias, dias_completos: sp.diasCompletos, hoje_pares: sp.hoje.pares, hoje_ultima: sp.hoje.ultima, hoje_fracao: sp.hoje.fracao,
      vendas_a_enviar: base === 'sepva' ? { pares: VA.reduce((t: number, i: any) => t + (Number(i.qtd) || 0), 0), pedidos: new Set(VA.map((i: any) => i.pacote || i.pedido)).size, skus: new Set(VA.map((i: any) => i.sku)).size } : null };
    dem = [...mix!.vendas.entries()].filter(([, v]) => v.pares > 0).map(([sku, v]) => ({ sku, pares: v.pares, pedidos: Math.round(v.pedidos), produto: v.produto, cor: v.cor, tamanho: v.tamanho }));
  } else if (base === 'mix') {
    // API de pedidos parada (último dia com pedidos mais velho que anteontem): a janela inteira sai do relatório do Seenc (robô), sem buraco de dias
    const [apiFim] = await sql`select max(data_venda)::text as d from operacoes.is_itens where cnpj_id = ${loja}`;
    const apiParada = !apiFim?.d || apiFim.d < addDias(hoje, -2);
    mix = await vendasMixRS(loja, hoje, dias, apiParada ? null : apiIni?.d || null);
    if (apiParada) apiParadaRS = apiFim?.d || null;
    diasDado = Math.max(1, mix.dias);
    baseInfo = { fonte: 'mix', de: mix.de, ate: mix.ate, dias: mix.dias, dias_api: mix.diasApi, dias_seenc: mix.diasSeenc, api_parada: apiParadaRS !== undefined, api_parada_desde: apiParadaRS || null, api_de: mix.apiDe, meses_seenc: mix.meses,
      carregado_em: meses.map((m: any) => m.carregado_em).filter(Boolean).sort().pop() || null };
    dem = [...mix.vendas.entries()].filter(([, v]) => v.pares > 0).map(([sku, v]) => ({ sku, pares: v.pares, pedidos: Math.round(v.pedidos), produto: v.produto, cor: v.cor, tamanho: v.tamanho }));
  } else if (base === 'seenc') {
    // o mês mais recente; se ele ainda tem menos de 28 dias (mês corrente), junta o(s) anterior(es) — no máximo 3 meses
    const usar: any[] = []; let d = 0;
    for (const m of meses) { if (usar.length && (d >= 28 || usar.length >= 3)) break; usar.push(m); d += Number(m.dias); }
    diasDado = Math.max(1, d); mesBase = usar.map((m) => String(m.mes).slice(0, 7)).join(',');
    const ult = usar[0], pri = usar[usar.length - 1];
    baseInfo = { fonte: 'seenc', de: String(pri.mes).slice(0, 10), ate: addDias(String(ult.mes).slice(0, 10), Number(ult.dias) - 1), dias: diasDado,
      carregado_em: usar.map((m) => m.carregado_em).sort().pop() || null };
    dem = await sql`select sku, sum(quantidade)::float as pares, sum(coalesce(pedidos, 0))::int as pedidos, max(produto) as produto, null as cor, null as tamanho
      from operacoes.rs_vendas where cnpj_id = ${loja} and mes = any(${usar.map((m) => String(m.mes).slice(0, 10))}::date[]) group by sku`;
  } else
    dem = await sql`select sku, sum(quantidade)::float as pares, count(distinct pedido)::int as pedidos, max(produto) as produto, max(cor) as cor, max(tamanho) as tamanho
      from operacoes.is_itens where cnpj_id = ${loja} and sku is not null and coalesce(cod_status, 0) <> 17 and data_venda between ${ini}::date and ${fimD}::date
      group by sku`;
  // "incluir vendas Full" (só para ver: o ressuprimento do cross não deve usar o Full)
  let fullInfo: Record<string, unknown> | null = null;
  if (fullQ) {
    const F = await vendasFullRS(loja, ini, fimD), porSkuDem = new Map((dem as any[]).map((d) => [d.sku, d]));
    for (const [sku, v] of F.m) { const d = porSkuDem.get(sku); if (d) { d.pares = Number(d.pares) + v.pares; d.pedidos = Number(d.pedidos || 0) + v.pedidos; }
      else { const n = { sku, pares: v.pares, pedidos: v.pedidos, produto: v.produto, cor: null, tamanho: null }; (dem as any[]).push(n); porSkuDem.set(sku, n); } }
    fullInfo = { pares: F.pares, pedidos: F.pedidos, dias: F.dias, desde: F.desde, de: ini, ate: fimD };
  }
  // carteira (18/12): vendas Coleta/Flex do marketplace ainda não separadas no Seenc (tela Vendas a enviar). Só na Digos (decisão do Douglas);
  // nas outras lojas o alvo é só a cobertura. A conta usa o MAIOR entre cobertura e carteira: a venda não conta duas vezes.
  const CV = loja === 'DIGOS' ? await carteiraVA(loja, hoje) : null;
  const cart = CV ? CV.linhas : [];
  const [sync] = await sql`select id, origem, inicio, fim, linhas, arquivo, por from operacoes.rs_sync where cnpj_id = ${loja} and status = 'ok' order by id desc limit 1`;
  const [pend] = await sql`select id, status, origem, inicio, atualizado_em, proximo_offset, total, http_429, erro from operacoes.rs_sync
    where cnpj_id = ${loja} and status in ('rodando', 'parcial', 'erro') and id > coalesce((select max(id) from operacoes.rs_sync where cnpj_id = ${loja} and status = 'ok'), 0) order by id desc limit 1`;
  const est = sync ? await sql`select path_endereco, sku, sum(estq_fisico)::float as q from operacoes.rs_estoque where sync_id = ${sync.id} group by 1, 2` : [];
  // o que sustenta a conta (aparece na tela para ninguém ter dúvida do que foi considerado)
  if (base === 'api') {
    const [pp] = await sql`select count(distinct pedido)::int as pedidos from operacoes.is_itens where cnpj_id = ${loja} and sku is not null and coalesce(cod_status, 0) <> 17
      and data_venda between ${ini}::date and ${fimD}::date`;
    baseInfo.pedidos = pp?.pedidos || 0; baseInfo.pedidos_exatos = true;
  } else if (base === 'mix') { baseInfo.pedidos = mix!.pedidosApi + mix!.pedidosSeenc; baseInfo.pedidos_api = mix!.pedidosApi; baseInfo.pedidos_seenc = mix!.pedidosSeenc; }
  else baseInfo.pedidos = dem.reduce((t: number, d: any) => t + (Number(d.pedidos) || 0), 0);   // soma por SKU (pedido com 2 SKUs conta 2x)
  baseInfo.pares = dem.reduce((t: number, d: any) => t + Number(d.pares), 0); baseInfo.skus = dem.length;
  const skusEst = new Set((est as any[]).map((e) => e.sku));
  const estoqueInfo = sync ? { linhas: (est as any[]).length, pares: (est as any[]).reduce((t, e) => t + e.q, 0), skus: skusEst.size, posicoes: new Set((est as any[]).map((e) => e.path_endereco)).size } : null;
  const carteiraInfo = CV ? CV.info : { fonte: 'nenhuma', pedidos: 0, pares: 0 };
  // última busca de pedidos na API (a mesma da Inteligência de Separação): mostra na tela de quando são as vendas e a carteira
  const [ultApi] = await sql`select max(coalesce(fim, inicio)) as em from operacoes.is_coletas where cnpj_id = ${loja} and status in ('ok', 'parcial')`;
  // histórico de vendas carregado, mês a mês (para conferir o que existe de cada fonte)
  const HA = await sql`select to_char(data_venda, 'YYYY-MM') as mes, count(distinct data_venda)::int as dias, sum(quantidade)::float as pares, min(data_venda)::text as de, max(data_venda)::text as ate
    from operacoes.is_itens where cnpj_id = ${loja} and sku is not null and coalesce(cod_status, 0) <> 17 group by 1`;
  const HS = await sql`select to_char(mes, 'YYYY-MM') as mes, count(*)::int as skus, sum(quantidade)::float as pares, max(dias)::int as dias, max(carregado_em) as carregado_em, max(carregado_por) as carregado_por
    from operacoes.rs_vendas where cnpj_id = ${loja} group by 1`;
  const historico = [...new Set([...(HA as any[]).map((h) => h.mes), ...(HS as any[]).map((h) => h.mes)])].sort().reverse().slice(0, 12)
    .map((mes) => ({ mes, api: (HA as any[]).find((h) => h.mes === mes) || null, seenc: (HS as any[]).find((h) => h.mes === mes) || null }));
  // por SKU: saldo na área, fora dela (endereço zerado BL0/RUA0 não serve de origem) e as origens com mais saldo (regra do Seenc: maior saldo)
  type S = { area: number; fora: number; zerado: number; origens: { pos: string; q: number }[]; posArea: { pos: string; q: number }[] };
  const porSku = new Map<string, S>();
  let areaTotal = 0; const posAreaSet = new Set<string>();
  for (const e of est as any[]) {
    const s = porSku.get(e.sku) || { area: 0, fora: 0, zerado: 0, origens: [], posArea: [] }; porSku.set(e.sku, s);
    const zer = /(^|-)BL0(-|$)|(^|-)RUA0(-|$)/.test(e.path_endereco);
    if (naAreaRS(e.path_endereco, cfg.areas)) { s.area += e.q; s.posArea.push({ pos: e.path_endereco, q: e.q }); areaTotal += e.q; posAreaSet.add(e.path_endereco); }
    else if (zer) s.zerado += e.q;
    else { s.fora += e.q; s.origens.push({ pos: e.path_endereco, q: e.q }); }
  }
  // venda média por curva: cada curva usa a sua janela de dias (só na base API; no relatório do Seenc vale o período do relatório)
  const janDias = { A: cfg.dias_a || dias, B: cfg.dias_b || dias, C: cfg.dias_c || dias } as Record<string, number>;
  let janelas: Record<string, { dias: number; com_dado: number; de: string }> | null = null; const vendaJan = new Map<string, Record<string, number>>();
  if ((base === 'mix' || base === 'sep' || base === 'sepva') && (janDias.A !== dias || janDias.B !== dias || janDias.C !== dias)) {
    janelas = {} as any;
    for (const k of ['A', 'B', 'C']) { const x = janDias[k] === dias ? mix! : base === 'sep' || base === 'sepva' ? await separacoesRS(loja, hoje, janDias[k]) as any : await vendasMixRS(loja, hoje, janDias[k], apiIni?.d || null);
      if (base === 'sepva' && janDias[k] !== dias) somaVA(x.vendas);
      janelas![k] = { dias: janDias[k], com_dado: x.dias, de: x.de, dias_api: x.diasApi, dias_seenc: x.diasSeenc } as any;
      for (const [sku, v] of x.vendas) { const e = vendaJan.get(sku) || { A: 0, B: 0, C: 0 }; e[k] = v.pares; vendaJan.set(sku, e); } }
  } else if (base === 'api' && (janDias.A !== dias || janDias.B !== dias || janDias.C !== dias)) {
    const W = Math.max(janDias.A, janDias.B, janDias.C), dA = addDias(hoje, -janDias.A), dB = addDias(hoje, -janDias.B), dC = addDias(hoje, -janDias.C);
    const [jd] = await sql`select count(distinct data_venda) filter (where data_venda >= ${dA}::date)::int as a, count(distinct data_venda) filter (where data_venda >= ${dB}::date)::int as b,
        count(distinct data_venda) filter (where data_venda >= ${dC}::date)::int as c from operacoes.is_itens where cnpj_id = ${loja} and data_venda between ${addDias(hoje, -W)}::date and ${fimD}::date`;
    janelas = { A: { dias: janDias.A, com_dado: jd?.a || 0, de: dA }, B: { dias: janDias.B, com_dado: jd?.b || 0, de: dB }, C: { dias: janDias.C, com_dado: jd?.c || 0, de: dC } };
    const VJ = await sql`select sku, coalesce(sum(quantidade) filter (where data_venda >= ${dA}::date), 0)::float as a, coalesce(sum(quantidade) filter (where data_venda >= ${dB}::date), 0)::float as b,
        coalesce(sum(quantidade) filter (where data_venda >= ${dC}::date), 0)::float as c
      from operacoes.is_itens where cnpj_id = ${loja} and sku is not null and coalesce(cod_status, 0) <> 17 and data_venda between ${addDias(hoje, -W)}::date and ${fimD}::date group by sku`;
    for (const v of VJ as any[]) vendaJan.set(v.sku, { A: Number(v.a), B: Number(v.b), C: Number(v.c) });
  }
  if (fullQ && janelas) for (const k of ['A', 'B', 'C']) { const F = await vendasFullRS(loja, (janelas as any)[k].de, fimD);
    for (const [sku, v] of F.m) { const e = vendaJan.get(sku) || { A: 0, B: 0, C: 0 }; e[k] += v.pares; vendaJan.set(sku, e); } }
  const mediaCurva = (sku: string, curva: string, paresCls: number) => {
    const j = janelas?.[curva]; if (!j || !j.com_dado) return { media: paresCls / diasDado, dias_media: diasDado };
    return { media: (vendaJan.get(sku)?.[curva] || 0) / j.com_dado, dias_media: j.com_dado }; };
  // curva ABC por pares vendidos (SKU filho)
  const D = (dem as any[]).map((d) => ({ ...d, pares: Number(d.pares) })).sort((a, b) => b.pares - a.pares || a.sku.localeCompare(b.sku));
  const totalPares = D.reduce((t, d) => t + d.pares, 0); let acum = 0;
  const info = new Map<string, any>();
  for (const d of D) {
    const antes = totalPares ? acum / totalPares * 100 : 100; acum += d.pares;
    const curva = antes < cfg.corte_a ? 'A' : antes < cfg.corte_b ? 'B' : 'C';   // quem "atravessa" o corte fica na curva de cima
    const mc = mediaCurva(d.sku, curva, d.pares);
    info.set(d.sku, { sku: d.sku, produto: d.produto, cor: d.cor, tamanho: d.tamanho, curva, pares_periodo: d.pares, pedidos: d.pedidos, media_dia: mc.media, dias_media: mc.dias_media, acum: totalPares ? acum / totalPares * 100 : 0 });
  }
  const carteira = new Map((cart as any[]).map((c) => [c.sku, c]));
  for (const c of cart as any[]) if (!info.has(c.sku)) info.set(c.sku, { sku: c.sku, produto: c.produto, cor: c.cor, tamanho: c.tamanho, curva: 'C', pares_periodo: 0, pedidos: 0, media_dia: 0, acum: 100 });
  for (const sku of porSku.keys()) if (!info.has(sku)) info.set(sku, { sku, produto: null, cor: null, tamanho: null, curva: 'S', pares_periodo: 0, pedidos: 0, media_dia: 0, acum: 100 });   // S = sem venda no período
  const L = [...info.values()].map((x) => {
    const s = porSku.get(x.sku) || { area: 0, fora: 0, zerado: 0, origens: [], posArea: [] };
    // alvo = cobertura em dias (A, B e C) ou a carteira de hoje, o que for maior; e TODO SKU com estoque tem pelo menos o mínimo (padrão 1 par),
    // inclusive sem venda (S): assim o picking sai 100% da área.
    const cartP = Number(carteira.get(x.sku)?.pares || 0), cobD = x.curva === 'A' ? cfg.cobertura_a : x.curva === 'B' ? cfg.cobertura_b : x.curva === 'C' ? cfg.cobertura_c : 0;
    const minimo = s.area + s.fora > 0 ? cfg.minimo_sku : 0;
    const alvo = Math.max(Math.ceil(x.media_dia * cobD - 1e-9), Math.ceil(cartP), minimo);
    const falta = Math.max(0, alvo - s.area), repor = Math.min(falta, s.fora);
    // devolver: A e B não devolvem (o excesso sai na venda); C e sem venda devolvem o que passar do alvo (cobertura, carteira ou mínimo)
    const devolver = x.curva === 'A' || x.curva === 'B' ? 0 : Math.max(0, s.area - alvo);
    const origens = s.origens.sort((a, b) => b.q - a.q || a.pos.localeCompare(b.pos));
    // de onde tirar: maior saldo primeiro (se não der numa só, a segunda)
    let resta = repor; const de: { pos: string; q: number }[] = [];
    for (const o of origens) { if (resta <= 0) break; const q = Math.min(resta, o.q); de.push({ pos: o.pos, q }); resta -= q; }
    return { ...x, media_dia: Math.round(x.media_dia * 100) / 100, carteira: cartP, cobertura: cobD, alvo, na_area: s.area, fora: s.fora, zerado: s.zerado,
      falta, repor, sem_saldo: Math.max(0, falta - repor), devolver, de, para: [] as { pos: string; q: number }[],
      pos_area: s.posArea.sort((a, b) => b.q - a.q).map((p) => p.pos).slice(0, 5), area_pos: s.posArea };
  });
  // capacidade: se informada, entra primeiro quem vende mais
  let espaco: number | null = null;
  if (capArea != null) {
    const dev = L.reduce((t, x) => t + x.devolver, 0);
    espaco = Math.max(0, capArea - capBloq - (areaTotal - dev));
    let livre = espaco;
    // sem espaço para tudo: primeiro o mínimo de cada SKU (o picking sair da área), depois a cobertura de quem vende mais
    const fila = L.filter((y) => y.repor > 0).sort((a, b) => b.media_dia - a.media_dia || b.carteira - a.carteira);
    const q1 = new Map<string, number>();
    for (const x of fila) { const m = Math.min(x.repor, Math.max(0, Math.min(x.alvo, cfg.minimo_sku) - x.na_area)), q = Math.min(m, livre); q1.set(x.sku, q); livre -= q; }
    for (const x of fila) {
      const m = Math.min(x.repor, Math.max(0, Math.min(x.alvo, cfg.minimo_sku) - x.na_area)), extra = Math.min(x.repor - m, livre); livre -= extra;
      const q = (q1.get(x.sku) || 0) + extra; (x as any).sem_espaco = x.repor - q;
      if (q < x.repor) { x.repor = q; let r = q; x.de = x.de.map((o: { pos: string; q: number }) => { const k = Math.min(o.q, r); r -= k; return { ...o, q: k }; }).filter((o: { pos: string; q: number }) => o.q > 0); }
    }
  }
  // ONDE guardar: com mapa, posição a posição (o mesmo SKU fica junto de onde já está). Andar por curva: A → 2, depois 1, depois 3;
  // B → 1, 2, 3; C → 3, 2, 1. Dentro do andar, na ordem das linhas do mapa e do prédio menor para o maior.
  // sem mapa (área de uma posição só, como Cacal e D'Rosa), o próprio endereço da área.
  const amostra = [...posAreaSet][0] || '';
  const rotPos = (r: number, p: number, a: number) => amostra && posRS(amostra).rua != null
    ? amostra.replace(/((?:^|-)(?:RUA|R))\d+(?=-|$)/, `$1${r}`).replace(/((?:^|-)P)\d+(?=-|$)/, `$1${p}`).replace(/((?:^|-)A)\d+(?=-|$)/, `$1${a}`)
    : `RUA${r}-P${p}-A${a}`;
  const ocup: { rua: number; predio: number; andar: number; cap: number; ordem: number; atual: number; sai: number; entra: number; pos: string; bloqueio: string | null }[] = [];
  if (MAPA.length) {
    const ix = new Map<string, typeof ocup[number]>();
    const BLQ = bloqueiosRS(cfg.bloqueios);
    const bloq = (m: { rua: number; predio: number; andar: number }) => BLQ.find((b) => (!b.rua || b.rua.has(m.rua)) && (!b.predio || b.predio.has(m.predio)) && (!b.andar || b.andar.has(m.andar)))?.txt || null;
    for (const m of MAPA) { const o = { ...m, atual: 0, sai: 0, entra: 0, pos: rotPos(m.rua, m.predio, m.andar), bloqueio: bloq(m) }; ocup.push(o); ix.set(`${m.rua}|${m.predio}|${m.andar}`, o); }
    const k = (path: string) => { const p = posRS(path); return `${p.rua}|${p.predio}|${p.andar}`; };
    for (const x of L) for (const a of x.area_pos) { const o = ix.get(k(a.pos)); if (o) o.atual += a.q; }
    for (const x of L.filter((y) => y.devolver > 0)) { let r = x.devolver; for (const a of [...x.area_pos].sort((p, q) => q.q - p.q)) { if (r <= 0) break; const o = ix.get(k(a.pos)); const q = Math.min(r, a.q); if (o) o.sai += q; r -= q; } }
    const livre = (o: typeof ocup[number]) => o.bloqueio ? 0 : o.cap - o.atual + o.sai - o.entra;
    for (const x of L.filter((y) => y.repor > 0).sort((a, b) => b.media_dia - a.media_dia || b.carteira - a.carteira)) {
      let r = x.repor;
      const ja = new Set(x.area_pos.map((a: { pos: string; q: number }) => k(a.pos)));
      const ordemAndar = ANDAR_CURVA_RS[x.curva] || [3, 2, 1], ia = (a: number) => { const i = ordemAndar.indexOf(a); return i < 0 ? 9 : i; };
      const pref = (o: typeof ocup[number]) => (ja.has(`${o.rua}|${o.predio}|${o.andar}`) ? 0 : 10) + ia(o.andar);
      for (const o of [...ocup].sort((a, b) => pref(a) - pref(b) || a.ordem - b.ordem || a.predio - b.predio)) {
        if (r <= 0) break; const q = Math.min(r, livre(o)); if (q <= 0) continue;
        o.entra += q; r -= q; const ex = x.para.find((p: { pos: string; q: number }) => p.pos === o.pos); if (ex) ex.q += q; else x.para.push({ pos: o.pos, q });
      }
      if (r > 0) x.para.push({ pos: '(sem posição livre)', q: r });
    }
  } else if (cfg.areas.length) for (const x of L) if (x.repor > 0) x.para = [{ pos: x.pos_area[0] || cfg.areas[0], q: x.repor }];
  const AB = L.filter((x) => x.curva === 'A' || x.curva === 'B');
  const comEstq = L.filter((x) => x.na_area + x.fora > 0);
  // indicador: dos pares vendidos no período, quantos são de SKU que hoje tem saldo na área (proxy de "o picking sai do bloco")
  const vendidoComArea = L.filter((x) => x.na_area > 0).reduce((t, x) => t + x.pares_periodo, 0);
  const kpi = {
    skus_a: L.filter((x) => x.curva === 'A').length, skus_b: L.filter((x) => x.curva === 'B').length,
    ab_cobertos: AB.filter((x) => x.na_area >= x.alvo).length, ab_total: AB.length,
    skus_estoque: comEstq.length, skus_na_area: comEstq.filter((x) => x.na_area > 0).length, skus_na_area_depois: comEstq.filter((x) => x.na_area - x.devolver + x.repor > 0).length, minimo_sku: cfg.minimo_sku,
    skus_c: L.filter((x) => x.curva === 'C').length, skus_s: L.filter((x) => x.curva === 'S').length,
    linhas_repor: L.filter((x) => x.repor > 0).length, pares_repor: L.reduce((t, x) => t + x.repor, 0),
    sem_saldo: L.filter((x) => x.sem_saldo > 0).length, linhas_devolver: L.filter((x) => x.devolver > 0).length, pares_devolver: L.reduce((t, x) => t + x.devolver, 0),
    area_pares: areaTotal, area_posicoes: posAreaSet.size, capacidade: capArea, capacidade_bloqueada: capBloq, espaco,
    pares_sem_espaco: L.reduce((t, x) => t + ((x as any).sem_espaco || 0), 0),
    pct_vendido_area: totalPares ? Math.round(vendidoComArea / totalPares * 1000) / 10 : null, pares_periodo: totalPares,
  };
  const [fd] = await sql`select min(data_venda)::text as d from operacoes.is_itens_full where cnpj_id = ${loja}`;
  return { loja, hoje, dias, janelas, historico, full: fullInfo, full_desde: fd?.d || null, api_desde: apiIni?.d || null, base_salva: salvaRS, base_info: baseInfo, estoque_info: estoqueInfo, carteira_info: carteiraInfo, pedidos_api_em: ultApi?.em || null, dias_com_dado: cob?.dias_com_dado || 0, base, mes_base: mesBase, meses_seenc: meses, dias_base: diasDado, primeiro_dia: cob?.primeiro || null, config: cfg, estoque: sync || null, atualizando: pend || null,
    credencial: false, kpi, ocupacao: ocup, linhas: L.filter((x) => x.curva !== 'S' || x.na_area > 0 || x.repor > 0 || x.sem_saldo > 0).map(({ area_pos: _a, ...x }) => x) };
}

// ================= Gestão - Insumos (Logística) =================
// Cadastro de insumos (com QR Code na prateleira), entradas com custo (preço médio), saídas e inventário (contagem).
const CAMPOS_INS = ['nome', 'categoria', 'unidade', 'embalagem', 'fator_compra', 'medidas', 'especificacao', 'fornecedor', 'fornecedor_cod', 'local', 'minimo'] as const;
const numIns = (v: unknown, nome: string, { min = 0, vazio = true } = {}) => {
  if (v === null || v === undefined || String(v).trim() === '') { if (vazio) return null; throw new Erro(400, `Informe ${nome}`); }
  const n = typeof v === 'number' ? v : Number(String(v).trim().replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < min || n > 1e9) throw new Erro(400, `${nome} inválido`); return Math.round(n * 1e4) / 1e4; };
const txtIns = (v: unknown, max = 300) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, max) || null;
const fotoIns = (v: unknown, max: number) => { if (v === null || v === '') return null; const s = String(v);
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)) throw new Erro(400, 'Foto inválida'); if (s.length > max) throw new Erro(400, 'Foto grande demais'); return s; };
const itemIns = (r: any) => ({ ...r, id: Number(r.id), saldo: Number(r.saldo), minimo: r.minimo == null ? null : Number(r.minimo), fator_compra: r.fator_compra == null ? null : Number(r.fator_compra),
  custo_medio: r.custo_medio == null ? null : Number(r.custo_medio), ultimo_custo: r.ultimo_custo == null ? null : Number(r.ultimo_custo) });
const linhaMovIns = (m: any) => ({ ...m, id: Number(m.id), item_id: Number(m.item_id), qtd: Number(m.qtd), contado: m.contado == null ? null : Number(m.contado), saldo_antes: Number(m.saldo_antes),
  saldo_depois: Number(m.saldo_depois), qtd_nf: m.qtd_nf == null ? null : Number(m.qtd_nf), custo_unit: m.custo_unit == null ? null : Number(m.custo_unit), cm_antes: m.cm_antes == null ? null : Number(m.cm_antes), cm_depois: m.cm_depois == null ? null : Number(m.cm_depois) });
async function listarIns() {
  const I = await sql`select id, codigo, nome, categoria, unidade, embalagem, fator_compra, medidas, especificacao, fornecedor, fornecedor_cod, local, minimo, foto_mini,
      saldo, custo_medio, ultimo_custo, ultima_entrada::text, ultima_contagem::text, ativo, atualizado_em from operacoes.ins_itens order by ativo desc, codigo`;
  // consumo: entre as duas últimas contagens de cada item (saldo anterior + entradas − saídas − contado), por dia
  const C = await sql`with inv as (select item_id, id, data, saldo_depois, row_number() over (partition by item_id order by data desc, id desc) as rn from operacoes.ins_movs where tipo = 'inventario'),
      a as (select item_id, id, data, saldo_depois from inv where rn = 1), b as (select item_id, id, data, saldo_depois from inv where rn = 2)
    select a.item_id, b.data::text as de, a.data::text as ate, (a.data - b.data) as dias,
      (b.saldo_depois + coalesce((select sum(m.qtd) from operacoes.ins_movs m where m.item_id = a.item_id and m.tipo in ('entrada', 'saida', 'ajuste') and m.id > b.id and m.id < a.id), 0) - a.saldo_depois)::float as consumo
    from a join b on b.item_id = a.item_id where a.data > b.data`;
  const cons = new Map((C as any[]).map((c) => [Number(c.item_id), { de: c.de, ate: c.ate, dias: c.dias, consumo: c.consumo, por_dia: c.consumo / c.dias }]));
  return { hoje: hojeBRT(), itens: (I as any[]).map((r) => ({ ...itemIns(r), consumo: cons.get(Number(r.id)) || null })) };
}
async function itemGetIns(id: unknown, codigo: unknown) {
  const [r] = Number(id) ? await sql`select *, ultima_entrada::text, ultima_contagem::text from operacoes.ins_itens where id = ${Number(id)}`
    : await sql`select *, ultima_entrada::text, ultima_contagem::text from operacoes.ins_itens where upper(codigo) = ${String(codigo || '').trim().toUpperCase()}`;
  if (!r) throw new Erro(404, 'Insumo não encontrado');
  const M = await sql`select id, item_id, tipo, data::text, qtd, contado, saldo_antes, saldo_depois, custo_unit, cm_antes, cm_depois, nf, fornecedor, pedido, lote, qtd_nf, so_custo, obs, feito_em, por
    from operacoes.ins_movs where item_id = ${r.id} order by id desc limit 200`;
  return { item: itemIns(r), movs: (M as any[]).map(linhaMovIns) };
}
async function salvarItemIns(eu: Usuario, b: any) {
  const v: any = {};
  for (const c of CAMPOS_INS) v[c] = c === 'minimo' ? numIns(b[c], 'Estoque mínimo') : c === 'fator_compra' ? numIns(b[c], 'Quantidade por embalagem', { min: 0.001 }) : txtIns(b[c], c === 'especificacao' ? 1000 : 200);
  if (!v.nome) throw new Erro(400, 'Informe o nome do insumo'); v.unidade ||= 'un';
  if (v.embalagem && !v.fator_compra) throw new Erro(400, 'Informe quantas unidades vêm na embalagem de compra');
  const id = Number(b.id) || null, temFoto = b.foto !== undefined;
  const foto = temFoto ? fotoIns(b.foto, 400_000) : undefined, mini = temFoto ? (b.foto ? fotoIns(b.foto_mini, 60_000) : null) : undefined;
  let codigo = txtIns(b.codigo, 30)?.toUpperCase().replace(/\s+/g, '-') || null;
  if (codigo && !/^[A-Z0-9][A-Z0-9._-]*$/.test(codigo)) throw new Erro(400, 'Código: use só letras, números, ponto, hífen e sublinhado');
  return await sql.begin(async (tx: any) => {
    if (id) {
      const [a] = await tx`select * from operacoes.ins_itens where id = ${id} for update`; if (!a) throw new Erro(404, 'Insumo não encontrado');
      if (codigo && codigo !== a.codigo) { const [d] = await tx`select 1 from operacoes.ins_itens where upper(codigo) = ${codigo} and id <> ${id}`; if (d) throw new Erro(409, `O código ${codigo} já existe`); }
      const ativo = b.ativo === undefined ? a.ativo : !!b.ativo;
      const [r] = await tx`update operacoes.ins_itens set codigo = ${codigo || a.codigo}, nome = ${v.nome}, categoria = ${v.categoria}, unidade = ${v.unidade}, embalagem = ${v.embalagem}, fator_compra = ${v.fator_compra},
          medidas = ${v.medidas}, especificacao = ${v.especificacao}, fornecedor = ${v.fornecedor}, fornecedor_cod = ${v.fornecedor_cod}, local = ${v.local}, minimo = ${v.minimo}, ativo = ${ativo},
          foto = ${temFoto ? foto : a.foto}, foto_mini = ${temFoto ? mini : a.foto_mini}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id} returning id, codigo`;
      await auditar(eu.login, 'insumos.item', r.codigo, { ...a, foto: !!a.foto, foto_mini: undefined }, { ...v, codigo: r.codigo, ativo, foto: temFoto ? !!foto : !!a.foto }, tx);
      return { ok: true, id: Number(r.id), codigo: r.codigo };
    }
    if (!codigo) { const [m] = await tx`select coalesce(max(substring(codigo from '^INS-(\\d+)$')::int), 0) + 1 as n from operacoes.ins_itens`; codigo = `INS-${String(m.n).padStart(4, '0')}`; }
    else { const [d] = await tx`select 1 from operacoes.ins_itens where upper(codigo) = ${codigo}`; if (d) throw new Erro(409, `O código ${codigo} já existe`); }
    const [r] = await tx`insert into operacoes.ins_itens (codigo, nome, categoria, unidade, embalagem, fator_compra, medidas, especificacao, fornecedor, fornecedor_cod, local, minimo, foto, foto_mini, criado_por, atualizado_por)
      values (${codigo}, ${v.nome}, ${v.categoria}, ${v.unidade}, ${v.embalagem}, ${v.fator_compra}, ${v.medidas}, ${v.especificacao}, ${v.fornecedor}, ${v.fornecedor_cod}, ${v.local}, ${v.minimo},
        ${foto ?? null}, ${mini ?? null}, ${eu.login}, ${eu.login}) returning id, codigo`;
    await auditar(eu.login, 'insumos.item.novo', r.codigo, null, { ...v, codigo: r.codigo }, tx);
    return { ok: true, id: Number(r.id), codigo: r.codigo };
  });
}
// lançamento: entrada (soma; com custo recalcula o preço médio), saída (tira), inventário (saldo = contado)
// entrada de um item dentro de uma transação. so_custo = NF antiga só para histórico de custo: não soma no saldo.
// Preço médio: entrada que soma, com custo → média ponderada com o saldo. NF antiga (só custo) → enquanto o insumo não tiver
// nenhuma entrada real com custo, o preço médio é a média ponderada das NFs antigas; depois disso, elas não mexem mais nele.
async function entradaInsTx(tx: any, eu: Usuario, e: { item_id: number; data: string; qtd: number; custo: number | null; nf: string | null; fornecedor: string | null; pedido: string | null; lote: string | null; obs: string | null; so_custo: boolean; repetir?: boolean }) {
  const [it] = await tx`select id, codigo, saldo, custo_medio, ativo, ultima_contagem::text from operacoes.ins_itens where id = ${e.item_id} for update`;
  if (!it) throw new Erro(404, 'Insumo não encontrado'); if (!it.ativo) throw new Erro(400, `${it.codigo} está inativo: reative no cadastro antes de lançar`);
  if (!e.so_custo && it.ultima_contagem && e.data < it.ultima_contagem)
    throw new Erro(400, `${it.codigo}: a NF é de ${e.data.split('-').reverse().join('/')}, antes da última contagem (${it.ultima_contagem.split('-').reverse().join('/')}), que já inclui esse material. Marque "NF antiga: não somar no estoque".`);
  if (e.nf && !e.repetir) { const [d] = await tx`select data::text from operacoes.ins_movs where item_id = ${it.id} and tipo = 'entrada' and upper(nf) = ${e.nf.toUpperCase()}
      and coalesce(upper(fornecedor), '') = ${(e.fornecedor || '').toUpperCase()} limit 1`;
    if (d) throw new Erro(409, `${it.codigo}: a NF ${e.nf}${e.fornecedor ? ` de ${e.fornecedor}` : ''} já foi lançada (${d.data.split('-').reverse().join('/')}).`); }
  const sa = Number(it.saldo), cm = it.custo_medio == null ? null : Number(it.custo_medio), q = e.qtd;
  let cm2 = cm, delta = 0;
  if (!e.so_custo) { delta = q; if (e.custo != null) cm2 = cm == null || sa <= 0 ? e.custo : (sa * cm + q * e.custo) / (sa + q); }
  else if (e.custo != null) {
    const [real] = await tx`select 1 from operacoes.ins_movs where item_id = ${it.id} and tipo = 'entrada' and not so_custo and custo_unit is not null limit 1`;
    if (!real) { const [h] = await tx`select coalesce(sum(qtd_nf * custo_unit), 0)::float as v, coalesce(sum(qtd_nf), 0)::float as q from operacoes.ins_movs
        where item_id = ${it.id} and tipo = 'entrada' and so_custo and custo_unit is not null and qtd_nf > 0`;
      cm2 = (h.v + q * e.custo) / (h.q + q); }
  }
  const sd = Math.round((sa + delta) * 1000) / 1000;
  const [m] = await tx`insert into operacoes.ins_movs (item_id, tipo, data, qtd, qtd_nf, so_custo, saldo_antes, saldo_depois, custo_unit, cm_antes, cm_depois, nf, fornecedor, pedido, lote, obs, por)
    values (${it.id}, 'entrada', ${e.data}::date, ${delta}, ${q}, ${e.so_custo}, ${sa}, ${sd}, ${e.custo}, ${cm}, ${cm2}, ${e.nf}, ${e.fornecedor}, ${e.pedido}, ${e.lote}, ${e.obs}, ${eu.login}) returning id`;
  // último custo = o da entrada com custo de data mais recente (uma NF antiga não passa na frente de uma compra nova)
  await tx`update operacoes.ins_itens set saldo = ${sd}, custo_medio = ${cm2},
      ultimo_custo = (select custo_unit from operacoes.ins_movs where item_id = ${it.id} and tipo = 'entrada' and custo_unit is not null order by data desc, id desc limit 1),
      ultima_entrada = greatest(coalesce(ultima_entrada, ${e.data}::date), ${e.data}::date), atualizado_em = now(), atualizado_por = ${eu.login} where id = ${it.id}`;
  return { id: Number(m.id), codigo: it.codigo, saldo: sd, custo_medio: cm2 };
}
const dataEntradaIns = (v: unknown) => { const hoje = hojeBRT(), d = ehDia(v) ? String(v) : hoje;
  if (d > hoje || d < addDias(hoje, -1100)) throw new Erro(400, 'Data inválida (de hoje até 3 anos atrás)'); return d; };
const camposEntradaIns = (b: any, x: any = {}) => ({ nf: txtIns(x.nf ?? b.nf, 40), fornecedor: txtIns(x.fornecedor ?? b.fornecedor, 120), pedido: txtIns(x.pedido ?? b.pedido, 60),
  lote: txtIns(x.lote ?? b.lote, 60), obs: txtIns(x.obs ?? b.obs, 300), so_custo: !!(x.so_custo ?? b.so_custo), repetir: !!b.repetir });
async function lancarIns(eu: Usuario, b: any) {
  const tipo = String(b.tipo || ''); if (!['entrada', 'saida', 'inventario'].includes(tipo)) throw new Erro(400, 'Tipo de lançamento inválido');
  const q = numIns(tipo === 'inventario' ? b.contado : b.qtd, tipo === 'inventario' ? 'a quantidade contada' : 'a quantidade', { vazio: false });
  if (tipo !== 'inventario' && !(q! > 0)) throw new Erro(400, 'A quantidade precisa ser maior que zero');
  if (tipo === 'entrada') { const data = dataEntradaIns(b.data), custo = numIns(b.custo_unit, 'Custo unitário');
    return await sql.begin(async (tx: any) => ({ ok: true, ...(await entradaInsTx(tx, eu, { item_id: Number(b.item_id), data, qtd: q!, custo, ...camposEntradaIns(b) })) })); }
  const hoje = hojeBRT(), data = ehDia(b.data) ? String(b.data) : hoje;
  if (data > hoje || data < addDias(hoje, -120)) throw new Erro(400, 'Data inválida (de hoje até 120 dias atrás)');
  return await sql.begin(async (tx: any) => {
    const [it] = await tx`select id, codigo, saldo, custo_medio, ativo from operacoes.ins_itens where id = ${Number(b.item_id)} for update`;
    if (!it) throw new Erro(404, 'Insumo não encontrado'); if (!it.ativo) throw new Erro(400, 'Insumo inativo: reative no cadastro antes de lançar');
    const sa = Number(it.saldo), cm = it.custo_medio == null ? null : Number(it.custo_medio);
    const delta = tipo === 'saida' ? -q! : q! - sa, sd = Math.round((sa + delta) * 1000) / 1000;
    if (sd < 0) throw new Erro(400, `Saída maior que o saldo (${sa})`);
    const [m] = await tx`insert into operacoes.ins_movs (item_id, tipo, data, qtd, contado, saldo_antes, saldo_depois, cm_antes, cm_depois, obs, por)
      values (${it.id}, ${tipo}, ${data}::date, ${delta}, ${tipo === 'inventario' ? q : null}, ${sa}, ${sd}, ${cm}, ${cm}, ${txtIns(b.obs, 300)}, ${eu.login}) returning id`;
    await tx`update operacoes.ins_itens set saldo = ${sd},
        ultima_contagem = case when ${tipo === 'inventario'} then greatest(coalesce(ultima_contagem, ${data}::date), ${data}::date) else ultima_contagem end,
        atualizado_em = now(), atualizado_por = ${eu.login} where id = ${it.id}`;
    return { ok: true, id: Number(m.id), saldo: sd, custo_medio: cm };
  });
}
// NF com vários itens de uma vez (o jeito rápido de lançar NFs antigas): tudo ou nada
async function lancarNfIns(eu: Usuario, b: any) {
  const data = dataEntradaIns(b.data), L = Array.isArray(b.itens) ? b.itens : [];
  if (!L.length) throw new Erro(400, 'Inclua ao menos um item na NF'); if (L.length > 200) throw new Erro(400, 'No máximo 200 itens por NF');
  const linhas = L.map((x: any, k: number) => { const q = numIns(x.qtd, `a quantidade da linha ${k + 1}`, { vazio: false })!; if (!(q > 0)) throw new Erro(400, `Linha ${k + 1}: quantidade precisa ser maior que zero`);
    return { item_id: Number(x.item_id), data, qtd: q, custo: numIns(x.custo_unit, `Custo da linha ${k + 1}`), ...camposEntradaIns(b, { lote: x.lote }) }; });
  if (new Set(linhas.map((l: any) => l.item_id)).size < linhas.length && !b.repetir) throw new Erro(400, 'O mesmo insumo aparece em mais de uma linha: junte as linhas (ou lotes diferentes, lance em separado)');
  return await sql.begin(async (tx: any) => {
    const R = []; for (const l of linhas) R.push(await entradaInsTx(tx, eu, l));
    await auditar(eu.login, 'insumos.nf', `NF ${linhas[0].nf || 's/n'}`, null, { data, fornecedor: linhas[0].fornecedor, pedido: linhas[0].pedido, so_custo: linhas[0].so_custo, itens: R.map((r) => r.codigo) }, tx);
    return { ok: true, lancados: R.length };
  });
}
// Recalcula o item refazendo todos os lançamentos na ordem em que foram feitos (saldo e preço médio de cada um).
// É o que permite editar ou excluir qualquer lançamento, não só o último. Mesmas regras do lançamento:
// contagem = saldo passa a ser o contado; saída tira; entrada soma (com custo → média ponderada);
// NF antiga (só custo) não soma e só define o preço médio enquanto não houver entrada real com custo.
async function recalcularIns(tx: any, itemId: number) {
  const [it] = await tx`select id, codigo from operacoes.ins_itens where id = ${itemId} for update`; if (!it) return;
  const M = await tx`select id, tipo, data::text as data, qtd, qtd_nf, contado, custo_unit, so_custo from operacoes.ins_movs where item_id = ${itemId} order by id`;
  let sa = 0, cm: number | null = null, real = false, hv = 0, hq = 0, ultInv = '';
  const br = (d: string) => d.split('-').reverse().join('/');
  for (const m of M as any[]) {
    const sa0 = sa, cm0 = cm, c = m.custo_unit == null ? null : Number(m.custo_unit); let delta = 0;
    if (m.tipo === 'inventario') { delta = Number(m.contado) - sa; ultInv = m.data > ultInv ? m.data : ultInv; }
    else if (m.tipo === 'saida' || m.tipo === 'ajuste') delta = Number(m.qtd);
    else if (m.tipo === 'entrada') {
      const q = Number(m.qtd_nf ?? m.qtd);
      if (m.so_custo) { if (c != null && q > 0) { hv += q * c; hq += q; if (!real) cm = hv / hq; } }
      else { if (ultInv && m.data < ultInv) throw new Erro(400, `${it.codigo}: a entrada de ${br(m.data)} fica antes da contagem de ${br(ultInv)}, que já inclui esse material. Marque "NF antiga: não somar no estoque" ou corrija a data.`);
        delta = q; if (c != null) { cm = cm == null || sa <= 0 ? c : (sa * cm + q * c) / (sa + q); real = true; } }
    }
    sa = Math.round((sa + delta) * 1000) / 1000;
    if (sa < 0) throw new Erro(400, `${it.codigo}: com essa alteração o saldo ficaria negativo no lançamento de ${br(m.data)}`);
    await tx`update operacoes.ins_movs set qtd = ${delta}, saldo_antes = ${sa0}, saldo_depois = ${sa}, cm_antes = ${cm0}, cm_depois = ${cm} where id = ${m.id}`;
  }
  await tx`update operacoes.ins_itens set saldo = ${sa}, custo_medio = ${cm},
      ultimo_custo = (select custo_unit from operacoes.ins_movs where item_id = ${itemId} and tipo = 'entrada' and custo_unit is not null order by data desc, id desc limit 1),
      ultima_entrada = (select max(data) from operacoes.ins_movs where item_id = ${itemId} and tipo = 'entrada'),
      ultima_contagem = (select max(data) from operacoes.ins_movs where item_id = ${itemId} and tipo = 'inventario'), atualizado_em = now() where id = ${itemId}`;
}
const dupNfIns = async (tx: any, itemId: number, nf: string | null, forn: string | null, foraIds: number[]) => {
  if (!nf) return; const [d] = await tx`select i.codigo from operacoes.ins_movs m join operacoes.ins_itens i on i.id = m.item_id where m.item_id = ${itemId} and m.tipo = 'entrada'
    and upper(m.nf) = ${nf.toUpperCase()} and coalesce(upper(m.fornecedor), '') = ${(forn || '').toUpperCase()} and not (m.id = any(${foraIds.length ? foraIds : [0]}::bigint[])) limit 1`;
  if (d) throw new Erro(409, `${d.codigo}: a NF ${nf}${forn ? ` de ${forn}` : ''} já está lançada em outro lançamento.`); };
// editar um lançamento qualquer (entrada, saída ou contagem)
async function editarMovIns(eu: Usuario, b: any) {
  return await sql.begin(async (tx: any) => {
    const [m] = await tx`select m.*, m.data::text as data, i.codigo from operacoes.ins_movs m join operacoes.ins_itens i on i.id = m.item_id where m.id = ${Number(b.id)}`;
    if (!m) throw new Erro(404, 'Lançamento não encontrado (atualize a tela)');
    const data = m.tipo === 'entrada' ? dataEntradaIns(b.data ?? m.data) : (() => { const h = hojeBRT(), d = ehDia(b.data) ? String(b.data) : m.data; if (d > h || d < addDias(h, -1100)) throw new Erro(400, 'Data inválida'); return d; })();
    const v: any = { data, obs: b.obs === undefined ? m.obs : txtIns(b.obs, 300) };
    if (m.tipo === 'inventario') { v.contado = numIns(b.contado ?? m.contado, 'a quantidade contada', { vazio: false }); }
    else if (m.tipo === 'saida') { const q = numIns(b.qtd ?? -Number(m.qtd), 'a quantidade', { vazio: false })!; if (!(q > 0)) throw new Erro(400, 'A quantidade precisa ser maior que zero'); v.qtd = -q; }
    else if (m.tipo === 'entrada') { const q = numIns(b.qtd ?? m.qtd_nf ?? m.qtd, 'a quantidade', { vazio: false })!; if (!(q > 0)) throw new Erro(400, 'A quantidade precisa ser maior que zero');
      const e = camposEntradaIns({ nf: m.nf, fornecedor: m.fornecedor, pedido: m.pedido, lote: m.lote, so_custo: m.so_custo, ...b });
      Object.assign(v, { qtd_nf: q, custo_unit: b.custo_unit === undefined ? m.custo_unit : numIns(b.custo_unit, 'Custo unitário'), nf: e.nf, fornecedor: e.fornecedor, pedido: e.pedido, lote: e.lote, so_custo: e.so_custo });
      await dupNfIns(tx, Number(m.item_id), v.nf, v.fornecedor, [Number(m.id)]); }
    else throw new Erro(400, 'Esse lançamento não pode ser editado');
    await tx`update operacoes.ins_movs set data = ${v.data}::date, obs = ${v.obs}, contado = ${v.contado ?? m.contado}, qtd = ${v.qtd ?? m.qtd}, qtd_nf = ${v.qtd_nf ?? m.qtd_nf},
        custo_unit = ${v.custo_unit === undefined ? m.custo_unit : v.custo_unit}, nf = ${v.nf === undefined ? m.nf : v.nf}, fornecedor = ${v.fornecedor === undefined ? m.fornecedor : v.fornecedor},
        pedido = ${v.pedido === undefined ? m.pedido : v.pedido}, lote = ${v.lote === undefined ? m.lote : v.lote}, so_custo = ${v.so_custo ?? m.so_custo} where id = ${m.id}`;
    await recalcularIns(tx, Number(m.item_id));
    await auditar(eu.login, 'insumos.lancamento.editar', m.codigo, linhaMovIns(m), v, tx);
    return { ok: true };
  });
}
// excluir qualquer lançamento (o saldo e o preço médio são refeitos)
async function excluirMovIns(eu: Usuario, b: any) {
  return await sql.begin(async (tx: any) => {
    const [m] = await tx`select m.*, i.codigo from operacoes.ins_movs m join operacoes.ins_itens i on i.id = m.item_id where m.id = ${Number(b.id)}`;
    if (!m) throw new Erro(404, 'Lançamento não encontrado (atualize a tela)');
    await tx`delete from operacoes.ins_movs where id = ${m.id}`; await recalcularIns(tx, Number(m.item_id));
    await auditar(eu.login, 'insumos.lancamento.excluir', m.codigo, linhaMovIns(m), null, tx);
    return { ok: true };
  });
}
// NF inteira: as linhas de entrada com o mesmo nº de NF e fornecedor
async function nfGetIns(nf: unknown, forn: unknown) {
  const n = txtIns(nf, 40); if (!n) throw new Erro(400, 'Informe o nº da NF');
  const M = await sql`select m.id, m.item_id, i.codigo, i.nome, i.unidade, i.embalagem, i.fator_compra, m.data::text as data, m.qtd, m.qtd_nf, m.custo_unit, m.nf, m.fornecedor, m.pedido, m.lote, m.so_custo, m.obs, m.por, m.feito_em
    from operacoes.ins_movs m join operacoes.ins_itens i on i.id = m.item_id where m.tipo = 'entrada' and upper(m.nf) = ${n.toUpperCase()} and coalesce(upper(m.fornecedor), '') = ${(txtIns(forn, 120) || '').toUpperCase()} order by m.id`;
  if (!M.length) throw new Erro(404, 'NF não encontrada');
  return { linhas: (M as any[]).map((m) => ({ ...linhaMovIns(m), codigo: m.codigo, nome: m.nome, unidade: m.unidade, embalagem: m.embalagem, fator_compra: m.fator_compra == null ? null : Number(m.fator_compra) })) };
}
async function editarNfIns(eu: Usuario, b: any) {
  const data = dataEntradaIns(b.data), cab = camposEntradaIns(b), L = Array.isArray(b.linhas) ? b.linhas : [];
  if (!L.length) throw new Erro(400, 'Nenhuma linha');
  return await sql.begin(async (tx: any) => {
    const novos = L.filter((l: any) => l.novo), Lx = L.filter((l: any) => !l.novo);
    const ids = Lx.map((l: any) => Number(l.id)), A = ids.length ? await tx`select m.*, m.data::text as data, i.codigo from operacoes.ins_movs m join operacoes.ins_itens i on i.id = m.item_id where m.id = any(${ids}::bigint[]) and m.tipo = 'entrada'` : [];
    if (A.length !== ids.length) throw new Erro(404, 'Alguma linha da NF não existe mais (atualize a tela)');
    if (new Set(novos.map((l: any) => Number(l.item_id))).size < novos.length) throw new Erro(400, 'O mesmo insumo aparece em mais de uma linha nova: junte as linhas');
    const itens = new Set<number>();
    for (const [k, l] of Lx.entries()) { const a = (A as any[]).find((x) => Number(x.id) === Number(l.id)); itens.add(Number(a.item_id));
      if (l.excluir) { await tx`delete from operacoes.ins_movs where id = ${a.id}`; continue; }
      const q = numIns(l.qtd, `a quantidade da linha ${k + 1}`, { vazio: false })!; if (!(q > 0)) throw new Erro(400, `Linha ${k + 1}: quantidade precisa ser maior que zero`);
      await dupNfIns(tx, Number(a.item_id), cab.nf, cab.fornecedor, ids);
      await tx`update operacoes.ins_movs set data = ${data}::date, nf = ${cab.nf}, fornecedor = ${cab.fornecedor}, pedido = ${cab.pedido}, so_custo = ${cab.so_custo},
          qtd_nf = ${q}, custo_unit = ${numIns(l.custo_unit, `Custo da linha ${k + 1}`)}, lote = ${txtIns(l.lote, 60)} where id = ${a.id}`; }
    // linhas incluídas na NF (item que faltou)
    for (const [k, l] of novos.entries()) {
      const [it] = await tx`select id, codigo, ativo from operacoes.ins_itens where id = ${Number(l.item_id)} for update`;
      if (!it) throw new Erro(404, `Linha nova ${k + 1}: insumo não encontrado`); if (!it.ativo) throw new Erro(400, `${it.codigo} está inativo: reative no cadastro antes de lançar`);
      const q = numIns(l.qtd, `a quantidade da linha nova ${k + 1}`, { vazio: false })!; if (!(q > 0)) throw new Erro(400, `Linha nova ${k + 1}: quantidade precisa ser maior que zero`);
      await dupNfIns(tx, Number(it.id), cab.nf, cab.fornecedor, ids);
      await tx`insert into operacoes.ins_movs (item_id, tipo, data, qtd, qtd_nf, so_custo, saldo_antes, saldo_depois, custo_unit, nf, fornecedor, pedido, lote, obs, por)
        values (${it.id}, 'entrada', ${data}::date, 0, ${q}, ${cab.so_custo}, 0, 0, ${numIns(l.custo_unit, `Custo da linha nova ${k + 1}`)}, ${cab.nf}, ${cab.fornecedor}, ${cab.pedido}, ${txtIns(l.lote, 60)}, ${cab.obs}, ${eu.login})`;
      itens.add(Number(it.id));
    }
    for (const i of itens) await recalcularIns(tx, i);
    await auditar(eu.login, 'insumos.nf.editar', `NF ${cab.nf || (A as any[])[0]?.nf || ''}`, (A as any[]).map(linhaMovIns), { data, ...cab, linhas: L }, tx);
    return { ok: true };
  });
}
async function movsIns(de: string, ate: string, tipo: string | null = null) {
  const M = await sql`select m.id, m.item_id, i.codigo, i.nome, i.unidade, m.tipo, m.data::text, m.qtd, m.contado, m.saldo_antes, m.saldo_depois, m.custo_unit, m.cm_antes, m.cm_depois, m.nf, m.fornecedor, m.pedido, m.lote, m.qtd_nf, m.so_custo, m.obs, m.feito_em, m.por
    from operacoes.ins_movs m join operacoes.ins_itens i on i.id = m.item_id where m.data between ${de}::date and ${ate}::date and (${tipo}::text is null or m.tipo = ${tipo}) order by m.data desc, m.id desc limit 5000`;
  return { movs: (M as any[]).map((m) => ({ ...linhaMovIns(m), codigo: m.codigo, nome: m.nome, unidade: m.unidade })) };
}

// ================= Gestão - Estoque (Logística) =================
// Visão de todo o estoque por endereço (o mesmo do Ressuprimento: última atualização completa de cada loja), busca de item
// e a folha do endereço (registro do inventário). Um endereço físico pode ter estoque de mais de uma loja: "todas" junta as três.
// loja: 'todas', uma loja ou várias separadas por vírgula (ex.: DIGOS,DROSA) — em texto ou lista
const lojasEST = (q: unknown) => { const v = (Array.isArray(q) ? q : String(q || 'todas').split(',')).map((x) => String(x).trim().toUpperCase()).filter(Boolean);
  if (!v.length || v.includes('TODAS')) return Object.keys(LOJAS_WEESU);
  for (const l of v) if (!LOJAS_WEESU[l]) throw new Erro(400, 'Loja inválida'); return [...new Set(v)]; };
async function syncsEST(lojas: string[]) {
  return (await sql`select distinct on (cnpj_id) id, cnpj_id, origem, por, coalesce(fim, inicio) as em, linhas from operacoes.rs_sync
    where status = 'ok' and cnpj_id = any(${lojas}::text[]) order by cnpj_id, id desc`) as any[];
}
// nome do produto: o do estoque e, se faltar, o dos pedidos / relatório de vendas
async function nomesEST(skus: string[]) {
  if (!skus.length) return new Map<string, string>();
  const N = await sql`select distinct on (sku) sku, produto from (
      select sku, nome as produto, 1 as o from operacoes.cad_produtos where sku = any(${skus}::text[]) and nome is not null
      union all select sku, produto, 2 from operacoes.rs_vendas where sku = any(${skus}::text[]) and produto is not null) t order by sku, o`;
  return new Map((N as any[]).map((n) => [n.sku, n.produto]));
}
// ---------- endereços cadastrados no Seenc (22/12) ----------
// Armazém de cada loja (número do AR dos endereços). 27/12: o "Galpão" da Digos virou "Padrão" no Seenc; o código do armazém (AR2)
// deve continuar, mas aceita AR1 também caso o Seenc tenha juntado. Cacal e D'Rosa: Padrão (AR1).
const ARMAZEM_END: Record<string, string[]> = { DIGOS: ['2', '1'], CACAL: ['1'], DROSA: ['1'] };
async function gravarEnderecosCad(eu: Usuario, b: any) {
  const loja = String(b.cnpj_id || b.loja || '').toUpperCase(); if (!['DIGOS', 'CACAL', 'DROSA'].includes(loja)) throw new Erro(400, 'Loja inválida');
  const L = Array.isArray(b.linhas) ? b.linhas : []; if (L.length > 20000) throw new Erro(400, 'No máximo 20.000 endereços por loja');
  const tx = (v: unknown, n = 40) => { const x = String(v ?? '').trim(); return x ? x.slice(0, n) : null; };
  const M = new Map<string, any>();
  for (const l of L) {
    const end = String(l.endereco || '').trim().toUpperCase().replace(/\s+/g, ''); if (!/^AR\d+-BL\d+-/.test(end)) continue;
    M.set(end, { cnpj_id: loja, endereco: end.slice(0, 60), predio: end.replace(/-AP?\d+$/, '').slice(0, 60), tipo: tx(l.tipo), armazem: tx(l.armazem, 10) || (end.match(/^AR(\d+)/) || [])[1] || null,
      ativo: !/inativ/i.test(String(l.status || 'Ativo')), bloco: tx(l.bloco, 10), rua: tx(l.rua, 10), num_predio: tx(l.predio, 10), andar: tx(l.andar, 10), apto: tx(l.apto, 10),
      permite_sep: tx(l.permite_sep), skus: Number.isFinite(+l.skus) && String(l.skus ?? '') !== '' ? Math.round(+l.skus) : null,
      unidades: Number.isFinite(+l.unidades) && String(l.unidades ?? '') !== '' ? +l.unidades : null });
  }
  const R = [...M.values()]; if (R.length < 20) throw new Erro(400, `O arquivo veio com só ${R.length} endereço(s) válido(s) (AR…-BL…): é a exportação de Endereços de estoque do Seenc?`);
  // o arquivo é do armazém certo desta loja? (os endereços começam com AR + número do armazém)
  const esp = ARMAZEM_END[loja] || [], noArm = R.filter((r) => esp.some((a) => String(r.endereco).startsWith(`AR${a}-`))).length;
  if (esp.length && noArm < R.length * 0.9) throw new Erro(400, `Os endereços não são do armazém esperado da ${loja} (AR${esp.join(' ou AR')}): ${R.length - noArm} de ${R.length} são de outro. Nada foi substituído.`);
  const ativos = R.filter((r) => r.ativo).length;
  const [ant] = await sql`select ativos from operacoes.est_enderecos_cargas where cnpj_id = ${loja} order by id desc limit 1`;
  if (ant?.ativos && ativos < ant.ativos * 0.5 && !b.forcar) throw new Erro(409, `O arquivo tem ${ativos} endereço(s) ativo(s), menos da metade da carga anterior (${ant.ativos}). Nada foi substituído: confira o arquivo.`);
  await sql.begin(async (t: any) => {
    await t`delete from operacoes.est_enderecos_cad where cnpj_id = ${loja}`;
    for (let i = 0; i < R.length; i += 2000)
      await t`insert into operacoes.est_enderecos_cad ${t(R.slice(i, i + 2000), 'cnpj_id', 'endereco', 'predio', 'tipo', 'armazem', 'ativo', 'bloco', 'rua', 'num_predio', 'andar', 'apto', 'permite_sep', 'skus', 'unidades')}`;
    await t`insert into operacoes.est_enderecos_cargas (cnpj_id, por, arquivo, linhas, ativos) values (${loja}, ${eu.login}, ${tx(b.arquivo, 150)}, ${R.length}, ${ativos})`;
  });
  await auditar(eu.login, 'estoque.enderecos', loja, null, { linhas: R.length, ativos, arquivo: tx(b.arquivo, 150) });
  return { ok: true, loja, linhas: R.length, ativos, predios: new Set(R.filter((r) => r.ativo).map((r) => r.predio)).size };
}
// 27/12: o Seenc mudou o formato dos endereços (Digos AR2 → AR1; apartamento "-A1" → "-AP1"). A Gestão - Estoque passa a comparar
// tudo pela forma canônica: sem o armazém (AR…) e com o apartamento como "-AP<n>" (o formato novo do Seenc). Assim estoque novo,
// cadastro, croqui e as fichas de inventário antigas (com AR2, AR1 ou sem AR; "-A1") se encontram no mesmo prédio/andar.
const canonEST = (p: unknown) => String(p ?? '').toUpperCase().trim().replace(/^AR\d+-/, '').replace(/-A(\d+)$/, '-AP$1');
const predioCanonEST = (p: unknown) => canonEST(p).replace(/-AP\d+$/, '');
const dedupPredEST = (L: any[]) => { const M = new Map<string, any>();
  for (const c of L) { const pr = predioCanonEST(c.endereco); M.set(`${c.loja}|${pr}`, { loja: c.loja, predio: pr }); } return [...M.values()]; };
async function visaoEST(lojaQ: unknown) {
  const lojas = lojasEST(lojaQ), S = await syncsEST(lojas), ids = S.map((x) => Number(x.id));
  const E0 = ids.length ? await sql`select s.cnpj_id as loja, e.path_endereco as pos, sum(e.estq_fisico)::float as pares, count(distinct e.sku)::int as skus,
      count(*) filter (where e.estq_fisico < 0)::int as negativos
    from operacoes.rs_estoque e join operacoes.rs_sync s on s.id = e.sync_id where e.sync_id = any(${ids}::bigint[]) group by 1, 2 having sum(e.estq_fisico) <> 0 or count(*) filter (where e.estq_fisico < 0) > 0` : [];
  const EM = new Map<string, any>();
  for (const e of E0 as any[]) { const pos = canonEST(e.pos), k = `${e.loja}|${pos}`, x = EM.get(k);
    if (x) { x.pares += e.pares; x.skus += e.skus; x.negativos += e.negativos; } else EM.set(k, { ...e, pos }); }
  const E = [...EM.values()];
  const T = ids.length ? await sql`select s.cnpj_id as loja, count(distinct e.sku) filter (where e.estq_fisico > 0)::int as skus, sum(e.estq_fisico) filter (where e.estq_fisico > 0)::float as pares
    from operacoes.rs_estoque e join operacoes.rs_sync s on s.id = e.sync_id where e.sync_id = any(${ids}::bigint[]) group by 1` : [];
  const A = await sql`select distinct on (s.cnpj_id) s.cnpj_id as loja, s.origem, s.status, s.inicio, s.atualizado_em, s.linhas, s.total, s.erro,
      (select json_build_object('erro', x.erro, 'em', x.inicio) from operacoes.rs_sync x where x.cnpj_id = s.cnpj_id and x.status = 'erro' and x.inicio > now() - interval '2 days'
        order by x.id desc limit 1) as erro_api
    from operacoes.rs_sync s where s.cnpj_id = any(${lojas}::text[]) order by s.cnpj_id, s.id desc`;
  const I0 = await sql`select distinct on (path_endereco) path_endereco as pos, lojas, inventariado_por, coalesce(data_inv, (feito_em at time zone 'America/Sao_Paulo')::date)::text as em, feito_por from operacoes.est_inventarios
    order by path_endereco, coalesce(data_inv, (feito_em at time zone 'America/Sao_Paulo')::date) desc, feito_em desc`;
  const IM = new Map<string, any>(); for (const i of I0 as any[]) { const pos = canonEST(i.pos), x = IM.get(pos); if (!x || i.em > x.em) IM.set(pos, { ...i, pos }); }
  // 29/12 (Douglas): o inventário feito direto no Seenc (Gerenciamento de inventários, trazido pelo robô de Ações de usuários) também conta
  // como último inventário do endereço — antes só valia a ficha registrada no portal (a Rua 2 do Bloco 4, inventariada em 24/12, aparecia
  // com a data de setembro). Fica a data mais recente entre as duas fontes.
  const IS = await sql`select cnpj_id as loja, endereco as pos, max(dia)::text as em, (array_agg(operador order by feito_em desc nulls last))[1] as por
    from operacoes.seenc_acoes where tipo = 'inventario' and cnpj_id = any(${lojas}::text[]) and endereco is not null and coalesce(operador, '') <> ''
      and endereco !~* '(^|-)BL0-RUA0-P0' group by 1, 2`;
  for (const i of IS as any[]) { const pos = canonEST(i.pos), x = IM.get(pos);
    if (!x || i.em > x.em) IM.set(pos, { pos, lojas: [i.loja], inventariado_por: i.por, em: i.em, feito_por: 'Seenc', seenc: true }); }
  const I = [...IM.values()];
  // prédios vazios também aparecem (o inventário no Seenc zera o prédio e ele sumia da lista, sem dar para registrar):
  // todos os prédios do croqui do bloco (Layout do galpão) e os endereços que já tiveram inventário, com 0 pares
  const predio = (p: string) => p.replace(/-AP?\d+$/, '');
  const comEst = new Set((E as any[]).map((e) => e.pos)), predComEst = new Set((E as any[]).map((e) => `${e.loja}|${predio(e.pos)}`));
  const arDoBloco: Record<string, Record<string, number>> = {};
  // (posições canônicas: sem AR)
  const vazios: any[] = [], ja = new Set<string>(), donoDe = await donosEST();
  // 22/12: loja com endereços cadastrados (Seenc) usa o cadastro: todos os prédios ATIVOS aparecem, com ou sem saldo.
  // Loja sem cadastro carregado continua com o croqui do Layout do galpão.
  const CG = await sql`select distinct on (cnpj_id) cnpj_id as loja, em, por, arquivo, linhas, ativos from operacoes.est_enderecos_cargas where cnpj_id = any(${lojas}::text[]) order by cnpj_id, id desc` as any[];
  const comCad = new Set(CG.map((c) => c.loja));
  const CAD = comCad.size ? dedupPredEST(await sql`select distinct cnpj_id as loja, endereco from operacoes.est_enderecos_cad where ativo and cnpj_id = any(${[...comCad]}::text[])` as any[]) : [];
  for (const c of CAD) { const k = `${c.loja}|${c.predio}`; if (predComEst.has(k) || ja.has(k)) continue; ja.add(k); vazios.push({ loja: c.loja, pos: c.predio, pares: 0, skus: 0, negativos: 0, vazio: true, cad: true }); }
  // 27/12: prédios INATIVOS no cadastro do Seenc (todos os endereços do prédio com Status inativo): aparecem, mas ficam fora do % de inventário
  const CADI0 = comCad.size ? await sql`select cnpj_id as loja, endereco, ativo from operacoes.est_enderecos_cad where cnpj_id = any(${[...comCad]}::text[])` as any[] : [];
  const atv = new Set(CADI0.filter((c) => c.ativo).map((c) => `${c.loja}|${predio(canonEST(c.endereco))}`));
  const CADI = dedupPredEST(CADI0.filter((c) => !c.ativo)).filter((c) => !atv.has(`${c.loja}|${c.predio}`));
  for (const c of CADI) { const k = `${c.loja}|${c.predio}`; if (predComEst.has(k) || ja.has(k)) continue; ja.add(k); vazios.push({ loja: c.loja, pos: c.predio, pares: 0, skus: 0, negativos: 0, vazio: true, cad: true, inativo: true }); }
  const LAY = await sql`select bloco, cnpj_id, desenho from operacoes.est_layouts`;
  for (const l of LAY as any[]) {
    const num = numBlocoEST(l.bloco);
    for (const p of (l.desenho?.posicoes || []) as any[]) {
      if (p?.rua == null || p?.predio == null) continue;
      const loja = p.loja || l.cnpj_id; if (!lojas.includes(loja) || comCad.has(loja)) continue;   // bloco dividido entre lojas: cada prédio diz de quem é
      const pos = `BL${num}-RUA${p.rua}-P${p.predio}`;
      if (predComEst.has(`${loja}|${pos}`) || ja.has(`${loja}|${pos}`)) continue;
      ja.add(`${loja}|${pos}`); vazios.push({ loja, pos, pares: 0, skus: 0, negativos: 0, vazio: true });
    }
  }
  for (const i of I as any[]) {
    const pos = String(i.pos), pr = predio(pos); if (comEst.has(pos)) continue;
    const dn = donoDe(pos);   // prédio com dono no croqui: só aparece na loja dona (antes, inventário registrado em "Todas as lojas" aparecia nas três)
    const ls = ((dn ? [dn] : i.lojas || []) as string[]).filter((x) => lojas.includes(x) && !predComEst.has(`${x}|${pr}`) && !ja.has(`${x}|${pos}`) && !ja.has(`${x}|${pr}`)); if (!ls.length) continue;
    for (const loja of ls) { ja.add(`${loja}|${pos}`); vazios.push({ loja, pos, pares: 0, skus: 0, negativos: 0, vazio: true }); }
  }
  // quem pode constar como "inventariado por": usuários ativos de Pessoas e acessos (só login e nome)
  const pessoas = await sql`select login, nome from operacoes.usuarios_portal where ativo and nullif(btrim(nome), '') is not null order by nome`;
  return { hoje: hojeBRT(), lojas, estoques: S.map((x) => ({ loja: x.cnpj_id, em: x.em, origem: x.origem, robo: x.por === 'robo.seenc', linhas: x.linhas })), totais: T, enderecos: [...(E as any[]), ...vazios],
    atualizacoes: (A as any[]).map((a) => ({ ...a, linhas: Number(a.linhas) || 0, total: a.total == null ? null : Number(a.total) })),
    pessoas: (pessoas as any[]).map((p) => ({ id: p.login, nome: p.nome })),
    cadastro: CG.map((c) => ({ loja: c.loja, em: c.em, por: c.por, arquivo: c.arquivo, linhas: c.linhas, ativos: c.ativos,
      predios: new Set(CAD.filter((x) => x.loja === c.loja).map((x) => x.predio)).size })),
    // prédios ativos no cadastro (base do % de inventário das lojas com cadastro)
    predios_cad: CAD.map((c) => `${c.loja}|${c.predio}`),
    predios_inativos: CADI.map((c) => `${c.loja}|${c.predio}`),
    // 27/12: última vez que o robô trouxe os inventários do Seenc (Ações de usuários › Inventários), por loja
    inv_seenc: await sql`select distinct on (cnpj_id) cnpj_id as loja, coalesce(concluido_em, criado_em) as em, periodo_fim::text as ate, linhas_arquivo as linhas
      from operacoes.seenc_cargas where tipo = 'inventario' and status = 'ok' and cnpj_id = any(${lojas}::text[]) order by cnpj_id, id desc`,
    inventarios: Object.fromEntries((I as any[]).map((i) => [i.pos, { em: i.em, por: i.inventariado_por || i.feito_por, seenc: i.seenc || undefined }])) };
}
async function buscaEST(lojaQ: unknown, qRaw: unknown) {
  const q = String(qRaw || '').trim().toUpperCase(); if (q.length < 3) throw new Erro(400, 'Digite pelo menos 3 caracteres (SKU, EAN, nome ou endereço)');
  const lojas = lojasEST(lojaQ), ids = (await syncsEST(lojas)).map((x) => Number(x.id)); if (!ids.length) return { linhas: [] };
  const porNome = await sql`select sku from (select sku, produto from operacoes.rs_vendas union select sku, nome from operacoes.cad_produtos) t
    where upper(produto) like ${'%' + q + '%'} group by sku limit 500`;
  const L = await sql`select s.cnpj_id as loja, e.path_endereco as pos, e.sku, max(e.gtin) as gtin, max(e.produto) as produto, sum(e.estq_fisico)::float as q
    from operacoes.rs_estoque e join operacoes.rs_sync s on s.id = e.sync_id
    where e.sync_id = any(${ids}::bigint[]) and (e.sku like ${q + '%'} or e.sku like ${'%-' + q + '%'} or e.gtin = ${q} or upper(coalesce(e.produto, '')) like ${'%' + q + '%'}
      or e.path_endereco like ${'%' + q + '%'} or e.sku = any(${porNome.map((r: any) => r.sku)}::text[]))
    group by 1, 2, 3 having sum(e.estq_fisico) <> 0 order by 3, 2 limit 3000`;
  const nm = await nomesEST([...new Set((L as any[]).filter((l) => !l.produto).map((l) => l.sku))]);
  return { linhas: (L as any[]).map((l) => ({ ...l, produto: l.produto || nm.get(l.sku) || null })), limite: L.length >= 3000 };
}
async function itensEST(lojas: string[], posicoes: string[]) {
  const S = await syncsEST(lojas), ids = S.map((x) => Number(x.id)); if (!ids.length || !posicoes.length) return { S, L: [] as any[] };
  const L = await sql`select s.cnpj_id as loja, e.path_endereco as pos, e.sku, max(e.gtin) as gtin, max(e.produto) as produto, sum(e.estq_fisico)::float as q
    from operacoes.rs_estoque e join operacoes.rs_sync s on s.id = e.sync_id where e.sync_id = any(${ids}::bigint[])
      and regexp_replace(regexp_replace(upper(e.path_endereco), '^AR\d+-', ''), '-A(\d+)$', '-AP\1') = any(${posicoes.map(canonEST)}::text[])
    group by 1, 2, 3 having sum(e.estq_fisico) <> 0 order by 2, 3`;
  for (const l of L as any[]) l.pos = canonEST(l.pos);   // 27/12: devolve na forma canônica (a mesma da lista de endereços)
  const nm = await nomesEST([...new Set((L as any[]).filter((l) => !l.produto).map((l) => l.sku))]);
  return { S, L: (L as any[]).map((l) => ({ ...l, produto: l.produto || nm.get(l.sku) || null })) };
}
const posicoesEST = (v: unknown) => { const P = [...new Set((Array.isArray(v) ? v : []).map((x) => String(x || '').trim().toUpperCase()).filter(Boolean))] as string[];
  if (!P.length) throw new Erro(400, 'Escolha ao menos um endereço'); if (P.length > 300) throw new Erro(400, 'No máximo 300 endereços por vez'); return P; };
async function enderecosEST(b: any) {
  const lojas = lojasEST(b.loja), P = posicoesEST(b.posicoes), { S, L } = await itensEST(lojas, P);
  const H = await sql`select id, path_endereco as pos, data_inv::text as data_inv, inventariado_por, feito_em, feito_por, pares::float as pares, skus, obs from (
      select *, row_number() over (partition by regexp_replace(regexp_replace(upper(path_endereco), '^AR\d+-', ''), '-A(\d+)$', '-AP\1') order by feito_em desc) as rn from operacoes.est_inventarios
        where regexp_replace(regexp_replace(upper(path_endereco), '^AR\d+-', ''), '-A(\d+)$', '-AP\1') = any(${P.map(canonEST)}::text[])) t where rn <= 5 order by pos, feito_em desc`;
  for (const h of H as any[]) h.pos = canonEST(h.pos);
  return { estoques: S.map((x) => ({ loja: x.cnpj_id, em: x.em, origem: x.origem })), linhas: L, historico: (H as any[]).map((h) => ({ ...h, id: Number(h.id) })) };
}
// lista dos inventários registrados (sem a foto dos itens). Cada impressão grava um "lote" (mesmo feito_em e feito_por).
// dono de cada prédio pelo croqui: a loja marcada no prédio (Bloco 2 do térreo: Cacal × D'Rosa) ou a dona do bloco
// (Bloco 1 e Bloco 4 = Digos). Os croquis de outro pavimento ('2-DIGOS') não decidem: o endereço BL2 é o mesmo texto.
async function donosEST() {
  const LAY = await sql`select bloco, cnpj_id, desenho from operacoes.est_layouts`, dono = new Map<string, string>();
  for (const l of LAY as any[]) { const num = numBlocoEST(l.bloco); if (l.bloco !== num) continue;
    for (const p of (l.desenho?.posicoes || []) as any[]) dono.set(`${num}|${Number(p.rua)}|${Number(p.predio)}`, p.loja || l.cnpj_id); }
  return (pos: string) => { const m = String(pos).match(/BL(\d+)-RUA(\d+)-P(\d+)/); return m ? dono.get(`${Number(m[1])}|${Number(m[2])}|${Number(m[3])}`) || null : null; };
}
async function inventariosEST(de: string, ate: string) {
  const R = await sql`select id, path_endereco as pos, lojas, data_inv::text as data_inv, inventariado_por, inventariado_login, estoque_em, pares::float as pares, skus, obs, feito_em, feito_por, origem,
      coalesce(lote, (extract(epoch from feito_em) * 1000)::bigint::text || '|' || coalesce(feito_por, '')) as lote
    from operacoes.est_inventarios where coalesce(data_inv, (feito_em at time zone 'America/Sao_Paulo')::date) between ${de}::date and ${ate}::date order by feito_em desc, path_endereco limit 5000`;
  const donoDe = await donosEST();
  const linhas = (R as any[]).map((r) => ({ ...r, id: Number(r.id), dono: donoDe(r.pos) }));
  const seenc = await conferenciaSeencEST(linhas, de, ate);
  return { de, ate, linhas, limite: R.length >= 5000, seenc: seenc.resumo, so_seenc: seenc.soSeenc };
}

// =================== GESTÃO - TRANSFERÊNCIAS entre lojas (14/12/2026) ===================
// Solicitado → origem (Etapa 1: inventário a zero na loja atual) → destino (Etapa 2: inventário na loja nova)
// → fiscal (Etapa 3: OMIE das duas lojas) → concluido · cancelado. Cada etapa: quem fez + quando (pode ser retroativo) e quem registrou + quando.
const ETAPAS_TR = ['solicitado', 'origem', 'destino', 'fiscal', 'concluido'];
const PFX_TR: Record<string, string> = { origem: 'orig', destino: 'dest', fiscal: 'fisc', concluido: 'concl' };
const SEL_TR = (db: any) => db`t.*, t.id::text as id, t.prazo::text as prazo,
  coalesce((select json_agg(json_build_object('id', i.id::text, 'sku', i.sku, 'produto', i.produto, 'cor', i.cor, 'tamanho', i.tamanho, 'qtd', i.qtd,
    'pend_origem', i.pend_origem, 'qtd_recebida', i.qtd_recebida, 'extra', i.extra) order by i.extra, i.ordem, i.id)
    from operacoes.transferencia_itens i where i.transferencia_id = t.id), '[]'::json) as itens`;
async function listarTR(dias: number, de: string | null, ate: string | null) {
  const per = de && ate && /^\d{4}-\d{2}-\d{2}$/.test(de) && /^\d{4}-\d{2}-\d{2}$/.test(ate);
  const L = per
    ? await sql`select ${SEL_TR(sql)} from operacoes.transferencias t
        where (t.solic_feito_em at time zone 'America/Sao_Paulo')::date between ${de}::date and ${ate}::date order by t.solic_feito_em desc limit 3000`
    : await sql`select ${SEL_TR(sql)} from operacoes.transferencias t
        where t.status not in ('concluido', 'cancelado') or coalesce(t.concl_feito_em, t.cancel_em, t.atualizado_em) >= now() - ${dias + ' days'}::interval
        order by t.solic_feito_em desc limit 2000`;
  const [pessoas, cnpjs, motivos] = await Promise.all([
    sql`select nome from operacoes.usuarios_portal where ativo union
        select distinct initcap(lower(btrim(operador))) from operacoes.seenc_acoes where dia >= current_date - 60 and btrim(coalesce(operador, '')) <> '' order by 1`,
    sql`select id from operacoes.cnpjs where ativo order by id`,
    sql`select motivo, count(*)::int as n from operacoes.transferencias group by 1 order by 2 desc limit 15`]);
  return { hoje: hojeBRT(), transferencias: L, pessoas: (pessoas as any[]).map((x) => x.nome).filter(Boolean), cnpjs: (cnpjs as any[]).map((c) => c.id),
    motivos: (motivos as any[]).map((m) => m.motivo) };
}
async function detalheTR(id: number) {
  const [t] = await sql`select ${SEL_TR(sql)} from operacoes.transferencias t where t.id = ${id}`;
  if (!t) throw new Erro(404, 'Transferência não encontrada');
  const eventos = await sql`select em, por, acao, detalhe from operacoes.transferencia_eventos where transferencia_id = ${id} order by em desc, id desc limit 80`;
  return { transferencia: t, eventos };
}
// saldo por SKU (todas as posições, último estoque do Seenc da loja) — confere o que foi colado/digitado na solicitação
async function saldoTR(loja: string, skus: string[]) {
  const S = await syncsEST([loja]); if (!S.length || !skus.length) return { saldo: {}, em: S[0]?.em || null };
  const L = await sql`select upper(sku) as sku, max(produto) as produto, sum(estq_fisico)::float as q from operacoes.rs_estoque
    where sync_id = ${S[0].id} and upper(sku) = any(${skus.map((x) => x.toUpperCase())}::text[]) group by 1`;
  return { saldo: Object.fromEntries((L as any[]).map((r) => [r.sku, { q: Number(r.q), produto: r.produto }])), em: S[0].em };
}
const nomeTR = (v: unknown, campo: string) => { const n = String(v || '').trim().replace(/\s+/g, ' ').slice(0, 80); if (!n) throw new Erro(400, `Informe ${campo}`); return n; };
function quandoTR(v: unknown, campo: string, minimo?: string | null) {
  const em = dataHoraMkt(v, campo) || new Date().toISOString();
  if (minimo && em < new Date(minimo).toISOString()) throw new Erro(400, `${campo}: não pode ser antes da etapa anterior (${new Date(+new Date(minimo) - 3 * 3600e3).toISOString().slice(0, 16).replace('T', ' ')})`);
  return em;
}
// nível de prioridade e data (prazo esperado) — 15/12/2026
const PRIOR_TR = ['alta', 'media', 'baixa'];
function priorTR(v: unknown) { const p = String(v || ''); if (!PRIOR_TR.includes(p)) throw new Erro(400, 'Escolha o nível de prioridade (alta, média ou baixa)'); return p; }
function prazoTR(v: unknown, solicEm: string) {
  const d = String(v || '').slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || isNaN(+new Date(d + 'T12:00:00Z'))) throw new Erro(400, 'Informe a data (prazo esperado)');
  const dia = new Date(+new Date(solicEm) - 3 * 3600e3).toISOString().slice(0, 10);
  if (d < dia) throw new Erro(400, 'O prazo esperado não pode ser antes do dia da solicitação');
  if (d > new Date(Date.now() + 366 * 864e5).toISOString().slice(0, 10)) throw new Erro(400, 'Prazo esperado muito distante (máx. 1 ano)');
  return d;
}
const itensTR = (v: unknown) => (Array.isArray(v) ? v : []).map((x: any, i: number) => ({
  sku: String(x.sku || '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 60), produto: String(x.produto || '').trim().slice(0, 120) || null,
  cor: String(x.cor || '').trim().toUpperCase().slice(0, 40) || null, tamanho: String(x.tamanho || '').trim().toUpperCase().slice(0, 10) || null, qtd: Number(x.qtd), ordem: i,
})).filter((x) => x.sku);
async function salvarTR(eu: Usuario, b: Record<string, unknown>) {
  const cnpjs = (await sql`select id from operacoes.cnpjs`).map((c: any) => c.id);
  const origem = String(b.origem || '').toUpperCase(), destino = String(b.destino || '').toUpperCase();
  if (!cnpjs.includes(origem) || !cnpjs.includes(destino)) throw new Erro(400, 'Escolha a loja de origem e a de destino');
  if (origem === destino) throw new Erro(400, 'A loja de destino precisa ser diferente da origem');
  const motivo = nomeTR(b.motivo, 'o motivo').slice(0, 120), observacao = String(b.observacao || '').trim().slice(0, 500) || null;
  const solicitante = nomeTR(b.solic_feito_por, 'quem solicitou'), em = quandoTR(b.solic_feito_em, 'Data/hora da solicitação');
  const prioridade = priorTR(b.prioridade), prazo = prazoTR(b.prazo, em);
  const itens = itensTR(b.itens);
  if (!itens.length) throw new Erro(400, 'Inclua pelo menos um SKU');
  if (itens.length > 400) throw new Erro(400, 'Máximo de 400 SKUs por transferência');
  const vistos = new Set<string>();
  for (const x of itens) {
    if (!Number.isInteger(x.qtd) || x.qtd < 1 || x.qtd > 9999) throw new Erro(400, `Quantidade inválida no SKU ${x.sku}`);
    if (vistos.has(x.sku)) throw new Erro(400, `SKU repetido: ${x.sku} (junte as quantidades numa linha)`); vistos.add(x.sku);
  }
  // duplicidade: SKU já em outra transferência em aberto → devolve a lista e não grava; a tela pergunta e reenvia com confirmar_duplicidade
  const dup = await sql`select t.id::text as id, t.status, t.origem, t.destino, t.solic_feito_por, t.solic_reg_por, i.sku, i.qtd
    from operacoes.transferencias t join operacoes.transferencia_itens i on i.transferencia_id = t.id
    where not i.extra and t.id <> ${Number(b.id) || 0} and i.sku = any(${itens.map((x) => x.sku)}::text[])
      and (t.status not in ('concluido', 'cancelado')
        -- fluxo contrário (o par vai e volta): também a concluída nos últimos 30 dias
        or (t.status = 'concluido' and t.origem = ${destino} and t.destino = ${origem} and t.concl_feito_em >= now() - interval '30 days'))
    order by t.id, i.sku limit 300` as any[];
  if (dup.length && b.confirmar_duplicidade !== true) return { ok: false, duplicados: dup };
  return await sql.begin(async (tx) => {
    let id = Number(b.id) || 0;
    if (id) {
      const [a] = await tx`select status, solic_reg_por from operacoes.transferencias where id = ${id} for update`;
      if (!a) throw new Erro(404, 'Transferência não encontrada');
      if (a.status !== 'solicitado') throw new Erro(400, 'Só dá para alterar enquanto está "Solicitado"');
      if (a.solic_reg_por !== eu.login && !podeNivel(eu, 'transf', 'gerir')) throw new Erro(403, 'Só quem lançou (ou quem gerencia) pode alterar');
      await tx`update operacoes.transferencias set origem = ${origem}, destino = ${destino}, motivo = ${motivo}, observacao = ${observacao}, prioridade = ${prioridade}, prazo = ${prazo}::date,
        solic_feito_em = ${em}, solic_feito_por = ${solicitante}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id}`;
      await tx`delete from operacoes.transferencia_itens where transferencia_id = ${id}`;
    } else {
      const [r] = await tx`insert into operacoes.transferencias (origem, destino, motivo, observacao, prioridade, prazo, solic_feito_em, solic_feito_por, solic_reg_por, atualizado_por)
        values (${origem}, ${destino}, ${motivo}, ${observacao}, ${prioridade}, ${prazo}::date, ${em}, ${solicitante}, ${eu.login}, ${eu.login}) returning id`;
      id = Number(r.id);
    }
    await tx`insert into operacoes.transferencia_itens ${tx(itens.map((x) => ({ ...x, transferencia_id: id })) as never, 'transferencia_id', 'sku', 'produto', 'cor', 'tamanho', 'qtd', 'ordem')}`;
    await tx`insert into operacoes.transferencia_eventos (transferencia_id, por, acao, detalhe) values (${id}, ${eu.login}, ${b.id ? 'editou' : 'solicitou'},
      ${tx.json({ origem, destino, prioridade, prazo, duplicidade_confirmada: dup.length ? [...new Set(dup.map((d) => d.id))] : undefined, skus: itens.length, pares: itens.reduce((t, x) => t + x.qtd, 0), feito_em: em, feito_por: solicitante })})`;
    return { ok: true, id: String(id) };
  });
}
async function acaoTR(eu: Usuario, b: Record<string, unknown>) {
  const acao = String(b.acao || '');
  return await sql.begin(async (tx) => {
    const [t] = await tx`select *, prazo::text as prazo_txt from operacoes.transferencias where id = ${Number(b.id)} for update`;
    if (!t) throw new Erro(404, 'Transferência não encontrada');
    const itens = await tx`select id::text as id, sku, qtd, pend_origem, qtd_recebida, extra from operacoes.transferencia_itens where transferencia_id = ${t.id} order by ordem, id` as any[];
    const gerir = podeNivel(eu, 'transf', 'gerir');
    const ev = (det: unknown) => tx`insert into operacoes.transferencia_eventos (transferencia_id, por, acao, detalhe) values (${t.id}, ${eu.login}, ${acao}, ${tx.json(det as never)})`;
    const precisa = (st: string) => { if (t.status !== st) throw new Erro(400, `A transferência está em "${t.status}": essa etapa não vale agora`); };
    const anterior = (pfx: string) => t[`${pfx}_feito_em`];
    const obs = String(b.obs || '').trim().slice(0, 500) || null;
    if (acao === 'origem' || acao === 'destino' || acao === 'fiscal' || acao === 'concluir') {
      const alvo = acao === 'concluir' ? 'concluido' : acao, pfx = PFX_TR[alvo], idx = ETAPAS_TR.indexOf(alvo);
      precisa(ETAPAS_TR[idx - 1]);
      const quem = nomeTR(b.feito_por, 'quem fez a ação');
      const em = quandoTR(b.feito_em, 'Data/hora da ação', anterior(idx - 1 === 0 ? 'solic' : PFX_TR[ETAPAS_TR[idx - 1]]));
      const extra: Record<string, unknown> = {};
      if (acao === 'origem') {
        if (b.seenc !== true) throw new Erro(400, 'Confirme que movimentou para o endereço de transferência e inventariou a zero no Seenc');
        const pend = new Map((Array.isArray(b.pendencias) ? b.pendencias : []).map((p: any) => [String(p.id), Number(p.qtd) || 0]));
        for (const i of itens) { const q = pend.get(i.id) || 0;
          if (!Number.isInteger(q) || q < 0 || q > i.qtd) throw new Erro(400, `${i.sku}: pendente precisa ficar entre 0 e ${i.qtd}`);
          await tx`update operacoes.transferencia_itens set pend_origem = ${q} where id = ${i.id}`; }
        const end = String(b.endereco || '').trim().toUpperCase().slice(0, 60) || null;
        await tx`update operacoes.transferencias set orig_end = ${end} where id = ${t.id}`;
        extra.pendentes = [...pend.values()].reduce((a, q) => a + q, 0);
      }
      if (acao === 'destino') {
        if (b.seenc !== true) throw new Erro(400, 'Confirme que inventariou no endereço de transferência da loja nova no Seenc');
        const rec = new Map((Array.isArray(b.recebidos) ? b.recebidos : []).map((p: any) => [String(p.id), Number(p.qtd)]));
        for (const i of itens) { const q = rec.has(i.id) ? rec.get(i.id)! : i.qtd - i.pend_origem;
          if (!Number.isInteger(q) || q < 0 || q > 99999) throw new Erro(400, `${i.sku}: quantidade inventariada inválida`);
          await tx`update operacoes.transferencia_itens set qtd_recebida = ${q} where id = ${i.id}`; }
        const ext = itensTR(b.extras).filter((x) => !itens.some((i) => i.sku === x.sku));
        for (const x of ext) { if (!Number.isInteger(x.qtd) || x.qtd < 1) throw new Erro(400, `${x.sku}: quantidade inválida`);
          await tx`insert into operacoes.transferencia_itens (transferencia_id, sku, produto, cor, tamanho, qtd, qtd_recebida, extra, ordem)
            values (${t.id}, ${x.sku}, ${x.produto}, ${x.cor}, ${x.tamanho}, 0, ${x.qtd}, true, ${1000 + x.ordem})`; }
        const end = String(b.endereco || '').trim().toUpperCase().slice(0, 60) || null;
        await tx`update operacoes.transferencias set dest_end = ${end} where id = ${t.id}`;
        extra.extras = ext.length;
      }
      if (acao === 'fiscal') {
        if (b.omie_origem !== true || b.omie_destino !== true) throw new Erro(400, 'Confirme o ajuste na OMIE das DUAS lojas (origem e destino)');
        const doc = String(b.doc || '').trim().slice(0, 120) || null;
        await tx`update operacoes.transferencias set fisc_omie_origem = true, fisc_omie_destino = true, fisc_doc = ${doc} where id = ${t.id}`;
      }
      await tx`update operacoes.transferencias set status = ${alvo}, ${tx(pfx + '_feito_em')} = ${em}, ${tx(pfx + '_feito_por')} = ${quem},
        ${tx(pfx + '_reg_em')} = now(), ${tx(pfx + '_reg_por')} = ${eu.login}, ${tx(pfx + '_obs')} = ${obs}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${t.id}`;
      await ev({ feito_por: quem, feito_em: em, obs, ...extra });
      return { ok: true };
    }
    if (acao === 'planejar') {   // ajustar prioridade / prazo em qualquer etapa em aberto (adiar o prazo exige motivo; tudo fica no histórico)
      if (['concluido', 'cancelado'].includes(t.status)) throw new Erro(400, 'Esta transferência já foi encerrada');
      if (!gerir && !(t.solic_reg_por === eu.login && podeNivel(eu, 'transf', 'editar'))) throw new Erro(403, 'Só quem lançou (ou quem gerencia) ajusta prazo e prioridade');
      const prioridade = priorTR(b.prioridade), prazo = prazoTR(b.prazo, new Date(t.solic_feito_em).toISOString());
      const de: string | null = t.prazo_txt || null, motivo = String(b.motivo || '').trim().slice(0, 200) || null;
      if (de && prazo > de && !motivo) throw new Erro(400, 'Prazo adiado: informe o motivo da mudança');
      if (de === prazo && t.prioridade === prioridade) return { ok: true, semMudanca: true };
      await tx`update operacoes.transferencias set prioridade = ${prioridade}, prazo = ${prazo}::date, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${t.id}`;
      await ev({ prioridade_de: t.prioridade, prioridade_para: prioridade, prazo_de: de, prazo_para: prazo, motivo });
      return { ok: true };
    }
    if (acao === 'cancelar') {
      if (['concluido', 'cancelado'].includes(t.status)) throw new Erro(400, 'Esta transferência já foi encerrada');
      if (!gerir && !(t.status === 'solicitado' && t.solic_reg_por === eu.login)) throw new Erro(403, 'Só quem gerencia cancela depois que começou (quem lançou pode cancelar enquanto está "Solicitado")');
      const motivo = nomeTR(b.motivo, 'o motivo do cancelamento').slice(0, 300);
      await tx`update operacoes.transferencias set status = 'cancelado', cancel_em = now(), cancel_por = ${eu.login}, cancel_motivo = ${motivo},
        atualizado_em = now(), atualizado_por = ${eu.login} where id = ${t.id}`;
      await ev({ motivo, status_antes: t.status });
      return { ok: true };
    }
    if (acao === 'voltar') {
      if (!gerir) throw new Erro(403, 'Só quem gerencia volta uma etapa');
      const idx = ETAPAS_TR.indexOf(t.status); if (idx <= 0) throw new Erro(400, 'Não há etapa para desfazer');
      const pfx = PFX_TR[t.status];
      await tx`update operacoes.transferencias set status = ${ETAPAS_TR[idx - 1]}, ${tx(pfx + '_feito_em')} = null, ${tx(pfx + '_feito_por')} = null,
        ${tx(pfx + '_reg_em')} = null, ${tx(pfx + '_reg_por')} = null, ${tx(pfx + '_obs')} = null, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${t.id}`;
      if (t.status === 'origem') { await tx`update operacoes.transferencia_itens set pend_origem = 0 where transferencia_id = ${t.id}`; await tx`update operacoes.transferencias set orig_end = null where id = ${t.id}`; }
      if (t.status === 'destino') { await tx`delete from operacoes.transferencia_itens where transferencia_id = ${t.id} and extra`;
        await tx`update operacoes.transferencia_itens set qtd_recebida = null where transferencia_id = ${t.id}`; await tx`update operacoes.transferencias set dest_end = null where id = ${t.id}`; }
      if (t.status === 'fiscal') await tx`update operacoes.transferencias set fisc_omie_origem = null, fisc_omie_destino = null, fisc_doc = null where id = ${t.id}`;
      await ev({ de: t.status, para: ETAPAS_TR[idx - 1] });
      return { ok: true };
    }
    throw new Erro(400, 'Ação inválida');
  });
}
// ---------- Pesquisa EAN — 15/12/2026 ----------
// Bipa um código (EAN da caixa ou SKU) → em qual loja está cadastrado (planilha de cadastro de cada loja) e onde tem estoque (último estoque do Seenc),
// endereços do maior para o menor. A planilha pode vir no nível do modelo (SKU pai, sem EAN) ou da variação (SKU e EAN de cada cor/numeração).
const codEAN = (v: unknown) => String(v ?? '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 80);
async function cargasEAN() {
  return await sql`select cnpj_id as loja, em, por, arquivo, linhas, com_gtin from operacoes.cad_cargas order by cnpj_id`;
}
async function subirCadastroEAN(eu: Usuario, b: Record<string, unknown>) {
  const loja = String(b.loja || '').toUpperCase();
  const [c] = await sql`select id from operacoes.cnpjs where id = ${loja}`; if (!c) throw new Erro(400, 'Escolha a loja do cadastro');
  const L = Array.isArray(b.linhas) ? b.linhas : [];
  if (!L.length && !b.fim) throw new Erro(400, 'A planilha não tem produtos (confira se tem a coluna SKU)');
  if (L.length > 80000) throw new Erro(400, 'Planilha grande demais (máx. 80 mil linhas)');
  const txt = (v: unknown, n: number) => { const x = String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, n); return x || null; };
  const M = new Map<string, any>();
  const num = (v: unknown) => { if (v == null || v === '') return null; const n = Number(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
  const bool = (v: unknown) => { const t = String(v ?? '').trim().toLowerCase(); return t === 'sim' || t === 'true' ? true : t === 'não' || t === 'nao' || t === 'false' ? false : null; };
  for (const x of L as any[]) {
    const sku = codEAN(x.sku); if (!sku) continue;
    const g = String(x.gtin ?? '').replace(/\D/g, ''), gtin = g.length >= 8 && g.length <= 14 && !/^0+$/.test(g) ? g : null;
    const q = num(x.estq), ativo = bool(x.ativo);
    const img = String(x.imagem ?? '').split(';').map((u) => u.trim()).find((u) => /^https:\/\/[^\s"'<>]+$/i.test(u)) || null;
    const dados = x.dados && typeof x.dados === 'object' ? Object.fromEntries(Object.entries(x.dados as Record<string, unknown>).slice(0, 60).map(([k, v]) => [String(k).slice(0, 60), v == null ? null : String(v).slice(0, 600)])) : null;
    const novo = { cnpj_id: loja, sku, gtin, nome: txt(x.nome, 200), marca: txt(x.marca, 60), modelo: txt(x.modelo, 80), tipo: txt(x.tipo, 40), estq_fisico: q,
      sku_pai: txt(x.sku_pai, 80), cor: txt(x.cor, 60), tamanho: txt(x.tamanho, 30), referencia: txt(x.referencia, 120), ativo, imagem: img ? img.slice(0, 500) : null,
      categoria: txt(x.categoria, 200), grupo: txt(x.grupo, 60), departamento: txt(x.departamento, 60), fornecedor: txt(x.fornecedor, 120), genero: txt(x.genero, 20),
      custo: num(x.custo), preco: num(x.preco), id_weesu: txt(x.id_weesu, 30), dados };
    // o mesmo SKU pode vir duas vezes (variação antiga inativa + a ativa): fica a ATIVA
    const ja = M.get(sku); if (ja && ja.ativo !== false && ativo === false) continue;
    M.set(sku, novo);
  }
  const rows = [...M.values()]; if (!rows.length && !b.fim) throw new Erro(400, 'Nenhum SKU válido na planilha');
  // 15/12: vem em partes (parte 0 apaga o cadastro da loja; as seguintes somam; a última fecha a carga). Sem "parte" = arquivo inteiro de uma vez.
  const parte = Number(b.parte) || 0, fim = b.parte === undefined || b.fim === true;
  await sql.begin(async (tx) => {
    if (parte === 0) await tx`delete from operacoes.cad_produtos where cnpj_id = ${loja}`;
    for (let i = 0; i < rows.length; i += 2000)
      await tx`insert into operacoes.cad_produtos (cnpj_id, sku, gtin, nome, marca, modelo, tipo, estq_fisico, sku_pai, cor, tamanho, referencia, ativo, imagem, categoria, grupo, departamento, fornecedor, genero, custo, preco, id_weesu, dados)
        select * from jsonb_to_recordset(${tx.json(rows.slice(i, i + 2000) as never)}::jsonb) as x(cnpj_id text, sku text, gtin text, nome text, marca text, modelo text, tipo text, estq_fisico numeric,
          sku_pai text, cor text, tamanho text, referencia text, ativo boolean, imagem text, categoria text, grupo text, departamento text, fornecedor text, genero text, custo numeric, preco numeric, id_weesu text, dados jsonb)
        on conflict (cnpj_id, sku) do update set gtin = excluded.gtin, nome = excluded.nome, marca = excluded.marca, modelo = excluded.modelo, tipo = excluded.tipo, estq_fisico = excluded.estq_fisico,
          sku_pai = excluded.sku_pai, cor = excluded.cor, tamanho = excluded.tamanho, referencia = excluded.referencia, ativo = case when operacoes.cad_produtos.ativo is true and excluded.ativo is false then true else excluded.ativo end,
          imagem = excluded.imagem, categoria = excluded.categoria, grupo = excluded.grupo, departamento = excluded.departamento, fornecedor = excluded.fornecedor, genero = excluded.genero,
          custo = excluded.custo, preco = excluded.preco, id_weesu = excluded.id_weesu, dados = excluded.dados
        where not (operacoes.cad_produtos.ativo is true and excluded.ativo is false)`;
  });
  if (!fim) return { ok: true, parcial: true, parte, recebidas: rows.length };
  const [t] = await sql`select count(*)::int as n, count(gtin)::int as g from operacoes.cad_produtos where cnpj_id = ${loja}`;
  await sql`insert into operacoes.cad_cargas (cnpj_id, em, por, arquivo, linhas, com_gtin) values (${loja}, now(), ${eu.login}, ${txt(b.arquivo, 120)}, ${t.n}, ${t.g})
    on conflict (cnpj_id) do update set em = now(), por = excluded.por, arquivo = excluded.arquivo, linhas = excluded.linhas, com_gtin = excluded.com_gtin`;
  await auditar(eu.login, 'pesq_ean.cadastro', loja, null, { arquivo: b.arquivo, linhas: t.n, com_gtin: t.g, partes: parte + 1 });
  return { ok: true, loja, linhas: t.n, com_gtin: t.g, repetidos: Number(b.total_linhas) > t.n ? Number(b.total_linhas) - t.n : 0 };
}
// aba "Consulta de itens": o cadastro em tabela (filtros: loja, busca, EAN duplicado na loja / entre lojas, sem EAN, com/sem estoque)
const COLS_FILTRO_EAN = ['marca', 'categoria', 'fornecedor', 'genero', 'cor', 'tamanho', 'grupo', 'departamento'];
async function itensEAN(lojaQ: unknown, filtroQ: unknown, qRaw: unknown, limiteQ: unknown, F: Record<string, string> = {}, comCusto = false, facetas = false) {
  const loja = ['DIGOS', 'CACAL', 'DROSA'].includes(String(lojaQ || '').toUpperCase()) ? String(lojaQ).toUpperCase() : '';
  const filtro = ['dup_loja', 'dup_todas', 'sem_ean', 'com_estoque', 'sem_estoque'].includes(String(filtroQ || '')) ? String(filtroQ) : '';
  const q = String(qRaw || '').trim().toUpperCase().slice(0, 80), lim = Math.min(60000, Math.max(1, Number(limiteQ) || 500));
  const L = await sql`with s as (select distinct on (cnpj_id) id, cnpj_id from operacoes.rs_sync where status = 'ok' order by cnpj_id, id desc),
      est as (select e.cnpj_id, upper(e.sku) as sku, sum(e.estq_fisico)::float as q from operacoes.rs_estoque e join s on s.id = e.sync_id group by 1, 2),
      el as (select sku, jsonb_object_agg(cnpj_id, q) as est_lojas from est where q <> 0 group by 1),
      gl as (select cnpj_id, gtin, count(*)::int as n from operacoes.cad_produtos where gtin is not null and ativo is not false group by 1, 2),
      gt as (select gtin, count(distinct sku)::int as n from operacoes.cad_produtos where gtin is not null and ativo is not false group by 1),
      b as (select c.cnpj_id as loja, c.sku, c.gtin, c.modelo, c.nome, c.marca, c.tipo, est.q as estoque, coalesce(gl.n, 0) as skus_ean_loja, coalesce(gt.n, 0) as skus_ean,
          c.sku_pai, c.cor, c.tamanho, c.referencia, c.ativo, c.imagem, c.categoria, c.grupo, c.departamento, c.fornecedor, c.genero, c.id_weesu, el.est_lojas,
          ${comCusto ? sql`c.custo::float8` : sql`null::float8`} as custo, ${comCusto ? sql`c.preco::float8` : sql`null::float8`} as preco, ${lim > 500 ? sql`c.dados` : sql`null::jsonb`} as dados
        from operacoes.cad_produtos c left join est on est.cnpj_id = c.cnpj_id and est.sku = c.sku left join el on el.sku = c.sku
        left join gl on gl.cnpj_id = c.cnpj_id and gl.gtin = c.gtin left join gt on gt.gtin = c.gtin
        where (${loja} = '' or c.cnpj_id = ${loja})
          and (${q} = '' or c.sku like ${'%' + q + '%'} or c.gtin = ${q} or upper(coalesce(c.modelo, '')) like ${q + '%'} or upper(coalesce(c.sku_pai, '')) like ${q + '%'} or upper(coalesce(c.nome, '')) like ${'%' + q + '%'})
          and (${F.marca || ''} = '' or c.marca = ${F.marca || ''}) and (${F.categoria || ''} = '' or c.categoria = ${F.categoria || ''}) and (${F.fornecedor || ''} = '' or c.fornecedor = ${F.fornecedor || ''})
          and (${F.genero || ''} = '' or c.genero = ${F.genero || ''}) and (${F.cor || ''} = '' or c.cor = ${F.cor || ''}) and (${F.tamanho || ''} = '' or c.tamanho = ${F.tamanho || ''})
          and (${F.grupo || ''} = '' or c.grupo = ${F.grupo || ''}) and (${F.departamento || ''} = '' or c.departamento = ${F.departamento || ''})
          and (${F.ativo || ''} = '' or (${F.ativo || ''} = 'sim' and c.ativo is not false) or (${F.ativo || ''} = 'nao' and c.ativo is false))
          and (${F.foto || ''} = '' or (${F.foto || ''} = 'com' and c.imagem is not null) or (${F.foto || ''} = 'sem' and c.imagem is null)))
    select *, count(*) over ()::int as total, sum(prim) over ()::int as n_eans from (
      select *, (row_number() over (partition by gtin order by loja, sku) = 1 and gtin is not null)::int as prim from b
      where case ${filtro} when 'dup_loja' then skus_ean_loja > 1 when 'dup_todas' then skus_ean > 1 when 'sem_ean' then gtin is null
                           when 'com_estoque' then coalesce(estoque, 0) > 0 when 'sem_estoque' then coalesce(estoque, 0) <= 0 else true end) f
    order by case when ${filtro} like 'dup%' then gtin end, loja, sku limit ${lim}` as any[];
  const fac = facetas ? await facetasEAN(loja) : null;
  return { total: L[0]?.total || 0, eans: L[0]?.n_eans || 0, linhas: L.map(({ total, n_eans, prim, ...x }) => x), facetas: fac, com_custo: comCusto };
}
async function facetasEAN(lojaQ: unknown) {
  const loja = ['DIGOS', 'CACAL', 'DROSA'].includes(String(lojaQ || '').toUpperCase()) ? String(lojaQ).toUpperCase() : '';
  const out: Record<string, string[]> = {};
  for (const c of COLS_FILTRO_EAN) {
    const R = await sql`select distinct ${sql(c)} as v from operacoes.cad_produtos where ${sql(c)} is not null and (${loja} = '' or cnpj_id = ${loja}) order by 1 limit 500`;
    out[c] = (R as any[]).map((r) => String(r.v));
  }
  return out;
}
async function buscaEAN(qRaw: unknown) {
  const q = codEAN(qRaw); if (q.length < 3) throw new Erro(400, 'Código muito curto');
  const lojas = ((await sql`select id from operacoes.cnpjs where ativo order by id`) as any[]).map((x) => x.id);
  const S = await syncsEST(lojas), ids = S.map((x) => Number(x.id));
  // 1) cadastro exato (SKU ou EAN) → SKUs da variação
  const cadEx = await sql`select cnpj_id as loja, sku, gtin, nome, marca, modelo, ativo from operacoes.cad_produtos where sku = ${q} or gtin = ${q} limit 50` as any[];
  const skus = new Set<string>([q, ...cadEx.map((c) => c.sku)]);
  // 2) estoque: pelo SKU ou pelo EAN que vem no relatório de estoque
  let est = ids.length ? await sql`select s.cnpj_id as loja, e.path_endereco as pos, upper(e.sku) as sku, max(e.gtin) as gtin, max(e.produto) as produto, sum(e.estq_fisico)::float as q
      from operacoes.rs_estoque e join operacoes.rs_sync s on s.id = e.sync_id
      where e.sync_id = any(${ids}::bigint[]) and (upper(e.sku) = any(${[...skus]}::text[]) or e.gtin = ${q})
      group by 1, 2, 3 having sum(e.estq_fisico) <> 0` as any[] : [];
  let porModelo = false;
  if (!est.length && ids.length && !/^\d+$/.test(q)) {   // digitou o modelo (SKU pai): todas as variações dele
    est = await sql`select s.cnpj_id as loja, e.path_endereco as pos, upper(e.sku) as sku, max(e.gtin) as gtin, max(e.produto) as produto, sum(e.estq_fisico)::float as q
      from operacoes.rs_estoque e join operacoes.rs_sync s on s.id = e.sync_id
      where e.sync_id = any(${ids}::bigint[]) and left(upper(e.sku), ${q.length + 1}) = ${q + '-'}
      group by 1, 2, 3 having sum(e.estq_fisico) <> 0 limit 2000` as any[];
    porModelo = est.length > 0;
  }
  est.forEach((e) => skus.add(e.sku));
  const alvos = [...skus].slice(0, 300);
  // 3) cadastro de novo: exato pelos SKUs achados + o modelo (SKU pai) de que a variação faz parte
  const cad = await sql`select cnpj_id as loja, sku, gtin, nome, marca, modelo, sku_pai, cor, tamanho, ativo, imagem, categoria, fornecedor, genero,
      case when sku = any(${alvos}::text[]) or gtin = ${q} then 'exato' else 'modelo' end as nivel
    from operacoes.cad_produtos c
    where c.sku = any(${alvos}::text[]) or c.gtin = ${q}
       or exists (select 1 from unnest(${alvos}::text[]) a where left(a, length(c.sku) + 1) = c.sku || '-')
       or ${porModelo} and c.sku = ${q}
       or upper(coalesce(c.modelo, '')) = ${q} or upper(coalesce(c.sku_pai, '')) = ${q}
    limit 300` as any[];
  const cargas = await cargasEAN();
  const nome = est.find((e) => e.produto)?.produto || cad.find((c) => c.nome)?.nome || null;
  const res = lojas.map((loja) => {
    const C = cad.filter((c) => c.loja === loja).sort((a, b) => (a.nivel === 'exato' ? 0 : 1) - (b.nivel === 'exato' ? 0 : 1) || b.sku.length - a.sku.length);
    const E = est.filter((e) => e.loja === loja).sort((a, b) => b.q - a.q || String(a.pos).localeCompare(String(b.pos)));
    const sy = S.find((x) => x.cnpj_id === loja);
    return { loja, cadastro: C.slice(0, 5), estoque: { total: E.reduce((t, e) => t + e.q, 0), enderecos: E.slice(0, 200), n: E.length }, estoque_em: sy?.em || null,
      carga: (cargas as any[]).find((c) => c.loja === loja) || null };
  });
  // EAN ligado a mais de um SKU no cadastro = erro de cadastro (a tela avisa)
  const skusEan = /^\d+$/.test(q) ? [...new Set(cadEx.filter((c) => c.gtin === q && c.ativo !== false).map((c) => c.sku))] : [];
  const imagem = cad.find((c) => c.nivel === 'exato' && c.imagem)?.imagem || cad.find((c) => c.imagem)?.imagem || null;
  return { codigo: q, skus: [...new Set(est.map((e) => e.sku).concat(cadEx.map((c) => c.sku)))].slice(0, 50), skus_ean: skusEan, por_modelo: porModelo, nome, imagem, lojas: res };
}
// ---------- disparo do robô do Seenc (GitHub Actions) pelo Supabase — 09/12/2026 ----------
// O agendamento do próprio GitHub atrasava HORAS (o fechamento das 18:37 rodou às 03:04 e às 04:15 → "hoje" já era o dia seguinte → 0 arquivo).
// Agora quem marca a hora é o pg_cron do Supabase (pontual) e o portal: chamam esta função, que dispara o workflow pela API do GitHub
// (workflow_dispatch começa em segundos). Segredo: GITHUB_ROBO_TOKEN = token fine-grained SÓ do repositório robo-seenc, permissão Actions: Read and write.
const ROBO_REPO = 'dribeiro-valenro/robo-seenc';
// depois: outro disparo feito logo em seguida (os dois workflows têm concurrency "robo-seenc": o segundo espera o primeiro terminar, sem dois logins ao mesmo tempo)
const DISPAROS_ROBO: Record<string, { arquivo: string; inputs: Record<string, string>; nome: string; depois?: string }> = {
  ressuprimento: { arquivo: 'seenc.yml', nome: 'estoque + separações de hoje (ressuprimento)', inputs: { modo: 'completo', acoes: 'parcial', periodo: 'hoje', lojas: 'DIGOS,CACAL,DROSA' } },
  // 28/12: Pendências de Envio › "Só separações" (o Seenc só gera o relatório de estoque 1x por hora)
  separacoes: { arquivo: 'seenc.yml', nome: 'só separações de hoje', inputs: { modo: 'completo', acoes: 'Separações', periodo: 'hoje', lojas: 'DIGOS,CACAL,DROSA' } },
  fechamento: { arquivo: 'seenc.yml', nome: 'fechamento do dia (todas as ações)', inputs: { modo: 'completo', acoes: 'todas', periodo: 'hoje', lojas: 'DIGOS,CACAL,DROSA' } },
  estoque: { arquivo: 'estoque.yml', nome: 'estoque por posição', inputs: { modo: 'estoque', lojas: 'DIGOS,CACAL,DROSA' } },
  // 18/12: botão "Inventários + estoque" da Gestão - Estoque: inventários de hoje (viram fichas sozinhos) e, em seguida, o estoque
  inventario: { arquivo: 'seenc.yml', nome: 'inventários de hoje + estoque', inputs: { modo: 'completo', acoes: 'Inventários', periodo: 'hoje', lojas: 'DIGOS,CACAL,DROSA' }, depois: 'estoque' },
  // 22/12: Cadastros › Endereços de estoque (Digos: armazém Galpão; Cacal e D'Rosa: Padrão) → base do % de inventário
  enderecos: { arquivo: 'estoque.yml', nome: 'endereços cadastrados', inputs: { modo: 'enderecos', lojas: 'DIGOS,CACAL,DROSA' } },
};
// 22/12: rodadas do robô em andamento ou na fila (GitHub Actions). O GitHub já põe uma atrás da outra (concurrency "robo-seenc"),
// mas quem clicava não sabia e pedia de novo: agora a tela mostra e o disparo pela tela é recusado enquanto houver uma rodando.
let cacheRodando: { em: number; v: any[] } | null = null;
async function roboRodando(fresco = false) {
  if (!fresco && cacheRodando && Date.now() - cacheRodando.em < 15e3) return cacheRodando.v;
  const tok = (Deno.env.get('GITHUB_ROBO_TOKEN') || '').trim(); if (!tok) return [];
  let runs: any[] = [];
  try {
    const r = await fetch(`https://api.github.com/repos/${ROBO_REPO}/actions/runs?per_page=15`, { headers: { Authorization: `Bearer ${tok}`,
      Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'valenro-operacoes' }, signal: AbortSignal.timeout(8e3) });
    if (r.ok) runs = ((await r.json()).workflow_runs || []).filter((x: any) => x.status !== 'completed' && Date.now() - +new Date(x.created_at) < 2 * 3600e3);
  } catch { return cacheRodando?.v || []; }
  // o que foi pedido: o disparo registrado mais perto (antes) da criação de cada rodada
  const D = runs.length ? await sql`select tipo, por, em from operacoes.robo_disparos where ok and em > now() - interval '3 hours' order by em desc` as any[] : [];
  const v = runs.map((x: any) => { const c = +new Date(x.created_at), d = D.find((k) => +new Date(k.em) <= c + 60e3);
    return { workflow: x.name, status: x.status, desde: x.run_started_at || x.created_at, tipo: d?.tipo || null, nome: DISPAROS_ROBO[d?.tipo]?.nome || x.name, por: d?.por || null }; });
  cacheRodando = { em: Date.now(), v }; return v;
}
async function dispararRobo(tipo: string, por: string, travaTela = false) {
  const d = DISPAROS_ROBO[tipo]; if (!d) throw new Erro(400, 'Tipo de disparo inválido');
  if (travaTela) {   // pela tela: não deixa empilhar rodada enquanto outra roda (o agendamento e o "depois" não passam aqui)
    const R = await roboRodando(true);
    if (R.length) { const x = R[0], h = new Date(+new Date(x.desde) - 3 * 3600e3).toISOString().slice(11, 16);
      throw new Erro(409, `O robô já está ${x.status === 'in_progress' ? 'rodando' : 'na fila'}: ${x.nome}${x.por ? ` (pedido por ${x.por})` : ''}, desde ${h}. Aguarde terminar para pedir outra rodada${R.length > 1 ? ` (há ${R.length} rodadas na fila)` : ''}.`); }
  }
  const tok = (Deno.env.get('GITHUB_ROBO_TOKEN') || '').trim();
  if (!tok) throw new Erro(400, 'Falta o segredo GITHUB_ROBO_TOKEN no Supabase (Edge Functions › Secrets): sem ele o portal não consegue chamar o robô');
  // trava: o mesmo disparo pedido há menos de 10 min (clique repetido, cron + botão) não dispara de novo
  const [rec] = await sql`select em, por from operacoes.robo_disparos where tipo = ${tipo} and ok and em > now() - interval '10 minutes' order by id desc limit 1`;
  if (rec) return { ok: true, pulou: `já disparado às ${new Date(+new Date(rec.em) - 3 * 3600e3).toISOString().slice(11, 16)} por ${rec.por}: o robô leva ~10 min`, nome: d.nome };
  let ok = false, erro: string | null = null;
  try {
    const r = await fetch(`https://api.github.com/repos/${ROBO_REPO}/actions/workflows/${d.arquivo}/dispatches`, { method: 'POST',
      headers: { Authorization: `Bearer ${tok}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'valenro-operacoes' },
      body: JSON.stringify({ ref: 'main', inputs: d.inputs }), signal: AbortSignal.timeout(20e3) });
    ok = r.status === 204;
    if (!ok) erro = `GitHub respondeu ${r.status}${r.status === 401 ? ' (token inválido ou vencido)' : r.status === 403 || r.status === 404 ? ' (token sem permissão de Actions no robo-seenc)' : ''}: ${(await r.text().catch(() => '')).slice(0, 200)}`;
  } catch (e) { erro = `sem resposta do GitHub (${(e as Error).name})`; }
  await sql`insert into operacoes.robo_disparos (tipo, por, ok, erro) values (${tipo}, ${por}, ${ok}, ${erro})`;
  if (!ok) throw new Erro(502, `Não consegui disparar o robô: ${erro}`);
  if (d.depois) { const r2 = await dispararRobo(d.depois, por).catch((e) => ({ ok: false, erro: (e as Error).message }));
    return { ok: true, nome: d.nome, depois: r2 }; }
  return { ok: true, nome: d.nome };
}
async function ultimosDisparos() {
  return await sql`select distinct on (tipo) tipo, em, por, ok, erro from operacoes.robo_disparos order by tipo, id desc`;
}
// ---------- conferência das fichas da central × inventários registrados no Seenc (trazidos pelo robô: seenc_acoes tipo inventario)
// Para cada ficha (prédio ou andar), procura contagens do Seenc no mesmo prédio/andar, das lojas da ficha, até 7 dias antes/depois.
// Resultado por ficha: ok (mesmo dia e mesma pessoa) · pessoa (mesmo dia, outra pessoa) · data (só em outro dia) · pendente (contado e não finalizado)
// · nao_achou (nada no Seenc com o robô carregado) · sem_carga (o robô não trouxe inventários desse dia/loja: não dá para afirmar nada)
const JANELA_INV_SEENC = 7;
const nomeCmpEST = (t: unknown) => semAcentoIS(t).replace(/[^a-z ]/g, ' ').split(' ').filter((x) => x.length > 1 && !['de', 'da', 'do', 'dos', 'das', 'e'].includes(x));
// mesma pessoa: mesmo primeiro nome e (um sobrenome em comum ou um dos lados só com o primeiro nome) — o Seenc e o portal escrevem nomes de jeitos diferentes
const mesmaPessoaEST = (a: unknown, b: unknown) => { const x = nomeCmpEST(a), y = nomeCmpEST(b); if (!x.length || !y.length || x[0] !== y[0]) return false;
  return x.length === 1 || y.length === 1 || x.slice(1).some((t) => y.slice(1).includes(t)); };
const partesEndEST = (p: unknown) => { const u = String(p || '').toUpperCase(), n = (rx: RegExp) => { const m = u.match(rx); return m ? Number(m[1]) : null; };
  return { bl:n(/(?:^|-)BL(\d+)(?:-|$)/), rua:n(/(?:^|-)RUA(\d+)(?:-|$)/), pr:n(/(?:^|-)P(\d+)(?:-|$)/), an:n(/(?:^|-)AP?(\d+)(?:-|$)/) }; };
const difDiasEST = (a: string, b: string) => Math.round((Date.parse(a + 'T12:00:00Z') - Date.parse(b + 'T12:00:00Z')) / 86400000);
async function conferenciaSeencEST(fichas: any[], de: string, ate: string) {
  const ini = sql`(${de}::date - ${JANELA_INV_SEENC}::int)`, fim = sql`(${ate}::date + ${JANELA_INV_SEENC}::int)`;
  const [S, C] = await Promise.all([
    sql`select cnpj_id, dia::text as dia, initcap(lower(operador)) as operador,
        substring(upper(endereco) from '(?:^|-)BL(\\d+)(?:-|$)')::int as bl, substring(upper(endereco) from '(?:^|-)RUA(\\d+)(?:-|$)')::int as rua,
        substring(upper(endereco) from '(?:^|-)P(\\d+)(?:-|$)')::int as pr, substring(upper(endereco) from '(?:^|-)A(\\d+)(?:-|$)')::int as an,
        min(feito_em) as contado_em, max(fim_em) as finalizado_em, count(*) filter (where fim_em is null)::int as sem_fim, count(*)::int as linhas,
        count(*) filter (where coalesce(nullif(replace(regexp_replace(coalesce(dados->>'Quantidade anterior', ''), '[^0-9,-]', '', 'g'), ',', '.'), '')::numeric, 0) <> coalesce(qtd, 0))::int as div
      from operacoes.seenc_acoes where tipo = 'inventario' and dia between ${ini} and ${fim} and coalesce(operador, '') <> ''
        and coalesce(dados->>'Status', '') !~* 'cancel' and endereco ~* '(^|-)BL\\d+-'
      group by 1, 2, 3, 4, 5, 6, 7`,
    sql`select cnpj_id, periodo_ini::text as a, periodo_fim::text as b from operacoes.seenc_cargas
      where tipo = 'inventario' and status = 'ok' and periodo_fim >= ${ini} and periodo_ini <= ${fim}`]) as any[][];
  const carregado = (loja: string, dia: string) => C.some((c) => c.cnpj_id === loja && c.a <= dia && c.b >= dia);
  const chaveP = (bl: any, rua: any, pr: any) => `${bl}|${rua}|${pr}`, porPredio = new Map<string, any[]>();
  for (const x of S) { const k = chaveP(x.bl, x.rua, x.pr); (porPredio.get(k) || porPredio.set(k, []).get(k)!).push(x); }
  const usados = new Set<any>(), resumo: Record<number, any> = {};
  for (const f of fichas) {
    const e = partesEndEST(f.pos), dia = f.data_inv || new Date(+new Date(f.feito_em) - 3 * 3600e3).toISOString().slice(0, 10);
    const lojas = [...new Set([f.dono, ...(f.lojas || [])].filter(Boolean))] as string[];
    if (e.bl == null || e.rua == null || e.pr == null) { resumo[f.id] = { st:'sem_end' }; continue; }
    const cand = (porPredio.get(chaveP(e.bl, e.rua, e.pr)) || []).filter((x) => (!lojas.length || lojas.includes(x.cnpj_id)) && (e.an == null || x.an == null || x.an === e.an));
    cand.forEach((x) => { if (Math.abs(difDiasEST(x.dia, dia)) <= 3) usados.add(x); });
    const doDia = cand.filter((x) => x.dia === dia), perto = cand.filter((x) => x.dia !== dia).sort((a, b) => Math.abs(difDiasEST(a.dia, dia)) - Math.abs(difDiasEST(b.dia, dia)));
    const resume = (L: any[]) => ({ dia:L[0].dia, quem:[...new Set(L.map((x) => x.operador))], lojas:[...new Set(L.map((x) => x.cnpj_id))],
      andares:[...new Set(L.map((x) => x.an).filter((a) => a != null))].sort((a, b) => a - b), linhas:L.reduce((t, x) => t + x.linhas, 0), div:L.reduce((t, x) => t + x.div, 0),
      contado_em:L.map((x) => x.contado_em).filter(Boolean).sort()[0] || null, finalizado_em:L.map((x) => x.finalizado_em).filter(Boolean).sort().pop() || null, sem_fim:L.reduce((t, x) => t + x.sem_fim, 0) });
    if (doDia.length) { const r = resume(doDia), pessoaOk = !f.inventariado_por || r.quem.some((q) => mesmaPessoaEST(q, f.inventariado_por));
      resumo[f.id] = { st:!pessoaOk ? 'pessoa' : r.sem_fim ? 'pendente' : 'ok', ...r }; continue; }
    if (perto.length) { const d0 = perto[0].dia, r = resume(perto.filter((x) => x.dia === d0)); resumo[f.id] = { st:'data', dif:difDiasEST(d0, dia), ...r }; continue; }
    const lj = lojas.length ? lojas : ['DIGOS', 'CACAL', 'DROSA'];
    resumo[f.id] = { st:lj.some((l) => carregado(l, dia)) ? 'nao_achou' : 'sem_carga' };
  }
  // contagens do Seenc no período que não têm ficha na central (até 3 dias de diferença), agrupadas por loja, prédio e dia
  const so = new Map<string, any>();
  for (const x of S) { if (usados.has(x) || x.dia < de || x.dia > ate || x.bl == null || x.rua == null || x.pr == null) continue;
    const k = `${x.cnpj_id}|${chaveP(x.bl, x.rua, x.pr)}|${x.dia}`, g = so.get(k) || so.set(k, { loja:x.cnpj_id, pos:`BL${x.bl}-RUA${x.rua}-P${x.pr}`, dia:x.dia, quem:new Set(), andares:new Set(), linhas:0, div:0, sem_fim:0, finalizado_em:null }).get(k);
    g.quem.add(x.operador); if (x.an != null) g.andares.add(x.an); g.linhas += x.linhas; g.div += x.div; g.sem_fim += x.sem_fim;
    if (x.finalizado_em && (!g.finalizado_em || x.finalizado_em > g.finalizado_em)) g.finalizado_em = x.finalizado_em; }
  const soSeenc = [...so.values()].map((g) => ({ ...g, quem:[...g.quem], andares:[...g.andares].sort((a: number, b: number) => a - b) }))
    .sort((a, b) => b.dia.localeCompare(a.dia) || a.pos.localeCompare(b.pos, 'pt-BR', { numeric:true })).slice(0, 2000);
  return { resumo, soSeenc };
}
// ---------- mapa do bloco: desenho (croqui), estoque por prédio, vendas por SKU (curva), bloqueios, marcas e último inventário ----------
// chave do croqui: o número do bloco ("2") ou número + loja quando a mesma numeração existe em outro lugar ("2-DIGOS" = BL2 do pavimento superior)
const chaveBlocoEST = (x: unknown) => String(x ?? '').trim().toUpperCase().replace(/[^0-9A-Z-]/g, '');
const numBlocoEST = (x: unknown) => chaveBlocoEST(x).split('-')[0].replace(/\D/g, '');
async function mapaEST(bloco: unknown, comFull = false) {
  const b = chaveBlocoEST(bloco); if (!numBlocoEST(b)) throw new Erro(400, 'Informe o bloco');
  const LAY = await sql`select bloco, nome, cnpj_id, cap_padrao, desenho, params, atualizado_em, atualizado_por from operacoes.est_layouts
    order by split_part(bloco, '-', 1)::int, bloco`;
  const lay = (LAY as any[]).find((l) => l.bloco === b); if (!lay) throw new Erro(404, `O Bloco ${b} ainda não tem croqui cadastrado`);
  const num = numBlocoEST(b), hoje = hojeBRT();
  // lojas do croqui: a dona do bloco e as que o desenho marca prédio a prédio (ex.: Bloco 2 do térreo = Cacal + D'Rosa)
  const lojas = [...new Set([lay.cnpj_id, ...((lay.desenho?.posicoes || []) as any[]).map((p) => p.loja).filter(Boolean)])] as string[];
  const loja = lay.cnpj_id;
  const SY = await sql`select distinct on (cnpj_id) id, cnpj_id, coalesce(fim, inicio) as em, origem from operacoes.rs_sync
    where cnpj_id = any(${lojas}::text[]) and status = 'ok' order by cnpj_id, id desc`;
  const sync = (SY as any[]).sort((x, y) => +new Date(x.em) - +new Date(y.em))[0] || null;   // o estoque mais antigo entre as lojas
  const re = `(^|-)BL${num}-`;
  const L = SY.length ? await sql`select path_endereco as pos, sku, max(produto) as produto, sum(estq_fisico)::float as q from operacoes.rs_estoque
    where sync_id = any(${(SY as any[]).map((x) => Number(x.id))}::bigint[]) and path_endereco ~ ${re} group by 1, 2 having sum(estq_fisico) <> 0` : [];
  const nm = await nomesEST([...new Set((L as any[]).filter((l) => !l.produto).map((l) => l.sku))]);
  for (const l of L as any[]) { if (!l.produto) l.produto = nm.get(l.sku) || null; l.pos = canonEST(l.pos); }
  // vendas dos SKUs do bloco na janela da curva do Ressuprimento (API + Seenc, sem duplicar), somando as lojas do croqui
  const [cfg] = await sql`select dias_curva from operacoes.rs_config where cnpj_id = ${loja}`;
  const dias = Number(cfg?.dias_curva || 28), skus = new Set((L as any[]).map((l) => l.sku));
  const vendas: Record<string, number> = {}; let mix: any = null, full: Record<string, unknown> | null = null;
  for (const lj of lojas) {
    const [apiIni] = await sql`select min(data_venda)::text as d from operacoes.is_itens where cnpj_id = ${lj}`;
    const m = await vendasMixRS(lj, hoje, dias, apiIni?.d || null); mix ||= m;
    for (const [sku, v] of m.vendas) if (skus.has(sku) && v.pares > 0) vendas[sku] = Math.round(((vendas[sku] || 0) + v.pares) * 100) / 100;
    if (comFull) { const F = await vendasFullRS(lj, m.de, m.ate);
      for (const [sku, v] of F.m) if (skus.has(sku) && v.pares > 0) vendas[sku] = Math.round(((vendas[sku] || 0) + v.pares) * 100) / 100;
      full = { pares: Number((full as any)?.pares || 0) + F.pares, dias: F.dias, desde: F.desde }; }
  }
  const B = await sql`select id::int, rua, predio, motivo, desde::text, por from operacoes.est_bloqueios where bloco = ${b} and ate is null order by rua, predio`;
  const M = await sql`select pai, marca from operacoes.est_marcas`;
  const I = await sql`select distinct on (path_endereco) path_endereco as pos, coalesce(data_inv, (feito_em at time zone 'America/Sao_Paulo')::date)::text as em, inventariado_por as por
    from operacoes.est_inventarios where path_endereco ~ ${re} and lojas && ${lojas}::text[] order by path_endereco, coalesce(data_inv, (feito_em at time zone 'America/Sao_Paulo')::date) desc, feito_em desc`;
  return { hoje, bloco: b, bloco_num: num, lojas, blocos: (LAY as any[]).map((l) => ({ bloco: l.bloco, nome: l.nome })), layout: { ...lay, atualizado_em: lay.atualizado_em },
    estoque: sync ? { em: sync.em, origem: sync.origem } : null, linhas: L, vendas: { dias: mix.dias, de: mix.de, ate: mix.ate, por_sku: vendas, full },
    bloqueios: B, marcas: Object.fromEntries((M as any[]).map((m) => [m.pai, m.marca])),
    inventarios: Object.fromEntries((I as any[]).map((i) => [canonEST(i.pos), i] as const).sort((a, b) => a[1].em < b[1].em ? -1 : 1).map(([k, i]) => [k, { em: i.em, por: i.por }])) };
}
async function bloqueioEST(eu: Usuario, b: any) {
  const bloco = chaveBlocoEST(b.bloco), rua = Number(b.rua), motivo = String(b.motivo ?? '').trim().slice(0, 200);
  const predios = [...new Set((Array.isArray(b.predios) ? b.predios : [b.predio]).map(Number).filter((n: number) => Number.isInteger(n) && n > 0))] as number[];
  if (!bloco || !Number.isInteger(rua) || rua < 0 || !predios.length) throw new Erro(400, 'Informe bloco, rua e prédio(s)');
  if (!motivo) throw new Erro(400, 'Informe o motivo do bloqueio (ex.: infiltração)');
  return await sql.begin(async (tx: any) => {
    let n = 0;
    for (const p of predios) { const [ja] = await tx`select 1 from operacoes.est_bloqueios where bloco = ${bloco} and rua = ${rua} and predio = ${p} and ate is null`;
      if (ja) continue; await tx`insert into operacoes.est_bloqueios (bloco, rua, predio, motivo, por) values (${bloco}, ${rua}, ${p}, ${motivo}, ${eu.login})`; n++; }
    await auditar(eu.login, 'estoque.bloqueio', `BL${bloco} R${rua} P${predios.join(',')}`, null, { motivo }, tx);
    return { ok: true, bloqueados: n };
  });
}
async function desbloqueioEST(eu: Usuario, b: any) {
  const ids = [...new Set((Array.isArray(b.ids) ? b.ids : [b.id]).map(Number).filter((n: number) => n > 0))] as number[]; if (!ids.length) throw new Erro(400, 'Nada para liberar');
  const R = await sql`update operacoes.est_bloqueios set ate = ${hojeBRT()}::date, liberado_por = ${eu.login} where id = any(${ids}::bigint[]) and ate is null returning bloco, rua, predio, motivo`;
  await auditar(eu.login, 'estoque.desbloqueio', R.map((x: any) => `BL${x.bloco} R${x.rua} P${x.predio}`).join(' ') || '-', R, null);
  return { ok: true, liberados: R.length };
}
async function marcaEST(eu: Usuario, b: any) {
  const pai = String(b.pai ?? '').trim().toUpperCase().slice(0, 80), marca = String(b.marca ?? '').trim().replace(/\s+/g, ' ').slice(0, 60);
  if (!pai) throw new Erro(400, 'Informe o modelo');
  if (!marca) { await sql`delete from operacoes.est_marcas where pai = ${pai}`; return { ok: true }; }
  await sql`insert into operacoes.est_marcas (pai, marca, por) values (${pai}, ${marca}, ${eu.login}) on conflict (pai) do update set marca = excluded.marca, por = excluded.por, em = now()`;
  return { ok: true };
}
// parâmetros do bloco: pares por palete (cap_padrao), % de enchimento padrão do plano e posições de palete por prédio
async function capEST(eu: Usuario, b: any) {
  const bloco = chaveBlocoEST(b.bloco), cap = Math.round(Number(b.cap_padrao));
  if (!bloco || !(cap >= 1 && cap <= 100000)) throw new Erro(400, 'Pares por palete: informe um número entre 1 e 100.000');
  const [ant] = await sql`select cap_padrao, params from operacoes.est_layouts where bloco = ${bloco}`; if (!ant) throw new Erro(404, 'Bloco sem croqui');
  const params: Record<string, unknown> = { ...(ant.params || {}) };
  if (b.alvo != null) { const a = Math.round(Number(b.alvo)); if (!(a >= 50 && a <= 100)) throw new Erro(400, 'Enchimento: entre 50% e 100%'); params.alvo = a; }
  if (b.vagas && typeof b.vagas === 'object') { const v: Record<string, number> = {};
    for (const [k, n] of Object.entries(b.vagas)) { if (!/^\d{1,2}-\d{1,4}$/.test(k)) continue; const x = Math.round(Number(n)); if (x >= 1 && x <= 20 && x !== 1) v[k] = x; else if (x === 1) v[k] = 1; }
    params.vagas = v; }
  await sql`update operacoes.est_layouts set cap_padrao = ${cap}, params = ${sql.json(params as never)}, atualizado_em = now(), atualizado_por = ${eu.login} where bloco = ${bloco}`;
  await auditar(eu.login, 'estoque.parametros', `BL${bloco}`, { cap_padrao: ant.cap_padrao, params: ant.params }, { cap_padrao: cap, params }); return { ok: true };
}
// quem inventariou: usuário ativo de Pessoas e acessos
async function usuarioInvEST(login: unknown) {
  const l = String(login ?? '').trim().toLowerCase(); if (!l) throw new Erro(400, 'Escolha quem fez o inventário');
  const [u] = await sql`select login, nome from operacoes.usuarios_portal where login = ${l} and ativo`;
  if (!u) throw new Erro(400, 'Escolha um usuário ativo de Pessoas e acessos'); return u;
}
const idsEST = (v: unknown) => { const I = [...new Set((Array.isArray(v) ? v : []).map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  if (!I.length) throw new Erro(400, 'Escolha ao menos um registro'); if (I.length > 2000) throw new Erro(400, 'No máximo 2.000 registros por vez'); return I; };
// corrigir a data e/ou quem inventariou
async function editarInventarioEST(eu: Usuario, b: any) {
  const I = idsEST(b.ids), hoje = hojeBRT(), set: any = {};
  if (b.data !== undefined) { if (!ehDia(b.data) || b.data > hoje || b.data < addDias(hoje, -365)) throw new Erro(400, 'Data do inventário inválida (até hoje e no máximo 1 ano atrás)'); set.data_inv = String(b.data); }
  if (b.pessoa !== undefined) { const p = await usuarioInvEST(b.pessoa); set.inventariado_por = p.nome; set.inventariado_login = p.login; }
  if (!Object.keys(set).length) throw new Erro(400, 'Nada para alterar');
  return await sql.begin(async (tx: any) => {
    const A = await tx`select id, path_endereco, data_inv::text, inventariado_por from operacoes.est_inventarios where id = any(${I}::bigint[]) for update`;
    if (A.length !== I.length) throw new Erro(404, 'Algum registro não existe mais (atualize a tela)');
    await tx`update operacoes.est_inventarios set data_inv = coalesce(${set.data_inv ?? null}::date, data_inv), inventariado_por = coalesce(${set.inventariado_por ?? null}, inventariado_por),
      inventariado_login = coalesce(${set.inventariado_login ?? null}, inventariado_login) where id = any(${I}::bigint[])`;
    await auditar(eu.login, 'estoque.inventario.editar', I.length === 1 ? A[0].path_endereco : `${I.length} registros`, A.map((a: any) => ({ id: Number(a.id), pos: a.path_endereco, data: a.data_inv, por: a.inventariado_por })), set, tx);
    return { ok: true, alterados: I.length };
  });
}
async function excluirInventarioEST(eu: Usuario, b: any) {
  const I = idsEST(b.ids);
  return await sql.begin(async (tx: any) => {
    const A = await tx`delete from operacoes.est_inventarios where id = any(${I}::bigint[]) returning id, path_endereco, data_inv::text, inventariado_por, feito_por, feito_em`;
    await auditar(eu.login, 'estoque.inventario.excluir', A.length === 1 ? A[0].path_endereco : `${A.length} registros`, A, null, tx);
    return { ok: true, excluidos: A.length };
  });
}
// reimprimir: a foto do que o sistema tinha em cada endereço quando o inventário foi registrado
async function itensInventarioEST(b: any) {
  const I = idsEST(b.ids);
  const R = await sql`select id, path_endereco as pos, lojas, data_inv::text as data_inv, inventariado_por, estoque_em, itens from operacoes.est_inventarios where id = any(${I}::bigint[]) order by path_endereco`;
  const itens = (v: any) => { let x = v; for (let k = 0; k < 2 && typeof x === 'string'; k++) { try { x = JSON.parse(x); } catch { return []; } } return Array.isArray(x) ? x : []; };
  return { registros: (R as any[]).map((r) => ({ ...r, id: Number(r.id), itens: itens(r.itens) })) };
}

// ---------- Inventários do Seenc viram ficha na central sozinhos (17/12) ----------
// Cada prédio/andar contado e FINALIZADO no Seenc (relatório de inventário do robô) vira um registro com origem 'seenc'.
// Não duplica: pula se já existe ficha (manual ou do Seenc) do mesmo andar — ou do prédio inteiro — da mesma loja até 3 dias de diferença.
// O lançamento manual faz a mesma checagem (inventarioEST) e não grava o que já está registrado.
const JANELA_DUP_INV = 3;
function cobreInvEST(a: { pos: string; lojas?: string[] | null; dia: string }, b: { pos: string; lojas?: string[] | null; dia: string }) {
  const x = partesEndEST(a.pos), y = partesEndEST(b.pos);
  if (x.bl == null || x.bl !== y.bl || x.rua !== y.rua || x.pr !== y.pr) return false;
  if (x.an != null && y.an != null && x.an !== y.an) return false;
  const la = a.lojas || [], lb = b.lojas || []; if (la.length && lb.length && !la.some((l) => lb.includes(l))) return false;
  return Math.abs(difDiasEST(a.dia, b.dia)) <= JANELA_DUP_INV;
}
async function fichasPertoEST(de: string, ate: string) {
  return (await sql`select id, path_endereco as pos, lojas, coalesce(data_inv, (feito_em at time zone 'America/Sao_Paulo')::date)::text as dia, origem
    from operacoes.est_inventarios where coalesce(data_inv, (feito_em at time zone 'America/Sao_Paulo')::date) between ${addDias(de, -JANELA_DUP_INV)}::date and ${addDias(ate, JANELA_DUP_INV)}::date`) as any[];
}
async function importarInvSeencEST(de: string, ate: string, por: string) {
  const G = await sql`select cnpj_id, dia::text as dia,
      substring(upper(endereco) from '(?:^|-)BL(\\d+)(?:-|$)')::int as bl, substring(upper(endereco) from '(?:^|-)RUA(\\d+)(?:-|$)')::int as rua,
      substring(upper(endereco) from '(?:^|-)P(\\d+)(?:-|$)')::int as pr, substring(upper(endereco) from '(?:^|-)A(\\d+)(?:-|$)')::int as an,
      string_agg(distinct initcap(lower(operador)), ', ') as quem, max(fim_em) as fim,
      jsonb_agg(jsonb_build_object('sku', sku, 'produto', produto, 'q', coalesce(qtd, 0))) as itens
    from operacoes.seenc_acoes where tipo = 'inventario' and dia between ${de}::date and ${ate}::date and coalesce(operador, '') <> ''
      and coalesce(dados->>'Status', '') !~* 'cancel' and endereco ~* '(^|-)BL\\d+-RUA\\d+-P\\d+'
    group by 1, 2, 3, 4, 5, 6 having count(*) filter (where fim_em is null) = 0`;
  const F = await fichasPertoEST(de, ate), chaves = new Set((await sql`select seenc_chave from operacoes.est_inventarios where seenc_chave is not null
    and data_inv between ${addDias(de, -1)}::date and ${addDias(ate, 1)}::date`).map((r: any) => r.seenc_chave));
  const novas: any[] = []; let jaTinha = 0;
  for (const g of G as any[]) {
    const pos = `BL${g.bl}-RUA${g.rua}-P${g.pr}${g.an != null ? `-A${g.an}` : ''}`, chave = `${g.cnpj_id}|${g.dia}|${pos}`, alvo = { pos, lojas: [g.cnpj_id], dia: g.dia };
    if (chaves.has(chave) || F.some((f) => cobreInvEST(f, alvo)) || novas.some((n) => n.seenc_chave === chave)) { jaTinha++; continue; }
    const porSku = new Map<string, any>(); for (const i of (g.itens || []) as any[]) { const k = String(i.sku || '').toUpperCase(); if (!k) continue;
      const x = porSku.get(k) || porSku.set(k, { loja: g.cnpj_id, sku: k, produto: i.produto || null, q: 0 }).get(k); x.q += Number(i.q) || 0; }
    const itens = [...porSku.values()];
    novas.push({ path_endereco: pos, lojas: [g.cnpj_id], estoque_em: g.fim, pares: itens.reduce((t, i) => t + i.q, 0), skus: itens.length, itens, obs: 'Importado do inventário do Seenc (robô)',
      data_inv: g.dia, inventariado_por: g.quem, lote: `seenc|${g.cnpj_id}|${g.dia}|BL${g.bl}-RUA${g.rua}-P${g.pr}`, feito_por: por, origem: 'seenc', seenc_chave: chave });
  }
  if (novas.length) await sql.begin(async (tx: any) => {
    for (const r of novas) await tx`insert into operacoes.est_inventarios (path_endereco, lojas, estoque_em, pares, skus, itens, obs, data_inv, inventariado_por, lote, feito_por, origem, seenc_chave)
      values (${r.path_endereco}, ${r.lojas}, ${r.estoque_em}, ${r.pares}, ${r.skus}, ${tx.json(r.itens)}, ${r.obs}, ${r.data_inv}::date, ${r.inventariado_por}, ${r.lote}, ${r.feito_por}, ${r.origem}, ${r.seenc_chave})
      on conflict do nothing`;
    await auditar(por, 'estoque.inventario.seenc', `${novas.length} endereço(s)`, null, { de, ate, importados: novas.length, ja_tinha: jaTinha }, tx);
  });
  return { ok: true, importados: novas.length, ja_tinha: jaTinha, de, ate };
}

// ---------- Gestão - Estoque › Rastreio - Movimentações (17/12): quem mexeu no SKU / no endereço ----------
// Fonte: ações do Seenc que o robô baixa (separação, alocação, movimentação, inventário, conferência). Nome da pessoa: só para quem edita
// estoque ou pessoas (rastrear falha de processo); os demais veem a ação sem o nome.
const TIPOS_RASTREIO = ['separacao', 'alocacao', 'movimentacao', 'inventario', 'conferencia'];
async function rastreioEST(q: URLSearchParams, comNome: boolean) {
  const lojas = lojasEST(q.get('loja')), h = hojeBRT();
  const de = ehDia(q.get('de')) ? String(q.get('de')) : addDias(h, -60), ate = ehDia(q.get('ate')) ? String(q.get('ate')) : h;
  if (de > ate || difDias(de, ate) > 200) throw new Erro(400, 'Período inválido (até 200 dias)');
  const sku = String(q.get('sku') || '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 60);
  const end = String(q.get('end') || '').trim().toUpperCase().replace(/\s+/g, '').replace(/^AR\d+-/, '').slice(0, 40);
  if (sku.length < 3 && end.length < 3) throw new Erro(400, 'Informe o SKU (pai ou variação) ou o endereço');
  if (end && !/^[A-Z0-9-]+$/.test(end)) throw new Erro(400, 'Endereço inválido');
  const tipos = String(q.get('tipos') || TIPOS_RASTREIO.join(',')).split(',').filter((t) => TIPOS_RASTREIO.includes(t));
  const skuEsc = sku.replace(/[\\%_]/g, (c) => '\\' + c), re = end ? `(^|-)${end.replace(/-/g, '-')}(-|$)` : null;
  const R = await sql`select tipo, cnpj_id as loja, dia::text as dia, coalesce(feito_em, fim_em, inicio_em) as em,
      ${comNome ? sql`initcap(lower(operador))` : sql`null::text`} as operador, sku, produto, endereco, endereco_destino, qtd::float8 as qtd, qtd_solicitada::float8 as qtd_sol, pedido,
      dados->>'Quantidade anterior' as qa, dados->>'Quantidade posterior' as qp, dados->>'Quantidade anterior (origem)' as qao, dados->>'Quantidade posterior (origem)' as qpo,
      dados->>'Quantidade anterior (destino)' as qad, dados->>'Quantidade posterior (destino)' as qpd, dados->>'Status' as status, dados->>'Resultado do produto' as resultado,
      motivo_abandono
    from operacoes.seenc_acoes
    where tipo = any(${tipos}::text[]) and cnpj_id = any(${lojas}::text[]) and dia between ${de}::date and ${ate}::date
      and (${sku} = '' or upper(sku) = ${sku} or upper(sku) like ${skuEsc + '-%'})
      and (${re}::text is null or upper(coalesce(endereco, '')) ~ ${re}::text or upper(coalesce(endereco_destino, '')) ~ ${re}::text)
    order by coalesce(feito_em, fim_em, inicio_em) desc nulls last, id desc limit 3000`;
  return { de, ate, lojas, sku, end, linhas: R, limite: R.length >= 3000, com_nome: comNome };
}

// ---------- Gestão - Estoque › Avaliação de produtos (17/12): saldo, entradas, saídas e dias sem venda por SKU ----------
// Saída = separação no Seenc (venda = Cross/sem canal; Full = envio para o Full). Entrada = alocação. Saldo = estoque atual do Seenc;
// a curva usa a foto diária de abertura (rs_estoque_dia, desde 24/11/2026) e, antes dela, reconstrói para trás com entradas e saídas.
const paiSkuEST = (sku: string) => { const p = String(sku || '').toUpperCase().split('-'); return p.length > 2 ? p.slice(0, -2).join('-') : p.join('-'); };
async function avaliacaoEST(q: URLSearchParams) {
  const lojas = lojasEST(q.get('loja')), h = hojeBRT();
  const de = ehDia(q.get('de')) ? String(q.get('de')) : addDias(h, -89), ate = ehDia(q.get('ate')) ? String(q.get('ate')) : h;
  if (de > ate || difDias(de, ate) > 370) throw new Erro(400, 'Período inválido (até 1 ano)');
  const S = await syncsEST(lojas), ids = S.map((x) => Number(x.id));
  const R = await sql`with e as (select upper(sku) as sku, max(produto) as produto, sum(estq_fisico)::float8 as saldo from operacoes.rs_estoque where sync_id = any(${ids}::bigint[]) group by 1),
      s as (select upper(sku) as sku, coalesce(sum(pares) filter (where dia between ${de}::date and ${ate}::date and classe <> 'full'), 0)::float8 as vendas,
              coalesce(sum(pares) filter (where dia between ${de}::date and ${ate}::date and classe = 'full'), 0)::float8 as full_,
              max(dia) filter (where classe <> 'full') as ult_venda, max(dia) filter (where classe = 'full') as ult_full
            from operacoes.vw_seenc_separacao where cnpj_id = any(${lojas}::text[]) and sku is not null group by 1),
      a as (select upper(sku) as sku, coalesce(sum(qtd) filter (where dia between ${de}::date and ${ate}::date), 0)::float8 as entradas, max(dia) as ult_entrada, min(dia) as pri_entrada
            from operacoes.seenc_acoes where tipo = 'alocacao' and cnpj_id = any(${lojas}::text[]) and sku is not null group by 1),
      n as (select distinct on (upper(sku)) upper(sku) as sku, produto from operacoes.seenc_acoes where cnpj_id = any(${lojas}::text[]) and produto is not null and dia >= ${addDias(de, -60)}::date order by upper(sku), dia desc),
      -- 27/12: último inventário do item no Seenc (contagem de inventário com o SKU, qualquer data)
      i as (select upper(sku) as sku, max(dia) as ult_inv from operacoes.seenc_acoes where tipo = 'inventario' and cnpj_id = any(${lojas}::text[]) and sku is not null group by 1)
    select k.sku, coalesce(e.produto, n.produto) as produto, coalesce(e.saldo, 0) as saldo, coalesce(a.entradas, 0) as entradas, coalesce(s.vendas, 0) as vendas, coalesce(s.full_, 0) as full_,
      s.ult_venda::text as ult_venda, s.ult_full::text as ult_full, a.ult_entrada::text as ult_entrada, a.pri_entrada::text as pri_entrada, i.ult_inv::text as ult_inv
    from (select sku from e union select sku from s where vendas + full_ > 0 union select sku from a where entradas > 0) k
    left join e using (sku) left join s using (sku) left join a using (sku) left join n using (sku) left join i using (sku)
    where coalesce(e.saldo, 0) <> 0 or coalesce(s.vendas, 0) + coalesce(s.full_, 0) > 0 or coalesce(a.entradas, 0) > 0`;
  const [ini] = await sql`select min(dia)::text as d from operacoes.seenc_acoes where tipo = 'separacao' and cnpj_id = any(${lojas}::text[])`;
  return { de, ate, hoje: h, lojas, estoque: S.map((x) => ({ loja: x.cnpj_id, em: x.em })), dados_desde: ini?.d || null,
    skus: (R as any[]).map((r) => [r.sku, paiSkuEST(r.sku), r.produto || '', r.saldo, r.entradas, r.vendas, r.full_, r.ult_venda, r.ult_full, r.ult_entrada, r.pri_entrada, r.ult_inv]) };
}
async function avaliacaoPaiEST(q: URLSearchParams) {
  const lojas = lojasEST(q.get('loja')), h = hojeBRT(), pai = String(q.get('pai') || '').trim().toUpperCase().slice(0, 60);
  const de = ehDia(q.get('de')) ? String(q.get('de')) : addDias(h, -89), ate = ehDia(q.get('ate')) ? String(q.get('ate')) : h;
  if (pai.length < 3) throw new Erro(400, 'Informe o SKU pai'); if (de > ate || difDias(de, ate) > 370) throw new Erro(400, 'Período inválido (até 1 ano)');
  const pat = pai.replace(/[\\%_]/g, (c) => '\\' + c) + '-%';
  const [F, Sx, A, M] = await Promise.all([
    sql`select dia::text as dia, sum(q)::float8 as q from operacoes.rs_estoque_dia where cnpj_id = any(${lojas}::text[]) and upper(sku) like ${pat} and dia between ${de}::date and ${ate}::date group by 1 order by 1`,
    sql`select dia::text as dia, coalesce(sum(pares) filter (where classe <> 'full'), 0)::float8 as vendas, coalesce(sum(pares) filter (where classe = 'full'), 0)::float8 as full_
      from operacoes.vw_seenc_separacao where cnpj_id = any(${lojas}::text[]) and upper(sku) like ${pat} and dia between ${de}::date and ${ate}::date group by 1`,
    sql`select dia::text as dia, sum(qtd)::float8 as q from operacoes.seenc_acoes where tipo = 'alocacao' and cnpj_id = any(${lojas}::text[]) and upper(sku) like ${pat} and dia between ${de}::date and ${ate}::date group by 1`,
    sql`select dia::text as dia, sum(qtd)::float8 as q from operacoes.seenc_acoes where tipo = 'inventario' and cnpj_id = any(${lojas}::text[]) and upper(sku) like ${pat} and dia between ${de}::date and ${ate}::date
      and coalesce(dados->>'Quantidade anterior', '') <> '' group by 1`]);
  const S = await syncsEST(lojas), ids = S.map((x) => Number(x.id));
  const [agora] = ids.length ? await sql`select coalesce(sum(estq_fisico), 0)::float8 as q from operacoes.rs_estoque where sync_id = any(${ids}::bigint[]) and upper(sku) like ${pat}` : [{ q: 0 }];
  return { pai, de, ate, hoje: h, lojas, saldo_atual: Number(agora?.q || 0), fotos: F, saidas: Sx, entradas: A, inventarios: M };
}
// registra o inventário dos endereços: a foto do que o sistema tem AGORA em cada um (calculada aqui, não vem do navegador)
async function inventarioEST(eu: Usuario, b: any) {
  const lojas = lojasEST(b.loja), P = posicoesEST(b.posicoes), obs = String(b.obs ?? '').trim().slice(0, 300) || null, hoje = hojeBRT();
  const dataInv = ehDia(b.data) ? String(b.data) : hoje;
  const pes = await usuarioInvEST(b.pessoa);
  const quemInv = String(pes.nome), quemLogin = String(pes.login);
  if (dataInv > hoje || dataInv < addDias(hoje, -60)) throw new Erro(400, 'Data do inventário inválida (de hoje até 60 dias atrás)');
  const donoDe = await donosEST();
  const lote = crypto.randomUUID(), { S, L } = await itensEST(lojas, P), em = S.length ? S.map((x) => new Date(x.em).getTime()).sort()[0] : null;
  // não duplica: endereço que já tem ficha (do Seenc ou manual) do mesmo andar/prédio e loja até 3 dias de diferença fica de fora
  const perto = await fichasPertoEST(dataInv, dataInv), ja: string[] = [];
  const P2 = P.filter((pos) => { const I = L.filter((l) => l.pos === pos), lj = [...new Set(I.map((l) => l.loja))].length ? [...new Set(I.map((l) => l.loja))] : donoDe(pos) ? [donoDe(pos)] : lojas;
    const dup = perto.some((f) => cobreInvEST(f, { pos, lojas: lj as string[], dia: dataInv })); if (dup) ja.push(pos); return !dup; });
  if (!P2.length) return { ok: true, registrados: 0, ja_registrados: ja };
  const rows = P2.map((pos) => { const I = L.filter((l) => l.pos === pos);
    return { path_endereco: pos, lojas: [...new Set(I.map((l) => l.loja))].length ? [...new Set(I.map((l) => l.loja))] : donoDe(pos) ? [donoDe(pos)] : lojas, estoque_em: em ? new Date(em).toISOString() : null,
      pares: I.reduce((t, l) => t + l.q, 0), skus: new Set(I.map((l) => l.sku)).size, itens: I.map((l) => ({ loja: l.loja, sku: l.sku, produto: l.produto, q: l.q })), obs, data_inv: dataInv, inventariado_por: quemInv, inventariado_login: quemLogin, feito_por: eu.login }; });
  await sql.begin(async (tx: any) => {
    for (const r of rows) await tx`insert into operacoes.est_inventarios (path_endereco, lojas, estoque_em, pares, skus, itens, obs, data_inv, inventariado_por, inventariado_login, lote, feito_por)
      values (${r.path_endereco}, ${r.lojas}, ${r.estoque_em}, ${r.pares}, ${r.skus}, ${tx.json(r.itens)}, ${r.obs}, ${r.data_inv}::date, ${r.inventariado_por}, ${r.inventariado_login}, ${lote}, ${r.feito_por})`;
    await auditar(eu.login, 'estoque.inventario', P2.length === 1 ? P2[0] : `${P2.length} endereços`, null, { posicoes: P2, data: dataInv, inventariado_por: quemInv, inventariado_login: quemLogin, obs, ja_registrados: ja }, tx);
  });
  return { ok: true, registrados: rows.length, ja_registrados: ja };
}

// ================= Gestão - Venda Funcionários (Comercial) =================
// Solicitado → Separado → Entregue (aguardando pagamento) → Pago. Preço = custo + markup (35%). Pagamento só por Pix, em até 3 parcelas
// que vencem nos dias de pagamento dos funcionários (5º dia útil de cada mês): a 1ª no próximo pagamento depois da entrega, as outras nos meses seguintes.
// Valores só para quem lança (vendafunc: gerir) e o financeiro (vendafunc_fin: ver).
const MARKUP_VF = 35;
const FORMAS_VF: Record<string, string> = { pix: 'Pix', dinheiro: 'Dinheiro', debito: 'Cartão de débito', credito: 'Cartão de crédito', transferencia: 'Transferência', folha: 'Desconto em folha' };
const r2VF = (n: number) => Math.round(n * 100) / 100;
// feriados nacionais (fixos + móveis pela Páscoa)
function feriadosVF(ano: number) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  const pascoa = `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  return new Set([`${ano}-01-01`, `${ano}-04-21`, `${ano}-05-01`, `${ano}-09-07`, `${ano}-10-12`, `${ano}-11-02`, `${ano}-11-15`, `${ano}-11-20`, `${ano}-12-25`,
    addDias(pascoa, -48), addDias(pascoa, -47), addDias(pascoa, -2), addDias(pascoa, 60)]);
}
function proximoDiaUtilVF(d: string) {
  let x = addDias(d, 1);
  for (let k = 0; k < 15; k++) { const dow = new Date(x + 'T12:00:00Z').getUTCDay(); if (dow !== 0 && dow !== 6 && !feriadosVF(Number(x.slice(0, 4))).has(x)) return x; x = addDias(x, 1); }
  return x;
}
// dia de pagamento dos funcionários: 5º dia útil do mês (segunda a sexta, sem feriado nacional)
function quintoDiaUtilVF(ano: number, mes: number) {
  let d = addDias(`${ano}-${String(mes).padStart(2, '0')}-01`, -1);
  for (let k = 0; k < 5; k++) d = proximoDiaUtilVF(d);
  return d;
}
function parcelasVF(total: number, n: number, base: string) {
  const cents = Math.round(total * 100), parte = Math.floor(cents / n), sobra = cents - parte * n, P: { n: number; vencimento: string; valor: number }[] = [];
  let ano = Number(base.slice(0, 4)), mes = Number(base.slice(5, 7));
  if (quintoDiaUtilVF(ano, mes) <= base) { mes++; if (mes > 12) { mes = 1; ano++; } }   // o pagamento deste mês já passou (ou é hoje): começa no próximo
  for (let i = 1; i <= n; i++) {
    P.push({ n: i, vencimento: quintoDiaUtilVF(ano, mes), valor: (parte + (i === 1 ? sobra : 0)) / 100 });
    mes++; if (mes > 12) { mes = 1; ano++; }
  }
  return P;
}
// "5338-211-23572-PT-39" → nº 39, cor PT; "11102-381-AXIS-PT-BC-42" → cor PT-BC
function corTamVF(sku: string) {
  const s = String(sku || '').toUpperCase().split('-'); let tam = '', cor: string[] = [];
  if (s.length > 1 && /^\d{1,2}([.,]5)?$/.test(s[s.length - 1])) tam = s.pop() as string;
  while (s.length > 1 && /^[A-Z]{1,3}$/.test(s[s.length - 1]) && cor.length < 3) cor.unshift(s.pop() as string);   // cor = siglas de até 3 letras (PT, BC, AVL)
  return { cor: cor.join('-'), tamanho: tam };
}
// coluna date do Postgres chega como Date (String(Date) = "Wed Nov 18 …"): sempre AAAA-MM-DD
const diaVF = (v: unknown) => v == null ? null : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);
// "Cor: Preto" / "Tamanho: 40" (como vem do orders/items) → "Preto" / "40"
const attrVF = (v: unknown) => v == null ? null : String(v).replace(/^\s*(cor|tamanho|numera[cç][aã]o|n[ºo°]\.?)\s*:\s*/i, '').trim() || null;
const veValoresVF = (u: Usuario) => ORDEM_NIVEL[u.permissoes.vendafunc || 'nenhum'] >= ORDEM_NIVEL.gerir || ORDEM_NIVEL[u.permissoes.vendafunc_fin || 'nenhum'] >= ORDEM_NIVEL.ver;
async function listarVF(eu: Usuario, dias: number) {
  const val = veValoresVF(eu), hoje = hojeBRT();
  const P = await sql`select * from operacoes.vf_pedidos where coalesce(origem, 'portal') = 'portal' and (status in ('solicitado', 'separado', 'entregue')
      or coalesce(pago_em, cancelado_em, atualizado_em) >= now() - make_interval(days => ${dias})) order by id desc limit 1500`;
  const ids = P.map((p: any) => Number(p.id));
  const I = ids.length ? await sql`select * from operacoes.vf_itens where pedido_id = any(${ids}::bigint[]) order by id` : [];
  const Q = ids.length && val ? await sql`select * from operacoes.vf_parcelas where pedido_id = any(${ids}::bigint[]) order by pedido_id, n` : [];
  const pedidos = P.map((p: any) => {
    const itens = (I as any[]).filter((i) => Number(i.pedido_id) === Number(p.id)).map((i) => ({ id: Number(i.id), cnpj_id: i.cnpj_id, sku: i.sku, produto: i.produto, cor: attrVF(i.cor), tamanho: attrVF(i.tamanho),
      qtd: i.qtd, posicao: i.posicao, ...(val ? { custo: Number(i.custo), preco: Number(i.preco) } : {}) }));
    const x: any = { id: Number(p.id), funcionario: p.funcionario, retirada_prevista: diaVF(p.retirada_prevista), status: p.status,
      forma: p.forma, parcelas: p.parcelas, obs: p.obs, nf: p.nf || null, solicitado_em: p.solicitado_em, solicitado_por: p.solicitado_por, separado_em: p.separado_em, separado_por: p.separado_por,
      entregue_em: p.entregue_em, entregue_por: p.entregue_por, pago_em: p.pago_em, cancelado_em: p.cancelado_em, cancelado_por: p.cancelado_por, motivo_cancel: p.motivo_cancel, itens };
    if (val) { x.markup = Number(p.markup); x.total = Number(p.total);
      x.parc = (Q as any[]).filter((q) => Number(q.pedido_id) === Number(p.id)).map((q) => ({ id: Number(q.id), n: q.n, vencimento: diaVF(q.vencimento), valor: Number(q.valor),
        pago_em: diaVF(q.pago_em), pago_valor: q.pago_valor == null ? null : Number(q.pago_valor), baixa_por: q.baixa_por, obs: q.obs })); }
    return x;
  });
  const funcs = await sql`select funcionario from operacoes.vf_pedidos group by 1 order by max(id) desc limit 300`;
  return { hoje, valores: val, markup: MARKUP_VF, formas: FORMAS_VF, pedidos, funcionarios: funcs.map((f: any) => f.funcionario) };
}
// estoque para escolher o par: último estoque completo da loja (Ressuprimento), área de ressuprimento primeiro (Digos: Bloco 4)
async function estoqueVF(loja: string, qRaw: string) {
  if (!LOJAS_WEESU[loja]) throw new Erro(400, 'Loja inválida');
  const q = String(qRaw || '').trim().toUpperCase(); if (q.length < 3) throw new Erro(400, 'Digite pelo menos 3 caracteres do SKU ou do nome');
  const [sync] = await sql`select id, fim, inicio, origem from operacoes.rs_sync where cnpj_id = ${loja} and status = 'ok' order by id desc limit 1`;
  if (!sync) return { estoque: null, linhas: [] };
  const [cfg] = await sql`select areas from operacoes.rs_config where cnpj_id = ${loja}`;
  const areas = (cfg?.areas || []) as string[];
  const porNome = await sql`select sku from (select sku, produto from operacoes.rs_vendas where cnpj_id = ${loja}
      union select sku, nome from operacoes.cad_produtos where cnpj_id = ${loja}) t where upper(produto) like ${'%' + q + '%'} group by sku limit 400`;
  const L = await sql`select sku, path_endereco as pos, sum(estq_fisico)::float as q, max(produto) as produto from operacoes.rs_estoque
      where sync_id = ${sync.id} and (sku like ${q + '%'} or sku like ${'%-' + q + '%'} or upper(coalesce(produto, '')) like ${'%' + q + '%'} or sku = any(${porNome.map((r: any) => r.sku)}::text[]))
      group by 1, 2 limit 1500`;
  const skus = [...new Set((L as any[]).map((l) => l.sku))];
  const nomes = skus.length ? await sql`select distinct on (sku) sku, produto, cor, tamanho from (
      select sku, nome as produto, cor, tamanho, 1 as o from operacoes.cad_produtos where cnpj_id = ${loja} and sku = any(${skus}::text[])
      union all select sku, produto, null, null, 2 from operacoes.rs_vendas where cnpj_id = ${loja} and sku = any(${skus}::text[])) t order by sku, o` : [];
  const nm = new Map((nomes as any[]).map((n) => [n.sku, n]));
  // já prometido em pedidos de funcionário ainda não separados (mesma loja, SKU e endereço)
  const res = await sql`select i.sku, i.posicao, sum(i.qtd)::int as q from operacoes.vf_itens i join operacoes.vf_pedidos p on p.id = i.pedido_id
      where p.status = 'solicitado' and i.cnpj_id = ${loja} and i.sku = any(${skus}::text[]) group by 1, 2`;
  const rv = new Map((res as any[]).map((r) => [`${r.sku}|${r.posicao}`, r.q]));
  const linhas = (L as any[]).map((l) => { const area = naAreaRS(l.pos, areas), zer = !area && /(^|-)BL0(-|$)|(^|-)RUA0(-|$)/.test(l.pos), n = nm.get(l.sku) || {}, ct = corTamVF(l.sku);
      const reservado = rv.get(`${l.sku}|${l.pos}`) || 0;
      return { sku: l.sku, pos: l.pos, saldo: l.q, reservado, disponivel: Math.max(0, l.q - reservado), area, zerado: zer, produto: l.produto || n.produto || null,
        cor: attrVF(n.cor) || ct.cor, tamanho: ct.tamanho || attrVF(n.tamanho) }; })
    .sort((a, b) => a.sku.localeCompare(b.sku, 'pt', { numeric: true }) || Number(b.area) - Number(a.area) || Number(a.zerado) - Number(b.zerado) || b.disponivel - a.disponivel || a.pos.localeCompare(b.pos, 'pt', { numeric: true }));
  return { estoque: { em: sync.fim || sync.inicio, origem: sync.origem }, areas, linhas };
}
async function salvarVF(eu: Usuario, b: any) {
  const id = Number(b.id) || 0;
  const func = String(b.funcionario || '').trim().slice(0, 100); if (!func) throw new Erro(400, 'Informe o nome do funcionário');
  const ret = b.retirada_prevista && ehDia(String(b.retirada_prevista)) ? String(b.retirada_prevista) : null;
  const forma = 'pix';   // venda a funcionário: só Pix
  const nf = String(b.nf ?? '').trim().replace(/\s+/g, ' ').slice(0, 40) || null;   // opcional
  const np = Math.round(Number(b.parcelas)); if (!(np >= 1 && np <= 3)) throw new Erro(400, 'Parcelas: de 1 a 3');
  const itens = (Array.isArray(b.itens) ? b.itens : []).slice(0, 40).map((i: any) => {
    const loja = String(i.cnpj_id || ''), sku = String(i.sku || '').trim().toUpperCase().slice(0, 80), custo = Number(String(i.custo ?? '').replace(',', '.'));
    if (!LOJAS_WEESU[loja]) throw new Erro(400, 'Item sem loja'); if (!sku) throw new Erro(400, 'Item sem SKU');
    if (!Number.isFinite(custo) || custo <= 0) throw new Erro(400, `Informe o custo de compra de ${sku}`);
    const qtd = Math.round(Number(i.qtd) || 1); if (qtd < 1 || qtd > 20) throw new Erro(400, `Quantidade inválida em ${sku}`);
    const ct = corTamVF(sku);
    return { cnpj_id: loja, sku, produto: i.produto ? String(i.produto).slice(0, 200) : null, cor: String(attrVF(i.cor) || ct.cor || '').slice(0, 40) || null, tamanho: String(ct.tamanho || attrVF(i.tamanho) || '').slice(0, 10) || null,
      qtd, posicao: i.posicao ? String(i.posicao).toUpperCase().replace(/\s+/g, '').slice(0, 80) : null, custo: r2VF(custo), preco: r2VF(custo * (1 + MARKUP_VF / 100)) };
  });
  if (!itens.length) throw new Erro(400, 'Inclua ao menos um par');
  const total = r2VF(itens.reduce((t: number, i: any) => t + i.preco * i.qtd, 0));
  return await sql.begin(async (tx: any) => {
    let pid = id, antes: any = null;
    if (id) {
      [antes] = await tx`select * from operacoes.vf_pedidos where id = ${id} for update`;
      if (!antes) throw new Erro(404, 'Pedido não encontrado');
      if (!['solicitado', 'separado'].includes(antes.status)) throw new Erro(400, 'Só dá para editar pedidos ainda não entregues');
      await tx`update operacoes.vf_pedidos set funcionario = ${func}, retirada_prevista = ${ret}, forma = ${forma}, parcelas = ${np}, markup = ${MARKUP_VF}, total = ${total}, nf = ${nf},
        obs = ${String(b.obs || '').slice(0, 500) || null}, atualizado_em = now() where id = ${id}`;
      await tx`delete from operacoes.vf_itens where pedido_id = ${id}`;
      await tx`delete from operacoes.vf_parcelas where pedido_id = ${id}`;
    } else {
      const [n] = await tx`insert into operacoes.vf_pedidos (funcionario, retirada_prevista, forma, parcelas, markup, total, obs, nf, solicitado_por)
        values (${func}, ${ret}, ${forma}, ${np}, ${MARKUP_VF}, ${total}, ${String(b.obs || '').slice(0, 500) || null}, ${nf}, ${eu.login}) returning id`;
      pid = Number(n.id);
    }
    await tx`insert into operacoes.vf_itens ${tx(itens.map((i: any) => ({ ...i, pedido_id: pid })) as never, 'pedido_id', 'cnpj_id', 'sku', 'produto', 'cor', 'tamanho', 'qtd', 'posicao', 'custo', 'preco')}`;
    // vencimentos provisórios a partir da retirada prevista (ou de hoje); na entrega eles são refeitos a partir do dia da entrega
    const P = parcelasVF(total, np, ret && ret > hojeBRT() ? ret : hojeBRT());
    await tx`insert into operacoes.vf_parcelas ${tx(P.map((p) => ({ ...p, pedido_id: pid })) as never, 'pedido_id', 'n', 'vencimento', 'valor')}`;
    await auditar(eu.login, id ? 'vendafunc.editar' : 'vendafunc.criar', String(pid), antes ? { total: antes.total, parcelas: antes.parcelas } : null, { funcionario: func, total, parcelas: np, itens: itens.length }, tx);
    return { ok: true, id: pid, total };
  });
}
async function statusVF(eu: Usuario, b: any) {
  const id = Number(b.id), para = String(b.status || '');
  const [p] = await sql`select * from operacoes.vf_pedidos where id = ${id}`; if (!p) throw new Erro(404, 'Pedido não encontrado');
  const nivel = ORDEM_NIVEL[eu.permissoes.vendafunc || 'nenhum'];
  const precisa = (n: string) => { if (nivel < ORDEM_NIVEL[n]) throw new Erro(403, 'Seu acesso não permite esta mudança'); };
  if (para === 'separado') { precisa('editar'); if (p.status !== 'solicitado') throw new Erro(400, 'Só pedidos "Solicitado" vão para Separado');
    await sql`update operacoes.vf_pedidos set status = 'separado', separado_em = now(), separado_por = ${eu.login}, atualizado_em = now() where id = ${id}`; }
  else if (para === 'entregue') { precisa('editar'); if (!['solicitado', 'separado'].includes(p.status)) throw new Erro(400, 'Este pedido já foi entregue');
    // vencimentos contam do dia da entrega (1ª no próximo dia de pagamento), se nenhuma parcela foi paga ainda
    await sql.begin(async (tx: any) => {
      await tx`update operacoes.vf_pedidos set status = 'entregue', entregue_em = now(), entregue_por = ${eu.login}, separado_em = coalesce(separado_em, now()),
        separado_por = coalesce(separado_por, ${eu.login}), atualizado_em = now() where id = ${id}`;
      const [pg] = await tx`select count(*)::int as n from operacoes.vf_parcelas where pedido_id = ${id} and pago_em is not null`;
      if (!pg.n) { await tx`delete from operacoes.vf_parcelas where pedido_id = ${id}`;
        const P = parcelasVF(Number(p.total), p.parcelas, hojeBRT());
        await tx`insert into operacoes.vf_parcelas ${tx(P.map((x) => ({ ...x, pedido_id: id })) as never, 'pedido_id', 'n', 'vencimento', 'valor')}`; }
      // pago adiantado inteiro: já entra como Pago
      const [ab] = await tx`select count(*) filter (where pago_em is null)::int as n from operacoes.vf_parcelas where pedido_id = ${id}`;
      if (!ab.n) await tx`update operacoes.vf_pedidos set status = 'pago', pago_em = now() where id = ${id}`;
    }); }
  else if (para === 'cancelado') { precisa('gerir'); if (['pago', 'cancelado'].includes(p.status)) throw new Erro(400, 'Pedido pago ou já cancelado');
    const [pg] = await sql`select count(*)::int as n from operacoes.vf_parcelas where pedido_id = ${id} and pago_em is not null`;
    if (pg.n) throw new Erro(400, 'Há parcela paga: estorne a baixa antes de cancelar');
    const mot = String(b.motivo || '').trim().slice(0, 200); if (!mot) throw new Erro(400, 'Informe o motivo do cancelamento');
    await sql`update operacoes.vf_pedidos set status = 'cancelado', cancelado_em = now(), cancelado_por = ${eu.login}, motivo_cancel = ${mot}, atualizado_em = now() where id = ${id}`; }
  else if (para === 'voltar') { precisa('gerir');
    const volta: Record<string, string> = { separado: 'solicitado', entregue: 'separado' }; const v = volta[p.status]; if (!v) throw new Erro(400, 'Não dá para voltar desta etapa');
    if (v === 'solicitado') await sql`update operacoes.vf_pedidos set status = 'solicitado', separado_em = null, separado_por = null, atualizado_em = now() where id = ${id}`;
    else { const [pg] = await sql`select count(*)::int as n from operacoes.vf_parcelas where pedido_id = ${id} and pago_em is not null`;
      if (pg.n) throw new Erro(400, 'Há parcela paga: estorne a baixa antes de voltar');
      await sql`update operacoes.vf_pedidos set status = 'separado', entregue_em = null, entregue_por = null, atualizado_em = now() where id = ${id}`; } }
  else throw new Erro(400, 'Etapa inválida');
  await auditar(eu.login, 'vendafunc.status', String(id), { status: p.status }, { status: para, motivo: b.motivo || null });
  return { ok: true };
}
async function baixaVF(eu: Usuario, b: any) {
  const pid = Number(b.parcela_id);
  const [q] = await sql`select q.*, p.status from operacoes.vf_parcelas q join operacoes.vf_pedidos p on p.id = q.pedido_id where q.id = ${pid}`;
  if (!q) throw new Erro(404, 'Parcela não encontrada');
  if (q.status === 'cancelado') throw new Erro(400, 'Pedido cancelado');
  if (b.estornar) {
    await sql.begin(async (tx: any) => {
      await tx`update operacoes.vf_parcelas set pago_em = null, pago_valor = null, baixa_por = null, baixa_em = null, obs = ${String(b.obs || '').slice(0, 200) || null} where id = ${pid}`;
      await tx`update operacoes.vf_pedidos set status = case when status = 'pago' then 'entregue' else status end, pago_em = null, atualizado_em = now() where id = ${q.pedido_id}`;
    });
    await auditar(eu.login, 'vendafunc.estorno', String(q.pedido_id), { parcela: q.n, pago_em: q.pago_em, valor: q.pago_valor }, null);
    return { ok: true };
  }
  // pagamento adiantado (antes da entrega) é aceito; o pedido só vira "Pago" depois de entregue
  const data = ehDia(String(b.pago_em || '')) ? String(b.pago_em) : hojeBRT();
  if (data > hojeBRT()) throw new Erro(400, 'A data do pagamento não pode ser no futuro');
  const valor = b.valor == null || b.valor === '' ? Number(q.valor) : Number(String(b.valor).replace(',', '.'));
  if (!Number.isFinite(valor) || valor <= 0) throw new Erro(400, 'Valor recebido inválido');
  await sql.begin(async (tx: any) => {
    await tx`update operacoes.vf_parcelas set pago_em = ${data}::date, pago_valor = ${r2VF(valor)}, baixa_por = ${eu.login}, baixa_em = now(), obs = ${String(b.obs || '').slice(0, 200) || null} where id = ${pid}`;
    const [f] = await tx`select count(*) filter (where pago_em is null)::int as abertas from operacoes.vf_parcelas where pedido_id = ${q.pedido_id}`;
    if (!f.abertas) await tx`update operacoes.vf_pedidos set status = 'pago', pago_em = now(), atualizado_em = now() where id = ${q.pedido_id} and status = 'entregue'`;
  });
  await auditar(eu.login, 'vendafunc.baixa', String(q.pedido_id), null, { parcela: q.n, pago_em: data, valor });
  return { ok: true };
}
// parcelas pendentes de vendas antigas (controle em Excel, sem SKU): um "pedido" de origem 'legado' por funcionário, já entregue
// valor: número (do portal) ou texto em formato brasileiro ("1.234,56", "84,67") ou com ponto decimal ("84.67")
function valorVF(v: unknown) {
  if (typeof v === 'number') return v;
  const s = String(v ?? '').trim().replace(/[R$\s]/g, '');
  if (!s) return NaN;
  return Number(/,/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s);
}
// vencimento: data (AAAA-MM-DD) ou só o mês (AAAA-MM) → 5º dia útil daquele mês (dia de pagamento)
function vencVF(v: unknown) {
  const s = String(v ?? '').trim();
  if (/^\d{4}-\d{2}$/.test(s)) return quintoDiaUtilVF(Number(s.slice(0, 4)), Number(s.slice(5, 7)));
  return ehDia(s) ? s : null;
}
async function legadoVF(eu: Usuario, b: any) {
  type LinhaLeg = { func: string; venc: string; valor: number; nf: string | null };
  const L: LinhaLeg[] = (Array.isArray(b.linhas) ? b.linhas : []).slice(0, 2000).map((l: any, k: number) => {
    const func = String(l.funcionario || '').trim().slice(0, 100), venc = vencVF(l.vencimento), valor = valorVF(l.valor);
    if (!func) throw new Erro(400, `Linha ${k + 1}: falta o nome do funcionário`);
    if (!venc) throw new Erro(400, `Linha ${k + 1} (${func}): vencimento inválido`);
    if (!Number.isFinite(valor) || valor <= 0) throw new Erro(400, `Linha ${k + 1} (${func}): valor inválido`);
    return { func, venc, valor: r2VF(valor), nf: String(l.nf ?? '').trim().slice(0, 40) || null };
  });
  if (!L.length) throw new Erro(400, 'Nenhuma parcela informada');
  const desc = String(b.descricao || '').trim().slice(0, 200) || 'Saldo anterior (controle em Excel)';
  // um lançamento por funcionário + NF (vendas antigas diferentes ficam separadas)
  const grupos = new Map<string, LinhaLeg[]>(); for (const l of L) { const k = `${l.func}\u0000${l.nf || ''}`; const g = grupos.get(k) || []; g.push(l); grupos.set(k, g); }
  const ids: number[] = [];
  await sql.begin(async (tx: any) => {
    for (const [, g] of grupos) {
      const func = g[0].func, nf = g[0].nf;
      g.sort((a, b) => a.venc.localeCompare(b.venc));
      const total = r2VF(g.reduce((t, l) => t + l.valor, 0));
      const [p] = await tx`insert into operacoes.vf_pedidos (funcionario, status, forma, parcelas, markup, total, obs, nf, origem, solicitado_por, entregue_em, entregue_por)
        values (${func}, 'entregue', 'pix', ${Math.min(36, g.length)}, 0, ${total}, ${desc}, ${nf}, 'legado', ${eu.login}, now(), ${eu.login}) returning id`;
      ids.push(Number(p.id));
      await tx`insert into operacoes.vf_parcelas ${tx(g.map((l, i) => ({ pedido_id: Number(p.id), n: i + 1, vencimento: l.venc, valor: l.valor })) as never, 'pedido_id', 'n', 'vencimento', 'valor')}`;
    }
    await auditar(eu.login, 'vendafunc.legado', ids.join(','), null, { funcionarios: grupos.size, parcelas: L.length, descricao: desc }, tx);
  });
  return { ok: true, funcionarios: new Set(L.map((l) => l.func)).size, lancamentos: grupos.size, parcelas: L.length };
}
// um saldo anterior inteiro (para editar)
async function legadoGetVF(id: number) {
  const [p] = await sql`select id, funcionario, nf, obs, status, total::float as total from operacoes.vf_pedidos where id = ${id} and origem = 'legado'`;
  if (!p) throw new Erro(404, 'Lançamento de saldo anterior não encontrado');
  const P = await sql`select id, n, vencimento::text as vencimento, valor::float as valor, pago_em::text as pago_em, pago_valor::float as pago_valor from operacoes.vf_parcelas where pedido_id = ${id} order by vencimento, n`;
  return { ...p, id: Number(p.id), parcelas: P.map((q: any) => ({ ...q, id: Number(q.id) })) };
}
// editar saldo anterior: nome, NF, descrição e as parcelas EM ABERTO (as pagas ficam como estão). Sem parcelas e sem nada pago = exclui.
async function legadoEditarVF(eu: Usuario, b: any) {
  const id = Number(b.id), antes = await legadoGetVF(id);
  const func = String(b.funcionario || '').trim().slice(0, 100); if (!func) throw new Erro(400, 'Informe o funcionário');
  const nf = String(b.nf ?? '').trim().replace(/\s+/g, ' ').slice(0, 40) || null, desc = String(b.descricao || '').trim().slice(0, 200) || antes.obs;
  const pagas = antes.parcelas.filter((q: any) => q.pago_em);
  const novas = (Array.isArray(b.parcelas) ? b.parcelas : []).slice(0, 36).map((q: any, k: number) => {
    const venc = vencVF(q.vencimento), valor = valorVF(q.valor);
    if (!venc) throw new Erro(400, `Parcela ${k + 1}: escolha o mês de vencimento`);
    if (!Number.isFinite(valor) || valor <= 0) throw new Erro(400, `Parcela ${k + 1}: valor inválido`);
    return { id: Number(q.id) || 0, vencimento: venc, valor: r2VF(valor) };
  }).filter((q: any) => !pagas.some((p: any) => p.id === q.id));   // parcela paga não se edita aqui (estorne antes)
  if (b.excluir || (!novas.length && !pagas.length)) {
    if (pagas.length) throw new Erro(400, 'Há parcela paga neste lançamento: estorne a baixa antes de excluir');
    await sql`delete from operacoes.vf_pedidos where id = ${id} and origem = 'legado'`;
    await auditar(eu.login, 'vendafunc.legado.excluir', String(id), antes, null);
    return { ok: true, excluido: true };
  }
  await sql.begin(async (tx: any) => {
    await tx`delete from operacoes.vf_parcelas where pedido_id = ${id} and pago_em is null`;
    const todas = [...pagas.map((p: any) => ({ vencimento: p.vencimento, valor: Number(p.valor), pago: p })), ...novas.map((q: any) => ({ vencimento: q.vencimento, valor: q.valor, pago: null }))]
      .sort((a, b2) => a.vencimento.localeCompare(b2.vencimento));
    // renumera pela data; as pagas mantêm o registro (só muda o nº)
    await tx`update operacoes.vf_parcelas set n = n + 1000 where pedido_id = ${id}`;
    for (const [i, q] of todas.entries()) {
      if (q.pago) await tx`update operacoes.vf_parcelas set n = ${i + 1} where id = ${q.pago.id}`;
      else await tx`insert into operacoes.vf_parcelas (pedido_id, n, vencimento, valor) values (${id}, ${i + 1}, ${q.vencimento}::date, ${q.valor})`;
    }
    const total = r2VF(todas.reduce((t, q) => t + q.valor, 0)), abertas = todas.filter((q) => !q.pago).length;
    await tx`update operacoes.vf_pedidos set funcionario = ${func}, nf = ${nf}, obs = ${desc}, parcelas = ${Math.min(36, todas.length)}, total = ${total},
      status = ${abertas ? 'entregue' : 'pago'}, pago_em = ${abertas ? null : new Date().toISOString()}, atualizado_em = now() where id = ${id}`;
    await auditar(eu.login, 'vendafunc.legado.editar', String(id), { funcionario: antes.funcionario, nf: antes.nf, total: antes.total, parcelas: antes.parcelas.length }, { funcionario: func, nf, total, parcelas: todas.length }, tx);
  });
  return { ok: true };
}
// NF: pode ser digitada/corrigida a qualquer momento (quem lança ou o financeiro)
async function nfVF(eu: Usuario, b: any) {
  if (ORDEM_NIVEL[eu.permissoes.vendafunc || 'nenhum'] < ORDEM_NIVEL.gerir && ORDEM_NIVEL[eu.permissoes.vendafunc_fin || 'nenhum'] < ORDEM_NIVEL.editar)
    throw new Erro(403, 'Seu acesso não permite alterar a NF');
  const id = Number(b.id), nf = String(b.nf ?? '').trim().replace(/\s+/g, ' ').slice(0, 40) || null;
  const [p] = await sql`select nf from operacoes.vf_pedidos where id = ${id}`; if (!p) throw new Erro(404, 'Pedido não encontrado');
  await sql`update operacoes.vf_pedidos set nf = ${nf}, atualizado_em = now() where id = ${id}`;
  await auditar(eu.login, 'vendafunc.nf', String(id), { nf: p.nf }, { nf });
  return { ok: true };
}
// resumo (aba Resumo): vendas por mês (pedidos do portal), status, pessoas, fluxo financeiro (a receber × recebido por mês).
// Valores de funcionário: só para quem vê valores (vendafunc_fin: ver). Período em meses (de/ate = AAAA-MM).
async function resumoVF(de: string, ate: string) {
  const ini = `${de}-01`, [ay, am] = ate.split('-').map(Number);
  const fimDia = addDias(am === 12 ? `${ay + 1}-01-01` : `${ay}-${String(am + 1).padStart(2, '0')}-01`, -1);
  const TZ = 'America/Sao_Paulo';
  const vendas = await sql`with p as (select p.id, p.funcionario, p.status, p.total, p.solicitado_em, p.entregue_em, coalesce(p.origem, 'portal') as origem,
      (p.solicitado_em at time zone ${TZ})::date as dia, coalesce(i.pares, 0) as pares, coalesce(i.custo, 0) as custo
    from operacoes.vf_pedidos p left join (select pedido_id, sum(qtd) as pares, sum(qtd * custo) as custo from operacoes.vf_itens group by 1) i on i.pedido_id = p.id) select to_char(dia, 'YYYY-MM') as mes, count(*)::int as pedidos, sum(pares)::int as pares, sum(total)::float as valor, sum(custo)::float as custo,
      count(distinct funcionario)::int as pessoas
    from p where origem = 'portal' and status <> 'cancelado' and dia between ${ini}::date and ${fimDia}::date group by 1 order by 1`;
  const status = await sql`with p as (select p.id, p.funcionario, p.status, p.total, p.solicitado_em, p.entregue_em, coalesce(p.origem, 'portal') as origem,
      (p.solicitado_em at time zone ${TZ})::date as dia, coalesce(i.pares, 0) as pares, coalesce(i.custo, 0) as custo
    from operacoes.vf_pedidos p left join (select pedido_id, sum(qtd) as pares, sum(qtd * custo) as custo from operacoes.vf_itens group by 1) i on i.pedido_id = p.id) select status, count(*)::int as n, sum(total)::float as valor, sum(pares)::int as pares
    from p where origem = 'portal' and dia between ${ini}::date and ${fimDia}::date group by 1`;
  const [tempo] = await sql`with p as (select p.id, p.funcionario, p.status, p.total, p.solicitado_em, p.entregue_em, coalesce(p.origem, 'portal') as origem,
      (p.solicitado_em at time zone ${TZ})::date as dia, coalesce(i.pares, 0) as pares, coalesce(i.custo, 0) as custo
    from operacoes.vf_pedidos p left join (select pedido_id, sum(qtd) as pares, sum(qtd * custo) as custo from operacoes.vf_itens group by 1) i on i.pedido_id = p.id) select round(avg(extract(epoch from entregue_em - solicitado_em) / 86400)::numeric, 1)::float as dias_entrega, count(*)::int as n
    from p where origem = 'portal' and entregue_em is not null and dia between ${ini}::date and ${fimDia}::date`;
  // fluxo financeiro: previsto pelo mês de vencimento, recebido pelo mês da baixa (inclui parcelas antigas do Excel)
  const fluxo = await sql`with q as (select q.*, coalesce(p.origem, 'portal') as origem from operacoes.vf_parcelas q join operacoes.vf_pedidos p on p.id = q.pedido_id where p.status <> 'cancelado'),
      m as (select to_char(vencimento, 'YYYY-MM') as mes, sum(valor) as previsto, sum(valor) filter (where pago_em is null) as aberto,
              sum(valor) filter (where pago_em is null and vencimento < ${hojeBRT()}::date) as vencido, sum(valor) filter (where origem = 'legado') as legado from q group by 1),
      r as (select to_char(pago_em, 'YYYY-MM') as mes, sum(coalesce(pago_valor, valor)) as recebido from q where pago_em is not null group by 1)
    select coalesce(m.mes, r.mes) as mes, coalesce(m.previsto, 0)::float as previsto, coalesce(m.aberto, 0)::float as aberto, coalesce(m.vencido, 0)::float as vencido,
      coalesce(m.legado, 0)::float as legado, coalesce(r.recebido, 0)::float as recebido
    from m full join r on r.mes = m.mes where coalesce(m.mes, r.mes) >= ${de} order by 1`;
  const [saldo] = await sql`select coalesce(sum(q.valor) filter (where q.pago_em is null), 0)::float as aberto,
      coalesce(sum(q.valor) filter (where q.pago_em is null and q.vencimento < ${hojeBRT()}::date), 0)::float as vencido,
      count(distinct p.funcionario) filter (where q.pago_em is null)::int as pessoas_aberto,
      count(distinct p.funcionario) filter (where q.pago_em is null and q.vencimento < ${hojeBRT()}::date)::int as pessoas_vencido,
      coalesce(sum(coalesce(q.pago_valor, q.valor)) filter (where q.pago_em between ${ini}::date and ${fimDia}::date), 0)::float as recebido_periodo,
      coalesce(sum(q.valor) filter (where q.vencimento between ${ini}::date and ${fimDia}::date), 0)::float as previsto_periodo,
      coalesce(sum(q.valor) filter (where q.vencimento between ${ini}::date and least(${fimDia}::date, ${hojeBRT()}::date)), 0)::float as vencer_ate_hoje,
      coalesce(sum(q.valor) filter (where q.vencimento between ${ini}::date and least(${fimDia}::date, ${hojeBRT()}::date) and q.pago_em is not null), 0)::float as pago_ate_hoje
    from operacoes.vf_parcelas q join operacoes.vf_pedidos p on p.id = q.pedido_id where p.status <> 'cancelado'`;
  const pessoas = await sql`with p as (select p.id, p.funcionario, p.status, p.total, p.solicitado_em, p.entregue_em, coalesce(p.origem, 'portal') as origem,
      (p.solicitado_em at time zone ${TZ})::date as dia, coalesce(i.pares, 0) as pares, coalesce(i.custo, 0) as custo
    from operacoes.vf_pedidos p left join (select pedido_id, sum(qtd) as pares, sum(qtd * custo) as custo from operacoes.vf_itens group by 1) i on i.pedido_id = p.id),
      c as (select funcionario, count(*)::int as pedidos, sum(pares)::int as pares, sum(total)::float as comprado from p
            where origem = 'portal' and status <> 'cancelado' and dia between ${ini}::date and ${fimDia}::date group by 1),
      a as (select p.funcionario, sum(q.valor) filter (where q.pago_em is null)::float as aberto,
              sum(q.valor) filter (where q.pago_em is null and q.vencimento < ${hojeBRT()}::date)::float as vencido,
              min(q.vencimento) filter (where q.pago_em is null)::text as prox_venc
            from operacoes.vf_parcelas q join operacoes.vf_pedidos p on p.id = q.pedido_id where p.status <> 'cancelado' group by 1)
    select coalesce(c.funcionario, a.funcionario) as funcionario, coalesce(c.pedidos, 0) as pedidos, coalesce(c.pares, 0) as pares, coalesce(c.comprado, 0) as comprado,
      coalesce(a.aberto, 0) as aberto, coalesce(a.vencido, 0) as vencido, a.prox_venc
    from c full join a on a.funcionario = c.funcionario where coalesce(c.pedidos, 0) > 0 or coalesce(a.aberto, 0) > 0
    order by coalesce(a.aberto, 0) desc, coalesce(c.comprado, 0) desc limit 300`;
  const produtos = await sql`select coalesce(i.produto, i.sku) as produto, sum(i.qtd)::int as pares, sum(i.qtd * i.preco)::float as valor
    from operacoes.vf_itens i join operacoes.vf_pedidos p on p.id = i.pedido_id
    where p.status <> 'cancelado' and (p.solicitado_em at time zone ${TZ})::date between ${ini}::date and ${fimDia}::date group by 1 order by 2 desc, 3 desc limit 10`;
  return { hoje: hojeBRT(), de, ate, vendas, status, tempo: tempo || null, fluxo, saldo, pessoas, produtos };
}
// financeiro: parcelas (fluxo de caixa) num período de vencimento, mais tudo o que está vencido em aberto
async function financeiroVF(de: string, ate: string) {
  const L = await sql`select q.id, q.pedido_id, q.n, q.vencimento::text as vencimento, q.valor::float as valor, q.pago_em::text as pago_em, q.pago_valor::float as pago_valor, q.baixa_por, q.obs,
      p.funcionario, p.parcelas, p.forma, p.status, p.total::float as total, p.entregue_em, coalesce(p.origem, 'portal') as origem, p.obs as pedido_obs, p.nf
    from operacoes.vf_parcelas q join operacoes.vf_pedidos p on p.id = q.pedido_id
    where p.status <> 'cancelado' and (q.vencimento between ${de}::date and ${ate}::date or (q.pago_em is null and q.vencimento < ${de}::date) or q.pago_em between ${de}::date and ${ate}::date)
    order by q.vencimento, p.funcionario, q.n limit 5000`;
  return { hoje: hojeBRT(), de, ate, formas: FORMAS_VF, parcelas: L.map((q: any) => ({ ...q, id: Number(q.id), pedido_id: Number(q.pedido_id) })) };
}

async function resumoSeenc(mes: string, tipo: string) {
  if (!/^\d{4}-\d{2}$/.test(mes)) throw new Erro(400, 'Mês inválido');
  if (!TIPOS_SEENC.includes(tipo)) throw new Erro(400, 'Tipo inválido');
  const ini = `${mes}-01`, [{ fim }] = await sql`select (date_trunc('month', ${ini}::date) + interval '1 month - 1 day')::date::text as fim`;
  const cnpjs = await sql`select id, nome, ativo from operacoes.cnpjs order by id`;
  const cargas = await sql`select id::text, cnpj_id, periodo_ini::text, periodo_fim::text, arquivo, linhas_arquivo, novas, atualizadas, iguais, status, criado_em, criado_por, concluido_em
    from operacoes.seenc_cargas where tipo = ${tipo} and periodo_ini <= ${fim}::date and periodo_fim >= ${ini}::date order by id desc`;
  const dias = await sql`select dia::text, cnpj_id, count(*)::int as linhas, count(distinct pedido)::int as pedidos, coalesce(sum(qtd), 0)::float8 as itens, count(distinct initcap(lower(operador)))::int as operadores
    from operacoes.seenc_acoes where tipo = ${tipo} and dia between ${ini}::date and ${fim}::date group by 1, 2`;
  const operadores = await sql`select dia::text, cnpj_id, initcap(lower(operador)) as operador, count(*)::int as linhas, count(distinct pedido)::int as pedidos, coalesce(sum(qtd), 0)::float8 as itens,
      min(coalesce(inicio_em, feito_em)) as primeiro, max(coalesce(feito_em, fim_em)) as ultimo
    from operacoes.seenc_acoes where tipo = ${tipo} and dia between ${ini}::date and ${fim}::date group by 1, 2, 3`;
  const tipos = await sql`select tipo, count(*)::int as cargas from operacoes.seenc_cargas where periodo_ini <= ${fim}::date and periodo_fim >= ${ini}::date group by 1`;
  return { ini, fim, hoje: hojeBRT(), cnpjs, cargas, dias, operadores, tipos };
}

/* ---------- pares emprestados ao Marketing (foto/vídeo) ---------- */
// Solicitado → Separado (movido para o prédio MKT no Seenc) → Entregue (ficha assinada) → Devolvido → Realocado (de volta ao estoque no Seenc)
const ETAPAS_MKT = ['solicitado', 'separado', 'entregue', 'devolvido', 'realocado'];
async function eventoMkt(tx: any, id: number, eu: Usuario, acao: string, detalhe: unknown = null) {
  await tx`insert into operacoes.mkt_eventos (solicitacao_id, por, acao, detalhe) values (${id}, ${eu.login}, ${acao}, ${detalhe === null ? null : tx.json(detalhe as never)})`;
}
const MOTIVOS_MKT = ['anuncio', 'live', 'video', 'fotos', 'outro'], DESTINOS_MKT = ['logistica', 'marketing'];
const SEL_MKT = (tx: any) => tx`s.id::text, s.solicitante, s.solicitante_login, s.finalidade, s.motivo, s.motivo_outro, s.destino, s.observacao, s.status, s.solicitado_em, s.solicitado_por,
  s.retirada_prevista::text as retirada_prevista, s.separado_operador, s.realocado_operador, s.separado_em, s.separado_por, s.entregue_em, s.entregue_por, s.recebido_por, s.devolvido_em, s.devolvido_por, s.conferido_por,
  s.realocado_em, s.realocado_por, s.cancelado_em, s.cancelado_por, s.motivo_cancelamento, s.atualizado_em, s.atualizado_por,
  coalesce((select json_agg(json_build_object('id', i.id::text, 'cnpj_id', i.cnpj_id, 'produto', i.produto, 'cor', i.cor, 'tamanho', i.tamanho, 'qtd', i.qtd, 'qtd_devolvida', i.qtd_devolvida,
      'endereco', i.endereco, 'sem_estoque_em', i.sem_estoque_em, 'sem_estoque_por', i.sem_estoque_por) order by i.ordem, i.id)
    from operacoes.mkt_itens i where i.solicitacao_id = s.id), '[]'::json) as itens`;
async function listarMkt(dias: number, de: string | null, ate: string | null) {
  // quadro: em aberto + o que terminou (realocado/cancelado) nos últimos N dias
  // lista (histórico): tudo que foi solicitado entre de e ate, em qualquer etapa
  const ehDiaMkt = (v: string | null) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
  const solicitacoes = ehDiaMkt(de) && ehDiaMkt(ate)
    ? await sql`select ${SEL_MKT(sql)} from operacoes.mkt_solicitacoes s
        where (s.solicitado_em at time zone 'America/Sao_Paulo')::date between ${de}::date and ${ate}::date
        order by s.solicitado_em desc limit 3000`
    : await sql`select ${SEL_MKT(sql)} from operacoes.mkt_solicitacoes s
        where s.status not in ('realocado', 'cancelado', 'armazenado')
           or (case s.status when 'armazenado' then s.entregue_em else coalesce(s.realocado_em, s.cancelado_em) end) >= now() - make_interval(days => ${dias})
        order by s.solicitado_em desc limit 500`;
  const nomes = await sql`select distinct solicitante as nome from operacoes.mkt_solicitacoes where solicitado_em >= now() - interval '180 days'
    union select nome from operacoes.usuarios_portal where ativo and perfil = 'marketing' order by 1`;
  const cnpjs = await sql`select id from operacoes.cnpjs where ativo order by id`;
  // operadores do galpão (para "quem separou" / "quem realocou"): usuários do WMS ativos nos últimos 60 dias
  const ops = await sql`select distinct initcap(lower(btrim(operador))) as nome from operacoes.seenc_acoes where dia >= current_date - 60 and btrim(coalesce(operador, '')) <> '' order by 1`;
  // pares apontados sem estoque (último apontamento por loja + SKU + cor + nº, 12 meses): base do alerta ao pedir de novo
  const semEstoque = await sql`select distinct on (i.cnpj_id, upper(i.produto), upper(coalesce(i.cor, '')), coalesce(i.tamanho, ''))
      i.cnpj_id, i.produto, i.cor, i.tamanho, i.sem_estoque_em, i.solicitacao_id::text as solicitacao_id
    from operacoes.mkt_itens i where i.sem_estoque_em >= now() - interval '365 days'
    order by i.cnpj_id, upper(i.produto), upper(coalesce(i.cor, '')), coalesce(i.tamanho, ''), i.sem_estoque_em desc`;
  return { solicitacoes, solicitantes: nomes.map((n: any) => n.nome), operadores: ops.map((o: any) => o.nome), cnpjs: cnpjs.map((c: any) => c.id), sem_estoque: semEstoque, hoje: hojeBRT() };
}
// endereços com saldo de cada par pedido, pelo último estoque do Seenc da loja (Gestão - Estoque): maior saldo primeiro.
// O Marketing às vezes digita só o modelo (ex.: T5118-194) e põe cor e numeração nos campos ao lado: aí vale todo SKU que começa
// com o modelo e tem aquela cor / numeração (T5118-194-PC-38). Sem a cor, pode achar mais de uma cor (fica "cor a escolher").
// Fica de fora o prédio MKT (onde os pares do Marketing ficam guardados) e a posição zerada BL0.
const corTamMkt = (sku: string) => { const s = String(sku || '').toUpperCase().split('-'); let tamanho = ''; const cor: string[] = [];
  if (s.length > 1 && /^\d{1,2}([.,]5)?$/.test(s[s.length - 1])) tamanho = s.pop()!;
  while (s.length > 1 && /^[A-Z]{1,3}$/.test(s[s.length - 1]) && cor.length < 3) cor.unshift(s.pop()!); return { cor: cor.join('-'), tamanho }; };
const chaveMkt = (p: { cnpj_id: string; produto: string; cor?: string | null; tamanho?: string | null }) =>
  [p.cnpj_id, String(p.produto || '').trim().toUpperCase(), String(p.cor || '').trim().toUpperCase(), String(p.tamanho || '').trim().replace(',', '.')].join('|');
// db: dentro de uma transação, passe o tx (a conexão é uma só: usar o sql global ali trava a requisição)
async function enderecosMkt(pares: { cnpj_id: string; produto: string; cor?: string | null; tamanho?: string | null }[], db: any = sql) {
  const por: Record<string, { e: string; q: number; sku: string }[]> = {}, em: Record<string, string | null> = {};
  const porLoja = new Map<string, typeof pares>();
  for (const p of pares) { if (!p.cnpj_id || !String(p.produto || '').trim()) continue; (porLoja.get(p.cnpj_id) || porLoja.set(p.cnpj_id, []).get(p.cnpj_id)!).push(p); }
  for (const [loja, itens] of porLoja) {
    const [sync] = await db`select id, coalesce(fim, inicio) as em from operacoes.rs_sync where cnpj_id = ${loja} and status = 'ok' order by id desc limit 1`;
    em[loja] = sync?.em || null;
    const Ps = [...new Set(itens.map((i) => String(i.produto).trim().toUpperCase()))];
    const L = sync ? await db`select upper(sku) as sku, path_endereco as e, sum(estq_fisico)::float as q from operacoes.rs_estoque
      where sync_id = ${sync.id} and (upper(sku) = any(${Ps}::text[]) or upper(sku) like any(${Ps.map((p) => p.replace(/[%_\\]/g, '\\$&') + '-%')}::text[]))
        and path_endereco !~* 'MKT' and path_endereco !~ '(^|-)BL0(-|$)'
      group by 1, 2 having sum(estq_fisico) > 0 order by 3 desc, 2` : [];
    for (const i of itens) {
      const P = String(i.produto).trim().toUpperCase(), cor = String(i.cor || '').trim().toUpperCase(), tam = String(i.tamanho || '').trim().replace(',', '.');
      const ok = (sku: string) => { if (sku === P) return true; if (!sku.startsWith(P + '-')) return false;
        const ct = corTamMkt(sku); return (!tam || ct.tamanho.replace(',', '.') === tam) && (!cor || ct.cor === cor); };
      por[chaveMkt(i)] = (L as any[]).filter((r) => ok(r.sku)).slice(0, 8).map((r) => ({ e: String(r.e).replace(/^AR\d+-/, ''), q: Number(r.q), sku: r.sku }));
    }
  }
  return { por, em };
}
// lista para o campo SKU da solicitação: o que tem saldo no último estoque do Seenc (todas as lojas ou uma), com cor, numeração e onde está
async function buscaMkt(lojaQ: unknown, qRaw: unknown, todasPosicoes = false) {
  const q = String(qRaw || '').trim().toUpperCase().replace(/[%_\\]/g, ''); if (q.length < 3) return { skus: [] };
  const lojas = ['DIGOS', 'CACAL', 'DROSA'].includes(String(lojaQ)) ? [String(lojaQ)] : ['DIGOS', 'CACAL', 'DROSA'];
  const S = await syncsEST(lojas), ids = S.map((x) => Number(x.id)); if (!ids.length) return { skus: [] };
  const L = await sql`select s.cnpj_id as loja, upper(e.sku) as sku, max(e.produto) as produto, e.path_endereco as e, sum(e.estq_fisico)::float as q
    from operacoes.rs_estoque e join operacoes.rs_sync s on s.id = e.sync_id
    where e.sync_id = any(${ids}::bigint[]) and (upper(e.sku) like ${q + '%'} or upper(e.sku) like ${'%-' + q + '%'} or e.gtin = ${q} or upper(coalesce(e.produto, '')) like ${'%' + q + '%'})
      and (${todasPosicoes} or (e.path_endereco !~* 'MKT' and e.path_endereco !~ '(^|-)BL0(-|$)'))
    group by 1, 2, 4 having sum(e.estq_fisico) > 0 order by 2, 5 desc limit 2000`;
  const M = new Map<string, any>();
  for (const r of L as any[]) { const k = `${r.loja}|${r.sku}`; const x = M.get(k) || M.set(k, { loja: r.loja, sku: r.sku, produto: r.produto, ...corTamMkt(r.sku), q: 0, enderecos: [] as any[] }).get(k);
    x.q += Number(r.q); if (!x.produto && r.produto) x.produto = r.produto; if (x.enderecos.length < 4) x.enderecos.push({ e: String(r.e).replace(/^AR\d+-/, ''), q: Number(r.q) }); }
  const skus = [...M.values()].sort((a, b) => a.sku.localeCompare(b.sku) || a.loja.localeCompare(b.loja)).slice(0, 120);
  const nm = await nomesEST([...new Set(skus.filter((x) => !x.produto).map((x) => x.sku))]);
  for (const x of skus) x.produto ||= nm.get(x.sku) || null;
  return { skus, mais: M.size > 120, em: Object.fromEntries(S.map((x) => [x.cnpj_id, x.em])) };
}
async function detalheMkt(id: number) {
  const [s] = await sql`select ${SEL_MKT(sql)} from operacoes.mkt_solicitacoes s where s.id = ${id}`;
  if (!s) throw new Erro(404, 'Solicitação não encontrada');
  const eventos = await sql`select em, por, acao, detalhe from operacoes.mkt_eventos where solicitacao_id = ${id} order by em desc limit 50`;
  const estoque = ['solicitado', 'separado'].includes(s.status) ? await enderecosMkt((s.itens || []) as any[]) : null;
  return { solicitacao: s, eventos, estoque };
}
function dataHoraMkt(v: unknown, campo: string) {
  if (v === null || v === undefined || v === '') return null;
  const d = new Date(String(v)); if (Number.isNaN(d.getTime())) throw new Erro(400, `${campo}: data/hora inválida`);
  if (d.getTime() > Date.now() + 5 * 60_000) throw new Erro(400, `${campo}: não pode ser no futuro`);
  if (d.getFullYear() < 2020) throw new Erro(400, `${campo}: data muito antiga`);
  return d.toISOString();
}
async function salvarMkt(eu: Usuario, b: Record<string, unknown>) {
  const solicitante = String(b.solicitante || '').trim().replace(/\s+/g, ' ').slice(0, 80); if (!solicitante) throw new Erro(400, 'Informe o solicitante (quem pediu e vai assinar a retirada)');
  const observacao = String(b.observacao || '').trim().slice(0, 500) || null;
  const motivo = String(b.motivo || ''); if (!MOTIVOS_MKT.includes(motivo)) throw new Erro(400, 'Escolha o motivo da solicitação');
  const motivoOutro = motivo === 'outro' ? String(b.motivo_outro || '').trim().replace(/\s+/g, ' ').slice(0, 120) || null : null;
  if (motivo === 'outro' && !motivoOutro) throw new Erro(400, 'Descreva o motivo (Outro)');
  const destino = String(b.destino || ''); if (!DESTINOS_MKT.includes(destino)) throw new Erro(400, 'Escolha se os pares voltam para a logística ou ficam armazenados no Marketing');
  const retirada = String(b.retirada_prevista || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(retirada)) throw new Erro(400, 'Informe a data em que precisa retirar os pares');
  const solicitadoEm = podeNivel(eu, 'mkt', 'gerir') ? dataHoraMkt(b.solicitado_em, 'Data da solicitação') : null;
  const cnpjs = (await sql`select id from operacoes.cnpjs`).map((c: any) => c.id);
  const itens = (Array.isArray(b.itens) ? b.itens : []).map((x: any, i: number) => ({
    cnpj_id: String(x.cnpj_id || '').toUpperCase(), produto: String(x.produto || '').trim().toUpperCase().replace(/\s+/g, ' ').slice(0, 80),
    cor: String(x.cor || '').trim().toUpperCase().slice(0, 40) || null, tamanho: String(x.tamanho || '').trim().toUpperCase().slice(0, 10) || null, qtd: Number(x.qtd), ordem: i,
  })).filter((x: any) => x.produto);
  if (!itens.length) throw new Erro(400, 'Inclua pelo menos um par');
  if (itens.length > 60) throw new Erro(400, 'Máximo de 60 itens por solicitação');
  for (const x of itens) {
    if (!cnpjs.includes(x.cnpj_id)) throw new Erro(400, `Escolha a loja do item ${x.produto}`);
    if (!Number.isInteger(x.qtd) || x.qtd < 1 || x.qtd > 999) throw new Erro(400, `Quantidade inválida no item ${x.produto}`);
  }
  const [login] = await sql`select login from operacoes.usuarios_portal where ativo and lower(nome) = lower(${solicitante}) limit 1`;
  return await sql.begin(async (tx) => {
    let antigos: any[] = [];
    let id: number;
    if (b.id) {
      const [a] = await tx`select id, status, solicitado_por from operacoes.mkt_solicitacoes where id = ${Number(b.id)} for update`;
      if (!a) throw new Erro(404, 'Solicitação não encontrada');
      if (a.status !== 'solicitado') throw new Erro(400, 'Só dá para alterar enquanto está "Solicitado" (a logística já começou)');
      if (a.solicitado_por !== eu.login && !podeNivel(eu, 'mkt', 'gerir')) throw new Erro(403, 'Só quem lançou (ou a logística) pode alterar');
      id = Number(a.id);
      await tx`update operacoes.mkt_solicitacoes set solicitante = ${solicitante}, solicitante_login = ${login?.login || null}, motivo = ${motivo}, motivo_outro = ${motivoOutro}, destino = ${destino}, observacao = ${observacao},
        retirada_prevista = ${retirada}, solicitado_em = coalesce(${solicitadoEm}::timestamptz, solicitado_em), atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id}`;
      // guarda endereço e "sem estoque" dos pares que continuam na solicitação (mesma loja + SKU + cor + nº)
      antigos = await tx`select cnpj_id, produto, cor, tamanho, endereco, sem_estoque_em, sem_estoque_por from operacoes.mkt_itens where solicitacao_id = ${id}`;
      await tx`delete from operacoes.mkt_itens where solicitacao_id = ${id}`;
      await eventoMkt(tx, id, eu, 'alterou', { solicitante, itens: itens.length });
    } else {
      const [r] = await tx`insert into operacoes.mkt_solicitacoes (solicitante, solicitante_login, motivo, motivo_outro, destino, observacao, retirada_prevista, solicitado_em, solicitado_por, atualizado_por)
        values (${solicitante}, ${login?.login || null}, ${motivo}, ${motivoOutro}, ${destino}, ${observacao}, ${retirada}, coalesce(${solicitadoEm}::timestamptz, now()), ${eu.login}, ${eu.login}) returning id`;
      id = Number(r.id);
      await eventoMkt(tx, id, eu, 'solicitou', { solicitante, motivo, destino, pares: itens.reduce((t: number, x: any) => t + x.qtd, 0) });
    }
    const chave = (x: any) => [x.cnpj_id, String(x.produto || '').toUpperCase(), String(x.cor || '').toUpperCase(), String(x.tamanho || '')].join('|');
    const velhos = new Map(antigos.map((x: any) => [chave(x), x]));
    const linhas = itens.map((x: any) => { const v: any = velhos.get(chave(x)) || {};
      return { ...x, solicitacao_id: id, endereco: v.endereco ?? null, sem_estoque_em: v.sem_estoque_em ?? null, sem_estoque_por: v.sem_estoque_por ?? null }; });
    await tx`insert into operacoes.mkt_itens ${tx(linhas as never, 'solicitacao_id', 'cnpj_id', 'produto', 'cor', 'tamanho', 'qtd', 'ordem', 'endereco', 'sem_estoque_em', 'sem_estoque_por')}`;
    return { ok: true, id: String(id) };
  });
}
function podeNivel(eu: Usuario, tela: string, nivel: string) { return (ORDEM_NIVEL[eu.permissoes?.[tela] || 'nenhum'] || 0) >= ORDEM_NIVEL[nivel]; }
async function acaoMkt(eu: Usuario, b: Record<string, unknown>) {
  const acao = String(b.acao || '');
  return await sql.begin(async (tx) => {
    const [s] = await tx`select * from operacoes.mkt_solicitacoes where id = ${Number(b.id)} for update`;
    if (!s) throw new Erro(404, 'Solicitação não encontrada');
    const gerir = podeNivel(eu, 'mkt', 'gerir'), precisa = (st: string[]) => { if (!st.includes(s.status)) throw new Erro(400, `A solicitação está "${s.status}": essa ação não vale agora`); };
    const conf = () => { if (b.seenc !== true) throw new Erro(400, 'Confirme a movimentação no Seenc antes de avançar'); };
    // data/hora da etapa: agora, ou a informada (lançamento de solicitação antiga); nunca antes da etapa anterior
    const em = dataHoraMkt(b.em, 'Data/hora') || new Date().toISOString();
    const depoisDe = (ant: unknown, rot: string) => { if (ant && new Date(em) < new Date(String(ant))) throw new Erro(400, `A data/hora não pode ser antes de "${rot}" (${new Date(String(ant)).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })})`); };
    const operador = String(b.operador || '').trim().replace(/\s+/g, ' ').slice(0, 80);
    if (acao === 'itens') {   // logística: endereço de cada par e "sem estoque" (vale em qualquer etapa, inclusive concluídas)
      if (!gerir) throw new Erro(403, 'Só a logística aponta endereço e falta de estoque');
      const lista = (Array.isArray(b.itens) ? b.itens : []) as Record<string, unknown>[];
      const itens = await tx`select id, produto, cor, tamanho, qtd, qtd_devolvida, endereco, sem_estoque_em from operacoes.mkt_itens where solicitacao_id = ${s.id} for update`;
      const quando = dataHoraMkt(b.em, 'Data do apontamento') || new Date().toISOString(), mud: string[] = [];
      for (const d of lista) {
        const it = itens.find((x: any) => String(x.id) === String(d.id)); if (!it) continue;
        const end = String(d.endereco ?? '').trim().toUpperCase().replace(/\s+/g, ' ').slice(0, 40) || null;
        const sem = d.sem_estoque === true;
        if (sem && !it.sem_estoque_em && it.qtd_devolvida > 0) throw new Erro(400, `${it.produto}: já teve devolução registrada, não dá para apontar sem estoque`);
        const novoSem = sem ? (it.sem_estoque_em ? new Date(it.sem_estoque_em).toISOString() : quando) : null;
        if (end === (it.endereco || null) && !!novoSem === !!it.sem_estoque_em) continue;
        await tx`update operacoes.mkt_itens set endereco = ${end}, sem_estoque_em = ${novoSem},
          sem_estoque_por = case when ${!!novoSem} then coalesce(sem_estoque_por, ${eu.login}) else null end where id = ${it.id}`;
        if (!!novoSem !== !!it.sem_estoque_em) mud.push(`${it.produto} ${it.cor || ''} ${it.tamanho || ''}: ${novoSem ? 'sem estoque' : 'tem estoque'}`.replace(/\s+/g, ' '));
        it.sem_estoque_em = novoSem;
      }
      // com o MKT e o que faltava voltar era só o que não tinha estoque: a solicitação fica devolvida
      if (s.status === 'entregue' && itens.some((x: any) => !x.sem_estoque_em) && itens.every((x: any) => x.sem_estoque_em || x.qtd_devolvida >= x.qtd))
        await tx`update operacoes.mkt_solicitacoes set status = 'devolvido', devolvido_em = greatest(${quando}::timestamptz, entregue_em) where id = ${s.id}`;
      await tx`update operacoes.mkt_solicitacoes set atualizado_em = now(), atualizado_por = ${eu.login} where id = ${s.id}`;
      await eventoMkt(tx, Number(s.id), eu, 'endereços / estoque', mud.length ? { estoque: mud } : null);
      return { ok: true };
    }
    if (!['cancelar', 'destino', 'motivo'].includes(acao) && !gerir) throw new Erro(403, 'Só a logística avança as etapas');
    if (b.em && !gerir) throw new Erro(403, 'Só quem gerencia informa data/hora');
    if (acao === 'separar') { precisa(['solicitado']); conf(); depoisDe(s.solicitado_em, 'Solicitado');
      if (!operador) throw new Erro(400, 'Informe o operador que separou');
      // par sem endereço anotado: fica o de maior saldo no estoque do Seenc (o mesmo que saiu sugerido na ficha)
      // (só quando a sugestão é de um único SKU: sem a cor informada pode haver mais de uma cor e aí o operador anota)
      const semEnd = await tx`select id, cnpj_id, produto, cor, tamanho from operacoes.mkt_itens where solicitacao_id = ${s.id} and endereco is null and sem_estoque_em is null`;
      if (semEnd.length) { const E = await enderecosMkt(semEnd as any[], tx);
        for (const it of semEnd as any[]) { const L = E.por[chaveMkt(it)] || [], top = L[0];
          if (top && new Set(L.map((x) => x.sku)).size === 1) await tx`update operacoes.mkt_itens set endereco = ${top.e.slice(0, 40)} where id = ${it.id} and endereco is null`; } }
      await tx`update operacoes.mkt_solicitacoes set status = 'separado', separado_em = ${em}, separado_por = ${eu.login}, separado_operador = ${operador}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${s.id}`;
    } else if (acao === 'entregar') { precisa(['separado']); depoisDe(s.separado_em, 'Separado');
      const quem = String(b.recebido_por || s.solicitante).trim().slice(0, 80) || s.solicitante;
      // destino Marketing: os pares ficam armazenados lá e a solicitação termina na entrega
      await tx`update operacoes.mkt_solicitacoes set status = ${s.destino === 'marketing' ? 'armazenado' : 'entregue'}, entregue_em = ${em}, entregue_por = ${eu.login}, recebido_por = ${quem}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${s.id}`;
    } else if (acao === 'devolver') { precisa(['entregue']); depoisDe(s.entregue_em, 'Entregue');
      const dev = (Array.isArray(b.itens) ? b.itens : []) as Record<string, unknown>[];
      const itens = await tx`select id, produto, qtd, qtd_devolvida, sem_estoque_em from operacoes.mkt_itens where solicitacao_id = ${s.id} for update`;
      let total = 0;
      for (const d of dev) {
        const it = itens.find((x: any) => String(x.id) === String(d.id)), q = Number(d.qtd);
        if (!it || !Number.isInteger(q) || q <= 0) continue;
        if (it.sem_estoque_em) throw new Erro(400, `${it.produto}: apontado sem estoque (não foi entregue)`);
        if (it.qtd_devolvida + q > it.qtd) throw new Erro(400, `${it.produto}: devolvendo mais do que foi entregue`);
        await tx`update operacoes.mkt_itens set qtd_devolvida = qtd_devolvida + ${q} where id = ${it.id}`; it.qtd_devolvida += q; total += q;
      }
      if (!total) throw new Erro(400, 'Informe quantos pares voltaram');
      const quem = String(b.devolvido_por || s.solicitante).trim().slice(0, 80) || s.solicitante, tudo = itens.every((x: any) => x.sem_estoque_em || x.qtd_devolvida >= x.qtd);
      await tx`update operacoes.mkt_solicitacoes set devolvido_por = ${quem}, conferido_por = ${eu.login}, atualizado_em = now(), atualizado_por = ${eu.login},
        status = ${tudo ? 'devolvido' : 'entregue'}, devolvido_em = case when ${tudo} then ${em}::timestamptz else null end where id = ${s.id}`;
      await eventoMkt(tx, Number(s.id), eu, tudo ? 'devolveu tudo' : 'devolveu parte', { pares: total, por: quem });
      return { ok: true, status: tudo ? 'devolvido' : 'entregue' };
    } else if (acao === 'realocar') { precisa(['devolvido']); conf(); depoisDe(s.devolvido_em, 'Devolvido');
      if (!operador) throw new Erro(400, 'Informe o operador que realocou');
      await tx`update operacoes.mkt_solicitacoes set status = 'realocado', realocado_em = ${em}, realocado_por = ${eu.login}, realocado_operador = ${operador}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${s.id}`;
    } else if (acao === 'datas') {   // corrigir datas/horas das etapas (lançamento de solicitações antigas)
      const d = (b.datas || {}) as Record<string, unknown>, campos = ['solicitado_em', 'separado_em', 'entregue_em', 'devolvido_em', 'realocado_em'];
      const novo: Record<string, string | null> = {};
      for (const c of campos) novo[c] = s[c] ? (dataHoraMkt(d[c], c.replace('_em', '')) || new Date(s[c]).toISOString()) : null;
      const seq = campos.filter((c) => novo[c]);
      for (let i = 1; i < seq.length; i++) if (new Date(novo[seq[i]]!) < new Date(novo[seq[i - 1]]!)) throw new Erro(400, `"${seq[i].replace('_em', '')}" não pode ser antes de "${seq[i - 1].replace('_em', '')}"`);
      const ops = { separado_operador: s.separado_operador, realocado_operador: s.realocado_operador } as Record<string, string | null>;
      if (b.separado_operador !== undefined && s.separado_em) ops.separado_operador = String(b.separado_operador || '').trim().slice(0, 80) || null;
      if (b.realocado_operador !== undefined && s.realocado_em) ops.realocado_operador = String(b.realocado_operador || '').trim().slice(0, 80) || null;
      await tx`update operacoes.mkt_solicitacoes set solicitado_em = ${novo.solicitado_em}, separado_em = ${novo.separado_em}, entregue_em = ${novo.entregue_em},
        devolvido_em = ${novo.devolvido_em}, realocado_em = ${novo.realocado_em}, separado_operador = ${ops.separado_operador}, realocado_operador = ${ops.realocado_operador},
        atualizado_em = now(), atualizado_por = ${eu.login} where id = ${s.id}`;
      await eventoMkt(tx, Number(s.id), eu, 'corrigiu datas', { antes: Object.fromEntries(campos.map((c) => [c, s[c]])), depois: novo });
      return { ok: true };
    } else if (acao === 'motivo') {   // corrigir/preencher o motivo em qualquer etapa (inclusive as antigas, sem motivo)
      if (!gerir && s.solicitado_por !== eu.login) throw new Erro(403, 'Só quem lançou (ou a logística) pode mudar o motivo');
      const motivo = String(b.motivo || ''); if (!MOTIVOS_MKT.includes(motivo)) throw new Erro(400, 'Escolha o motivo');
      const outro = motivo === 'outro' ? String(b.motivo_outro || '').trim().replace(/\s+/g, ' ').slice(0, 120) || null : null;
      if (motivo === 'outro' && !outro) throw new Erro(400, 'Descreva o motivo (Outro)');
      await tx`update operacoes.mkt_solicitacoes set motivo = ${motivo}, motivo_outro = ${outro}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${s.id}`;
      await eventoMkt(tx, Number(s.id), eu, 'motivo', { antes: s.motivo ? (s.motivo_outro || s.motivo) : s.finalidade, depois: outro || motivo });
      return { ok: true };
    } else if (acao === 'destino') {   // devolve para a logística ou fica armazenado no Marketing
      const novo = String(b.destino || ''); if (!DESTINOS_MKT.includes(novo)) throw new Erro(400, 'Destino inválido');
      if (novo === s.destino) return { ok: true };
      if (['solicitado', 'separado'].includes(s.status)) {
        if (!gerir && s.solicitado_por !== eu.login) throw new Erro(403, 'Só quem lançou (ou a logística) pode mudar o destino');
        await tx`update operacoes.mkt_solicitacoes set destino = ${novo}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${s.id}`;
      } else if (['entregue', 'armazenado'].includes(s.status)) {
        if (!gerir) throw new Erro(403, 'Depois da entrega, só a logística muda o destino');
        // entregue → marketing: o que ainda não voltou fica armazenado; armazenado → logística: volta a contar os dias com o MKT
        await tx`update operacoes.mkt_solicitacoes set destino = ${novo}, status = ${novo === 'marketing' ? 'armazenado' : 'entregue'}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${s.id}`;
      } else throw new Erro(400, `A solicitação está "${s.status}": o destino não muda mais`);
      await eventoMkt(tx, Number(s.id), eu, novo === 'marketing' ? 'destino: armazenar no Marketing' : 'destino: devolver para a logística', { antes: s.destino });
      return { ok: true };
    } else if (acao === 'cancelar') { precisa(['solicitado', 'separado']);
      if (!gerir && s.solicitado_por !== eu.login) throw new Erro(403, 'Só quem lançou (ou a logística) pode cancelar');
      if (s.status === 'separado' && b.seenc !== true) throw new Erro(400, 'Já foi separado: confirme que os pares voltaram do prédio MKT no Seenc');
      const motivo = String(b.motivo || '').trim().slice(0, 200); if (!motivo) throw new Erro(400, 'Informe o motivo do cancelamento');
      await tx`update operacoes.mkt_solicitacoes set status = 'cancelado', cancelado_em = now(), cancelado_por = ${eu.login}, motivo_cancelamento = ${motivo}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${s.id}`;
    } else if (acao === 'voltar') {   // desfaz a última etapa (lançamento errado)
      const i = s.status === 'armazenado' ? ETAPAS_MKT.indexOf('entregue') : ETAPAS_MKT.indexOf(s.status); if (i <= 0) throw new Erro(400, 'Não há etapa para desfazer');
      const ant = ETAPAS_MKT[i - 1];
      if (s.status === 'armazenado') { await tx`update operacoes.mkt_solicitacoes set entregue_em = null, entregue_por = null, recebido_por = null, devolvido_por = null, conferido_por = null where id = ${s.id}`;
        await tx`update operacoes.mkt_itens set qtd_devolvida = 0 where solicitacao_id = ${s.id}`; }
      if (s.status === 'separado') await tx`update operacoes.mkt_solicitacoes set separado_em = null, separado_por = null, separado_operador = null where id = ${s.id}`;
      if (s.status === 'entregue') { await tx`update operacoes.mkt_solicitacoes set entregue_em = null, entregue_por = null, recebido_por = null, devolvido_por = null, conferido_por = null where id = ${s.id}`;
        await tx`update operacoes.mkt_itens set qtd_devolvida = 0 where solicitacao_id = ${s.id}`; }
      if (s.status === 'devolvido') { await tx`update operacoes.mkt_solicitacoes set devolvido_em = null where id = ${s.id}`; await tx`update operacoes.mkt_itens set qtd_devolvida = 0 where solicitacao_id = ${s.id}`; }
      if (s.status === 'realocado') await tx`update operacoes.mkt_solicitacoes set realocado_em = null, realocado_por = null, realocado_operador = null where id = ${s.id}`;
      await tx`update operacoes.mkt_solicitacoes set status = ${ant}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${s.id}`;
    } else throw new Erro(400, 'Ação inválida');
    if (acao !== 'devolver') await eventoMkt(tx, Number(s.id), eu, acao, acao === 'cancelar' ? { motivo: b.motivo } : acao === 'entregar' ? { recebido_por: b.recebido_por || s.solicitante } : null);
    return { ok: true };
  });
}

/* ---------- expedição CROSS ---------- */
const COLS_CROSS = ['data', 'canal_id', 'sequencia', 'hora_chegada', 'hora_corte', 'hora_saida', 'pacotes', 'total', 'manifestos',
  'placa', 'veiculo', 'motorista', 'motorista_doc', 'observacao', 'motorista_id', 'motorista_tel', 'responsavel', 'cod_completa', 'cod_parcial', 'cod_autorizacao'];
const CAMPOS_CROSS = ['cod_completa', 'cod_parcial', 'cod_autorizacao'];
// nomes sempre em CAIXA ALTA e sem espaço sobrando, para não ter "Julio", "JULIO " e "julio"
const caixaAlta = (v: unknown, max = 80) => { const s = String(v ?? '').trim().replace(/\s+/g, ' ').toUpperCase().slice(0, max); return s || null; };
const soDigitos = (v: unknown) => String(v ?? '').replace(/\D/g, '');
const telefoneOuNull = (v: unknown) => {
  let t = soDigitos(v); if (!t) return null;
  if (t.length > 11 && t.startsWith('55')) t = t.slice(2);
  if (t.length < 10 || t.length > 11) throw new Erro(400, 'Telefone inválido: use DDD + número (10 ou 11 dígitos)');
  return t;
};
const placaOuNull = (v: unknown) => (v ? String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) || null : null);
const horaOuNull = (v: unknown, campo: string) => {
  if (!v) return null;
  const s = String(v).slice(0, 5);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) throw new Erro(400, `${campo}: use HH:MM`);
  return s;
};
const SEL_CROSS = (incluiAssinatura: boolean) => sql`
  id, data::text as data, canal_id, sequencia, to_char(hora_chegada, 'HH24:MI') as hora_chegada, to_char(hora_corte, 'HH24:MI') as hora_corte,
  to_char(hora_saida, 'HH24:MI') as hora_saida, pacotes, total, manifestos, placa, veiculo, motorista, motorista_doc, observacao,
  motorista_id, motorista_tel, responsavel, cod_completa, cod_parcial, cod_autorizacao,
  assinado_em, alterada_apos_assinatura, criado_em, criado_por, atualizado_em, atualizado_por
  ${incluiAssinatura ? sql`, assinatura` : sql``}`;

async function listarCross(ini: string, fim: string) {
  const coletas = await sql`select ${SEL_CROSS(false)} from operacoes.cross_coletas
    where data between ${ini}::date and ${fim}::date order by data, hora_chegada nulls last, id`;
  // inativos vão junto (com ativo=false) para coletas antigas mostrarem o nome; o portal só oferece os ativos
  const canais = await sql`select id, nome, lojas, ativo, campos from operacoes.cross_canais order by ordem, nome`;
  const lojas = await sql`select id, nome from operacoes.cnpjs where ativo order by (id <> 'DIGOS'), nome`;
  // sugestões para digitar menos: placas, motoristas e veículos dos últimos 60 dias
  const sug = await sql`
    select placa, max(motorista) as motorista, max(veiculo) as veiculo, max(canal_id) as canal_id
    from operacoes.cross_coletas where data >= current_date - 60 and placa is not null group by placa order by max(data) desc limit 200`;
  const motoristas = await sql`select id, nome, telefone, documento, veiculo, placa, transportadora from operacoes.motoristas where ativo order by nome`;
  return { ini, fim, hoje: hojeBRT(), coletas, canais, lojas, sugestoes: sug, motoristas, responsaveis: await responsaveis() };
}

/* ---------- janelas combinadas com os marketplaces (corte dos pedidos e coleta) ---------- */
const SEL_JAN = sql`j.id::text as id, j.canal_id, j.cnpj_id, j.sequencia, j.dias, j.corte_dias, to_char(j.hora_corte, 'HH24:MI') as hora_corte, to_char(j.coleta_ini, 'HH24:MI') as coleta_ini,
  to_char(j.coleta_fim, 'HH24:MI') as coleta_fim, j.tolerancia_min, j.vigente_de::text as vigente_de, j.vigente_ate::text as vigente_ate, j.observacao, j.ativo,
  j.criado_em, j.criado_por, j.atualizado_em, j.atualizado_por`;
async function listarJanelas() {
  const janelas = await sql`select ${SEL_JAN} from operacoes.cross_janelas j join operacoes.cross_canais c on c.id = j.canal_id
    order by c.ordem, c.nome, j.cnpj_id nulls first, j.sequencia, j.vigente_de desc`;
  return { janelas };
}
async function salvarJanela(eu: Usuario, b: Record<string, unknown>) {
  const hm = (v: unknown, campo: string, obrig = false) => { const t = String(v ?? '').trim(); if (!t) { if (obrig) throw new Erro(400, `Informe ${campo}`); return null; }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)) throw new Erro(400, `${campo}: horário inválido (use HH:MM)`); return t; };
  const canal = String(b.canal_id || '');
  const [cn] = await sql`select id, nome, lojas from operacoes.cross_canais where id = ${canal}`;
  if (!cn) throw new Erro(400, 'Escolha o marketplace');
  const cnpj = b.cnpj_id ? String(b.cnpj_id) : null;
  if (cnpj && Array.isArray(cn.lojas) && cn.lojas.length && !cn.lojas.includes(cnpj)) throw new Erro(400, `${cnpj} não está vinculada a ${cn.nome} (Cadastros › Marketplaces)`);
  const dias = [...new Set((Array.isArray(b.dias) ? b.dias : []).map(Number))].filter((d) => d >= 1 && d <= 7).sort();
  if (!dias.length) throw new Erro(400, 'Marque ao menos um dia da semana');
  const n = { canal_id: canal, cnpj_id: cnpj, sequencia: Number(b.sequencia) || 1, dias, corte_dias: Number(b.corte_dias ?? 0), hora_corte: hm(b.hora_corte, 'o corte'), coleta_ini: hm(b.coleta_ini, 'o início da coleta', true),
    coleta_fim: hm(b.coleta_fim || b.coleta_ini, 'o fim da coleta', true), tolerancia_min: Number(b.tolerancia_min ?? 15), vigente_de: String(b.vigente_de || hojeBRT()),
    vigente_ate: b.vigente_ate ? String(b.vigente_ate) : null, observacao: b.observacao ? String(b.observacao).trim().slice(0, 300) : null };
  if (!Number.isInteger(n.sequencia) || n.sequencia < 1 || n.sequencia > 9) throw new Erro(400, 'Coleta inválida (1ª a 9ª)');
  if (!Number.isInteger(n.corte_dias) || n.corte_dias < 0 || n.corte_dias > 7) throw new Erro(400, 'Dia do corte inválido');
  if (n.coleta_fim! < n.coleta_ini!) throw new Erro(400, 'O fim da janela de coleta é antes do início');
  if (n.corte_dias === 0 && n.hora_corte && n.hora_corte > n.coleta_fim!) throw new Erro(400, 'O corte no mesmo dia está depois do fim da coleta: se o corte é no dia anterior, escolha "dia anterior (D-1)"');
  if (!Number.isInteger(n.tolerancia_min) || n.tolerancia_min < 0 || n.tolerancia_min > 240) throw new Erro(400, 'Tolerância inválida (0 a 240 min)');
  if (!dataValida(n.vigente_de) || (n.vigente_ate && (!dataValida(n.vigente_ate) || n.vigente_ate < n.vigente_de))) throw new Erro(400, 'Vigência inválida');
  const id = b.id ? Number(b.id) : null;
  return await sql.begin(async (tx) => {
    // mesma coleta do mesmo marketplace/loja, com dia em comum e vigência sobreposta = conflito
    const conf = await tx`select id, vigente_de::text as vigente_de, vigente_ate::text as vigente_ate from operacoes.cross_janelas
      where ativo and canal_id = ${canal} and cnpj_id is not distinct from ${cnpj} and sequencia = ${n.sequencia} and dias && ${dias}::int[]
        and ${id ? tx`id <> ${id}` : tx`true`}
        and vigente_de <= coalesce(${n.vigente_ate}::date, 'infinity'::date) and coalesce(vigente_ate, 'infinity'::date) >= ${n.vigente_de}::date`;
    if (conf.length) {
      if (!b.encerrar_anteriores || conf.some((c) => c.vigente_de >= n.vigente_de))
        throw new Erro(409, `JANELA_CONFLITO: Já existe janela vigente para a ${n.sequencia}ª coleta de ${cn.nome}${cnpj ? ` (${cnpj})` : ''} nesses dias. Encerre a anterior (vigência "até") ou mude a data de início.`);
      for (const c of conf) {
        await tx`update operacoes.cross_janelas set vigente_ate = ${n.vigente_de}::date - 1, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${c.id}`;
        await tx`insert into operacoes.cross_janela_eventos (janela_id, por, acao, antes, depois) values (${c.id}, ${eu.login}, 'janela.encerrar', ${tx.json({ vigente_ate: c.vigente_ate } as never)}, ${tx.json({ vigente_ate: addDias(n.vigente_de, -1) } as never)})`;
      }
    }
    const cols = ['canal_id', 'cnpj_id', 'sequencia', 'dias', 'corte_dias', 'hora_corte', 'coleta_ini', 'coleta_fim', 'tolerancia_min', 'vigente_de', 'vigente_ate', 'observacao'];
    if (id) {
      const [a] = await tx`select ${SEL_JAN} from operacoes.cross_janelas j where j.id = ${id} for update`;
      if (!a) throw new Erro(404, 'Janela não encontrada');
      await tx`update operacoes.cross_janelas set ${tx(n as never, ...cols)}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id}`;
      await tx`insert into operacoes.cross_janela_eventos (janela_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'janela.alterar', ${tx.json(a as never)}, ${tx.json(n as never)})`;
      return { ok: true, id: String(id) };
    }
    const [r] = await tx`insert into operacoes.cross_janelas ${tx({ ...n, criado_por: eu.login, atualizado_por: eu.login } as never, ...cols, 'criado_por', 'atualizado_por')} returning id`;
    await tx`insert into operacoes.cross_janela_eventos (janela_id, por, acao, antes, depois) values (${r.id}, ${eu.login}, 'janela.criar', null, ${tx.json(n as never)})`;
    return { ok: true, id: String(r.id) };
  });
}
async function excluirJanela(eu: Usuario, id: number) {
  const [a] = await sql`update operacoes.cross_janelas set ativo = false, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id} and ativo returning id`;
  if (!a) throw new Erro(404, 'Janela não encontrada');
  await sql`insert into operacoes.cross_janela_eventos (janela_id, por, acao) values (${id}, ${eu.login}, 'janela.excluir')`;
  return { ok: true };
}

// quem pode acompanhar a doca: usuários do portal, colaboradores do WMS e quem já apareceu como responsável (90 dias)
async function responsaveis() {
  const r = await sql<{ n: string }[]>`
    select upper(btrim(nome)) as n from operacoes.usuarios_portal where ativo and nome is not null
    union select upper(btrim(usuario)) from operacoes.colaboradores where ativo
    union select responsavel from operacoes.cross_coletas where responsavel is not null and data >= current_date - 90
    union select responsavel from operacoes.full_romaneios where responsavel is not null and data >= current_date - 90
    order by 1`;
  return r.map((x) => x.n).filter(Boolean);
}

async function abrirCross(id: number) {
  const [c] = await sql`select ${SEL_CROSS(true)} from operacoes.cross_coletas where id = ${id}`;
  if (!c) throw new Erro(404, 'Coleta não encontrada');
  const eventos = await sql`select em, por, acao, antes, depois from operacoes.cross_eventos where coleta_id = ${id} order by em desc limit 100`;
  return { coleta: c, eventos };
}

async function salvarCross(eu: Usuario, b: Record<string, unknown>) {
  const id = b.id ? Number(b.id) : null;
  const lojas = (await sql<{ id: string }[]>`select id from operacoes.cnpjs`).map((x) => x.id);
  const pacotes: Record<string, number> = {};
  for (const [k, v] of Object.entries((b.pacotes || {}) as Record<string, unknown>)) {
    const n = intOuNull(v, `Pacotes ${k}`);
    if (!lojas.includes(k.toUpperCase())) throw new Erro(400, `Loja inválida: ${k}`);
    if (n) pacotes[k.toUpperCase()] = n;
  }
  const total = Object.values(pacotes).reduce((t, n) => t + n, 0);
  const manifestos = [...new Set((Array.isArray(b.manifestos) ? b.manifestos : []).map((x) => String(x || '').trim().toUpperCase()).filter(Boolean))].slice(0, 30);
  const novo: Record<string, unknown> = {
    data: String(b.data || ''),
    canal_id: String(b.canal_id || ''),
    sequencia: intOuNull(b.sequencia, 'Nº da coleta'),
    hora_chegada: horaOuNull(b.hora_chegada, 'Chegada'),
    hora_corte: horaOuNull(b.hora_corte, 'Corte'),
    hora_saida: horaOuNull(b.hora_saida, 'Saída'),
    pacotes, total, manifestos,
    placa: placaOuNull(b.placa),
    veiculo: caixaAlta(b.veiculo, 60),
    motorista: caixaAlta(b.motorista, 80),
    motorista_doc: b.motorista_doc ? String(b.motorista_doc).trim().toUpperCase().slice(0, 30) || null : null,
    motorista_tel: telefoneOuNull(b.motorista_tel),
    motorista_id: b.motorista_id ? Number(b.motorista_id) : null,
    responsavel: caixaAlta(b.responsavel, 80),
    observacao: b.observacao ? String(b.observacao).trim().slice(0, 500) || null : null,
    ...Object.fromEntries(CAMPOS_CROSS.map((k) => [k, b[k] ? String(b[k]).trim().toUpperCase().replace(/\s+/g, ' ').slice(0, 40) || null : null])),
  };
  if (!dataValida(novo.data as string)) throw new Erro(400, 'Data inválida');
  const [canal] = await sql`select id, nome, lojas, ativo, campos from operacoes.cross_canais where id = ${novo.canal_id as string}`;
  if (!canal) throw new Erro(400, 'Escolha o marketplace');
  if (!canal.ativo && !id) throw new Erro(400, `${canal.nome} está desativado no cadastro de marketplaces`);
  const fora = Object.keys(pacotes).filter((l) => !(canal.lojas as string[]).includes(l));
  if (fora.length) throw new Erro(400, `${fora.join(', ')} não está vinculada a ${canal.nome}. Ajuste em Logística › Cadastros › Marketplaces.`);
  for (const k of CAMPOS_CROSS) if (!(canal.campos as string[]).includes(k)) novo[k] = null;   // código só no marketplace que usa
  const assinatura = typeof b.assinatura === 'string' ? b.assinatura : null;   // nova assinatura (só vem quando o motorista assinou agora)
  if (assinatura) {
    if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(assinatura) || assinatura.length > 400000) throw new Erro(400, 'Assinatura inválida');
    if (!total) throw new Erro(400, 'Informe os pacotes antes de colher a assinatura');
    if (!novo.motorista) throw new Erro(400, 'Informe o nome do motorista antes de colher a assinatura');
  }

  return await sql.begin(async (tx) => {
    novo.motorista_id = await vincularMotorista(tx, eu, novo);
    if (!id) {
      if (novo.sequencia === null) {
        const [{ n }] = await tx`select coalesce(max(sequencia), 0) + 1 as n from operacoes.cross_coletas where data = ${novo.data as string} and canal_id = ${novo.canal_id as string}`;
        novo.sequencia = n;
      }
      const linha = { ...novo, pacotes: tx.json(pacotes), manifestos: tx.array(manifestos, 25), criado_por: eu.login, atualizado_por: eu.login };
      const [c] = await tx`insert into operacoes.cross_coletas ${tx(linha as never, ...COLS_CROSS, 'criado_por', 'atualizado_por')} returning id`;
      await tx`insert into operacoes.cross_eventos (coleta_id, por, acao, antes, depois) values (${c.id}, ${eu.login}, 'coleta.criar', null, ${tx.json(novo as never)})`;
      if (assinatura) {
        await tx`update operacoes.cross_coletas set assinatura = ${assinatura}, assinado_em = now(), hora_saida = coalesce(hora_saida, to_char(now() at time zone 'America/Sao_Paulo', 'HH24:MI')::time) where id = ${c.id}`;
        await tx`insert into operacoes.cross_eventos (coleta_id, por, acao, antes, depois) values (${c.id}, ${eu.login}, 'coleta.assinar', null, ${tx.json({ motorista: novo.motorista, total })})`;
      }
      return { ok: true, id: c.id };
    }
    const [aRaw] = await tx`select ${SEL_CROSS(false)} from operacoes.cross_coletas where id = ${id} for update`;
    if (!aRaw) throw new Erro(404, 'Coleta não encontrada (pode ter sido excluída)');
    if (b.versao && new Date(String(b.versao)).getTime() !== new Date(aRaw.atualizado_em).getTime())
      throw new Erro(409, `${String(aRaw.atualizado_por).split('@')[0]} alterou esta coleta enquanto você editava. Feche e abra de novo.`);
    const assinada = !!aRaw.assinado_em;
    if (novo.sequencia === null) novo.sequencia = aRaw.sequencia;
    const d = diff(aRaw, novo, COLS_CROSS.filter((c) => !['pacotes', 'manifestos'].includes(c)));
    const mudouPac = JSON.stringify(aRaw.pacotes) !== JSON.stringify(pacotes), mudouMan = JSON.stringify(aRaw.manifestos) !== JSON.stringify(manifestos);
    const mudou = !!d || mudouPac || mudouMan;
    if (assinada && (mudou || assinatura) && !pode(eu, 'cross', 'gerir')) throw new Erro(403, 'Coleta já assinada pelo motorista: só um líder pode alterar');
    if (mudou) {
      const linha = { ...novo, pacotes: tx.json(pacotes), manifestos: tx.array(manifestos, 25) };
      await tx`update operacoes.cross_coletas set ${tx(linha as never, ...COLS_CROSS)}, atualizado_em = now(), atualizado_por = ${eu.login},
               alterada_apos_assinatura = alterada_apos_assinatura or ${assinada && !assinatura} where id = ${id}`;
      const antes = { ...(d?.antes || {}) }, depois = { ...(d?.depois || {}) };
      if (mudouPac) { antes.pacotes = aRaw.pacotes; depois.pacotes = pacotes; }
      if (mudouMan) { antes.manifestos = aRaw.manifestos; depois.manifestos = manifestos; }
      await tx`insert into operacoes.cross_eventos (coleta_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'coleta.alterar', ${tx.json(antes as never)}, ${tx.json(depois as never)})`;
    }
    if (assinatura) {
      await tx`update operacoes.cross_coletas set assinatura = ${assinatura}, assinado_em = now(), alterada_apos_assinatura = false,
               hora_saida = coalesce(${novo.hora_saida as string}::time, to_char(now() at time zone 'America/Sao_Paulo', 'HH24:MI')::time),
               atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id}`;
      await tx`insert into operacoes.cross_eventos (coleta_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'coleta.assinar', ${assinada ? tx.json({ reassinada: true }) : null}, ${tx.json({ motorista: novo.motorista, total })})`;
    }
    return { ok: true, id, semMudanca: !mudou && !assinatura };
  });
}

// Acha o motorista (pelo id escolhido, pelo telefone ou pelo nome); se não existir, cadastra.
// Dados novos informados na coleta (telefone, documento, veículo, placa) atualizam o cadastro.
async function vincularMotorista(tx: any, eu: Usuario, c: Record<string, unknown>) {
  if (!c.motorista) return null;
  let m = null;
  if (c.motorista_id) [m] = await tx`select * from operacoes.motoristas where id = ${c.motorista_id as number}`;
  if (m && m.nome !== c.motorista) m = null;   // trocou o nome: não é mais o mesmo motorista
  if (!m && c.motorista_tel) [m] = await tx`select * from operacoes.motoristas where telefone = ${c.motorista_tel as string}`;
  if (!m) [m] = await tx`select * from operacoes.motoristas where nome = ${c.motorista as string} order by ativo desc, id limit 1`;
  if (!m) {
    let transp = (c.transportadora as string) || null;
    if (!transp && c.canal_id) { const [cn] = await tx`select upper(nome) as nome from operacoes.cross_canais where id = ${c.canal_id as string}`; transp = cn?.nome || null; }
    const [n] = await tx`insert into operacoes.motoristas (nome, telefone, documento, veiculo, placa, transportadora, criado_por, atualizado_por)
      values (${c.motorista as string}, ${(c.motorista_tel as string) || null}, ${(c.motorista_doc as string) || null}, ${(c.veiculo as string) || null}, ${(c.placa as string) || null}, ${transp}, ${eu.login}, ${eu.login})
      on conflict do nothing returning id`;
    return n ? n.id : null;
  }
  const upd: Record<string, unknown> = {};
  if (c.motorista_tel && c.motorista_tel !== m.telefone) upd.telefone = c.motorista_tel;
  if (c.motorista_doc && c.motorista_doc !== m.documento) upd.documento = c.motorista_doc;
  if (c.veiculo && c.veiculo !== m.veiculo) upd.veiculo = c.veiculo;
  if (c.placa && c.placa !== m.placa) upd.placa = c.placa;
  if (c.transportadora && c.transportadora !== m.transportadora) upd.transportadora = c.transportadora;
  if (Object.keys(upd).length) {
    if (upd.telefone) { const [outro] = await tx`select id from operacoes.motoristas where telefone = ${upd.telefone as string} and id <> ${m.id}`; if (outro) delete upd.telefone; }
    if (Object.keys(upd).length) await tx`update operacoes.motoristas set ${tx(upd as never, ...Object.keys(upd))}, ativo = true, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${m.id}`;
  }
  return m.id;
}

async function listarMotoristas() {
  return { motoristas: await sql`
    select m.id, m.nome, m.telefone, m.documento, m.veiculo, m.placa, m.transportadora, m.ativo, m.atualizado_em,
      (select count(*)::int from operacoes.cross_coletas c where c.motorista_id = m.id) as n_cross,
      (select count(*)::int from operacoes.full_romaneios r where r.motorista_id = m.id and r.status <> 'cancelado') as n_full,
      greatest((select max(c.data) from operacoes.cross_coletas c where c.motorista_id = m.id),
               (select max(r.data) from operacoes.full_romaneios r where r.motorista_id = m.id and r.status <> 'cancelado'))::text as ultima
    from operacoes.motoristas m order by m.ativo desc, m.nome` };
}
async function salvarMotorista(eu: Usuario, b: Record<string, unknown>) {
  const id = b.id ? Number(b.id) : null;
  const m = { nome: caixaAlta(b.nome, 80), telefone: telefoneOuNull(b.telefone), documento: b.documento ? String(b.documento).trim().toUpperCase().slice(0, 30) || null : null,
    veiculo: caixaAlta(b.veiculo, 60), placa: placaOuNull(b.placa), transportadora: caixaAlta(b.transportadora, 60), ativo: b.ativo !== false };
  if (!m.nome) throw new Erro(400, 'Informe o nome do motorista');
  if (m.telefone) { const [o] = await sql`select id, nome from operacoes.motoristas where telefone = ${m.telefone} and id is distinct from ${id}::bigint`; if (o) throw new Erro(409, `Esse telefone já está no cadastro de ${o.nome}`); }
  const cols = Object.keys(m);
  if (!id) {
    const [n] = await sql`insert into operacoes.motoristas ${sql({ ...m, criado_por: eu.login, atualizado_por: eu.login } as never, ...cols, 'criado_por', 'atualizado_por')} returning id`;
    return { ok: true, id: n.id };
  }
  const [a] = await sql`update operacoes.motoristas set ${sql(m as never, ...cols)}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id} returning id`;
  if (!a) throw new Erro(404, 'Motorista não encontrado');
  return { ok: true, id };
}

/* ---------- romaneios de embarque do Full ---------- */
// Um romaneio = um veículo levando várias coletas (envios) do Full.
// aberto → carregando (chegou na doca) → expedido (saiu; as coletas viram "Expedido"). Cancelado libera as coletas.
const COLS_ROM = ['data', 'janela_ini', 'janela_fim', 'ml_coleta', 'lacre', 'motorista_id', 'motorista', 'motorista_tel', 'transportadora', 'placa', 'veiculo', 'veiculo_perfil_id', 'custo_frete', 'responsavel', 'observacao'];
const SEL_ROM = (tx: any) => tx`
  r.id, r.data::text as data, to_char(r.janela_ini, 'HH24:MI') as janela_ini, to_char(r.janela_fim, 'HH24:MI') as janela_fim, r.status, r.ml_coleta, r.lacre, r.motorista_id, r.motorista, r.motorista_tel, r.transportadora, r.placa, r.veiculo,
  r.veiculo_perfil_id, r.custo_frete::float8 as custo_frete, r.responsavel, r.observacao, r.chegada_em, r.saida_em, r.assinado_em, r.assinado_por, r.criado_em, r.criado_por, r.atualizado_em, r.atualizado_por,
  case when r.chegada_em is not null and r.saida_em is not null then round(extract(epoch from r.saida_em - r.chegada_em) / 60)::int end as doca_min,
  coalesce((select array_agg(re.envio_id order by re.envio_id) from operacoes.full_romaneio_envios re where re.romaneio_id = r.id), '{}') as envio_ids`;

// "2026-10-26T14:05" (horário de Brasília, como vem do campo datetime-local) → timestamptz
function momentoBRT(v: unknown): string | null {
  if (!v) return null;
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) return s + ':00-03:00';
  const d = new Date(s);
  if (isNaN(d.getTime())) throw new Erro(400, 'Horário inválido');
  return d.toISOString();
}

const JANELA_FULL_PADRAO = { ini: '09:00', fim: '11:00', tolerancia_min: 15, dias: [1, 2, 3, 4, 5] };
async function listarRomaneios(ini: string | null, fim: string | null, verCusto = false) {
  const de = ini || addDias(hojeBRT(), -30), ate = fim || addDias(hojeBRT(), 30);
  const romaneios = await sql`
    select ${SEL_ROM(sql)} from operacoes.full_romaneios r
    where r.data between ${de}::date and ${ate}::date or r.status in ('aberto', 'carregando')
    order by r.data desc, r.id desc`;
  const ids = [...new Set(romaneios.flatMap((r) => r.envio_ids as number[]))];
  const envios = ids.length ? await sql`
    select id, cnpj_id, plataforma, pedido, data_expedicao::text as data_expedicao, to_char(hora_expedicao, 'HH24:MI') as hora_expedicao,
           pares_plan, pares_envio, status, caixas, coalesce(m3, round(coalesce(pares_envio, pares_plan) * coalesce(m3_fator, 0.007), 3)) as m3, m3 as m3_digitado, m3_fator,
           case when m3 is not null then 'digitado' when pares_envio is not null then 'pares' else 'plano' end as m3_fonte, motivo_diferenca
    from operacoes.full_envios where id = any(${ids}::bigint[])` : [];
  const rids = romaneios.map((r) => r.id);
  const carregamentos = rids.length ? await sql`
    select c.id, c.romaneio_id, c.etapa, c.coletadores, c.pares, c.caixas, c.atualizado_em, c.atualizado_por,
           coalesce((select json_agg(json_build_object('inicio', p.inicio, 'fim', p.fim) order by p.inicio)
                     from operacoes.full_coleta_periodos p where p.coleta_id = c.id), '[]') as periodos
    from operacoes.full_coletas c where c.romaneio_id = any(${rids}::bigint[]) order by c.id` : [];
  // a lista de motoristas vai junto: quem tem só o Full pode escolher o motorista sem acesso ao cadastro
  const motoristas = await sql`select id, nome, telefone, veiculo, placa, transportadora from operacoes.motoristas where ativo order by nome`;
  // ids bigint chegam como texto (mesmo padrão do resto do portal)
  // janela padrão da coleta FULL (o romaneio pode ter a sua; esta preenche e serve de referência)
  const [jp] = await sql`select valor from operacoes.config where chave = 'full_janela_padrao'`;
  // perfis de veículo (o custo só vai para quem vê o planejamento comercial)
  const perfis = await sql`select id, nome, capacidade_m3::float8 as capacidade_m3, capacidade_pares, custo_viagem::float8 as custo_viagem, ativo from operacoes.veiculos_perfis order by ativo desc, nome`;
  return {
    ini: de, fim: ate, hoje: hojeBRT(), ver_custo: verCusto, janela_padrao: jp?.valor ?? JANELA_FULL_PADRAO,
    perfis: perfis.map((v) => verCusto ? v : { ...v, custo_viagem: undefined }),
    romaneios: romaneios.map((r) => ({ ...r, custo_frete: verCusto ? r.custo_frete : undefined, envio_ids: (r.envio_ids as unknown[]).map(String) })),
    envios: envios.map(envioJs), motoristas, carregamentos, responsaveis: await responsaveis(),
  };
}

async function salvarRomaneio(eu: Usuario, b: Record<string, unknown>) {
  const id = b.id ? Number(b.id) : null;
  const envioIds = [...new Set((Array.isArray(b.envio_ids) ? b.envio_ids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  if (envioIds.length) { const pl = await sql`select distinct plataforma from operacoes.full_envios where id = any(${envioIds}::bigint[])`;
    if (pl.length > 1) throw new Erro(400, `O romaneio tem envios de plataformas diferentes (${pl.map((x) => x.plataforma).join(', ')}): cada plataforma tem o seu veículo, monte um romaneio para cada`); }
  const novo: Record<string, unknown> = {
    data: String(b.data || hojeBRT()),
    janela_ini: horaOuNull(b.janela_ini, 'Janela: início'), janela_fim: horaOuNull(b.janela_fim, 'Janela: fim'),
    lacre: b.lacre ? String(b.lacre).trim().toUpperCase().replace(/\s*[,;]\s*/g, ', ').replace(/\s+/g, ' ').slice(0, 80) || null : null,
    ml_coleta: b.ml_coleta ? String(b.ml_coleta).replace(/\s+/g, '').toUpperCase().slice(0, 40) || null : null,
    motorista_id: b.motorista_id ? Number(b.motorista_id) : null,
    motorista: caixaAlta(b.motorista, 80),
    motorista_tel: telefoneOuNull(b.motorista_tel),
    transportadora: caixaAlta(b.transportadora, 60),
    placa: placaOuNull(b.placa),
    veiculo: caixaAlta(b.veiculo, 60),
    veiculo_perfil_id: b.veiculo_perfil_id ? Number(b.veiculo_perfil_id) : null,
    custo_frete: null as number | null,
    responsavel: caixaAlta(b.responsavel, 80),
    observacao: b.observacao ? String(b.observacao).trim().slice(0, 500) || null : null,
  };
  if (!dataValida(novo.data as string)) throw new Erro(400, 'Informe a data do embarque');
  if (!envioIds.length) throw new Erro(400, 'Selecione ao menos uma coleta para o romaneio');
  if (novo.janela_ini && novo.janela_fim && (novo.janela_fim as string) <= (novo.janela_ini as string)) throw new Erro(400, 'Janela: o fim precisa ser depois do início');
  if (envioIds.length > 60) throw new Erro(400, 'Máximo de 60 coletas por romaneio');

  return await sql.begin(async (tx) => {
    let atual: Record<string, unknown> | null = null;
    if (id) {
      [atual] = await tx`select ${SEL_ROM(tx)} from operacoes.full_romaneios r where r.id = ${id} for update`;
      if (!atual) throw new Erro(404, 'Romaneio não encontrado');
      if (b.versao && new Date(String(b.versao)).getTime() !== new Date(atual.atualizado_em as string).getTime())
        throw new Erro(409, `${String(atual.atualizado_por).split('@')[0]} alterou este romaneio enquanto você editava. Feche e abra de novo.`);
      if (atual.status === 'cancelado') throw new Erro(400, 'Romaneio cancelado não pode ser alterado');
      if (atual.status === 'expedido') {
        if (!pode(eu, 'full', 'gerir')) throw new Erro(403, 'Romaneio já expedido: só um líder pode alterar');
        const antes = (atual.envio_ids as number[]).map(Number).sort().join(','), depois = [...envioIds].sort().join(',');
        if (antes !== depois) throw new Erro(400, 'Romaneio já expedido: as coletas não podem mais ser trocadas');
      }
    }
    const envios = await tx`select id, pedido, cnpj_id, status from operacoes.full_envios where id = any(${envioIds}::bigint[]) for update`;
    if (envios.length !== envioIds.length) throw new Erro(400, 'Alguma coleta selecionada não existe mais. Atualize a tela.');
    const canc = envios.filter((e) => e.status === 'cancelado');
    if (canc.length) throw new Erro(400, `Coleta cancelada não entra em romaneio: ${canc.map((e) => e.pedido).join(', ')}`);
    const outros = await tx`
      select re.envio_id, e.pedido, re.romaneio_id from operacoes.full_romaneio_envios re join operacoes.full_envios e on e.id = re.envio_id
      where re.envio_id = any(${envioIds}::bigint[]) and re.romaneio_id is distinct from ${id}::bigint`;
    if (outros.length) throw new Erro(409, 'Já estão em outro romaneio: ' + outros.map((o) => `${o.pedido} (R-${String(o.romaneio_id).padStart(4, '0')})`).join(', '));

    if (novo.motorista) novo.motorista_id = await vincularMotorista(tx, eu, novo);
    else novo.motorista_id = null;
    // frete: quem tem o comercial (editar) pode digitar; senão vem do R$/viagem do perfil (e fica guardado, mesmo se o cadastro mudar depois)
    let perfil: Record<string, unknown> | undefined;
    if (novo.veiculo_perfil_id) { [perfil] = await tx`select id, nome, custo_viagem::float8 as custo_viagem from operacoes.veiculos_perfis where id = ${novo.veiculo_perfil_id as number}`; if (!perfil) throw new Erro(400, 'Perfil de veículo inválido'); }
    const digitado = b.custo_frete !== undefined && b.custo_frete !== null && b.custo_frete !== '' && pode(eu, 'full_comercial', 'editar') ? Number(String(b.custo_frete).replace(',', '.')) : null;
    if (digitado !== null && (!Number.isFinite(digitado) || digitado < 0)) throw new Erro(400, 'Custo do frete inválido');
    const mudouPerfil = String(atual?.veiculo_perfil_id ?? '') !== String(novo.veiculo_perfil_id ?? '');
    novo.custo_frete = digitado !== null ? digitado : !perfil ? null : (!mudouPerfil && atual?.custo_frete != null ? Number(atual.custo_frete) : (perfil.custo_viagem as number | null) ?? null);

    let rid = id;
    if (!id) {
      const [r] = await tx`insert into operacoes.full_romaneios ${tx({ ...novo, criado_por: eu.login, atualizado_por: eu.login } as never, ...COLS_ROM, 'criado_por', 'atualizado_por')} returning id`;
      rid = r.id;
      await tx`insert into operacoes.full_romaneio_eventos (romaneio_id, por, acao, antes, depois) values (${rid}, ${eu.login}, 'criar', null, ${tx.json({ ...novo, envio_ids: envioIds } as never)})`;
    } else {
      const d = diff(atual!, novo, COLS_ROM.filter((c) => c !== 'motorista_id'));
      if (d) {
        await tx`update operacoes.full_romaneios set ${tx(novo as never, ...COLS_ROM)}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${rid}`;
        await tx`insert into operacoes.full_romaneio_eventos (romaneio_id, por, acao, antes, depois) values (${rid}, ${eu.login}, 'alterar', ${tx.json(d.antes as never)}, ${tx.json(d.depois as never)})`;
      }
    }
    const jaTinha = new Set(((atual?.envio_ids as number[]) || []).map(Number));
    const entra = envioIds.filter((e) => !jaTinha.has(e)), sai = [...jaTinha].filter((e) => !envioIds.includes(e));
    const pedidoDe = (eid: number) => envios.find((e) => Number(e.id) === eid)?.pedido;
    if (sai.length) {
      await tx`delete from operacoes.full_romaneio_envios where romaneio_id = ${rid} and envio_id = any(${sai}::bigint[])`;
      if (id) await tx`insert into operacoes.full_romaneio_eventos (romaneio_id, por, acao, antes, depois) values (${rid}, ${eu.login}, 'retirar_coleta', ${tx.json({ envio_ids: sai })}, null)`;
    }
    if (entra.length) {
      await tx`insert into operacoes.full_romaneio_envios (romaneio_id, envio_id) select ${rid}, unnest(${entra}::bigint[])`;
      if (id) await tx`insert into operacoes.full_romaneio_eventos (romaneio_id, por, acao, antes, depois) values (${rid}, ${eu.login}, 'incluir_coleta', null, ${tx.json({ envio_ids: entra, pedidos: entra.map(pedidoDe) })})`;
    }
    if (id && (entra.length || sai.length)) await tx`update operacoes.full_romaneios set atualizado_em = now(), atualizado_por = ${eu.login} where id = ${rid}`;
    for (const eid of entra) await tx`insert into operacoes.full_eventos (envio_id, pedido, por, acao, antes, depois)
      values (${eid}, ${pedidoDe(eid)}, ${eu.login}, 'romaneio.incluir', null, ${tx.json({ romaneio: rid })})`;
    return { ok: true, id: rid };
  });
}

// chegada: veículo encostou na doca. saida: veículo saiu; as coletas do romaneio viram "Expedido".
async function eventoRomaneio(eu: Usuario, b: Record<string, unknown>) {
  const id = Number(b.id), tipo = String(b.tipo || '');
  if (!['chegada', 'saida'].includes(tipo)) throw new Erro(400, 'Evento inválido');
  const em = momentoBRT(b.em) || new Date().toISOString();
  if (new Date(em).getTime() > Date.now() + 10 * 60000) throw new Erro(400, 'Horário no futuro');
  return await sql.begin(async (tx) => {
    const [r] = await tx`select ${SEL_ROM(tx)} from operacoes.full_romaneios r where r.id = ${id} for update`;
    if (!r) throw new Erro(404, 'Romaneio não encontrado');
    if (r.status === 'cancelado') throw new Erro(400, 'Romaneio cancelado');
    if (b.versao && new Date(String(b.versao)).getTime() !== new Date(r.atualizado_em).getTime())
      throw new Erro(409, `${String(r.atualizado_por).split('@')[0]} alterou este romaneio enquanto você estava com ele aberto. Feche e abra de novo.`);
    const corrigindo = tipo === 'chegada' ? !!r.chegada_em : !!r.saida_em;
    if (corrigindo && r.status === 'expedido' && !pode(eu, 'full', 'gerir')) throw new Erro(403, 'Romaneio já expedido: só um líder corrige os horários');

    if (tipo === 'chegada') {
      if (r.saida_em && new Date(em) > new Date(r.saida_em)) throw new Erro(400, 'A chegada não pode ser depois da saída');
      await tx`update operacoes.full_romaneios set chegada_em = ${em}, status = case when status = 'aberto' then 'carregando' else status end,
               atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id}`;
      await tx`insert into operacoes.full_romaneio_eventos (romaneio_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'chegada', ${r.chegada_em ? tx.json({ chegada_em: r.chegada_em }) : null}, ${tx.json({ chegada_em: em })})`;
      return { ok: true };
    }

    if (!r.chegada_em) throw new Erro(400, 'Registre primeiro a chegada do veículo (pode ser com o horário de quando ele chegou)');
    if (new Date(em) < new Date(r.chegada_em)) throw new Erro(400, 'A saída não pode ser antes da chegada');
    if (!r.motorista || !r.placa) throw new Erro(400, 'Para registrar a saída, informe motorista e placa no romaneio');
    const envios = await tx`select id, pedido, pares_plan, pares_envio, status, motivo_diferenca from operacoes.full_envios where id = any(${r.envio_ids}::bigint[]) for update`;
    if (!envios.length) throw new Erro(400, 'Romaneio sem coletas');
    if (!corrigindo) {
      const prob: string[] = [];
      for (const e of envios) {
        if (e.status === 'cancelado') prob.push(`${e.pedido}: está cancelado (retire do romaneio)`);
        else if (e.pares_envio === null) prob.push(`${e.pedido}: falta a quantidade de pares enviada`);
        else if (e.pares_envio < e.pares_plan && !e.motivo_diferenca) prob.push(`${e.pedido}: saíram ${e.pares_envio} de ${e.pares_plan} pares, falta o motivo da diferença`);
      }
      if (prob.length) throw new Erro(400, 'Antes de registrar a saída, acerte as coletas: ' + prob.join('; '));
    }
    await tx`update operacoes.full_romaneios set saida_em = ${em}, status = 'expedido', atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id}`;
    await tx`insert into operacoes.full_romaneio_eventos (romaneio_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'saida', ${r.saida_em ? tx.json({ saida_em: r.saida_em }) : null}, ${tx.json({ saida_em: em, envio_ids: r.envio_ids })})`;
    if (!corrigindo) for (const e of envios.filter((x) => x.status !== 'expedido')) {
      await tx`update operacoes.full_envios set status = 'expedido', status_em = ${em}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${e.id}`;
      await tx`insert into operacoes.full_eventos (envio_id, pedido, por, acao, antes, depois)
        values (${e.id}, ${e.pedido}, ${eu.login}, 'envio.status', ${tx.json({ status: e.status })}, ${tx.json({ status: 'expedido', romaneio: id })})`;
    }
    return { ok: true };
  });
}

async function cancelarRomaneio(eu: Usuario, id: number) {
  return await sql.begin(async (tx) => {
    const [r] = await tx`select ${SEL_ROM(tx)} from operacoes.full_romaneios r where r.id = ${id} for update`;
    if (!r) throw new Erro(404, 'Romaneio não encontrado');
    if (r.status === 'cancelado') return { ok: true };
    if (r.status === 'expedido') throw new Erro(400, 'Romaneio já expedido não pode ser cancelado: o veículo já saiu. Corrija as coletas individualmente.');
    await tx`delete from operacoes.full_romaneio_envios where romaneio_id = ${id}`;
    await tx`update operacoes.full_romaneios set status = 'cancelado', atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id}`;
    await tx`insert into operacoes.full_romaneio_eventos (romaneio_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'cancelar', ${tx.json({ status: r.status, envio_ids: r.envio_ids })}, null)`;
    return { ok: true };
  });
}

async function excluirCross(eu: Usuario, id: number) {
  const [c] = await sql`delete from operacoes.cross_coletas where id = ${id}
    returning id, data::text as data, canal_id, sequencia, total, pacotes, placa, motorista, assinado_em`;
  if (!c) throw new Erro(404, 'Coleta não encontrada');
  await sql`insert into operacoes.cross_eventos (coleta_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'coleta.excluir', ${sql.json(c as never)}, null)`;
  await apagarFotos('cross_coleta', id);
  return { ok: true };
}

/* ---------- fotos de rosto (usuário do portal e pessoa do One-on-One) ---------- */
// imagem pequena, já recortada e reduzida no navegador (data URL JPEG); fica no banco, não no Storage
function fotoValida(v: unknown, max = 120000): string | null {
  if (v === null || v === undefined || v === '') return null;
  const f = String(v);
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f)) throw new Erro(400, 'Foto inválida');
  if (f.length > max) throw new Erro(400, 'Foto grande demais (o portal reduz antes de enviar: tente de novo)');
  return f;
}
/* ---------- crachás (carrinho e lousa) ---------- */
async function listarCrachas() {
  const pessoas = await sql`
    select 'oo:' || p.id as chave, p.nome, p.funcao, p.foto, c.nome_exibir, c.faixa, 'equipe' as origem from operacoes.oo_pessoas p left join operacoes.crachas c on c.chave = 'oo:' || p.id where p.ativo
    union all
    select 'u:' || u.login, u.nome, u.perfil, u.foto, c.nome_exibir, c.faixa, 'portal' from operacoes.usuarios_portal u left join operacoes.crachas c on c.chave = 'u:' || u.login
      where u.ativo and not exists (select 1 from operacoes.oo_pessoas p where p.usuario_login = u.login and p.ativo)
    union all
    select chave, nome, null, foto, nome_exibir, faixa, 'avulso' from operacoes.crachas where chave like 'x:%' and ativo
    order by 2`;
  return { pessoas };
}
async function salvarCracha(eu: Usuario, b: Record<string, unknown>) {
  const txt = (v: unknown, n: number) => { const t = String(v ?? '').trim().replace(/\s+/g, ' '); return t ? t.slice(0, n) : null; };
  let chave = String(b.chave || '');
  if (!chave) {   // avulso novo
    const nome = txt(b.nome, 80); if (!nome) throw new Erro(400, 'Informe o nome');
    const [{ n }] = await sql`select nextval('operacoes.crachas_avulso_seq')::text as n`; chave = 'x:' + n;
    await sql`insert into operacoes.crachas (chave, nome, nome_exibir, faixa, atualizado_por) values (${chave}, ${nome}, ${txt(b.nome_exibir, 30)}, ${txt(b.faixa, 24)}, ${eu.login})`;
    await auditar(eu.login, 'cracha.criar', chave, null, { nome });
    return { ok: true, chave };
  }
  if (!/^(oo|u|x):.+/.test(chave)) throw new Erro(400, 'Crachá inválido');
  await sql`insert into operacoes.crachas (chave, nome_exibir, faixa, nome, atualizado_por) values (${chave}, ${txt(b.nome_exibir, 30)}, ${txt(b.faixa, 24)}, ${chave.startsWith('x:') ? txt(b.nome, 80) : null}, ${eu.login})
    on conflict (chave) do update set nome_exibir = excluded.nome_exibir, faixa = excluded.faixa, nome = coalesce(excluded.nome, crachas.nome), atualizado_em = now(), atualizado_por = excluded.atualizado_por`;
  await auditar(eu.login, 'cracha.alterar', chave, null, { nome_exibir: b.nome_exibir, faixa: b.faixa });
  return { ok: true, chave };
}
async function fotoCracha(eu: Usuario, chave: string, foto: unknown, mini: unknown) {
  if (chave.startsWith('oo:')) return salvarFotoPessoaOO(eu, Number(chave.slice(3)), foto, mini);
  if (chave.startsWith('u:')) return salvarFotoUsuario(eu, chave.slice(2), foto, mini);
  if (chave.startsWith('x:')) { const f = fotoValida(foto); const [r] = await sql`update operacoes.crachas set foto = ${f}, atualizado_em = now(), atualizado_por = ${eu.login} where chave = ${chave} returning chave`;
    if (!r) throw new Erro(404, 'Crachá não encontrado'); return { ok: true }; }
  throw new Erro(400, 'Crachá inválido');
}

// a foto do usuário e a da pessoa do One-on-One ligada a ele são a mesma: grava nos dois lugares
async function salvarFotoUsuario(eu: Usuario, login: string, foto: unknown, mini: unknown) {
  const f = fotoValida(foto), m = f ? fotoValida(mini, 15000) : null;
  const [u] = await sql`update operacoes.usuarios_portal set foto = ${f}, foto_mini = ${m} where login = ${login} returning login`;
  if (!u) throw new Erro(404, 'Usuário não encontrado');
  await sql`update operacoes.oo_pessoas set foto = ${f}, foto_mini = ${m} where usuario_login = ${login}`;
  await auditar(eu.login, f ? 'usuario.foto' : 'usuario.foto.remover', login, null, null);
  return { ok: true };
}
async function salvarFotoPessoaOO(eu: Usuario, pessoaId: number, foto: unknown, mini: unknown) {
  const f = fotoValida(foto), m = f ? fotoValida(mini, 15000) : null;
  const [p] = await sql`update operacoes.oo_pessoas set foto = ${f}, foto_mini = ${m} where id = ${pessoaId} returning id, usuario_login`;
  if (!p) throw new Erro(404, 'Pessoa não encontrada');
  if (p.usuario_login) await sql`update operacoes.usuarios_portal set foto = ${f}, foto_mini = ${m} where login = ${p.usuario_login}`;
  await sql`insert into operacoes.oo_eventos (por, tabela, registro, acao, antes, depois) values (${eu.login}, 'oo_pessoas', ${p.id}, ${f ? 'foto' : 'foto.remover'}, null, null)`;
  return { ok: true };
}
// liga (ou desliga, login vazio) a pessoa do One-on-One a um usuário do portal; se só um lado tem foto, copia para o outro
async function vincularPessoaOO(eu: Usuario, pessoaId: number, login: string | null) {
  return await sql.begin(async (tx) => {
    const [p] = await tx`select id, foto, foto_mini, usuario_login from operacoes.oo_pessoas where id = ${pessoaId} for update`;
    if (!p) throw new Erro(404, 'Pessoa não encontrada');
    if (login) {
      const [u] = await tx`select login, nome, foto, foto_mini from operacoes.usuarios_portal where login = ${login}`;
      if (!u) throw new Erro(404, 'Usuário não encontrado');
      const [outro] = await tx`select nome from operacoes.oo_pessoas where usuario_login = ${login} and id <> ${pessoaId}`;
      if (outro) throw new Erro(409, `Esse usuário já está ligado a ${outro.nome}`);
      await tx`update operacoes.oo_pessoas set usuario_login = ${login} where id = ${pessoaId}`;
      if (!p.foto && u.foto) await tx`update operacoes.oo_pessoas set foto = ${u.foto}, foto_mini = ${u.foto_mini} where id = ${pessoaId}`;
      else if (p.foto && !u.foto) await tx`update operacoes.usuarios_portal set foto = ${p.foto}, foto_mini = ${p.foto_mini} where login = ${login}`;
    } else await tx`update operacoes.oo_pessoas set usuario_login = null where id = ${pessoaId}`;
    await tx`insert into operacoes.oo_eventos (por, tabela, registro, acao, antes, depois) values (${eu.login}, 'oo_pessoas', ${pessoaId}, 'vincular_usuario', ${tx.json({ usuario_login: p.usuario_login })}, ${tx.json({ usuario_login: login })})`;
    return { ok: true };
  });
}

/* ---------- apontamentos de ponto (faltas, atrasos, saídas) ---------- */
const TIPOS_PONTO = ['ajuste_batida', 'falta', 'falta_justificada', 'atraso', 'saida_antecipada', 'saida_retorno', 'outro'];
const BATIDAS_AJUSTE = ['entrada', 'saida', 'ambos', 'almoco_entrada', 'almoco_saida', 'almoco_ambos'];
const SEL_PONTO = sql`id, data::text as data, pessoa, tipo, detalhe, to_char(hora_ini, 'HH24:MI') as hora_ini, to_char(hora_fim, 'HH24:MI') as hora_fim,
  motivo, observacao, criado_em, criado_por, atualizado_em, atualizado_por`;
/* ---------- espelho de ponto (16/12/2026): folha do sistema de ponto, 1 arquivo por pessoa, lida no navegador (sem CPF/CTPS) ---------- */
const HM_RE = /^\d{2}:\d{2}$/;
const semAcentoApi = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '');
async function salvarFolhaPonto(eu: Usuario, b: Record<string, unknown>) {
  const pessoa = caixaAlta(b.pessoa, 80); if (!pessoa) throw new Erro(400, 'Arquivo sem o nome do colaborador');
  const ini = String(b.ini || ''), fim = String(b.fim || '');
  if (!dataValida(ini) || !dataValida(fim) || difDias(ini, fim) < 0 || difDias(ini, fim) > 400) throw new Erro(400, 'Período do arquivo inválido');
  const D = Array.isArray(b.dias) ? b.dias as any[] : []; if (!D.length) throw new Erro(400, 'Arquivo sem dias');
  const minOk = (v: unknown) => v == null || v === '' ? null : Number.isFinite(Number(v)) ? Math.max(-100000, Math.min(100000, Math.round(Number(v)))) : null;
  const linhas = new Map<string, any>();
  for (const d of D) {
    if (!dataValida(d.dia) || d.dia < ini || d.dia > fim) continue;
    const bt = (Array.isArray(d.batidas) ? d.batidas : []).map(String).filter((h: string) => HM_RE.test(h)).slice(0, 12);
    const mn = (Array.isArray(d.manuais) ? d.manuais : []).map(Boolean).slice(0, bt.length);
    const oc = String(d.ocorrencia || '').trim().replace(/\s+/g, ' ').slice(0, 200) || null;
    const x = linhas.get(d.dia);
    if (x) { x.ocorrencia = [x.ocorrencia, oc].filter(Boolean).join(' · ') || null; if (!x.batidas.length && bt.length) { x.batidas = bt; x.manuais = mn; } continue; }   // 2ª linha do mesmo dia (ex.: quitação de banco)
    linhas.set(d.dia, { pessoa, dia: d.dia, batidas: bt, manuais: mn, ocorrencia: oc, trabalhadas_min: minOk(d.trabalhadas), abono_min: minOk(d.abono), previstas_min: minOk(d.previstas), saldo_min: minOk(d.saldo) });
  }
  const rows = [...linhas.values()]; if (!rows.length) throw new Erro(400, 'Nenhum dia válido no arquivo');
  const adm = dataValida(b.admissao) ? String(b.admissao) : null, quadro = b.quadro && typeof b.quadro === 'object' ? b.quadro : null;
  // de-para automático: nome igual (sem acento) a uma pessoa do One-on-One
  const [ja] = await sql`select pessoa_id from operacoes.ponto_folhas where pessoa = ${pessoa}`;
  let pid: number | null = ja?.pessoa_id ?? null;
  if (pid == null) { const oo = await sql`select id::int as id, nome from operacoes.oo_pessoas` as any[]; const alvo = semAcentoApi(pessoa);
    const m = oo.filter((p) => semAcentoApi(String(p.nome || '').toUpperCase().trim().replace(/\s+/g, ' ')) === alvo); if (m.length === 1) pid = m[0].id; }
  await sql.begin(async (tx) => {
    await tx`insert into operacoes.ponto_folhas (pessoa, pessoa_id, cargo, admissao, quadro, periodo_ini, periodo_fim, arquivo, enviado_em, enviado_por)
      values (${pessoa}, ${pid}, ${caixaAlta(b.cargo, 80)}, ${adm}, ${quadro ? tx.json(quadro as never) : null}, ${ini}, ${fim}, ${String(b.arquivo || '').slice(0, 120) || null}, now(), ${eu.login})
      on conflict (pessoa) do update set pessoa_id = coalesce(operacoes.ponto_folhas.pessoa_id, excluded.pessoa_id), cargo = excluded.cargo, admissao = excluded.admissao, quadro = excluded.quadro,
        periodo_ini = least(operacoes.ponto_folhas.periodo_ini, excluded.periodo_ini), periodo_fim = greatest(operacoes.ponto_folhas.periodo_fim, excluded.periodo_fim),
        arquivo = excluded.arquivo, enviado_em = now(), enviado_por = excluded.enviado_por`;
    await tx`delete from operacoes.ponto_batidas where pessoa = ${pessoa} and dia between ${ini}::date and ${fim}::date`;
    // via jsonb_to_recordset: o postgres.js 3.4 manda boolean[] como boolean e o banco recusa (42804)
    for (let i = 0; i < rows.length; i += 500)
      await tx`insert into operacoes.ponto_batidas (pessoa, dia, batidas, manuais, ocorrencia, trabalhadas_min, abono_min, previstas_min, saldo_min)
        select pessoa, dia, coalesce(batidas, '{}'), coalesce(manuais, '{}'), ocorrencia, trabalhadas_min, abono_min, previstas_min, saldo_min
        from jsonb_to_recordset(${tx.json(rows.slice(i, i + 500) as never)}::jsonb) as x(pessoa text, dia date, batidas text[], manuais boolean[], ocorrencia text,
          trabalhadas_min int, abono_min int, previstas_min int, saldo_min int)`;
  });
  await auditar(eu.login, 'ponto.folha', pessoa, null, { ini, fim, dias: rows.length, arquivo: b.arquivo });
  CACHE_PROD.forEach((_, k) => { if (k.startsWith('desemp|')) CACHE_PROD.delete(k); });
  return { ok: true, pessoa, dias: rows.length, vinculo: pid };
}
async function folhasPonto() {
  const folhas = await sql`select f.pessoa, f.pessoa_id::int as pessoa_id, o.nome as pessoa_oo, f.cargo, f.admissao::text as admissao, f.periodo_ini::text as periodo_ini, f.periodo_fim::text as periodo_fim,
      f.arquivo, f.enviado_em, f.enviado_por from operacoes.ponto_folhas f left join operacoes.oo_pessoas o on o.id = f.pessoa_id order by f.pessoa`;
  const oo = await sql`select id::int as id, nome, funcao from operacoes.oo_pessoas where ativo order by nome`;
  return { folhas, pessoas_oo: oo };
}
async function espelhoPonto(pessoaQ: unknown, ini: string, fim: string) {
  const pessoa = caixaAlta(pessoaQ, 80); if (!pessoa) throw new Erro(400, 'Escolha o colaborador');
  const [f] = await sql`select pessoa, pessoa_id::int as pessoa_id, cargo, admissao::text as admissao, quadro, periodo_ini::text as periodo_ini, periodo_fim::text as periodo_fim, arquivo, enviado_em, enviado_por
    from operacoes.ponto_folhas where pessoa = ${pessoa}`;
  if (!f) throw new Erro(404, 'Sem folha de ponto deste colaborador');
  const dias = await sql`select dia::text as dia, batidas, manuais, ocorrencia, trabalhadas_min, abono_min, previstas_min, saldo_min from operacoes.ponto_batidas
    where pessoa = ${pessoa} and dia between ${ini}::date and ${fim}::date order by dia`;
  return { ini, fim, folha: f, dias };
}
async function vincularFolhaPonto(eu: Usuario, b: Record<string, unknown>) {
  const pessoa = caixaAlta(b.pessoa, 80), pid = Number(b.pessoa_id) || null;
  if (pid) { const [p] = await sql`select id from operacoes.oo_pessoas where id = ${pid}`; if (!p) throw new Erro(400, 'Pessoa não encontrada no One-on-One'); }
  const r = await sql`update operacoes.ponto_folhas set pessoa_id = ${pid} where pessoa = ${pessoa} returning pessoa`; if (!r.length) throw new Erro(404, 'Folha não encontrada');
  CACHE_PROD.forEach((_, k) => { if (k.startsWith('desemp|')) CACHE_PROD.delete(k); });
  await auditar(eu.login, 'ponto.vinculo', String(pessoa), null, { pessoa_id: pid });
  return { ok: true };
}
async function listarPonto(ini: string, fim: string) {
  const inconsistencias = await sql`select ${SEL_INC} from operacoes.ponto_inconsistencias
    where data between ${ini}::date and ${fim}::date or situacao = 'pendente' order by data desc, id desc`;
  // apontamentos do período + os das datas de inconsistências pendentes antigas (para sugerir a justificativa)
  const apontamentos = await sql`select ${SEL_PONTO} from operacoes.ponto_apontamentos
    where data between ${ini}::date and ${fim}::date or (pessoa, data) in (select pessoa, data from operacoes.ponto_inconsistencias where situacao = 'pendente')
    order by data desc, id desc`;
  const nomes = await sql<{ n: string }[]>`select distinct pessoa as n from operacoes.ponto_apontamentos where data >= current_date - 365`;
  const pessoas = [...new Set([...(await responsaveis()), ...nomes.map((x) => x.n)])].sort();
  const autores = await sql`select login, nome from operacoes.usuarios_portal`;
  return { ini, fim, apontamentos, inconsistencias, pessoas, autores, hoje: hojeBRT() };
}
async function salvarPonto(eu: Usuario, b: Record<string, unknown>) {
  const id = b.id ? Number(b.id) : null;
  const novo: Record<string, unknown> = {
    data: String(b.data || ''), pessoa: caixaAlta(b.pessoa, 80), tipo: String(b.tipo || ''),
    hora_ini: horaOuNull(b.hora_ini, 'Horário'), hora_fim: horaOuNull(b.hora_fim, 'Retorno'),
    detalhe: BATIDAS_AJUSTE.includes(String(b.detalhe)) ? String(b.detalhe) : null,
    motivo: b.motivo ? String(b.motivo).trim().slice(0, 300) || null : null,
  };
  if (!dataValida(novo.data as string)) throw new Erro(400, 'Informe a data');
  if (!novo.pessoa) throw new Erro(400, 'Informe o colaborador');
  if (!TIPOS_PONTO.includes(novo.tipo as string)) throw new Erro(400, 'Escolha o tipo');
  if (!novo.motivo) throw new Erro(400, 'Informe o motivo');
  if (['atraso', 'saida_antecipada', 'saida_retorno'].includes(novo.tipo as string) && !novo.hora_ini) throw new Erro(400, 'Informe o horário');
  if (novo.tipo === 'saida_retorno' && novo.hora_fim && (novo.hora_fim as string) <= (novo.hora_ini as string)) throw new Erro(400, 'O retorno precisa ser depois da saída');
  if (novo.tipo === 'ajuste_batida' && !novo.detalhe) throw new Erro(400, 'Ajuste de batida: escolha qual batida (jornada ou almoço)');
  if (novo.tipo !== 'ajuste_batida') novo.detalhe = null;
  // ajuste de batida: hora_ini = 1ª batida (entrada / saída para o almoço), hora_fim = 2ª (só quando são as duas)
  if (!(novo.tipo === 'saida_retorno' || (novo.tipo === 'ajuste_batida' && String(novo.detalhe).endsWith('ambos')))) novo.hora_fim = null;
  if (['falta', 'falta_justificada'].includes(novo.tipo as string)) novo.hora_ini = null;
  const cols = Object.keys(novo);
  return await sql.begin(async (tx) => {
    if (!id) {
      const [n] = await tx`insert into operacoes.ponto_apontamentos ${tx({ ...novo, criado_por: eu.login, atualizado_por: eu.login } as never, ...cols, 'criado_por', 'atualizado_por')} returning id`;
      await tx`insert into operacoes.ponto_eventos (apontamento_id, por, acao, antes, depois) values (${n.id}, ${eu.login}, 'criar', null, ${tx.json(novo as never)})`;
      return { ok: true, id: n.id };
    }
    const [a] = await tx`select ${SEL_PONTO} from operacoes.ponto_apontamentos where id = ${id} for update`;
    if (!a) throw new Erro(404, 'Apontamento não encontrado');
    if (a.criado_por !== eu.login && !pode(eu, 'ponto', 'gerir')) throw new Erro(403, 'Só quem lançou (ou a Gestão/RH) pode alterar este apontamento');
    const d = diff(a, novo, cols);
    if (!d) return { ok: true, id, semMudanca: true };
    await tx`update operacoes.ponto_apontamentos set ${tx(novo as never, ...cols)}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id}`;
    await tx`insert into operacoes.ponto_eventos (apontamento_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'alterar', ${tx.json(d.antes as never)}, ${tx.json(d.depois as never)})`;
    return { ok: true, id };
  });
}
async function excluirPonto(eu: Usuario, id: number) {
  const [a] = await sql`delete from operacoes.ponto_apontamentos where id = ${id} returning ${SEL_PONTO}`;
  if (!a) throw new Erro(404, 'Apontamento não encontrado');
  await sql`insert into operacoes.ponto_eventos (apontamento_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'excluir', ${sql.json(a as never)}, null)`;
  return { ok: true };
}

/* ---------- inconsistências de ponto: o RH lança, um líder justifica ---------- */
const TIPOS_INC = ['ausencia_batida', 'almoco_reduzido', 'almoco_estendido', 'jornada_estendida'];
const BATIDAS = ['entrada', 'saida', 'ambos', 'almoco_entrada', 'almoco_saida', 'almoco_ambos'];
const SEL_INC = sql`id, data::text as data, pessoa, tipo, batida, situacao, justificativa, apontamento_id, justificado_em, justificado_por,
  criado_em, criado_por, atualizado_em, atualizado_por`;
async function salvarInconsistencia(eu: Usuario, b: Record<string, unknown>) {
  const id = b.id ? Number(b.id) : null;
  const novo: Record<string, unknown> = { data: String(b.data || ''), pessoa: caixaAlta(b.pessoa, 80), tipo: String(b.tipo || ''), batida: b.batida ? String(b.batida) : null };
  if (!dataValida(novo.data as string)) throw new Erro(400, 'Informe a data da inconsistência');
  if (!novo.pessoa) throw new Erro(400, 'Informe o colaborador');
  if (!TIPOS_INC.includes(novo.tipo as string)) throw new Erro(400, 'Escolha o tipo');
  if (novo.tipo === 'ausencia_batida') { if (!BATIDAS.includes(novo.batida as string)) throw new Erro(400, 'Ausência de batida: escolha qual batida faltou'); }
  else novo.batida = null;
  const cols = Object.keys(novo);
  return await sql.begin(async (tx) => {
    if (!id) {
      const [n] = await tx`insert into operacoes.ponto_inconsistencias ${tx({ ...novo, criado_por: eu.login, atualizado_por: eu.login } as never, ...cols, 'criado_por', 'atualizado_por')} returning id`;
      await tx`insert into operacoes.ponto_inconsistencia_eventos (inconsistencia_id, por, acao, antes, depois) values (${n.id}, ${eu.login}, 'criar', null, ${tx.json(novo as never)})`;
      return { ok: true, id: n.id };
    }
    const [a] = await tx`select ${SEL_INC} from operacoes.ponto_inconsistencias where id = ${id} for update`;
    if (!a) throw new Erro(404, 'Inconsistência não encontrada');
    const d = diff(a, novo, cols);
    if (!d) return { ok: true, id, semMudanca: true };
    await tx`update operacoes.ponto_inconsistencias set ${tx(novo as never, ...cols)}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id}`;
    await tx`insert into operacoes.ponto_inconsistencia_eventos (inconsistencia_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'alterar', ${tx.json(d.antes as never)}, ${tx.json(d.depois as never)})`;
    return { ok: true, id };
  });
}
// justificar (líder): texto e/ou um apontamento já lançado da mesma pessoa. "reabrir" volta para pendente (gestão/RH).
async function justificarInconsistencia(eu: Usuario, b: Record<string, unknown>) {
  const id = Number(b.id);
  return await sql.begin(async (tx) => {
    const [a] = await tx`select ${SEL_INC} from operacoes.ponto_inconsistencias where id = ${id} for update`;
    if (!a) throw new Erro(404, 'Inconsistência não encontrada');
    if (b.reabrir === true) {
      if (!pode(eu, 'ponto', 'gerir')) throw new Erro(403, 'Só a Gestão/RH reabre uma inconsistência');
      await tx`update operacoes.ponto_inconsistencias set situacao = 'pendente', atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id}`;
      await tx`insert into operacoes.ponto_inconsistencia_eventos (inconsistencia_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'reabrir', ${tx.json({ justificativa: a.justificativa })}, null)`;
      return { ok: true };
    }
    const just = b.justificativa ? String(b.justificativa).trim().slice(0, 400) || null : null;
    const apId = b.apontamento_id ? Number(b.apontamento_id) : null;
    if (!just && !apId) throw new Erro(400, 'Escreva a justificativa (ou ligue a um apontamento já lançado)');
    if (apId) {
      const [ap] = await tx`select id, pessoa, data::text as data from operacoes.ponto_apontamentos where id = ${apId}`;
      if (!ap) throw new Erro(400, 'Apontamento não encontrado');
      if (ap.pessoa !== a.pessoa) throw new Erro(400, 'O apontamento é de outro colaborador');
    }
    if (a.situacao === 'justificada' && a.justificado_por !== eu.login && !pode(eu, 'ponto', 'gerir')) throw new Erro(403, 'Já justificada por outra pessoa: peça para a Gestão/RH reabrir');
    await tx`update operacoes.ponto_inconsistencias set situacao = 'justificada', justificativa = ${just}, apontamento_id = ${apId},
      justificado_em = now(), justificado_por = ${eu.login}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id}`;
    await tx`insert into operacoes.ponto_inconsistencia_eventos (inconsistencia_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'justificar', null, ${tx.json({ justificativa: just, apontamento_id: apId })})`;
    return { ok: true };
  });
}
async function excluirInconsistencia(eu: Usuario, id: number) {
  const [a] = await sql`delete from operacoes.ponto_inconsistencias where id = ${id} returning ${SEL_INC}`;
  if (!a) throw new Erro(404, 'Inconsistência não encontrada');
  await sql`insert into operacoes.ponto_inconsistencia_eventos (inconsistencia_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'excluir', ${sql.json(a as never)}, null)`;
  return { ok: true };
}

// assinatura do motorista no romaneio (igual à do CROSS)
async function assinarRomaneio(eu: Usuario, b: Record<string, unknown>) {
  const id = Number(b.id), assinatura = typeof b.assinatura === 'string' ? b.assinatura : '';
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(assinatura) || assinatura.length > 400000) throw new Erro(400, 'Assinatura inválida');
  const [r] = await sql`select id, status, motorista, assinado_em from operacoes.full_romaneios where id = ${id}`;
  if (!r) throw new Erro(404, 'Romaneio não encontrado');
  if (r.status === 'cancelado') throw new Erro(400, 'Romaneio cancelado');
  if (!r.motorista) throw new Erro(400, 'Informe o motorista no romaneio antes de colher a assinatura');
  if (r.assinado_em && !pode(eu, 'full', 'gerir')) throw new Erro(403, 'Já assinado: só um líder colhe nova assinatura');
  await sql`update operacoes.full_romaneios set assinatura = ${assinatura}, assinado_em = now(), assinado_por = ${eu.login}, atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id}`;
  await sql`insert into operacoes.full_romaneio_eventos (romaneio_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'assinar', ${r.assinado_em ? sql.json({ reassinado: true }) : null}, ${sql.json({ motorista: r.motorista })})`;
  return { ok: true };
}

/* ---------- testes de perfil (Big Five e Motivadores) ---------- */
// Big Five: Mini-IPIP (Donnellan et al., 2006), 20 itens do IPIP (domínio público). Ordem 1 a 20; r = item invertido.
// E extroversão · A amabilidade · C conscienciosidade · N neuroticismo (no portal: inverso = estabilidade emocional) · O abertura
const BIG5_ITENS: { f: string; r: boolean }[] = [
  { f: 'E', r: false }, { f: 'A', r: false }, { f: 'C', r: false }, { f: 'N', r: false }, { f: 'O', r: false },
  { f: 'E', r: true },  { f: 'A', r: true },  { f: 'C', r: true },  { f: 'N', r: true },  { f: 'O', r: true },
  { f: 'E', r: false }, { f: 'A', r: false }, { f: 'C', r: false }, { f: 'N', r: false }, { f: 'O', r: true },
  { f: 'E', r: true },  { f: 'A', r: true },  { f: 'C', r: true },  { f: 'N', r: true },  { f: 'O', r: true },
];
// Motivadores: escolha forçada entre todos os pares (21) -> quantas vezes cada um venceu (0 a 6)
const MOTIVADORES = ['realizacao', 'reconhecimento', 'relacionamento', 'seguranca', 'crescimento', 'autonomia', 'financeiro'];
function pontuarAvaliacao(tipo: string, resp: unknown) {
  if (!Array.isArray(resp)) throw new Erro(400, 'Respostas inválidas');
  if (tipo === 'big5') {
    if (resp.length !== BIG5_ITENS.length) throw new Erro(400, 'Responda todas as frases');
    const soma: Record<string, number> = { E: 0, A: 0, C: 0, N: 0, O: 0 };
    const limpo = resp.map((v, i) => { const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 5) throw new Erro(400, `Frase ${i + 1}: resposta inválida`);
      const it = BIG5_ITENS[i]; soma[it.f] += it.r ? 6 - n : n; return n; });
    const resultado = Object.fromEntries(Object.entries(soma).map(([f, v]) => [f, Math.round((v - 4) / 16 * 100)]));
    return { respostas: limpo, resultado };
  }
  if (tipo === 'motivadores') {
    const vitorias: Record<string, number> = Object.fromEntries(MOTIVADORES.map((m) => [m, 0]));
    const vistos = new Set<string>();
    for (const r of resp as Record<string, unknown>[]) {
      const a = String(r?.a), b = String(r?.b), e = String(r?.escolha);
      if (!MOTIVADORES.includes(a) || !MOTIVADORES.includes(b) || a === b || (e !== a && e !== b)) throw new Erro(400, 'Respostas inválidas');
      const k = [a, b].sort().join('|'); if (vistos.has(k)) throw new Erro(400, 'Par repetido'); vistos.add(k);
      vitorias[e]++;
    }
    if (vistos.size !== MOTIVADORES.length * (MOTIVADORES.length - 1) / 2) throw new Erro(400, 'Responda todas as escolhas');
    const ordem = [...MOTIVADORES].sort((x, y) => vitorias[y] - vitorias[x]);
    return { respostas: resp, resultado: { ...vitorias, ordem } };
  }
  throw new Erro(400, 'Teste inválido');
}
async function minhasAvaliacoes(login: string) {
  return { avaliacoes: await sql`select distinct on (tipo) tipo, resultado, feito_em from operacoes.avaliacoes where login = ${login} order by tipo, feito_em desc` };
}
async function responderAvaliacao(eu: Usuario, b: Record<string, unknown>) {
  const tipo = String(b.tipo || '');
  const { respostas, resultado } = pontuarAvaliacao(tipo, b.respostas);
  const [n] = await sql`insert into operacoes.avaliacoes (login, tipo, respostas, resultado) values (${eu.login}, ${tipo}, ${sql.json(respostas as never)}, ${sql.json(resultado as never)}) returning id, feito_em`;
  return { ok: true, id: n.id, tipo, resultado, feito_em: n.feito_em };
}

/* ---------- abandono de pedidos (a "Planilha Abandono" do CROSS e do Full) ---------- */
const MOTIVOS_ABANDONO = ['Sem estoque', 'Material fora do local', 'Avaria / defeito', 'Divergência de numeração', 'Divergência de cor / modelo', 'Divergência WMS x físico', 'Outro (descrever)'];
const COLS_AB = ['data', 'origem', 'cnpj_id', 'canal_id', 'pedido', 'sku', 'cor', 'quantidade', 'operador', 'motivo', 'situacao', 'solucao', 'substituto', 'observacao'];
const SEL_AB = sql`id, data::text as data, origem, cnpj_id, canal_id, pedido, sku, cor, quantidade, operador, motivo, situacao, solucao, substituto, observacao,
  resolvido_em, criado_em, criado_por, atualizado_em, atualizado_por`;
async function listarAbandonos(ini: string, fim: string) {
  const abandonos = await sql`select ${SEL_AB} from operacoes.abandonos
    where data between ${ini}::date and ${fim}::date or situacao = 'pendente' order by data desc, id desc`;
  const canais = await sql`select id, nome, lojas, ativo from operacoes.cross_canais order by ordem, nome`;
  const lojas = await sql`select id, nome from operacoes.cnpjs where ativo order by (id <> 'DIGOS'), nome`;
  return { ini, fim, hoje: hojeBRT(), abandonos, canais, lojas, operadores: await responsaveis(), motivos: MOTIVOS_ABANDONO };
}
async function salvarAbandono(eu: Usuario, b: Record<string, unknown>) {
  const id = b.id ? Number(b.id) : null;
  const t = (v: unknown, max: number) => (v === null || v === undefined ? null : String(v).trim().replace(/\s+/g, ' ').toUpperCase().slice(0, max) || null);
  const novo: Record<string, unknown> = {
    data: String(b.data || hojeBRT()),
    origem: b.origem === 'full' ? 'full' : 'cross',
    cnpj_id: b.cnpj_id ? String(b.cnpj_id).toUpperCase() : null,
    canal_id: b.canal_id ? String(b.canal_id) : null,
    pedido: t(b.pedido, 60), sku: t(b.sku, 60), cor: t(b.cor, 40),
    quantidade: intOuNull(b.quantidade, 'Quantidade') ?? 1,
    operador: t(b.operador, 80), motivo: String(b.motivo || ''),
    situacao: ['pendente', 'resolvido', 'sem_solucao'].includes(String(b.situacao)) ? String(b.situacao) : 'pendente',
    solucao: t(b.solucao, 200), substituto: t(b.substituto, 60),
    observacao: b.observacao ? String(b.observacao).trim().slice(0, 500) || null : null,
  };
  if (!dataValida(novo.data as string)) throw new Erro(400, 'Data inválida');
  if (!novo.pedido) throw new Erro(400, 'Informe o pedido');
  if (!MOTIVOS_ABANDONO.includes(novo.motivo as string)) throw new Erro(400, 'Escolha o motivo');
  if ((novo.motivo as string).startsWith('Outro') && !novo.observacao) throw new Erro(400, 'Motivo "Outro": descreva na observação');
  if ((novo.quantidade as number) < 1) throw new Erro(400, 'Quantidade mínima: 1');
  if (novo.situacao === 'resolvido' && !novo.solucao && !novo.substituto) throw new Erro(400, 'Resolvido: informe a solução ou o SKU substituto');
  if (novo.cnpj_id) { const [l] = await sql`select id from operacoes.cnpjs where id = ${novo.cnpj_id as string}`; if (!l) throw new Erro(400, 'Loja inválida'); }
  if (novo.canal_id) {
    const [c] = await sql`select id, nome, lojas from operacoes.cross_canais where id = ${novo.canal_id as string}`;
    if (!c) throw new Erro(400, 'Marketplace inválido');
    if (novo.cnpj_id && !(c.lojas as string[]).includes(novo.cnpj_id as string)) throw new Erro(400, `${novo.cnpj_id} não vende em ${c.nome} (cadastro de marketplaces)`);
  }
  return await sql.begin(async (tx) => {
    if (!id) {
      const [n] = await tx`insert into operacoes.abandonos ${tx({ ...novo, resolvido_em: novo.situacao === 'pendente' ? null : new Date().toISOString(), criado_por: eu.login, atualizado_por: eu.login } as never,
        ...COLS_AB, 'resolvido_em', 'criado_por', 'atualizado_por')} returning id`;
      await tx`insert into operacoes.abandono_eventos (abandono_id, por, acao, antes, depois) values (${n.id}, ${eu.login}, 'criar', null, ${tx.json(novo as never)})`;
      return { ok: true, id: n.id };
    }
    const [a] = await tx`select ${SEL_AB} from operacoes.abandonos where id = ${id} for update`;
    if (!a) throw new Erro(404, 'Registro não encontrado');
    if (b.versao && new Date(String(b.versao)).getTime() !== new Date(a.atualizado_em).getTime())
      throw new Erro(409, `${String(a.atualizado_por).split('@')[0]} alterou este registro enquanto você editava. Feche e abra de novo.`);
    const d = diff(a, novo, COLS_AB);
    if (!d) return { ok: true, id, semMudanca: true };
    await tx`update operacoes.abandonos set ${tx(novo as never, ...COLS_AB)},
      resolvido_em = case when ${novo.situacao as string} = 'pendente' then null when situacao = 'pendente' then now() else resolvido_em end,
      atualizado_em = now(), atualizado_por = ${eu.login} where id = ${id}`;
    await tx`insert into operacoes.abandono_eventos (abandono_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'alterar', ${tx.json(d.antes as never)}, ${tx.json(d.depois as never)})`;
    return { ok: true, id };
  });
}
async function excluirAbandono(eu: Usuario, id: number) {
  const [a] = await sql`delete from operacoes.abandonos where id = ${id} returning ${SEL_AB}`;
  if (!a) throw new Erro(404, 'Registro não encontrado');
  await sql`insert into operacoes.abandono_eventos (abandono_id, por, acao, antes, depois) values (${id}, ${eu.login}, 'excluir', ${sql.json(a as never)}, null)`;
  return { ok: true };
}

/* ---------- marketplaces (tabela cross_canais) ---------- */
async function listarMarketplaces() {
  const marketplaces = await sql`
    select c.id, c.nome, c.lojas, c.ordem, c.ativo, c.campos, c.formas_api, c.atualizado_em, c.atualizado_por,
           (select count(*)::int from operacoes.cross_coletas x where x.canal_id = c.id) as n_coletas,
           (select max(x.data)::text from operacoes.cross_coletas x where x.canal_id = c.id) as ultima
    from operacoes.cross_canais c order by c.ativo desc, c.ordem, c.nome`;
  const lojas = await sql`select id, nome from operacoes.cnpjs where ativo order by (id <> 'DIGOS'), nome`;
  return { marketplaces, lojas, formas_api: [] };   // 17/12: as formas de entrega da API Weesu só serviam à Inteligência de Separação (saiu)
}
// excluir só quando nunca foi usado; com coletas, o caminho é desativar (o histórico precisa do nome)
async function excluirMarketplace(eu: Usuario, id: string) {
  const [m] = await sql`select id, nome, (select count(*)::int from operacoes.cross_coletas x where x.canal_id = c.id) as n from operacoes.cross_canais c where id = ${id}`;
  if (!m) throw new Erro(404, 'Marketplace não encontrado');
  if (m.n) throw new Erro(400, `${m.nome} já tem ${m.n} coleta(s) no histórico: desative em vez de excluir`);
  await sql`delete from operacoes.cross_canais where id = ${id}`;
  return { ok: true };
}
async function salvarMarketplace(eu: Usuario, b: Record<string, unknown>) {
  const nome = String(b.nome || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  if (!nome) throw new Erro(400, 'Informe o nome do marketplace');
  const validas = (await sql<{ id: string }[]>`select id from operacoes.cnpjs`).map((x) => x.id);
  const lojas = [...new Set((Array.isArray(b.lojas) ? b.lojas : []).map((x) => String(x).toUpperCase()))].filter((x) => validas.includes(x)).sort();
  if (!lojas.length) throw new Erro(400, 'Marque ao menos uma loja que vende neste marketplace');
  const ordem = intOuNull(b.ordem, 'Ordem') ?? 100, ativo = b.ativo !== false;
  const campos = (Array.isArray(b.campos) ? b.campos : []).map(String).filter((c) => CAMPOS_CROSS.includes(c));
  const [dup] = await sql`select id from operacoes.cross_canais where lower(nome) = lower(${nome}) and id is distinct from ${(b.id as string) || null}`;
  if (dup) throw new Erro(409, 'Já existe um marketplace com esse nome');
  // formas de entrega da API Weesu ligadas a este marketplace (cada forma só pode estar em um)
  const formas = [...new Set((Array.isArray(b.formas_api) ? b.formas_api : []).map((x) => String(x).trim().replace(/\s+/g, ' ').slice(0, 80)).filter(Boolean))];
  if (formas.length) {
    const [outro] = await sql`select nome, f from operacoes.cross_canais, unnest(formas_api) f where lower(f) = any(${formas.map((f) => f.toLowerCase())}) and id is distinct from ${(b.id as string) || null} limit 1`;
    if (outro) throw new Erro(409, `"${outro.f}" já está ligada a ${outro.nome}: tire de lá antes`);
  }
  if (b.id) {
    const [a] = await sql`update operacoes.cross_canais set nome = ${nome}, lojas = ${lojas}, ordem = ${ordem}, ativo = ${ativo}, campos = ${campos}, formas_api = ${formas},
      atualizado_em = now(), atualizado_por = ${eu.login} where id = ${String(b.id)} returning id`;
    if (!a) throw new Erro(404, 'Marketplace não encontrado');
    await religarFormasIS();
    return { ok: true, id: a.id };
  }
  // id a partir do nome: "Shopee Express" -> shopee_express
  let id = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'mkt';
  for (let i = 2; (await sql`select 1 from operacoes.cross_canais where id = ${id}`).length; i++) id = id.replace(/_\d+$/, '') + '_' + i;
  await sql`insert into operacoes.cross_canais (id, nome, lojas, ordem, ativo, campos, formas_api, atualizado_por) values (${id}, ${nome}, ${lojas}, ${ordem}, ${ativo}, ${campos}, ${formas}, ${eu.login})`;
  await religarFormasIS();
  return { ok: true, id };
}

/* ---------- fotos das coletas (CROSS, envio Full, romaneio Full) ---------- */
const FOTO_ALVOS: Record<string, { tela: string; tabela: string }> = {
  cross_coleta:  { tela: 'cross', tabela: 'cross_coletas' },
  full_envio:    { tela: 'full',  tabela: 'full_envios' },
  full_romaneio: { tela: 'full',  tabela: 'full_romaneios' },
};
const FOTO_TIPOS = ['comprovante', 'veiculo', 'lacre', 'carga', 'outra'];
const FOTO_BUCKET = 'operacoes-fotos', FOTO_MAX = 8 * 1024 * 1024, FOTO_MAX_POR_ALVO = 30;
const fotosStorage = () => (_storage ||= createClient(Deno.env.get('SUPABASE_URL')!, chaveSecreta(), { auth: { persistSession: false, autoRefreshToken: false } })).storage.from(FOTO_BUCKET);
async function eventoFoto(eu: Usuario, alvo: string, alvoId: number, acao: string, dados: unknown) {
  const d = sql.json(dados as never);
  if (alvo === 'cross_coleta') await sql`insert into operacoes.cross_eventos (coleta_id, por, acao, antes, depois) values (${alvoId}, ${eu.login}, ${acao}, null, ${d})`;
  else if (alvo === 'full_romaneio') await sql`insert into operacoes.full_romaneio_eventos (romaneio_id, por, acao, antes, depois) values (${alvoId}, ${eu.login}, ${acao}, null, ${d})`;
  else { const [e] = await sql`select pedido from operacoes.full_envios where id = ${alvoId}`; if (e) await auditarFull(eu, alvoId, e.pedido, acao, null, dados); }
}
async function enviarFoto(req: Request) {
  const form = await req.formData().catch(() => null);
  if (!form) throw new Erro(400, 'Envio inválido');
  const alvo = String(form.get('alvo') || ''), alvoId = Number(form.get('alvo_id')), arq = form.get('arquivo');
  const def = FOTO_ALVOS[alvo];
  if (!def || !alvoId) throw new Erro(400, 'Coleta inválida');
  const eu = await usuarioDaRequisicao(req, def.tela, 'editar');
  if (!(arq instanceof File)) throw new Erro(400, 'Escolha uma foto');
  if (arq.size > FOTO_MAX) throw new Erro(400, 'Foto maior que 8 MB');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(arq.type)) throw new Erro(400, 'Formato não aceito (use JPG, PNG ou WEBP)');
  const tipo = FOTO_TIPOS.includes(String(form.get('tipo'))) ? String(form.get('tipo')) : 'outra';
  const [existe] = await sql`select id from ${sql('operacoes.' + def.tabela)} where id = ${alvoId}`;
  if (!existe) throw new Erro(404, 'Coleta não encontrada (salve antes de anexar fotos)');
  const [{ n }] = await sql`select count(*)::int as n from operacoes.fotos where alvo = ${alvo} and alvo_id = ${alvoId}`;
  if (n >= FOTO_MAX_POR_ALVO) throw new Erro(400, `Máximo de ${FOTO_MAX_POR_ALVO} fotos por coleta`);
  const ext = arq.type === 'image/png' ? '.png' : arq.type === 'image/webp' ? '.webp' : '.jpg';
  const caminho = `${alvo}/${alvoId}/${crypto.randomUUID()}${ext}`;
  const { error } = await fotosStorage().upload(caminho, arq, { contentType: arq.type, upsert: false });
  if (error) throw new Erro(502, `Não foi possível guardar a foto: ${error.message}`);
  const legenda = String(form.get('legenda') || '').trim().slice(0, 160) || null;
  // dados do carimbo (vêm do celular; a hora oficial é a do servidor)
  const num = (k: string, min: number, max: number) => { const v = Number(form.get(k)); return form.get(k) !== null && String(form.get(k)) !== '' && Number.isFinite(v) && v >= min && v <= max ? v : null; };
  const origem = ['camera', 'galeria'].includes(String(form.get('origem'))) ? String(form.get('origem')) : null;
  const tiradaMs = Date.parse(String(form.get('tirada_em') || ''));
  const tiradaEm = Number.isFinite(tiradaMs) ? new Date(tiradaMs).toISOString() : null;
  const relogio = num('relogio', 0, 1e14);
  const desvio = relogio === null ? null : Math.max(-2e9, Math.min(2e9, Math.round((Date.now() - relogio) / 1000)));
  const lat = num('lat', -90, 90), lng = num('lng', -180, 180), prec = num('precisao', 0, 1e6);
  const [f] = await sql`insert into operacoes.fotos (alvo, alvo_id, tipo, legenda, caminho, tamanho, criado_por, origem, tirada_em, relogio_desvio_s, lat, lng, precisao_m)
    values (${alvo}, ${alvoId}, ${tipo}, ${legenda}, ${caminho}, ${arq.size}, ${eu.login}, ${origem}, ${tiradaEm}, ${desvio}, ${lat === null || lng === null ? null : lat}, ${lat === null || lng === null ? null : lng}, ${prec === null ? null : Math.round(prec)}) returning id`;
  await eventoFoto(eu, alvo, alvoId, 'foto.incluir', { tipo, legenda, origem, ...(desvio !== null && Math.abs(desvio) > 600 ? { relogio_desvio_s: desvio } : {}) });
  return { ok: true, id: f.id };
}
async function listarFotos(alvo: string, alvoId: number) {
  const fotos = await sql`select id, tipo, legenda, caminho, tamanho, criado_em, criado_por, origem, tirada_em, relogio_desvio_s, lat, lng, precisao_m from operacoes.fotos where alvo = ${alvo} and alvo_id = ${alvoId} order by criado_em`;
  if (!fotos.length) return { fotos: [] };
  const { data, error } = await fotosStorage().createSignedUrls(fotos.map((f) => f.caminho), 600);   // links valem 10 minutos
  if (error) throw new Erro(502, 'Não foi possível abrir as fotos');
  return { fotos: fotos.map((f, i) => ({ id: f.id, tipo: f.tipo, legenda: f.legenda, tamanho: f.tamanho, criado_em: f.criado_em, criado_por: f.criado_por,
    origem: f.origem, tirada_em: f.tirada_em, relogio_desvio_s: f.relogio_desvio_s, lat: f.lat, lng: f.lng, precisao_m: f.precisao_m, url: data?.[i]?.signedUrl || null })) };
}
async function excluirFoto(req: Request) {
  const { id } = await req.json().catch(() => ({}));
  const [f] = await sql`select id, alvo, alvo_id, tipo, legenda, caminho, criado_por, criado_em from operacoes.fotos where id = ${Number(id)}`;
  if (!f) throw new Erro(404, 'Foto não encontrada');
  const eu = await usuarioDaRequisicao(req, FOTO_ALVOS[f.alvo].tela, 'editar');
  const propria = f.criado_por === eu.login && Date.now() - new Date(f.criado_em).getTime() < 24 * 3600e3;
  if (!propria && !pode(eu, FOTO_ALVOS[f.alvo].tela, 'gerir')) throw new Erro(403, 'Só quem enviou (no mesmo dia) ou um líder pode excluir a foto');
  await fotosStorage().remove([f.caminho]);
  await sql`delete from operacoes.fotos where id = ${f.id}`;
  await eventoFoto(eu, f.alvo, Number(f.alvo_id), 'foto.excluir', { tipo: f.tipo, legenda: f.legenda });
  return { ok: true };
}
async function apagarFotos(alvo: string, alvoId: number) {
  const fs = await sql`delete from operacoes.fotos where alvo = ${alvo} and alvo_id = ${alvoId} returning caminho`;
  if (fs.length) await fotosStorage().remove(fs.map((f) => f.caminho)).catch(() => null);
}

/* ---------- one-on-one ---------- */
const OO_TABELAS: Record<string, { tabela: string; cols: string[]; nivel: string }> = {
  pessoa:   { tabela: 'oo_pessoas',         cols: ['nome', 'funcao', 'area_id', 'setor_id', 'ativo', 'nascimento', 'admissao', 'mora_em', 'notas_pessoais'], nivel: 'editar' },
  rodada:   { tabela: 'oo_rodadas',         cols: ['nome', 'inicio', 'ativa'],                                          nivel: 'gerir' },
  area:     { tabela: 'oo_areas',           cols: ['nome', 'ativo'],                                                    nivel: 'gerir' },
  setor:    { tabela: 'oo_setores',         cols: ['area_id', 'nome', 'ativo'],                                         nivel: 'gerir' },
  conversa: { tabela: 'oo_conversas',       cols: ['rodada_id', 'pessoa_id', 'recebido_em', 'conversa_em', 'pdi_em', 'fechar', 'notas'], nivel: 'editar' },
  ponto:    { tabela: 'oo_pontos',          cols: ['conversa_id', 'bloco', 'faixa', 'texto', 'tema', 'acao_rapida'],     nivel: 'editar' },
  meta:     { tabela: 'oo_metas',           cols: ['conversa_id', 'meta', 'tipo', 'acoes', 'prazo', 'status'],           nivel: 'editar' },
  acomp:    { tabela: 'oo_acompanhamentos', cols: ['conversa_id', 'data', 'resumo', 'proximo'],                          nivel: 'editar' },
  arquivo:  { tabela: 'oo_arquivos',        cols: ['descricao'],                                                        nivel: 'editar' },
};
const OO_DATAS = ['inicio', 'recebido_em', 'conversa_em', 'pdi_em', 'prazo', 'data', 'proximo', 'nascimento', 'admissao'];
const OO_TXT_MAX: Record<string, number> = { nome: 80, funcao: 60, notas: 4000, texto: 600, tema: 60, meta: 300, acoes: 1000, resumo: 2000, mora_em: 120, notas_pessoais: 4000, descricao: 160 };
const OO_REF_OBRIG = ['rodada_id', 'pessoa_id', 'conversa_id'], OO_REF_OPC = ['area_id', 'setor_id'];
const OO_BUCKET = 'oo-arquivos', OO_MAX_ARQ = 10 * 1024 * 1024;
const OO_TIPOS_ARQ = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
const nivelOO = (u: Usuario) => u.permissoes.oo || 'nenhum';
let _storage: ReturnType<typeof createClient> | null = null;
const storage = () => (_storage ||= createClient(Deno.env.get('SUPABASE_URL')!, chaveSecreta(), { auth: { persistSession: false, autoRefreshToken: false } })).storage.from(OO_BUCKET);

function limparOO(tipo: string, b: Record<string, unknown>) {
  const def = OO_TABELAS[tipo];
  const o: Record<string, unknown> = {};
  for (const c of def.cols) {
    if (!(c in b)) continue;
    let v = b[c];
    if (OO_DATAS.includes(c)) { v = v ? String(v) : null; if (v && !dataValida(v as string)) throw new Erro(400, `Data inválida: ${c}`); }
    else if (['ativo', 'ativa', 'acao_rapida'].includes(c)) v = v === true;
    else if (OO_REF_OBRIG.includes(c) || (OO_REF_OPC.includes(c) && !(tipo === 'pessoa' && !v))) { v = Number(v); if (!Number.isInteger(v) || (v as number) <= 0) throw new Erro(400, `Referência inválida: ${c}`); }
    else if (OO_REF_OPC.includes(c)) v = null;
    else if (c === 'fechar') { const f = (v || {}) as Record<string, unknown>; v = Object.fromEntries(['mudanca', 'desenvolver', 'feedback'].map((k) => [k, String(f[k] || '').slice(0, 2000)])); }
    else { v = v === null || v === undefined ? null : String(v).trim().slice(0, OO_TXT_MAX[c] || 300) || null; }
    o[c] = v;
  }
  if (['pessoa', 'area', 'setor'].includes(tipo) && 'nome' in o && !o.nome) throw new Erro(400, 'Informe o nome');
  if (tipo === 'rodada' && (('nome' in o && !o.nome) || ('inicio' in o && !o.inicio))) throw new Erro(400, 'Informe nome e início da rodada');
  if (tipo === 'ponto') {
    if ('texto' in o && !o.texto) throw new Erro(400, 'Escreva o ponto');
    if ('bloco' in o && !['lideranca', 'empresa', 'eu', 'visao_lider'].includes(String(o.bloco))) throw new Erro(400, 'Bloco inválido');
    if ('faixa' in o && !['parar', 'comecar', 'continuar'].includes(String(o.faixa))) throw new Erro(400, 'Faixa inválida');
  }
  if (tipo === 'meta') {
    if ('meta' in o && !o.meta) throw new Erro(400, 'Descreva a meta');
    if ('tipo' in o && !['comportamento', 'capacitacao', 'resultado'].includes(String(o.tipo))) throw new Erro(400, 'Tipo de meta inválido');
    if ('status' in o && !['nao_iniciada', 'em_andamento', 'concluida', 'cancelada'].includes(String(o.status))) throw new Erro(400, 'Situação inválida');
  }
  if (tipo === 'acomp' && 'data' in o && !o.data) throw new Erro(400, 'Informe a data do acompanhamento');
  return o;
}

async function salvarOO(eu: Usuario, b: Record<string, unknown>) {
  const tipo = String(b.registro || ''), def = OO_TABELAS[tipo];
  if (!def) throw new Erro(400, 'Tipo inválido');
  if (!pode(eu, 'oo', def.nivel)) throw new Erro(403, def.nivel === 'gerir' ? 'Só quem gerencia o One-on-One pode alterar rodadas, áreas e setores' : 'Seu acesso ao One-on-One é só de leitura');
  const id = b.id ? Number(b.id) : null;
  if (tipo === 'arquivo' && !id) throw new Erro(400, 'Envie o arquivo pela rota de upload');
  const o = limparOO(tipo, b);
  // setor tem que ser da área escolhida (se vier só o setor, a área vem junto)
  if (tipo === 'pessoa' && o.setor_id) {
    const [s] = await sql`select area_id from operacoes.oo_setores where id = ${o.setor_id as number}`;
    if (!s) throw new Erro(400, 'Setor não encontrado');
    if ('area_id' in o && o.area_id && Number(o.area_id) !== Number(s.area_id)) throw new Erro(400, 'Esse setor não pertence à área escolhida');
    o.area_id = Number(s.area_id);
  }
  // nome repetido: avisa com clareza (e se a pessoa está inativa, diz como reativar)
  if (['pessoa', 'area', 'rodada'].includes(tipo) && o.nome) {
    const [dup] = await sql`select id, nome, ${tipo === 'rodada' ? sql`true` : sql`ativo`} as ativo from ${sql(`operacoes.${def.tabela}`)}
      where lower(nome) = lower(${o.nome as string}) and id is distinct from ${id}::bigint`;
    if (dup) throw new Erro(409, dup.ativo ? `Já existe "${dup.nome}" cadastrado.`
      : `"${dup.nome}" já está cadastrado, mas está INATIVO. Abra "Pessoas inativas" no fim da lista e reative em vez de cadastrar de novo (assim o histórico continua junto).`);
  }
  const quemCol = ['pessoa', 'ponto', 'acomp'].includes(tipo) ? 'criado_por' : (['rodada', 'area', 'setor'].includes(tipo) ? null : 'atualizado_por');
  return await sql.begin(async (tx) => {
    if (tipo === 'conversa' && !id) {
      // uma por pessoa e rodada: se já existe, atualiza
      const [ex] = await tx`select id from operacoes.oo_conversas where rodada_id = ${o.rodada_id as number} and pessoa_id = ${o.pessoa_id as number}`;
      if (ex) return await atualizarOO(tx, eu, tipo, def, Number(ex.id), o);
    }
    if (!id) {
      const linha = paraBanco(tx, quemCol ? { ...o, [quemCol]: eu.login } : o);
      const cols = Object.keys(linha);
      const [n] = await tx`insert into ${tx(`operacoes.${def.tabela}`)} ${tx(linha as never, ...cols)} returning id`;
      await tx`insert into operacoes.oo_eventos (por, tabela, registro, acao, antes, depois) values (${eu.login}, ${def.tabela}, ${n.id}, 'criar', null, ${tx.json(o as never)})`;
      return { ok: true, id: n.id };
    }
    return await atualizarOO(tx, eu, tipo, def, id, o);
  });
}
// jsonb precisa ir marcado como json para o banco
const paraBanco = (tx: any, o: Record<string, unknown>) => ('fechar' in o ? { ...o, fechar: tx.json(o.fechar) } : o);
async function atualizarOO(tx: any, eu: Usuario, tipo: string, def: { tabela: string }, id: number, o: Record<string, unknown>) {
  const t = tx(`operacoes.${def.tabela}`);
  const [antes] = await tx`select * from ${t} where id = ${id} for update`;
  if (!antes) throw new Erro(404, 'Registro não encontrado');
  const cols = Object.keys(o).filter((c) => !OO_REF_OBRIG.includes(c));
  if (!cols.length) return { ok: true, id };
  const extra = ['conversa', 'meta', 'pessoa'].includes(tipo) ? tx`, atualizado_em = now(), atualizado_por = ${eu.login}` : tx``;
  await tx`update ${t} set ${tx(paraBanco(tx, o) as never, ...cols)} ${extra} where id = ${id}`;
  await tx`insert into operacoes.oo_eventos (por, tabela, registro, acao, antes, depois) values (${eu.login}, ${def.tabela}, ${id}, 'alterar', ${tx.json(antes as never)}, ${tx.json(o as never)})`;
  return { ok: true, id };
}
async function excluirOO(eu: Usuario, b: Record<string, unknown>) {
  const tipo = String(b.registro || ''), def = OO_TABELAS[tipo];
  if (!def || !['ponto', 'meta', 'acomp', 'arquivo'].includes(tipo)) throw new Erro(400, 'Só pontos, metas, acompanhamentos e arquivos podem ser excluídos');
  if (!pode(eu, 'oo', 'editar')) throw new Erro(403, 'Seu acesso ao One-on-One é só de leitura');
  const [antes] = await sql`delete from ${sql(`operacoes.${def.tabela}`)} where id = ${Number(b.id)} returning *`;
  if (!antes) throw new Erro(404, 'Registro não encontrado');
  if (tipo === 'arquivo') { const { error } = await storage().remove([antes.caminho]); if (error) console.error('storage.remove', error); }
  await sql`insert into operacoes.oo_eventos (por, tabela, registro, acao, antes, depois) values (${eu.login}, ${def.tabela}, ${Number(b.id)}, 'excluir', ${sql.json(antes as never)}, null)`;
  return { ok: true };
}

// ---- arquivos da ficha (bucket privado; o portal só recebe link temporário)
async function enviarArquivoOO(eu: Usuario, req: Request) {
  if (!pode(eu, 'oo', 'editar')) throw new Erro(403, 'Seu acesso ao One-on-One é só de leitura');
  const form = await req.formData().catch(() => null);
  if (!form) throw new Erro(400, 'Envio inválido');
  const pessoa = Number(form.get('pessoa_id')), arq = form.get('arquivo');
  if (!(arq instanceof File)) throw new Erro(400, 'Escolha um arquivo');
  if (arq.size > OO_MAX_ARQ) throw new Erro(400, 'Arquivo maior que 10 MB');
  if (!OO_TIPOS_ARQ.includes(arq.type)) throw new Erro(400, 'Formato não aceito (use PDF, imagem, Word ou Excel)');
  const [p] = await sql`select id from operacoes.oo_pessoas where id = ${pessoa}`;
  if (!p) throw new Erro(404, 'Pessoa não encontrada');
  const ext = (arq.name.match(/\.[A-Za-z0-9]{1,5}$/)?.[0] || '').toLowerCase();
  const caminho = `pessoa-${pessoa}/${crypto.randomUUID()}${ext}`;   // nome aleatório: o nome real fica só no banco
  const { error } = await storage().upload(caminho, arq, { contentType: arq.type, upsert: false });
  if (error) throw new Erro(502, `Não foi possível guardar o arquivo: ${error.message}`);
  const descricao = String(form.get('descricao') || '').trim().slice(0, 160) || null;
  const [n] = await sql`insert into operacoes.oo_arquivos (pessoa_id, nome, descricao, tipo, tamanho, caminho, enviado_por)
    values (${pessoa}, ${arq.name.slice(0, 200)}, ${descricao}, ${arq.type}, ${arq.size}, ${caminho}, ${eu.login}) returning id`;
  await sql`insert into operacoes.oo_eventos (por, tabela, registro, acao, antes, depois) values (${eu.login}, 'oo_arquivos', ${n.id}, 'enviar', null, ${sql.json({ pessoa_id: pessoa, nome: arq.name, descricao })})`;
  return { ok: true, id: n.id };
}
async function linkArquivoOO(eu: Usuario, id: number) {
  const [a] = await sql`select id, nome, caminho from operacoes.oo_arquivos where id = ${id}`;
  if (!a) throw new Erro(404, 'Arquivo não encontrado');
  const { data, error } = await storage().createSignedUrl(a.caminho, 60);
  if (error || !data?.signedUrl) throw new Erro(502, 'Não foi possível abrir o arquivo');
  await sql`insert into operacoes.oo_eventos (por, tabela, registro, acao, antes, depois) values (${eu.login}, 'oo_arquivos', ${id}, 'abrir', null, null)`;
  return { url: data.signedUrl, nome: a.nome };
}

const OO_CONV_COLS = sql`c.id, c.rodada_id, c.pessoa_id, c.recebido_em::text as recebido_em, c.conversa_em::text as conversa_em, c.pdi_em::text as pdi_em, c.fechar, c.notas, c.atualizado_em, c.atualizado_por`;
async function painelOO(eu: Usuario, rodada: number | null) {
  const completo = pode(eu, 'oo', 'ver');   // "resumo" não recebe dados pessoais
  const rodadas = await sql`select id, nome, inicio::text as inicio, ativa from operacoes.oo_rodadas order by inicio desc, id desc`;
  const rid = rodada || Number(rodadas.find((r) => r.ativa)?.id || rodadas[0]?.id || 0);
  const areas = await sql`select id, nome, ativo from operacoes.oo_areas order by nome`;
  const setores = await sql`select id, area_id, nome, ativo from operacoes.oo_setores order by nome`;
  const pessoas = completo
    ? await sql`select id, nome, funcao, area_id, setor_id, ativo, nascimento::text as nascimento, admissao::text as admissao, mora_em, notas_pessoais, foto_mini, usuario_login,
                (select count(*)::int from operacoes.oo_arquivos a where a.pessoa_id = p.id) as n_arquivos
                from operacoes.oo_pessoas p order by ativo desc, nome`
    : await sql`select id, nome, funcao, area_id, setor_id, ativo, foto_mini from operacoes.oo_pessoas order by ativo desc, nome`;
  const usuarios = completo ? await sql`select login, nome from operacoes.usuarios_portal where ativo order by nome` : [];
  // testes de perfil (último de cada tipo) de quem está ligado a um usuário do portal
  if (completo) {
    const avs = await sql`select distinct on (login, tipo) login, tipo, resultado, feito_em from operacoes.avaliacoes order by login, tipo, feito_em desc`;
    for (const p of pessoas as Record<string, unknown>[]) {
      const m = avs.filter((a) => a.login === p.usuario_login);
      p.avaliacoes = Object.fromEntries(m.map((a) => [a.tipo, { ...(a.resultado as object), feito_em: a.feito_em }]));
    }
  }
  const conversas = rid ? await sql`
    select ${completo ? OO_CONV_COLS : sql`c.id, c.rodada_id, c.pessoa_id, c.recebido_em::text as recebido_em, c.conversa_em::text as conversa_em, c.pdi_em::text as pdi_em`},
      (select count(*)::int from operacoes.oo_pontos p where p.conversa_id = c.id and p.bloco <> 'visao_lider') as n_pontos,
      (select count(*)::int from operacoes.oo_pontos p where p.conversa_id = c.id and p.bloco = 'visao_lider') as n_visao,
      (select count(*)::int from operacoes.oo_metas m where m.conversa_id = c.id and m.status <> 'cancelada') as n_metas,
      (select count(*)::int from operacoes.oo_metas m where m.conversa_id = c.id and m.status = 'concluida') as n_metas_ok,
      (select min(m.prazo)::text from operacoes.oo_metas m where m.conversa_id = c.id and m.status in ('nao_iniciada', 'em_andamento')) as prazo_proximo,
      (select count(*)::int from operacoes.oo_acompanhamentos a where a.conversa_id = c.id) as n_acomp,
      (select max(a.data)::text from operacoes.oo_acompanhamentos a where a.conversa_id = c.id) as ultimo_acomp,
      (select a.proximo::text from operacoes.oo_acompanhamentos a where a.conversa_id = c.id order by a.data desc, a.id desc limit 1) as proximo_acomp
    from operacoes.oo_conversas c where c.rodada_id = ${rid}` : [];
  return { rodada: rid, rodadas, areas, setores, pessoas, conversas, usuarios, nivel: nivelOO(eu), hoje: hojeBRT() };
}
async function conversaOO(rodada: number, pessoa: number) {
  const [pf] = await sql`select foto from operacoes.oo_pessoas where id = ${pessoa}`;
  const foto = pf?.foto || null;
  const arquivos = await sql`select id, nome, descricao, tipo, tamanho, enviado_em, enviado_por from operacoes.oo_arquivos where pessoa_id = ${pessoa} order by enviado_em desc`;
  const [c] = await sql`select ${OO_CONV_COLS} from operacoes.oo_conversas c where c.rodada_id = ${rodada} and c.pessoa_id = ${pessoa}`;
  if (!c) return { conversa: null, pontos: [], metas: [], acomps: [], arquivos, foto };
  const pontos = await sql`select id, bloco, faixa, texto, tema, acao_rapida from operacoes.oo_pontos where conversa_id = ${c.id} order by id`;
  const metas = await sql`select id, meta, tipo, acoes, prazo::text as prazo, status, atualizado_em from operacoes.oo_metas where conversa_id = ${c.id} order by prazo nulls last, id`;
  const acomps = await sql`select id, data::text as data, resumo, proximo::text as proximo from operacoes.oo_acompanhamentos where conversa_id = ${c.id} order by data desc, id desc`;
  return { conversa: c, pontos, metas, acomps, arquivos, foto };
}
// prontuário: tudo de uma pessoa (ficha, todas as rodadas, testes de perfil e lista de anexos); fica registrado quem gerou
async function prontuarioOO(eu: Usuario, pessoa: number) {
  const [p] = await sql`select p.id, p.nome, p.funcao, p.ativo, p.nascimento::text as nascimento, p.admissao::text as admissao, p.mora_em, p.notas_pessoais, p.foto, p.usuario_login,
      a.nome as area, s.nome as setor
    from operacoes.oo_pessoas p left join operacoes.oo_areas a on a.id = p.area_id left join operacoes.oo_setores s on s.id = p.setor_id where p.id = ${pessoa}`;
  if (!p) throw new Erro(404, 'Pessoa não encontrada');
  const conversas = await sql`select ${OO_CONV_COLS}, r.nome as rodada_nome, r.inicio::text as rodada_inicio
    from operacoes.oo_conversas c join operacoes.oo_rodadas r on r.id = c.rodada_id where c.pessoa_id = ${pessoa} order by r.inicio desc, r.id desc`;
  const ids = conversas.map((c) => c.id);
  const pontos = ids.length ? await sql`select id, conversa_id, bloco, faixa, texto, tema, acao_rapida from operacoes.oo_pontos where conversa_id = any(${ids}::bigint[]) order by id` : [];
  const metas = ids.length ? await sql`select id, conversa_id, meta, tipo, acoes, prazo::text as prazo, status from operacoes.oo_metas where conversa_id = any(${ids}::bigint[]) order by prazo nulls last, id` : [];
  const acomps = ids.length ? await sql`select id, conversa_id, data::text as data, resumo, proximo::text as proximo from operacoes.oo_acompanhamentos where conversa_id = any(${ids}::bigint[]) order by data, id` : [];
  const arquivos = await sql`select id, nome, descricao, tipo, tamanho, enviado_em, enviado_por from operacoes.oo_arquivos where pessoa_id = ${pessoa} order by enviado_em desc`;
  const avaliacoes = p.usuario_login ? await sql`select distinct on (tipo) tipo, resultado, feito_em from operacoes.avaliacoes where login = ${p.usuario_login} order by tipo, feito_em desc` : [];
  await sql`insert into operacoes.oo_eventos (por, tabela, registro, acao, antes, depois) values (${eu.login}, 'oo_pessoas', ${pessoa}, 'prontuario', null, null)`;
  return { pessoa: p, conversas: conversas.map((c) => ({ ...c, pontos: pontos.filter((x) => x.conversa_id === c.id), metas: metas.filter((x) => x.conversa_id === c.id), acomps: acomps.filter((x) => x.conversa_id === c.id) })),
    arquivos, avaliacoes: Object.fromEntries(avaliacoes.map((a) => [a.tipo, { ...(a.resultado as object), feito_em: a.feito_em }])), gerado_por: eu.nome, gerado_em: new Date().toISOString() };
}
async function compiladoOO(eu: Usuario, rodada: number) {
  const pontos = await sql`
    select p.id, p.bloco, p.faixa, p.texto, p.tema, p.acao_rapida, pe.id as pessoa_id, pe.nome, pe.funcao
    from operacoes.oo_pontos p join operacoes.oo_conversas c on c.id = p.conversa_id join operacoes.oo_pessoas pe on pe.id = c.pessoa_id
    where c.rodada_id = ${rodada} order by p.bloco, p.faixa, coalesce(p.tema, 'zzz'), p.id`;
  const temas = await sql`select distinct tema from operacoes.oo_pontos where tema is not null order by 1`;
  if (!pode(eu, 'oo', 'ver')) {
    // resumo: sem nomes, e o vínculo com a pessoa vira um número embaralhado (só serve para contar quantas pessoas falaram de um tema)
    const mapa = new Map<string, number>();
    return { anonimo: true, temas: temas.map((x) => x.tema), pontos: pontos.filter((p) => p.bloco !== 'visao_lider').map((p) => {
      if (!mapa.has(String(p.pessoa_id))) mapa.set(String(p.pessoa_id), mapa.size + 1);
      return { id: p.id, bloco: p.bloco, faixa: p.faixa, texto: p.texto, tema: p.tema, acao_rapida: p.acao_rapida, pessoa_id: mapa.get(String(p.pessoa_id)), nome: null, funcao: null };
    }) };
  }
  return { pontos, temas: temas.map((x) => x.tema) };
}

/* ---------- rotas ---------- */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = new URL(req.url);
  const rota = url.pathname.replace(/^.*\/operacoes-api/, '') || '/';

  try {
    if (rota === '/login' && req.method === 'POST') {
      const { login, senha } = await req.json().catch(() => ({}));
      if (!login || !senha) throw new Erro(400, 'Informe usuário e senha');
      const email = normalizaLogin(login);
      const { data, error } = await auth.auth.signInWithPassword({ email, password: String(senha) });
      if (error || !data.session) throw new Erro(401, 'Usuário ou senha inválidos');
      const u = await perfilDe(email);
      if (!u) throw new Erro(403, 'Usuário sem acesso ao portal. Fale com a Gerência de Operações.');
      return json(sessao(data.session, u));
    }

    if (rota === '/refresh' && req.method === 'POST') {
      const { refresh_token } = await req.json().catch(() => ({}));
      if (!refresh_token) throw new Erro(400, 'refresh_token ausente');
      const { data, error } = await auth.auth.refreshSession({ refresh_token });
      if (error || !data.session || !data.user?.email) throw new Erro(401, 'Sessão expirada');
      const u = await perfilDe(data.user.email);
      if (!u) throw new Erro(403, 'Usuário sem acesso ao portal');
      return json(sessao(data.session, u));
    }

    if (rota === '/me') {
      const u = await usuarioDaRequisicao(req);
      const [f] = await sql`select foto, foto_mini from operacoes.usuarios_portal where login = ${u.login}`;
      return json({ usuario: { ...u, foto: f?.foto || null, foto_mini: f?.foto_mini || null }, telas: telasPublicas(), hoje: hojeBRT() });
    }

    if (rota === '/cnpjs') {
      await usuarioDaRequisicao(req);
      const cs = await sql`select id, nome, ativo from operacoes.cnpjs order by (id <> 'DIGOS'), nome`;
      return json({ hoje: hojeBRT(), cnpjs: cs.map((c) => ({ id: c.id, nome: c.nome, ativo: c.ativo })) });
    }

    // /produtividade e /produtividade/coletar saíram em 16/11/2026 (tela Produtividade aposentada; a perf_dia ainda alimenta outras telas até a migração)

    if (rota === '/pessoas' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'pessoas', 'ver');
      return json(await listarPessoas());
    }

    if (rota === '/pessoas/perfil' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'pessoas', 'editar');
      return json(await salvarPerfil(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/pessoas/perfil/excluir' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'pessoas', 'editar');
      return json(await excluirPerfil(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/mkt' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'mkt', 'ver');
      return json(await listarMkt(Math.min(365, Math.max(1, Number(url.searchParams.get('dias')) || 30)), url.searchParams.get('de'), url.searchParams.get('ate')));
    }
    if (rota === '/mkt/detalhe' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'mkt', 'ver');
      return json(await detalheMkt(Number(url.searchParams.get('id'))));
    }
    if (rota === '/mkt/estoque' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'mkt', 'ver');
      // itens=LOJA~SKU~COR~NUM, separados por vírgula
      const pares = String(url.searchParams.get('itens') || '').split(',').slice(0, 60).map((x) => { const [cnpj_id, produto, cor, tamanho] = x.split('~'); return { cnpj_id, produto, cor, tamanho }; })
        .filter((p) => ['DIGOS', 'CACAL', 'DROSA'].includes(p.cnpj_id) && p.produto);
      return json(await enderecosMkt(pares));
    }
    if (rota === '/mkt/busca' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'mkt', 'ver');
      return json(await buscaMkt(url.searchParams.get('loja'), url.searchParams.get('q')));
    }
    if (rota === '/mkt/solicitacao' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'mkt', 'editar');
      return json(await salvarMkt(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/mkt/acao' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'mkt', 'editar');
      return json(await acaoMkt(eu, await req.json().catch(() => ({}))));
    }

    if (rota === '/pessoas/usuario' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'pessoas', 'editar');
      return json(await salvarUsuario(eu, await req.json().catch(() => ({}))));
    }

    if (rota === '/pessoas/colaborador' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'pessoas', 'editar');
      return json(await salvarColaborador(eu, await req.json().catch(() => ({}))));
    }

    if (rota === '/full' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'full', 'ver');
      const ini = url.searchParams.get('ini'), fim = url.searchParams.get('fim');
      if (ini || fim) {
        if (!dataValida(ini) || !dataValida(fim) || difDias(ini!, fim!) < 0) throw new Erro(400, 'Período inválido');
        if (difDias(ini!, fim!) > MAX_DIAS) throw new Erro(400, `Período máximo de ${MAX_DIAS} dias`);
        return json(await listarFull(ini, fim));
      }
      return json(await listarFull(null, null));
    }
    if (rota === '/full/eventos' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'full', 'ver');
      const id = Number(url.searchParams.get('id'));
      return json({ eventos: await sql`select em, por, acao, antes, depois from operacoes.full_eventos where envio_id = ${id} order by em desc limit 100` });
    }
    if (rota === '/full/planos' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'full_plan', 'ver');
      const ini = url.searchParams.get('ini'), fim = url.searchParams.get('fim');
      if ((ini || fim) && (!dataValida(ini || '') || !dataValida(fim || '') || difDias(ini!, fim!) < 0 || difDias(ini!, fim!) > MAX_DIAS)) throw new Erro(400, 'Período inválido');
      return json(await listarPlanos(ini, fim));
    }
    if (rota === '/full/plano' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'full_plan', 'ver');
      return json(await abrirPlano(Number(url.searchParams.get('id'))));
    }
    if (rota === '/full/detalhado' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'full', 'ver');
      const ini = url.searchParams.get('ini'), fim = url.searchParams.get('fim');
      if (!dataValida(ini) || !dataValida(fim) || difDias(ini!, fim!) < 0) throw new Erro(400, 'Período inválido');
      if (difDias(ini!, fim!) > 186) throw new Erro(400, 'Período máximo de 6 meses');
      return json(await detalhadoFull(ini!, fim!, url.searchParams.get('loja')));
    }
    if (rota === '/full/plano/estoque' && req.method === 'POST') {
      await usuarioDaRequisicao(req, 'full_plan', 'ver');
      return json(await estoquePlanoFull(await req.json().catch(() => ({}))));
    }
    if (rota === '/full/catalogo' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'full_plan', 'ver');
      return json(await catalogoFull());
    }
    if (rota === '/full/plano/salvar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full_plan', 'editar');
      return json(await salvarPlano(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/full/plano/acao' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full_plan', 'editar');
      return json(await acaoPlano(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/full/plano/itens' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'full', 'ver');
      return json(await itensDoEnvio(Number(url.searchParams.get('envio_id'))));
    }
    if (rota === '/full/config' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full', 'gerir');
      const b = await req.json().catch(() => ({}));
      const f = Number(String(b.m3_por_par ?? '').replace(',', '.'));
      if (!Number.isFinite(f) || f <= 0 || f > 1) throw new Erro(400, 'm³ por par inválido (ex.: 0,007)');
      const [antes] = await sql`select valor from operacoes.config where chave = 'full_m3_por_par'`;
      await sql`insert into operacoes.config (chave, valor, atualizado_em, atualizado_por) values ('full_m3_por_par', ${sql.json(f as never)}, now(), ${eu.login})
        on conflict (chave) do update set valor = excluded.valor, atualizado_em = now(), atualizado_por = excluded.atualizado_por`;
      await sql`insert into operacoes.config_eventos (chave, por, antes, depois) values ('full_m3_por_par', ${eu.login}, ${antes ? sql.json(antes.valor as never) : null}, ${sql.json(f as never)})`;
      return json({ ok: true, m3_por_par: f });
    }
    if (rota === '/full/janela_padrao' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full', 'gerir');
      const b = await req.json().catch(() => ({}));
      const hm = (v: unknown) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || '')) ? String(v) : null;
      const v = { ini: hm(b.ini), fim: hm(b.fim), tolerancia_min: Number(b.tolerancia_min ?? 15), dias: [...new Set((Array.isArray(b.dias) ? b.dias : []).map(Number))].filter((d) => d >= 1 && d <= 7).sort() };
      if (!v.ini || !v.fim || v.fim < v.ini) throw new Erro(400, 'Janela inválida (use HH:MM, com o fim depois do início)');
      if (!Number.isInteger(v.tolerancia_min) || v.tolerancia_min < 0 || v.tolerancia_min > 240) throw new Erro(400, 'Tolerância inválida (0 a 240 min)');
      if (!v.dias.length) throw new Erro(400, 'Marque ao menos um dia');
      const [antes] = await sql`select valor from operacoes.config where chave = 'full_janela_padrao'`;
      await sql`insert into operacoes.config (chave, valor, atualizado_em, atualizado_por) values ('full_janela_padrao', ${sql.json(v as never)}, now(), ${eu.login})
        on conflict (chave) do update set valor = excluded.valor, atualizado_em = now(), atualizado_por = excluded.atualizado_por`;
      await sql`insert into operacoes.config_eventos (chave, por, antes, depois) values ('full_janela_padrao', ${eu.login}, ${antes ? sql.json(antes.valor as never) : null}, ${sql.json(v as never)})`;
      return json({ ok: true, janela_padrao: v });
    }
    if (rota === '/full/envio' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full', 'editar');
      return json(await salvarEnvio(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/full/envio/excluir' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full', 'gerir');
      const { id } = await req.json().catch(() => ({}));
      return json(await excluirEnvio(eu, Number(id)));
    }
    if (rota === '/full/coleta' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full', 'editar');
      return json(await salvarColeta(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/full/coleta/excluir' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full', 'editar');
      const { id } = await req.json().catch(() => ({}));
      return json(await excluirColeta(eu, Number(id)));
    }

    if (rota === '/comercial' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'full_comercial', 'ver');
      const de = url.searchParams.get('de') || hojeBRT().slice(0, 7), ate = url.searchParams.get('ate') || de;
      if (!MES_RE.test(de) || !MES_RE.test(ate) || ate < de) throw new Erro(400, 'Meses inválidos (use AAAA-MM)');
      return json(await comercial(de, ate));
    }
    if (rota === '/comercial/salvar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full_comercial', 'editar');
      return json(await salvarComercial(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/seenc/resumo' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'seenc', 'ver');
      return json(await resumoSeenc(url.searchParams.get('mes') || hojeBRT().slice(0, 7), url.searchParams.get('tipo') || 'separacao'));
    }
    // robô do GitHub Actions que baixa o relatório "Ações de usuários" do Seenc: mesma carga da tela Dados do Seenc,
    // autenticada pelo segredo OPERACOES_ROBO_SECRET (cabeçalho x-robo-secret), gravada no nome de "robo.seenc"
    if ((rota.startsWith('/robo/seenc/carga') || rota === '/robo/estoque/arquivo' || rota === '/robo/vendas/arquivo' || rota === '/robo/enderecos/arquivo') && req.method === 'POST') {
      // espaços/quebras de linha nas pontas não contam (é comum colar o segredo com um Enter no fim)
      const seg = (Deno.env.get('OPERACOES_ROBO_SECRET') || '').trim(), hdr = (req.headers.get('x-robo-secret') || '').trim();
      if (!seg) throw new Erro(401, 'Robô não autorizado: o segredo OPERACOES_ROBO_SECRET não está configurado no Supabase (Edge Functions › Secrets)');
      const a = new TextEncoder().encode(seg), b = new TextEncoder().encode(hdr);
      let dif = a.length === b.length ? 0 : 1; for (let i = 0; i < Math.min(a.length, b.length); i++) dif |= a[i] ^ b[i];
      if (dif) throw new Erro(401, 'Robô não autorizado: o PORTAL_ROBO_SECRET do GitHub não é igual ao OPERACOES_ROBO_SECRET do Supabase');
      const eu: Usuario = { login: 'robo.seenc', nome: 'Robô Seenc', perfil: 'robo', permissoes: {} };
      // estoque por endereço baixado pelo robô: mesma carga do upload manual (em partes de 5.000 linhas; a última com fim=true)
      if (rota === '/robo/estoque/arquivo') return json(await cargaArquivoRS(eu, await req.json().catch(() => ({}))));
      if (rota === '/robo/enderecos/arquivo') return json(await gravarEnderecosCad(eu, await req.json().catch(() => ({}))));
      // "Vendas por variação" (mês e ano, só cross) baixado pelo robô: mesma carga do botão "⇪ Vendas do Seenc"
      if (rota === '/robo/vendas/arquivo') return json(await cargaVendasRS(eu, await req.json().catch(() => ({}))));
      const corpo = await req.json().catch(() => ({}));
      if (rota === '/robo/seenc/carga') return json(await novaCargaSeenc(eu, corpo));
      if (rota === '/robo/seenc/carga/linhas') return json(await linhasCargaSeenc(eu, corpo));
      if (rota === '/robo/seenc/carga/fim') return json(await fimCargaSeenc(eu, corpo));
    }
    if (rota.startsWith('/seenc/carga') && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'seenc', 'editar');
      const corpo = await req.json().catch(() => ({}));
      if (rota === '/seenc/carga') return json(await novaCargaSeenc(eu, corpo));
      if (rota === '/seenc/carga/linhas') return json(await linhasCargaSeenc(eu, corpo));
      if (rota === '/seenc/carga/fim') return json(await fimCargaSeenc(eu, corpo));
      if (rota === '/seenc/carga/excluir') return json(await excluirCargaSeenc(eu, corpo));
    }
    if (rota === '/vendafunc' && req.method === 'GET') {
      const eu = await usuarioDaRequisicao(req);
      if (ORDEM_NIVEL[eu.permissoes.vendafunc || 'nenhum'] < 1 && ORDEM_NIVEL[eu.permissoes.vendafunc_fin || 'nenhum'] < 1) throw new Erro(403, 'Seu acesso não inclui esta área');
      return json(await listarVF(eu, Math.min(365, Math.max(1, Number(url.searchParams.get('dias')) || 30))));
    }
    if (rota === '/vendafunc/estoque' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'vendafunc', 'gerir');
      return json(await estoqueVF(String(url.searchParams.get('loja') || ''), String(url.searchParams.get('q') || '')));
    }
    if (rota === '/vendafunc/salvar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'vendafunc', 'gerir');
      return json(await salvarVF(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/vendafunc/status' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'vendafunc', 'editar');
      return json(await statusVF(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/vendafunc/financeiro' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'vendafunc_fin', 'ver');
      const de = ehDia(url.searchParams.get('de')) ? String(url.searchParams.get('de')) : addDias(hojeBRT(), -30);
      const ate = ehDia(url.searchParams.get('ate')) ? String(url.searchParams.get('ate')) : addDias(hojeBRT(), 30);
      return json(await financeiroVF(de, ate));
    }
    if (rota === '/insumos' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'insumos', 'ver');
      return json(await listarIns());
    }
    if (rota === '/insumos/item' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'insumos', 'ver');
      return json(await itemGetIns(url.searchParams.get('id'), url.searchParams.get('codigo')));
    }
    if (rota === '/insumos/item' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'insumos', 'gerir');
      return json(await salvarItemIns(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/insumos/mov' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'insumos', 'editar');
      return json(await lancarIns(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/insumos/nf' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'insumos', 'editar');
      return json(await lancarNfIns(eu, await req.json().catch(() => ({}))));
    }
    if ((rota === '/insumos/mov/excluir' || rota === '/insumos/desfazer') && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'insumos', 'gerir');
      return json(await excluirMovIns(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/insumos/mov/editar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'insumos', 'gerir');
      return json(await editarMovIns(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/insumos/nf' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'insumos', 'ver');
      return json(await nfGetIns(url.searchParams.get('nf'), url.searchParams.get('fornecedor')));
    }
    if (rota === '/insumos/nf/editar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'insumos', 'gerir');
      return json(await editarNfIns(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/insumos/movs' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'insumos', 'ver');
      const h = hojeBRT(), d = (v: string | null, p: string) => ehDia(v) ? String(v) : p;
      const de = d(url.searchParams.get('de'), addDias(h, -30)), ate = d(url.searchParams.get('ate'), h);
      if (de > ate) throw new Erro(400, 'Período inválido');
      const tp = url.searchParams.get('tipo'); return json(await movsIns(de, ate, ['entrada', 'saida', 'inventario'].includes(String(tp)) ? String(tp) : null));
    }
    if (rota === '/estoque/cadastro-enderecos' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'estoque', 'editar');
      return json(await gravarEnderecosCad(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/estoque' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'estoque', 'ver');
      return json(await visaoEST(url.searchParams.get('loja')));
    }
    if (rota === '/estoque/rastreio' && req.method === 'GET') {
      const eu = await usuarioDaRequisicao(req, 'estoque', 'ver');
      return json(await rastreioEST(url.searchParams, pode(eu, 'estoque', 'editar') || pode(eu, 'pessoas', 'editar')));
    }
    // ---- 29/12: Solicitação Inventários + Sugestão Corrugados
    if (rota === '/estoque/inv-solicitacoes' && req.method === 'GET') { await usuarioDaRequisicao(req, 'inv_solic', 'ver'); return json(await listaInvSol()); }
    if (rota === '/estoque/inv-solicitacoes/variacoes' && req.method === 'GET') { await usuarioDaRequisicao(req, 'inv_solic', 'ver'); return json(await variacoesInvSol(url.searchParams.get('q'))); }
    if (rota === '/estoque/inv-solicitacoes' && req.method === 'POST') { const eu = await usuarioDaRequisicao(req, 'inv_solic', 'gerir'); return json(await criarInvSol(eu, await req.json().catch(() => ({})))); }
    if (rota === '/estoque/inv-solicitacoes/etapa' && req.method === 'POST') { const eu = await usuarioDaRequisicao(req, 'inv_solic', 'editar'); return json(await etapaInvSol(eu, await req.json().catch(() => ({})))); }
    if (rota === '/estoque/corrugados' && req.method === 'GET') { await usuarioDaRequisicao(req, 'estoque', 'ver'); return json(await corrugadosEST(url.searchParams.get('dias'), url.searchParams.get('max'))); }
    if (rota === '/estoque/avaliacao' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'estoque', 'ver');
      return json(await cacheProd(`aval|${url.searchParams.toString()}`, 5 * 60e3, () => avaliacaoEST(url.searchParams)));
    }
    if (rota === '/estoque/avaliacao/pai' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'estoque', 'ver');
      return json(await avaliacaoPaiEST(url.searchParams));
    }
    if (rota === '/estoque/busca' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'estoque', 'ver');
      return json(await buscaEST(url.searchParams.get('loja'), url.searchParams.get('q')));
    }
    if (rota === '/estoque/enderecos' && req.method === 'POST') {
      await usuarioDaRequisicao(req, 'estoque', 'ver');
      return json(await enderecosEST(await req.json().catch(() => ({}))));
    }
    if (rota === '/estoque/mapa' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'estoque', 'ver');
      return json(await mapaEST(url.searchParams.get('bloco') || '1', url.searchParams.get('full') === '1'));
    }
    if (rota === '/estoque/bloqueio' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'estoque', 'editar');
      return json(await bloqueioEST(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/estoque/bloqueio/liberar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'estoque', 'editar');
      return json(await desbloqueioEST(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/estoque/marca' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'estoque', 'editar');
      return json(await marcaEST(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/estoque/capacidade' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'estoque', 'editar');
      return json(await capEST(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/estoque/inventarios' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'estoque', 'ver');
      const h = hojeBRT(), d = (v: string | null, p: string) => ehDia(v) ? String(v) : p;
      const de = d(url.searchParams.get('de'), addDias(h, -30)), ate = d(url.searchParams.get('ate'), h);
      if (de > ate) throw new Erro(400, 'Período inválido');
      return json(await inventariosEST(de, ate));
    }
    if (rota === '/estoque/inventario/editar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'estoque', 'editar');
      return json(await editarInventarioEST(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/estoque/inventario/excluir' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'estoque', 'editar');
      return json(await excluirInventarioEST(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/estoque/inventario/itens' && req.method === 'POST') {
      await usuarioDaRequisicao(req, 'estoque', 'ver');
      return json(await itensInventarioEST(await req.json().catch(() => ({}))));
    }
    if (rota === '/estoque/inventario/importar-seenc' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'estoque', 'editar'), b = await req.json().catch(() => ({})) as Record<string, unknown>, h = hojeBRT();
      const de = ehDia(b.de) ? String(b.de) : addDias(h, -30), ate = ehDia(b.ate) ? String(b.ate) : h;
      if (de > ate || difDias(de, ate) > 92) throw new Erro(400, 'Período inválido (até 93 dias)');
      return json(await importarInvSeencEST(de, ate, eu.login));
    }
    if (rota === '/estoque/inventario' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'estoque', 'editar');
      return json(await inventarioEST(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/vendafunc/resumo' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'vendafunc_fin', 'ver');
      const mes = (v: string | null, d: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(v || '')) ? String(v) : d;
      const h = hojeBRT(), ate = mes(url.searchParams.get('ate'), h.slice(0, 7)), de = mes(url.searchParams.get('de'), addDias(h.slice(0, 7) + '-01', -150).slice(0, 7));
      if (de > ate) throw new Erro(400, 'O mês inicial é depois do final');
      return json(await resumoVF(de, ate));
    }
    if (rota === '/vendafunc/nf' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req);
      return json(await nfVF(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/vendafunc/legado' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'vendafunc_fin', 'ver');
      return json(await legadoGetVF(Number(url.searchParams.get('id'))));
    }
    if (rota === '/vendafunc/legado/editar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'vendafunc_fin', 'editar');
      return json(await legadoEditarVF(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/vendafunc/legado' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'vendafunc_fin', 'editar');
      return json(await legadoVF(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/vendafunc/baixa' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'vendafunc_fin', 'editar');
      return json(await baixaVF(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/vendas-abertas' && req.method === 'GET') {
      await usuarioComAlguma(req, [['vendas_abertas', 'ver'], ['vendas_trat', 'ver']], 'Sem acesso a Vendas a enviar');
      return json(await listarVendasAbertasVA(url.searchParams.get('loja')));
    }
    if (rota === '/vendas-abertas/tratativa' && req.method === 'POST') {
      const eu = await usuarioComAlguma(req, [['vendas_trat', 'editar'], ['vendas_abertas', 'editar']], 'Sem permissão para mexer nas tratativas');
      return json(await tratativaVA(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/vendas-abertas/skus' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'vendas_abertas', 'editar');
      return json(await skusVA(url.searchParams.get('loja'), url.searchParams.get('q')));
    }
    if (rota === '/vendas-abertas/sugestoes' && req.method === 'GET') {   // 23/12: opções de troca de um SKU (lançar falta física)
      await usuarioDaRequisicao(req, 'vendas_abertas', 'editar');
      const sku = String(url.searchParams.get('sku') || '').trim().toUpperCase().slice(0, 80); if (!sku) throw new Erro(400, 'Informe o SKU');
      return json({ sugestao: (await sugestoesVA([sku]))[sku] || null });
    }
    if (rota === '/vendas-abertas/falta' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'vendas_abertas', 'editar');
      return json(await faltaVA(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/vendas-abertas/zerar/lista' && req.method === 'GET') {
      await usuarioComAlguma(req, [['vendas_abertas', 'ver'], ['vendas_trat', 'ver']], 'Sem acesso a Vendas a enviar');
      return json(await listaZerarVA(url.searchParams.get('loja')));
    }
    if (rota === '/vendas-abertas/zerar' && req.method === 'POST') {
      const eu = await usuarioComAlguma(req, [['vendas_trat', 'editar'], ['vendas_abertas', 'editar']], 'Sem permissão para marcar o estoque zerado');
      return json(await zerarVA(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/vendas-abertas/conferir' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'vendas_abertas', 'editar');
      return json(await conferirVA(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/vendas-abertas/justificativa' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'vendas_abertas', 'editar');
      return json(await justificarVA(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/vendas-abertas/upload' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'vendas_abertas', 'editar');
      return json(await subirVendasAbertasVA(eu, await req.json().catch(() => ({}))));
    }
    // ---- Conferência Extra - Cross (28/12)
    if (rota === '/vendas-abertas/enderecos' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'vendas_abertas', 'ver');
      return json(await enderecosSkuVA(url.searchParams.get('skus')));
    }
    if (rota === '/vendas-abertas/relatorio' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'vendas_abertas', 'ver');
      return json(await relatorioVA(url.searchParams.get('de'), url.searchParams.get('ate')));
    }
    if (rota === '/cross-conferencia' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'vendas_abertas', 'ver');
      return json(await conferenciaCX(url.searchParams.get('loja'), url.searchParams.get('canal')));
    }
    if (rota === '/cross-conferencia/bipe' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'vendas_abertas', 'editar');
      return json(await biparCX(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/cross-conferencia/reiniciar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'vendas_abertas', 'editar');
      return json(await reiniciarCX(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/cross-conferencia/desfazer' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'vendas_abertas', 'editar');
      return json(await desfazerCX(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/ressuprimento' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'ressuprimento', 'ver');
      return json(await calcularRS(String(url.searchParams.get('loja') || 'DIGOS'), Number(url.searchParams.get('dias')) || null, url.searchParams.get('base'), url.searchParams.get('full') === '1'));
    }
    // ---- Pesquisa EAN
    if (rota === '/ean/busca' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'pesq_ean', 'ver');
      return json(await buscaEAN(url.searchParams.get('q')));
    }
    if (rota === '/ean/itens' && req.method === 'GET') {
      const euEan = await usuarioDaRequisicao(req, 'pesq_ean', 'ver');
      const F = Object.fromEntries([...COLS_FILTRO_EAN, 'ativo', 'foto'].map((c) => [c, String(url.searchParams.get('f_' + c) || '').slice(0, 200)]));
      return json(await itensEAN(url.searchParams.get('loja'), url.searchParams.get('filtro'), url.searchParams.get('q'), url.searchParams.get('limite'), F,
        pode(euEan, 'pesq_ean', 'editar'), url.searchParams.get('facetas') === '1'));
    }
    if (rota === '/ean/cargas' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'pesq_ean', 'ver');
      return json({ cargas: await cargasEAN() });
    }
    if (rota === '/ean/cadastro' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'pesq_ean', 'editar');
      return json(await subirCadastroEAN(eu, await req.json().catch(() => ({}))));
    }
    // ---- Gestão - Transferências
    if (rota === '/transf' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'transf', 'ver');
      return json(await listarTR(Math.min(365, Math.max(1, Number(url.searchParams.get('dias')) || 30)), url.searchParams.get('de'), url.searchParams.get('ate')));
    }
    if (rota === '/transf/detalhe' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'transf', 'ver');
      return json(await detalheTR(Number(url.searchParams.get('id'))));
    }
    if (rota === '/transf/busca' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'transf', 'ver');
      // transferência: saldo de TODAS as posições da loja (inclui BL0 e o prédio MKT), igual ao /transf/saldo — "100%" é tudo o que a loja tem
      return json(await buscaMkt(url.searchParams.get('loja'), url.searchParams.get('q'), true));
    }
    if (rota === '/transf/saldo' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'transf', 'ver');
      const loja = String(url.searchParams.get('loja') || '').toUpperCase(); if (!['DIGOS', 'CACAL', 'DROSA'].includes(loja)) throw new Erro(400, 'Loja inválida');
      return json(await saldoTR(loja, String(url.searchParams.get('skus') || '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 400)));
    }
    if (rota === '/transf/salvar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'transf', 'editar');
      return json(await salvarTR(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/transf/acao' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'transf', 'editar');
      return json(await acaoTR(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/robo/disparar' && req.method === 'POST') {
      // pg_cron (com o segredo) ou quem pode editar o Ressuprimento / Estoque (botão "Atualizar agora")
      const seg = Deno.env.get('OPERACOES_CRON_SECRET'), hdr = req.headers.get('x-cron-secret');
      const b = await req.json().catch(() => ({}));
      if (seg && hdr && hdr === seg) return json(await dispararRobo(String(b.tipo || ''), 'agendamento'));
      const eu = await usuarioComAlguma(req, [['estoque', 'editar'], ['ressuprimento', 'editar'], ['vendas_abertas', 'editar']]);
      if (!['ressuprimento', 'separacoes', 'estoque', 'inventario', 'enderecos'].includes(String(b.tipo))) throw new Erro(400, 'Pela tela só dá para pedir o estoque, as separações, os inventários, os endereços ou o ressuprimento');
      // quem só edita Vendas a enviar pode pedir só a rodada estoque + separações (o botão daquela tela)
      if (String(b.tipo) !== 'ressuprimento' && !pode(eu, 'estoque', 'editar') && !pode(eu, 'ressuprimento', 'editar')) throw new Erro(403, 'Sem permissão para este disparo');
      if (String(b.tipo) === 'enderecos' && !pode(eu, 'estoque', 'editar')) throw new Erro(403, 'Sem permissão para este disparo');
      return json(await dispararRobo(String(b.tipo), eu.login, true));
    }
    if (rota === '/robo/status' && req.method === 'GET') {
      await usuarioComAlguma(req, [['estoque', 'ver'], ['ressuprimento', 'ver'], ['vendas_abertas', 'ver']]);
      return json({ rodando: await roboRodando() });
    }
    if (rota === '/robo/disparos' && req.method === 'GET') {
      await usuarioComAlguma(req, [['estoque', 'ver'], ['ressuprimento', 'ver']]);
      return json({ disparos: await ultimosDisparos() });
    }
    if (rota === '/ressuprimento/arquivo' && req.method === 'POST') {
      const eu = await usuarioComAlguma(req, [['estoque', 'editar'], ['ressuprimento', 'editar']]);
      return json(await cargaArquivoRS(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/ressuprimento/vendas' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'ressuprimento', 'editar');
      return json(await cargaVendasRS(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/ressuprimento/config/base' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'ressuprimento', 'editar'), b = await req.json().catch(() => ({}));
      const loja = String(b.cnpj_id || ''), base0 = String(b.base_curva || ''); if (!LOJAS_WEESU[loja] || !['sep', 'sepva', 'mix', 'api', 'seenc'].includes(base0)) throw new Erro(400, 'Loja ou fonte inválida');
      const base = gravaBaseRS(base0);
      await sql`insert into operacoes.rs_config (cnpj_id, base_curva, atualizado_em, atualizado_por) values (${loja}, ${base}, now(), ${eu.login})
        on conflict (cnpj_id) do update set base_curva = excluded.base_curva, atualizado_em = now(), atualizado_por = excluded.atualizado_por`;
      await auditar(eu.login, 'ressuprimento.config.base', loja, null, { base_curva: base });
      return json({ ok: true });
    }
    if (rota === '/ressuprimento/config' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'ressuprimento', 'editar');
      return json(await salvarConfigRS(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/picking' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'seenc', 'ver');
      return json(await listarPicking(url.searchParams.get('de'), url.searchParams.get('ate')));
    }
    if (rota.startsWith('/picking/') && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'seenc', 'editar');
      const corpo = await req.json().catch(() => ({}));
      if (rota === '/picking/carga') return json(await cargaPicking(eu, corpo));
      if (rota === '/picking/excluir') return json(await excluirPicking(eu, corpo));
    }
    if (rota === '/layout' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'layout', 'ver');
      return json(await layoutGeral());
    }
    if (rota === '/layout/versao' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'layout', 'ver');
      return json(await layoutVersao(Number(url.searchParams.get('id'))));
    }
    if (rota.startsWith('/layout/') && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'layout', 'editar');
      const corpo = await req.json().catch(() => ({}));
      if (rota === '/layout/bloco') return json(await salvarBlocoLayout(eu, corpo));
      if (rota === '/layout/bloco/excluir') return json(await excluirBlocoLayout(eu, corpo));
      if (rota === '/layout/tipo') return json(await salvarTipoLayout(eu, corpo));
      if (rota === '/layout/tipo/excluir') return json(await excluirTipoLayout(eu, corpo));
      if (rota === '/layout/versao/salvar') return json(await salvarVersaoLayout(eu, corpo));
      if (rota === '/layout/versao/nova') return json(await novaVersaoLayout(eu, corpo));
      if (rota === '/layout/versao/acao') return json(await acaoVersaoLayout(eu, corpo));
    }
    if (rota === '/alocacao' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'alocacao', 'ver');
      const data = url.searchParams.get('data') || hojeBRT();
      if (!dataValida(data)) throw new Erro(400, 'Data inválida');
      return json(await alocacaoDia(data));
    }
    if (rota === '/alocacao/salvar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'alocacao', 'editar');
      return json(await salvarAlocacao(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/full/divergencias' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'full', 'ver');
      const envio = url.searchParams.get('envio_id');
      return json(await listarDivergencias(envio ? Number(envio) : null, url.searchParams.get('abertas') === '1'));
    }
    if (rota === '/full/divergencia' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full', 'editar');
      return json(await salvarDivergencia(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/full/divergencia/acao' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full', 'ver');
      return json(await acaoDivergencia(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/full/recebimento' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'full', 'ver');
      return json(await recebimentoDe(Number(url.searchParams.get('envio_id'))));
    }
    if (rota === '/full/recebimento' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full', 'editar');
      return json(await salvarRecebimento(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/full/recebimentos' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'full', 'ver');
      const ini = url.searchParams.get('ini'), fim = url.searchParams.get('fim');
      if (!dataValida(ini) || !dataValida(fim) || difDias(ini!, fim!) < 0 || difDias(ini!, fim!) > 400) throw new Erro(400, 'Período inválido');
      return json(await listarRecebimentos(ini!, fim!));
    }
    if (rota === '/dimensionamento' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'alocacao', 'ver');
      const semana = url.searchParams.get('semana') || '';
      if (!dataValida(semana)) throw new Erro(400, 'Semana inválida');
      return json(await dimensionamento(semana));
    }
    if (rota === '/dimensionamento/salvar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'alocacao', 'editar');
      return json(await salvarDimensionamento(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/cross/indicadores' && req.method === 'GET') {
      const eu = await usuarioDaRequisicao(req, 'produtividade', 'ver');
      const ini = url.searchParams.get('ini'), fim = url.searchParams.get('fim');
      if (!dataValida(ini) || !dataValida(fim) || difDias(ini!, fim!) < 0) throw new Erro(400, 'Período inválido');
      if (difDias(ini!, fim!) > 185) throw new Erro(400, 'Período máximo de 186 dias');
      // leve=1: só os totais e o dia a dia (usado no período de comparação)
      const leveQ = url.searchParams.get('leve') === '1';
      // números por pessoa só para quem administra pessoas (a tela não mostra ranking para o time)
      return json(await indicadoresCross(ini!, fim!, String(url.searchParams.get('loja') || 'todos'), String(url.searchParams.get('base') || 'cross'), (pode(eu, 'produtividade', 'editar') || pode(eu, 'pessoas', 'editar')),
        url.searchParams.get('bloco'), url.searchParams.get('operador'), leveQ));
    }
    if ((rota === '/producao/processo' || rota === '/producao/geral') && req.method === 'GET') {
      const eu = await usuarioDaRequisicao(req, 'produtividade', 'ver');
      const ini = url.searchParams.get('ini'), fim = url.searchParams.get('fim');
      if (!dataValida(ini) || !dataValida(fim) || difDias(ini!, fim!) < 0) throw new Erro(400, 'Período inválido');
      if (difDias(ini!, fim!) > 185) throw new Erro(400, 'Período máximo de 186 dias');
      const porPessoa = pode(eu, 'produtividade', 'editar') || pode(eu, 'pessoas', 'editar'), loja = String(url.searchParams.get('loja') || 'todos');
      if (rota === '/producao/geral') {
        // comparar com: período escolhido (ref_ini/ref_fim) ou, sem escolha, as 4 semanas antes do início
        const ri = url.searchParams.get('ref_ini'), rf = url.searchParams.get('ref_fim'), temRef = dataValida(ri) && dataValida(rf) && difDias(ri!, rf!) >= 0 && difDias(ri!, rf!) <= 185;
        return json(await visaoGeralProducao(ini!, fim!, loja, porPessoa, temRef ? ri : null, temRef ? rf : null));
      }
      const leveQ = url.searchParams.get('leve') === '1';
      return json(await indicadoresProc(String(url.searchParams.get('proc') || ''), ini!, fim!, loja, porPessoa, url.searchParams.get('bloco'), url.searchParams.get('operador'), leveQ, url.searchParams.get('base')));
    }
    if (rota === '/separacao/ritmo' && req.method === 'GET') {
      const eu = await usuarioDaRequisicao(req, 'produtividade', 'ver');
      const ini = url.searchParams.get('ini'), fim = url.searchParams.get('fim');
      if (!dataValida(ini) || !dataValida(fim) || difDias(ini!, fim!) < 0) throw new Erro(400, 'Período inválido');
      if (difDias(ini!, fim!) > 62) throw new Erro(400, 'Período máximo de 63 dias');
      const porPessoa = pode(eu, 'produtividade', 'editar') || pode(eu, 'pessoas', 'editar');
      return json(await ritmoSeparacao(ini!, fim!, String(url.searchParams.get('loja') || 'DIGOS'), String(url.searchParams.get('base') || 'cross'), url.searchParams.get('dia'), porPessoa));
    }
    // ---- Desempenho do time (fichas). Ranking e ficha individual: só quem vê pessoa a pessoa (gestão e líderes); equipe: todos da tela
    if (rota === '/desempenho' && req.method === 'GET') {
      const eu = await usuarioDaRequisicao(req, 'produtividade', 'ver');
      const ini = url.searchParams.get('ini'), fim = url.searchParams.get('fim');
      if (!dataValida(ini) || !dataValida(fim) || difDias(ini!, fim!) < 0) throw new Erro(400, 'Período inválido');
      if (difDias(ini!, fim!) > 185) throw new Erro(400, 'Período máximo de 186 dias');
      const ri = url.searchParams.get('ref_ini'), rf = url.searchParams.get('ref_fim'), temRef = dataValida(ri) && dataValida(rf) && difDias(ri!, rf!) >= 0 && difDias(ri!, rf!) <= 185;
      const porPessoa = pode(eu, 'produtividade', 'editar') || pode(eu, 'pessoas', 'editar');
      const r = await cacheProd(`desemp|${ini}|${fim}|${temRef ? ri : ''}|${temRef ? rf : ''}`, 2 * 60e3, () => fichasDesempenho(ini!, fim!, temRef ? ri : null, temRef ? rf : null));
      return json(porPessoa ? { ...r, por_pessoa: true } : { ...r, pessoas: null, depara: null, por_pessoa: false });
    }
    if (rota === '/desempenho/depara' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'produtividade', 'ver');
      if (!(pode(eu, 'produtividade', 'editar') || pode(eu, 'pessoas', 'editar'))) throw new Erro(403, 'Só gestão e líderes ajustam o de-para');
      return json(await salvarDeparaDesemp(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/consolidado' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'produtividade', 'ver');   // números do time (sem ranking por pessoa na tela)
      const ini = url.searchParams.get('ini'), fim = url.searchParams.get('fim');
      if (!dataValida(ini) || !dataValida(fim) || difDias(ini!, fim!) < 0) throw new Erro(400, 'Período inválido');
      if (difDias(ini!, fim!) > 92) throw new Erro(400, 'Período máximo de 93 dias');
      return json(await consolidado(ini!, fim!));
    }
    if (rota === '/full/produtividade' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'full', 'gerir');   // tempos por pessoa: só líderes (não vira ranking no chão)
      const ini = url.searchParams.get('ini'), fim = url.searchParams.get('fim');
      if (!dataValida(ini) || !dataValida(fim) || difDias(ini!, fim!) < 0) throw new Erro(400, 'Período inválido');
      if (difDias(ini!, fim!) > MAX_DIAS) throw new Erro(400, `Período máximo de ${MAX_DIAS} dias`);
      return json(await produtividadeFull(ini!, fim!));
    }
    if (rota === '/full/romaneios' && req.method === 'GET') {
      const eu = await usuarioDaRequisicao(req, 'full', 'ver');
      const ini = url.searchParams.get('ini'), fim = url.searchParams.get('fim');
      if (ini || fim) {
        if (!dataValida(ini) || !dataValida(fim) || difDias(ini!, fim!) < 0) throw new Erro(400, 'Período inválido');
        if (difDias(ini!, fim!) > MAX_DIAS) throw new Erro(400, `Período máximo de ${MAX_DIAS} dias`);
      }
      return json(await listarRomaneios(ini, fim, pode(eu, 'full_comercial', 'ver')));
    }
    if (rota === '/full/romaneio/historico' && req.method === 'GET') {
      const eu = await usuarioDaRequisicao(req, 'full', 'ver');
      const id = Number(url.searchParams.get('id'));
      const evs = await sql`select em, por, acao, antes, depois from operacoes.full_romaneio_eventos where romaneio_id = ${id} order by em desc limit 100`;
      // custo do frete só para quem vê o planejamento comercial
      const tira = (o: any) => { if (o && typeof o === 'object' && 'custo_frete' in o) { const { custo_frete: _c, ...r } = o; return r; } return o; };
      return json({ eventos: pode(eu, 'full_comercial', 'ver') ? evs : evs.map((e) => ({ ...e, antes: tira(e.antes), depois: tira(e.depois) })) });
    }
    if (rota === '/full/romaneio' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full', 'editar');
      return json(await salvarRomaneio(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/full/romaneio/evento' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full', 'editar');
      return json(await eventoRomaneio(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/full/romaneio/cancelar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full', 'gerir');
      const { id } = await req.json().catch(() => ({}));
      return json(await cancelarRomaneio(eu, Number(id)));
    }

    if (rota === '/avaliacoes/minhas' && req.method === 'GET') {
      const eu = await usuarioDaRequisicao(req);
      return json(await minhasAvaliacoes(eu.login));
    }
    if (rota === '/avaliacoes/responder' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req);
      return json(await responderAvaliacao(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/me/foto' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req);
      const { foto, foto_mini } = await req.json().catch(() => ({}));
      return json(await salvarFotoUsuario(eu, eu.login, foto, foto_mini));
    }
    if (rota === '/crachas' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'pessoas', 'ver');
      return json(await listarCrachas());
    }
    if (rota === '/crachas/salvar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'pessoas', 'editar');
      return json(await salvarCracha(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/crachas/foto' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'pessoas', 'editar');
      const { chave, foto, foto_mini } = await req.json().catch(() => ({}));
      return json(await fotoCracha(eu, String(chave || ''), foto, foto_mini));
    }
    if (rota === '/crachas/excluir' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'pessoas', 'editar');
      const { chave } = await req.json().catch(() => ({}));
      if (!String(chave || '').startsWith('x:')) throw new Erro(400, 'Só crachá avulso pode ser excluído aqui');
      await sql`update operacoes.crachas set ativo = false, atualizado_em = now(), atualizado_por = ${eu.login} where chave = ${String(chave)}`;
      await auditar(eu.login, 'cracha.excluir', String(chave), null, null);
      return json({ ok: true });
    }
    if (rota === '/pessoas/usuario/foto' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'pessoas', 'editar');
      const { login, foto, foto_mini } = await req.json().catch(() => ({}));
      return json(await salvarFotoUsuario(eu, String(login || '').toLowerCase(), foto, foto_mini));
    }
    if (rota === '/oo/foto' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'oo', 'editar');
      const { pessoa_id, foto, foto_mini } = await req.json().catch(() => ({}));
      return json(await salvarFotoPessoaOO(eu, Number(pessoa_id), foto, foto_mini));
    }
    if (rota === '/oo/vincular' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'oo', 'editar');
      const { pessoa_id, login } = await req.json().catch(() => ({}));
      return json(await vincularPessoaOO(eu, Number(pessoa_id), login ? String(login).toLowerCase() : null));
    }
    if (rota === '/ponto' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'ponto', 'ver');
      const ini = url.searchParams.get('ini') || addDias(hojeBRT(), -30), fim = url.searchParams.get('fim') || hojeBRT();
      if (!dataValida(ini) || !dataValida(fim) || difDias(ini, fim) < 0) throw new Erro(400, 'Período inválido');
      if (difDias(ini, fim) > MAX_DIAS) throw new Erro(400, `Período máximo de ${MAX_DIAS} dias`);
      return json(await listarPonto(ini, fim));
    }
    if (rota === '/ponto/folhas' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'ponto', 'ver');
      return json(await folhasPonto());
    }
    if (rota === '/ponto/espelho' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'ponto', 'ver');
      const ini = url.searchParams.get('ini') || addDias(hojeBRT(), -30), fim = url.searchParams.get('fim') || hojeBRT();
      if (!dataValida(ini) || !dataValida(fim) || difDias(ini, fim) < 0 || difDias(ini, fim) > 400) throw new Erro(400, 'Período inválido');
      return json(await espelhoPonto(url.searchParams.get('pessoa'), ini, fim));
    }
    if (rota === '/ponto/folha' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'ponto', 'editar');
      return json(await salvarFolhaPonto(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/ponto/folha/vinculo' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'ponto', 'editar');
      return json(await vincularFolhaPonto(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/ponto/apontamento' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'ponto', 'editar');
      return json(await salvarPonto(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/ponto/historico' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'ponto', 'ver');
      return json({ eventos: await sql`select em, por, acao, antes, depois from operacoes.ponto_eventos where apontamento_id = ${Number(url.searchParams.get('id'))} order by em desc limit 50` });
    }
    if (rota === '/ponto/excluir' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'ponto', 'gerir');
      const { id } = await req.json().catch(() => ({}));
      return json(await excluirPonto(eu, Number(id)));
    }
    if (rota === '/full/romaneio/assinar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'full', 'editar');
      return json(await assinarRomaneio(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/full/romaneio/assinatura' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'full', 'ver');
      const [r] = await sql`select assinatura from operacoes.full_romaneios where id = ${Number(url.searchParams.get('id'))}`;
      return json({ assinatura: r?.assinatura || null });
    }
    if (rota === '/ponto/inconsistencia' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'ponto', 'gerir');
      return json(await salvarInconsistencia(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/ponto/inconsistencia/justificar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'ponto', 'editar');
      return json(await justificarInconsistencia(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/ponto/inconsistencia/excluir' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'ponto', 'gerir');
      const { id } = await req.json().catch(() => ({}));
      return json(await excluirInconsistencia(eu, Number(id)));
    }
    if (rota === '/abandonos' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'abandono', 'ver');
      const ini = url.searchParams.get('ini') || addDias(hojeBRT(), -30), fim = url.searchParams.get('fim') || hojeBRT();
      if (!dataValida(ini) || !dataValida(fim) || difDias(ini, fim) < 0) throw new Erro(400, 'Período inválido');
      if (difDias(ini, fim) > MAX_DIAS) throw new Erro(400, `Período máximo de ${MAX_DIAS} dias`);
      return json(await listarAbandonos(ini, fim));
    }
    if (rota === '/abandono' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'abandono', 'editar');
      return json(await salvarAbandono(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/abandono/historico' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'abandono', 'ver');
      return json({ eventos: await sql`select em, por, acao, antes, depois from operacoes.abandono_eventos where abandono_id = ${Number(url.searchParams.get('id'))} order by em desc limit 50` });
    }
    if (rota === '/abandono/excluir' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'abandono', 'gerir');
      const { id } = await req.json().catch(() => ({}));
      return json(await excluirAbandono(eu, Number(id)));
    }
    if (rota === '/marketplaces' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'cross', 'ver');
      return json(await listarMarketplaces());
    }
    if (rota === '/marketplace' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'cross', 'gerir');
      return json(await salvarMarketplace(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/marketplace/excluir' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'cross', 'gerir');
      const { id } = await req.json().catch(() => ({}));
      return json(await excluirMarketplace(eu, String(id || '')));
    }
    if (rota === '/foto' && req.method === 'POST') return json(await enviarFoto(req));
    if (rota === '/fotos' && req.method === 'GET') {
      const alvo = url.searchParams.get('alvo') || '', def = FOTO_ALVOS[alvo];
      if (!def) throw new Erro(400, 'Coleta inválida');
      await usuarioDaRequisicao(req, def.tela, 'ver');
      return json(await listarFotos(alvo, Number(url.searchParams.get('id'))));
    }
    if (rota === '/foto/excluir' && req.method === 'POST') return json(await excluirFoto(req));

    if (rota === '/cross' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'cross', 'ver');
      const ini = url.searchParams.get('ini') || hojeBRT(), fim = url.searchParams.get('fim') || ini;
      if (!dataValida(ini) || !dataValida(fim) || difDias(ini, fim) < 0) throw new Erro(400, 'Período inválido');
      if (difDias(ini, fim) > MAX_DIAS) throw new Erro(400, `Período máximo de ${MAX_DIAS} dias`);
      return json(await listarCross(ini, fim));
    }
    if (rota === '/cross/janelas' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'cross', 'ver');
      return json(await listarJanelas());
    }
    if (rota === '/cross/janela' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'cross', 'gerir');
      return json(await salvarJanela(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/cross/janela/excluir' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'cross', 'gerir');
      const { id } = await req.json().catch(() => ({}));
      return json(await excluirJanela(eu, Number(id)));
    }
    if (rota === '/cross/coleta' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'cross', 'ver');
      return json(await abrirCross(Number(url.searchParams.get('id'))));
    }
    if (rota === '/cross/coleta' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'cross', 'editar');
      return json(await salvarCross(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/motoristas' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'motoristas', 'ver');
      return json(await listarMotoristas());
    }
    if (rota === '/motorista' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'motoristas', 'editar');
      return json(await salvarMotorista(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/cross/coleta/excluir' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'cross', 'gerir');
      const { id } = await req.json().catch(() => ({}));
      return json(await excluirCross(eu, Number(id)));
    }

    if (rota === '/oo' && req.method === 'GET') {
      const eu = await usuarioDaRequisicao(req, 'oo', 'resumo');
      return json(await painelOO(eu, Number(url.searchParams.get('rodada')) || null));
    }
    if (rota === '/oo/conversa' && req.method === 'GET') {
      await usuarioDaRequisicao(req, 'oo', 'ver');
      return json(await conversaOO(Number(url.searchParams.get('rodada')), Number(url.searchParams.get('pessoa'))));
    }
    if (rota === '/oo/prontuario' && req.method === 'GET') {
      const eu = await usuarioDaRequisicao(req, 'oo', 'ver');
      return json(await prontuarioOO(eu, Number(url.searchParams.get('pessoa'))));
    }
    if (rota === '/oo/compilado' && req.method === 'GET') {
      const eu = await usuarioDaRequisicao(req, 'oo', 'resumo');
      return json(await compiladoOO(eu, Number(url.searchParams.get('rodada'))));
    }
    if (rota === '/oo/arquivo' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'oo', 'editar');
      return json(await enviarArquivoOO(eu, req));
    }
    if (rota === '/oo/arquivo' && req.method === 'GET') {
      const eu = await usuarioDaRequisicao(req, 'oo', 'ver');
      return json(await linkArquivoOO(eu, Number(url.searchParams.get('id'))));
    }
    if (rota === '/oo/salvar' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'oo', 'editar');
      return json(await salvarOO(eu, await req.json().catch(() => ({}))));
    }
    if (rota === '/oo/excluir' && req.method === 'POST') {
      const eu = await usuarioDaRequisicao(req, 'oo', 'editar');
      return json(await excluirOO(eu, await req.json().catch(() => ({}))));
    }

    return json({ error: 'Rota não encontrada' }, 404);
  } catch (e) {
    // erros conhecidos do banco viram mensagem legível (em vez de "Erro interno")
    const code = (e as { code?: string })?.code;
    if (!(e instanceof Erro) && code === '23505') return json({ error: 'Já existe um registro com esses dados (duplicado). Confira se não está inativo ou cadastrado com outro nome.' }, 409);
    if (!(e instanceof Erro) && code === '23503') return json({ error: 'Esse registro está ligado a outros dados (histórico) e não pode ser apagado. Desative em vez de excluir.' }, 409);
    if (!(e instanceof Erro) && code === '23514') return json({ error: 'Algum campo está com valor fora do permitido. Confira e tente de novo.' }, 400);
    const status = e instanceof Erro ? e.status : 500;
    if (status === 500) console.error(e);
    // código do Postgres (ex.: 42P01 = tabela não existe → falta rodar um SQL) para diagnosticar sem abrir o log
    const pg = !(e instanceof Erro) && /^[0-9A-Z]{5}$/.test(String(code || '')) ? ` (banco: ${code}${code === '42P01' || code === '42703' ? ' · falta rodar um SQL novo no Supabase' : ''})` : '';
    return json({ error: e instanceof Erro ? e.message : 'Erro interno' + pg }, status);
  }
});