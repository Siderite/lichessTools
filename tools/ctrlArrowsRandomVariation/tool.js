(() => {
  class CtrlArrowsRandomVariationTool extends LiChessTools.Tools.ToolBase {

    dependencies = ['RandomVariation', 'EmitChapterChange'];

    preferences = [
      {
        name: 'ctrlArrows',
        category: 'analysis',
        type: 'single',
        possibleValues: [false, true],
        defaultValue: true,
        advanced: true
      },
      {
        name: 'ctrlArrowsForward',
        category: 'analysis',
        type: 'text',
        defaultValue: 'ctrl+right',
        advanced: true
      },
      {
        name: 'ctrlArrowsBack',
        category: 'analysis',
        type: 'text',
        defaultValue: 'ctrl+left',
        advanced: true
      }
    ];

    intl = {
      'en-US': {
        'options.analysis': 'Analysis',
        'options.ctrlArrows': 'Ctrl-right (by default) to play random next move from list',
        'options.ctrlArrowsForward': 'Shortcut for random next move',
        'options.ctrlArrowsBack': 'Shortcut for previous position'
      },
      'ro-RO': {
        'options.analysis': 'Analiz\u0103',
        'options.ctrlArrows': 'Ctrl-dreapta (implicit) pentru a alege la \u00eent\u00E2mplare o urm\u0103toare mutare',
        'options.ctrlArrowsForward': 'Combina\u0163ie pentru urm\u0103toarea mutare aleatorie',
        'options.ctrlArrowsBack': 'Combina\u0163ie pentru pozi\u0163ia precedent\u0103'
      }
    }

    prevPositions = [];
    clearPrevPositions = () => {
      this.prevPositions = [];
    };

    playRandomVariation = () => {
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      if (!lichess.analysis) return;
      const node = lichess.analysis.node;
      const path = lichess.analysis.path;
      const child = lt.getRandomVariation(node);
      if (child) {
        this.prevPositions.push({
          path: path,
          position: lt.getNodePosition(node)
        });
        lichess.analysis.userJump(child.path || (path + child.id));
        lt.analysisRedraw();
      }
    };

    backOneMove = () => {
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      if (!lichess.analysis) return;
      const path = lichess.analysis.path;
      if (!path) return;
      const prevPath = path.slice(0, -2);
      const pos = this.prevPositions.at(-1);
      if (pos && pos.path == prevPath) {
        this.prevPositions.pop();
        lichess.analysis.userJumpIfCan(prevPath);
        lt.analysisRedraw();
        return;
      }
      if (pos) {
        const prevNode = lichess.analysis.tree.nodeAtPath(prevPath);
        if (lt.getNodePosition(prevNode) === pos.position) {
          this.prevPositions.pop();
          lichess.analysis.userJump(pos.path);
          lt.analysisRedraw();
          return;
        }
        this.prevPositions = [];
      }
      lichess.analysis.userJumpIfCan(prevPath);
      lt.analysisRedraw();
    };

    bindKeys = () => {
      const lt = this.lichessTools;
      const shortcuts = this.options?.shortcuts || {};
      const boundShortcuts = this.boundShortcuts || {};
      for (const shortcut of new Set([
        'ctrl+right',
        'ctrl+left',
        boundShortcuts.forward,
        boundShortcuts.back,
        shortcuts.forward,
        shortcuts.back
      ])) {
        if (shortcut) lt.unbindKeyHandler(shortcut, true);
      }
      this.boundShortcuts = {};
      if (this.options.enabled) {
        const bindings = [
          {name: 'forward', shortcut: shortcuts.forward, handler: this.playRandomVariation},
          {name: 'back', shortcut: shortcuts.back, handler: this.backOneMove}
        ];
        if (bindings[0].shortcut && bindings[0].shortcut === bindings[1].shortcut) {
          lt.global.console.warn('CtrlArrowsRandomVariation: forward and back shortcuts must be different');
          return;
        }
        for (const {name, shortcut, handler} of bindings) {
          if (!shortcut || lt.isBindingDisabled?.(lt.getKeysFromShortcut(shortcut))) continue;
          if (lt.bindKeyHandler(shortcut, handler)) {
            this.boundShortcuts[name] = shortcut;
          } else {
            lt.global.console.warn('CtrlArrowsRandomVariation: could not bind ' + name + ' shortcut ' + shortcut);
          }
        }
      }
    };

    async start() {
      const lt = this.lichessTools;
      const value = lt.currentOptions.getValue('ctrlArrows');
      this.options = { enabled: !!value };
      this.options.shortcuts = {
        forward: (lt.currentOptions.getValue('ctrlArrowsForward') || '').trim(),
        back: (lt.currentOptions.getValue('ctrlArrowsBack') || '').trim()
      };
      this.logOption('Ctrl-arrows for random variation', value);
      this.clearPrevPositions();
      lt.pubsub.off('lichessTools.chapterChange', this.clearPrevPositions);
      if (this.options.enabled) {
        lt.pubsub.on('lichessTools.chapterChange', this.clearPrevPositions);
      }
      this.bindKeys();
    }
  }
  LiChessTools.Tools.CtrlArrowsRandomVariation = CtrlArrowsRandomVariationTool;
})();
