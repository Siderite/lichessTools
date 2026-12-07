(() => {
  class ChessActivityEvaluator {
    constructor(board) {
      this.co = board || null;
      this.pieceBaseMobility = { pawn: 3, knight: 8, bishop: 13, rook: 14, queen: 27, king: 8 };
    }

    SECONDARY = 0.2;
    CONTROLLED_BY_OPPONENT = 0.1;
    FREE = 1;
    colorSign = (color) => color === 'white' ? 1 : -1;

    // public API - no in-tree caller; kept for external consumers
    getColor(sq) {
      const piece = this.co?.get(sq);
      if (!piece) return 0;
      return this.colorSign(piece.color);
    }

    // public API - no in-tree caller; kept for external consumers
    getPieceType(sq) {
      return this.co?.get(sq)?.role;
    }

    generateMoves(sq, board = this.co) {
      const piece = board?.get(sq);
      if (!piece) return [];
      const attacked = LiChessTools.MoveGen.attacks(board, sq);
      const friendly = piece.color === 'white' ? board.white : board.black;
      const moves = [];
      for (const t of attacked) {
        if (!friendly.has(t)) moves.push(t);
      }
      if (piece.role === 'pawn') {
        const forward = piece.color === 'white' ? sq + 8 : sq - 8;
        if (forward >= 0 && forward < 64 && !board.get(forward)) moves.push(forward);
      }
      return moves;
    }

    computeControlMap() {
      const control = Array.from({ length: 8 }, () => Array(8).fill(0));
      if (!this.co) return control;
      const cell = (s) => control[7 - (s >> 3)];
      for (const sq of this.co.occupied) {
        const piece = this.co.get(sq);
        const color = this.colorSign(piece.color);
        for (const t of this.generateMoves(sq)) {
          cell(t)[t & 7] += color;
        }
      }
      return control;
    }

    evaluatePieceActivity(sq, controlMap) {
      if (!this.co) return null;
      const piece = this.co.get(sq);
      const type = piece.role;
      const color = this.colorSign(piece.color);
      const moves = this.generateMoves(sq);
      const cell = (s) => controlMap[7 - (s >> 3)][s & 7];
      let score = 0;
      for (const t of moves) {
        score += cell(t) * color < 0 ? this.CONTROLLED_BY_OPPONENT : this.FREE;
      }
      for (const t of moves) {
        if (cell(t) * color < 0) continue;
        const clone = this.co.clone();
        const rank = t >> 3;
        // rank-1/8 pawns act as the queen the repo's promotion convention gives them
        const placed = piece.role === 'pawn' && (rank === 0 || rank === 7) ? { color: piece.color, role: 'queen' } : piece;
        clone.set(t, placed);
        clone.take(sq);
        for (const s2 of this.generateMoves(t, clone)) {
          if (cell(s2) * color >= 0) score += this.SECONDARY;
        }
      }
      return score / this.pieceBaseMobility[type];
    }

    // public API - no in-tree caller; kept for external consumers
    cloneBoard() {
      if (!this.co) return null;
      return this.co.clone();
    }

    evaluateAll() {
      if (!this.co) return { white: [], black: [] };
      const control = this.computeControlMap();
      const result = { white: [], black: [] };
      const row = (s) => 7 - (s >> 3);
      for (const sq of this.co.occupied) {
        const piece = this.co.get(sq);
        const score = this.evaluatePieceActivity(sq, control);
        const ch = LiChessTools.ChessMetrics.ROLE_LETTERS[piece.role];
        const letter = piece.color === 'white' ? ch.toUpperCase() : ch;
        const arr = piece.color === 'white' ? result.white : result.black;
        arr.push({ piece: letter, x: sq & 7, y: row(sq), score });
      }
      result.white.sort((a, b) => a.score - b.score);
      result.black.sort((a, b) => a.score - b.score);
      return result;
    }
  }

  LiChessTools.ChessActivityEvaluator = ChessActivityEvaluator;
})();
