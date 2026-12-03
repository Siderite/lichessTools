(() => {
  // What the side not to move threatens: hand it the turn (a null move) and search.
  // Chess has no pass, so the position with the turn flipped asks "what would the
  // opponent do with a free move". Two answers are needed and both are wanted clean:
  // the best reply and the best *other* reply. The threat is the gap between them,
  // because two moves in a row are worth something on their own and that much is not
  // a plan the player has to answer. The reply must also force - take something, give
  // check or promote - a quiet move gains from tempo, not from a threat.
  // search: (fen, opts) => { cp, mate, pv }, White's point of view, pv an array of UCI
  // moves. opts.rootMoves restricts the root (UCI searchmoves), supplied by the caller:
  // no engine is touched here, so the caller decides depth, time and hash clearing.
  class NullMoveThreat {
    static THREAT_WIN_PCT = 10;
    static THREAT_SPECIFIC_PCT = 5;

    // Win percentage for one side from one engine score. null when the score is missing,
    // which the comparisons below read as "nothing to say".
    static winPct(score, side) {
      if (!score) return null;
      return LiChessTools.Scoring.winPct(score?.cp, score?.mate, side === 'white');
    }

    // fen: the position; search: the engine call; opts.now and opts.free let a caller
    // hand searches it already paid for. null when there is no threat worth stating.
    static threat(fen, search, opts) {
      const F = LiChessTools.PositionFacts;
      const co = F.co;
      const board = F.positionFromFen(fen);
      if (!board) return null;
      const me = board.turn;
      const side = F.other(me);
      // no null move while in check, and none when passing exposes the king
      if (board.isCheck()) return null;
      const passedFen = F.nullMoveFen(fen);
      const passedPos = F.positionFromFen(passedFen);
      if (!passedPos || passedPos.isCheck()) return null;

      const free = opts?.free ?? search(passedFen);
      if (!free || !free.pv || !free.pv.length) return null;
      const move = co.parseUci(free.pv[0]);
      if (!move || !F.isLegal(passedPos, move)) return null;

      const mate = free.mate !== null && free.mate !== undefined
        && (+free.mate > 0) == (side === 'white');
      if (!mate && !F.isForcing(passedPos, move)) return null;

      const now = opts?.now ?? search(fen);
      let gain = this.winPct(free, side) - this.winPct(now, side);
      if (gain === null || Number.isNaN(gain)) return null;
      let specific = gain;
      if (!mate) {
        if (gain < THREAT_WIN_PCT) return null;
        const others = F.legalUciWithout(passedPos, move);
        if (others.length) {
          const rest = search(passedFen, { rootMoves: others });
          if (rest?.pv?.length) specific = this.winPct(free, side) - this.winPct(rest, side);
        }
        if (specific === null || specific < THREAT_SPECIFIC_PCT) return null;
        gain = Math.min(gain, specific);
      }

      const victim = passedPos.board.get(move.to);
      return {
        side: side,
        from: move.from,
        to: move.to,
        uci: co.makeUci(move),
        san: F.san(passedPos, move),
        role: passedPos.board.get(move.from)?.role,
        takes: victim ? victim.color : null,
        check: F.givesCheck(passedPos, move),
        promotion: move.promotion || null,
        mate: mate,
        gain: gain,
        specific: specific,
        line: free.pv,
      };
    }
  }

  LiChessTools.NullMoveThreat = NullMoveThreat;
})();
