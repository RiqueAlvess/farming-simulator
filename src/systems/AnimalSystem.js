import { GameConfig } from '../config/GameConfig.js';
import { Animal } from '../entities/Animal.js';

export class AnimalSystem extends Phaser.Events.EventEmitter {
  constructor(scene) {
    super();
    this.scene   = scene;
    this.animals = new Map(); // id → Animal
    this._nextId = 0;
  }

  /** Inicializa animais padrão (apenas em novo jogo) */
  initDefaultAnimals(positions) {
    const types = ['chicken', 'chicken', 'chicken', 'cow', 'sheep'];
    positions.forEach((pos, i) => {
      if (i < types.length) this._spawnAnimal(types[i], pos.x, pos.y);
    });
  }

  /** Cria e registra um animal */
  _spawnAnimal(type, x, y) {
    const id     = `animal_${this._nextId++}`;
    const animal = new Animal(this.scene, id, type, x, y);
    this.animals.set(id, animal);
    this.emit('animal-added', id);
    return id;
  }

  /** Interação: mão → coleta produto; ração → alimenta */
  interact(animalId, toolId) {
    const animal = this.animals.get(animalId);
    if (!animal) return false;

    if (toolId === 'hand' && animal.hasProduct) {
      const product = animal.collect();
      if (product) {
        this.scene.systems.inventory.addItem(product, 1);
        this.scene.events.emit('show-toast', `Coletou: ${product}`);
        this.emit('product-collected', { animalId, product });
        return true;
      }
    }

    if (toolId === 'animal_feed') {
      if (this.scene.systems.inventory.removeItem('animal_feed', 1)) {
        animal.feed();
        this.scene.events.emit('show-toast', 'Animal alimentado!');
        this.emit('animal-fed', animalId);
        return true;
      }
      this.scene.events.emit('show-toast', 'Sem ração no inventário!', 'warning');
    }
    return false;
  }

  /** Retorna animal mais próximo dentro de maxDist */
  getNearestAnimal(worldX, worldY, maxDist) {
    let nearest = null;
    let nearestDist = maxDist;

    for (const animal of this.animals.values()) {
      const dx = animal.getCenterX() - worldX;
      const dy = animal.getCenterY() - worldY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < nearestDist) { nearestDist = dist; nearest = animal; }
    }
    return nearest;
  }

  update() {
    for (const animal of this.animals.values()) animal.update();
  }

  getSaveData() {
    return {
      animals: [...this.animals.values()].map(a => a.getSaveData()),
      nextId: this._nextId,
    };
  }

  /** Restaura animais a partir do save — limpa qualquer estado anterior */
  loadSaveData(data) {
    if (!data) return;

    // Destroi animais existentes antes de carregar o save
    for (const animal of this.animals.values()) animal.destroy();
    this.animals.clear();

    this._nextId = data.nextId || 0;
    for (const d of (data.animals || [])) {
      const animal = new Animal(this.scene, d.id, d.animalType, d.worldX, d.worldY);
      animal.loadSaveData(d);
      this.animals.set(d.id, animal);
    }
  }
}
