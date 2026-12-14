(() => {
  // Color balance: how far a side's material leans toward the light or the dark
  // square complex. Each color gets a mass: the side's own pawns and bishops on
  // it, each counting 1 (pawns are the fixed structure, bishops never change
  // color). The signed score is (light - dark) / (light + dark) in [-1, 1]:
  // +1 = everything on light squares, -1 = everything on dark, 0 = no pawns and
  // no bishops. Enemy bishops make a weak color weaker: they are subtracted
  // from the color the side has FEWER pawns on (the complex it cannot contest
  // well), in full when the side has no bishop there, at half weight when it
  // does, floored at 0. Square color from the chessops square index
  // (sq = file + rank * 8, a1 = 0 is dark): a square is light when
  // (file + rank) is odd.
  class ColorBalance {
    static isLightSquare(sq) {
      return ((sq & 7) + (sq >> 3)) % 2 === 1;
    }

    static _countByColor(squares) {
      let light = 0;
      let dark = 0;
      for (const sq of squares) {
        if (ColorBalance.isLightSquare(sq)) light++;
        else dark++;
      }
      return { light, dark };
    }

    static side(board, color) {
      if (!board) return null;
      const own = color === 'white' ? 'black' : 'white';
      const pawns = ColorBalance._countByColor(board.pieces(color, 'pawn'));
      const bishops = ColorBalance._countByColor(board.pieces(color, 'bishop'));
      const enemyBishops = ColorBalance._countByColor(board.pieces(own, 'bishop'));
      let light = pawns.light + bishops.light;
      let dark = pawns.dark + bishops.dark;
      if (pawns.light > pawns.dark) {
        dark = Math.max(0, dark - enemyBishops.dark * (bishops.dark > 0 ? 0.5 : 1));
      } else if (pawns.dark > pawns.light) {
        light = Math.max(0, light - enemyBishops.light * (bishops.light > 0 ? 0.5 : 1));
      }
      const total = light + dark;
      return {
        light,
        dark,
        value: total ? (light - dark) / total : 0,
        pawnsLight: pawns.light,
        pawnsDark: pawns.dark,
        bishopsLight: bishops.light,
        bishopsDark: bishops.dark
      };
    }

    static evaluate(board) {
      const white = ColorBalance.side(board, 'white');
      const black = ColorBalance.side(board, 'black');
      if (!white || !black) return null;
      return { white, black };
    }
  }

  LiChessTools.ColorBalance = ColorBalance;
})();