# KREATOR v3.0 - PRD

## Stack
- Frontend: React Native (Expo SDK 54) + expo-router + Poppins
- Backend: FastAPI + MongoDB
- IA: GPT 5.2 via Emergent LLM Key
- Auth: JWT + bcrypt

## Funcionalidades Completas

### Core
- Auth JWT com trial automático (7 dias)
- Dashboard com stats, toggle venda, ciclo semanal, notificações, trending
- 7 Pilares IA com inspirações e anti-repetição
- Tela do Pilar separada com inspirações + roteiros filtrados
- Sidebar Drawer com expand/collapse e swipe
- Tipografia Poppins

### Monetização (Free/PRO)
- Free: 5 roteiros/mês, 3 pilares, sem venda
- Trial: 7 dias PRO automático
- PRO: Ilimitado, 7 pilares, todas features
- PaywallModal com comparação Free vs PRO
- Contador de roteiros no dashboard

### Features PRO
- **Batch Mode**: Gera 5 roteiros da semana baseado no ciclo, auto-agenda
- **Teleprompter**: Tela escura full-screen com auto-scroll (3 velocidades)
- **Streak/Badges**: Contador de dias consecutivos (🔥7, ⚡14, 🏆30, 💎60, 👑90)
- **Banco de Hooks**: 12 ganchos testados com filtro por pilar e métrica
- **Relatório Mensal**: Total roteiros, publicados, taxa execução, pilares, engajamento

### Calendário Inteligente
- Vista mensal com bolinhas coloridas por status
- Fins de semana verdes, datas festivas com ícones
- Bloqueio de dias passados, alerta 3+ itens

### Roteiro Individual
- Status → Calendário integrado (date picker ao marcar Gravado)
- Sugestão de melhor horário
- Checklist de gravação com animação "Pronto para gravar!"
- Copiar roteiro, Teleprompter, Gerar Novo
- Delete com modal de confirmação
- Check-in de métricas ao publicar

### Notificações
- Datas festivas (5-14 dias antes)
- Fins de semana sem conteúdo (toda quinta)
- Roteiros parados 3+ dias
- Lembretes de publicação

### Trending
- 10 tópicos fitness curados
- 3 aleatórios por chamada
- Exclusivo PRO

## API Endpoints (37 total)
- Auth: register, login, logout, me
- Profile: update, sales-toggle
- Plan: get, upgrade, start-trial
- Inspirations: get by pillar
- Scripts: generate, list, get, status, schedule, checklist, delete
- Calendar: create, list, day-counts, update, delete
- Metrics: create, summary
- Dashboard: get
- Best Time: get
- Notifications: get, push-token
- Trending: get
- Batch: generate
- Streak: get
- Hooks: get (with filters)
- Report: monthly
