(() => {
  class RosenTrophiesTool extends LiChessTools.Tools.ToolBase {

    dependencies = ['ChessOps','TrophyCabinet'];

    preferences = [
      {
        name: 'rosenTrophies',
        category: 'appearance',
        type: 'single',
        possibleValues: [false, true],
        defaultValue: false,
        advanced: true,
        author: 'AztecCodes'
      }
    ];

    intl = {
      'en-US': {
        'options.appearance': 'Appearance',
        'options.rosenTrophies': 'Rosen trophies in the trophy cabinet',
        'rosenTrophyTitle': 'Rosen trophy - %1$s: %2$s',
        'rosenScanText': 'Find Rosen trophies',
        'rosenScanTitle': 'LiChess Tools - scan your games for Rosen trophies',
        'rosenScanLastTitle': 'LiChess Tools - scan your games for Rosen trophies (%1$s games scanned so far)',
        'rosenScanProgressText': 'Rosen trophies: %1$s / %2$s games',
        'rosenScanStopTitle': 'LiChess Tools - click to stop the scan',
        'rosenScanBusyText': 'Already scanning in another tab',
        'rosenScanErrorText': 'Rosen trophies: the scan failed, try again later'
      },
      'ro-RO': {
        'options.appearance': 'Aspect',
        'options.rosenTrophies': 'Trofee Rosen în vitrina de trofee',
        'rosenTrophyTitle': 'Trofeu Rosen - %1$s: %2$s',
        'rosenScanText': 'Caută trofee Rosen',
        'rosenScanTitle': 'LiChess Tools - caută trofee Rosen în partidele tale',
        'rosenScanLastTitle': 'LiChess Tools - caută trofee Rosen în partidele tale (%1$s partide verificate până acum)',
        'rosenScanProgressText': 'Trofee Rosen: %1$s / %2$s partide',
        'rosenScanStopTitle': 'LiChess Tools - clic pentru a opri căutarea',
        'rosenScanBusyText': 'Căutarea rulează deja în alt tab',
        'rosenScanErrorText': 'Trofee Rosen: căutarea a eșuat, încearcă mai târziu'
      }
    }

    // a subset of the accomplishments of Rosen Score (https://github.com/fitztrev/rosen-score, MIT),
    // the ones that can be told from the moves and the result of a game alone
    trophies = [
      { id: 'ohNoMyQueen', text: 'Oh No My Queen', desc: 'Sacrifice your Queen for mate' },
      { id: 'stalemateTricks', text: 'Stalemate Tricks', desc: 'Stalemate from a losing position' },
      { id: 'rosenTrap', text: 'Rosen Trap', desc: 'King goes to the corner instead of capturing the queen' },
      { id: 'castleFork', text: 'Castle Fork', desc: 'Castle with check and then your king captures a piece' },
      { id: 'connectDiagonally:5', text: 'Connect 5', desc: 'Connect 5 of your pawns diagonally' },
      { id: 'connectDiagonally:6', text: 'Connect 6', desc: 'Connect 6 of your pawns diagonally' },
      { id: 'quadrupledPawns', text: 'Quadrupled Pawns', desc: '4 pawns on the same file' },
      { id: 'sixPawnsInTheSameFile', text: '6 Pawns on the Same File', desc: '6 pawns on the same file' },
      { id: 'pawnCheckmate', text: 'Checkmate with a Pawn', desc: 'A pawn delivers mate' },
      { id: 'checkmateWithKing', text: 'Checkmate with King', desc: 'Move your king with a discovery or by castling' },
      { id: 'smotheredMate', text: 'Smothered Mate', desc: 'A knight mates a king surrounded by its own pieces' },
      { id: 'enPassantCheckmate', text: 'En Passant Checkmate', desc: 'Checkmate by capturing en passant' },
      { id: 'g5mate', text: 'g5#', desc: 'Pawn checkmate on g5' },
      { id: 'doubleCheckCheckmate', text: 'Double-Check Checkmate', desc: '2 pieces are attacking the king and it\'s checkmate' },
      { id: 'blockCheckWithCheckmate', text: 'Block a Check with Checkmate', desc: 'Call an ambulance... but not for me' },
      { id: 'castleKingsideWithCheckmate', text: 'O-O#', desc: 'Castle kingside with mate' },
      { id: 'castleQueensideWithCheckmate', text: 'O-O-O#', desc: 'Castle queenside with mate' },
      { id: 'promoteToBishopCheckmate', text: 'Promote to Bishop Checkmate', desc: 'Underpromote to a bishop with mate' },
      { id: 'promoteToKnightCheckmate', text: 'Promote to Knight Checkmate', desc: 'Underpromote to a knight with mate' },
      { id: 'bishopAndKnightMate', text: 'Bishop + Knight Checkmate', desc: 'Mate with only a bishop and a knight left' },
      { id: 'checkmateAtMoveNumber:2', text: 'Checkmate in 2 Moves', desc: 'Deliver checkmate in 2 moves' },
      { id: 'checkmateAtMoveNumber:3', text: 'Checkmate in 3 Moves', desc: 'Deliver checkmate in 3 moves' },
      { id: 'checkmateAtMoveNumber:4', text: 'Checkmate in 4 Moves', desc: 'Deliver checkmate in 4 moves' },
      { id: 'castleAfterMove40', text: 'Castle after Move 40', desc: 'It\'s never too late to castle' },
      { id: 'promotePawnBeforeMoveNumber', text: 'Promote a Pawn within 8 Moves', desc: 'Promote a pawn within the first 8 moves' },
      { id: 'noCapturesBeforeMoveNumber', text: 'No Captures before Move 30', desc: 'All the pieces survive till move 30' },
      { id: 'clutchPawn', text: 'Clutch Pawn', desc: 'Win with 1 pawn while down 10+ points in material' },
      { id: 'winInsufficientMaterial', text: 'Win with Insufficient Material', desc: 'Flag your opponent with only a knight or bishop' },
      { id: 'flagOpponentWhoHadMateInOne', text: 'Flag Opponent Who Had Mate in 1', desc: 'Young children, close your eyes' }
    ];

    // games fetched per request; a scan asks batch after batch until the history is done or it is
    // stopped, and the next one resumes where it left off
    batchSize = 100;
    // accounts whose results are kept in local storage (one per account logged in on this browser)
    maxStoredUsers = 10;
    storageKey = 'LiChessTools.rosenTrophies';
    // one scan at a time across every tab of the browser
    lockName = 'LiChessTools.rosenTrophies.scan';

    pieceValues = { pawn: 1, knight: 3, bishop: 3, rook: 5, queen: 9, king: 0 };

    getMaterial = (board, color) => {
      let sum = 0;
      for (const sq of board[color]) {
        sum += this.pieceValues[board.get(sq).role] || 0;
      }
      return sum;
    };

    // the roles a side has left besides its king, sorted
    getRolesLeft = (board, color) => {
      const roles = [];
      for (const sq of board[color]) {
        const role = board.get(sq).role;
        if (role != 'king') roles.push(role);
      }
      return roles.sort();
    };

    // structures of pawns on the board at one ply, per colour
    getPawnStructures = (board) => {
      const result = { white: {}, black: {} };
      const fileCounts = [0, 0, 0, 0, 0, 0, 0, 0];
      for (const color of ['white', 'black']) {
        const pawns = board.pawn.intersect(board[color]);
        const has = new Set();
        const perFile = [0, 0, 0, 0, 0, 0, 0, 0];
        for (const sq of pawns) {
          has.add(sq);
          perFile[sq & 7]++;
          fileCounts[sq & 7]++;
        }
        result[color].quadrupled = perFile.some(c => c >= 4);
        let longest = 0;
        for (const sq of has) {
          for (const df of [1, -1]) {
            // only start counting at the bottom of a diagonal chain
            const prevFile = (sq & 7) - df;
            const prev = sq - 8 - df;
            if (prevFile >= 0 && prevFile <= 7 && prev >= 0 && has.has(prev)) continue;
            let len = 0;
            let file = sq & 7;
            let cur = sq;
            while (file >= 0 && file <= 7 && cur <= 63 && has.has(cur)) {
              len++;
              file += df;
              cur += 8 + df;
            }
            if (len > longest) longest = len;
          }
        }
        result[color].diagonal = longest;
      }
      result.sixOnFile = fileCounts.some(c => c >= 6);
      return result;
    };

    // replays a game and returns the ids of the trophies the given colour earned in it, each with
    // the ply it points to
    analyzeGame = (co, game, color) => {
      const sans = String(game?.moves || '').split(' ').filter(s => s);
      if (!sans.length) return [];
      const pos = co.Chess.default();
      const moves = [];
      const found = new Map();
      const award = (id, ply) => {
        if (!found.has(id)) found.set(id, ply);
      };
      for (let i = 0; i < sans.length; i++) {
        const move = co.san.parseSan(pos, sans[i]);
        if (!move || move.from === undefined) return [];
        const piece = pos.board.get(move.from);
        const target = pos.board.get(move.to);
        const castle = piece.role == 'king' && target?.role == 'rook' && target.color == piece.color
          ? ((move.to & 7) > (move.from & 7) ? 'O-O' : 'O-O-O')
          : null;
        const ep = piece.role == 'pawn' && !target && (move.to & 7) != (move.from & 7);
        const captured = castle ? null : (ep ? 'pawn' : target?.role);
        let queenCanBeTakenByKing = false;
        const san = co.san.makeSanAndPlay(pos, move);
        const record = {
          ply: i + 1,
          color: piece.color,
          role: piece.role,
          to: move.to,
          captured,
          castle,
          ep,
          promotion: move.promotion,
          check: san.endsWith('+') || san.endsWith('#'),
          mate: san.endsWith('#')
        };
        // Rosen trap: a queen takes with check next to the corner and the king could take it back
        if (record.role == 'queen' && captured && record.check && [17, 41, 10, 50, 13, 53, 22, 46].includes(move.to)) {
          const dests = pos.dests(pos.board.kingOf(pos.turn));
          queenCanBeTakenByKing = dests.has(move.to);
        }
        record.queenCanBeTakenByKing = queenCanBeTakenByKing;
        moves.push(record);
        const structures = this.getPawnStructures(pos.board);
        const mine = structures[color];
        if (mine.quadrupled) award('quadrupledPawns', i + 1);
        if (mine.diagonal >= 5) award('connectDiagonally:5', i + 1);
        if (mine.diagonal >= 6) award('connectDiagonally:6', i + 1);
        if (structures.sixOnFile) award('sixPawnsInTheSameFile', i + 1);
      }

      const plies = moves.length;
      const last = moves[plies - 1];
      const lastIsMine = last.color == color;
      const status = game.status;
      const winner = game.winner;

      if (last.mate && lastIsMine) {
        if (last.role == 'pawn' && !last.promotion) award('pawnCheckmate', plies);
        if (last.role == 'pawn' && last.to == co.parseSquare('g5')) award('g5mate', plies);
        if (last.ep) award('enPassantCheckmate', plies);
        if (last.role == 'king') award('checkmateWithKing', plies);
        if (last.castle == 'O-O') award('castleKingsideWithCheckmate', plies);
        if (last.castle == 'O-O-O') award('castleQueensideWithCheckmate', plies);
        if (last.promotion == 'bishop') award('promoteToBishopCheckmate', plies);
        if (last.promotion == 'knight') award('promoteToKnightCheckmate', plies);
        if (Math.ceil(plies / 2) <= 4 && Math.ceil(plies / 2) >= 2) {
          award('checkmateAtMoveNumber:' + Math.ceil(plies / 2), plies);
        }
        if (last.role == 'knight' && !last.promotion) {
          const loser = co.opposite(color);
          const king = pos.board.kingOf(loser);
          const smothered = Array.from(co.kingAttacks(king)).every(sq => pos.board.get(sq)?.color == loser);
          if (smothered) award('smotheredMate', plies);
        }
        if (pos.ctx().checkers.size() >= 2) award('doubleCheckCheckmate', plies);
        const mineLeft = this.getRolesLeft(pos.board, color);
        const theirsLeft = this.getRolesLeft(pos.board, co.opposite(color));
        if (!theirsLeft.length && mineLeft.join() == 'bishop,knight') award('bishopAndKnightMate', plies);
        // the queen was taken and the mate came within 3 moves, while the other side kept its queen
        if (!moves.some(m => m.promotion == 'queen')) {
          const iHaveQueen = !pos.board.queen.intersect(pos.board[color]).isEmpty();
          const theyHaveQueen = !pos.board.queen.intersect(pos.board[co.opposite(color)]).isEmpty();
          if (!iHaveQueen && theyHaveQueen) {
            for (let i = 0; i < plies; i++) {
              if (moves[i].captured != 'queen') continue;
              if ([1, 3, 5].some(d => moves[i + d]?.mate)) {
                award('ohNoMyQueen', i + 1);
                break;
              }
            }
          }
        }
      }

      for (let i = 1; i < plies; i++) {
        const m = moves[i];
        // a check answered by a mating move that is neither a king move nor a capture: a block
        if (m.color == color && m.mate && moves[i - 1].check && m.role != 'king' && !m.captured) {
          award('blockCheckWithCheckmate', i + 1);
        }
      }

      for (let i = 0; i + 2 < plies; i++) {
        const m = moves[i];
        if (m.color == color && m.castle && m.check && moves[i + 2].role == 'king' && moves[i + 2].captured) {
          award('castleFork', i + 3);
          break;
        }
      }

      const myMoves = moves.filter(m => m.color == color);
      const firstCastle = myMoves.find(m => m.castle);
      if (firstCastle && firstCastle.ply > 80) award('castleAfterMove40', firstCastle.ply);
      const firstPromotion = myMoves.find(m => m.promotion);
      if (firstPromotion && firstPromotion.ply <= 16) award('promotePawnBeforeMoveNumber', firstPromotion.ply);

      const firstCapture = moves.find(m => m.captured);
      if (firstCapture ? firstCapture.ply > 58 : plies >= 60) {
        award('noCapturesBeforeMoveNumber', firstCapture?.ply || 60);
      }

      if (status == 'stalemate' && pos.turn == color) {
        // the side that got stalemated was behind in material
        const diff = this.getMaterial(pos.board, co.opposite(color)) - this.getMaterial(pos.board, color);
        const onlyBishopsAndPawns = this.getRolesLeft(pos.board, 'white')
          .concat(this.getRolesLeft(pos.board, 'black'))
          .every(r => r == 'bishop' || r == 'pawn');
        if (diff >= 4 || (diff >= 2 && !onlyBishopsAndPawns)) award('stalemateTricks', plies);
        // the king went to the corner instead of taking the queen, and the stalemate came next
        for (let i = Math.max(0, plies - 3); i + 1 < plies; i++) {
          const queenMove = moves[i];
          const kingMove = moves[i + 1];
          if (queenMove.queenCanBeTakenByKing && kingMove.color == color && kingMove.role == 'king'
            && !kingMove.captured && [0, 7, 56, 63].includes(kingMove.to)) {
            award('rosenTrap', i + 2);
            break;
          }
        }
      }

      if (status == 'outoftime' && winner == color) {
        const mineLeft = this.getRolesLeft(pos.board, color);
        if (mineLeft.length == 1 && ['bishop', 'knight'].includes(mineLeft[0])) {
          award('winInsufficientMaterial', plies);
        }
        if (mineLeft.length == 1 && mineLeft[0] == 'pawn') {
          const diff = this.getMaterial(pos.board, co.opposite(color)) - this.getMaterial(pos.board, color);
          if (diff >= 10) award('clutchPawn', plies);
        }
        if (pos.turn != color) {
          const ctx = pos.ctx();
          let hadMate = false;
          for (const [from, dests] of pos.allDests(ctx)) {
            for (const to of dests) {
              const promotions = pos.board.get(from).role == 'pawn' && [0, 7].includes(to >> 3)
                ? ['queen', 'knight']
                : [undefined];
              for (const promotion of promotions) {
                const clone = pos.clone();
                clone.play({ from, to, promotion });
                if (clone.isCheckmate()) hadMate = true;
              }
              if (hadMate) break;
            }
            if (hadMate) break;
          }
          if (hadMate) award('flagOpponentWhoHadMateInOne', plies);
        }
      }

      return Array.from(found, ([id, ply]) => ({ id, ply }));
    };

    // Rosen Score only counts standard games between two accounts, unless the player is a bot
    isGameEligible = (game, userId) => {
      if (!game || game.variant != 'standard' || game.initialFen) return false;
      if (['created', 'started', 'aborted', 'noStart', 'unknownFinish', 'cheat'].includes(game.status)) return false;
      const white = game.players?.white?.user;
      const black = game.players?.black?.user;
      const me = [white, black].find(u => u?.id == userId);
      if (!me) return false;
      if (me.title == 'BOT') return true;
      return !!white && !!black && white.title != 'BOT' && black.title != 'BOT';
    };

    getColor = (game, userId) => game.players?.white?.user?.id == userId ? 'white' : 'black';

    loadStore = () => {
      const lt = this.lichessTools;
      const store = lt.storage.get(this.storageKey);
      return store && typeof store == 'object' ? store : {};
    };

    saveStore = (store) => {
      const lt = this.lichessTools;
      const users = Object.keys(store);
      if (users.length > this.maxStoredUsers) {
        users.sort((a, b) => (store[b].scanned || 0) - (store[a].scanned || 0));
        for (const user of users.slice(this.maxStoredUsers)) delete store[user];
      }
      try {
        lt.storage.set(this.storageKey, store, { zip: 10000 });
      } catch (e) {
        lt.global.console.warn('Could not store Rosen trophies', e);
      }
    };

    // what is already in the cabinet for this profile, so only the difference is handed over
    shown = {};

    showTrophies = (userId, entry) => {
      const lt = this.lichessTools;
      const trans = lt.translator;
      const cabinet = lt.tools.TrophyCabinetTool;
      if (!cabinet) return;
      for (const def of this.trophies) {
        const kept = entry.trophies[def.id];
        if (!kept?.count) continue;
        const delta = kept.count - (this.shown[def.id] || 0);
        if (delta <= 0) continue;
        this.shown[def.id] = kept.count;
        const link = '/' + kept.gameId + (kept.color == 'black' ? '/black' : '') + '#' + kept.ply;
        cabinet.addTrophy({
          text: def.text,
          title: trans.format(trans.noarg('rosenTrophyTitle'), [def.text, def.desc]),
          linkUrl: link,
          count: delta
        });
      }
    };

    fetchGames = async (userId, query) => {
      const lt = this.lichessTools;
      let games;
      try {
        games = await lt.api.game.getUserGamesJson(userId, {
          max: this.batchSize,
          moves: true,
          tags: false,
          clocks: false,
          evals: false,
          opening: false,
          finished: true,
          ...query
        });
      } catch (e) {
        lt.global.console.debug('Rosen trophies: could not fetch games', e);
        // null when the request failed, so a failure is not taken for the end of the history
        return null;
      }
      // an empty answer is no games
      return Array.isArray(games) ? games : [];
    };

    // how many games the account has, for the progress on the button; unknown when it fails
    getTotalGames = async (userId) => {
      const lt = this.lichessTools;
      try {
        const users = await lt.api.user.getUsers([userId]);
        return users?.[0]?.count?.all;
      } catch (e) {
        lt.global.console.debug('Rosen trophies: could not get the game count', e);
      }
    };

    // goes through the whole history, a batch at a time: first the games played since the last scan,
    // then further back from the oldest game scanned. Every batch is saved and handed to the cabinet
    // as it comes, so a scan that is stopped, or a tab that is closed, loses nothing and the next scan
    // resumes from there.
    scanUser = async (userId, scan) => {
      const lt = this.lichessTools;
      const co = await lt.chessops?.();
      if (!co?.Chess || !co?.san) throw new Error('chessops is not available');
      // read again now: another tab may have scanned since this page loaded
      const store = this.loadStore();
      const entry = store[userId] || { trophies: {}, games: 0 };
      store[userId] = entry;
      scan.entry = entry;
      this.entry = entry;

      const process = (games) => {
        for (const game of games) {
          if (game.createdAt > (entry.newest || 0)) entry.newest = game.createdAt;
          if (!entry.oldest || game.createdAt < entry.oldest) entry.oldest = game.createdAt;
          entry.games++;
          if (!this.isGameEligible(game, userId)) continue;
          const color = this.getColor(game, userId);
          let earned;
          try {
            earned = this.analyzeGame(co, game, color);
          } catch (e) {
            lt.global.console.debug('Rosen trophies: could not analyze game', game.id, e);
            continue;
          }
          for (const { id, ply } of earned) {
            const kept = entry.trophies[id] || { count: 0 };
            kept.count++;
            // the cabinet links to the most recent game that earned the trophy
            if (!kept.at || game.createdAt > kept.at) {
              kept.at = game.createdAt;
              kept.gameId = game.id;
              kept.color = color;
              kept.ply = ply;
            }
            entry.trophies[id] = kept;
          }
        }
      };

      const save = () => {
        entry.scanned = Date.now();
        this.saveStore(store);
        this.showTrophies(userId, entry);
        this.updateButton();
      };

      if (entry.newest) {
        // games played since the last scan, oldest first so a stopped scan leaves no gap
        while (!scan.stop) {
          const games = await this.fetchGames(userId, { since: entry.newest + 1, sort: 'dateAsc' });
          if (!games) throw new Error('Could not fetch the newer games');
          process(games);
          save();
          if (games.length < this.batchSize) break;
        }
      }
      // then back through the history; a short batch is its end
      while (!scan.stop && !entry.complete) {
        const query = entry.oldest ? { until: entry.oldest - 1 } : {};
        const games = await this.fetchGames(userId, query);
        if (!games) throw new Error('Could not fetch the older games');
        process(games);
        if (games.length < this.batchSize) entry.complete = true;
        save();
      }
    };

    // runs func only when no other tab of the browser is running a scan, and answers whether it ran.
    // The lock goes with the tab, so a closed tab never leaves it taken. Where the Web Locks API is
    // missing only this tab is guarded.
    withScanLock = async (func) => {
      const lt = this.lichessTools;
      const locks = lt.global.navigator?.locks;
      let started = false;
      const run = async () => {
        started = true;
        await func();
        return true;
      };
      if (!locks?.request) return await run();
      try {
        return await locks.request(this.lockName, { ifAvailable: true }, (lock) => lock ? run() : false);
      } catch (e) {
        // an error of the scan itself goes up; only a lock that could not be asked for falls back
        if (started) throw e;
        lt.global.console.debug('Rosen trophies: no scan lock', e);
        return await run();
      }
    };

    // the button starts a scan, and stops the one this tab is running
    scanClick = async (ev) => {
      ev?.preventDefault();
      const lt = this.lichessTools;
      if (this.scan?.running) {
        this.scan.stop = true;
        return;
      }
      const userId = this.userId;
      if (!userId) return;
      const scan = { userId, running: true, stop: false, entry: this.entry };
      this.scan = scan;
      this.updateButton();
      try {
        const ran = await this.withScanLock(async () => {
          scan.total = await this.getTotalGames(userId);
          this.updateButton();
          await this.scanUser(userId, scan);
        });
        if (!ran) scan.message = 'rosenScanBusyText';
      } catch (e) {
        lt.global.console.warn('Rosen trophies: scan failed', e);
        scan.message = 'rosenScanErrorText';
      } finally {
        scan.running = false;
        this.updateButton();
      }
      if (scan.message) {
        // the message shows for a while, then the button offers a scan again
        lt.global.setTimeout(() => {
          if (this.scan != scan) return;
          scan.message = null;
          this.updateButton();
        }, 5000);
      }
    };

    updateButton = () => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      const button = $('.lichessTools-rosenScan');
      if (!button.length) return;
      const scan = this.scan?.userId == this.userId ? this.scan : null;
      let text;
      let title;
      if (scan?.running) {
        const done = scan.entry?.games || 0;
        const total = Math.max(scan.total || 0, done);
        text = trans.format(trans.noarg('rosenScanProgressText'), [done, total || '?']);
        title = trans.noarg('rosenScanStopTitle');
      } else if (scan?.message) {
        text = trans.noarg(scan.message);
        title = trans.noarg('rosenScanTitle');
      } else {
        text = trans.noarg('rosenScanText');
        title = this.entry?.games
          ? trans.format(trans.noarg('rosenScanLastTitle'), [this.entry.games])
          : trans.noarg('rosenScanTitle');
      }
      button
        .textSafe(text)
        .attrSafe('title', title)
        .toggleClassSafe('lichessTools-scanning', !!scan?.running);
    };

    renderButton = () => {
      const lt = this.lichessTools;
      const $ = lt.$;
      $('.lichessTools-rosenScan').remove();
      if (!this.userId) return;
      const top = $('.box__top').first();
      if (!top.length) return;
      $('<button type="button" class="button button-empty text lichessTools-rosenScan">')
        .on('click', this.scanClick)
        .appendTo(top);
      this.updateButton();
    };

    // the trophies are your own: the profile page of the logged in user only
    getOwnProfileUserId = () => {
      const lt = this.lichessTools;
      const page = lt.location.getPersonPage();
      if (page?.route != 'profile') return;
      const me = lt.getUserId()?.toLowerCase();
      if (!me || page.userId != me) return;
      return me;
    };

    async start() {
      const lt = this.lichessTools;
      const value = lt.currentOptions.getValue('rosenTrophies');
      this.logOption('Rosen trophies', value);
      this.options = { enabled: !!value };
      const userId = value && lt.tools.TrophyCabinetTool?.options?.enabled
        ? this.getOwnProfileUserId()
        : undefined;
      // turning the option off stops a scan this tab is running
      if (!userId && this.scan?.running) this.scan.stop = true;
      this.userId = userId;
      if (userId) {
        // a scan still running keeps its entry; otherwise what earlier scans found is read back
        this.entry = this.scan?.running && this.scan.userId == userId
          ? this.scan.entry
          : this.loadStore()[userId];
        // the cabinet empties on every start, so everything goes in again, before it reveals the row
        this.shown = {};
        if (this.entry) this.showTrophies(userId, this.entry);
      }
      this.renderButton();
    }

  }
  LiChessTools.Tools.RosenTrophies = RosenTrophiesTool;
})();
