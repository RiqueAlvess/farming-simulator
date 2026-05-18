import { GameConfig } from '../config/GameConfig.js';

export class ShopPanel {
  constructor(scene) {
    // scene é a GameScene
    this.scene      = scene;
    this.visible    = false;
    this.activeTab  = 'buy';
    this._container = null;
  }

  /** Abre o painel sem pausar a GameScene (o player simplesmente para de se mover) */
  open() {
    if (this.visible) return;
    this.visible = true;
    this._build();
  }

  /** Fecha o painel */
  close() {
    if (!this.visible) return;
    this.visible = false;
    this._container?.destroy(true);
    this._container = null;
  }

  _build() {
    const { GAME_WIDTH, GAME_HEIGHT } = GameConfig;
    const PW = 520, PH = 420;
    const px = (GAME_WIDTH - PW) / 2, py = (GAME_HEIGHT - PH) / 2;

    this._container = this.scene.add.container(px, py);
    this._container.setScrollFactor(0).setDepth(500);

    // Fundo
    const bg = this.scene.add.rectangle(PW / 2, PH / 2, PW, PH, 0x0e0800, 0.97);
    bg.setStrokeStyle(2, 0xc8a040);
    this._container.add(bg);

    // Título
    this._container.add(
      this.scene.add.text(PW / 2, 18, '🏪  Loja do Mercador', {
        fontSize: '18px', color: '#ffd700', fontStyle: 'bold',
      }).setOrigin(0.5)
    );

    // Botão fechar
    const closeBtn = this.scene.add.text(PW - 14, 8, '✕', {
      fontSize: '16px', color: '#ff8888',
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => this.close());
    this._container.add(closeBtn);

    // Dica de teclado
    this._container.add(
      this.scene.add.text(PW / 2, PH - 12, '[E] fechar', {
        fontSize: '10px', color: '#666',
      }).setOrigin(0.5, 1)
    );

    this._buildTabs(PW);
    this._buildItemList(PW, PH);
  }

  _buildTabs(PW) {
    [{ key: 'buy', label: 'Comprar' }, { key: 'sell', label: 'Vender' }]
      .forEach((tab, i) => {
        const active = this.activeTab === tab.key;
        const bg = this.scene.add.rectangle(90 + i * 110, 42, 100, 28,
          active ? 0x8b6020 : 0x3a2810, active ? 1 : 0.8);
        bg.setStrokeStyle(1, 0xc8a040).setInteractive({ useHandCursor: true });
        bg.on('pointerdown', () => { this.activeTab = tab.key; this.close(); this.open(); });

        const txt = this.scene.add.text(90 + i * 110, 42, tab.label, {
          fontSize: '13px', color: active ? '#ffd700' : '#aa8844',
        }).setOrigin(0.5, 0.5);

        this._container.add([bg, txt]);
      });
  }

  _buildItemList(PW, PH) {
    const eco = this.scene.systems.economy;
    const inv = this.scene.systems.inventory;
    let items = [];

    if (this.activeTab === 'buy') {
      for (const [key, crop] of Object.entries(GameConfig.CROPS)) {
        items.push({ id: `seed_${key}`, label: `Semente de ${crop.name}`, price: eco.getSeedBuyPrice(key) });
      }
      items.push({ id: 'animal_feed', label: 'Ração Animal', price: 5 });
    } else {
      const sellable = Object.keys(GameConfig.CROPS)
        .concat(['egg', 'milk', 'wool']);
      for (const id of sellable) {
        const qty = inv.countItem(id);
        if (qty > 0) {
          const def = inv.getItemDef(id);
          items.push({ id, label: def?.name || id, price: eco.getSellPrice(id), qty });
        }
      }
      if (!items.length) {
        this._container.add(
          this.scene.add.text(PW / 2, PH / 2, 'Nenhum item para vender.', {
            fontSize: '14px', color: '#888',
          }).setOrigin(0.5)
        );
        this._addBalanceFooter(PW, PH, eco);
        return;
      }
    }

    const startY = 68, rowH = 38;
    items.slice(0, 9).forEach((item, idx) => {
      const ry = startY + idx * rowH;

      const rowBg = this.scene.add.rectangle(PW / 2, ry + rowH / 2, PW - 32, rowH - 4, 0x1e1008, 0.8);
      rowBg.setInteractive({ useHandCursor: true });
      rowBg.on('pointerover', () => rowBg.setFillStyle(0x3a2018, 0.9));
      rowBg.on('pointerout',  () => rowBg.setFillStyle(0x1e1008, 0.8));
      this._container.add(rowBg);

      this._container.add(
        this.scene.add.text(24, ry + rowH / 2, item.label, {
          fontSize: '12px', color: '#ddc080',
        }).setOrigin(0, 0.5)
      );

      if (item.qty != null) {
        this._container.add(
          this.scene.add.text(PW - 195, ry + rowH / 2, `x${item.qty}`, {
            fontSize: '11px', color: '#888',
          }).setOrigin(0, 0.5)
        );
      }

      const priceColor = this.activeTab === 'buy' ? '#ff9944' : '#88dd44';
      this._container.add(
        this.scene.add.text(PW - 120, ry + rowH / 2, `${item.price}G`, {
          fontSize: '13px', color: priceColor, fontStyle: 'bold',
        }).setOrigin(0.5, 0.5)
      );

      const label = this.activeTab === 'buy' ? 'Comprar' : 'Vender';
      const btnBg  = this.scene.add.rectangle(PW - 36, ry + rowH / 2, 56, 26,
        this.activeTab === 'buy' ? 0x1a3a66 : 0x1a4422);
      btnBg.setStrokeStyle(1, this.activeTab === 'buy' ? 0x6699cc : 0x44aa44);
      btnBg.setInteractive({ useHandCursor: true });
      btnBg.on('pointerdown', () => this._doTransaction(item, 1));
      this._container.add(btnBg);
      this._container.add(
        this.scene.add.text(PW - 36, ry + rowH / 2, label, {
          fontSize: '10px', color: '#fff',
        }).setOrigin(0.5, 0.5)
      );
    });

    this._addBalanceFooter(PW, PH, eco);
  }

  _addBalanceFooter(PW, PH, eco) {
    this._balanceTxt = this.scene.add.text(PW / 2, PH - 28,
      `Saldo: ${eco.gold}${GameConfig.CURRENCY_SYMBOL}`, {
      fontSize: '14px', color: '#ffd700', fontStyle: 'bold',
    }).setOrigin(0.5, 0.5);
    this._container.add(this._balanceTxt);
  }

  _doTransaction(item, qty) {
    const eco = this.scene.systems.economy;
    let ok = false;

    if (this.activeTab === 'buy') {
      ok = eco.buy(item.id, qty, item.price);
      if (ok) {
        this.scene.events.emit('show-toast', `Comprou ${qty}× ${item.label}`);
      } else {
        this.scene.events.emit('show-toast', 'Ouro insuficiente!', 'error');
      }
    } else {
      ok = eco.sell(item.id, qty);
      if (ok) {
        this.scene.events.emit('show-toast', `Vendeu ${qty}× ${item.label} por ${item.price}G`);
      } else {
        this.scene.events.emit('show-toast', 'Sem itens!', 'error');
      }
    }

    // Reconstrói lista após transação
    if (ok) { this.close(); this.open(); }
  }
}
