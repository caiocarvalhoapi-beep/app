# KREATOR - PRD (Product Requirements Document)

## Visão Geral
KREATOR é um ecossistema powered by IA para produtividade e marketing de Personal Trainers modernos. Funciona como um "Diretor de Criação" que organiza a voz do PT em roteiros de alta conversão.

## Stack Tecnológica
- **Frontend**: React Native (Expo SDK 54) com expo-router
- **Backend**: FastAPI (Python) com MongoDB
- **IA**: GPT 5.2 (OpenAI) via Emergent LLM Key
- **Auth**: JWT com bcrypt

## Funcionalidades MVP

### 1. Autenticação
- Login/Registro com email e senha
- JWT tokens com Bearer auth
- Admin seed automático

### 2. Dashboard Principal
- Saudação personalizada
- Indicador de semana do ciclo de vendas (1-4)
- Toggle de Venda (ON/OFF)
- Grid de estatísticas (Roteiros, Publicados, Hoje)
- Ações rápidas (Novo Roteiro, Calendário, Métricas)
- Roteiros recentes

### 3. Geração de Roteiros IA (7 Pilares)
- **Técnico**: Biomecânica e fisiologia
- **Engraçado**: Memes e situações de academia
- **Motivacional**: Disciplina e mindset
- **Tutorial**: Passo a passo de exercícios
- **Correção**: Certo vs Errado
- **Venda/CTA**: Calls to action diretos
- **Prova Social**: Depoimentos e resultados

### 4. Toggle de Venda
- ON: Roteiros com hooks e CTAs de venda
- OFF: Apenas conteúdo de valor

### 5. Calendário Inteligente
- Vista mensal com navegação
- Cores: Azul (Planejado), Amarelo (Gravado), Laranja (Editado), Verde (Publicado)
- Adicionar/editar/excluir itens
- Avançar status

### 6. Checklist de Gravação
- Iluminação, Áudio, Enquadramento, Lente, Cenário
- Marcação interativa com strike-through

### 7. Dashboard de Métricas
- Taxa de Execução e Publicação
- Funil de Produção visual
- Pilares mais usados
- Grid de engajamento (Views, Curtidas, Comentários, Salvos, DMs, Vendas)

### 8. Perfil do Usuário
- Edição de nome, especialidade, meta mensal, Instagram
- Guia do Ciclo de Vendas 4 Semanas
- Referência dos 7 Pilares

## Tema Visual
- **Background**: #050805 (preto)
- **Primary**: #39FF14 (verde neon)
- **Surface**: #0C120C
- **Border**: #1E2D1E
- **Fonte**: System (mobile), style tático-minimalista

## Coleções MongoDB
- `users`: Contas de usuário
- `scripts`: Roteiros gerados
- `calendar_items`: Itens do calendário
- `metrics`: Métricas de engajamento

## Endpoints API
- Auth: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`
- Profile: `/api/profile`, `/api/profile/sales-toggle`
- Scripts: `/api/scripts/generate`, `/api/scripts`, `/api/scripts/:id`
- Calendar: `/api/calendar`, `/api/calendar/:id`
- Metrics: `/api/metrics`, `/api/metrics/summary`
- Dashboard: `/api/dashboard`
