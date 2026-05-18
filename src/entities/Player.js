import { GameConfig } from '../config/GameConfig.js';

const DIR = { DOWN: 0, LEFT: 1, RIGHT: 2, UP: 3 };

export class Player {
  constructor(scene, x, y) {
    this.scene = scene;
    this.x = x;
    this.y = y;

    this.speed = 150;
    this.direction = DIR.DOWN;
    this.stamina = GameConfig.MAX_STAMINA;
    this.isMoving = false;

    // Joystick virtual (mobile)
    this._joystick = null;
    this._joystickData = { active: false, dx: 0, dy: 0 };

    this._sprite = null;
    this._shadowSprite = null;
    this._dustEmitter = null;

    this._createSprite(x, y);
    this._setupAnimations();
    this._setupInput();
    this._setupCamera();
  }

  _createSprite(x, y) {
    // Sombra
    this._shadowSprite = this.scene.add.ellipse(x, y + 10, 20, 8, 0x000000, 0.3);
    this._shadowSprite.setDepth(9);

    // Sprite do jogador
    this._sprite = this.scene.physics.add.sprite(x, y, 'player');
    this._sprite.setDisplaySize(28, 40);
    this._sprite.setDepth(30);
    this._sprite.setCollideWorldBounds(true);

    // Partículas de pó ao andar
    this._dustEmitter = this.scene.add.particles(0, 0, 'particle_dot', {
      speed: { min: 10, max: 30 },
      angle: { min: 160, max: 200 },
      scale: { start: 0.8, end: 0 },
      lifespan: 350,
      frequency: -1,
      quantity: 2,
      tint: 0xc8a060,
    });
    this._dustEmitter.setDepth(8);
  }

  _setupAnimations() {
    const anims = this.scene.anims;

    if (anims.exists('player_walk_down')) return;

    const createAnim = (key, startFrame, endFrame) => {
      anims.create({
        key,
        frames: anims.generateFrameNumbers('player', { start: startFrame, end: endFrame }),
        frameRate: 8,
        repeat: -1,
      });
    };

    createAnim('player_walk_down',  0, 2);
    createAnim('player_walk_left',  3, 5);
    createAnim('player_walk_right', 6, 8);
    createAnim('player_walk_up',    9, 11);
    createAnim('player_idle_down',  0, 0);
    createAnim('player_idle_left',  3, 3);
    createAnim('player_idle_right', 6, 6);
    createAnim('player_idle_up',    9, 9);
  }

  _setupInput() {
    this._keys = this.scene.input.keyboard.addKeys({
      up:    Phaser.Input.Keyboard.KeyCodes.W,
      down:  Phaser.Input.Keyboard.KeyCodes.S,
      left:  Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      upArr:    Phaser.Input.Keyboard.KeyCodes.UP,
      downArr:  Phaser.Input.Keyboard.KeyCodes.DOWN,
      leftArr:  Phaser.Input.Keyboard.KeyCodes.LEFT,
      rightArr: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      interact: Phaser.Input.Keyboard.KeyCodes.E,
      interact2: Phaser.Input.Keyboard.KeyCodes.F,
    });

    // Joystick virtual para mobile
    if (this.scene.sys.game.device.os.android || this.scene.sys.game.device.os.iOS) {
      this._setupJoystick();
    }
  }

  _setupJoystick() {
    const { GAME_WIDTH, GAME_HEIGHT } = GameConfig;
    const cx = 80, cy = GAME_HEIGHT - 80;
    const maxRadius = 40;

    const base = this.scene.add.circle(cx, cy, maxRadius, 0xffffff, 0.2)
      .setScrollFactor(0).setDepth(1000);
    const stick = this.scene.add.circle(cx, cy, 18, 0xffffff, 0.5)
      .setScrollFactor(0).setDepth(1001);

    this.scene.input.on('pointerdown', (p) => {
      if (p.x < GameConfig.GAME_WIDTH / 2) {
        this._joystickData.active = true;
        this._joystickData.startX = p.x;
        this._joystickData.startY = p.y;
      }
    });
    this.scene.input.on('pointermove', (p) => {
      if (!this._joystickData.active) return;
      const dx = p.x - this._joystickData.startX;
      const dy = p.y - this._joystickData.startY;
      const len = Math.sqrt(dx * dx + dy * dy);
      const clamp = Math.min(len, maxRadius);
      const nx = len > 0 ? dx / len : 0;
      const ny = len > 0 ? dy / len : 0;
      this._joystickData.dx = nx;
      this._joystickData.dy = ny;
      stick.setPosition(
        this._joystickData.startX + nx * clamp,
        this._joystickData.startY + ny * clamp
      );
    });
    this.scene.input.on('pointerup', () => {
      this._joystickData.active = false;
      this._joystickData.dx = 0;
      this._joystickData.dy = 0;
      stick.setPosition(cx, cy);
    });
  }

  _setupCamera() {
    const cam = this.scene.cameras.main;
    cam.startFollow(this._sprite, true, 0.1, 0.1);
    cam.setZoom(1);
    const mapW = GameConfig.MAP_WIDTH * GameConfig.TILE_SIZE * GameConfig.SCALE;
    const mapH = GameConfig.MAP_HEIGHT * GameConfig.TILE_SIZE * GameConfig.SCALE;
    cam.setBounds(0, 0, mapW, mapH);
  }

  /** Atualiza movimento e animação */
  update(delta) {
    const keys = this._keys;
    let vx = 0, vy = 0;

    if (this._joystickData.active) {
      vx = this._joystickData.dx;
      vy = this._joystickData.dy;
    } else {
      if (keys.left.isDown  || keys.leftArr.isDown)  vx = -1;
      if (keys.right.isDown || keys.rightArr.isDown) vx = 1;
      if (keys.up.isDown    || keys.upArr.isDown)    vy = -1;
      if (keys.down.isDown  || keys.downArr.isDown)  vy = 1;

      // Normaliza diagonal
      if (vx !== 0 && vy !== 0) {
        vx *= 0.707;
        vy *= 0.707;
      }
    }

    this._sprite.setVelocity(vx * this.speed, vy * this.speed);

    this.isMoving = vx !== 0 || vy !== 0;

    if (vy > 0)       this.direction = DIR.DOWN;
    else if (vy < 0)  this.direction = DIR.UP;
    else if (vx < 0)  this.direction = DIR.LEFT;
    else if (vx > 0)  this.direction = DIR.RIGHT;

    const dirNames = ['down', 'left', 'right', 'up'];
    const dir = dirNames[this.direction];

    if (this.isMoving) {
      this._sprite.play(`player_walk_${dir}`, true);
      // Pó a cada 300ms
      if (!this._dustTimer || Date.now() - this._dustTimer > 300) {
        this._dustEmitter.explode(2, this._sprite.x, this._sprite.y + 10);
        this._dustTimer = Date.now();
      }
    } else {
      this._sprite.play(`player_idle_${dir}`, true);
    }

    // Sincroniza sombra
    this._shadowSprite.setPosition(this._sprite.x, this._sprite.y + 14);

    // Stamina — recupera à noite
    if (this.scene.systems.dayNight?.isNight() && this.stamina < GameConfig.MAX_STAMINA) {
      this.stamina = Math.min(GameConfig.MAX_STAMINA, this.stamina + 0.01 * delta / 16);
    }
  }

  /** Retorna true no frame em que E/F é pressionado */
  isInteractPressed() {
    return Phaser.Input.Keyboard.JustDown(this._keys.interact) ||
           Phaser.Input.Keyboard.JustDown(this._keys.interact2);
  }

  /** Gasta stamina numa ação */
  useStamina(amount) {
    this.stamina = Math.max(0, this.stamina - amount);
    return this.stamina > 0;
  }

  get x() { return this._sprite ? this._sprite.x : this._x; }
  set x(v) { this._x = v; if (this._sprite) this._sprite.x = v; }

  get y() { return this._sprite ? this._sprite.y : this._y; }
  set y(v) { this._y = v; if (this._sprite) this._sprite.y = v; }

  getSprite() { return this._sprite; }

  getSaveData() {
    return {
      x: this._sprite?.x || 0,
      y: this._sprite?.y || 0,
      stamina: this.stamina,
    };
  }

  loadSaveData(data) {
    if (!data) return;
    if (this._sprite) {
      this._sprite.setPosition(data.x, data.y);
    }
    this.stamina = data.stamina ?? GameConfig.MAX_STAMINA;
  }
}
