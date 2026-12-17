# central-operacoes-api (PRIVADO)

Código da Edge Function `operacoes-api` e histórico dos SQL da Central de Operações.
**Este repositório nunca pode ficar público.**

## Como uma mudança chega à produção
1. Claude cria uma branch e abre um Pull Request (PR) com a mudança.
2. O check "Checar proposta" roda sozinho (sintaxe + busca de segredos). Tem que ficar verde.
3. Douglas revisa e faz o **merge** (pelo app do GitHub no celular, se quiser).
4. O merge na `main` dispara "Publicar operacoes-api", que faz o deploy no Supabase.

Voltar uma versão: no PR que quebrou, botão **Revert** → merge do PR de revert.

## SQL
Os arquivos em `supabase/sql/` são o histórico. Quem roda é o Claude, pelo conector do Supabase,
só depois do "ok" do Douglas no chat.
