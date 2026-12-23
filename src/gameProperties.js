// Properties the farm game (github.com/tractorste/AIFarmMap) reads from a feature, shown under
// "In the game" in the properties panel for the types they apply to. The game reads `key` and
// the option values, so never rename them. An empty value means the property isn't saved at all,
// and the game does what it always did.
//
//   kind     'select' (options: [value, label]), 'check' (true or nothing) or 'number'
//   types    the feature types it's shown for
//   when     shown only if this says yes (given the feature's properties)

export const GAME_PROPERTIES = [
  // Houses: what they're built of, as along Ulnaby Lane
  {
    key: 'walls', label: 'Walls', types: ['house'], kind: 'select',
    options: [['', 'Brick'], ['cobble', 'Cobble stones in mortar'], ['rubble', 'Rough squared stone']],
  },
  {
    key: 'upper', label: 'Upstairs and gables faced with', types: ['house'], kind: 'select',
    options: [['', 'The same as the walls'], ['render', 'White render'], ['cream_render', 'Cream render'], ['tile_hung', 'Hung tiles']],
  },
  {
    key: 'roof', label: 'Roof', types: ['house'], kind: 'select',
    options: [['', 'Dark grey tiles'], ['pantile', 'Red pantiles']],
  },

  // Roads and paths
  {
    key: 'middle', label: 'Down the middle', types: ['road'], kind: 'select',
    options: [['', 'Tarmac all across'], ['grass', 'Grass, with two wheel tracks']],
  },
  {
    key: 'kerb', label: 'Raised pavement with kerbs', types: ['footpath'], kind: 'check',
    help: 'Beside a lane. Where it ends, away from the main road, the village ends: 30 signs and street lamps.',
  },

  // Bike jumps: draw a line along the way you ride, set its type to Other
  {
    key: 'jump', label: 'Bike jump', types: ['other'], kind: 'select',
    options: [['', 'Not a jump'], ['kicker', 'Kicker (rises to its height at the end)'], ['landing', 'Landing (comes down from its height)']],
  },
  {
    key: 'height', label: 'Jump height (m)', types: ['other'], kind: 'number', step: 0.1, min: 0,
    placeholder: 'e.g. 2', when: p => p.jump,
  },
  {
    key: 'width', label: 'Jump width (m)', types: ['other'], kind: 'number', step: 0.5, min: 0,
    placeholder: '3', when: p => p.jump,
  },

  // Woods
  {
    key: 'grown', label: 'Grown since the LiDAR survey (m)', types: ['wood'], kind: 'number', step: 0.5, min: 0,
    placeholder: '0', help: 'Trees this much taller than the survey saw, and planted closer.',
  },
];

export function gamePropertiesFor(type, properties) {
  return GAME_PROPERTIES.filter(g => g.types.includes(type) && (!g.when || g.when(properties)));
}
