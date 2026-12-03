(() => {
  // Motifs on a line of moves: the shapes the line itself shows. Apart from the mate and
  // the sacrifice, every test needs the line to take the payoff - a fork whose second
  // target is never eaten, a pin whose victim is never taken, a discovered attack that
  // discovers nothing - so a motif here is one that is carried out, not one that is
  // merely available. Tags arrive in a fixed order, so a caller can join them.
  class TacticMotifs {
    static ORDER = [
      'mate', 'back_rank_mate', 'double_check', 'fork', 'pin', 'skewer',
      'discovered_attack', 'hanging_piece', 'capturing_defender', 'sacrifice',
      'promotion', 'advanced_pawn',
    ];
    static PLIES = 6;

    // First occupied square past `through` on the line from `frm`: the far end of a
    // potential skewer. null when the line leaves the board before then.
    static beyond(board, frm, through) {
      const df = Math.sign((through & 7) - (frm & 7)), dr = Math.sign((through >> 3) - (frm >> 3));
      if (!df && !dr) return null;
      if (df && dr && Math.abs((through & 7) - (frm & 7)) != Math.abs((through >> 3) - (frm >> 3))) return null;
      let f = (through & 7) + df, r = (through >> 3) + dr;
      while (f >= 0 && f < 8 && r >= 0 && r < 8) {
        const t = r * 8 + f;
        if (board.occupied.has(t)) return t;
        f += df; r += dr;
      }
      return null;
    }

    // Does the side named take one of the tracked pieces later in the line, there or
    // after the tracked piece has moved on to another square? Tracking is what keeps a
    // fork whose second target runs several squares from being missed.
    static capturesLater(boards, moves, from, squares, by) {
      const tracked = new Set(squares);
      for (let j = Math.max(0, from); j < moves.length; ++j) {
        const b = boards[j], mv = moves[j];
        if (!mv) continue;
        if (b.turn === by) {
          const victim = b.board.get(mv.to);
          if (victim && victim.color != by && tracked.has(mv.to)) return true;
        } else if (tracked.has(mv.from)) {
          tracked.delete(mv.from);
          tracked.add(mv.to);
        }
      }
      return false;
    }

    // fen: the position the line starts from; line: UCI moves, promotions included.
    // opts: { mate } the engine's mate score at fen in White's view, { plies } how far
    // to walk. Returns the tags in ORDER; empty when the line shows none.
    static lineMotifs(fen, line, opts) {
      const F = LiChessTools.PositionFacts;
      const co = F.co;
      const start = F.positionFromFen(fen);
      if (!start) return [];
      const me = start.turn;
      const walked = F.playLine(start, (line || []).slice(0, opts?.plies ?? TacticMotifs.PLIES));
      if (!walked.length) return [];
      const boards = [start].concat(walked);
      const moves = [];
      for (let k = 0; k < walked.length; ++k) moves.push(co.parseUci((line || [])[k]));
      const end = boards[boards.length - 1];

      const mating = (opts?.mate != null && (+opts.mate > 0) == (me == 'white'))
        || (end.isCheckmate() && end.turn != me);
      const startBalance = F.balance(boards[0].board, me);

      const tags = new Set();
      if (mating) {
        tags.add('mate');
        if (end.isCheckmate()) {
          const homeRank = end.turn == 'white' ? 0 : 7;
          const king = end.board.kingOf(end.turn);
          const last = moves[moves.length - 1];
          const piece = last ? boards[boards.length - 2].board.get(last.from)?.role : null;
          if (king !== undefined && (king >> 3) == homeRank && (piece == 'rook' || piece == 'queen')
            && (last.to >> 3) == homeRank) tags.add('back_rank_mate');
        }
      }

      for (let i = 0; i < moves.length; ++i) {
        const b = boards[i], after = boards[i + 1], mv = moves[i];
        if (!mv || b.turn != me) continue;
        if (after.isCheck() && F.checkers(after.board, after.turn).length >= 2) tags.add('double_check');

        const mover = after.board.get(mv.to);
        if (!mover) continue;

        if (mv.promotion) tags.add('promotion');
        else if (mover.role == 'pawn') {
          const rel = me == 'white' ? mv.to >> 3 : 7 - (mv.to >> 3);
          if (rel == 6 || (rel == 5 && LiChessTools.PawnStructure.isPassed(after.board, mv.to, me == 'white'))) tags.add('advanced_pawn');
        }

        if (F.isCapture(b, mv) && b.board.get(mv.to)) {
          const victim = b.board.get(mv.to);
          if (victim && victim.role != 'pawn' && i === 0
            && !F.attackersBy(b.board, victim.color, mv.to).length) tags.add('hanging_piece');
          if (victim && i + 2 < boards.length) {
            const guarded = F.defenders(b.board, victim.color, mv.to);
            if (guarded.length && this.capturesLater(boards, moves, i + 1, guarded, me)) tags.add('capturing_defender');
          }
        }

        const targets = new Set();
        for (const sq of LiChessTools.MoveGen.attacks(after.board, mv.to)) {
          const p = after.board.get(sq);
          if (!p || p.color == me) continue;
          if (p.role == 'king' || F.pieceValue(p.role) > F.pieceValue(mover.role)
            || (F.pieceValue(p.role) >= 3 && !F.attackersBy(after.board, p.color, sq).length)) targets.add(sq);
        }
        if (targets.size >= 2) {
          const king = after.board.kingOf(F.other(me));
          const won = [...targets].filter((t) => t != king);
          if (won.length && this.capturesLater(boards, moves, i + 1, won, me)) tags.add('fork');
        }

        if (mover.role == 'bishop' || mover.role == 'rook' || mover.role == 'queen') {
          for (const sq of LiChessTools.MoveGen.attacks(after.board, mv.to)) {
            const pinned = after.board.get(sq);
            if (!pinned || pinned.color == me || pinned.role == 'king') continue;
            if (F.pinBy(after.board, pinned.color, sq) === null) continue;
            if (!F.pinLine(after.board, sq).includes(mv.to)) continue;
            if (!this.capturesLater(boards, moves, i + 1, [sq], me)) continue;
            tags.add('pin');
            break;
          }
          for (const sq of LiChessTools.MoveGen.attacks(after.board, mv.to)) {
            const front = after.board.get(sq);
            if (!front || front.color == me) continue;
            if (front.role != 'king' && front.role != 'queen' && front.role != 'rook') continue;
            const far = this.beyond(after.board, mv.to, sq);
            if (far === null) continue;
            const back = after.board.get(far);
            if (!back || back.color == me) continue;
            if (F.pieceValue(back.role) < 3) continue;
            if (F.pieceValue(back.role) > Math.max(F.pieceValue(front.role), 9)) continue;
            if (this.capturesLater(boards, moves, i + 1, [far], me)) {
              tags.add('skewer');
              break;
            }
          }
        }

        for (let sq = 0; sq < 64; ++sq) {
          const p = after.board.get(sq);
          if (!p || p.color == me || sq === mv.to) continue;
          if (p.role != 'king' && F.pieceValue(p.role) < 3) continue;
          const before = new Set(F.attackersBy(b.board, me, sq));
          const opened = F.attackersBy(after.board, me, sq).filter((a) => !before.has(a) && a !== mv.to
            && co.between(a, sq).includes(mv.from));
          if (!opened.length) continue;
          if (p.role == 'king' || this.capturesLater(boards, moves, i + 1, [sq], me)) {
            tags.add('discovered_attack');
            break;
          }
        }

        if (i === 0 && i + 1 < boards.length - 1) {
          // the line comes back only when the exchange was worth it: after the reply we
          // are two pawns down, and the line either mates or ends up ahead again
          const afterReply = boards[Math.min(i + 2, boards.length - 1)];
          if (F.balance(afterReply.board, me) <= startBalance - 2
            && (mating || F.balance(end.board, me) > startBalance)) tags.add('sacrifice');
        }
      }

      return this.ORDER.filter((tag) => tags.has(tag));
    }
  }

  LiChessTools.TacticMotifs = TacticMotifs;
})();
