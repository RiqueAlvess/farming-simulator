import { GameConfig } from '../config/GameConfig.js';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PauseScene' });
  }

  create() {
    const { GAME_WIDTH, GAME_HEIGHT } = GameConfig;

    // Overlay semitransparente
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.55);

    // Painel central
    const panelW = 320, panelH = 320;
    const panel = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, panelW, panelH, 0x1a1008, 0.97);
    panel.setStrokeStyle(2, 0xc8a040);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 120, '⏸ Pausado', {
      fontSize: '26px', color: '#ffd700', fontStyle: 'bold',
    }).setOrigin(0.5);

    const buttons = [
      { label: 'Continuar',    action: () => this._resume() },
      { label: 'Salvar Jogo',  action: () => this._saveGame() },
      { label: 'Menu Principal', action: () => this._goToMenu() },
    ];

    const startY = GAME_HEIGHT / 2 - 55;
    buttons.forEach((btn, i) => {
      this._createButton(GAME_WIDTH / 2, startY + i * 64, btn.label, btn.action);
    });

    // Esc para retomar
    this.input.keyboard.once('keydown-ESC', () => this._resume());
  }

  _createButton(x, y, label, callback) {
    const bg = this.add.rectangle(x, y, 240, 48, 0x2a1a08, 0.94);
    bg.setStrokeStyle(1, 0x8b6020);
    bg.setInteractive({ useHandCursor: true });

    const text = this.add.text(x, y, label, {
      fontSize: '18px', color: '#ffd700',
    }).setOrigin(0.5);

    bg.on('pointerover', () => { bg.setFillStyle(0x3a2810, 0.96); text.setScale(1.05); });
    bg.on('pointerout',  () => { bg.setFillStyle(0x2a1a08, 0.94); text.setScale(1); });
    bg.on('pointerdown', callback);
  }

  _resume() {
    this.scene.resume('GameScene');
    this.scene.stop();
  }

  _saveGame() {
    const gameScene = this.scene.get('GameScene');
    if (gameScene && gameScene.systems?.save) {
      const ok = gameScene.systems.save.save();
      // Toast via UIScene
      const ui = this.scene.get('UIScene');
      ui?.events.emit('show-toast', ok ? 'Jogo salvo!' : 'Erro ao salvar');
    }
  }

  _goToMenu() {
    this.scene.stop('GameScene');
    this.scene.stop('UIScene');
    this.scene.stop();
    this.scene.start('MenuScene');
  }
}
