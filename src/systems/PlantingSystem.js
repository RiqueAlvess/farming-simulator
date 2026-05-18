import { GameConfig } from '../config/GameConfig.js';
import { Crop, CropState } from '../entities/Crop.js';

export class PlantingSystem extends Phaser.Events.EventEmitter {
  constructor(scene) {
    super();
    this.scene = scene;
    this.crops = new Map(); // plotId → Crop
  }

  /** Inicializa os canteiros de plantio */
  initPlots(plotPositions) {
    for (const { id, x, y } of plotPositions) {
      const crop = new Crop(this.scene, id, x, y);
      this.crops.set(id, crop);
    }
  }

  /** Interação com um canteiro usando a ferramenta/item ativo */
  interact(plotId, toolId) {
    const crop = this.crops.get(plotId);
    if (!crop) return false;

    switch (toolId) {
      case 'hoe':
        if (crop.till()) {
          this.emit('plot-tilled', plotId);
          return true;
        }
        break;

      case 'watering_can':
        if (crop.water()) {
          this.emit('plot-watered', plotId);
          return true;
        }
        break;

      case 'scythe':
        if (crop.state === CropState.READY) {
          const type = crop.harvest();
          if (type) {
            this.scene.systems.inventory.addItem(type, 1);
            this._spawnHarvestFx(crop);
            this.emit('crop-harvested', { plotId, cropType: type });
            return true;
          }
        }
        break;

      default:
        // Tenta plantar se for semente
        if (toolId?.startsWith('seed_')) {
          const cropType = toolId.replace('seed_', '');
          if (GameConfig.CROPS[cropType] && crop.state === CropState.TILLED) {
            if (this.scene.systems.inventory.removeItem(toolId, 1)) {
              crop.plant(cropType);
              this.emit('crop-planted', { plotId, cropType });
              return true;
            }
          }
        }
        break;
    }
    return false;
  }

  /** Efeito visual de colheita — círculos coloridos em arco */
  _spawnHarvestFx(crop) {
    const cx    = crop.getCenterX();
    const cy    = crop.getCenterY();
    const color = GameConfig.CROPS[crop.cropType]?.color || 0xffff00;

    for (let i = 0; i < 7; i++) {
      const angle  = (i / 7) * Math.PI * 2;
      const dist   = Phaser.Math.Between(24, 56);
      const tx     = cx + Math.cos(angle) * dist;
      const ty     = cy + Math.sin(angle) * dist - 16;

      const dot = this.scene.add.circle(cx, cy, 5, color);
      dot.setDepth(50);

      this.scene.tweens.add({
        targets: dot,
        x: tx, y: ty,
        alpha: 0,
        scaleX: 0.1, scaleY: 0.1,
        duration: 550,
        ease: 'Power2',
        onComplete: () => dot.destroy(),
      });
    }
  }

  /** Atualiza crescimento de todas as plantações */
  update(growthModifier = 1.0) {
    for (const crop of this.crops.values()) {
      crop.update(growthModifier);
    }
  }

  /** Retorna o canteiro mais próximo dentro de maxDist pixels */
  getNearestPlot(worldX, worldY, maxDist) {
    let nearest = null;
    let nearestDist = maxDist;

    for (const crop of this.crops.values()) {
      const dx = crop.getCenterX() - worldX;
      const dy = crop.getCenterY() - worldY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = crop;
      }
    }
    return nearest;
  }

  getSaveData() {
    return [...this.crops.values()].map(c => c.getSaveData());
  }

  loadSaveData(dataArray) {
    if (!dataArray) return;
    for (const data of dataArray) {
      const crop = this.crops.get(data.plotId);
      if (crop) crop.loadSaveData(data);
    }
  }
}
