const COLORS = {
  Çevre: '--c-cevre',
  Eğitim: '--c-egitim',
  Hayvanlar: '--c-hayvan',
  Sağlık: '--c-saglik',
  'Sosyal Yardım': '--c-sosyal',
}

// Style for a `.cat` label or chip; categories added later by the admin use the primary color.
export const categoryStyle = (name) => ({ '--cc': `var(${COLORS[name] || '--primary'})` })
