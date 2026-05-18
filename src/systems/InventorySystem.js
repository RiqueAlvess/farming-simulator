import { GameConfig } from '../config/GameConfig.js';

export class InventorySystem extends Phaser.Events.EventEmitter {
  constructor(scene) {
    super();
    this.scene = scene;

    // 24 slots principais + 8 hotbar
    this.slots = Array(GameConfig.INVENTORY_SLOTS).fill(null);
    this.hotbar = Array(GameConfig.HOTBAR_SLOTS).fill(null);
    this.selectedHotbarSlot = 0;

    // Definições de itens disponíveis
    this.itemDefs = this._buildItemDefs();
  }

  _buildItemDefs() {
    const defs = {};

    // Ferramentas
    defs['hand']         = { id: 'hand',         name: 'Mão',       maxStack: 1,  type: 'tool',   iconFrame: 0  };
    defs['hoe']          = { id: 'hoe',           name: 'Enxada',    maxStack: 1,  type: 'tool',   iconFrame: 1  };
    defs['watering_can'] = { id: 'watering_can',  name: 'Regador',   maxStack: 1,  type: 'tool',   iconFrame: 2  };
    defs['scythe']       = { id: 'scythe',        name: 'Foice',     maxStack: 1,  type: 'tool',   iconFrame: 3  };
    defs['axe']          = { id: 'axe',           name: 'Machado',   maxStack: 1,  type: 'tool',   iconFrame: 4  };

    // Sementes
    for (const [key, crop] of Object.entries(GameConfig.CROPS)) {
      defs[`seed_${key}`] = {
        id: `seed_${key}`, name: `Semente de ${crop.name}`,
        maxStack: 99, type: 'seed', cropType: key, iconFrame: 10 + Object.keys(GameConfig.CROPS).indexOf(key),
      };
    }

    // Colheitas
    for (const [key, crop] of Object.entries(GameConfig.CROPS)) {
      defs[key] = {
        id: key, name: crop.name,
        maxStack: 99, type: 'crop', cropType: key, sellPrice: crop.sellPrice, iconFrame: 20 + Object.keys(GameConfig.CROPS).indexOf(key),
      };
    }

    // Produtos animais
    defs['egg']  = { id: 'egg',  name: 'Ovo',  maxStack: 99, type: 'animal_product', sellPrice: 15, iconFrame: 30 };
    defs['milk'] = { id: 'milk', name: 'Leite', maxStack: 99, type: 'animal_product', sellPrice: 30, iconFrame: 31 };
    defs['wool'] = { id: 'wool', name: 'Lã',   maxStack: 99, type: 'animal_product', sellPrice: 45, iconFrame: 32 };

    // Ração
    defs['animal_feed'] = { id: 'animal_feed', name: 'Ração', maxStack: 99, type: 'consumable', iconFrame: 40 };

    return defs;
  }

  /** Retorna a definição de um item */
  getItemDef(id) {
    return this.itemDefs[id] || null;
  }

  /** Adiciona item ao inventário. Retorna quantidade que não coube (0 = sucesso total) */
  addItem(id, qty = 1) {
    const def = this.getItemDef(id);
    if (!def) return qty;

    let remaining = qty;

    // Tenta empilhar em slots existentes
    const allSlots = [...this.hotbar, ...this.slots];
    const allArrays = [this.hotbar, this.slots];

    for (let ai = 0; ai < 2 && remaining > 0; ai++) {
      const arr = allArrays[ai];
      for (let i = 0; i < arr.length && remaining > 0; i++) {
        if (arr[i] && arr[i].id === id && arr[i].qty < def.maxStack) {
          const canFit = def.maxStack - arr[i].qty;
          const add = Math.min(canFit, remaining);
          arr[i].qty += add;
          remaining -= add;
        }
      }
    }

    // Abre novos slots
    for (let ai = 0; ai < 2 && remaining > 0; ai++) {
      const arr = allArrays[ai];
      for (let i = 0; i < arr.length && remaining > 0; i++) {
        if (!arr[i]) {
          const add = Math.min(def.maxStack, remaining);
          arr[i] = { id, qty: add };
          remaining -= add;
        }
      }
    }

    this.emit('inventory-changed');
    return remaining;
  }

  /** Remove item do inventário. Retorna false se não tem quantidade suficiente */
  removeItem(id, qty = 1) {
    const total = this.countItem(id);
    if (total < qty) return false;

    let remaining = qty;
    const allArrays = [this.hotbar, this.slots];

    for (let ai = 0; ai < 2 && remaining > 0; ai++) {
      const arr = allArrays[ai];
      for (let i = 0; i < arr.length && remaining > 0; i++) {
        if (arr[i] && arr[i].id === id) {
          const take = Math.min(arr[i].qty, remaining);
          arr[i].qty -= take;
          remaining -= take;
          if (arr[i].qty <= 0) arr[i] = null;
        }
      }
    }

    this.emit('inventory-changed');
    return true;
  }

  /** Conta quantos itens de um tipo existem no inventário */
  countItem(id) {
    let total = 0;
    for (const s of [...this.hotbar, ...this.slots]) {
      if (s && s.id === id) total += s.qty;
    }
    return total;
  }

  /** Retorna o item atualmente selecionado no hotbar */
  getSelectedItem() {
    const slot = this.hotbar[this.selectedHotbarSlot];
    if (!slot) return null;
    return { ...slot, def: this.getItemDef(slot.id) };
  }

  /** Seleciona slot do hotbar (0-7) */
  selectHotbarSlot(index) {
    if (index < 0 || index >= GameConfig.HOTBAR_SLOTS) return;
    this.selectedHotbarSlot = index;
    this.emit('hotbar-changed', index);
  }

  /** Move item entre slots (drag and drop) */
  moveItem(fromArr, fromIdx, toArr, toIdx) {
    const src = fromArr === 'hotbar' ? this.hotbar : this.slots;
    const dst = toArr === 'hotbar' ? this.hotbar : this.slots;

    const temp = src[fromIdx];
    src[fromIdx] = dst[toIdx];
    dst[toIdx] = temp;

    this.emit('inventory-changed');
  }

  /** Inicializa com ferramentas padrão no hotbar */
  initDefaultTools() {
    this.hotbar[0] = { id: 'hand',         qty: 1 };
    this.hotbar[1] = { id: 'hoe',          qty: 1 };
    this.hotbar[2] = { id: 'watering_can', qty: 1 };
    this.hotbar[3] = { id: 'scythe',       qty: 1 };
    this.addItem('seed_wheat', 5);
    this.emit('inventory-changed');
  }

  getSaveData() {
    return {
      slots: this.slots,
      hotbar: this.hotbar,
      selectedHotbarSlot: this.selectedHotbarSlot,
    };
  }

  loadSaveData(data) {
    if (!data) return;
    this.slots = data.slots || Array(GameConfig.INVENTORY_SLOTS).fill(null);
    this.hotbar = data.hotbar || Array(GameConfig.HOTBAR_SLOTS).fill(null);
    this.selectedHotbarSlot = data.selectedHotbarSlot || 0;
    this.emit('inventory-changed');
  }
}
