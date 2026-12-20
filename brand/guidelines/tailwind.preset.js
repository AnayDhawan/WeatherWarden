// tailwind.config.js (extend)
module.exports = {
  theme: { extend: {
    colors: { teal: { brand: '#0EA5B3' }, emerald: { brand: '#22C55E' }, charcoal: '#111827', offwhite: '#FAFAFA' },
    fontFamily: { sans: ['JetBrains Mono', 'ui-monospace', 'monospace'], mono: ['JetBrains Mono', 'ui-monospace', 'monospace'], display: ['Jersey 10', 'ui-monospace', 'monospace'] },
    backgroundImage: { 'brand-gradient': 'linear-gradient(135deg, #0EA5B3, #22C55E)' },
  } },
};
