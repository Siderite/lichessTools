(() => {

  // One scoring utility (normalization, logistic, ramp, tapered interpolation).
  class Scoring {
    static normalize(score, min, max) {
      if (score >= max) return 1;
      if (score <= min) return -1;
      return (2 * (score - min)) / (max - min) - 1;
    }
    // raw logistic 1 / (1 + e^-x); the building block of the win%/sharpness/chart curves.
    // The Lichess win% curve uses k = 0.00368208; the chart/sound tools use k = 0.004 for
    // display scaling — intentionally different curves.
    static sigmoid(x) {
      return 1 / (1 + Math.exp(-x));
    }
    static centipawnsToWinPercentage(cp) {
      return 50 + 50 * (2 * Scoring.sigmoid(0.00368208 * cp) - 1);
    }
    // Lichess accuracy metric (AccuracyPercent.fromWinPercents): maps a win-percentage
    // drop to move accuracy. Exact fitted constants, plus the "+1" uncertainty bonus
    // for imperfect analysis, clamped to [0, 100]. Non-losing moves are exactly 100.
    static winDeltaToAccuracy(expected, played) {
      const winDiff = expected - (played || 0);
      if (winDiff <= 0) return 100;
      const raw = 103.1668100711649 * Math.exp(-0.04354415386753951 * winDiff) - 3.166924740191411;
      return Math.min(100, Math.max(0, raw + 1));
    }
    static wdlToSharpness(w, d, l) {
      return Math.round(Math.min(w, l) / 50 * 333 / (d||1) * Scoring.sigmoid((w + l) / 1000));
    }
    static ramp(x, zero, full) {
      return Math.min(1, Math.max(0, (x - zero) / (full - zero)));
    }
    static tapered(mg, eg, phase) {
      return mg + (eg - mg) * phase;
    }
    // One mate constant for the whole repo. Two conversions live here because two scales
    // are in use: ours folds a mate distance at 100 cp per move (what
    // ChessMetrics.getCentipawnOnlyValue has always emitted), while the XPGN emitter
    // keeps the UCI move distance against the same 10000, which is what python-chess
    // Mate(n).score(mate_score=10000) returns. Pick one at the call site, never both.
    static MATE_CP = 10000;
    static mateCp(mateMoves) {
      const n = Math.abs(+mateMoves || 0);
      const sign = +mateMoves < 0 ? -1 : 1;
      return sign * (Scoring.MATE_CP - 100 * n);
    }
    static xpgnMateCp(mateMoves) {
      const n = Math.abs(+mateMoves || 0);
      const sign = +mateMoves < 0 ? -1 : 1;
      return sign * (Scoring.MATE_CP - n);
    }
    // XPGN's continuous regret dial: a win-percent drop turned into 0..1 activity,
    // about 10 win points saturates. Zero regret is exactly zero activity.
    static regretActivity(winPctRegret) {
      if (!winPctRegret) return 0;
      return 1 - Math.exp(-Math.max(0, +winPctRegret) / 10);
    }
    // The saturating magnitude of a centipawn gap (eval-vs-material discrepancy), used
    // for colouring and hotspot scaling where a raw centipawn number does not compare.
    static normalizedGap(cp) {
      return 1 - Math.exp(-Math.abs(cp || 0) / 400);
    }
    // Win percentage for one side from an engine score in White's point of view. A mate
    // answers 0 or 100, because the curve alone cannot tell "mate in five" from "winning
    // by five pawns" - and a forced line is exactly where that difference matters.
    // Centipawns saturate at ten pawns, the way Lichess caps them, so a mate and a huge
    // edge read the same. null when the engine gave neither number.
    static winPct(cp, mate, forWhite = true) {
      if (mate !== null && mate !== undefined && !Number.isNaN(+mate)) {
        return +mate > 0 == forWhite ? 100 : 0;
      }
      if (cp === null || cp === undefined || Number.isNaN(+cp)) return null;
      const capped = Math.max(-1000, Math.min(1000, forWhite ? +cp : -+cp));
      return 50 + 50 * (2 * Scoring.sigmoid(0.00368208 * capped) - 1);
    }
  }

  LiChessTools.Scoring = Scoring;
})();
