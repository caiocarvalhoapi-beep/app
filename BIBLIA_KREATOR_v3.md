# 📖 BÍBLIA COMPLETA DO SISTEMA KREATOR v3.0
## Documento Técnico & Funcional Completo

---

# 1. VISÃO GERAL

## O que é o KREATOR?
KREATOR é um ecossistema completo powered by IA para **Personal Trainers** modernos. Funciona como um "Diretor de Criação" que organiza a voz do PT em roteiros de alta conversão para Instagram (Reels, Stories, Feed).

## Proposta de Valor
- Elimina o bloqueio criativo com 7 pilares de conteúdo
- Gera roteiros prontos para gravar com IA (GPT 5.2)
- Organiza a produção com calendário inteligente
- Acompanha métricas de performance
- Sistema de monetização Free/PRO com trial

## Stack Tecnológica
| Camada | Tecnologia |
|--------|-----------|
| Frontend | React Native (Expo SDK 54) + expo-router |
| Tipografia | Poppins (Google Fonts) — Regular, Medium, SemiBold, Bold |
| Backend | FastAPI (Python) + Uvicorn |
| Banco de Dados | MongoDB (Motor async) |
| IA | GPT 5.2 (OpenAI) via Emergent LLM Key |
| Auth | JWT + bcrypt |
| Navegação | Sidebar Drawer (lateral esquerda) + expo-router |
| Clipboard | expo-clipboard |
| Device ID | expo-application + expo-localization |

---

# 2. ARQUITETURA DE ARQUIVOS

## Backend
```
/app/backend/
├── .env                    # Variáveis de ambiente
├── requirements.txt        # Dependências Python
├── server.py               # API completa (1097 linhas)
└── tests/                  # Testes automatizados
```

## Frontend
```
/app/frontend/
├── app/
│   ├── _layout.tsx              # Root layout (Poppins + AuthProvider)
│   ├── index.tsx                # Tela de Login/Registro
│   ├── (tabs)/
│   │   ├── _layout.tsx          # Tabs + Sidebar Drawer
│   │   ├── dashboard.tsx        # Tela Início
│   │   ├── scripts.tsx          # Tela Roteiros (grid 3x3)
│   │   ├── legendas.tsx         # Tela Legendas (NEW)
│   │   ├── calendar.tsx         # Tela Calendário
│   │   ├── metrics.tsx          # Tela Métricas
│   │   └── profile.tsx          # Tela Perfil + Plano
│   ├── pillar-detail.tsx        # Detalhe do Pilar (inspirações)
│   ├── script-detail.tsx        # Detalhe do Roteiro
│   ├── teleprompter.tsx         # Teleprompter full-screen
│   └── hooks-bank.tsx           # Banco de Hooks
├── src/
│   ├── components/
│   │   ├── SidebarDrawer.tsx    # Navegação lateral
│   │   └── PaywallModal.tsx     # Modal de upgrade
│   ├── constants/
│   │   └── theme.ts             # Cores, pilares, status, nav
│   ├── context/
│   │   └── AuthContext.tsx       # Contexto de autenticação
│   ├── services/
│   │   └── api.ts               # Serviço HTTP
│   └── utils/
│       └── device.ts            # Device ID + Fingerprint
```

---

# 3. DESIGN SYSTEM

## Paleta de Cores
| Nome | Hex | Uso |
|------|-----|-----|
| Background | #F5F7FA | Fundo principal |
| Surface | #FFFFFF | Cards e superfícies |
| Primary | #10B981 | Ações principais, destaque |
| Primary Light | #D1FAE5 | Badges, backgrounds suaves |
| Primary Dark | #059669 | Texto sobre fundo claro |
| Text Main | #1F2937 | Textos principais |
| Text Secondary | #374151 | Corpo de texto |
| Text Muted | #6B7280 | Labels, legendas |
| Text Light | #9CA3AF | Placeholders, ícones inativos |
| Border | #E5E7EB | Bordas de cards |
| Error | #EF4444 | Erro, deletar |
| Error Light | #FEE2E2 | Background de erro |
| Weekend BG | #ECFDF5 | Fins de semana no calendário |

## Status (Cores do Calendário)
| Status | Cor | Hex |
|--------|-----|-----|
| Planejado | Azul | #3B82F6 |
| Gravado | Amarelo | #F59E0B |
| Editado | Laranja | #F97316 |
| Publicado | Verde | #10B981 |

## Tipografia (Poppins)
| Uso | Estilo | Tamanho |
|-----|--------|---------|
| Títulos (h1) | Poppins Bold | 24px, letter-spacing: -0.5 |
| Subtítulos (h2) | Poppins SemiBold | 17px, letter-spacing: -0.3 |
| Corpo | Poppins Regular | 14px, line-height: 1.5 |
| Labels/Badges | Poppins Medium | 11px, uppercase, spacing: 1.2 |
| Números grandes | Poppins Bold | 28px |

## Cards
- border-radius: 16px
- borderWidth: 1px, borderColor: #E5E7EB
- shadowColor: rgba(0,0,0,0.06)
- shadowOffset: { width: 0, height: 2 }
- shadowRadius: 8
- padding: 16px

---

# 4. NAVEGAÇÃO

## Sidebar Drawer (Lateral Esquerda)
- **Expandida**: 220px (ícone + label)
- **Recolhida**: 62px (apenas ícones)
- **Gesto**: Swipe direita para expandir, esquerda para recolher
- **Toggle**: Botão hambúrguer (☰) / seta (→)
- **Estado persistente**: Salvo no AsyncStorage
- **6 itens**: Início, Roteiros, Legendas, Calendário, Métricas, Perfil
- **Item ativo**: Fundo verde claro + barra lateral verde 4px

## Rotas
| Rota | Tela | Tipo |
|------|------|------|
| `/` | Login/Registro | Auth |
| `/(tabs)/dashboard` | Início | Tab |
| `/(tabs)/scripts` | Roteiros | Tab |
| `/(tabs)/legendas` | Legendas | Tab |
| `/(tabs)/calendar` | Calendário | Tab |
| `/(tabs)/metrics` | Métricas | Tab |
| `/(tabs)/profile` | Perfil | Tab |
| `/pillar-detail?key=X` | Detalhe do Pilar | Stack |
| `/script-detail?id=X` | Detalhe do Roteiro | Stack |
| `/teleprompter?id=X` | Teleprompter | Stack |
| `/hooks-bank` | Banco de Hooks | Stack |

---

# 5. SISTEMA DE AUTENTICAÇÃO

## Fluxo de Login
1. Usuário digita email + senha
2. POST `/api/auth/login` → valida bcrypt
3. Retorna JWT (24h access + 7d refresh)
4. Token salvo no AsyncStorage + cookies

## Fluxo de Registro (com Device ID)
1. Frontend captura `device_id` (Android ID / iOS identifierForVendor)
2. Frontend captura `fingerprint` (OS|versão|resolução|idioma|timezone)
3. POST `/api/auth/register` com device info
4. Backend verifica se device já usou trial:
   - **device_id** já existe na collection `device_trials` → FREE
   - **fingerprint** >85% similar (Jaccard) a um existente → FREE
   - **Novo device** → TRIAL (7 dias)
5. Salva device na collection `device_trials`
6. Retorna JWT + plano (trial ou free)

## Admin Seed
- Email: admin@kreator.com
- Senha: kreator2024
- Criado automaticamente no startup

---

# 6. SISTEMA DE MONETIZAÇÃO

## Planos

### FREE
- 5 roteiros/mês (contador reset no 1º dia)
- 3 pilares: Técnico, Tutorial, Motivacional
- Sem toggle de venda
- Sem inspirações IA
- Sem trending
- Sem batch/streak/hooks/report
- Legendas básicas

### TRIAL (7 dias)
- Ativado automaticamente no 1º registro (1 por device)
- Acesso completo PRO
- Badge "TRIAL · Xd" na Home
- Expira automaticamente → cai para FREE
- Anti-abuso: Device ID + Fingerprint similarity

### PRO (R$ 29,90/mês ou R$ 249,90/ano)
- Roteiros ilimitados
- 7 pilares completos
- 3 inspirações IA por pilar
- Toggle de venda ON/OFF
- Sugestão de melhor horário
- Check-in de métricas
- Calendário inteligente completo
- Trending (conteúdo em alta)
- Batch Mode (5-7 roteiros/semana)
- Teleprompter integrado
- Streak com badges
- Banco de Hooks testados
- Relatório mensal
- Legendas completas (5 estilos)

### UI de Monetização
- **Dashboard**: Contador "X/5 roteiros restantes" com barra (free)
- **Dashboard**: Badge PRO/TRIAL no card da semana
- **Alerta Semana 4**: Quando toggle OFF → "Considere ativar o modo venda"
- **PaywallModal**: Comparação Free vs PRO, botão "Começar 7 dias grátis"
- **Perfil → Meu Plano**: Badge, limites, botão upgrade
- **Paywall triggers**: Toggle venda, pilar PRO, trending, batch

---

# 7. OS 7 PILARES DE CONTEÚDO

| # | Pilar | Ícone | Cor | BG | Objetivo |
|---|-------|-------|-----|-----|----------|
| 1 | Técnico | 🎓 school | #3B82F6 | #DBEAFE | Autoridade |
| 2 | Engraçado | 😜 happy | #F59E0B | #FEF3C7 | Conexão |
| 3 | Motivacional | 🔥 flame | #F97316 | #FFEDD5 | Retenção |
| 4 | Tutorial | ▶️ play-circle | #10B981 | #D1FAE5 | Utilidade |
| 5 | Correção | ✅ checkmark-circle | #EF4444 | #FEE2E2 | Diferenciação |
| 6 | Venda/CTA | 📢 megaphone | #8B5CF6 | #EDE9FE | Conversão |
| 7 | Prova Social | 👥 people | #EC4899 | #FCE7F3 | Confiança |

**Free**: apenas 1, 3, 4 (Técnico, Motivacional, Tutorial)
**PRO**: todos os 7

---

# 8. CICLO DE VENDAS (4 SEMANAS)

| Semana | Foco | Pilares | Objetivo |
|--------|------|---------|----------|
| 1 | Autoridade + Conexão | Técnico + Engraçado | Atrair e identificar público |
| 2 | Valor + Confiança | Tutorial + Prova Social | Entregar valor, mostrar resultados |
| 3 | Desejo + Urgência | Motivacional + Correção | Criar desejo de transformação |
| 4 | Conversão | Venda/CTA + Prova Social | CTA direto, fechar vendas |

- Indicador visual na Home com barra de progresso (4 segmentos)
- Alerta na semana 4 se toggle de venda está OFF
- Batch Mode distribui pilares conforme a semana

---

# 9. TELAS DETALHADAS

## 9.1 Tela de Login/Registro (`index.tsx`)
- Logo KREATOR com ícone ⚡ verde
- Form com campos: email, senha (+ nome no registro)
- Toggle "Não tem conta? / Já tem conta?"
- Botão principal verde "Entrar" / "Criar Conta"
- Device ID capturado silenciosamente no registro
- Loading state com ActivityIndicator

## 9.2 Dashboard (`dashboard.tsx`)
- **Header**: "Olá, [nome]" + sino de notificações com badge + logo ⚡
- **Card Semana**: Badge "Semana X" + badge TRIAL/PRO + fase do ciclo + barra 4 segmentos
- **Alerta Semana 4**: Fundo amarelo quando toggle OFF
- **Contador Free**: "X/5 roteiros restantes" + barra + botão PRO
- **Toggle Venda**: Card com ícone megafone + switch iOS (bloqueado para free)
- **Stats Grid**: 4 cards (Roteiros, Publicados, Gravados, Hoje) com ícones coloridos
- **Ações Rápidas**: 3 botões (Novo Roteiro, Agenda, Métricas)
- **Trending** (PRO): Scroll horizontal com cards de tendências fitness
- **Trending Teaser** (Free): Card bloqueado com cadeado
- **Features PRO** (PRO): Grid 4 cards (Batch, Hooks, Streak, Relatório)
- **Recentes**: Lista de roteiros com status dot + badge

### Modais do Dashboard
- **Notificações**: Lista com ícones e prioridade (vermelho/amarelo/azul)
- **Streak**: Número grande + badges conquistadas (🔥⚡🏆💎👑)
- **Relatório Mensal**: Grid stats + pillar breakdown + engajamento
- **PaywallModal**: Comparação Free vs PRO

## 9.3 Roteiros (`scripts.tsx`)
- **Grid 3 colunas**: 7 cards compactos (ícone 38px + nome, sem descrição)
- Cada card navega para `/pillar-detail?key=X`
- **Lista "Todos os Roteiros"**: Dot status + pillar + topic + badge + seta

## 9.4 Detalhe do Pilar (`pillar-detail.tsx`)
- **Header**: ← voltar + nome do pilar + botão + criar
- **💡 Inspirações**: 3 cards com tema + badge "Reels" + botão "Usar"
  - Nunca repetem (anti-repetição no backend)
  - Botão refresh para novas inspirações
- **Form de Criação** (inline): Textarea tema + toggle venda + botão "Gerar Roteiro"
- **Meus Roteiros**: Lista filtrada por pilar

## 9.5 Detalhe do Roteiro (`script-detail.tsx`)
- **Header**: ← voltar + nome pilar + 🗑️ deletar
- **Badge status** + badge venda
- **Card agendamento**: "📅 Agendado para DD/MM às HH:mm" + botão "Alterar data"
- **Status Progress**: 4 botões (Planejado → Gravado → Editado → Publicado)
  - **Gravado/Editado**: Abre date picker com calendário
  - **Publicado**: Abre check-in de métricas
- **Checklist** (5 itens): Iluminação, Áudio, Enquadramento, Lente, Cenário
  - Animação "✅ Pronto para gravar!" quando tudo marcado (scale bounce)
- **Conteúdo do Roteiro**: Card com texto formatado
- **3 Ações**: Copiar (clipboard) | Teleprompter | Gerar Novo

### Date Picker Modal
- Calendário mensal com navegação
- Dias passados bloqueados (opacity 0.3)
- Fins de semana com fundo verde claro
- Badge com contagem de itens por dia
- Alerta se dia tem 3+ roteiros
- Seletor de horário com 4 opções (sugestão IA pré-selecionada)
- Horários variam por dia: seg-sex (06/12/18/20h), sáb (09/11/16/19h), dom (10/14/17/20h)

### Metrics Check-in Modal
- 6 campos: Views, Curtidas, Comentários, Salvos, DMs, Vendas
- Botão "Publicar e Salvar Métricas"

### Delete Modal
- Ícone lixeira em vermelho
- Título + descrição
- Botões: Cancelar (cinza) | Excluir (vermelho)

## 9.6 Legendas (`legendas.tsx`)
- **Header**: Título + subtítulo + botão + criar
- **"Como funciona"**: 4 passos (colar texto → duração → estilo → copiar SRT)
- **Lista "Minhas Legendas"**: Cards com preview + meta (duração, estilo, segmentos)

### Create Modal
- Textarea para colar texto do roteiro
- Input de duração (segundos)
- 5 estilos: Básico, Karaokê, Bloco, Minimalista, Bold Impact
- Botão "Gerar Legendas"

### Detail Modal
- Meta (duração, estilo, segmentos)
- Lista de segmentos com timestamps (MM:SS → texto)
- Botão "Copiar SRT" com feedback "Copiado!"

## 9.7 Calendário (`calendar.tsx`)
- **Legenda**: 4 dots coloridos com labels
- **Navegação mensal**: ← mês → com nome do mês
- **Grid**: 7 colunas (D S T Q Q S S)
  - Fins de semana com fundo verde claro (#ECFDF5)
  - Hoje com fundo verde (#D1FAE5) + número bold
  - Dias passados com opacity 0.4, não clicáveis
  - Datas festivas com ícone (🎄🎆💝 etc.)
  - Dots coloridos por status dos itens
- **Alerta 3+ itens**: Ao selecionar dia lotado
- **Lista "Itens do Mês"**: Cards com barra colorida + título + data/hora + botão avançar + deletar

### Add Modal
- Data selecionada com badge
- Input título
- Scroll horizontal de pilares para selecionar
- Botão "Adicionar"

## 9.8 Métricas (`metrics.tsx`)
- **3 Stats**: Total Roteiros, Taxa Execução (%), Taxa Publicação (%)
- **Funil de Produção**: 4 barras (Planejados → Gravados → Editados → Publicados)
- **Pilares Mais Usados**: Barras horizontais com contagem
- **Engajamento**: Grid 6 cards (Views, Curtidas, Comentários, Salvos, DMs, Vendas)

## 9.9 Perfil (`profile.tsx`)
- **Card Usuário**: Avatar verde + nome + email + botão editar
- **Form Edição**: Nome, Especialidade, Meta Mensal, Instagram
- **Meu Plano**: Badge (FREE/TRIAL/PRO) + limites + botão upgrade
- **Ciclo de Vendas**: 4 semanas com descrição
- **Os 7 Pilares**: Lista com emoji + nome + propósito
- **Logout**: Botão vermelho com confirmação
- **Versão**: KREATOR v3.0

## 9.10 Teleprompter (`teleprompter.tsx`)
- **Tela escura full-screen** (StatusBar hidden)
- Texto grande (28px SemiBold) centralizado
- **Linha guia verde** a 40% da altura
- **Auto-scroll** com Animated.timing
- **3 velocidades**: Lento (80ms/line), Médio (50ms), Rápido (30ms)
- **Controles**: Close, Speed toggle, Reset, Play/Pause

## 9.11 Banco de Hooks (`hooks-bank.tsx`)
- **Filtros horizontais**: Por pilar (8 chips) + por métrica (4 chips)
- **12 hooks curados** com:
  - Badge do pilar (cor + nome)
  - Score (0-100)
  - Texto do hook em itálico
  - Métrica forte (views/saves/DMs)
  - Botão "Usar" → navega para pillar-detail

---

# 10. API COMPLETA (42 ENDPOINTS)

## Auth (4)
```
POST /api/auth/register    → Registro + device ID anti-abuso
POST /api/auth/login       → Login + JWT
POST /api/auth/logout      → Logout (delete cookies)
GET  /api/auth/me          → Dados do usuário + plan info
```

## Profile (2)
```
PUT /api/profile           → Atualizar perfil
PUT /api/profile/sales-toggle → Toggle venda (PRO only)
```

## Plan (3)
```
GET  /api/plan             → Info do plano atual
POST /api/plan/upgrade     → Upgrade para PRO
POST /api/plan/start-trial → Iniciar trial
```

## Inspirations (1)
```
GET /api/inspirations/{pillar} → 3 inspirações (anti-repetição)
```

## Scripts (7)
```
POST /api/scripts/generate          → Gerar roteiro com IA
GET  /api/scripts                   → Listar roteiros
GET  /api/scripts/{id}              → Detalhe do roteiro
PUT  /api/scripts/{id}/status       → Atualizar status + agendar
PUT  /api/scripts/{id}/schedule     → Reagendar
PUT  /api/scripts/{id}/checklist    → Atualizar checklist
DELETE /api/scripts/{id}            → Deletar roteiro + calendar items
```

## Calendar (4)
```
POST /api/calendar             → Criar item
GET  /api/calendar             → Listar items (filtro por mês)
GET  /api/calendar/day-counts  → Contagem por dia
PUT  /api/calendar/{id}        → Atualizar item
DELETE /api/calendar/{id}      → Deletar item
```

## Metrics (2)
```
POST /api/metrics          → Criar métrica (check-in)
GET  /api/metrics/summary  → Resumo de métricas
```

## Dashboard (1)
```
GET /api/dashboard → Stats + recentes + plano + semana
```

## Best Time (1)
```
GET /api/best-time?date=YYYY-MM-DD → Sugestão de horário
```

## Notifications (2)
```
GET /api/notifications         → Lista contextual
PUT /api/notifications/push-token → Salvar token push
```

## Trending (1)
```
GET /api/trending → 3 tendências fitness (PRO only)
```

## Batch (1)
```
POST /api/batch/generate → 5 roteiros + auto-calendar (PRO only)
```

## Streak (1)
```
GET /api/streak → Dias consecutivos + badges
```

## Hooks (1)
```
GET /api/hooks?pillar=X&sort_by=Y → Banco de hooks filtrados (PRO only)
```

## Report (1)
```
GET /api/report/monthly?month=YYYY-MM → Relatório mensal (PRO only)
```

## Subtitles (5)
```
POST /api/subtitles/transcribe         → Gerar SRT de texto
POST /api/subtitles/from-script/{id}   → SRT de roteiro existente
GET  /api/subtitles                    → Listar legendas
GET  /api/subtitles/{id}               → Detalhe da legenda
DELETE /api/subtitles/{id}             → Deletar legenda
```

---

# 11. COLLECTIONS MONGODB

```
users           → Contas (email, password_hash, plan, device_id, sales_mode...)
scripts         → Roteiros (pillar, content, status, checklist, scheduled_date/time...)
calendar_items  → Itens do calendário (title, date, time, pillar, status, script_id...)
metrics         → Métricas de engajamento (views, likes, comments, saves, dms, sales...)
subtitles       → Legendas (text, duration, style, segments, srt...)
used_topics     → Anti-repetição de inspirações (user_id, pillar, topic)
device_trials   → Anti-abuso de trial (device_id, fingerprint, user_id)
```

---

# 12. SISTEMA ANTI-REPETIÇÃO

## Inspirações
- Pool de 10 temas por pilar (70 total)
- Ao exibir, verifica `used_topics` para aquele user+pilar
- Remove temas já exibidos
- Se pool esgotado, reseta e recicla
- Garante 3 inspirações sempre únicas

## Roteiros IA
- Ao gerar, salva o tema em `used_topics`
- Prompt da IA recebe instruções explícitas de não repetir
- Temas livres são rastreados para evitar duplicação

---

# 13. SISTEMA DE NOTIFICAÇÕES

### Tipos
| Tipo | Prioridade | Quando |
|------|-----------|--------|
| Datas festivas | Alta | 5-14 dias antes |
| Fins de semana vazios | Média | Toda quinta-feira |
| Roteiro parado | Baixa | Planejado há 3+ dias |
| Hora de publicar | Alta | Itens agendados para hoje |

### Datas Festivas Monitoradas
- 01/01 Ano Novo, 14/02 Carnaval, 08/03 Dia da Mulher
- 11/05 Dia das Mães, 12/06 Dia dos Namorados, 10/08 Dia dos Pais
- 12/10 Dia das Crianças, 29/11 Black Friday, 25/12 Natal

---

# 14. TRENDING (CONTEÚDO EM ALTA)

### 10 Tópicos Fitness Curados
1. Treino 12-3-30 viral (Técnico)
2. Desafio 75 Hard (Motivacional)
3. Treino em casa pós-férias (Tutorial)
4. Mitos sobre creatina (Técnico)
5. Antes e depois 90 dias (Prova Social)
6. Erros no leg press (Correção)
7. Receitas fit para Páscoa (Engraçado)
8. Treino para emagrecer rápido (Técnico)
9. Yoga para quem treina pesado (Tutorial)
10. Black Friday fitness (Venda)

- 3 aleatórios por chamada
- Exclusivo PRO
- Free vê teaser bloqueado

---

# 15. FEATURES PRO DETALHADAS

## Batch Mode
- Gera 5 roteiros baseados na semana do ciclo
- Auto-agenda no calendário com horários inteligentes
- Distribui pilares conforme o foco da semana

## Teleprompter
- Tela preta, texto branco 28px, auto-scroll
- Linha guia verde a 40%
- 3 velocidades (Lento/Médio/Rápido)
- Play/Pause/Reset

## Streak
- Conta dias consecutivos com conteúdo publicado
- 5 badges: 🔥7d, ⚡14d, 🏆30d, 💎60d, 👑90d
- Motivacional se streak = 0

## Banco de Hooks
- 12 hooks curados com score (0-100)
- Filtros por pilar e métrica
- Botão "Usar" navega para pilar

## Relatório Mensal
- Total roteiros, publicados, taxa execução
- Breakdown por pilar
- Engajamento (views, likes, DMs, vendas)

---

# 16. SISTEMA DE LEGENDAS

## Fluxo (sem usar créditos IA)
1. Usuário cola texto do roteiro
2. Define duração do vídeo (em segundos)
3. Escolhe estilo (5 opções)
4. Backend divide texto em segmentos (6 palavras cada)
5. Calcula timestamps proporcionais à duração
6. Gera formato SRT padrão
7. Usuário copia e usa no editor de vídeo

## 5 Estilos
1. **Básico**: Texto branco com sombra
2. **Karaokê**: Palavra por palavra
3. **Bloco**: Frase inteira
4. **Minimalista**: Fonte fina, canto
5. **Bold Impact**: Grande, centro

## Formato SRT Gerado
```
1
00:00:00,000 --> 00:00:06,000
Olá pessoal hoje vamos falar sobre

2
00:00:06,000 --> 00:00:12,000
agachamento correto muita gente faz errado
```

---

# 17. PROTEÇÃO ANTI-ABUSO

## Device ID
- Android: `Application.getAndroidId()`
- iOS: `Application.getIosIdForVendorAsync()`
- Web: `navigator.userAgent` fallback

## Fingerprint
- Combina: OS | versão | resolução | idioma | timezone
- Exemplo: `android|14|1080x2400|pt|America/Sao_Paulo`

## Verificação
- Similaridade Jaccard: `|A ∩ B| / |A ∪ B|`
- Score >85% → bloqueia trial
- 1 trial por device (collection `device_trials`)

---

# 18. VARIÁVEIS DE AMBIENTE

## Backend (.env)
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=kreator_db
EMERGENT_LLM_KEY=sk-emergent-...
JWT_SECRET=a1b2c3d4...
ADMIN_EMAIL=admin@kreator.com
ADMIN_PASSWORD=kreator2024
```

## Frontend (.env)
```
EXPO_PUBLIC_BACKEND_URL=https://...
EXPO_PACKAGER_PROXY_URL=...
EXPO_PACKAGER_HOSTNAME=...
```

---

# 19. PENDÊNCIAS PARA PRODUÇÃO

| Item | Status | Dependência |
|------|--------|-------------|
| Pagamento real (Stripe/RevenueCat) | ❌ | Integração de pagamento |
| Instagram API (Meta Graph) | ❌ | Meta Developer Account + Review |
| Firebase SMS verificação | ❌ | Projeto Firebase com billing |
| Push Notifications reais | ❌ | expo-notifications + servidor push |
| Whisper API (transcrição de áudio) | ❌ | Custo por minuto de áudio |
| FFmpeg (renderização de vídeo) | ❌ | Backend com processamento pesado |

---

# 20. MÉTRICAS DO PROJETO

| Métrica | Valor |
|---------|-------|
| Total de arquivos | 19 (.tsx/.ts) + server.py |
| Endpoints API | 42 |
| Collections MongoDB | 7 |
| Telas frontend | 13 |
| Componentes | 2 (Sidebar + Paywall) |
| Linhas backend | ~1100 |
| Features implementadas | ~85% do roadmap original |

---

*KREATOR v3.0 — Documento gerado automaticamente*
*Última atualização: Abril 2026*
