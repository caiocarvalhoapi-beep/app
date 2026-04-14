export const COLORS = {
  background: '#F9FAFB',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  primary: '#10B981',
  primaryLight: '#D1FAE5',
  primaryDark: '#059669',
  textMain: '#111827',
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

export const STATUS_ICONS: Record<string, string> = {
  planejado: 'document-text-outline',
  gravado: 'videocam-outline',
  editado: 'color-wand-outline',
  publicado: 'checkmark-circle',
};

export const PILLARS = [
  { key: 'tecnico', name: 'Técnico', icon: 'school', description: 'Biomecânica e fisiologia', color: '#3B82F6', emoji: '🧠' },
  { key: 'engracado', name: 'Engraçado', icon: 'happy', description: 'Memes e situações de academia', color: '#F59E0B', emoji: '😂' },
  { key: 'motivacional', name: 'Motivacional', icon: 'flame', description: 'Disciplina e mindset', color: '#F97316', emoji: '🔥' },
  { key: 'tutorial', name: 'Tutorial', icon: 'play-circle', description: 'Passo a passo de exercícios', color: '#10B981', emoji: '📹' },
  { key: 'correcao', name: 'Correção', icon: 'checkmark-circle', description: 'Certo vs Errado', color: '#EF4444', emoji: '✅' },
  { key: 'venda', name: 'Venda/CTA', icon: 'megaphone', description: 'Calls to action diretos', color: '#8B5CF6', emoji: '💰' },
  { key: 'prova_social', name: 'Prova Social', icon: 'people', description: 'Depoimentos e resultados', color: '#EC4899', emoji: '⭐' },
];

export const FESTIVE_DATES: Record<string, { label: string; icon: string }> = {
  '01-01': { label: 'Ano Novo', icon: '🎆' },
  '02-14': { label: 'Carnaval', icon: '🎭' },
  '03-08': { label: 'Dia da Mulher', icon: '💐' },
  '04-21': { label: 'Tiradentes', icon: '🇧🇷' },
  '05-11': { label: 'Dia das Mães', icon: '💝' },
  '06-12': { label: 'Dia dos Namorados', icon: '❤️' },
  '08-10': { label: 'Dia dos Pais', icon: '👨' },
  '09-07': { label: 'Independência', icon: '🇧🇷' },
  '10-12': { label: 'Dia das Crianças', icon: '🧒' },
  '11-29': { label: 'Black Friday', icon: '🏷️' },
  '12-25': { label: 'Natal', icon: '🎄' },
};

export const BEST_TIMES = {
  weekday: ['06:00', '12:00', '18:00', '20:00'],
  saturday: ['09:00', '11:00', '16:00', '19:00'],
  sunday: ['10:00', '14:00', '17:00', '20:00'],
};
