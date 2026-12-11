# IPA PRIME — Deploy na Vercel (grátis)

Site do cliente (agendamento) + Painel do adm, com servidor na Vercel.
A URL do Google Apps Script fica guardada como variável de ambiente, nunca no código do site.

## O que está nesta pasta
- `index.html` — site do IPA PRIME (cliente agenda aqui)
- `painel/index.html` — painel do adm (https://seu-site.vercel.app/painel/)
- `api/agendamentos.js` — função serverless que repassa os agendamentos para a planilha, usando a variável APPS_SCRIPT_URL
- `vercel.json` — configuração da Vercel

## Passo a passo (5 minutos)
1. Crie uma conta grátis em https://vercel.com (pode entrar com o GitHub, usuário Kscintra).
2. Suba esta pasta para um repositório no GitHub (ex.: `ipa-prime-vercel`), ou arraste a pasta em vercel.com > Add New > Project > Import.
3. Na Vercel, em Settings > Environment Variables, crie a variável:
   - Nome: `APPS_SCRIPT_URL`
   - Valor: a URL do Apps Script (versão 5, terminada em /exec) — peça ao Muse, não cole essa URL no código do site.
4. Clique em Deploy.
5. O site fica no ar em algo como https://ipa-prime-vercel.vercel.app — o painel em /painel/

## Atenção
- O site estático do GitHub Pages continua funcionando, mas sem agendamento direto.
  Na Vercel, com a variável configurada, o agendamento vai direto para a planilha como "Pendente".
- Não coloque a URL do Apps Script dentro do index.html — ela é a chave da planilha.
  Guarde só na variável de ambiente da Vercel.
- Arquive as implantações antigas do Apps Script em Gerenciar implantações, deixando só a versão 5 ativa.
