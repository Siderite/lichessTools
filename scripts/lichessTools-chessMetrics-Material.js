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
  }

  LiChessTools.Material = Material;
})();
