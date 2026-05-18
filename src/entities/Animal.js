import { GameConfig } from '../config/GameConfig.js';

export class Animal {
  constructor(scene, id, animalType, worldX, worldY) {
    this.scene = scene;
    this.id = id;
    this.animalType = animalType;
    this.worldX = worldX;
    this.worldY = worldY;

    const def = GameConfig.ANIMALS[animalType];
    this.productionTime = def.productionTime;
    this.lastFed = Date.now();
    this.lastProduced = Date.now();
    this.hasProduct = false;
    this.hungry = false;

    this._sprite = null;
    this._indicator = null;
    this._moveTween = null;

    this._createSprite();
    this._startWander();
  }

  _createSprite() {
    const s = GameConfig.SCALE;
    const ts = GameConfig.TILE_SIZE * s;
    const def = GameConfig.ANIMALS[this.animalType];

    this._sprite = this.scene.add.image(
      this.worldX + ts / 2,
      this.worldY + ts / 2,
      `animal_${this.animalType}`
    );
    this._sprite.setDisplaySize(ts * 0.9, ts * 0.9);
    this._sprite.setDepth(20);

    // Indicador de produto disponível
    this._indicator = this.scene.add.circle(
      this.worldX + ts / 2,
      this.worldY + 4,
      7, 0xffd700, 0.9
    );
    this._indicator.setDepth(25);
    this._indicator.setVisible(false);

    // Indicador de fome
    this._hungryIcon = this.scene.add.text(
      this.worldX + ts / 2, this.worldY - 4,
      '!', { fontSize: '14px', color: '#ff4444', fontStyle: 'bold' }
    );
    this._hungryIcon.setOrigin(0.5, 1);
    this._hungryIcon.setDepth(25);
    this._hungryIcon.setVisible(false);
  }

  _startWander() {
    this._scheduleWander();
  }

  _scheduleWander() {
    const delay = Phaser.Math.Between(3000, 8000);
    this.scene.time.delayedCall(delay, () => {
      if (!this._sprite || !this._sprite.active) return;
      this._doWander();
      this._scheduleWander();
    });
  }

  _doWander() {
    const s = GameConfig.SCALE;
    const ts = GameConfig.TILE_SIZE * s;
    const range = ts * 1.5;

    const targetX = this.worldX + ts / 2 + Phaser.Math.Between(-range, range);
    const targetY = this.worldY + ts / 2 + Phaser.Math.Between(-range, range);

    if (this._moveTween) this._moveTween.stop();
    this._moveTween = this.scene.tweens.add({
      targets: [this._sprite, this._indicator, this._hungryIcon],
      x: `+=${targetX - this._sprite.x}`,
      y: `+=${targetY - this._sprite.y}`,
      duration: 1500,
      ease: 'Sine.easeInOut',
    });
  }

  /** Alimenta o animal */
  feed() {
    this.lastFed = Date.now();
    this.hungry = false;
    this._hungryIcon.setVisible(false);
    return true;
  }

  /** Coleta produto do animal */
  collect() {
    if (!this.hasProduct) return null;
    this.hasProduct = false;
    this.lastProduced = Date.now();
    this._indicator.setVisible(false);
    return GameConfig.ANIMALS[this.animalType].product;
  }

  /** Atualiza estado do animal */
  update() {
    const now = Date.now();
    const def = GameConfig.ANIMALS[this.animalType];

    // Produção
    if (!this.hasProduct && (now - this.lastProduced) >= this.productionTime) {
      if (!this.hungry) {
        this.hasProduct = true;
        this._indicator.setVisible(true);
      }
    }

    // Fome (não alimentado por 2 dias de jogo)
    if ((now - this.lastFed) > GameConfig.DAY_LENGTH_MS * 2) {
      this.hungry = true;
      this._hungryIcon.setVisible(true);
    }
  }

  getCenterX() { return this._sprite ? this._sprite.x : this.worldX; }
  getCenterY() { return this._sprite ? this._sprite.y : this.worldY; }

  destroy() {
    if (this._moveTween) this._moveTween.stop();
    this._sprite?.destroy();
    this._indicator?.destroy();
    this._hungryIcon?.destroy();
  }

  getSaveData() {
    return {
      id: this.id,
      animalType: this.animalType,
      worldX: this.worldX,
      worldY: this.worldY,
      lastFed: this.lastFed,
      lastProduced: this.lastProduced,
      hasProduct: this.hasProduct,
      hungry: this.hungry,
    };
  }

  loadSaveData(data) {
    this.lastFed = data.lastFed || Date.now();
    this.lastProduced = data.lastProduced || Date.now();
    this.hasProduct = data.hasProduct || false;
    this.hungry = data.hungry || false;
    this._indicator.setVisible(this.hasProduct);
    this._hungryIcon.setVisible(this.hungry);
  }
}
