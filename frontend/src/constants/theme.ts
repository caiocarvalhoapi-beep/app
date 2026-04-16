export const COLORS = {
  background: '#F5F7FA',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  primary: '#10B981',
  primaryLight: '#D1FAE5',
  primaryDark: '#059669',
  textMain: '#1F2937',
  textSecondary: '#374151',
  textMuted: '#6B7280',
  textLight: '#9CA3AF',
  calendarPlanned: '#3B82F6',
  calendarRecorded: '#F59E0B',
  calendarEdited: '#F97316',
  calendarPublished: '#10B981',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  black: '#000000',
  white: '#FFFFFF',
  weekendBg: '#ECFDF5',
  shadow: 'rgba(0, 0, 0, 0.06)',
};

export const STATUS_COLORS: Record<string, string> = {
  planejado: COLORS.calendarPlanned,
  gravado: COLORS.calendarRecorded,
  editado: COLORS.calendarEdited,
  publicado: COLORS.calendarPublished,
};

export const STATUS_LABELS: Record<string, string> = {
  planejado: 'Planejado',
  gravado: 'Gravado',
  editado: 'Editado',
  publicado: 'Publicado',
};

export const PILLARS = [
  { key: 'tecnico', name: 'Técnico', icon: 'school', iconFilled: 'school', description: 'Biomecânica e fisiologia', color: '#3B82F6', bgColor: '#DBEAFE', emoji: '🎓' },
  { key: 'engracado', name: 'Engraçado', icon: 'happy', iconFilled: 'happy', description: 'Memes e situações de academia', color: '#F59E0B', bgColor: '#FEF3C7', emoji: '😜' },
  { key: 'motivacional', name: 'Motivacional', icon: 'flame', iconFilled: 'flame', description: 'Disciplina e mindset', color: '#F97316', bgColor: '#FFEDD5', emoji: '🔥' },
  { key: 'tutorial', name: 'Tutorial', icon: 'play-circle', iconFilled: 'play-circle', description: 'Passo a passo de exercícios', color: '#10B981', bgColor: '#D1FAE5', emoji: '▶️' },
  { key: 'correcao', name: 'Correção', icon: 'checkmark-circle', iconFilled: 'checkmark-circle', description: 'Certo vs Errado', color: '#EF4444', bgColor: '#FEE2E2', emoji: '✅' },
  { key: 'venda', name: 'Venda/CTA', icon: 'megaphone', iconFilled: 'megaphone', description: 'Calls to action diretos', color: '#8B5CF6', bgColor: '#EDE9FE', emoji: '📢' },
  { key: 'prova_social', name: 'Prova Social', icon: 'people', iconFilled: 'people', description: 'Depoimentos e resultados', color: '#EC4899', bgColor: '#FCE7F3', emoji: '👥' },
];

export const FESTIVE_DATES: Record<string, { label: string; icon: string }> = {
  '01-01': { label: 'Ano Novo', icon: '🎆' },
  '02-14': { label: 'Carnaval', icon: '🎭' },
  '03-08': { label: 'Dia da Mulher', icon: '💐' },
  '05-11': { label: 'Dia das Mães', icon: '💝' },
  '06-12': { label: 'Dia dos Namorados', icon: '❤️' },
  '08-10': { label: 'Dia dos Pais', icon: '👨' },
  '10-12': { label: 'Dia das Crianças', icon: '🧒' },
  '11-29': { label: 'Black Friday', icon: '🏷️' },
  '12-25': { label: 'Natal', icon: '🎄' },
};

export const NAV_ITEMS = [
  { key: 'dashboard', label: 'Início', icon: 'home-outline', iconActive: 'home' },
  { key: 'scripts', label: 'Roteiros', icon: 'document-text-outline', iconActive: 'document-text' },
  { key: 'legendas', label: 'Legendas', icon: 'text-outline', iconActive: 'text' },
  { key: 'calendar', label: 'Calendário', icon: 'calendar-outline', iconActive: 'calendar' },
  { key: 'metrics', label: 'Métricas', icon: 'bar-chart-outline', iconActive: 'bar-chart' },
  { key: 'profile', label: 'Perfil', icon: 'person-outline', iconActive: 'person' },
];
