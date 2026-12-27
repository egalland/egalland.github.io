// Stable character ids for saved preferences and the server. Rows are append-only.
export const cast = [
  { id: 'ziggy',   name: 'Ziggy',   light: '#98e693', dark: '#145663' },
  { id: 'nova',    name: 'Nova',    light: '#d89aff', dark: '#5c2caa' },
  { id: 'orbit',   name: 'Orbit',   light: '#6ccaff', dark: '#3048a5' },
  { id: 'mochi',   name: 'Mochi',   light: '#ffacb4', dark: '#a03270' },
  { id: 'disco',   name: 'Disco',   light: '#ffbf54', dark: '#922964' },
  { id: 'bulle',   name: 'Bulle',   light: '#81efe6', dark: '#166ca3' },
  { id: 'cosmo',   name: 'Cosmo',   light: '#bc96ff', dark: '#572483' },
  { id: 'pip',     name: 'Pip',     light: '#ffda80', dark: '#a74a20' },
  { id: 'paprika', name: 'Paprika', light: '#ff9276', dark: '#b52851' },
  { id: 'moka',    name: 'Moka',    light: '#ffa477', dark: '#7b374c' },
  { id: 'pixel',   name: 'Pixel',   light: '#60dfff', dark: '#383e99' },
  { id: 'lune',    name: 'Lune',    light: '#ffbbfa', dark: '#873d96' },
] as const

export function castIndex(id: unknown) {
  return cast.findIndex(c => c.id === id)
}
