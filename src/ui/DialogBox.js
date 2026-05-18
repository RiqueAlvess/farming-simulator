export class DialogBox {
  constructor(scene) {
    this.scene = scene;
    this.visible = false;
    this._container = null;
    this._textObj = null;
    this._onClose = null;
  }

  /** Exibe caixa de diálogo com texto e botão de fechar */
  show(npcName, message, onClose = null) {
    if (this.visible) this.hide();
    this.visible = true;
    this._onClose = onClose;

    const { GAME_WIDTH, GAME_HEIGHT } = { GAME_WIDTH: 960, GAME_HEIGHT: 640 };
    const boxW = 600, boxH = 120;
    const bx = (GAME_WIDTH - boxW) / 2;
    const by = GAME_HEIGHT - boxH - 16;

    this._container = this.scene.add.container(bx, by);
    this._container.setScrollFactor(0);
    this._container.setDepth(600);

    const bg = this.scene.add.rectangle(boxW / 2, boxH / 2, boxW, boxH, 0x100800, 0.94);
    bg.setStrokeStyle(2, 0xc8a040);
    this._container.add(bg);

    const nameText = this.scene.add.text(16, 10, npcName, {
      fontSize: '13px', color: '#ffd700', fontStyle: 'bold',
    });
    this._container.add(nameText);

    this._textObj = this.scene.add.text(16, 30, message, {
      fontSize: '12px', color: '#ddc080',
      wordWrap: { width: boxW - 32 },
    });
    this._container.add(this._textObj);

    const hint = this.scene.add.text(boxW - 12, boxH - 10, '[E] fechar', {
      fontSize: '10px', color: '#888',
    }).setOrigin(1, 1);
    this._container.add(hint);

    // Fechar ao pressionar E novamente
    this._closeKey = this.scene.input.keyboard.once('keydown-E', () => this.hide());
  }

  hide() {
    if (!this.visible) return;
    this.visible = false;
    this._container?.destroy(true);
    this._container = null;
    if (this._onClose) this._onClose();
  }
}
