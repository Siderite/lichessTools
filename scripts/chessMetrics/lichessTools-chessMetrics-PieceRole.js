(() => {
  // The job a piece was doing: take it off the board, give the move to the opponent
  // and search. What the opponent can then do beyond simply being a piece up is the
  // job the piece held. tools/pieceValueCommand already measures the whole drop by
  // removing each piece and re-evaluating, which is the material question; this asks
  // the next one - is the loss bigger than the piece itself, and is it one specific
  // move the piece prevents, rather than a general weakening.
  // search: (fen, opts) => { cp, mate, pv } in White's point of view, as in NullMoveThreat.
  class PieceRole {
    static ROLE_WIN_PCT = 12;
    // centipawn value of each role, the scale the material adjustment is made on.
    static CENTIPAWN = { pawn: 100, knight: 300, bishop: 300, rook: 500, queen: 900, king: 0 };

    // What the opponent can do with the piece gone, in words: the first move of its
    // line, or the line joined when a caller wants more.
    static lineWords(fen, pv, count) {
      const F = LiChessTools.PositionFacts;
      let pos = F.positionFromFen(fen);
      const words = [];
      for (const uci of (pv || []).slice(0, count ?? 1)) {
        const move = F.co.parseUci(uci);
        if (!pos || !F.isLegal(pos, move)) break;
        words.push(F.san(pos, move));
        pos = F.step(pos, move);
      }
      return words.join('; then ');
    }

    static role(fen, square, search, opts) {
      const F = LiChessTools.PositionFacts;
      const co = F.co;
      const board = F.positionFromFen(fen);
      if (!board) return null;
      const piece = board.board.get(square);
      // a king and a pawn hold nothing together in this sense: a king is worth far
      // more than its material, and a pawn's value is its place on the board
      if (!piece || piece.role == 'king' || piece.role == 'pawn') return null;
      const side = piece.color;

      // The position as it stands, with the opponent to move.
      let baseFen = fen;
      if (board.turn === side) {
        if (board.isCheck()) return null;
        baseFen = F.nullMoveFen(fen);
      }
      const basePos = board.turn === side ? F.positionFromFen(baseFen) : board;
      if (!basePos) return null;

      const withoutFen = F.removePieceFen(baseFen, square);
      if (!withoutFen) return null;
      const withoutPos = F.positionFromFen(withoutFen);
      // a removal that leaves the side to move in check is not a position to search -
      // the same guard tools/pieceValueCommand applies before it re-evaluates
      if (!withoutPos || withoutPos.isCheck()) return null;

      const with_s = opts?.now ?? search(baseFen);
      const without_s = search(withoutFen);
      if (!without_s?.pv?.length) return null;

      // Material-adjusted: the piece's own value is expected to go, so only the loss
      // beyond it counts as a job. Mate scores are not adjusted: a mate is not a value.
      const sign = side === 'white' ? 1 : -1;
      const adjusted = with_s?.mate == null && without_s?.mate == null
        ? { cp: without_s.cp + sign * PieceRole.CENTIPAWN[piece.role], mate: null, pv: without_s.pv }
        : without_s;
      const drop = LiChessTools.Scoring.winPct(with_s?.cp, with_s?.mate, side === 'white')
        - LiChessTools.Scoring.winPct(adjusted?.cp, adjusted?.mate, side === 'white');
      if (drop === null || Number.isNaN(drop) || drop < PieceRole.ROLE_WIN_PCT) return null;

      const stop = co.parseUci(without_s.pv[0]);
      if (!stop) return null;
      // the opponent's new best move must be one the piece actually stops: it takes the
      // square the piece attacks, or the piece stands in the way of the line
      const attacks = LiChessTools.MoveGen.attacks(basePos.board, square);
      const covers = attacks.includes(stop.to) || co.between(stop.from, stop.to).includes(square);
      if (!covers) return null;
      // and with the piece there the opponent would not play it anyway
      if (with_s?.pv?.length && with_s.pv[0] === co.makeUci(stop)) return null;

      return {
        square: square,
        role: piece.role,
        color: side,
        stops: this.lineWords(withoutFen, without_s.pv, 1),
        drop: drop,
        move: co.makeUci(stop),
        mateOnly: with_s?.mate != null || without_s?.mate != null,
      };
    }
  }

  LiChessTools.PieceRole = PieceRole;
})();
