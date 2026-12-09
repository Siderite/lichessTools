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
      }
    ];

    intl = {
      'en-US': {
        'options.analysis': 'Analysis',
        'options.ctrlArrows': 'Ctrl-right to play random next move from list'
      },
      'ro-RO': {
        'options.analysis': 'Analiz\u0103',
        'options.ctrlArrows': 'Ctrl-dreapta pentru a alege la \u00eent\u00E2mplare o urm\u0103toare mutare'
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
      lt.unbindKeyHandler('ctrl+right', true);
      lt.unbindKeyHandler('ctrl+left', true);
      if (this.options.enabled) {
        if (!lt.isBindingDisabled?.(['ctrl', '&rarr;'])) {
          lt.bindKeyHandler('ctrl+right', this.playRandomVariation);
        }
        if (!lt.isBindingDisabled?.(['ctrl', '&larr;'])) {
          lt.bindKeyHandler('ctrl+left', this.backOneMove);
        }
      }
    };

    async start() {
      const lt = this.lichessTools;
      const value = lt.currentOptions.getValue('ctrlArrows');
      this.options = { enabled: !!value };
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
