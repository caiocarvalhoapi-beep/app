# KREATOR v2.0 - PRD

## Visão Geral
KREATOR é um ecossistema IA para Personal Trainers. Diretor de Criação que organiza a voz do PT em roteiros de alta conversão.

## Stack
- Frontend: React Native (Expo SDK 54) + expo-router
- Backend: FastAPI + MongoDB
- IA: GPT 5.2 via Emergent LLM Key
- Auth: JWT + bcrypt

## Design v2.0
- Paleta: Branco (#FFFFFF) + Verde (#10B981)
- Cards com border-radius 16px e sombras suaves
- Tipografia premium (Inter/SF Pro feel)
- Layout mobile-first

## Funcionalidades

### Core
- Auth: Login/Registro JWT
- Dashboard: Stats, toggle de venda, ações rápidas, ciclo semanal (1-4)
- 7 Pilares IA: Técnico, Engraçado, Motivacional, Tutorial, Correção, Venda/CTA, Prova Social

### v2.0 - Novidades
- **3 Inspirações IA**: Ao abrir pilar, mostra 3 temas nunca repetidos
- **Anti-repetição**: Histórico de temas por usuário
- **Date Picker no Status**: Ao marcar "Gravado", abre calendário para escolher data de publicação
- **Sugestão de Horário**: IA sugere melhor horário baseado no dia da semana
- **Check-in de Métricas**: Ao publicar, modal para registrar views/likes/comments/saves/DMs/vendas
- **Modal de Exclusão**: Confirmação visual com ícone e descrição
- **Calendário Visual**: Bolinhas coloridas, fins de semana verdes, datas festivas com ícones, bloqueio de passado
- **Alerta 3+ Roteiros**: Aviso quando dia já tem muitos itens
- **Botão Alterar Data**: Reagendar a qualquer momento
- **Badge de Agendamento**: "📅 Agendado para DD/MM às HH:mm"

### Calendário Inteligente
- Cores: Azul (Planejado), Amarelo (Gravado), Laranja (Editado), Verde (Publicado)
- Fins de semana com fundo verde claro
- Datas festivas: Ano Novo, Carnaval, Dia das Mães, Black Friday, Natal, etc.
- Bloqueio de dias passados

### Métricas
- Taxa Execução/Publicação
- Funil de Produção visual
- Pilares mais usados
- Engajamento: Views, Curtidas, Comentários, Salvos, DMs, Vendas

## API Endpoints
- Auth: /api/auth/register, /api/auth/login, /api/auth/logout, /api/auth/me
- Profile: /api/profile, /api/profile/sales-toggle
- Inspirations: /api/inspirations/{pillar} ← NEW
- Scripts: /api/scripts/generate, /api/scripts, /api/scripts/:id, /api/scripts/:id/status, /api/scripts/:id/schedule, /api/scripts/:id/checklist
- Calendar: /api/calendar, /api/calendar/day-counts, /api/calendar/:id
- Metrics: /api/metrics, /api/metrics/summary
- Dashboard: /api/dashboard
- Best Time: /api/best-time ← NEW
