import { GameConfig }  from './config/GameConfig.js';
import { BootScene }   from './scenes/BootScene.js';
import { MenuScene }   from './scenes/MenuScene.js';
import { GameScene }   from './scenes/GameScene.js';
import { UIScene }     from './scenes/UIScene.js';
import { PauseScene }  from './scenes/PauseScene.js';

const config = {
  type: Phaser.AUTO,
  width:  GameConfig.GAME_WIDTH,
  height: GameConfig.GAME_HEIGHT,
  backgroundColor: '#0a1a06',
  parent: 'game-container',

  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false,
    },
  },

  scene: [BootScene, MenuScene, GameScene, UIScene, PauseScene],

  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },

  render: {
    pixelArt: true,
    antialias: false,
  },
};

// Inicia o jogo
const game = new Phaser.Game(config);

// Expõe globalmente para debug (removível em produção)
window.__fd2 = game;
