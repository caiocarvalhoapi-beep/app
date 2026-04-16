# KREATOR v2.1 - PRD

## Visão Geral
KREATOR é um ecossistema IA para Personal Trainers. Diretor de Criação que organiza a voz do PT em roteiros de alta conversão.

## Stack
- Frontend: React Native (Expo SDK 54) + expo-router + Poppins font
- Backend: FastAPI + MongoDB
- IA: GPT 5.2 via Emergent LLM Key
- Auth: JWT + bcrypt

## Design v2.1
- Paleta: Branco (#FFFFFF) + Verde (#10B981), Fundo: #F5F7FA
- Tipografia: Poppins (Regular, Medium, SemiBold, Bold)
- Cards: border-radius 16px, sombras suaves, borda 1px #E5E7EB
- Sidebar Drawer: navegação lateral com expand/collapse e swipe

## Sistema de Monetização

### Plano FREE
- 5 roteiros/mês (contador visível no dashboard)
- 3 pilares apenas: Técnico, Tutorial, Motivacional
- Sem toggle de venda
- Sem inspirações IA no pilar
- Calendário básico

### Plano TRIAL (7 dias)
- Novos usuários recebem 7 dias grátis de PRO
- Badge "TRIAL · Xd" visível na Home
- Após expirar, cai para FREE automaticamente

### Plano PRO (R$ 29,90/mês)
- Roteiros ilimitados
- 7 pilares completos
- 3 inspirações IA por pilar
- Toggle de venda ON/OFF
- Sugestão de melhor horário
- Check-in de métricas
- Calendário inteligente completo

### UI de Monetização
- Contador "X/5 roteiros restantes" no dashboard (free)
- PaywallModal com comparação Free vs PRO
- Botão upgrade no Perfil → Meu Plano
- Modal elegante ao tentar feature PRO como free
- Alerta semana 4 quando toggle de venda está OFF

## Funcionalidades Implementadas
- Auth: Login/Registro JWT com trial automático
- Dashboard: Stats, toggle venda, ações rápidas, ciclo semanal (1-4), plan counter
- 7 Pilares IA com inspirações e anti-repetição
- Tela do Pilar separada com inspirações + roteiros filtrados
- Date picker ao mudar status (gravado → calendário)
- Check-in de métricas ao publicar
- Delete com modal de confirmação
- Calendário com bolinhas coloridas, fins de semana, datas festivas
- Sidebar Drawer com expand/collapse, swipe, estado persistente
- Tipografia Poppins

## API Endpoints
- Auth: /api/auth/register, /api/auth/login, /api/auth/logout, /api/auth/me
- Profile: /api/profile, /api/profile/sales-toggle
- Plan: /api/plan, /api/plan/upgrade, /api/plan/start-trial
- Inspirations: /api/inspirations/{pillar}
- Scripts: /api/scripts/generate, /api/scripts, /api/scripts/:id, /api/scripts/:id/status, /api/scripts/:id/schedule, /api/scripts/:id/checklist
- Calendar: /api/calendar, /api/calendar/day-counts, /api/calendar/:id
- Metrics: /api/metrics, /api/metrics/summary
- Dashboard: /api/dashboard
- Best Time: /api/best-time
