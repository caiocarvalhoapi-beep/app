export const COLORS = {
  background: '#050805',
  surface: '#0C120C',
  surfaceElevated: '#131C13',
  border: '#1E2D1E',
  primary: '#39FF14',
  primaryHover: '#2BE80D',
  textMain: '#FFFFFF',
  textMuted: '#8A9A8A',
  calendarPlanned: '#3B82F6',
  calendarRecorded: '#EAB308',
  calendarEdited: '#F97316',
  calendarPublished: '#22C55E',
  error: '#EF4444',
  black: '#000000',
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
  { key: 'tecnico', name: 'Técnico', icon: 'school', description: 'Biomecânica e fisiologia', color: '#3B82F6' },
  { key: 'engracado', name: 'Engraçado', icon: 'happy', description: 'Memes e situações de academia', color: '#EAB308' },
  { key: 'motivacional', name: 'Motivacional', icon: 'flame', description: 'Disciplina e mindset', color: '#F97316' },
  { key: 'tutorial', name: 'Tutorial', icon: 'play-circle', description: 'Passo a passo de exercícios', color: '#22C55E' },
  { key: 'correcao', name: 'Correção', icon: 'checkmark-circle', description: 'Certo vs Errado', color: '#EF4444' },
  { key: 'venda', name: 'Venda/CTA', icon: 'megaphone', description: 'Calls to action diretos', color: '#A855F7' },
  { key: 'prova_social', name: 'Prova Social', icon: 'people', description: 'Depoimentos e resultados', color: '#EC4899' },
];
