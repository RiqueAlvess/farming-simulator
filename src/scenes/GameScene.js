import { GameConfig } from '../config/GameConfig.js';
import { Player }          from '../entities/Player.js';
import { NPC }             from '../entities/NPC.js';
import { PlantingSystem }  from '../systems/PlantingSystem.js';
import { AnimalSystem }    from '../systems/AnimalSystem.js';
import { EconomySystem }   from '../systems/EconomySystem.js';
import { DayNightSystem }  from '../systems/DayNightSystem.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { SaveSystem }      from '../systems/SaveSystem.js';
import { ShopPanel }       from '../ui/ShopPanel.js';
import { DialogBox }       from '../ui/DialogBox.js';

const T  = GameConfig.TILE_SIZE;          // 16
const S  = GameConfig.SCALE;             // 3
const TS = T * S;                        // 48 — pixels por tile no mundo

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
    this.player      = null;
    this.systems     = {};
    this.npcs        = [];
    this._map        = null;
    this._layers     = {};
    this._plotPositions   = [];
    this._animalPositions = [];
    this._shopPanel  = null;
    this._dialogBox  = null;
    this._saveData   = null;
  }

  init(data) {
    this._saveData = data?.saveData || null;
  }

  create() {
    const mapW = GameConfig.MAP_WIDTH  * TS;
    const mapH = GameConfig.MAP_HEIGHT * TS;
    this.physics.world.setBounds(0, 0, mapW, mapH);

    this._buildMap();
    this._initSystems();
    this._createWorld();           // plots
    this._createPlayer();
    this._createNPCsAndAnimals();  // NPC merchant only; animals after save check
    this._initUI();
    this._setupEventListeners();
    this._loadSaveOrInit();        // loads or inits inventory/animals/etc.
    this.systems.save.startAutoSave();
  }

  // ─── Mapa procedural com Phaser Tilemap ─────────────────────────────────────

  _buildMap() {
    const W = GameConfig.MAP_WIDTH;
    const H = GameConfig.MAP_HEIGHT;
    const TILES = GameConfig.TILES;

    // Inicializa camadas como arrays 2D preenchidos com -1 (vazio)
    const ground   = this._fill2D(H, W, TILES.GRASS);
    const deco     = this._fill2D(H, W, -1);
    const builds   = this._fill2D(H, W, -1);
    const fences   = this._fill2D(H, W, -1);

    // ── Bordas: floresta ─────────────────────────────────────────────────────
    for (let r = 0; r < 8;  r++) for (let c = 0; c < W;  c++) ground[r][c] = TILES.FOREST;
    for (let r = 0; r < H;  r++) for (let c = 0; c < 7;  c++) ground[r][c] = TILES.FOREST;
    for (let r = 55; r < H; r++) for (let c = 0; c < W;  c++) ground[r][c] = TILES.FOREST;

    // ── Rio (borda leste) ────────────────────────────────────────────────────
    for (let r = 8; r < 55; r++) for (let c = 70; c < W; c++) ground[r][c] = TILES.WATER;

    // ── Caminho principal (vertical, cols 36-43) ─────────────────────────────
    for (let r = 8; r < 55; r++) for (let c = 36; c < 44; c++) ground[r][c] = TILES.PATH;

    // ── Caminho horizontal (rows 30-33) ─────────────────────────────────────
    for (let r = 30; r < 34; r++) for (let c = 7; c < 70; c++) ground[r][c] = TILES.PATH;

    // ── Zona de plantio (terra arada, cols 8-34, rows 34-54) ────────────────
    for (let r = 34; r < 54; r++) for (let c = 8; c < 34; c++) ground[r][c] = TILES.DIRT;

    // ── Piso do celeiro (cols 44-57, rows 16-29) ────────────────────────────
    for (let r = 17; r < 28; r++) for (let c = 46; c < 56; c++) ground[r][c] = TILES.WOOD_FLOOR;

    // ── Piso da loja (cols 56-69, rows 8-18) ────────────────────────────────
    for (let r = 9; r < 18; r++) for (let c = 57; c < 69; c++) ground[r][c] = TILES.STONE;

    // ── Flores aleatórias (semente fixada por consistência) ─────────────────
    let rng = 12345;
    const rand = () => { rng = (rng * 1664525 + 1013904223) & 0xffffffff; return (rng >>> 0) / 0xffffffff; };
    for (let r = 8; r < 55; r++)
      for (let c = 7; c < 70; c++)
        if (ground[r][c] === TILES.GRASS && rand() < 0.035) deco[r][c] = TILES.GRASS_FLOWER;

    // ── Celeiro ──────────────────────────────────────────────────────────────
    this._stampaBuilding(builds, 45, 15, 12, 14);

    // ── Loja ─────────────────────────────────────────────────────────────────
    this._stampaBuilding(builds, 56, 8, 14, 11);

    // ── Cercados de animais ──────────────────────────────────────────────────
    this._stampaFence(fences, 8,  34, 18, 8);   // galinhas
    this._stampaFence(fences, 8,  42, 10, 8);   // vaca
    this._stampaFence(fences, 20, 42, 10, 8);   // ovelha

    // ── Cria tilemap Phaser ──────────────────────────────────────────────────
    this._map = this.make.tilemap({ tileWidth: TS, tileHeight: TS, width: W, height: H });
    const tileset = this._map.addTilesetImage('tileset', 'tileset', TS, TS, 0, 0);

    const makeLayer = (name, data, depth, collision = []) => {
      const layer = this._map.createBlankLayer(name, tileset, 0, 0);
      layer.setDepth(depth);
      for (let r = 0; r < H; r++)
        for (let c = 0; c < W; c++)
          if (data[r][c] >= 0) layer.putTileAt(data[r][c], c, r);
      if (collision.length) layer.setCollision(collision);
      return layer;
    };

    this._layers.ground   = makeLayer('ground',   ground, 0,
      [TILES.FOREST, TILES.WATER]);
    this._layers.deco     = makeLayer('deco',     deco,   1);
    this._layers.builds   = makeLayer('builds',   builds, 5);
    this._layers.fences   = makeLayer('fences',   fences, 5);

    // Paredes e cercas são colisoras (qualquer tile não-vazio)
    this._layers.builds.setCollisionByExclusion([-1]);
    this._layers.fences.setCollisionByExclusion([-1]);

    // Guarda posições para plots e animais
    this._storePlotPositions();
    this._storeAnimalPositions();
  }

  _fill2D(rows, cols, val) {
    return Array.from({ length: rows }, () => Array(cols).fill(val));
  }

  _stampaBuilding(layer, col, row, w, h) {
    const TILES = GameConfig.TILES;
    for (let r = row; r < row + h; r++) {
      for (let c = col; c < col + w; c++) {
        const edge = r === row || r === row+h-1 || c === col || c === col+w-1;
        if (edge) layer[r][c] = TILES.WALL;
      }
    }
    // Porta central na borda sul
    const doorC = Math.floor(col + w / 2);
    layer[row + h - 1][doorC]     = TILES.DOOR;
    layer[row + h - 1][doorC + 1] = -1;
  }

  _stampaFence(layer, col, row, w, h) {
    const { FENCE_H, FENCE_V, FENCE_CORNER } = GameConfig.TILES;
    for (let r = row; r < row + h; r++) {
      for (let c = col; c < col + w; c++) {
        const top = r === row, bot = r === row+h-1;
        const lft = c === col, rgt = c === col+w-1;
        if ((top || bot) && (lft || rgt)) layer[r][c] = FENCE_CORNER;
        else if (top || bot)              layer[r][c] = FENCE_H;
        else if (lft || rgt)             layer[r][c] = FENCE_V;
      }
    }
    // Abre um portão na borda sul para o jogador entrar
    const gateC = Math.floor(col + w / 2);
    layer[row + h - 1][gateC] = -1;
  }

  _storePlotPositions() {
    // Grid 4×3 na zona de plantio
    const PLOT_COLS = 4, PLOT_ROWS = 3;
    const startC = 10, startR = 36;
    const gap = 2;   // tiles de espaço entre plots
    let id = 0;
    for (let r = 0; r < PLOT_ROWS; r++)
      for (let c = 0; c < PLOT_COLS; c++)
        this._plotPositions.push({
          id: `plot_${id++}`,
          x:  (startC + c * (1 + gap)) * TS,
          y:  (startR + r * (1 + gap)) * TS,
        });
  }

  _storeAnimalPositions() {
    this._animalPositions = [
      { x: 10 * TS, y: 35 * TS }, // galinha 1
      { x: 13 * TS, y: 35 * TS }, // galinha 2
      { x: 16 * TS, y: 35 * TS }, // galinha 3
      { x: 10 * TS, y: 43 * TS }, // vaca
      { x: 21 * TS, y: 43 * TS }, // ovelha
    ];
  }

  // ─── Sistemas ────────────────────────────────────────────────────────────────

  _initSystems() {
    const inv = new InventorySystem(this);
    const eco = new EconomySystem(this);
    const dn  = new DayNightSystem(this);
    const plt = new PlantingSystem(this);
    const ani = new AnimalSystem(this);
    const sav = new SaveSystem(this);

    this.systems = { inventory: inv, economy: eco, dayNight: dn, planting: plt, animal: ani, save: sav };

    eco.on('money-changed',  (g, d)  => this.events.emit('money-changed', g, d));
    dn.on('season-changed',  (idx)   => eco.onSeasonChanged(idx));
    dn.on('day-changed',     ({ day, season }) =>
      this.events.emit('show-toast', `Dia ${day} — ${GameConfig.SEASONS[season]}`));
    inv.on('inventory-changed', () => this.events.emit('inventory-changed'));
    inv.on('hotbar-changed',    (i)  => this.events.emit('hotbar-changed', i));
    sav.on ? void 0 : void 0; // SaveSystem não é EventEmitter, mas emite via scene
  }

  _createWorld() {
    this.systems.planting.initPlots(this._plotPositions);
  }

  _createPlayer() {
    const spawnX = 39 * TS + TS / 2;
    const spawnY = 47 * TS + TS / 2;
    this.player = new Player(this, spawnX, spawnY);

    // Colisão com layers do tilemap
    this.physics.add.collider(this.player.getSprite(), this._layers.ground);
    this.physics.add.collider(this.player.getSprite(), this._layers.builds);
    this.physics.add.collider(this.player.getSprite(), this._layers.fences);
  }

  _createNPCsAndAnimals() {
    // NPC mercador na loja
    const merchant = new NPC(this, 'merchant', 'Barnaby', 62 * TS, 13 * TS, 'merchant');
    this.npcs.push(merchant);
    // Animais são criados em _loadSaveOrInit para evitar dupla inicialização
  }

  _initUI() {
    this._shopPanel = new ShopPanel(this);
    this._dialogBox = new DialogBox(this);
  }

  _setupEventListeners() {
    this.events.on('game-saved', () => this.events.emit('show-toast', 'Jogo salvo!'));
  }

  _loadSaveOrInit() {
    const { inventory, economy, dayNight, planting, animal, save } = this.systems;

    if (this._saveData) {
      inventory.loadSaveData(this._saveData.inventory);
      economy.loadSaveData(this._saveData.economy);
      dayNight.loadSaveData(this._saveData.world);
      planting.loadSaveData(this._saveData.plots);
      // Animais do save (já têm posições salvas)
      animal.loadSaveData(this._saveData.animals);
      this.player.loadSaveData(this._saveData.player);
    } else {
      // Novo jogo — ferramentas padrão + animais padrão
      inventory.initDefaultTools();
      animal.initDefaultAnimals(this._animalPositions);
    }

    // Dispara atualização inicial da UI
    this.events.emit('inventory-changed');
    this.events.emit('money-changed', economy.gold, 0);
  }

  // ─── Loop principal ──────────────────────────────────────────────────────────

  update(time, delta) {
    if (!this.player) return;

    this.player.update(delta);
    this.systems.dayNight.update(delta);
    this.systems.planting.update(this.systems.dayNight.getGrowthModifier());
    this.systems.animal.update();

    this._handleInteraction();
    this._updateProximityHints();
  }

  _handleInteraction() {
    if (!this.player.isInteractPressed()) return;

    const px = this.player.x;
    const py = this.player.y;
    const R  = GameConfig.INTERACTION_RADIUS;

    // Fecha UI aberta
    if (this._shopPanel.visible) { this._shopPanel.close(); return; }
    if (this._dialogBox.visible)  { this._dialogBox.hide();  return; }

    // NPC próximo?
    for (const npc of this.npcs) {
      if (this._dist(npc.getCenterX(), npc.getCenterY(), px, py) <= R) {
        if (npc.role === 'merchant') this._shopPanel.open();
        else this._dialogBox.show(npc.name, 'Olá, fazendeiro! Como posso ajudar?');
        return;
      }
    }

    // Animal próximo?
    const nearAnimal = this.systems.animal.getNearestAnimal(px, py, R);
    if (nearAnimal) {
      const toolId = this.systems.inventory.getSelectedItem()?.id || 'hand';
      this.systems.animal.interact(nearAnimal.id, toolId);
      return;
    }

    // Canteiro próximo?
    const nearPlot = this.systems.planting.getNearestPlot(px, py, R);
    if (nearPlot) {
      const toolId = this.systems.inventory.getSelectedItem()?.id || 'hand';
      const ok = this.systems.planting.interact(nearPlot.plotId, toolId);
      if (!ok) {
        const msgs = {
          empty:   'Use a enxada para arar o canteiro.',
          tilled:  'Selecione uma semente no hotbar.',
          growing: nearPlot.watered ? 'Crescendo... aguarde.' : 'Precisa de água!',
          ready:   'Use a foice para colher!',
        };
        this.events.emit('show-toast', msgs[nearPlot.state] || '', 'warning');
      }
      return;
    }
  }

  _updateProximityHints() {
    const px = this.player.x;
    const py = this.player.y;
    const R  = GameConfig.INTERACTION_RADIUS;

    for (const npc of this.npcs) {
      npc.setInteractHintVisible(
        this._dist(npc.getCenterX(), npc.getCenterY(), px, py) <= R
      );
    }
  }

  _dist(ax, ay, bx, by) {
    const dx = ax - bx, dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }
}
