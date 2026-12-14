(() => {
  class CheckOrDie {

    constructor(mainPageElements = null) {
      this.mainPageElements = mainPageElements;
      this.lichessTools = mainPageElements?.lichessTools;
      this.stateKey = 'LiChessTools.checkOrDieState';
    }

    dialogClosed = true;
    co = null;
    board = null;
    boardElem = null;
    buttonsElem = null;
    rulesElem = null;
    state = null;
    puzzle = null;
    dlg = null;
    miniBoardRefreshed = false;

    add = async () => {
      const lt = this.lichessTools;
      const options = this.mainPageElements?.options;
      const $ = lt.$;
      const trans = lt.translator;
      let container = $('.lichessTools-checkOrDie');
      if (!options?.checkOrDie) {
        $('dialog.lichessTools-checkOrDieDialog').remove();
        container.remove();
        return;
      }
      if (!container.length) {
        container = $('<div class="lichessTools-checkOrDie">')
          .append('<div class="board">')
          .append($('<div class="bottom">')
            .append($('<span>').text(trans.noarg('checkOrDieText')))
            .append($('<a>')
              .attr('title', trans.noarg('checkOrDieManualTitle'))
              .attr('data-icon', lt.icon.InfoCircle)
              .attr('href', 'https://siderite.dev/blog/lichess-tools---user-manual/#mainPageElements')
              .attr('target', '_blank')
            )
          )
          .appendTo(options.puzzle?'main.lobby > .lobby__puzzle':'main.lobby');
      }

      const state = await this.getState();
      if (!state?.puzzles?.length) return;
      const currentPuzzle = this.currentPuzzle(state) || state.puzzles.at(-1);
      if (!currentPuzzle) return;

      container.find('.board')
        .empty()
        .append(
          $('<span class="mini-board mini-board--init">')
            .attr('data-state', (currentPuzzle.currentFen || currentPuzzle.fen)+','+currentPuzzle.orientation)
            .attr('title', trans.noarg('checkOrDiePlayTitle'))
            .on('click', (e) => {
              e.preventDefault();
              this.play();
            })
        )
        .each((i,e)=>lt.uiApi?.initializeDom(e));
    };

    play = async () => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      $('dialog.lichessTools-checkOrDieDialog').remove();
      this.dialogClosed = false;
      this.co = null;
      this.board = null;
      this.boardElem = null;
      this.buttonsElem = null;
      this.rulesElem = null;
      this.state = null;
      this.puzzle = null;
      this.dlg = null;
      this.miniBoardRefreshed = false;

      const state = await this.getState(true);
      const puzzle = this.currentPuzzle(state) || state.puzzles.at(-1);
      if (!puzzle) return;
      this.state = state;
      this.puzzle = puzzle;

      const dlg = await lt.dialog({
        header: $('<h2>').text(trans.noarg('checkOrDieDialogTitle')),
        closedBy: 'none',
        noClickAway: true,
        noEscClose: true,
        noDrag: true
      });
      this.dlg = dlg;

      const $dlg = $(dlg);
      $dlg.addClass('lichessTools-checkOrDieDialog');
      $dlg.on('close', () => {
        this.dialogClosed = true;
        if (!this.miniBoardRefreshed) {
          this.miniBoardRefreshed = true;
          this.mainPageElements?.addCheckOrDie?.();
        }
      });

      const closeBtn = $dlg.find('button.close-button');
      if (closeBtn.length) {
        closeBtn.on('click', (e) => {
          e.preventDefault();
          this.closeDialog();
        });
      }

      const content = $dlg.find('.dialog-content');
      if (!content.length) {
        this.closeDialog();
        return;
      }

      this.boardElem = $('<div class="board is2d">').appendTo(content);
      this.buttonsElem = $('<div class="buttons">').appendTo(content);
      this.rulesElem = $('<div class="rules">').appendTo(content);

      if (!await this.startBoard()) {
        this.closeDialog();
        return;
      }
      dlg.showModal();
      await this.refreshDialogState();
    };

    closeDialog = () => {
      if (this.dialogClosed) return;
      this.dialogClosed = true;
      this.miniBoardRefreshed = true;
      this.dlg?.dismissDialog?.();
      this.mainPageElements?.addCheckOrDie?.();
    };

    getState = async (forceCheck) => {
      const lt = this.lichessTools;
      let state = lt.storage.get(this.stateKey);
      let current = lt.api.knightmares.getDateKey();

      let daily;
      if (forceCheck) {
        try {
          daily = await lt.api.knightmares.getDailyNoCache();
          current = daily?.day;
        } catch (e) {
          lt.global.console.warn('Knightmares daily fetch failed', e);
        }
      }

      if (state?.date == current) return state;
      try {
        daily ||= await lt.api.knightmares.getDaily();
      } catch (e) {
        lt.global.console.warn('Knightmares daily fetch failed', e);
      }
      if (!daily?.duels) return state;

      state = {
        date: current,
        puzzles: daily.duels.map((d) => ({
          fen: d.fen,
          n: d.n,
          moves: [],
          solved: null,
          completed: false,
          orientation: lt.getTurnFromFen(d.fen)
        }))
      };
      lt.storage.set(this.stateKey, state);
      return state;
    };

    saveState = () => {
      if (this.state) this.lichessTools?.storage?.set(this.stateKey, this.state);
    };

    currentPuzzle = (state) => {
      const puzzles = state?.puzzles || [];
      return puzzles.find((p)=> p?.solved === null && !p?.completed &&
        Math.ceil((p?.moves?.length ?? 0) / 2) < (p?.n ?? 0));
    };

    updateRules = () => {
      if (!this.rulesElem?.length) return;
      if (this.isFinished()) {
        this.rulesElem.text('');
        return;
      }
      const trans = this.lichessTools?.translator;
      const ownMoves = Math.ceil((this.puzzle?.moves?.length ?? 0) / 2);
      const n = +(this.puzzle?.n ?? 0);
      this.rulesElem.text(trans.pluralSame('checkOrDieRulesText', Math.max(0, n - ownMoves)));
    };

    checkingDests = (fen) => {
      const MoveGen = LiChessTools.MoveGen;
      const co = this.co;
      const dests = new Map();
      if (!co || !MoveGen || !fen) return dests;

      const pos = MoveGen.positionFromFen(fen, co);
      if (!pos) return dests;

      const checks = (move)=>{
        const after = pos.clone();
        after.play(move);
        return after.isCheck();
      };
      for (const move of MoveGen.legalMoves(pos) || []) {
        // MoveGen.legalMoves assumes queen promotions. A pawn reaching the last rank
        // is offered when the queen OR the knight promotion checks - buildUci plays
        // queen first, and the knight only when the queen does not check. Rook and
        // bishop promotions are not offered: buildUci cannot reproduce them.
        const candidates = move.promotion ? [move, { ...move, promotion: 'knight' }] : [move];
        if (!candidates.some(checks)) continue;

        const from = co.makeSquare(move.from);
        const to = co.makeSquare(move.to);
        if (!from || !to) continue;
        if (!dests.has(from)) dests.set(from, []);
        dests.get(from).push(to);
      }
      return dests;
    };

    boardConfig = (includeEvents = false) => {
      const lt = this.lichessTools;
      const puzzle = this.puzzle;
      const fen = puzzle?.currentFen || puzzle?.fen || '';
      const finished = this.isFinished();
      const config = {
        fen: fen || '8/8/8/8/8/8/8/8 w KQkq - 0 1',
        orientation: puzzle?.orientation || lt.getTurnFromFen(fen),
        autoCastle: false,
        movable: {
          free: false,
          color: 'both',
          showDests: false,
          rookCastle: false,
          dests: finished ? new Map() : this.checkingDests(fen)
        },
        draggable: {
          enabled: !finished,
          autoDistance: true,
          showGhost: true,
          deleteOnDropOff: false
        },
        selectable: {
          enabled: !finished
        },
        drawable: {
          enabled: false
        },
        disableContextMenu: true,
        addDimensionsCssVarsTo: $('.lichessTools-checkOrDieDialog')[0]
      };

      if (includeEvents) {
        config.events = {
          move: (orig, dest) => {
            void this.handleMove(orig, dest);
          }
        };
      }
      return config;
    };

    startBoard = async () => {
      const lt = this.lichessTools;
      this.co = await lt.chessops();
      const MoveGen = LiChessTools.MoveGen;
      const Chessground = (await lt.lichess.asset.embedChessground())?.Chessground;
      if (!this.co || !MoveGen || !Chessground) {
        lt.global.console.warn('Check or Die board unavailable');
        return false;
      }
      try {
        this.board = Chessground(this.boardElem[0], this.boardConfig(true));
        this.boardElem[0].chessground = this.board;
      } catch (e) {
        lt.global.console.warn('Check or Die board failed', e);
        return false;
      }

      $('<div class="knight">').appendTo(this.boardElem);
      return true;
    };

    applyCurrentBoard = async () => {
      try {
        this.board?.set(this.boardConfig());
      } catch (e) {
        this.lichessTools?.global?.console?.warn('Check or Die board update failed', e);
      }
      await this.refreshDialogState();
    };

    // chessground's move event passes the captured piece as its third argument, not a
    // promotion, so the UCI is built from orig and dest alone. A pawn reaching the last
    // rank promotes to queen or knight - whichever checks the enemy king; the two can
    // never check together, since no square is attacked by both a knight jump and a
    // queen ray from the same square. When neither checks (a discovered check) queen.
    buildUci = (pos, orig, dest) => {
      if (!pos || !orig || !dest) return null;
      const co = this.co;
      const base = String(orig) + String(dest);
      const from = co.parseSquare(orig);
      const piece = from === undefined ? null : pos.board.get(from);
      const lastRank = piece?.color === 'white' ? '8' : piece?.color === 'black' ? '1' : null;
      if (!lastRank || piece.role !== 'pawn' || dest[1] !== lastRank) return base;
      for (const promo of ['q', 'n']) {
        const move = co.parseUci(base + promo);
        if (!move || !pos.isLegal(move)) continue;
        const after = pos.clone();
        after.play(move);
        if (after.isCheck()) return base + promo;
      }
      return base + 'q';
    };

    handleMove = async (orig, dest) => {
      if (this.dialogClosed || this.isFinished() || !this.puzzle || !this.co) return;
      const lt = this.lichessTools;
      const co = this.co;
      const MoveGen = LiChessTools.MoveGen;
      if (!MoveGen) return;

      const beforeFen = this.puzzle.currentFen || this.puzzle.fen;
      const orientation = this.puzzle.orientation || lt.getTurnFromFen(beforeFen);
      if (orientation !== lt.getTurnFromFen(beforeFen)) {
        await this.applyCurrentBoard();
        return;
      }
      this.puzzle.orientation = orientation;

      const pos = MoveGen.positionFromFen(beforeFen, co);
      const uci = this.buildUci(pos, orig, dest);
      const move = uci ? co.parseUci(uci) : null;
      if (!pos || !move || !pos.isLegal(move)) {
        await this.applyCurrentBoard();
        return;
      }

      const after = pos.clone();
      after.play(move);
      this.puzzle.currentFen = co.fen.makeFen(after.toSetup());
      this.puzzle.moves.push(uci);
      this.saveState();
      this.updateRules();

      const replies = MoveGen.legalMoves(after) || [];
      if (!replies.length) {
        if (this.isFinished(replies)) await this.finishPuzzle();
        await this.applyCurrentBoard();
        return;
      }

      const reply = replies[Math.floor(Math.random() * replies.length)];
      const afterReply = after.clone();
      afterReply.play(reply);
      this.puzzle.currentFen = co.fen.makeFen(afterReply.toSetup());
      this.puzzle.moves.push(co.makeUci(reply));
      this.saveState();
      this.updateRules();
      await this.applyCurrentBoard();
    };

    isFinished = (replies = null) => {
      if (this.puzzle?.completed === true) return true;
      const ownMoves = Math.ceil((this.puzzle?.moves?.length ?? 0) / 2);
      const n = +(this.puzzle?.n ?? 0);
      return ownMoves >= n || (replies !== null && !replies.length);
    };

    refreshDialogState = async () => {
      if (this.dialogClosed || !this.puzzle) return;
      if (this.isFinished()) {
        if (this.puzzle?.solved === null) await this.finishPuzzle();
        else await this.puzzleEnd();
      } else {
        this.updateRules();
      }
      const solved = this.puzzle?.solved;
      $(this.dlg)
        .toggleClass('success',solved===true)
        .toggleClass('fail',solved===false);
    };

    finishPuzzle = async () => {
      const lt = this.lichessTools;
      if (!this.puzzle) return;
      const step = (this.state?.puzzles || []).indexOf(this.puzzle);
      let result = null;
      try {
        result = await lt.api.knightmares.submitDaily(step, (this.puzzle.moves || []).join(' '));
      } catch (e) {
        lt.global.console.warn('Knightmares submission failed', e);
      }
      this.puzzle.solved = result?.solved ?? false;
      this.puzzle.completed = true;
      this.saveState();
      await this.puzzleEnd();
    };

    getSiteRedirectUrl = (seeSolution)=>{
      const lt = this.lichessTools;
      const state = this.state || {};
      let show = undefined;
      if (seeSolution) {
        const lastFailedIndex = state.puzzles?.findLastIndex(p=>p.solved===false);
        if (lastFailedIndex>=0) show = lastFailedIndex;
      }
      const params = {
        lt_id: lt.api.knightmares.getId(),
        lt_day: state.date || lt.api.knightmares.getDateKey(),
        lt_lines: state.puzzles?.map(p=>p.moves.join('-'))?.filter(Boolean)?.join(','),
        lt_show: show
      };
      return 'https://ownchess.app/check-or-die'+lt.api.queryString(params, { filterUndefined: true });
    };

    puzzleEnd = async () => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      if (this.dialogClosed || !this.buttonsElem?.length) return;

      this.rulesElem?.text('');

      const state = this.state || {};
      const puzzles = state?.puzzles || [];
      const nextIndex = puzzles.findIndex((p)=> p?.solved === null && !p?.completed &&
        Math.ceil((p?.moves?.length ?? 0) / 2) < (p?.n ?? 0));
      const nextDisabled = nextIndex < 0;

      this.buttonsElem.empty();
      const nextButton = $((nextDisabled ? '<button class="button button--disabled">' : '<button class="button">'))
        .text(trans.noarg('nextPuzzleButtonText'));
      if (nextDisabled) nextButton.attr('disabled', true);
      else nextButton.on('click', async (e)=>{
        e.preventDefault();
        this.closeDialog();
        await this.play();
      });
      this.buttonsElem.append(nextButton);

      const solved = this.puzzle?.solved;
      const resultButton = $((solved ? '<a class="button button--good">' : '<a class="button button--bad">'))
        .attr('href', this.getSiteRedirectUrl(!solved))
        .attr('target', '_blank')
        .text(trans.noarg(solved ? 'checkOrDieWebsiteButtonText' : 'seeSolutionButtonText'));
      this.buttonsElem.append(resultButton);
    };
  }

  if (LiChessTools?.Tools?.MainPageElements) {
    LiChessTools.Tools.MainPageElements.CheckOrDie = CheckOrDie;
  }
})();
