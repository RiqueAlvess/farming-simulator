import { GameConfig } from '../config/GameConfig.js';

export class DayNightSystem extends Phaser.Events.EventEmitter {
  constructor(scene) {
    super();
    this.scene = scene;

    this.day = 1;
    this.hour = GameConfig.START_HOUR;
    this.minute = 0;
    this.seasonIndex = 0;
    this.totalDays = 0;

    // Overlay escurecimento noite
    this._overlay = null;
    this._elapsed = 0;

    // ms por hora de jogo
    this._msPerHour = GameConfig.DAY_LENGTH_MS / GameConfig.HOURS_PER_DAY;
    this._msPerMinute = this._msPerHour / 60;

    // Cria overlay de dia/noite sobre a cena de jogo
    this._createOverlay();
  }

  _createOverlay() {
    const { GAME_WIDTH, GAME_HEIGHT } = GameConfig;
    this._overlay = this.scene.add.rectangle(
      GAME_WIDTH / 2, GAME_HEIGHT / 2,
      GAME_WIDTH, GAME_HEIGHT,
      0x000020, 0
    );
    this._overlay.setScrollFactor(0);
    this._overlay.setDepth(900);
  }

  /** Atualiza o ciclo temporal — chamado a cada frame */
  update(delta) {
    this._elapsed += delta;

    while (this._elapsed >= this._msPerMinute) {
      this._elapsed -= this._msPerMinute;
      this._advanceMinute();
    }

    this._updateOverlay();
  }

  _advanceMinute() {
    this.minute++;
    if (this.minute >= 60) {
      this.minute = 0;
      this._advanceHour();
    }
  }

  _advanceHour() {
    const prevHour = this.hour;
    this.hour = (this.hour + 1) % 24;
    this.emit('hour-changed', this.hour);

    if (this.hour === 0) {
      this._advanceDay();
    }
  }

  _advanceDay() {
    this.day++;
    this.totalDays++;
    const prevSeason = this.seasonIndex;

    if (this.day > GameConfig.SEASON_LENGTH_DAYS) {
      this.day = 1;
      this.seasonIndex = (this.seasonIndex + 1) % GameConfig.SEASONS.length;
      this.emit('season-changed', this.seasonIndex);
    }

    this.emit('day-changed', { day: this.day, season: this.seasonIndex, totalDays: this.totalDays });
  }

  _updateOverlay() {
    const h = this.hour + this.minute / 60;
    let alpha = 0;
    let color = 0x000030;

    if (h >= 18 && h < 20) {
      // Entardecer — laranja
      const t = (h - 18) / 2;
      alpha = t * 0.3;
      color = 0x301000;
    } else if (h >= 20 || h < 4) {
      // Noite — azul escuro
      alpha = 0.52;
      color = 0x000020;
    } else if (h >= 4 && h < 6) {
      // Amanhecer — laranja claro
      const t = 1 - (h - 4) / 2;
      alpha = t * 0.3;
      color = 0x201008;
    } else {
      alpha = 0;
    }

    this._overlay.setFillStyle(color, alpha);
  }

  /** Retorna modificador de crescimento da estação atual */
  getGrowthModifier() {
    switch (this.seasonIndex) {
      case 0: return 1.0;   // Primavera
      case 1: return 1.2;   // Verão
      case 2: return 0.9;   // Outono
      case 3: return 0.0;   // Inverno — sem crescimento
      default: return 1.0;
    }
  }

  /** Verifica se é período noturno (personagem dormindo) */
  isNight() {
    return this.hour >= GameConfig.NIGHT_START || this.hour < GameConfig.NIGHT_END;
  }

  /** Formata hora como string "HH:MM" */
  getTimeString() {
    const h = String(this.hour).padStart(2, '0');
    const m = String(this.minute).padStart(2, '0');
    return `${h}:${m}`;
  }

  getCurrentSeason() {
    return GameConfig.SEASONS[this.seasonIndex];
  }

  getSaveData() {
    return {
      day: this.day,
      hour: this.hour,
      minute: this.minute,
      seasonIndex: this.seasonIndex,
      totalDays: this.totalDays,
    };
  }

  loadSaveData(data) {
    if (!data) return;
    this.day = data.day || 1;
    this.hour = data.hour || GameConfig.START_HOUR;
    this.minute = data.minute || 0;
    this.seasonIndex = data.seasonIndex || 0;
    this.totalDays = data.totalDays || 0;
  }
}
