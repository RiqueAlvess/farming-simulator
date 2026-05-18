import { GameConfig } from '../config/GameConfig.js';

export class EconomySystem extends Phaser.Events.EventEmitter {
  constructor(scene) {
    super();
    this.scene = scene;

    this.gold = GameConfig.STARTING_MONEY;
    this.priceModifiers = {};
    this.transactionHistory = [];

    this._generateSeasonPrices();
  }

  /** Gera variação de preços para a estação atual (±15%) */
  _generateSeasonPrices(seed = Date.now()) {
    // Semente determinística por estação
    let s = seed;
    const rand = () => {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
      return (s >>> 0) / 0xffffffff;
    };

    for (const key of Object.keys(GameConfig.CROPS)) {
      this.priceModifiers[key] = 0.85 + rand() * 0.30;
    }
    for (const key of Object.keys(GameConfig.ANIMALS)) {
      const { product } = GameConfig.ANIMALS[key];
      this.priceModifiers[product] = 0.85 + rand() * 0.30;
    }
  }

  /** Retorna preço de compra de uma semente */
  getSeedBuyPrice(cropType) {
    const base = GameConfig.CROPS[cropType]?.seedCost || 0;
    return Math.ceil(base * (this.priceModifiers[cropType] || 1));
  }

  /** Retorna preço de venda de uma colheita ou produto */
  getSellPrice(itemId) {
    const def = this.scene.systems.inventory.getItemDef(itemId);
    if (!def) return 0;
    const base = def.sellPrice || 0;
    const modKey = def.cropType || itemId;
    return Math.ceil(base * (this.priceModifiers[modKey] || 1));
  }

  /** Compra item — retorna true se sucesso */
  buy(itemId, qty, pricePerUnit) {
    const total = pricePerUnit * qty;
    if (this.gold < total) {
      this.emit('buy-failed', { reason: 'sem_dinheiro' });
      return false;
    }
    const leftover = this.scene.systems.inventory.addItem(itemId, qty);
    if (leftover > 0) {
      this.emit('buy-failed', { reason: 'inventario_cheio' });
      return false;
    }
    this.gold -= total;
    this._addHistory('compra', itemId, qty, -total);
    this.emit('money-changed', this.gold, -total);
    return true;
  }

  /** Vende item do inventário — retorna true se sucesso */
  sell(itemId, qty) {
    const price = this.getSellPrice(itemId);
    if (!this.scene.systems.inventory.removeItem(itemId, qty)) {
      return false;
    }
    const earned = price * qty;
    this.gold += earned;
    this._addHistory('venda', itemId, qty, earned);
    this.emit('money-changed', this.gold, earned);
    return true;
  }

  /** Adiciona gold diretamente (colheita, missões) */
  addGold(amount) {
    this.gold += amount;
    this._addHistory('ganho', 'gold', 1, amount);
    this.emit('money-changed', this.gold, amount);
  }

  /** Deduz gold diretamente (alimentação animal, etc.) */
  deductGold(amount) {
    if (this.gold < amount) return false;
    this.gold -= amount;
    this._addHistory('gasto', 'gold', 1, -amount);
    this.emit('money-changed', this.gold, -amount);
    return true;
  }

  _addHistory(type, itemId, qty, goldDelta) {
    this.transactionHistory.unshift({ type, itemId, qty, goldDelta, timestamp: Date.now() });
    if (this.transactionHistory.length > 20) this.transactionHistory.pop();
  }

  /** Atualiza preços ao virar estação */
  onSeasonChanged(seasonIndex) {
    this._generateSeasonPrices(seasonIndex * 999983);
    this.emit('prices-updated');
  }

  getSaveData() {
    return {
      gold: this.gold,
      priceModifiers: this.priceModifiers,
      transactionHistory: this.transactionHistory,
    };
  }

  loadSaveData(data) {
    if (!data) return;
    this.gold = data.gold ?? GameConfig.STARTING_MONEY;
    this.priceModifiers = data.priceModifiers || {};
    this.transactionHistory = data.transactionHistory || [];
  }
}
