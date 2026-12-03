(() => {
  // Exact facts about one position, computed with chessops: the layer the tactic, line
  // and concept metrics read. Nothing here is scored or normalised - a fact either holds
  // or it does not, so a caller can state it or refuse to state it.
  // Square indices are chessops indices (a1 = 0, sq = file + rank * 8); moves are chessops
  // { from, to, promotion } or UCI strings. Not the Lichess "position info" dialog.
  class PositionFacts {
    static get co() {
      return LiChessTools.chessopsModule || null;
    }

    static other(color) {
      return color === 'white' ? 'black' : 'white';
    }

    static squareName(sq) {
      return PositionFacts.co.makeSquare(sq);
    }

    // The square holding `color`'s king, or null. board.king carries both kings, so the
    // per-side accessor is kingOf; it answers a number rather than a set.
    static kingSquare(board, color) {
      if (!board) return null;
      const king = board.kingOf(color);
      return king === undefined ? null : king;
    }

    // Squares holding a piece of `color` that attacks `sq` on the current board. One
    // name for both questions: a defender is an attacker of the same side.
    static attackersBy(board, color, sq) {
      if (!board || sq == null) return [];
      const out = [];
      for (const t of board[color]) {
        if (LiChessTools.MoveGen.attacks(board, t).includes(sq)) out.push(t);
      }
      return out;
    }

    static isAttacked(board, color, sq) {
      return this.attackersBy(board, color, sq).length > 0;
    }

    // The pieces giving check to `color`: the attackers of its king. Empty when not in check.
    static checkers(board, color) {
      const king = this.kingSquare(board, color);
      return king == null ? [] : this.attackersBy(board, this.other(color), king);
    }

    // The own piece on `sq` is pinned when an enemy slider lines up on its king with only
    // that piece in the way. Answers the pinner, so the sentence can name it.
    static pinBy(board, color, sq) {
      const piece = board?.get(sq);
      if (!piece || piece.color != color) return null;
      const king = this.kingSquare(board, color);
      if (king == null) return null;
      const sf = sq & 7, sr = sq >> 3, kf = king & 7, kr = king >> 3;
      const df = Math.sign(kf - sf), dr = Math.sign(kr - sr);
      if (!df && !dr) return null;
      if (df && dr && Math.abs(kf - sf) != Math.abs(kr - sr)) return null;
      let f = sf - df, r = sr - dr;
      while (f >= 0 && f < 8 && r >= 0 && r < 8) {
        const t = r * 8 + f;
        const p = board.get(t);
        if (!p) { f -= df; r -= dr; continue; }
        if (p.color == color) return null;
        const straight = (!df || !dr) && (p.role == 'rook' || p.role == 'queen');
        const diagonal = df && dr && (p.role == 'bishop' || p.role == 'queen');
        return straight || diagonal ? t : null;
      }
      return null;
    }

    // The squares a pinned piece may move along: the line between the pinner and the
    // king it hides, both ends included - the move that creates the pin lands on the
    // pinner's own square.
    static pinLine(board, sq) {
      const color = board?.get(sq)?.color;
      const pinner = this.pinBy(board, color, sq);
      if (pinner == null) return [];
      const king = this.kingSquare(board, color);
      if (king == null) return [pinner, sq];
      return [...PositionFacts.co.between(pinner, king), pinner, sq];
    }

    // The own heavy pieces that defend `sq`: what a captured defender was holding.
    static defenders(board, color, sq) {
      return this.attackersBy(board, color, sq).filter((a) => {
        const p = board?.get(a);
        return p && p.role != 'king' && this.pieceValue(p.role) >= 3;
      });
    }

    // Material balance in pawn units from one side's point of view.
    static balance(board, color) {
      if (!board) return 0;
      return LiChessTools.Material.value(board, color) - LiChessTools.Material.value(board, this.other(color));
    }

    static pieceValue(role) {
      return LiChessTools.Material.VALUE[role] || 0;
    }

    // A move worth calling forcing: it takes something, gives check or promotes. The
    // threat test only counts these, because quiet moves gain from a free extra turn
    // rather than from a plan the opponent has to answer.
    static isCapture(pos, move) {
      const occupied = pos.board.occupied.has(move.to);
      if (occupied) return pos.board.get(move.to)?.color != pos.turn;
      return pos.epSquare != undefined && pos.epSquare === move.to;
    }

    static givesCheck(pos, move) {
      const after = this.step(pos, move);
      return after ? after.isCheck() : false;
    }

    static isForcing(pos, move) {
      return this.isCapture(pos, move) || move.promotion != undefined || this.givesCheck(pos, move);
    }

    // Legal (from,to) pairs as one number each: chessops keeps promotions off the
    // destination set, so legality is asked pair by pair and the promotion stays on the
    // move the caller supplied.
    static legalPairs(pos) {
      const set = new Set();
      if (!pos) return set;
      for (const [from, dests] of pos.allDests()) {
        for (const to of dests) set.add(from * 64 + to);
      }
      return set;
    }

    static isLegal(pos, move) {
      if (!pos || !move) return false;
      return this.legalPairs(pos).has(move.from * 64 + move.to);
    }

    static legalUci(pos) {
      if (!pos) return [];
      const co = PositionFacts.co;
      const out = [];
      for (const [from, dests] of pos.allDests()) {
        const promoting = pos.board.pawn.has(from) && pos.board.get(from)?.color === pos.turn;
        const home = pos.turn === 'white' ? 7 : 0;
        for (const to of dests) {
          out.push(co.makeUci(promoting && (to >> 3) === home ? { from, to, promotion: 'queen' } : { from, to }));
        }
      }
      return out;
    }

    // The legal moves except one, as UCI for a restricted root search. Queen promotions
    // are offered; an under-promotion a caller wants has to be added by the caller.
    static legalUciWithout(pos, move) {
      if (!pos || !move) return [];
      const co = PositionFacts.co;
      const out = [];
      for (const [from, dests] of pos.allDests()) {
        const promoting = pos.board.pawn.has(from) && pos.board.get(from)?.color === pos.turn;
        const home = pos.turn === 'white' ? 7 : 0;
        for (const to of dests) {
          if (from === move.from && to === move.to) continue;
          out.push(co.makeUci(promoting && (to >> 3) === home ? { from, to, promotion: 'queen' } : { from, to }));
        }
      }
      return out;
    }

    // The move in words as the position reads it; null when chessops cannot name it.
    static san(pos, move) {
      if (!pos || !move || !this.isLegal(pos, move)) return null;
      try {
        return PositionFacts.co.san.makeSan(pos.clone(), move);
      } catch (e) {
        return null;
      }
    }

    // Legal move count for one side: a null move gives the other side's count
    // without touching the placement.
    static mobility(pos, color) {
      if (!pos) return null;
      if (pos.turn === color) return this.legalMoveCount(pos);
      const flipped = this.nullMovePosition(pos);
      return flipped ? this.legalMoveCount(flipped) : null;
    }

    static legalMoveCount(pos) {
      if (!pos) return 0;
      return [...pos.allDests()].reduce((sum, [, dests]) => sum + dests.size(), 0);
    }

    // Own pawns on the two ranks ahead, at most one per file: the shelter the king
    // still has. PawnStructure.getPawnShield reads the single rank directly in front,
    // which is the axis K-MAPS scores; the shelter asked for here reaches two ranks.
    static kingShelter(board, color) {
      const king = this.kingSquare(board, color);
      if (king == null || !board) return 0;
      const kf = king & 7, kr = king >> 3;
      const dir = color === 'white' ? 1 : -1;
      let count = 0;
      for (const df of [-1, 0, 1]) {
        const f = kf + df;
        if (f < 0 || f > 7) continue;
        for (const dr of [1, 2]) {
          const r = kr + dir * dr;
          if (r < 0 || r > 7) continue;
          const p = board.get(r * 8 + f);
          if (p && p.role == 'pawn' && p.color == color) {
            ++count;
            break;
          }
        }
      }
      return count;
    }

    // The files beside the king with no own pawn on them at all. Own pawns only:
    // PawnStructure.isOpenFile treats any pawn as closing a file, which is the right
    // question for a rook and the wrong one for a king's shelter.
    static kingOpenFiles(board, color) {
      const king = this.kingSquare(board, color);
      if (king == null || !board) return [];
      const { files } = this.pawnFiles(board, color);
      const kf = king & 7;
      const out = [];
      for (const df of [-1, 0, 1]) {
        const f = kf + df;
        if (f < 0 || f > 7) continue;
        if (!files[f]) out.push(f);
      }
      return out;
    }

    // One ply played, as a position the caller may keep; null when the move is not legal.
    static step(pos, uciOrMove) {
      if (!pos) return null;
      const move = typeof uciOrMove == 'string' ? PositionFacts.co.parseUci(uciOrMove) : uciOrMove;
      if (!move || !this.legalPairs(pos).has(move.from * 64 + move.to)) return null;
      try {
        const next = pos.clone();
        next.play(move);
        return next;
      } catch (e) {
        return null;
      }
    }

    // A whole line from a FEN, stopping at the first move that is not legal; the FEN at
    // the point it reached, so a caller can compare positions it walked to.
    static playFen(fen, moves) {
      return this.playLine(PositionFacts.positionFromFen(fen), moves);
    }

    static playLine(pos, moves) {
      const walked = [];
      for (const move of moves || []) {
        const next = this.step(pos, move);
        if (!next) break;
        walked.push(next);
        pos = next;
      }
      return walked;
    }

    static toFen(pos) {
      if (!pos) return null;
      try {
        return PositionFacts.co.fen.makeFen(pos.toSetup());
      } catch (e) {
        return null;
      }
    }
    // The same position with the other side to move: a null move. Chess cannot pass, so
    // this answers the question "what would the opponent do with a free move". The
    // placement is unchanged, so a position that is not legal passed stays answerable
    // here and only the caller can refuse it - passing while in check is one such case.
    static nullMovePosition(pos) {
      return this.nullMovePositionFen(this.toFen(pos));
    }

    static nullMovePositionFen(fen) {
      const flipped = this.nullMoveFen(fen);
      return flipped ? PositionFacts.positionFromFen(flipped) : null;
    }

    static nullMoveFen(fen) {
      const fields = String(fen || '').trim().split(/\s+/);
      if (fields.length < 2) return null;
      const turn = fields[1].toLowerCase()[0];
      if (turn != 'w' && turn != 'b') return null;
      fields[1] = turn == 'w' ? 'b' : 'w';
      // an en-passant square belongs to the side that just pushed a pawn, so it is
      // dropped for a flipped turn rather than kept as a claim about the past
      if (fields.length > 3 && fields[3] != '-') fields[3] = '-';
      const joined = fields.join(' ');
      const fixed = LiChessTools.MoveGen.fixFen(joined);
      return fixed || joined;
    }

    // The position without the piece on `sq`; null when the square is already empty.
    // fixFen then drops castling rights that no longer have a king plus corner rook
    // behind them, the same repair pieceValueCommand relies on for a removed piece.
    static removePieceFen(fen, sq) {
      const fields = String(fen || '').trim().split(/\s+/);
      if (fields.length < 1) return null;
      const rows = fields[0].split('/');
      if (rows.length != 8) return null;
      const rank = 7 - (sq >> 3);
      if (rank < 0 || rank > 7) return null;
      const file = sq & 7;
      let rebuilt = '';
      let seen = 0;
      let found = false;
      for (const ch of rows[rank]) {
        if (ch >= '1' && ch <= '9') {
          const width = ch.charCodeAt(0) - 48;
          rebuilt += ch;
          seen += width;
          continue;
        }
        if (seen == file) {
          rebuilt += '.';
          found = true;
        } else rebuilt += ch;
        ++seen;
      }
      if (!found) return null;
      fields[0] = rows.slice(0, rank).concat([rebuilt]).concat(rows.slice(rank + 1)).join('/');
      const joined = fields.join(' ');
      const fixed = LiChessTools.MoveGen.fixFen(joined);
      return fixed || joined;
    }

    static positionFromFen(fen) {
      return LiChessTools.MoveGen.positionFromFen(fen);
    }

    // Own pawns per file: the plain per-file map the structure keys ask for, which
    // PawnStructure.getPawnSkeleton narrows on to the best pawn per file for its own key.
    static pawnFiles(board, color) {
      const files = new Array(8).fill(0);
      const squares = new Array(8);
      for (let f = 0; f < 8; ++f) squares[f] = [];
      if (!board) return { files, squares };
      for (const sq of board.pawn.intersect(board[color])) {
        const f = sq & 7;
        ++files[f];
        squares[f].push(sq);
      }
      return { files, squares };
    }

    // A file with own pawns and none on either neighbour.
    static isolatedFiles(board, color) {
      const { files } = this.pawnFiles(board, color);
      const out = [];
      for (let f = 0; f < 8; ++f) {
        if (!files[f]) continue;
        const neighbours = (f > 0 ? files[f - 1] : 0) + (f < 7 ? files[f + 1] : 0);
        if (!neighbours) out.push(f);
      }
      return out;
    }

    static doubledFiles(board, color) {
      const { files } = this.pawnFiles(board, color);
      const out = [];
      for (let f = 0; f < 8; ++f) if (files[f] > 1) out.push(f);
      return out;
    }
    static passedPawns(board, color) {
      const out = [];
      if (!board) return out;
      for (const sq of board.pawn.intersect(board[color])) {
        if (LiChessTools.PawnStructure.isPassed(board, sq, color === 'white')) out.push(sq);
      }
      return out;
    }

    static bishopPair(board, color) {
      if (!board) return false;
      return board.bishop.intersect(board[color]).size() >= 2;
    }

    // A rook on a file with no pawn of either colour: its file is clear for the whole
    // board, which isOpenFile already asks.
    static openFileRooks(board, color) {
      const out = [];
      if (!board) return out;
      for (const sq of board.rook.intersect(board[color])) {
        if (LiChessTools.PawnStructure.isOpenFile(board, sq & 7)) out.push(sq);
      }
      return out;
    }

    // A knight at rank 4 or better, backed by own pawns, that no enemy pawn can ever
    // challenge. The outpost a knight belongs on, not a score for having one.
    static outpostSquares(board, color) {
      const out = [];
      if (!board) return out;
      const home = color === 'white' ? 1 : -1;
      const backRank = color === 'white' ? 3 : 4;
      for (const sq of board.knight.intersect(board[color])) {
        const file = sq & 7, rank = sq >> 3;
        if (color === 'white' ? rank < backRank : rank > backRank) continue;
        let supported = false;
        for (const df of [-1, 1]) {
          const f = file + df;
          if (f < 0 || f > 7) continue;
          const r = rank - home;
          if (r < 0 || r > 7) continue;
          const back = board.get(r * 8 + f);
          if (back && back.role == 'pawn' && back.color == color) supported = true;
        }
        if (!supported) continue;
        let challengeable = false;
        for (const df of [-1, 1]) {
          const f = file + df;
          if (f < 0 || f > 7) continue;
          for (let r = rank + home; r >= 0 && r <= 7; r += home) {
            const p = board.get(r * 8 + f);
            if (p && p.role == 'pawn' && p.color != color) challengeable = true;
          }
        }
        if (!challengeable) out.push(sq);
      }
      return out;
    }
  }

  LiChessTools.PositionFacts = PositionFacts;
})();
