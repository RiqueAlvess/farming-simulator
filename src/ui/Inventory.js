import { GameConfig } from '../config/GameConfig.js';

const SLOT_SIZE = 44;
const COLS = 6;

export class InventoryUI {
  constructor(scene) {
    this.scene = scene;
    this.visible = false;
    this._container = null;
    this._dragItem = null;
    this._dragSource = null;
  }

  /** Abre/fecha o inventário */
  toggle() {
    if (this.visible) this.close();
    else this.open();
  }

  open() {
    if (this.visible) return;
    this.visible = true;
    this._build();
  }

  close() {
    if (!this.visible) return;
    this.visible = false;
    this._container?.destroy(true);
    this._container = null;
  }

  _build() {
    const inv = this.scene.systems.inventory;
    const rows = Math.ceil(GameConfig.INVENTORY_SLOTS / COLS);
    const panelW = COLS * SLOT_SIZE + 32;
    const panelH = rows * SLOT_SIZE + 64;
    const { GAME_WIDTH, GAME_HEIGHT } = GameConfig;
    const px = (GAME_WIDTH - panelW) / 2;
    const py = (GAME_HEIGHT - panelH) / 2;

    this._container = this.scene.add.container(px, py);
    this._container.setScrollFactor(0);
    this._container.setDepth(450);

    const bg = this.scene.add.rectangle(panelW / 2, panelH / 2, panelW, panelH, 0x1a1008, 0.96);
    bg.setStrokeStyle(2, 0xc8a040);
    this._container.add(bg);

    const title = this.scene.add.text(panelW / 2, 14, 'Inventário', {
      fontSize: '15px', color: '#ffd700', fontStyle: 'bold',
    }).setOrigin(0.5, 0.5);
    this._container.add(title);

    const closeBtn = this.scene.add.text(panelW - 12, 6, '✕', {
      fontSize: '14px', color: '#ff8888',
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => this.close());
    this._container.add(closeBtn);

    // Grid de slots
    for (let i = 0; i < GameConfig.INVENTORY_SLOTS; i++) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const sx = 16 + col * SLOT_SIZE;
      const sy = 32 + row * SLOT_SIZE;

      this._buildSlot(sx, sy, inv.slots[i], 'slots', i);
    }
  }

  _buildSlot(sx, sy, slotData, arrName, idx) {
    const inv = this.scene.systems.inventory;

    const slotBg = this.scene.add.rectangle(sx + SLOT_SIZE / 2, sy + SLOT_SIZE / 2, SLOT_SIZE - 4, SLOT_SIZE - 4, 0x2a1a08);
    slotBg.setStrokeStyle(1, 0x6a4a20);
    slotBg.setInteractive({ useHandCursor: true });
    this._container.add(slotBg);

    if (slotData) {
      const def = inv.getItemDef(slotData.id);
      const iconColor = this._getItemColor(slotData.id);
      const icon = this.scene.add.circle(sx + SLOT_SIZE / 2, sy + SLOT_SIZE / 2 - 4, 12, iconColor);
      this._container.add(icon);

      const abbrev = (def?.name || slotData.id).slice(0, 3).toUpperCase();
      const label = this.scene.add.text(sx + SLOT_SIZE / 2, sy + SLOT_SIZE / 2 - 4, abbrev, {
        fontSize: '8px', color: '#fff',
      }).setOrigin(0.5, 0.5);
      this._container.add(label);

      const qtyText = this.scene.add.text(sx + SLOT_SIZE - 6, sy + SLOT_SIZE - 6, `${slotData.qty}`, {
        fontSize: '10px', color: '#ffdd88',
      }).setOrigin(1, 1);
      this._container.add(qtyText);
    }

    // Hover tooltip
    slotBg.on('pointerover', () => {
      if (slotData) {
        const def = inv.getItemDef(slotData.id);
        this.scene.events.emit('show-tooltip', def?.name || slotData.id, sx, sy);
      }
    });
  }

  _getItemColor(id) {
    if (id.startsWith('seed_')) return 0x88cc44;
    if (id === 'egg')  return 0xffffc0;
    if (id === 'milk') return 0xf0f0ff;
    if (id === 'wool') return 0xe8e8e8;
    const crop = GameConfig.CROPS[id];
    if (crop) return crop.color;
    return 0x8888ff;
  }
}
