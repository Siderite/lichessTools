class AggressivenessEvaluator {
  // What "aggressive" means here is not engine strength and not initiative: it is the side that
  // commits to winning on material it gave up, i.e. it holds a real material deficit and converts
  // that deficit into a decisive win rather than a draw. A positional plus-score is not aggression.
  // The axes are game-local on purpose - no opponent pool, no corpus average - so the per-game
  // numbers can be stored once and aggregated without re-reading the game. The corpus-free form
  // of the EAS shape: sac currency in pawn units, sustained-deficit instead of one-ply trades,
  // and the phase dial instead of a short-win table that only ranks inside a player's own pool.
  // The sac axis reads "carried a deficit that held", which is what the EAS patterns read: both
  // sides of a see-saw game can carry one at different plies, so the axis is not the question of
  // who started the exchange. Separating voluntary from forced needs legal moves, and that is the
  // optional refinement a consumer can add with MoveGen - the module itself stays Material-only.
  static DEFAULTS = {
    openingPlies: 8,      // plies of opening where a deficit is still being explored, not committed
    sacWindow: 3,         // a deficit recouped within this many plies is a trade, not a sacrifice
    sacHold: 10,          // plies a deficit must hold before it earns the full lasting bonus
    sacBonus: 0.6,        // multiplier a fully held deficit gets; EAS uses 8-14 plies for this
    pressureFloor: 0.02,  // a deficit under this share of the board material is noise
    pawnWeight: 1,        // pawn units in the sac currency
    pieceWeight: 1,       // piece-type units in the sac currency, see the conversion note below
    sacRef: 60,           // where the sac axis sits at half weight; a game committing this many
    // committed units sits at the middle of the sac axis
    sacAxis: 0.55,        // axis weights, they sum to 1 so style stays in [0,1]
    tempoAxis: 0.25,
    earlyAxis: 0.2,
  };
  // Entry side letters mapped to the balance keys; the entry shape is { side: 'w'|'b', fen } with
  // the FEN of the position after the move, because that is the material the mover committed to.
  static DOWN = { w: 'whiteDown', b: 'blackDown' };
  static PIECE_ROLES = ['queen', 'rook', 'bishop', 'knight'];

  // The material each side is down by at a position, kept split: pawn units are the EAS currency
  // and the piece axis is what a level exchange hides. Both are surpluses of the other side, so a
  // level army reads 0 down for both sides and only a real give-up shows up.
  static balance(fen) {
    const diff = LiChessTools.Material.difference(fen);
    if (!diff) return null;
    const V = LiChessTools.Material.VALUE;
    const read = (surplus) => {
      let pawn = surplus.pawn * V.pawn;
      let piece = 0;
      for (const role of AggressivenessEvaluator.PIECE_ROLES) piece += surplus[role] * V[role];
      return { pawn: pawn, piece: piece, total: pawn + piece };
    };
    return { whiteDown: read(diff.surplus.black), blackDown: read(diff.surplus.white) };
  }

  // Whole-board material in pawn units, the denominator that turns a deficit into pressure so a
  // down-by-three in an endgame reads stronger than the same three in a busy middlegame.
  static boardUnits(fen) {
    const counts = LiChessTools.Material.boardCounts(fen);
    if (!counts) return null;
    let total = 0;
    for (const key in counts) {
      const role = LiChessTools.Material.LETTER_TO_ROLE[key.slice(1)];
      if (role) total += counts[key] * LiChessTools.Material.VALUE[role];
    }
    return total;
  }

  // A promotion turns a pawn into a piece, and the pawn read then charges the other side with a
  // phantom one-unit give-up it never made. Counting conversions per side buys that unit back;
  // the piece axis keeps the promoted piece, because being down by it is a real imbalance.
  static conversionDelta(countsBefore, countsAfter) {
    if (!countsBefore || !countsAfter) return { w: 0, b: 0 };
    const result = { w: 0, b: 0 };
    for (const side of ['w', 'b']) {
      const key = side == 'w' ? 'W' : 'B';
      const pawnDelta = (countsAfter[key + 'p'] || 0) - (countsBefore[key + 'p'] || 0);
      if (pawnDelta >= 0) continue;
      let gained = 0;
      for (const letter of ['q', 'r', 'b', 'n']) {
        gained += (countsAfter[key + letter] || 0) - (countsBefore[key + letter] || 0);
      }
      if (gained > 0) result[side] = -pawnDelta;
    }
    return result;
  }

  // Plies the mover's deficit is still held, counted from the position after the move and stopped
  // at the first position where the side has recouped any of it. This is the stability test the
  // EAS material patterns encode as leading ply counts, expressed against the same game.
  static heldFor(rows, index, side) {
    const committed = rows[index].deficit.total;
    let held = 0;
    for (let j = index + 1; j < rows.length; j++) {
      if (rows[j].balance[AggressivenessEvaluator.DOWN[side]].total - rows[j].conversions[side] < committed) break;
      held++;
    }
    return held;
  }

  // One pass over the ply list: material read, deficit split, conversion credit, pressure and hold.
  // Entries with an unreadable board are dropped, which keeps the ply order of what is left.
  static evaluate(entries, params = {}) {
    const rows = [];
    for (const entry of entries || []) {
      if (!entry) continue;
      const side = entry.side == 'b' || entry.side == 'black' ? 'b' : 'w';
      const counts = LiChessTools.Material.boardCounts(entry.fen);
      const balance = AggressivenessEvaluator.balance(entry.fen);
      const units = AggressivenessEvaluator.boardUnits(entry.fen);
      if (!counts || !balance || !units) continue;
      const previous = rows.length ? rows[rows.length - 1] : null;
      const delta = previous
        ? AggressivenessEvaluator.conversionDelta(previous.counts, counts) : { w: 0, b: 0 };
      const conversions = {
        w: (previous ? previous.conversions.w : 0) + delta.w,
        b: (previous ? previous.conversions.b : 0) + delta.b,
      };
      const raw = balance[AggressivenessEvaluator.DOWN[side]];
      rows.push({
        index: rows.length, side, fen: entry.fen, counts, balance, units, conversions,
        deficit: {
          pawn: Math.max(0, raw.pawn - conversions[side]),
          piece: raw.piece,
          total: Math.max(0, raw.total - conversions[side]),
        },
      });
    }
    const P = { ...AggressivenessEvaluator.DEFAULTS, ...(params || {}) };
    const span = Math.max(1, P.sacHold - P.sacWindow);
    for (const row of rows) {
      row.held = AggressivenessEvaluator.heldFor(rows, row.index, row.side);
      row.pressure = row.deficit.total / Math.max(1, row.units);
      const hold = Math.max(0, Math.min(1, (Math.min(row.held, P.sacHold) - P.sacWindow) / span));
      row.isSac = row.index >= P.openingPlies && row.deficit.total > 0
        && row.pressure >= P.pressureFloor && row.held > P.sacWindow;
      const committed = row.deficit.pawn * P.pawnWeight + row.deficit.piece * P.pieceWeight;
      row.commit = row.isSac ? committed * (1 + P.sacBonus * hold) : 0;
    }
    return rows;
  }

  // The result read as tempo: the phase dial at the deciding position, so a win decided while the
  // board is still rich scores and a win ground out in a dead endgame does not. A draw scores 0
  // for both sides, which is the corpus-free form of the EAS bad-draw penalty.
  static tempo(result, rows) {
    if (!rows.length) return null;
    const winner = result == '1-0' || result == '1' ? 'w'
      : result == '0-1' || result == '0' ? 'b' : null;
    const decided = rows[rows.length - 1];
    return { winner, decidedPly: decided.index + 1, phase: LiChessTools.Material.phaseRemaining(decided.fen) };
  }

  // Fold the ply facts into one number per side: the committed sac material, how early the first
  // commitment came and whether the side that sacrificed also won. style is in [0,1] against sacRef,
  // and every part is additive per game, so a player total is a sum of stored rows and needs no
  // second pass over the games that made it.
  static scoreGame(rows, result, params = {}) {
    const P = { ...AggressivenessEvaluator.DEFAULTS, ...(params || {}) };
    const tempo = AggressivenessEvaluator.tempo(result, rows);
    const sides = {};
    for (const side of ['w', 'b']) {
      const mine = rows.filter((row) => row.side == side);
      const sacs = mine.filter((row) => row.isSac);
      const committed = sacs.reduce((sum, row) => sum + row.commit, 0);
      const firstPly = sacs.length ? Math.min(...sacs.map((row) => row.index)) : null;
      const early = firstPly === null ? 0
        : Math.max(0, 1 - firstPly / Math.max(1, rows.length - 1));
      const phase = tempo && tempo.winner == side ? tempo.phase : null;
      sides[side] = {
        sac: committed,
        sacEvents: sacs.length,
        sacPly: firstPly === null ? null : firstPly + 1,
        sacUnitsMax: sacs.length ? Math.max(...sacs.map((row) => row.deficit.total)) : 0,
        maxPressure: mine.length ? Math.max(...mine.map((row) => row.pressure)) : 0,
        early: early,
        tempo: phase != null ? Math.max(0, Math.min(1, phase)) : 0,
        style: P.sacAxis * (committed / ((committed + P.sacRef) || 1))
          + P.tempoAxis * (phase != null ? Math.max(0, Math.min(1, phase)) : 0)
          + P.earlyAxis * early,
        plies: mine.length,
      };
    }
    return sides;
  }

  // The whole game in one call: entries are { side: 'w'|'b', fen: position after the move } in ply
  // order, and params carries result as '1-0', '0-1', '1/2' or '*' for an unfinished game.
  static analyze(entries, params = {}) {
    const rows = AggressivenessEvaluator.evaluate(entries, params);
    const result = (params || {}).result;
    const scored = AggressivenessEvaluator.scoreGame(rows, result, params);
    const tempo = AggressivenessEvaluator.tempo(result, rows);
    return {
      plies: rows.length, result, tempo,
      white: scored.w, black: scored.b,
      perPly: rows.map((row) => ({
        ply: row.index + 1, side: row.side, units: row.deficit.total, pawnUnits: row.deficit.pawn,
        pieceUnits: row.deficit.piece, pressure: row.pressure, held: row.held, commit: row.commit,
        sac: row.isSac,
      })),
    };
  }
}

LiChessTools.AggressivenessEvaluator = AggressivenessEvaluator;
