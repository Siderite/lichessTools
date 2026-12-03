(() => {
  // Where two moves lead: the same position facts after the played move and after the
  // engine's choice, each walked the same number of half-moves of best play. A
  // difference says which of the two it favours, and whether the played move caused it.
  // A difference that already held before the move, or one a later move in the line made,
  // is not blamed on the move - that is what keeps "the move opened a file next to the
  // king" honest when the file was opened by the mover's own quiet move further along.
  class LineDiff {
    static PLIES = 4;

    static sideName(color) {
      return color === 'white' ? 'White' : 'Black';
    }

    static joinList(names) {
      return names?.length ? names.join(', ') : 'none';
    }

    // Comparable facts from one side's point of view. Each entry is [text, number,
    // direction]: the text is what a reader shows, the number and direction decide the
    // difference. direction +1 means a higher number is better for `me`.
    static snapshot(pos, me) {
      const F = LiChessTools.PositionFacts;
      if (!pos) return null;
      const board = pos.board;
      const them = F.other(me);
      const mine = this.sideName(me);
      const theirs = this.sideName(them);
      const mat = F.balance(board, me);
      const shelterMe = F.kingShelter(board, me);
      const shelterThem = F.kingShelter(board, them);
      const openMe = F.kingOpenFiles(board, me);
      const openThem = F.kingOpenFiles(board, them);
      const passedMe = F.passedPawns(board, me);
      const passedThem = F.passedPawns(board, them);
      const isoMe = F.isolatedFiles(board, me);
      const isoThem = F.isolatedFiles(board, them);
      const dblMe = F.doubledFiles(board, me);
      const dblThem = F.doubledFiles(board, them);
      const bpMe = F.bishopPair(board, me);
      const bpThem = F.bishopPair(board, them);
      const rooksMe = F.openFileRooks(board, me);
      const outpostsMe = F.outpostSquares(board, me);
      const fileText = (list) => this.joinList(list.map((f) => String.fromCharCode(97 + f)));
      const squareText = (list) => this.joinList(list.map((sq) => F.squareName(sq)));
      return {
        'material': [mat ? `${mine} is ${Math.abs(mat)} pawn(s) ${mat > 0 ? 'up' : 'down'}` : 'level', mat, 1],
        [`${mine}'s king shelter`]: [`${shelterMe} shield pawns`, shelterMe, 1],
        [`${theirs}'s king shelter`]: [`${shelterThem} shield pawns`, shelterThem, -1],
        [`files with no ${mine} pawn next to ${mine}'s king`]: [fileText(openMe), openMe.length, -1],
        [`files with no ${theirs} pawn next to ${theirs}'s king`]: [fileText(openThem), openThem.length, 1],
        [`${mine}'s passed pawns`]: [squareText(passedMe), passedMe.length, 1],
        [`${theirs}'s passed pawns`]: [squareText(passedThem), passedThem.length, -1],
        [`${mine}'s isolated pawns`]: [fileText(isoMe), isoMe.length, -1],
        [`${theirs}'s isolated pawns`]: [fileText(isoThem), isoThem.length, 1],
        [`${mine}'s doubled pawns`]: [fileText(dblMe), dblMe.length, -1],
        [`${theirs}'s doubled pawns`]: [fileText(dblThem), dblThem.length, 1],
        [`${mine} has the bishop pair`]: [bpMe ? 'yes' : 'no', bpMe ? 1 : 0, 1],
        [`${theirs} has the bishop pair`]: [bpThem ? 'yes' : 'no', bpThem ? 1 : 0, -1],
        [`${mine}'s rooks on open files`]: [squareText(rooksMe), rooksMe.length, 1],
        [`${mine}'s knights on outposts`]: [squareText(outpostsMe), outpostsMe.length, 1],
        '_mobility': [F.mobility(pos, me), F.mobility(pos, them)],
      };
    }
    // Play `plies` half-moves, then keep going (up to four more) while the last move was
    // a capture that can be recaptured, so material is never read in the middle of a
    // trade. seen holds the positions reached, in order, first one after the first move.
    static walk(pos, first, cont, plies) {
      const F = LiChessTools.PositionFacts;
      const start = pos;
      const seen = [];
      const moves = [];
      const advance = (uci) => {
        const move = F.co.parseUci(uci);
        if (!move) return null;
        const next = F.step(pos, move);
        if (!next) return null;
        pos = next;
        seen.push(next);
        moves.push(move);
        return move;
      };
      let last = advance(first);
      if (!last) return { end: null, seen: [], moves: [] };
      for (const uci of cont || []) {
        const done = seen.length;
        if (done >= plies + 4) break;
        if (done >= plies) {
          const prev = seen.length >= 2 ? seen[seen.length - 2] : start;
          const midTrade = F.isCapture(prev, last) && F.attackersBy(pos.board, pos.turn, last.to).length > 0;
          if (!midTrade) break;
        }
        const move = advance(uci);
        if (!move) break;
        last = move;
      }
      return { end: pos, seen, moves };
    }

    // fen: the position before the move; played, best: the two moves as UCI; opts.playedLine
    // the engine's best continuation after the played move, opts.engineLine the engine's
    // best line at fen, whose first move is best itself. [] when the two moves agree.
    static lineDiff(fen, played, best, opts) {
      const F = LiChessTools.PositionFacts;
      const co = F.co;
      const plies = opts?.plies ?? LineDiff.PLIES;
      const start = F.positionFromFen(fen);
      if (!start) return [];
      const me = start.turn;
      const playedMove = co.parseUci(played);
      const bestMove = co.parseUci(best);
      if (!playedMove || !bestMove) return [];
      if (co.makeUci(playedMove) === co.makeUci(bestMove)) return [];
      const yours = this.walk(start, played, opts?.playedLine, plies);
      const engines = this.walk(start, best, (opts?.engineLine || []).slice(1), plies);
      if (!yours.end || !engines.end) return [];
      const path = [start].concat(yours.seen);
      const a = this.snapshot(yours.end, me);
      const b = this.snapshot(engines.end, me);
      const before = this.snapshot(start, me);
      const out = [];
      for (const key in a) {
        if (key === '_mobility') continue;
        if (!b[key] || a[key][0] === b[key][0]) continue;
        const [, na, d] = a[key];
        const [, nb] = b[key];
        const favours = na * d > nb * d ? 'player' : nb * d > na * d ? 'engine' : 'other';
        let caused = before?.[key]?.[0] !== a[key][0];
        let later = '';
        if (caused && key !== 'material') {
          later = this.madeLater(path, yours.moves, key, me);
          caused = !later;
        }
        out.push({ key, played: a[key][0], engine: b[key][0], favours, caused, later });
      }
      const ma = a['_mobility']?.[0];
      const mb = b['_mobility']?.[0];
      if (ma != null && mb != null && Math.abs(ma - mb) >= 6) {
        out.push({
          key: `${this.sideName(me)}'s number of legal moves`,
          played: String(ma),
          engine: String(mb),
          favours: ma > mb ? 'player' : 'engine',
          caused: true,
          later: '',
        });
      }
      return out;
    }

    // Which moves along the played line changed this fact. The move itself, the
    // opponent's answers and the mover's forced replies (a capture or recapture, an
    // answer to check, a position with one legal move) count as the move's doing; only
    // when the mover's own free, quiet later moves changed it does it come from later.
    static madeLater(path, moves, key, me) {
      const F = LiChessTools.PositionFacts;
      const snaps = path.map((pos) => this.snapshot(pos, me)?.[key]?.[0]);
      const by = new Set();
      for (let k = 1; k < snaps.length; ++k) {
        if (snaps[k] === snaps[k - 1]) continue;
        if (k === 1) by.add('move');
        else if (k % 2 === 0) by.add('opponent');
        else {
          const prev = path[k - 1];
          const mv = moves[k - 1];
          const forced = !mv || F.isCapture(prev, mv) || prev.isCheck() || F.legalMoveCount(prev) === 1;
          by.add(forced ? 'forced' : 'mover');
        }
      }
      if (by.size && [...by].every((x) => x === 'mover')) return this.sideName(me);
      return '';
    }
  }

  LiChessTools.LineDiff = LineDiff;
})();
