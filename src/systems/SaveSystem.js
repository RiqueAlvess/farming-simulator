const SAVE_KEY     = 'fd2_save';
const SAVE_VERSION = 1;

export class SaveSystem {
  constructor(scene) {
    // scene é a GameScene
    this.scene = scene;
    this._autoSaveTimer = null;
    this._boundUnload   = this._onUnload.bind(this);
    window.addEventListener('beforeunload', this._boundUnload);
  }

  /** Inicia autosave a cada 60 segundos */
  startAutoSave() {
    this._autoSaveTimer = setInterval(() => this.save(), 60000);
  }

  stopAutoSave() {
    if (this._autoSaveTimer) {
      clearInterval(this._autoSaveTimer);
      this._autoSaveTimer = null;
    }
    window.removeEventListener('beforeunload', this._boundUnload);
  }

  /** Serializa e grava o estado do jogo no localStorage */
  save() {
    try {
      const gs = this.scene;
      if (!gs || !gs.systems) return false;

      const data = {
        version:   SAVE_VERSION,
        timestamp: Date.now(),
        player:    gs.player  ? gs.player.getSaveData()             : null,
        inventory: gs.systems.inventory ? gs.systems.inventory.getSaveData() : null,
        plots:     gs.systems.planting  ? gs.systems.planting.getSaveData()  : null,
        animals:   gs.systems.animal    ? gs.systems.animal.getSaveData()    : null,
        economy:   gs.systems.economy   ? gs.systems.economy.getSaveData()   : null,
        world:     gs.systems.dayNight  ? gs.systems.dayNight.getSaveData()  : null,
      };

      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      gs.events.emit('game-saved');
      return true;
    } catch (e) {
      return false;
    }
  }

  /** Carrega save do localStorage; retorna objeto ou null */
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.version !== SAVE_VERSION) return null;
      return data;
    } catch {
      return null;
    }
  }

  /** Verifica existência de save */
  hasSave() {
    return localStorage.getItem(SAVE_KEY) !== null;
  }

  /** Remove save */
  deleteSave() {
    localStorage.removeItem(SAVE_KEY);
  }

  _onUnload() {
    this.save();
  }
}
