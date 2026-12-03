(() => {
  // The XPGN payload builder, so a file written here can be read by that repo's reader
  // unchanged. Field names, insertion order, points of view and the mate scale follow the
  // emitter in the xpgn_generator repo (readme.md, analyzer.py position_record / search_position
  // / played_move_cp, features.py, config.py, and Test.xpgn as the only v2 sample). Only the
  // engine facts differ from theirs, and the engine block says which engine made them.
  class XpgnTranslator {
    static FORMAT = 'XPGN';
    static VERSION = 2;
    static DEPTH = 8;
    static SHALLOW_DEPTH = 2;
    // Their mate scale keeps the UCI move distance against this constant, which is what
    // python-chess Mate(n).score(mate_score=10000) returns; our own convention folds 100
    // centipawns per move and lives in ChessMetrics.getCentipawnOnlyValue instead.
    static MATE_SCORE = 10000;

    // The position facts the payload needs that no engine is involved in: whose turn it is,
    // whether a king is attacked, and whether the game has already finished. null means the
    // board could not be read, which is different from a readable board that is not a check.
    static gameFacts(fen) {
      const co = LiChessTools.chessopsModule;
      if (!co || !fen) return null;
      const pos = LiChessTools.MoveGen.positionFromFen(fen, co);
      if (!pos) return null;
      const whiteToMove = pos.turn === 'white';
      return {
        whiteToMove: whiteToMove,
        check: pos.isCheck(),
        gameOver: pos.isEnd(),
        checkmate: pos.isCheckmate(),
      };
    }

    // One engine info line turned into their scale and their point of view. Our engine
    // reports from the side to move, their cp and mate fields are white's, and a mate keeps
    // its UCI move distance rather than our hundred-centipawn one.
    static scoreOf(info, whiteToMove) {
      if (!info) return null;
      const rawMate = info.mate === undefined
        ? undefined
        : (Array.isArray(info.mate) ? info.mate[0] : info.mate);
      const sign = whiteToMove ? 1 : -1;
      if (rawMate !== undefined && rawMate !== null && String(rawMate).trim() !== '') {
        const moves = +rawMate;
        return {
          cp: sign * LiChessTools.Scoring.xpgnMateCp(moves),
          mate: sign * moves,
        };
      }
      const rawCp = info.cp === undefined
        ? undefined
        : (Array.isArray(info.cp) ? info.cp[0] : info.cp);
      if (rawCp === undefined || rawCp === null || Number.isNaN(+rawCp)) return null;
      return { cp: sign * (+rawCp), mate: null };
    }

    // One engine info line in centipawns from the side to move, on their mate scale. This is
    // the unit a regret between two searches of the same position is taken in, since both
    // sides of that difference are reported against the same side to move.
    static stmCp(info) {
      if (!info) return null;
      const rawMate = info.mate === undefined
        ? undefined
        : (Array.isArray(info.mate) ? info.mate[0] : info.mate);
      if (rawMate !== undefined && rawMate !== null && String(rawMate).trim() !== '') {
        return LiChessTools.Scoring.xpgnMateCp(+rawMate);
      }
      const rawCp = info.cp === undefined ? undefined : (Array.isArray(info.cp) ? info.cp[0] : info.cp);
      if (rawCp === undefined || rawCp === null) return null;
      return +rawCp;
    }

    // Their finished-position branch: search_position returns no engine call there, a
    // checkmate is the bare mate constant against the side that just lost, a draw is level,
    // and no move is reported either way.
    static terminalScore(whiteToMove, checkmate) {
      const cp = checkmate
        ? (whiteToMove ? -XpgnTranslator.MATE_SCORE : XpgnTranslator.MATE_SCORE)
        : 0;
      return {
        cp: cp,
        mate: checkmate ? 0 : null,
        best: null,
        bestSan: null,
        shallowCp: cp,
        shallowBest: null,
        shallowBestSan: null,
        shallowRegretCp: 0,
        stmCp: checkmate ? -XpgnTranslator.MATE_SCORE : 0,
      };
    }

    // Their uci field from a chessops Move: squares spelled out and the promotion letter
    // appended; a castle is already the king's move to its rook's square, which is the same
    // string their engine writes.
    static uciOf(move) {
      if (!move) return null;
      const square = (i) => 'abcdefgh'.charAt(i & 7) + (1 + (i >> 3));
      const letter = move.promotion
        ? ({ queen: 'q', knight: 'k', bishop: 'b', rook: 'r' })[move.promotion]
        : null;
      return square(move.from) + square(move.to) + (letter || '');
    }

    // The head of an engine info line's pv: the repo's listeners keep pv as an array of
    // uci strings, but a plain space-separated string is read the same way.
    static firstUci(info) {
      const pv = info?.pv;
      const head = Array.isArray(pv)
        ? pv[0]
        : (pv ? String(pv).trim().split(/\s+/)[0] : null);
      if (!head || String(head).length < 4) return null;
      return head;
    }

    // The four king fields their reader names wk / bk, projected out of our richer
    // PawnStructure.kingSafety so the payload stays exactly v2. null when that king is gone.
    static kingFacts(fen, color) {
      const co = LiChessTools.chessopsModule;
      if (!co || !fen) return null;
      const board = LiChessTools.MoveGen.boardFromFen(fen, co);
      if (!board) return null;
      // The phase of the position, so their danger is damped the way their emitter damps it.
      const safety = LiChessTools.PawnStructure.kingSafety(board, color,
        LiChessTools.Material.phaseRemaining(fen) ?? 1);
      if (!safety) return null;
      return {
        rank: safety.rank,
        shield: safety.shield,
        open: safety.open,
        near: safety.near,
      };
    }

    // XPGN's per-move regret in win-percent points: the win% of the parent's best line minus
    // the win% of the line actually played, both from the mover's point of view (their played_move_cp
    // and cp are reported that way) and floored at 0. This is the definition BrilliantMoveAnalyzer
    // already uses for bestMove.raw.winPctLoss, and the number their classify_regret in
    // blunder_analysis.py was written to read but never fed. BlunderActivity.classify is the
    // reader of the same number on our side.
    static winPctLoss(bestStmCp, playedStmCp) {
      if (bestStmCp === null || bestStmCp === undefined || playedStmCp === null || playedStmCp === undefined) return null;
      const best = LiChessTools.Scoring.centipawnsToWinPercentage(+bestStmCp);
      const played = LiChessTools.Scoring.centipawnsToWinPercentage(+playedStmCp);
      return Math.max(0, best - played);
    }

    // One ply. engine is already in their scale and point of view (scoreOf or terminalScore),
    // move is the move that led into this position and carries their mover-point-of-view
    // playedCp; the start ply has no move. The engine-free parts are read from the FEN here
    // so a caller cannot ship a ply that is missing one of them.
    static ply(fen, engine, move) {
      const facts = XpgnTranslator.gameFacts(fen);
      if (!facts) return null;
      const record = {
        fen: fen,
        check: facts.check,
        cp: engine?.cp,
        mate: engine?.mate,
        best: engine?.best,
        bestSan: engine?.bestSan,
        shallowCp: engine?.shallowCp,
        shallowBest: engine?.shallowBest,
        shallowBestSan: engine?.shallowBestSan,
        shallowRegretCp: engine?.shallowRegretCp,
        mat: {
          w: LiChessTools.Material.xpgnCounts(fen, 'white'),
          b: LiChessTools.Material.xpgnCounts(fen, 'black'),
        },
        wk: XpgnTranslator.kingFacts(fen, 'white'),
        bk: XpgnTranslator.kingFacts(fen, 'black'),
      };
      if (move) {
        record.san = move.san;
        record.uci = move.uci;
        record.side = move.side;
        record.playedCp = move.playedCp;
        record.winPctLoss = move.winPctLoss;
      }
      return record;
    }

    // Their per-game envelope: the PGN headers carried across untouched, then the plies,
    // where plies[0] is the start position and plies[i] follows the i-th half-move.
    static game(headers, plies) {
      return { headers: headers, plies: plies };
    }

    // Their collection envelope, one per PGN file, with the engine block that lets their
    // reader agree with whatever produced the numbers.
    static collection(source, games, engineName) {
      return {
        format: XpgnTranslator.FORMAT,
        version: XpgnTranslator.VERSION,
        source: source,
        engine: {
          name: engineName,
          depth: XpgnTranslator.DEPTH,
          shallowDepth: XpgnTranslator.SHALLOW_DEPTH,
          mateScore: XpgnTranslator.MATE_SCORE,
        },
        gameCount: games.length,
        games: games,
      };
    }

    // Their writer used json.dump with (",", ":") separators, so the payload is written
    // without spaces; a reader that pretty-prints it is a display choice, not a format one.
    static serialize(collection) {
      return JSON.stringify(collection);
    }
  }
  LiChessTools.XpgnTranslator = XpgnTranslator;
})();
