import { GameConfig } from '../config/GameConfig.js';

// Estados possíveis de uma plantação
export const CropState = {
  EMPTY: 'empty',
  TILLED: 'tilled',
  SEEDED: 'seeded',
  GROWING: 'growing',
  READY: 'ready',
};

export class Crop {
  constructor(scene, plotId, worldX, worldY) {
    this.scene = scene;
    this.plotId = plotId;
    this.worldX = worldX;
    this.worldY = worldY;

    this.state = CropState.EMPTY;
    this.cropType = null;
    this.stage = 0;
    this.planted = 0;       // timestamp do plantio
    this.lastWatered = 0;   // timestamp da última rega
    this.watered = false;

    // Sprites
    this._plotSprite = null;  // visual do canteiro
    this._cropSprite = null;  // visual da planta
    this._readyGlow = null;   // indicador de pronta
    this._waterIndicator = null;
    this._glowTween = null;

    this._createSprites();
  }

  _createSprites() {
    const s = GameConfig.SCALE;
    const ts = GameConfig.TILE_SIZE * s;

    // Sprite do canteiro (tile 16x16 escalado)
    this._plotSprite = this.scene.add.image(this.worldX, this.worldY, 'tile_dirt');
    this._plotSprite.setDisplaySize(ts, ts);
    this._plotSprite.setDepth(10);
    this._plotSprite.setOrigin(0, 0);

    // Sprite da planta
    this._cropSprite = this.scene.add.image(
      this.worldX + ts / 2,
      this.worldY + ts / 2,
      'crop_empty'
    );
    this._cropSprite.setDisplaySize(ts * 0.75, ts * 0.75);
    this._cropSprite.setDepth(11);
    this._cropSprite.setVisible(false);

    // Indicador de rega (gotinha azul)
    this._waterIndicator = this.scene.add.circle(
      this.worldX + ts - 6, this.worldY + 6, 5, 0x3090ff, 0.8
    );
    this._waterIndicator.setDepth(15);
    this._waterIndicator.setVisible(false);
  }

  /** Aplica enxada — empty → tilled */
  till() {
    if (this.state !== CropState.EMPTY) return false;
    this.state = CropState.TILLED;
    this._updateVisual();
    return true;
  }

  /** Planta semente — tilled → seeded/growing */
  plant(cropType) {
    if (this.state !== CropState.TILLED) return false;
    this.cropType = cropType;
    this.state = CropState.GROWING;
    this.stage = 0;
    this.planted = Date.now();
    this.watered = false;
    this._updateVisual();
    return true;
  }

  /** Rega a planta */
  water() {
    if (this.state !== CropState.GROWING && this.state !== CropState.READY) return false;
    this.watered = true;
    this.lastWatered = Date.now();
    this._waterIndicator.setVisible(true);
    this._updateVisual();
    return true;
  }

  /** Colhe a planta — retorna tipo de cultura ou null */
  harvest() {
    if (this.state !== CropState.READY) return null;
    const type = this.cropType;
    this.state = CropState.TILLED;
    this.cropType = null;
    this.stage = 0;
    this.watered = false;
    this._stopGlow();
    this._cropSprite.setVisible(false);
    this._waterIndicator.setVisible(false);
    this._updateVisual();
    return type;
  }

  /** Atualiza crescimento — chamado periodicamente */
  update(growthModifier = 1.0) {
    if (this.state !== CropState.GROWING) return;
    if (!this.cropType) return;

    const def = GameConfig.CROPS[this.cropType];
    if (!def) return;

    // Sem água: crescimento congelado
    if (!this.watered) return;

    const elapsed = Date.now() - this.planted;
    const adjustedGrowTime = def.growTime / growthModifier;
    const progress = elapsed / adjustedGrowTime;
    const newStage = Math.min(def.stages - 1, Math.floor(progress * def.stages));

    if (newStage !== this.stage) {
      this.stage = newStage;
      this._updateVisual();
    }

    if (progress >= 1.0) {
      this.state = CropState.READY;
      this._updateVisual();
      this._startGlow();
    }

    // Água dura 1 dia de jogo (300 segundos)
    if (Date.now() - this.lastWatered > GameConfig.DAY_LENGTH_MS) {
      this.watered = false;
      this._waterIndicator.setVisible(false);
    }
  }

  _updateVisual() {
    const s = GameConfig.SCALE;
    const ts = GameConfig.TILE_SIZE * s;

    switch (this.state) {
      case CropState.EMPTY:
        this._plotSprite.setTexture('tile_grass');
        this._cropSprite.setVisible(false);
        break;

      case CropState.TILLED:
        this._plotSprite.setTexture('tile_tilled');
        this._cropSprite.setVisible(false);
        break;

      case CropState.GROWING:
      case CropState.READY:
        this._plotSprite.setTexture('tile_tilled');
        if (this.cropType) {
          const texKey = `crop_${this.cropType}_${this.stage}`;
          this._cropSprite.setTexture(texKey);
          this._cropSprite.setVisible(true);

          // Sway nas plantas prontas
          if (this.state === CropState.READY && !this._glowTween) {
            this._startGlow();
          }
        }
        break;
    }
  }

  _startGlow() {
    if (this._glowTween) return;
    this._glowTween = this.scene.tweens.add({
      targets: this._cropSprite,
      scaleX: { from: 1.0, to: 1.06 },
      scaleY: { from: 1.0, to: 0.97 },
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  _stopGlow() {
    if (this._glowTween) {
      this._glowTween.stop();
      this._glowTween = null;
    }
    if (this._cropSprite) {
      this._cropSprite.setScale(1, 1);
    }
  }

  /** Retorna posição central do canteiro */
  getCenterX() {
    return this.worldX + GameConfig.TILE_SIZE * GameConfig.SCALE / 2;
  }

  getCenterY() {
    return this.worldY + GameConfig.TILE_SIZE * GameConfig.SCALE / 2;
  }

  destroy() {
    this._stopGlow();
    this._plotSprite?.destroy();
    this._cropSprite?.destroy();
    this._readyGlow?.destroy();
    this._waterIndicator?.destroy();
  }

  getSaveData() {
    return {
      plotId: this.plotId,
      state: this.state,
      cropType: this.cropType,
      stage: this.stage,
      planted: this.planted,
      lastWatered: this.lastWatered,
      watered: this.watered,
      worldX: this.worldX,
      worldY: this.worldY,
    };
  }

  loadSaveData(data) {
    this.state = data.state || CropState.EMPTY;
    this.cropType = data.cropType || null;
    this.stage = data.stage || 0;
    this.planted = data.planted || 0;
    this.lastWatered = data.lastWatered || 0;
    this.watered = data.watered || false;
    this._updateVisual();
    if (this.watered) this._waterIndicator.setVisible(true);
    if (this.state === CropState.READY) this._startGlow();
  }
}
