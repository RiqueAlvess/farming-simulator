import { GameConfig } from '../config/GameConfig.js';

const SLOT_SIZE = 50;

export class HUD {
  constructor(scene) {
    this.scene   = scene;  // UIScene
    this._els    = {};
    this._hotbarSlots = [];
    this._toasts = [];
  }

  /** Cria todos os elementos visuais do HUD */
  create() {
    this._createTopBar();
    this._createHotbar();
    this._createStaminaBar();
    this._setupEventListeners();
  }

  // ─── Barra superior ─────────────────────────────────────────────────────────

  _createTopBar() {
    const { GAME_WIDTH } = GameConfig;
    const H = 34;

    this.scene.add.rectangle(GAME_WIDTH / 2, H / 2, GAME_WIDTH, H, 0x100800, 0.86)
      .setScrollFactor(0).setDepth(200);

    this._els.dayText = this._txt(10, H / 2, 'Dia 1', 13, '#ffd700', 'bold', [0, 0.5]);
    this._els.seasonText = this._txt(76, H / 2, 'Primavera', 12, '#88ff88', '', [0, 0.5]);
    this._els.clockText  = this._txt(200, H / 2, '07:00', 12, '#aaddff', '', [0, 0.5]);
    this._els.toolText   = this._txt(GAME_WIDTH / 2, H / 2, '', 11, '#dddddd', '', [0.5, 0.5]);
    this._els.goldText   = this._txt(GAME_WIDTH - 10, H / 2, '500G', 14, '#ffd700', 'bold', [1, 0.5]);
  }

  // ─── Hotbar ──────────────────────────────────────────────────────────────────

  _createHotbar() {
    const { GAME_WIDTH, GAME_HEIGHT, HOTBAR_SLOTS } = GameConfig;
    const totalW = HOTBAR_SLOTS * SLOT_SIZE;
    const startX = (GAME_WIDTH - totalW) / 2;
    const barY   = GAME_HEIGHT - SLOT_SIZE - 28;

    // Fundo do hotbar
    this.scene.add.rectangle(GAME_WIDTH / 2, barY + SLOT_SIZE / 2 + 2, totalW + 18, SLOT_SIZE + 14, 0x100800, 0.88)
      .setStrokeStyle(1, 0x6a4a20).setScrollFactor(0).setDepth(200);

    for (let i = 0; i < HOTBAR_SLOTS; i++) {
      const cx = startX + i * SLOT_SIZE + SLOT_SIZE / 2;
      const cy = barY + SLOT_SIZE / 2;

      const bg = this.scene.add.rectangle(cx, cy, SLOT_SIZE - 4, SLOT_SIZE - 4, 0x2a1a08)
        .setStrokeStyle(1, 0x6a4a20).setScrollFactor(0).setDepth(201).setInteractive({ useHandCursor: true });

      bg.on('pointerdown', () => this.scene.events.emit('hotbar-click', i));

      const numLbl = this._txt(cx - SLOT_SIZE / 2 + 4, cy - SLOT_SIZE / 2 + 3, `${i + 1}`, 9, '#555', '', [0, 0]);
      numLbl.setDepth(202);

      const icon = this.scene.add.circle(cx, cy - 5, 15, 0x444444, 0)
        .setScrollFactor(0).setDepth(202);

      const iconLbl = this._txt(cx, cy - 5, '', 9, '#fff', '', [0.5, 0.5]);
      iconLbl.setDepth(203);

      const qtyLbl  = this._txt(cx + SLOT_SIZE / 2 - 3, cy + SLOT_SIZE / 2 - 5, '', 10, '#ffdd88', '', [1, 1]);
      qtyLbl.setDepth(203);

      this._hotbarSlots.push({ bg, icon, iconLbl, qtyLbl });
    }
  }

  // ─── Barra de stamina ────────────────────────────────────────────────────────

  _createStaminaBar() {
    const { GAME_WIDTH, GAME_HEIGHT } = GameConfig;
    const y = GAME_HEIGHT - 15;

    this._txt(GAME_WIDTH / 2 - 88, y, 'Stamina:', 10, '#999', '', [0, 0.5]).setDepth(201);

    this.scene.add.rectangle(GAME_WIDTH / 2 + 12, y, 120, 10, 0x222222)
      .setScrollFactor(0).setDepth(201);

    this._els.staminaBar  = this.scene.add.rectangle(GAME_WIDTH / 2 + 12 - 60, y, 120, 10, 0x44aa44)
      .setOrigin(0, 0.5).setScrollFactor(0).setDepth(202);
    this._els.staminaText = this._txt(GAME_WIDTH / 2 + 78, y, '100/100', 10, '#88dd88', '', [0, 0.5]);
    this._els.staminaText.setDepth(202);
  }

  // ─── Listeners de eventos ────────────────────────────────────────────────────

  _setupEventListeners() {
    // Todos os eventos chegam via UIScene.events (encaminhados pelo bridge)
    this.scene.events.on('show-toast',        this.showToast,       this);
    this.scene.events.on('money-changed',     this._onMoneyChanged, this);
    this.scene.events.on('inventory-changed', this._refreshHotbar,  this);
    this.scene.events.on('hotbar-changed',    this._refreshHotbar,  this);
  }

  _onMoneyChanged(gold /*, delta */) {
    if (!this._els.goldText) return;
    this._els.goldText.setText(`${gold}${GameConfig.CURRENCY_SYMBOL}`);
    this.scene.tweens.add({
      targets: this._els.goldText,
      scaleX: { from: 1.35, to: 1 }, scaleY: { from: 1.35, to: 1 },
      duration: 280, ease: 'Back.easeOut',
    });
  }

  // ─── Refresh hotbar ──────────────────────────────────────────────────────────

  _refreshHotbar() {
    const gs  = this.scene.scene.get('GameScene');
    const inv = gs?.systems?.inventory;
    if (!inv) return;

    this._hotbarSlots.forEach((slot, i) => {
      const item = inv.hotbar[i];
      if (item) {
        const def   = inv.getItemDef(item.id);
        const abbr  = (def?.name || item.id).slice(0, 4).toUpperCase();
        const color = this._itemColor(item.id);
        slot.icon.setFillStyle(color, 0.88);
        slot.iconLbl.setText(abbr);
        slot.qtyLbl.setText(item.qty > 1 ? `${item.qty}` : '');
      } else {
        slot.icon.setFillStyle(0x444444, 0);
        slot.iconLbl.setText('');
        slot.qtyLbl.setText('');
      }
      // Destaque do slot selecionado
      const selected = i === inv.selectedHotbarSlot;
      slot.bg.setStrokeStyle(selected ? 2 : 1, selected ? 0xffffff : 0x6a4a20);
    });

    const sel = inv.getSelectedItem();
    this._els.toolText?.setText(sel?.def?.name || '');
  }

  _itemColor(id) {
    const fixed = {
      hand: 0xffddaa, hoe: 0xaa8844, watering_can: 0x4488ff,
      scythe: 0xdddddd, axe: 0xaa6622, animal_feed: 0xddaa66,
      egg: 0xffffaa, milk: 0xeeeeff, wool: 0xe8e8e8,
    };
    if (fixed[id]) return fixed[id];
    if (id.startsWith('seed_')) return 0x88cc44;
    return GameConfig.CROPS[id]?.color || 0x8888ff;
  }

  // ─── Update por frame ────────────────────────────────────────────────────────

  update() {
    const gs = this.scene.scene.get('GameScene');
    if (!gs?.systems) return;

    const { dayNight, economy } = gs.systems;
    const player = gs.player;

    if (dayNight) {
      this._els.dayText?.setText(`Dia ${dayNight.day}`);
      this._els.seasonText?.setText(dayNight.getCurrentSeason());
      this._els.clockText?.setText(dayNight.getTimeString());
    }
    if (economy) {
      this._els.goldText?.setText(`${economy.gold}${GameConfig.CURRENCY_SYMBOL}`);
    }
    if (player) {
      const ratio = player.stamina / GameConfig.MAX_STAMINA;
      if (this._els.staminaBar) {
        this._els.staminaBar.setScale(ratio, 1);
        this._els.staminaBar.setFillStyle(ratio > 0.5 ? 0x44aa44 : ratio > 0.2 ? 0xaaaa00 : 0xaa2222);
      }
      this._els.staminaText?.setText(`${Math.ceil(player.stamina)}/${GameConfig.MAX_STAMINA}`);
    }
  }

  // ─── Toast ───────────────────────────────────────────────────────────────────

  showToast(message, type = 'info') {
    const { GAME_WIDTH } = GameConfig;
    const offsetY = 44 + this._toasts.length * 30;
    const borderColors = { info: '#5aaa3c', error: '#e05050', warning: '#e0a030' };
    const bc = borderColors[type] || borderColors.info;

    const t = this.scene.add.text(GAME_WIDTH - 14, offsetY, message, {
      fontSize: '12px', color: '#fff',
      backgroundColor: '#000000cc',
      padding: { x: 10, y: 5 },
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(999);

    this._toasts.push(t);

    this.scene.tweens.add({
      targets: t,
      alpha: { from: 1, to: 0 },
      delay: 1800, duration: 400,
      onComplete: () => {
        t.destroy();
        this._toasts = this._toasts.filter(x => x !== t);
      },
    });
  }

  // ─── Helper ──────────────────────────────────────────────────────────────────

  _txt(x, y, text, fontSize, color, fontStyle, origin) {
    const t = this.scene.add.text(x, y, text, { fontSize: `${fontSize}px`, color, fontStyle: fontStyle || undefined });
    t.setOrigin(...origin).setScrollFactor(0).setDepth(201);
    return t;
  }
}
