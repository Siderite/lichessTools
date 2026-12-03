(() => {
  // One material helper with a shared value table.
  class Material {
    // piece value in "piece units" (pawn = 1)
    static VALUE = { pawn: 1, knight: 3, bishop: 3, rook: 5, queen: 9, king: 0 };
    // value of an attacker (a king capturing is "cheap")
    static ATTACKER_VALUE = { pawn: 1, knight: 3, bishop: 3, rook: 5, queen: 9, king: 2.5 };
    // centipawn value keyed by letter (historical ChessMetrics table)
    static VALUE_CP = { 'k': 0, 'q': 900, 'r': 500, 'b': 310, 'n': 300, 'p': 100 };
    static ROLE_LETTER = { king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p' };
    static LETTER_TO_ROLE = { 'k': 'king', 'q': 'queen', 'r': 'rook', 'b': 'bishop', 'n': 'knight', 'p': 'pawn' };

    static letterOf(piece) {
      const ch = Material.ROLE_LETTER[piece?.role];
      if (!ch) return null;
      return piece.color === 'white' ? ch.toUpperCase() : ch;
    }

    static count(board) {
      const result = {
        white: { pawn: 0, knight: 0, bishop: 0, rook: 0, queen: 0, king: 0 },
        black: { pawn: 0, knight: 0, bishop: 0, rook: 0, queen: 0, king: 0 },
      };
      for (const sq of board?.occupied || []) {
        const piece = board.get(sq);
        if (piece) result[piece.color][piece.role]++;
      }
      return result;
    }

    static value(board, color, table) {
      const V = table || Material.VALUE;
      const counts = Material.count(board)[color];
      return counts.pawn * V.pawn + counts.knight * V.knight + counts.bishop * V.bishop
        + counts.rook * V.rook + counts.queen * V.queen + counts.king * V.king;
    }

    // Per role the richer side keeps its surplus, and the value is the two surpluses netted,
    // so a side can show pieces of one role while the number carries the whole balance.
    // The board field must describe a whole 8x8 board and every one of its ranks must be full,
    // because a partial or shifted board read would otherwise invent material; null when it does.
    static difference(fen, roles) {
      const board = String(fen || '').trim().split(/\s+/)[0];
      if (!board) return null;
      const ranks = board.split('/');
      if (ranks.length != 8) return null;
      const roleList = roles && roles.length ? roles : ['queen', 'rook', 'bishop', 'knight', 'pawn'];
      const counts = {};
      for (const role of roleList) counts[role] = [0, 0];
      for (const rank of ranks) {
        let width = 0;
        for (const ch of rank) {
          if (ch >= '1' && ch <= '8') { width += ch.charCodeAt(0) - 48; continue; }
          const role = Material.LETTER_TO_ROLE[ch.toLowerCase()];
          if (!role) return null;
          width++;
          if (role == 'king' || !counts[role]) continue;
          counts[role][ch == ch.toLowerCase() ? 1 : 0]++;
        }
        if (width != 8) return null;
      }
      const surplus = {white: {}, black: {}};
      const value = {white: 0, black: 0};
      for (const role of roleList) {
        const w = counts[role][0];
        const b = counts[role][1];
        surplus.white[role] = w > b ? w - b : 0;
        surplus.black[role] = b > w ? b - w : 0;
        value.white += surplus.white[role] * Material.VALUE[role];
        value.black += surplus.black[role] * Material.VALUE[role];
      }
      return {counts: counts, surplus: surplus, value: value};
    }

    static simpleMaterial(fen, isTotal, side) {
      let result = 0;
      if (!fen) return result;
      const board = String(fen).split(' ')[0];
      for (const ch of board) {
        const p = Material.VALUE_CP[ch.toLowerCase()];
        if (p) {
          const m = ch === ch.toUpperCase() ? 1 : -1;
          if (!side || side == m) result += isTotal ? p : m * p;
        }
      }
      return result;
    }

    // The XPGN material table: same centipawn scale as VALUE_CP, but its minor pieces are
    // worth 320/330, and the phase ratio and the engine-vs-material discrepancy are both
    // computed from it, so parity lives here rather than in a converted constant.
    static XPGN_VALUE_CP = { 'q': 900, 'r': 500, 'b': 330, 'n': 320, 'p': 100, 'k': 0 };
    // Non-pawn material of a starting position under that table, both sides.
    static XPGN_NON_PAWN_START_CP = 6400;

    // The board field of a FEN as a plain count map keyed by lower-case letter, or null
    // when it is not a whole eight-rank board - the same readability test difference uses,
    // so a shifted or partial board cannot invent material here either.
    static boardCounts(fen) {
      const boardField = String(fen || '').trim().split(/\s+/)[0];
      if (!boardField) return null;
      const ranks = boardField.split('/');
      if (ranks.length != 8) return null;
      const counts = {};
      let widthTotal = 0;
      for (const rank of ranks) {
        let width = 0;
        for (const ch of rank) {
          if (ch >= '1' && ch <= '8') { width += ch.charCodeAt(0) - 48; continue; }
          const role = Material.LETTER_TO_ROLE[ch.toLowerCase()];
          if (!role) return null;
          width++;
          const key = (ch === ch.toUpperCase() ? 'W' : 'B') + ch.toLowerCase();
          counts[key] = (counts[key] || 0) + 1;
        }
        if (width != 8) return null;
        widthTotal += width;
      }
      if (widthTotal != 64) return null;
      return counts;
    }

    // Piece counts in the XPGN array order [queens,rooks,bishops,knights,pawns] for one
    // side, so the reader of that format gets its own "mat" field shape back.
    static xpgnCounts(fen, color) {
      const counts = Material.boardCounts(fen);
      if (!counts) return null;
      const side = color === 'black' || color === 'b' ? 'B' : 'W';
      return ['q', 'r', 'b', 'n', 'p'].map(letter => counts[side + letter] || 0);
    }

    // Material balance (white minus black) on the XPGN table; null for an unreadable board.
    static xpgnBalance(fen) {
      const counts = Material.boardCounts(fen);
      if (!counts) return null;
      let result = 0;
      for (const letter in Material.XPGN_VALUE_CP) {
        if (letter == 'k') continue;
        result += (counts['W' + letter] || 0) * Material.XPGN_VALUE_CP[letter];
        result -= (counts['B' + letter] || 0) * Material.XPGN_VALUE_CP[letter];
      }
      return result;
    }

    // Manhattan distance of the two piece-count vectors: how differently the armies are
    // built, which a level material balance alone cannot say. A pawn-for-pawn trade stays
    // at zero, a rook-for-two-minors does not. normalized is XPGN's own total / 16.
    static compositionDistance(fen) {
      const counts = Material.boardCounts(fen);
      if (!counts) return null;
      const difference = {};
      let raw = 0;
      for (const letter of ['q', 'r', 'b', 'n', 'p']) {
        const d = (counts['W' + letter] || 0) - (counts['B' + letter] || 0);
        difference[letter] = d;
        raw += Math.abs(d);
      }
      return { raw: raw, normalized: raw / 16, difference: difference };
    }

    // The continuous game phase XPGN uses as a damping factor: remaining non-pawn material
    // over the starting non-pawn material, 1 at the start and 0 with no non-pawn material
    // left. ChessMetrics.getGamePhase answers the categorical question, this answers the
    // dial, and it is what a tapered or phase-weighted weight should be fed.
    static phaseRemaining(fen) {
      const counts = Material.boardCounts(fen);
      if (!counts) return null;
      let remaining = 0;
      for (const letter of ['q', 'r', 'b', 'n']) {
        remaining += (counts['W' + letter] || 0) * Material.XPGN_VALUE_CP[letter];
        remaining += (counts['B' + letter] || 0) * Material.XPGN_VALUE_CP[letter];
      }
      return remaining / Material.XPGN_NON_PAWN_START_CP;
    }

    // The positional advantage an engine sees beyond flat material: the centipawn gap and
    // its saturating form. tools/extraChart already plots this as the Principled line
    // against its own static evaluator; this is the same gap against a search score, kept
    // as numbers so a reader can sort, threshold or colour by it. engineCp is white's POV.
    static discrepancy(fen, engineCpWhitePov) {
      const balanceCp = Material.xpgnBalance(fen);
      if (balanceCp === null || engineCpWhitePov === null || engineCpWhitePov === undefined) return null;
      const discrepancyCp = +engineCpWhitePov - balanceCp;
      return {
        balanceCp: balanceCp,
        discrepancyCp: discrepancyCp,
        discrepancyNormalized: LiChessTools.Scoring.normalizedGap(discrepancyCp),
      };
    }
  }

  LiChessTools.Material = Material;
})();
