-- IPA PRIME — Supabase (migração Sheets -> Supabase, sem quebrar site/painel)
-- Cole no Supabase: SQL Editor > New query > Run (uma vez, projeto novo).
-- Espelha as abas da planilha: Agendamentos, Campeonatos, Treinos, Quadras, Config.
create extension if not exists pgcrypto;

create table if not exists agendamentos (
  id uuid primary key default gen_random_uuid(),
  linha int generated always as identity,          -- compat: painel atualiza status por "linha"
  data text not null,                               -- dd/mm/aaaa (formato atual do site)
  horario text not null,
  quadra text not null,
  modalidade text not null default '',
  nome text not null,
  whatsapp text not null,
  status text not null default 'Pendente'
    check (status in ('Pendente','Confirmado','Cancelado')),
  observacao text default '',
  unidade text default 'Jaú',
  criado_em timestamptz default now()
);
-- Mesmo horário+quadra não duplica (cancelado libera o horário)
create unique index if not exists agendamentos_slot_idx
  on agendamentos (data, horario, quadra) where status <> 'Cancelado';
create index if not exists agendamentos_data_idx on agendamentos (data, horario);

create table if not exists campeonatos (
  id uuid primary key default gen_random_uuid(),
  linha int generated always as identity,
  campeonato text not null,
  modalidade text not null default '',
  data_inicio text default '',
  data_fim text default '',
  inscricoes text default 'Abertas',
  status text default 'Em breve',
  criado_em timestamptz default now()
);

create table if not exists treinos (
  id uuid primary key default gen_random_uuid(),
  linha int generated always as identity,
  modalidade text not null,
  dia text default '',
  horario text default '',
  professor text default '',
  vagas int default 0,
  inscritos int default 0
);

create table if not exists quadras (
  id uuid primary key default gen_random_uuid(),
  nome text unique not null,
  preco_hora numeric(10,2),          -- simulação até preço real ser confirmado
  ativa boolean default true
);

create table if not exists configuracoes (
  chave text primary key,
  valor jsonb not null,
  atualizado_em timestamptz default now()
);

-- Segurança: RLS ligado, sem policies públicas. Só a API da Vercel
-- (service_role, chave apenas nas envs) acessa as tabelas.
alter table agendamentos enable row level security;
alter table campeonatos enable row level security;
alter table treinos enable row level security;
alter table quadras enable row level security;
alter table configuracoes enable row level security;
revoke all on agendamentos, campeonatos, treinos, quadras, configuracoes from anon, authenticated;
grant all on agendamentos, campeonatos, treinos, quadras, configuracoes to service_role;
