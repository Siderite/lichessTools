(() => {
  class ForkBehaviorTool extends LiChessTools.Tools.ToolBase {

    dependencies = ['RandomVariation', 'EmitRedraw', 'EmitChapterChange', 'TranspositionBehavior', 'InterceptEventHandlers', 'Dialog'];

    preferences = [
      {
        name: 'forkBehavior',
        category: 'analysis',
        type: 'single',
        possibleValues: ['hidden', 'normal', 'hybrid', 'chessbase'],
        defaultValue: 'normal',
        offValue: 'normal',
        advanced: true
      }
    ];

    intl = {
      'en-US': {
        'options.analysis': 'Analysis',
        'options.forkBehavior': 'Next move behavior for variations',
        'forkBehavior.hidden': 'Hidden',
        'forkBehavior.normal': 'Normal',
        'forkBehavior.hybrid': 'Hybrid',
        'forkBehavior.chessbase': 'Force choice',
        'movesGroupLabel': 'Moves',
        'transposGroupLabel': 'Transpositions'
      },
      'ro-RO': {
        'options.analysis': 'Analiz\u0103',
        'options.forkBehavior': 'Comportament la mutare urm\u0103toare pentru varia\u0163ii',
        'forkBehavior.hidden': 'Ascunse',
        'forkBehavior.normal': 'Normal',
        'forkBehavior.hybrid': 'Hibrid',
        'forkBehavior.chessbase': 'For\u0163eaz\u0103 alegerea',
        'movesGroupLabel': 'Mut\u0103ri',
        'transposGroupLabel': 'Transpozi\u0163ii'
      }
    }

    getMoveText = (move, isTranspo, length) => {
      const lt = this.lichessTools;
      length = length || 0;
      let result = '';
      if (!length || lt.getMoverFromNode(move) == 'white') {
        result += lt.getSanPrefix(move.ply);
      }
      result += move.san;
      if (move.glyphs?.length) {
        result+=move.glyphs.map(g=>g.symbol).join('');
      }
      if (length < 5 && move.children.length == 1) {
        result += ' ' + this.getMoveText(move.children[0], false, length + 1);
      } else if (move.children.length) {
        result += ' '+lt.icon.Ellipsis;
      }
      return result;
    };

    showPopupDirect = async (nextMoves, nextTranspos) => {
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const analysis = lichess.analysis;
      const trans = lt.translator;
      const $ = lt.$;
      const hasTranspos = !!nextTranspos.length;
      const size = nextMoves.length + nextTranspos.length + (hasTranspos ? 2 : 0);
      let dlg = null;
      let selectElem = null;
      const selectedIndex = analysis?.fork?.selectedIndex || 0;
      if (lt.isMobile()) {
        selectElem = $('<ul>');
        let container = hasTranspos && nextMoves.length
          ? $('<ul>').text(trans.noarg('movesGroupLabel')).appendTo(selectElem)
          : selectElem;
        let index = 0;
        for (const move of nextMoves) {
          $('<li>')
            .attr('value', move.uci+' '+(move.path||''))
            .attr('fen', move.fen)
            .toggleClass('selected',selectedIndex == index)
            .text(this.getMoveText(move, false))
            .appendTo(container);
          index++;
        }
        if (hasTranspos) {
          container = $('<ul>').text(trans.noarg('transposGroupLabel')).appendTo(selectElem);
          for (const move of nextTranspos) {
            $('<li>')
              .attr('value', move.uci + ' ' + move.path)
              .attr('fen', move.fen)
              .text(this.getMoveText(move, true))
              .appendTo(container);
          }
        }
        dlg = await lt.dialog({
          htmlText: selectElem[0].outerHTML
        });
      } else {
        selectElem = $('<select>')
          .attr('size', size);
        let container = hasTranspos && nextMoves.length
          ? $('<optgroup>').attr('label', trans.noarg('movesGroupLabel')).appendTo(selectElem)
          : selectElem;
        let index = 0;
        for (const move of nextMoves) {
          $('<option>')
            .attr('value', move.uci+' '+(move.path||''))
            .attr('fen', move.fen)
            .text(this.getMoveText(move, false))
            .appendTo(container);
          index++;
        }
        if (hasTranspos) {
          container = $('<optgroup>').attr('label', trans.noarg('transposGroupLabel')).appendTo(selectElem);
          for (const move of nextTranspos) {
            $('<option>')
              .attr('value', move.uci + ' ' + move.path)
              .attr('fen', move.fen)
              .text(this.getMoveText(move, true))
              .appendTo(container);
          }
        }
        dlg = await lt.dialog({
          htmlText: selectElem[0].outerHTML + '<span class="dialog-actions"><button class="button submit">' + trans.noarg('ok') + '</button></span>'
        });
      }
      const dismissForkDialog = (dialogElement, onDismissed) => {
        const plyListener = dialogElement.lichessToolsPlyListener;
        if (plyListener) {
          lt.uiApi.events.off('ply', plyListener);
          dialogElement.lichessToolsPlyListener = null;
        }
        dialogElement.dismissDialog();
        onDismissed?.();
      };
      const clearHovering = () => analysis.explorer.setHovering(analysis.node.fen, null);
      $('dialog.lichessTools-forkBehavior-chessbase')
        .each((i,e)=>dismissForkDialog(e));
      dlg.showModal();
      const f = () => dismissForkDialog(dlg, clearHovering);
      dlg.lichessToolsPlyListener = f;
      lt.uiApi.events.on('ply',f);
      $('<a class="lichessTools-infoIcon">')
        .attr('href', '/page/ltPreferences#forkBehavior')
        .attr('target', '_blank')
        .attr('title', trans.noarg('options.forkBehavior'))
        .attr('data-icon', lt.icon.InfoCircle)
        .appendTo(dlg);
      $(dlg)
        .addClass('lichessTools-forkBehavior-chessbase');
      selectElem = $('select,ul', dlg).eq(0);
      const makeMove = (ev) => {
        ev?.preventDefault();
        const val = selectElem.val() || $(ev?.target).attr('value');
        if (!val) {
          return;
        }
        dismissForkDialog(dlg, clearHovering);
        const [uci, path] = val.split(' ');
        if (path) {
          analysis.userJumpIfCan(path);
        } else {
          analysis.playUci(uci);
        }
        lt.analysisRedraw();
      }

      const highlight = (ev) => {
        const val = selectElem.val() || $(ev?.target).attr('value');
        if (!val) return;
        const [uci, path] = val.split(' ');
        analysis.explorer.setHovering(analysis.node.fen, uci);
        const fork = analysis.fork;
        if (!fork?.forks?.length) return;
        const index = fork.forks.findIndex(c => c.uci == uci);
        if (index < 0 || fork.selectedIndex == index) return;
        fork.selectedIndex = index;
        analysis.setAutoShapes();
        lt.analysisRedraw();
      };

      const mobileMakeMove = (ev) => {
        ev?.preventDefault();
        const elem = $(ev?.target);
        if (!elem.length) return;
        if (!elem.is('.selected')) {
          $('li', selectElem).removeClass('selected');
          elem.addClass('selected');
          highlight(ev);
          return;
        }
        makeMove(ev);
      };

      $('button.submit', dlg).on('click', (ev) => {
        ev.preventDefault();
        makeMove();
      });
      selectElem.on('change', highlight);
      selectElem.find('option')
        .on('mousedown', (ev) => { if (ev.button == 0 && ev.target?.selected) makeMove(); })
        .on('dblclick', makeMove)
        .on('contextmenu', makeMove);
      selectElem.find('li')
        .on('click', mobileMakeMove);

      const keyHandler = (ev) => {
        if (ev.altKey || ev.ctrlKey) return;
        if (ev.shiftKey) {
          const dir = ev.code == 'ShiftLeft' ? -1 : 1;
          const e = ev.currentTarget;
          e.selectedIndex = (e.selectedIndex + e.options.length + dir) % e.options.length;
          highlight();
          $(e).find('option').eq(e.selectedIndex)[0]?.focus();
          e.focus();
          return;
        }
        switch (ev.key) {
          case 'ArrowRight':
          case 'Enter':
            ev.preventDefault();
            ev.stopPropagation();
            makeMove();
            break;
          case 'ArrowLeft':
            ev.preventDefault();
            ev.stopPropagation();
            dismissForkDialog(dlg, clearHovering);
            break;
        };
      };

      selectElem.each((i, e) => {
        if (e.selectedIndex != selectedIndex) {
          e.selectedIndex = selectedIndex;
        }
        if (lt.global.document.activeElement != e) {
          lt.requestAF(()=>{
            $(e).find('option').eq(selectedIndex)[0]?.focus();
            e.focus();
          },'forkBehavior');
        }
        e.addEventListener('keydown', keyHandler, { capture: true });
        e.addEventListener('focusin',()=>{
          const activeElement = lt.global.document.activeElement;
          if (activeElement.parentElement == e) {
            const index = activeElement.index;
            if (Number.isInteger(index)) {
              e.selectedIndex = index;
              selectElem.trigger('change');
            }
          }
        });
      });
      highlight();
    };

    showPopup = async (nextMoves, nextTranspos) => {
      try {
        if (this.inShowPopup) return;
        this.inShowPopup = true;
        return await this.showPopupDirect(nextMoves, nextTranspos);
      } finally {
        this.inShowPopup = false;
      }
    };

    mousewheelHandler = (ev) => {
      this.mousewheelOn = true;
      try {
        this.oldWheelHandler(ev);
      } finally {
        this.mousewheelOn = false;
      }
    };

    pointermoveHandler = (ev) => {
      this.pointermoveOn = true;
      try {
        this.oldPointerMove(ev);
      } finally {
        this.pointermoveOn = false;
      }
    };

    nextResult = false;
    bindFork = () => {
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const $ = lt.$;
      const analysis = lichess?.analysis;
      if (!analysis) return;
      if (analysis.gamebookPlay()) return;
      if (['hybrid', 'chessbase'].includes(this.options.value)) {
        const board = $('div.main-board');
        if (!board.prop('forkBehavior_init')) {
          this.oldWheelHandler = lt.getEventHandlers($('.main-board')[0], 'wheel')[0];
          if (this.oldWheelHandler) {
            lt.removeEventHandlers($('.main-board')[0], 'wheel');
            board
              .on('wheel', this.mousewheelHandler)
              .prop('forkBehavior_init', true);
          }
        }
        const analyseControls = $('div.analyse__controls');
        if (!analyseControls.prop('forkBehavior_init')) {
          this.oldPointerMove = lt.getEventHandlers(analyseControls[0], 'pointermove')[0];
          if (this.oldPointerMove) {
            lt.removeEventHandlers(analyseControls[0], 'pointermove');
            analyseControls
              .on('pointermove', this.pointermoveHandler)
              .prop('forkBehavior_init', true);
          }
        }

        $('div.analyse__fork').each((i, e) => {
          if (e.lichessTools_forkBehavior_init) return;
          e.lichessTools_forkBehavior_init = true;
          e.addEventListener('pointerdown', () => this.inForkClick = true, { capture: true });
          for (const eventName of ['click','pointerup','pointercancel','mouseout']) {
            e.addEventListener(eventName, () => this.inForkClick = false, { capture: false });
          }
        });
        if (!lt.isWrappedFunction(analysis.fork.proceed, 'forkBehavior')) {
          analysis.fork.proceed = lt.wrapFunction(analysis.fork.proceed, {
            id: 'forkBehavior',
            before: ($this, ...args) => {
              const inHscrub = !!lt.tools.MobileExperienceTool?.g?.lastMove;
              if (this.mousewheelOn || this.pointermoveOn || analysis.gamebookPlay() || inHscrub) {
                this.nextResult = undefined;
                return;
              }
              const nextMoves = lt.getNextMoves(analysis.node, true, false);
              const nextTranspos = lt.getNextMoves(analysis.node, false, true);
              const nextSans = nextMoves.concat(nextTranspos).map(m => m.san);
              const noDuplicates = lt.transpositionBehavior?.groupSameMove;
              const nextSansCount = noDuplicates
                ? new Set(nextSans).size
                : nextSans.length;
              if (!this.inForkClick && (nextSansCount > 1 || nextTranspos.length)) {
                switch (this.options.value) {
                  case 'hybrid':
                    const disclosureMode = analysis.settings?.disclosureMode;
                    if (disclosureMode) break;
                    if (this.variationSelect != analysis.path) {
                      this.variationSelect = analysis.path;
                      $('.analyse__tools').addClass('lichessTools-forkBehavior-hybrid');
                      this.nextResult = true;
                      return false;
                    }
                    break;
                  case 'chessbase':
                    this.showPopup(nextMoves, nextTranspos);
                    this.nextResult = true;
                    return false;
                }
              }
              this.nextResult = undefined;
            },
            after: ($this, result, ...args) => {
              return this.nextResult || result;
            }
          });
        }
        if (!lt.isWrappedFunction(analysis.jump, 'forkBehavior')) {
          analysis.jump = lt.wrapFunction(analysis.jump, {
            id: 'forkBehavior',
            after: ($this, result, ...args) => {
              this.clearVariationSelect();
            }
          });
        }
      }
    };

    clearVariationSelect = () => {
      this.variationSelect = 'unset';
      $('.analyse__tools')
        .removeClass('lichessTools-forkBehavior-hidden')
        .removeClass('lichessTools-forkBehavior-hybrid');
    };

    async start() {
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      if (!lichess || !lt.uiApi) return;
      const $ = lt.$;
      const value = lt.currentOptions.getValue('forkBehavior');
      this.logOption('Fork behavior', value);
      this.options = {
        value: value
      };
      const analysis = lichess?.analysis;
      if (!analysis) return;
      analysis.fork.proceed = lt.unwrapFunction(analysis.fork.proceed, 'forkBehavior');
      analysis.jump = lt.unwrapFunction(analysis.jump, 'forkBehavior');
      lt.pubsub.off('lichessTools.redraw', this.bindFork);
      lt.pubsub.off('lichessTools.chapterChange', this.clearVariationSelect);
      if (this.oldWheelHandler) {
        $('div.main-board')
          .off('wheel', this.mousewheelHandler)
          .on('wheel', this.oldWheelHandler);
        this.oldWheelHandler = null;
      }
      if (this.oldPointerMove) {
        $('div.analyse__controls')
          .off('pointermove', this.pointermoveHandler)
          .on('pointermove', this.oldPointerMove);
        this.oldPointerMove = null;
      }
      this.clearVariationSelect();
      if (['hybrid', 'chessbase'].includes(value)) {
        lt.pubsub.on('lichessTools.redraw', this.bindFork);
        this.bindFork();
        lt.pubsub.on('lichessTools.chapterChange', this.clearVariationSelect);
      }
      $('.analyse__tools')
        .toggleClassSafe('lichessTools-forkBehavior-hidden',value == 'hidden');
    }

  }
  LiChessTools.Tools.ForkBehavior = ForkBehaviorTool;
})();
