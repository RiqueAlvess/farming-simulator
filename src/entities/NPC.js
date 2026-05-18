import { GameConfig } from '../config/GameConfig.js';

export class NPC {
  constructor(scene, id, name, worldX, worldY, role = 'merchant') {
    this.scene = scene;
    this.id = id;
    this.name = name;
    this.worldX = worldX;
    this.worldY = worldY;
    this.role = role;

    this._sprite = null;
    this._nameTag = null;
    this._interactHint = null;

    this._createSprite();
    this._startIdleAnimation();
  }

  _createSprite() {
    const s = GameConfig.SCALE;
    const ts = GameConfig.TILE_SIZE * s;

    this._sprite = this.scene.add.image(
      this.worldX + ts / 2,
      this.worldY + ts / 2,
      'npc_merchant'
    );
    this._sprite.setDisplaySize(ts * 0.85, ts * 1.4);
    this._sprite.setDepth(20);
    this._sprite.setOrigin(0.5, 0.8);

    this._nameTag = this.scene.add.text(
      this.worldX + ts / 2,
      this.worldY - 4,
      this.name,
      { fontSize: '10px', color: '#fff', backgroundColor: '#00000088', padding: { x: 3, y: 1 } }
    );
    this._nameTag.setOrigin(0.5, 1);
    this._nameTag.setDepth(25);

    this._interactHint = this.scene.add.text(
      this.worldX + ts / 2,
      this.worldY - 18,
      '[E]',
      { fontSize: '9px', color: '#ffff80' }
    );
    this._interactHint.setOrigin(0.5, 1);
    this._interactHint.setDepth(25);
    this._interactHint.setVisible(false);
  }

  _startIdleAnimation() {
    this.scene.tweens.add({
      targets: this._sprite,
      y: `+=${4}`,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /** Mostra/esconde indicador de interação */
  setInteractHintVisible(visible) {
    this._interactHint?.setVisible(visible);
  }

  getCenterX() {
    const s = GameConfig.SCALE;
    const ts = GameConfig.TILE_SIZE * s;
    return this.worldX + ts / 2;
  }

  getCenterY() {
    const s = GameConfig.SCALE;
    const ts = GameConfig.TILE_SIZE * s;
    return this.worldY + ts / 2;
  }

  destroy() {
    this._sprite?.destroy();
    this._nameTag?.destroy();
    this._interactHint?.destroy();
  }
}
