(() => {
  // Rolling blunder activity: how loud the last stretch of the game was, which is what a
  // hotspot marker needs to rank by. XPGN describes the same dial in blunder_analysis.py,
  // but that file imports four thresholds from a config that defines none of them, so the
  // classes here are ours: the regret comes from the win-percent axis the accuracy line
  // already uses, and the cut-offs are the 20/10/5 win-point spacing extraChart marks at
  // (additionalGlyphs flags a miss at 20 win points), kept as parameters rather than magic.
  class BlunderActivity {
    static DEFAULTS = { windowPlies: 12, inaccuracyWinPct: 5, mistakeWinPct: 10, blunderWinPct: 20 };

    // A win-percent drop turned into the class names XPGN's reader expects. A drop of zero
    // or a gain is a "minor"; the tiers above are the tunables, not fitted constants.
    static classify(winPctRegret, params = {}) {
      if (winPctRegret === null || winPctRegret === undefined) return null;
      const regret = Math.max(0, +winPctRegret);
      const blunderWin = params.blunderWinPct ?? BlunderActivity.DEFAULTS.blunderWinPct;
      const mistakeWin = params.mistakeWinPct ?? BlunderActivity.DEFAULTS.mistakeWinPct;
      const inaccuracyWin = params.inaccuracyWinPct ?? BlunderActivity.DEFAULTS.inaccuracyWinPct;
      if (regret >= blunderWin) return 'blunder';
      if (regret >= mistakeWin) return 'mistake';
      if (regret >= inaccuracyWin) return 'inaccuracy';
      return 'minor';
    }

    // The continuous version of the same question: zero regret is zero, about ten win
    // points saturates. This is the number a colour or a marker height should use.
    static activity(winPctRegret) {
      return LiChessTools.Scoring.regretActivity(winPctRegret);
    }

    /**
     * entries: the plies in order, each { side: 'w'|'b', winPctRegret: number|null }.
     * Returns one object per entry, aligned, holding the block XPGN's reader names
     * blunderAnalysis: the move class, the sliding means over the last windowPlies moves
     * (the current move included), and how that window is made up. Nothing engine related
     * is computed here - the regret is the same win-percent delta the accuracy line already
     * makes, so this pass costs one scan over the game.
     */
    static analyze(entries, params = {}) {
      const windowPlies = params.windowPlies ?? BlunderActivity.DEFAULTS.windowPlies;
      const history = [];
      const result = [];
      for (const entry of entries) {
        const regret = entry.winPctRegret;
        const classification = BlunderActivity.classify(regret, params);
        if (regret !== null && regret !== undefined) {
          history.push({
            side: entry.side,
            regret: regret,
            classification: classification,
            activity: BlunderActivity.activity(regret),
          });
        }
        const window = history.slice(Math.max(0, history.length - windowPlies));
        const meanOf = (list) => list.length
          ? list.reduce((sum, item) => sum + item.activity, 0) / list.length
          : 0;
        result.push({
          classification: classification,
          accuracy: regret === null || regret === undefined
            ? null
            : LiChessTools.Scoring.winDeltaToAccuracy(Math.max(0, +regret), 0),
          blunderAnalysis: {
            classification: classification,
            activity: {
              overall: meanOf(window),
              white: meanOf(window.filter(item => item.side == 'w')),
              black: meanOf(window.filter(item => item.side == 'b')),
            },
            window: {
              plies: window.length,
              whiteMoves: window.filter(item => item.side == 'w').length,
              blackMoves: window.filter(item => item.side == 'b').length,
              blunders: window.filter(item => item.classification == 'blunder').length,
              mistakes: window.filter(item => item.classification == 'mistake').length,
              inaccuracies: window.filter(item => item.classification == 'inaccuracy').length,
            },
          },
        });
      }
      return result;
    }
  }
  LiChessTools.BlunderActivity = BlunderActivity;
})();
