import { GameConfig } from '../config/GameConfig.js';
import { SaveSystem } from '../systems/SaveSystem.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
    this._saveSystem = null;
  }

  create() {
    this._saveSystem = new SaveSystem(this);
    const { GAME_WIDTH, GAME_HEIGHT } = GameConfig;

    // Fundo gradiente simulado
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0a1a06);

    // Decorações de fundo
    this._drawBackground();

    // Título
    const title = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.22, 'Farming Dynasty 2', {
      fontSize: '42px',
      color: '#ffd700',
      fontStyle: 'bold',
      stroke: '#553300',
      strokeThickness: 6,
    }).setOrigin(0.5);

    this.tweens.add({
      targets: title,
      y: title.y - 8,
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const subtitle = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.30, 'Uma vida na fazenda te aguarda...', {
      fontSize: '16px',
      color: '#88cc66',
      fontStyle: 'italic',
    }).setOrigin(0.5);

    // Botões do menu
    const hasSave = this._saveSystem.hasSave();
    const buttons = [
      { label: 'Novo Jogo', action: () => this._startNewGame() },
    ];

    if (hasSave) {
      buttons.unshift({ label: 'Continuar', action: () => this._continueGame(), highlight: true });
    }

    buttons.push({ label: 'Créditos', action: () => this._showCredits() });

    const btnStartY = GAME_HEIGHT * 0.46;
    const btnSpacing = 56;

    buttons.forEach((btn, i) => {
      this._createButton(
        GAME_WIDTH / 2, btnStartY + i * btnSpacing,
        btn.label, btn.action, btn.highlight
      );
    });

    // Versão
    this.add.text(GAME_WIDTH - 8, GAME_HEIGHT - 8, 'v1.0', {
      fontSize: '11px', color: '#555',
    }).setOrigin(1, 1);

    // Música de fundo — animação de título das estações
    this._animateSeasons();
  }

  _drawBackground() {
    const { GAME_WIDTH, GAME_HEIGHT } = GameConfig;
    // Simulação de campo com tiles
    const g = this.add.graphics();

    // Chão
    g.fillStyle(0x3a6020);
    g.fillRect(0, GAME_HEIGHT * 0.6, GAME_WIDTH, GAME_HEIGHT * 0.4);

    // Colinas
    g.fillStyle(0x2a5010);
    g.fillEllipse(GAME_WIDTH * 0.2, GAME_HEIGHT * 0.65, 300, 120);
    g.fillEllipse(GAME_WIDTH * 0.8, GAME_HEIGHT * 0.68, 250, 100);

    // Sol
    g.fillStyle(0xffe040, 0.8);
    g.fillCircle(GAME_WIDTH * 0.85, GAME_HEIGHT * 0.15, 55);
    g.fillStyle(0xffff80, 0.3);
    g.fillCircle(GAME_WIDTH * 0.85, GAME_HEIGHT * 0.15, 70);

    // Nuvens
    g.fillStyle(0xffffff, 0.6);
    g.fillEllipse(200, 80, 100, 40);
    g.fillEllipse(240, 70, 80, 35);
    g.fillEllipse(160, 75, 70, 30);

    g.fillStyle(0xffffff, 0.5);
    g.fillEllipse(600, 100, 120, 45);
    g.fillEllipse(650, 88, 90, 38);

    // Árvores decorativas
    const drawTree = (x, y, scale = 1) => {
      g.fillStyle(0x5a3820);
      g.fillRect(x - 3 * scale, y, 6 * scale, 20 * scale);
      g.fillStyle(0x2a6818);
      g.fillTriangle(x, y - 30 * scale, x - 18 * scale, y + 5 * scale, x + 18 * scale, y + 5 * scale);
      g.fillStyle(0x3a7820);
      g.fillTriangle(x, y - 42 * scale, x - 14 * scale, y - 8 * scale, x + 14 * scale, y - 8 * scale);
    };

    drawTree(80, GAME_HEIGHT * 0.7, 1.2);
    drawTree(160, GAME_HEIGHT * 0.72, 0.9);
    drawTree(GAME_WIDTH - 100, GAME_HEIGHT * 0.71, 1.1);
    drawTree(GAME_WIDTH - 180, GAME_HEIGHT * 0.74, 0.85);

    // Celeiro
    g.fillStyle(0xaa3322);
    g.fillRect(GAME_WIDTH / 2 - 60, GAME_HEIGHT * 0.62, 120, 80);
    g.fillStyle(0x883311);
    g.fillTriangle(
      GAME_WIDTH / 2, GAME_HEIGHT * 0.58,
      GAME_WIDTH / 2 - 70, GAME_HEIGHT * 0.62,
      GAME_WIDTH / 2 + 70, GAME_HEIGHT * 0.62
    );
    g.fillStyle(0x5a3310);
    g.fillRect(GAME_WIDTH / 2 - 15, GAME_HEIGHT * 0.695, 30, 25);
  }

  _createButton(x, y, label, callback, highlight = false) {
    const w = 240, h = 44;
    const bgColor = highlight ? 0x3a6820 : 0x1a1008;
    const borderColor = highlight ? 0x88cc44 : 0x8b6020;
    const textColor = highlight ? '#aaffaa' : '#ffd700';

    const bg = this.add.rectangle(x, y, w, h, bgColor, 0.92);
    bg.setStrokeStyle(2, borderColor);
    bg.setInteractive({ useHandCursor: true });

    const text = this.add.text(x, y, label, {
      fontSize: '20px', color: textColor, fontStyle: 'bold',
    }).setOrigin(0.5);

    bg.on('pointerover', () => {
      bg.setFillStyle(0x3a2810, 0.96);
      bg.setScale(1.04);
      text.setScale(1.04);
    });
    bg.on('pointerout', () => {
      bg.setFillStyle(bgColor, 0.92);
      bg.setScale(1);
      text.setScale(1);
    });
    bg.on('pointerdown', () => {
      this.tweens.add({
        targets: [bg, text],
        scaleX: 0.96, scaleY: 0.96,
        duration: 80,
        yoyo: true,
        onComplete: callback,
      });
    });

    return { bg, text };
  }

  _startNewGame() {
    if (this._saveSystem.hasSave()) {
      this._confirmNewGame();
    } else {
      this._launchGame(null);
    }
  }

  _confirmNewGame() {
    const { GAME_WIDTH, GAME_HEIGHT } = GameConfig;
    const modal = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    modal.setDepth(500);

    const bg = this.add.rectangle(0, 0, 400, 200, 0x1a0e00, 0.98);
    bg.setStrokeStyle(2, 0xc8a040);
    modal.add(bg);

    modal.add(this.add.text(0, -60, 'Apagar save existente?', {
      fontSize: '18px', color: '#ffd700', fontStyle: 'bold',
    }).setOrigin(0.5));

    modal.add(this.add.text(0, -20, 'Seu progresso atual será perdido.', {
      fontSize: '13px', color: '#cc8844',
    }).setOrigin(0.5));

    const confirmBtn = this.add.rectangle(-70, 40, 120, 40, 0x882222, 0.9);
    confirmBtn.setStrokeStyle(1, 0xff4444);
    confirmBtn.setInteractive({ useHandCursor: true });
    confirmBtn.on('pointerdown', () => {
      this._saveSystem.deleteSave();
      modal.destroy();
      this._launchGame(null);
    });
    modal.add(confirmBtn);
    modal.add(this.add.text(-70, 40, 'Confirmar', { fontSize: '14px', color: '#fff' }).setOrigin(0.5));

    const cancelBtn = this.add.rectangle(70, 40, 120, 40, 0x224422, 0.9);
    cancelBtn.setStrokeStyle(1, 0x44ff44);
    cancelBtn.setInteractive({ useHandCursor: true });
    cancelBtn.on('pointerdown', () => modal.destroy());
    modal.add(cancelBtn);
    modal.add(this.add.text(70, 40, 'Cancelar', { fontSize: '14px', color: '#fff' }).setOrigin(0.5));
  }

  _continueGame() {
    const saveData = this._saveSystem.load();
    this._launchGame(saveData);
  }

  _launchGame(saveData) {
    this.scene.start('GameScene', { saveData });
    this.scene.start('UIScene');
    this.scene.bringToTop('UIScene');
  }

  _showCredits() {
    const { GAME_WIDTH, GAME_HEIGHT } = GameConfig;
    const modal = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    modal.setDepth(500);

    const bg = this.add.rectangle(0, 0, 500, 300, 0x0a0800, 0.97);
    bg.setStrokeStyle(2, 0xc8a040);
    modal.add(bg);

    const lines = [
      ['Farming Dynasty 2', '#ffd700', '22px', true],
      ['', '#fff', '12px', false],
      ['Desenvolvido com Phaser 3', '#ddcc88', '14px', false],
      ['Todos os assets gerados programaticamente', '#ddcc88', '14px', false],
      ['', '#fff', '12px', false],
      ['Sistemas: Plantio, Animais, Economia,', '#aaaaaa', '12px', false],
      ['Dia/Noite, Estações, Inventário e Save', '#aaaaaa', '12px', false],
      ['', '#fff', '12px', false],
      ['Pressione qualquer tecla ou clique para fechar', '#888888', '11px', true],
    ];

    let yOff = -120;
    for (const [text, color, size, centered] of lines) {
      modal.add(this.add.text(centered ? 0 : -220, yOff, text, {
        fontSize: size, color,
      }).setOrigin(centered ? 0.5 : 0, 0));
      yOff += parseInt(size) + 6;
    }

    const closeOnAny = () => { modal.destroy(); };
    this.input.once('pointerdown', closeOnAny);
    this.input.keyboard.once('keydown', closeOnAny);
  }

  _animateSeasons() {
    const { GAME_WIDTH } = GameConfig;
    const seasonColors = [0x88cc44, 0xffaa22, 0xdd8822, 0x8888cc];
    const seasons = ['Primavera', 'Verão', 'Outono', 'Inverno'];
    let idx = 0;

    const seasonText = this.add.text(GAME_WIDTH / 2, 24,
      `✿ ${seasons[0]} ✿`, {
      fontSize: '13px', color: `#${seasonColors[0].toString(16).padStart(6, '0')}`,
    }).setOrigin(0.5).setAlpha(0.7);

    this.time.addEvent({
      delay: 4000,
      loop: true,
      callback: () => {
        idx = (idx + 1) % 4;
        this.tweens.add({
          targets: seasonText,
          alpha: 0,
          duration: 500,
          onComplete: () => {
            const c = seasonColors[idx].toString(16).padStart(6, '0');
            seasonText.setText(`✿ ${seasons[idx]} ✿`);
            seasonText.setColor(`#${c}`);
            this.tweens.add({ targets: seasonText, alpha: 0.7, duration: 500 });
          },
        });
      },
    });
  }
}
