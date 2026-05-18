import { GameConfig } from '../config/GameConfig.js';

// Tamanho real de tile no mundo (tile_size × scale)
const TS = GameConfig.TILE_SIZE * GameConfig.SCALE; // 48px

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    this._showLoadingBar();
  }

  create() {
    this._generateTileset();     // Tileset único 720×48 (15 tiles de 48×48)
    this._generateIndivTiles();  // Texturas individuais para plots/UI
    this._generatePlayerSprite();
    this._generateCropSprites();
    this._generateAnimalSprites();
    this._generateNPCSprite();
    this._generateParticle();

    this.scene.start('MenuScene');
  }

  _showLoadingBar() {
    const { GAME_WIDTH, GAME_HEIGHT } = GameConfig;
    const cx = GAME_WIDTH / 2, cy = GAME_HEIGHT / 2;

    this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x0a0600);
    this.add.text(cx, cy - 60, 'Farming Dynasty 2', {
      fontSize: '32px', color: '#ffd700', fontStyle: 'bold',
    }).setOrigin(0.5);

    const barW = 400, barH = 24;
    this.add.rectangle(cx, cy + 10, barW, barH, 0x333333);
    const bar = this.add.rectangle(cx - barW / 2, cy + 10, 0, barH, 0x5aaa3c).setOrigin(0, 0.5);
    this.add.text(cx, cy + 44, 'Gerando mundo...', { fontSize: '14px', color: '#aaa' }).setOrigin(0.5);

    this.tweens.add({ targets: bar, width: barW, duration: 800, ease: 'Sine.easeIn' });
  }

  /**
   * Gera tileset único — 15 tiles × 48px = 720×48px.
   * Cada tile corresponde a um índice em GameConfig.TILES.
   */
  _generateTileset() {
    const t = TS; // 48px por tile
    const NUM_TILES = 15;
    const W = t * NUM_TILES, H = t;

    const g = this.make.graphics({ x: 0, y: 0, add: false });

    const drawTile = (idx, drawFn) => {
      const ox = idx * t;
      drawFn(g, ox, 0, t);
    };

    // 0: GRASS
    drawTile(0, (g, x, y, s) => {
      g.fillStyle(0x4a7c2f); g.fillRect(x, y, s, s);
      g.fillStyle(0x5a8a3c, 0.5); g.fillRect(x+6, y+8, 8, 8);
      g.fillStyle(0x3a6a20, 0.4); g.fillRect(x+28, y+18, 8, 8);
      g.fillStyle(0x6aaa3c, 0.3); g.fillRect(x+14, y+33, 10, 6);
    });

    // 1: DIRT
    drawTile(1, (g, x, y, s) => {
      g.fillStyle(0x8b6040); g.fillRect(x, y, s, s);
      g.fillStyle(0x7a5030, 0.4); g.fillRect(x+8, y+8, 6, 6);
      g.fillStyle(0xaa7050, 0.3); g.fillRect(x+28, y+28, 8, 6);
    });

    // 2: WATER
    drawTile(2, (g, x, y, s) => {
      g.fillStyle(0x1c68c0); g.fillRect(x, y, s, s);
      g.fillStyle(0x4488dd, 0.5); g.fillRect(x+2, y+12, s-4, 6);
      g.fillStyle(0x4488dd, 0.4); g.fillRect(x+4, y+30, s-8, 6);
      g.fillStyle(0xaaccff, 0.2); g.fillRect(x+10, y+6, 8, 3);
    });

    // 3: TILLED
    drawTile(3, (g, x, y, s) => {
      g.fillStyle(0x5a3820); g.fillRect(x, y, s, s);
      for (let row = 3; row < s; row += 12) {
        g.fillStyle(0x3a2010, 0.6); g.fillRect(x, y+row, s, 5);
      }
    });

    // 4: PATH
    drawTile(4, (g, x, y, s) => {
      g.fillStyle(0x908070); g.fillRect(x, y, s, s);
      g.fillStyle(0x706050, 0.5); g.fillRect(x+2, y+2, 18, 18);
      g.fillStyle(0x706050, 0.5); g.fillRect(x+26, y+26, 18, 18);
      g.fillStyle(0xaaa090, 0.3); g.fillRect(x+22, y+2, 22, 18);
    });

    // 5: WOOD_FLOOR
    drawTile(5, (g, x, y, s) => {
      g.fillStyle(0xaa7744); g.fillRect(x, y, s, s);
      g.fillStyle(0x886622, 0.5); g.fillRect(x, y, s, 4);
      g.fillStyle(0x886622, 0.5); g.fillRect(x, y+s/2, s, 4);
      g.fillStyle(0xcc9966, 0.3); g.fillRect(x+4, y+6, s-8, s/2-8);
    });

    // 6: STONE
    drawTile(6, (g, x, y, s) => {
      g.fillStyle(0x888888); g.fillRect(x, y, s, s);
      g.fillStyle(0x555555, 0.5); g.fillRect(x, y, s, 2);
      g.fillStyle(0x555555, 0.5); g.fillRect(x, y, 2, s);
      g.fillStyle(0xaaaaaa, 0.3); g.fillRect(x+4, y+4, 18, 18);
      g.fillStyle(0x555555, 0.5); g.fillRect(x, y+s/2, s, 2);
    });

    // 7: FENCE_H
    drawTile(7, (g, x, y, s) => {
      g.fillStyle(0x4a7c2f); g.fillRect(x, y, s, s);
      g.fillStyle(0xaa7744); g.fillRect(x, y+s/2-6, s, 12);
      g.fillStyle(0x886633, 0.7); g.fillRect(x, y+s/2-6, s, 2);
      g.fillStyle(0xcc9966, 0.5); g.fillRect(x, y+s/2-4, s, 3);
    });

    // 8: FENCE_V
    drawTile(8, (g, x, y, s) => {
      g.fillStyle(0x4a7c2f); g.fillRect(x, y, s, s);
      g.fillStyle(0xaa7744); g.fillRect(x+s/2-6, y, 12, s);
      g.fillStyle(0x886633, 0.7); g.fillRect(x+s/2-6, y, 2, s);
      g.fillStyle(0xcc9966, 0.5); g.fillRect(x+s/2-4, y, 3, s);
    });

    // 9: FENCE_CORNER
    drawTile(9, (g, x, y, s) => {
      g.fillStyle(0x4a7c2f); g.fillRect(x, y, s, s);
      g.fillStyle(0xaa7744);
      g.fillRect(x+s/2-6, y, 12, s);
      g.fillRect(x, y+s/2-6, s, 12);
      g.fillStyle(0x886633, 0.5);
      g.fillRect(x+s/2-6, y, 2, s);
      g.fillRect(x, y+s/2-6, s, 2);
    });

    // 10: GRASS_FLOWER
    drawTile(10, (g, x, y, s) => {
      g.fillStyle(0x4a7c2f); g.fillRect(x, y, s, s);
      g.fillStyle(0xff8844); g.fillCircle(x+10, y+10, 5);
      g.fillStyle(0xffff44); g.fillCircle(x+32, y+28, 5);
      g.fillStyle(0xff44aa); g.fillCircle(x+20, y+38, 4);
    });

    // 11: FOREST
    drawTile(11, (g, x, y, s) => {
      g.fillStyle(0x1a4010); g.fillRect(x, y, s, s);
      g.fillStyle(0x2a6018, 0.8); g.fillCircle(x+16, y+20, 14);
      g.fillStyle(0x1a5010, 0.8); g.fillCircle(x+32, y+26, 12);
      g.fillStyle(0x3a8020, 0.5); g.fillCircle(x+10, y+36, 9);
    });

    // 12: SAND
    drawTile(12, (g, x, y, s) => {
      g.fillStyle(0xd4b068); g.fillRect(x, y, s, s);
      g.fillStyle(0xbaa050, 0.4); g.fillRect(x+8, y+12, 6, 6);
      g.fillStyle(0xe0c080, 0.3); g.fillRect(x+28, y+28, 8, 6);
    });

    // 13: WALL
    drawTile(13, (g, x, y, s) => {
      g.fillStyle(0x706060); g.fillRect(x, y, s, s);
      g.fillStyle(0x504848, 0.6); g.fillRect(x, y, s, 4);
      g.fillStyle(0x504848, 0.6); g.fillRect(x, y+s/2, s, 4);
      g.fillStyle(0x504848, 0.6); g.fillRect(x, y, 4, s/2);
      g.fillStyle(0x504848, 0.6); g.fillRect(x+s/2, y+s/2, 4, s/2);
      g.fillStyle(0x908080, 0.4); g.fillRect(x+6, y+6, 16, 16);
      g.fillStyle(0x908080, 0.4); g.fillRect(x+26, y+28, 14, 14);
    });

    // 14: DOOR
    drawTile(14, (g, x, y, s) => {
      g.fillStyle(0x705040); g.fillRect(x, y, s, s);
      g.fillStyle(0x503020); g.fillRect(x+4, y, s-8, s-4);
      g.fillStyle(0xd4a060, 0.4); g.fillRect(x+8, y+4, s-18, 16);
      g.fillStyle(0xffd700); g.fillCircle(x+s-10, y+s/2, 4);
    });

    g.generateTexture('tileset', W, H);
    g.destroy();
  }

  /** Gera texturas individuais para uso em plots/UI (tamanho TS) */
  _generateIndivTiles() {
    const t = TS;
    const pairs = [
      ['tile_grass',   (g) => { g.fillStyle(0x4a7c2f); g.fillRect(0,0,t,t); g.fillStyle(0x6aaa3c,0.3); g.fillRect(10,10,8,8); }],
      ['tile_dirt',    (g) => { g.fillStyle(0x8b6040); g.fillRect(0,0,t,t); }],
      ['tile_tilled',  (g) => { g.fillStyle(0x5a3820); g.fillRect(0,0,t,t); for(let y=3;y<t;y+=12){g.fillStyle(0x3a2010,0.6);g.fillRect(0,y,t,5);} }],
      ['tile_path',    (g) => { g.fillStyle(0x908070); g.fillRect(0,0,t,t); }],
      ['tile_wood',    (g) => { g.fillStyle(0xaa7744); g.fillRect(0,0,t,t); }],
      ['tile_water',   (g) => { g.fillStyle(0x1c68c0); g.fillRect(0,0,t,t); g.fillStyle(0x4488dd,0.4); g.fillRect(4,14,t-8,8); }],
      ['tile_forest',  (g) => { g.fillStyle(0x1a4010); g.fillRect(0,0,t,t); g.fillStyle(0x2a6018,0.8); g.fillCircle(t/2,t/2,t/3); }],
      ['tile_wall',    (g) => { g.fillStyle(0x706060); g.fillRect(0,0,t,t); }],
      ['tile_stone',   (g) => { g.fillStyle(0x888888); g.fillRect(0,0,t,t); }],
      ['tile_fence_h', (g) => { g.fillStyle(0xaa7744); g.fillRect(0,t/2-6,t,12); }],
      ['tile_fence_v', (g) => { g.fillStyle(0xaa7744); g.fillRect(t/2-6,0,12,t); }],
    ];

    for (const [key, fn] of pairs) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      fn(g);
      g.generateTexture(key, t, t);
      g.destroy();
    }
  }

  /**
   * Gera spritesheet do jogador como RenderTexture.
   * Layout: 3 colunas (frames) × 4 linhas (direções).
   * Cada frame: 16×24px → total 48×96px.
   * Frames 0-2: descendo, 3-5: esquerda, 6-8: direita, 9-11: subindo.
   */
  _generatePlayerSprite() {
    const fw = 16, fh = 24;
    const cols = 3, rows = 4;
    const sheetW = fw * cols, sheetH = fh * rows;

    const rt = this.make.renderTexture({ x: 0, y: 0, width: sheetW, height: sheetH, add: false });
    const g  = this.make.graphics({ x: 0, y: 0, add: false });

    const drawPlayerFrame = (col, row, facing, walkPhase) => {
      const fx = col * fw, fy = row * fh;
      g.clear();

      // Sombra
      g.fillStyle(0x000000, 0.18);
      g.fillEllipse(fx + fw/2, fy + fh - 2, fw - 4, 4);

      // Pernas animadas
      const legAnim = walkPhase === 0 ? 0 : (walkPhase === 1 ? 3 : -3);
      g.fillStyle(0x3050aa);
      g.fillRect(fx + 3,      fy + 14 + legAnim, 5, 8);
      g.fillRect(fx + 8,      fy + 14 - legAnim, 5, 8);

      // Sapatos
      g.fillStyle(0x331100);
      g.fillRect(fx + 2,      fy + 20 + legAnim, 6, 3);
      g.fillRect(fx + 8,      fy + 20 - legAnim, 6, 3);

      // Corpo
      g.fillStyle(0x44aa44);
      g.fillRect(fx + 2, fy + 7, fw - 4, 8);

      // Braços
      g.fillStyle(0x338833);
      if (facing === 'left')  g.fillRect(fx,       fy + 8, 3, 6);
      if (facing === 'right') g.fillRect(fx + fw-3, fy + 8, 3, 6);
      if (facing === 'down' || facing === 'up') {
        g.fillRect(fx,        fy + 8, 3, 5);
        g.fillRect(fx + fw-3, fy + 8, 3, 5);
      }

      // Mãos
      g.fillStyle(0xffcc88);
      if (facing === 'left')  g.fillCircle(fx + 1,      fy + 14, 2);
      if (facing === 'right') g.fillCircle(fx + fw - 1, fy + 14, 2);

      // Pescoço + cabeça
      g.fillStyle(0xffcc88);
      g.fillRect(fx + 5, fy + 3, fw - 10, 6);

      // Cabelo (depende da direção)
      g.fillStyle(0x774422);
      if (facing !== 'up') g.fillRect(fx + 4, fy + 1, fw - 8, 4);
      else                  g.fillRect(fx + 3, fy + 1, fw - 6, 5);

      // Rosto (apenas frente e lados)
      if (facing === 'down') {
        g.fillStyle(0x222222);
        g.fillRect(fx + 5, fy + 5, 2, 2);
        g.fillRect(fx + 9, fy + 5, 2, 2);
        g.fillStyle(0xff8888, 0.5);
        g.fillRect(fx + 6, fy + 7, 4, 1);
      } else if (facing === 'right') {
        g.fillStyle(0x222222); g.fillRect(fx + fw - 5, fy + 5, 2, 2);
      } else if (facing === 'left') {
        g.fillStyle(0x222222); g.fillRect(fx + 3, fy + 5, 2, 2);
      }

      rt.draw(g, 0, 0);
    };

    const dirFacing = ['down', 'left', 'right', 'up'];
    const phases    = [0, 1, 2];

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        drawPlayerFrame(col, row, dirFacing[row], phases[col]);
      }
    }

    rt.saveTexture('player');

    // Adiciona dados de frame para uso como spritesheet
    const texture = this.textures.get('player');
    let frameIdx = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        texture.add(frameIdx++, 0, col * fw, row * fh, fw, fh);
      }
    }

    g.destroy();
  }

  /** Gera sprites de culturas — uma textura por tipo e estágio */
  _generateCropSprites() {
    const cropKeys = Object.keys(GameConfig.CROPS);
    const ts = TS;

    // Textura vazia de referência
    const ge = this.make.graphics({ x: 0, y: 0, add: false });
    ge.fillStyle(0x5a3820); ge.fillRect(0, 0, ts, ts);
    ge.generateTexture('crop_empty', ts, ts);
    ge.destroy();

    cropKeys.forEach((key, ki) => {
      const def = GameConfig.CROPS[key];
      for (let stage = 0; stage < def.stages; stage++) {
        const g = this.make.graphics({ x: 0, y: 0, add: false });
        const progress = stage / Math.max(1, def.stages - 1);

        // Solo
        g.fillStyle(0x5a3820); g.fillRect(0, ts * 0.65, ts, ts * 0.35);

        const stemH = Math.max(4, Math.floor(progress * ts * 0.58));
        const stX = ts / 2 - 2;

        // Caule
        g.fillStyle(0x3a7810);
        g.fillRect(stX, ts - stemH, 4, stemH);

        // Folhas
        if (stage >= 1) {
          g.fillStyle(0x5aaa20);
          g.fillRect(stX - 8, ts - stemH + stemH * 0.4, 9, 5);
          g.fillRect(stX + 4, ts - stemH + stemH * 0.5, 9, 5);
        }

        // Fruta/flor
        if (stage >= def.stages - 2) {
          const color = def.color;
          const size = stage === def.stages - 1 ? 10 : 7;
          g.fillStyle(color);
          g.fillCircle(ts / 2, ts - stemH - 2, size);
          if (stage === def.stages - 1) {
            g.fillStyle(0xffffff, 0.4);
            g.fillCircle(ts / 2 - 3, ts - stemH - 4, 4);
          }
        }

        g.generateTexture(`crop_${key}_${stage}`, ts, ts);
        g.destroy();
      }
    });
  }

  /** Gera sprites dos animais */
  _generateAnimalSprites() {
    const ts = TS;
    const specs = {
      chicken: (g) => {
        g.fillStyle(0xfff0d0); g.fillEllipse(ts/2, ts*0.65, ts*0.6, ts*0.5);
        g.fillCircle(ts*0.65, ts*0.35, ts*0.2);
        g.fillStyle(0xff8800); g.fillTriangle(ts*0.8, ts*0.33, ts*0.95, ts*0.42, ts*0.8, ts*0.5);
        g.fillStyle(0xff2200); g.fillRect(ts*0.62, ts*0.16, ts*0.1, ts*0.16);
        g.fillStyle(0x222222); g.fillCircle(ts*0.72, ts*0.3, ts*0.055);
        g.fillStyle(0xfff0d0); g.fillRect(ts*0.35, ts*0.82, ts*0.1, ts*0.18);
        g.fillRect(ts*0.5, ts*0.82, ts*0.1, ts*0.18);
      },
      cow: (g) => {
        g.fillStyle(0xf0e8d8); g.fillRect(ts*0.15, ts*0.42, ts*0.7, ts*0.45);
        g.fillCircle(ts/2, ts*0.32, ts*0.28);
        g.fillStyle(0x444444); g.fillCircle(ts*0.38, ts*0.52, ts*0.12);
        g.fillStyle(0xffeecc);
        g.fillTriangle(ts*0.28, ts*0.15, ts*0.35, ts*0.04, ts*0.43, ts*0.15);
        g.fillTriangle(ts*0.55, ts*0.15, ts*0.62, ts*0.04, ts*0.68, ts*0.15);
        g.fillStyle(0x222222); g.fillCircle(ts*0.38, ts*0.28, ts*0.06); g.fillCircle(ts*0.62, ts*0.28, ts*0.06);
        g.fillStyle(0xff8888, 0.8); g.fillEllipse(ts/2, ts*0.42, ts*0.3, ts*0.18);
        g.fillStyle(0xf0e8d8);
        g.fillRect(ts*0.2, ts*0.82, ts*0.12, ts*0.18);
        g.fillRect(ts*0.35, ts*0.82, ts*0.12, ts*0.18);
        g.fillRect(ts*0.52, ts*0.82, ts*0.12, ts*0.18);
        g.fillRect(ts*0.67, ts*0.82, ts*0.12, ts*0.18);
      },
      sheep: (g) => {
        g.fillStyle(0xe8e8e8); g.fillCircle(ts*0.32, ts*0.5, ts*0.22); g.fillCircle(ts*0.65, ts*0.5, ts*0.22); g.fillCircle(ts/2, ts*0.4, ts*0.22);
        g.fillStyle(0xffddaa); g.fillCircle(ts/2, ts*0.3, ts*0.2);
        g.fillStyle(0x222222); g.fillCircle(ts*0.42, ts*0.28, ts*0.055); g.fillCircle(ts*0.58, ts*0.28, ts*0.055);
        g.fillStyle(0x888888);
        g.fillRect(ts*0.3, ts*0.78, ts*0.1, ts*0.2);
        g.fillRect(ts*0.45, ts*0.78, ts*0.1, ts*0.2);
        g.fillRect(ts*0.58, ts*0.78, ts*0.1, ts*0.2);
      },
    };

    for (const [key, drawFn] of Object.entries(specs)) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      drawFn(g);
      g.generateTexture(`animal_${key}`, ts, ts);
      g.destroy();
    }
  }

  /** Gera sprite do NPC mercador */
  _generateNPCSprite() {
    const ts = TS;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    // Corpo — roupão
    g.fillStyle(0x884422); g.fillRect(ts*0.2, ts*0.45, ts*0.6, ts*0.5);
    // Cabeça
    g.fillStyle(0xffcc88); g.fillRect(ts*0.25, ts*0.18, ts*0.5, ts*0.32);
    // Chapéu
    g.fillStyle(0x441100);
    g.fillRect(ts*0.12, ts*0.1, ts*0.76, ts*0.12);
    g.fillRect(ts*0.28, ts*0.0, ts*0.44, ts*0.12);
    // Olhos
    g.fillStyle(0x222222);
    g.fillRect(ts*0.32, ts*0.27, ts*0.1, ts*0.08);
    g.fillRect(ts*0.58, ts*0.27, ts*0.1, ts*0.08);
    // Bigode
    g.fillStyle(0x553311);
    g.fillRect(ts*0.34, ts*0.38, ts*0.32, ts*0.06);
    // Cinto
    g.fillStyle(0x221100); g.fillRect(ts*0.2, ts*0.68, ts*0.6, ts*0.08);
    g.fillStyle(0xddaa00); g.fillRect(ts*0.42, ts*0.68, ts*0.16, ts*0.08);

    g.generateTexture('npc_merchant', ts, ts);
    g.destroy();
  }

  /** Gera partícula simples para efeitos */
  _generateParticle() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff); g.fillCircle(4, 4, 4);
    g.generateTexture('particle_dot', 8, 8);
    g.destroy();
  }
}
