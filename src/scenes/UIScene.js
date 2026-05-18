import { GameConfig } from '../config/GameConfig.js';
import { HUD } from '../ui/HUD.js';
import { InventoryUI } from '../ui/Inventory.js';

export class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UIScene' });
    this.hud = null;
    this.inventoryUI = null;
  }

  create() {
    this.hud = new HUD(this);
    this.hud.create();
    this.inventoryUI = new InventoryUI(this);

    // Pequeno delay para garantir que GameScene.create() já foi chamado
    this.time.delayedCall(50, () => {
      this._setupEventBridge();
      this.hud._refreshHotbar();
    });

    this._setupKeys();
  }

  _setupKeys() {
    this.input.keyboard.on('keydown-I', () => {
      this.inventoryUI.toggle();
    });

    this.input.keyboard.on('keydown-ESC', () => {
      if (this.inventoryUI.visible) { this.inventoryUI.close(); return; }
      if (!this.scene.isPaused('GameScene')) {
        this.scene.pause('GameScene');
        this.scene.launch('PauseScene');
      }
    });

    // Hotbar click → seleciona slot na GameScene
    this.events.on('hotbar-click', (index) => {
      const gs = this.scene.get('GameScene');
      if (gs?.systems?.inventory) {
        gs.systems.inventory.selectHotbarSlot(index);
      }
    });
  }

  /**
   * Encaminha eventos da GameScene para o barramento da UIScene.
   * O HUD escuta apenas no barramento da UIScene, nunca na GameScene diretamente.
   */
  _setupEventBridge() {
    const gs = this.scene.get('GameScene');
    if (!gs) return;

    const fwd = (ev, ...args) => this.events.emit(ev, ...args);

    gs.events.on('show-toast',        (msg, type) => fwd('show-toast', msg, type), this);
    gs.events.on('money-changed',     (g, d)      => fwd('money-changed', g, d),   this);
    gs.events.on('inventory-changed', ()          => fwd('inventory-changed'),      this);
    gs.events.on('hotbar-changed',    (i)         => fwd('hotbar-changed', i),      this);
    gs.events.on('game-saved',        ()          => fwd('show-toast', 'Jogo salvo!'), this);
  }

  update() {
    if (this.hud) this.hud.update();
  }
}
