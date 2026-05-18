export const GameConfig = {
  // Mundo
  TILE_SIZE: 16,
  MAP_WIDTH: 80,
  MAP_HEIGHT: 60,
  SCALE: 3,

  // Resolução do canvas
  GAME_WIDTH: 960,
  GAME_HEIGHT: 640,

  // Tempo
  DAY_LENGTH_MS: 300000,
  HOURS_PER_DAY: 24,
  START_HOUR: 7,
  NIGHT_START: 20,
  NIGHT_END: 6,

  // Estações (em dias)
  SEASON_LENGTH_DAYS: 7,
  SEASONS: ['Primavera', 'Verão', 'Outono', 'Inverno'],

  // Economia
  STARTING_MONEY: 500,
  CURRENCY_SYMBOL: 'G',

  // Culturas
  CROPS: {
    wheat:   { name: 'Trigo',    growTime: 60000,  seedCost: 10,  sellPrice: 25,  stages: 4, waterNeeded: true, color: 0xf0d060 },
    carrot:  { name: 'Cenoura', growTime: 90000,  seedCost: 15,  sellPrice: 40,  stages: 4, waterNeeded: true, color: 0xff7730 },
    tomato:  { name: 'Tomate',  growTime: 120000, seedCost: 20,  sellPrice: 60,  stages: 5, waterNeeded: true, color: 0xe03030 },
    corn:    { name: 'Milho',   growTime: 150000, seedCost: 30,  sellPrice: 80,  stages: 5, waterNeeded: true, color: 0xf8e040 },
    pumpkin: { name: 'Abóbora', growTime: 180000, seedCost: 50,  sellPrice: 130, stages: 5, waterNeeded: true, color: 0xf06820 },
  },

  // Animais
  ANIMALS: {
    chicken: { name: 'Galinha', productionTime: 120000, product: 'egg',  productValue: 15, feedCost: 5,  color: 0xfff8e0 },
    cow:     { name: 'Vaca',    productionTime: 180000, product: 'milk', productValue: 30, feedCost: 10, color: 0xf0ebe0 },
    sheep:   { name: 'Ovelha', productionTime: 240000, product: 'wool', productValue: 45, feedCost: 8,  color: 0xe8e8e8 },
  },

  // Inventário
  INVENTORY_SLOTS: 24,
  HOTBAR_SLOTS: 8,

  // Plots iniciais
  INITIAL_PLOTS: 12,

  // Ferramentas
  TOOLS: ['hand', 'hoe', 'watering_can', 'scythe', 'axe'],

  // Stamina
  MAX_STAMINA: 100,
  STAMINA_RECOVERY_RATE: 20, // por hora dormindo

  // Raio de interação (em pixels, escalonado)
  INTERACTION_RADIUS: 2 * 16 * 3,

  // Índices de tiles do tileset
  TILES: {
    GRASS: 0,
    DIRT: 1,
    WATER: 2,
    TILLED: 3,
    PATH: 4,
    WOOD_FLOOR: 5,
    STONE: 6,
    FENCE_H: 7,
    FENCE_V: 8,
    FENCE_CORNER: 9,
    GRASS_FLOWER: 10,
    FOREST: 11,
    SAND: 12,
    WALL: 13,
    DOOR: 14,
    EMPTY: -1,
  },
};
