(() => {
  class RosenTrophiesTool extends LiChessTools.Tools.ToolBase {

    dependencies = ['ChessOps','TrophyCabinet','Dialog','EmitContentLoaded'];

    preferences = [
      {
        name: 'rosenTrophies',
        category: 'appearance',
        type: 'single',
        possibleValues: [false, true],
        defaultValue: true,
        advanced: true,
        needsLogin: true,
        author: 'AztecCodes'
      }
    ];

    intl = {
      'en-US': {
        'options.appearance': 'Appearance',
        'options.rosenTrophies': 'Rosen trophies',
        'rosenTrophyTitle': 'Rosen trophy - %1$s: %2$s',
        'rosenScanText': 'Find Rosen trophies',
        'rosenScanTitle': 'LiChess Tools - scan your games for Rosen trophies',
        'rosenScanLastTitle': 'LiChess Tools - scan your games for Rosen trophies (%1$s games scanned so far)',
        'rosenScanProgressText': 'Rosen trophies: %1$s / %2$s games',
        'rosenScanStopTitle': 'LiChess Tools - click to stop the scan',
        'rosenScanBusyText': 'Already scanning in another tab',
        'rosenScanErrorText': 'Rosen trophies: the scan failed, try again later',
        'rosenRescanTitle': 'LiChess Tools - scan your games again, to list every game of each Rosen trophy',
        'rosenGamesMissingText': 'Only the last game is known. Use "Find Rosen trophies" in the profile menu to list them all.',
        'rosenGameMoveText': 'move %s',
        'rosenGameTrophyTitle': 'LiChess Tools - Rosen trophy'
      },
      'ro-RO': {
        'options.appearance': 'Aspect',
        'options.rosenTrophies': 'Trofee Rosen',
        'rosenTrophyTitle': 'Trofeu Rosen - %1$s: %2$s',
        'rosenScanText': 'Caut\u0103 trofee Rosen',
        'rosenScanTitle': 'LiChess Tools - caut\u0103 trofee Rosen \u00een partidele tale',
        'rosenScanLastTitle': 'LiChess Tools - caut\u0103 trofee Rosen \u00een partidele tale (%1$s partide verificate p\u00cen\u0103 acum)',
        'rosenScanProgressText': 'Trofee Rosen: %1$s / %2$s partide',
        'rosenScanStopTitle': 'LiChess Tools - clic pentru a opri c\u0103utarea',
        'rosenScanBusyText': 'C\u0103utarea ruleaz\u0103 deja \u00een alt tab',
        'rosenScanErrorText': 'Trofee Rosen: c\u0103utarea a e\u015fuat, \u00eencearc\u0103 mai t\u00cerziu',
        'rosenRescanTitle': 'LiChess Tools - caut\u0103 din nou, pentru a lista toate partidele fiec\u0103rui trofeu Rosen',
        'rosenGamesMissingText': 'Doar ultima partid\u0103 este cunoscut\u0103. Folose\u015fte "Caut\u0103 trofee Rosen" din meniul profilului pentru a le lista pe toate.',
        'rosenGameMoveText': 'mutarea %s',
        'rosenGameTrophyTitle': 'LiChess Tools - trofeu Rosen'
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
      { id: 'flagOpponentWhoHadMateInOne', text: 'Flag Opponent Who Had Mate in 1', desc: 'Young children, close your eyes' },
      // the figures Rosen Score shows on its page that the moves and the result of one game can tell
      { id: 'pawnCube', text: 'Pawn Cube', desc: '4 pawns in a 2 by 2 square' },
      { id: 'pawnCubeCenter', text: 'Center Pawn Cube', desc: 'Pawn cube in the exact center of the board' },
      { id: 'pawnX', text: 'Pawn X', desc: '5 pawns in the X formation' },
      { id: 'pawnDiamond', text: 'Pawn Diamond', desc: 'Does your pawn diamond last forever?' },
      { id: 'pawnDiamondSolid', text: 'Solid Pawn Diamond', desc: 'A 5 carat pawn diamond' },
      { id: 'doublePawnDiamond', text: 'Double Pawn Diamond', desc: 'Two pawn diamonds on the board at once' },
      { id: 'knightCube', text: 'Knight Cube', desc: '4 knights in a 2 by 2 square' },
      { id: 'knightRectangle', text: 'Knight Rectangle', desc: '6 knights in a 3 by 2 rectangle' },
      { id: 'connectEightOnRank:4', text: 'Connect 8 on 4th Rank', desc: '8 pawns on the 4th rank' },
      { id: 'connectEightOnRank:5', text: 'Connect 8 on 5th Rank', desc: '8 pawns on the 5th rank' },
      { id: 'connectEightOnRank:6', text: 'Connect 8 on 6th Rank', desc: '8 pawns on the 6th rank' },
      { id: 'connectEightOnRank:7', text: 'Connect 8 on 7th Rank', desc: '8 pawns on the 7th rank' },
      { id: 'twoBishopMate', text: '2-Bishop Checkmate', desc: 'Checkmate when you only have 2 bishops' },
      { id: 'twoKnightMate', text: '2-Knight Checkmate', desc: 'Checkmate when you only have 2 knights' },
      { id: 'fourKnightMate', text: '4-Knight Checkmate', desc: 'Checkmate when you only have 4 knights' },
      { id: 'fourKnightCubeMate', text: '4-Knight Cube Checkmate', desc: 'You have 4 knights and checkmate from a cube' },
      { id: 'sixKnightRectangleMate', text: '6-Knight Rectangle Checkmate', desc: 'Checkmate with 6 knights in a rectangle' },
      { id: 'smotheredPorkMate', text: 'Smothered Pork Checkmate', desc: 'Smother + Pin + Fork' },
      { id: 'monaLisaCheckmate', text: 'Mona Lisa Checkmate', desc: 'Checkmate the opponent with all your pieces on their original squares' },
      { id: 'royalFamilyFork', text: 'Royal Family Fork', desc: 'Knight forks K+Q+R and 1 other piece' },
      { id: 'lefongTrap', text: 'Lefong', desc: 'Capture a premoved fianchettoed bishop' },
      { id: 'consecutiveCapturesSameSquare', text: '10+ Consecutive Captures on the Same Square', desc: '10 captures in a row on one square' },
      { id: 'pawnStormOpening', text: '12 Pawn Move Opening Win', desc: 'Win a game after 12+ consecutive pawn moves in the opening' },
      { id: 'alphabet:egg', text: 'Egg', desc: 'Win after spelling egg with pawn moves in the opening' },
      { id: 'alphabet:eggegg', text: 'Double Egg', desc: 'Win after spelling eggegg with pawn moves in the opening' },
      { id: 'alphabet:badegg', text: 'Bad Egg', desc: 'Win after spelling badegg with pawn moves in the opening' },
      { id: 'alphabet:beachcafe', text: 'BeachCafe', desc: 'Win after spelling beachcafe with pawn moves in the opening' },
      { id: 'alphabet:beef', text: 'Beef', desc: 'Win after spelling beef with pawn moves in the opening' },
      { id: 'alphabet:cabbage', text: 'Cabbage', desc: 'Win after spelling cabbage with pawn moves in the opening' },
      { id: 'alphabet:chad', text: 'Chad', desc: 'Win after spelling chad with pawn moves in the opening' },
      { id: 'alphabet:headache', text: 'Headache', desc: 'Win after spelling headache with pawn moves in the opening' },
      { id: 'checkmateWithTenthSecondLeft', text: 'Checkmate with 0.1 seconds', desc: 'Checkmate with 0.1 seconds left on your clock' },
      { id: 'avoidTheFlagCheckmate', text: 'Avoid-the-Flag Checkmate', desc: 'Make 20 moves with under 1.1 seconds and deliver checkmate' },
      // Rosen Score's code has these rules but its page shows no trophy for them
      { id: 'pawnTrapezoid', text: 'Pawn Trapezoid', desc: '6 pawns in a trapezoid' },
      { id: 'singleBishopMate', text: 'Single Bishop Checkmate', desc: 'Checkmate with only a bishop besides the king' },
      { id: 'singleKnightMate', text: 'Single Knight Checkmate', desc: 'Checkmate with only a knight besides the king' },
      { id: 'knightCornerMate', text: 'Knight Corner Checkmate', desc: 'A knight on a corner delivers mate' },
      { id: 'consecutiveCapturesAnySquare', text: '10+ Consecutive Captures', desc: '10 captures in a row on any squares' }
    ];

    // games fetched per request; a scan asks batch after batch until the history is done or it is
    // stopped, and the next one resumes where it left off
    batchSize = 100;
    // accounts whose results are kept in local storage (one per account logged in on this browser)
    maxStoredUsers = 10;
    storageKey = 'LiChessTools.rosenTrophies';
    // one scan at a time across every tab of the browser
    lockName = 'LiChessTools.rosenTrophies.scan';
    // the two clock figures need the clocks, and the crawl asks the games route without them to stay
    // cheap, so they are only read when this is turned on; then only the games that could still earn
    // one - a checkmate the analysed colour won - are read a second time, in batches, for their PGN
    clockTrophies = true;
    // ids per PGN read
    clockBatch = 25;
    // the alphabet openings Rosen Score has a trophy for; the words are the files the winner's pawns
    // reach, in the order its own moves play them
    alphabetWords = ['badegg', 'beachcafe', 'beef', 'cabbage', 'chad', 'egg', 'eggegg', 'headache'];
    // the bishop takes the one that walked out of its home square on to a fianchetto square
    lefongSquares = [['h6', 'f8', 'g7'], ['a6', 'c8', 'b7'], ['h3', 'f1', 'g2'], ['a3', 'c1', 'b2']];
    // how many plies in a row have to take something for the capture trophies
    captureRun = 10;
    sameSquareCaptureRun = 12;
    // how many pawn moves in a row have to open a game for the pawn storm one
    pawnStormPawns = 12;

    // the roles a side has left besides its king, sorted
    getRolesLeft = (board, color) => {
      const roles = [];
      for (const sq of board[color]) {
        const role = board.get(sq).role;
        if (role != 'king') roles.push(role);
      }
      return roles.sort();
    };

    // Rosen Score reads its figures on the 64-character a8..h1 string of the board with regular
    // expressions; reading the same string keeps our shapes to what the site awards
    positionString = (board) => {
      let str = '';
      for (let rank = 7; rank >= 0; rank--) {
        for (let file = 0; file < 8; file++) {
          str += LiChessTools.Material.letterOf(board.get(rank * 8 + file)) || '.';
        }
      }
      return str;
    };

    // the pawn figures for one colour; `from`/`to` narrow the slice the pattern is read on, and
    // `file` refuses a match that would only look like a figure across a rank edge
    getPawnFigures = (color) => {
      if (!this._pawnFigures) this._pawnFigures = {};
      if (!this._pawnFigures[color]) {
        const ch = color == 'white' ? 'P' : 'p';
        const any = '[A-Za-z.]';
        const interior = (i) => i % 8 !== 0 && i % 8 !== 7;
        this._pawnFigures[color] = [
          { id: 'pawnCube', re: new RegExp(`${ch}${ch}(${any}{6})${ch}${ch}`), file: (i) => i % 8 < 7 },
          { id: 'pawnCubeCenter', re: new RegExp(`^(${any}{27})${ch}${ch}(${any}{6})${ch}${ch}`), file: () => true },
          { id: 'pawnX', re: new RegExp(`${ch}(${any})${ch}(${any}{6})${ch}(${any}{6})${ch}(${any})${ch}`), file: (i) => i % 8 < 6 },
          { id: 'pawnDiamond', re: new RegExp(`${ch}(${any}{6})${ch}(${any})${ch}(${any}{6})${ch}`), file: interior },
          { id: 'pawnDiamondSolid', re: new RegExp(`${ch}(${any}{6})${ch}${ch}${ch}(${any}{6})${ch}`), file: interior },
          { id: 'doublePawnDiamond', re: new RegExp(`(?=${ch}(${any}{6})${ch}(${any})${ch}(${any}{6})${ch})`, 'g'), count: 2, file: interior },
          color == 'white'
            ? { id: 'pawnTrapezoid', re: new RegExp(`${ch}${ch}(${any}{5})${ch}(${any}{2})${ch}(${any}{3})${ch}(${any}{4})${ch}`), from: 0, to: 40, file: (i) => i % 8 >= 2 && i % 8 <= 4 }
            : { id: 'pawnTrapezoid', re: new RegExp(`${ch}(${any}{4})${ch}(${any}{3})${ch}(${any}{2})${ch}(${any}{5})${ch}${ch}`), from: 24, to: 64, file: (i) => i % 8 <= 2 },
        ];
      }
      return this._pawnFigures[color];
    };

    // the knight figures for one colour: a 2x2 square, and a rectangle three by two or two by three
    getKnightFigures = (color) => {
      if (!this._knightFigures) this._knightFigures = {};
      if (!this._knightFigures[color]) {
        const ch = color == 'white' ? 'N' : 'n';
        const any = '[A-Za-z.]';
        this._knightFigures[color] = [
          { id: 'knightCube', re: new RegExp(`${ch}${ch}(${any}{6})${ch}${ch}`), file: (i) => i % 8 < 7 },
          { id: 'knightRectangle', re: new RegExp(`${ch}${ch}${ch}(${any}{5})${ch}${ch}${ch}`), file: (i) => i % 8 < 6 },
          { id: 'knightRectangle', re: new RegExp(`${ch}${ch}(${any}{6})${ch}${ch}(${any}{6})${ch}${ch}`), file: (i) => i % 8 < 7 },
        ];
      }
      return this._knightFigures[color];
    };

    // ids of the figures the string draws; a test with `count` asks for exactly that many matches
    matchFigures = (str, tests) => {
      const ids = [];
      for (const test of tests) {
        const part = test.from === undefined ? str : str.slice(test.from, test.to);
        if (test.count) {
          const found = [...part.matchAll(test.re)].filter((m) => test.file(m.index));
          if (found.length === test.count) ids.push(test.id);
          continue;
        }
        const m = test.re.exec(part);
        if (m !== null && test.file(m.index)) ids.push(test.id);
      }
      return ids;
    };

    // eight pawns on a rank: only a promoted army can fill one, and Rosen Score reads white's rank
    // from the top of the string and black's from the bottom, so its 4th rank is not the same rank
    // for the two sides - kept as the site has it
    getFilledRanks = (str, color) => {
      const row = color == 'white' ? 'PPPPPPPP' : 'pppppppp';
      const ids = [];
      for (let rank = 4; rank <= 7; rank++) {
        const at = color == 'white' ? 64 - 8 * rank : 8 * (rank - 1);
        if (str.substr(at, 8) == row) ids.push('connectEightOnRank:' + rank);
      }
      return ids;
    };

    // the knight combo mates only ask that a knight figure is on the board, which of the two sides
    // drew it is not their question
    hasKnightFigure = (str, id) => [this.getKnightFigures('white'), this.getKnightFigures('black')]
      .some((tests) => this.matchFigures(str, tests).includes(id));

    // mona lisa: the mated side has nothing but a bare king on the c-file square by the winner's
    // back rank, and the winner keeps every back-rank piece in its starting order and no pawn
    isMonaLisa = (str, color) => {
      const rank = (at) => str.substr((7 - at) * 8, 8);
      const homeRank = color == 'white' ? 0 : 7;
      const bareRank = color == 'white' ? 1 : 6;
      const army = color == 'white' ? 'RNBQKBNR' : 'rnbqkbnr';
      const bareKing = color == 'white' ? '..k.....' : '..K.....';
      const empty = '........';
      return rank(homeRank) == army && rank(bareRank) == bareKing
        && [0, 1, 2, 3, 4, 5, 6, 7].every((at) => at == homeRank || at == bareRank || rank(at) == empty);
    };

    // structures of pawns on the board at one ply, per colour
    getPawnStructures = (board) => {
      const result = { white: {}, black: {} };
      const fileCounts = [0, 0, 0, 0, 0, 0, 0, 0];
      for (const color of ['white', 'black']) {
        const { files, squares } = LiChessTools.PositionFacts.pawnFiles(board, color);
        for (let f = 0; f < 8; f++) fileCounts[f] += files[f];
        result[color].quadrupled = files.some(c => c >= 4);
        const has = new Set(squares.flat());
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

    // the end of a mate: the winner's own pieces beside its king decide which mate it is, and the
    // knight figures ask that a knight shape stands on the board
    mateComboIds = (board, color, plies) => {
      const ids = [];
      const mineLeft = this.getRolesLeft(board, color);
      const left = mineLeft.join();
      if (left == 'bishop') ids.push({ id: 'singleBishopMate', ply: plies });
      if (left == 'knight') ids.push({ id: 'singleKnightMate', ply: plies });
      if (left == 'bishop,bishop') ids.push({ id: 'twoBishopMate', ply: plies });
      if (left == 'knight,knight') ids.push({ id: 'twoKnightMate', ply: plies });
      if (left == 'knight,knight,knight,knight') ids.push({ id: 'fourKnightMate', ply: plies });
      if (mineLeft.length == 4 || mineLeft.length == 6) {
        const str = this.positionString(board);
        if (mineLeft.length == 4 && this.hasKnightFigure(str, 'knightCube')) ids.push({ id: 'fourKnightCubeMate', ply: plies });
        if (mineLeft.length == 6 && this.hasKnightFigure(str, 'knightRectangle')) ids.push({ id: 'sixKnightRectangleMate', ply: plies });
      }
      return ids;
    };

    // a knight check whose knight nobody can take, forking the royal family: the king, a queen, a rook
    // and one more piece of the other side
    royalFamilyFork = (co, pos, color, sq) => {
      for (const [, dests] of pos.allDests()) if (dests.has(sq)) return false;
      const loser = co.opposite(color);
      const roles = [];
      for (const at of co.knightAttacks(sq)) {
        const piece = pos.board.get(at);
        if (piece && piece.color == loser && piece.role != 'pawn') roles.push(piece.role);
      }
      return roles.length >= 4 && roles.includes('king') && roles.includes('queen') && roles.includes('rook');
    };

    // the fork that makes a smothered mate a pork one: the same knight also attacks a queen or a rook
    forkedMajor = (co, board, loser, sq) => Array.from(co.knightAttacks(sq)).some((at) => {
      const piece = board.get(at);
      return piece && piece.color == loser && (piece.role == 'queen' || piece.role == 'rook');
    });

    // the pawn that looks like the piece taking the knight back but never gets the move: it stands
    // diagonally below it
    pinnedPawnGuard = (board, loser, sq) => {
      const at = (sq >> 3) + (loser == 'white' ? -1 : 1);
      if (at < 0 || at > 7) return false;
      for (const file of [(sq & 7) - 1, (sq & 7) + 1]) {
        if (file < 0 || file > 7) continue;
        const piece = board.get(at * 8 + file);
        if (piece && piece.role == 'pawn' && piece.color == loser) return true;
      }
      return false;
    };

    // the lefong moment: our bishop goes to the fianchetto square, the other side walks a bishop out
    // of its home square on to the square our bishop attacks, and ours takes it next - while the next
    // ply does not take ours back. Their bishop may also arrive first, and ours answer after it
    lefongTrap = (co, moves, color) => {
      for (const [outpost, home, meet] of this.lefongSquares) {
        const outpostSq = co.parseSquare(outpost);
        const homeSq = co.parseSquare(home);
        const meetSq = co.parseSquare(meet);
        const ours = (m) => m && m.color == color && m.role == 'bishop' && !m.captured;
        const theirs = (m) => m && m.color != color && m.role == 'bishop' && !m.captured;
        const takes = (m) => m && m.color == color && m.role == 'bishop' && m.captured == 'bishop' && m.to == meetSq;
        for (let i = 0; i + 2 < moves.length; i++) {
          if (ours(moves[i]) && moves[i].to == outpostSq && theirs(moves[i + 1]) && moves[i + 1].from == homeSq
            && moves[i + 1].to == meetSq && takes(moves[i + 2])
            && (moves[i + 3] === undefined || moves[i + 3].to != meetSq) && moves[i + 2].ply <= 20) {
            return moves[i].ply;
          }
        }
        for (let i = 0; i + 3 < moves.length; i++) {
          if (theirs(moves[i]) && moves[i].from == homeSq && moves[i].to == meetSq && ours(moves[i + 1])
            && moves[i + 1].to == outpostSq && takes(moves[i + 3])
            && (moves[i + 4] === undefined || moves[i + 4].to != meetSq) && moves[i + 3].ply <= 20) {
            return moves[i + 1].ply;
          }
        }
      }
      return null;
    };

    // the ten captures in a row: any squares, and ten where every one lands on the square the ply
    // before it landed on
    captureRunIds = (moves) => {
      const ids = [];
      let run = 0;
      let sameSquareRun = 0;
      // the first ply compares to itself, the way Rosen Score reads the row of marks
      let prevTo = moves[0]?.to;
      for (const m of moves) {
        const taking = m.captured != null;
        run = taking ? run + 1 : 0;
        sameSquareRun = taking && m.to === prevTo ? sameSquareRun + 1 : 0;
        if (run >= this.captureRun) ids.push({ id: 'consecutiveCapturesAnySquare', ply: m.ply });
        if (sameSquareRun >= this.sameSquareCaptureRun) ids.push({ id: 'consecutiveCapturesSameSquare', ply: m.ply });
        prevTo = m.to;
      }
      return ids;
    };

    // the winner's own moves as the letters Rosen Score spells with: a pawn names the file it reaches,
    // any other piece names itself, kept lower for black the way Lichess writes it, and a castle is an O
    spelledMoves = (myMoves) => myMoves.map((m) => m.castle
      ? 'O'
      : m.role == 'pawn' ? 'abcdefgh'[m.to & 7] : m.color == 'black'
        ? LiChessTools.Material.ROLE_LETTER[m.role].toLowerCase()
        : LiChessTools.Material.ROLE_LETTER[m.role]).join('');

    // the words the own pawn pushes start with, and the pawn moves that open a whole game
    openingIds = (moves, color, winner) => {
      const ids = [];
      if (winner != color) return ids;
      const myMoves = moves.filter((m) => m.color == color);
      const spelled = this.spelledMoves(myMoves);
      for (const word of this.alphabetWords) {
        if (spelled.startsWith(word)) ids.push({ id: 'alphabet:' + word, ply: myMoves[word.length - 1].ply });
      }
      const firstPieceMove = myMoves.findIndex((m) => m.role != 'pawn' && !m.castle);
      if (firstPieceMove >= this.pawnStormPawns) ids.push({ id: 'pawnStormOpening', ply: myMoves[firstPieceMove - 1].ply });
      return ids;
    };

    // "0:01:30.5" as seconds
    pgnClockSeconds = (clock) => {
      const parts = String(clock || '').trim().split(':').map((part) => +part);
      if (!parts.length || parts.some((part) => !(part >= 0))) return null;
      return parts.reduce((seconds, part) => seconds * 60 + part, 0);
    };

    // the seconds left after every ply as the PGN writes them; null when the clock gains, which is
    // when Rosen Score has no clock figure, or when a comment cannot be read
    clockFromPgn = (pgn) => {
      const text = String(pgn || '');
      const control = /\[TimeControl "(\d+)(\+(\d+))?"\]/.exec(text);
      if (!control) return null;
      if (+(control[3] || 0) !== 0) return null;
      const clocks = [];
      for (const found of text.matchAll(/\[%clk ([^\]]+)\]/g)) {
        const seconds = this.pgnClockSeconds(found[1]);
        if (seconds === null) return null;
        clocks.push(seconds);
      }
      return clocks;
    };

    // Rosen Score's clock figures, counted the way its code counts them: the game won by checkmate,
    // no increment, and the winner's own clock read back from the end of the ply list - the last
    // clock comment belongs to the mating move, and the one 38 plies before it to the same player
    clockAwards = (pgn) => {
      const clocks = this.clockFromPgn(pgn);
      if (!clocks?.length) return [];
      const ids = [];
      if (clocks[clocks.length - 1] <= 0.1) ids.push({ id: 'checkmateWithTenthSecondLeft', ply: clocks.length });
      const before = clocks.length >= 39 ? clocks[clocks.length - 39] : undefined;
      if (before !== undefined && before <= 1.1) ids.push({ id: 'avoidTheFlagCheckmate', ply: clocks.length - 41 });
      return ids;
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
          from: move.from,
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
        // the figures Rosen Score draws: a shape of own pawns can only be finished by a pawn of the
        // analysed colour, and a shape of own knights by a knight or a promotion to one, so only
        // those plies pay the read
        if (piece.color == color && piece.role == 'pawn' && !move.promotion) {
          const str = this.positionString(pos.board);
          for (const id of this.matchFigures(str, this.getPawnFigures(color)).concat(this.getFilledRanks(str, color))) {
            award(id, i + 1);
          }
        } else if (piece.color == color && (piece.role == 'knight' || move.promotion == 'knight')) {
          for (const id of this.matchFigures(this.positionString(pos.board), this.getKnightFigures(color))) {
            award(id, i + 1);
          }
        }
        // royal family fork: the knight gives check, nobody can take it, and it attacks the king, a
        // queen, a rook and one more piece
        if (piece.color == color && piece.role == 'knight' && !move.promotion && record.check && !record.mate
          && this.royalFamilyFork(co, pos, color, move.to)) {
          award('royalFamilyFork', i + 1);
        }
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
        if ((last.role == 'knight' && !last.promotion) || last.promotion == 'knight') {
          if ([0, 7, 56, 63].includes(last.to)) award('knightCornerMate', plies);
          if (last.role == 'knight' && !last.promotion) {
            const loser = co.opposite(color);
            const king = pos.board.kingOf(loser);
            const smothered = Array.from(co.kingAttacks(king)).every(sq => pos.board.get(sq)?.color == loser);
            if (smothered) {
              award('smotheredMate', plies);
              // the same knight also forks a queen or a rook, and a pawn of the mated side stands on
              // a diagonal of it, so the mate reads as smothered, pinned and forked at once
              if (this.forkedMajor(co, pos.board, loser, last.to) && this.pinnedPawnGuard(pos.board, loser, last.to)) {
                award('smotheredPorkMate', plies);
              }
            }
          }
        }
        if (pos.ctx().checkers.size() >= 2) award('doubleCheckCheckmate', plies);
        const mineLeft = this.getRolesLeft(pos.board, color);
        const theirsLeft = this.getRolesLeft(pos.board, co.opposite(color));
        if (!theirsLeft.length && mineLeft.join() == 'bishop,knight') award('bishopAndKnightMate', plies);
        if (this.isMonaLisa(this.positionString(pos.board), color)) award('monaLisaCheckmate', plies);
        for (const { id, ply } of this.mateComboIds(pos.board, color, plies)) award(id, ply);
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

      // the shapes and words the opening leaves behind: the pawn files the winner reaches, the pawn
      // moves that open a game, and the captures that answer one another
      for (const { id, ply } of this.openingIds(moves, color, winner)) award(id, ply);
      for (const { id, ply } of this.captureRunIds(moves)) award(id, ply);
      const lefongPly = this.lefongTrap(co, moves, color);
      if (lefongPly) award('lefongTrap', lefongPly);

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
        const diff = LiChessTools.PositionFacts.balance(pos.board, co.opposite(color));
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
          const diff = LiChessTools.PositionFacts.balance(pos.board, co.opposite(color));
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

    // id -> definition, so a trophy found mid-scan can be named without walking the list
    get defById() {
      if (this._defById === undefined) this._defById = Object.fromEntries(this.trophies.map((def) => [def.id, def]));
      return this._defById;
    }

    gameUrl = (gameId, isBlack, ply) => '/' + gameId + (isBlack ? '/black' : '') + '#' + ply;

    // the games kept for a trophy, newest first; a store written before the games were kept only
    // knows the newest one
    getTrophyGames = (id) => {
      const kept = this.entry?.trophies?.[id];
      if (!kept) return [];
      const rows = kept.games || [[kept.gameId, kept.ply, kept.at, kept.color == 'black' ? 1 : 0]];
      return rows
        .map(([gameId, ply, at, isBlack, opponent]) => ({ gameId, ply, at, isBlack: !!isBlack, opponent }))
        .sort((a, b) => b.at - a.at);
    };

    // a trophy earned once goes straight to its game, as the chip's own link does, and so does a
    // click that asks for a tab or a window of its own
    trophyClick = (ev, id) => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      if (!(this.entry?.trophies?.[id]?.count > 1)) return;
      ev.preventDefault();
      this.openTrophyGames(id);
    };

    // every game that earned one trophy, each linking to the move that did
    openTrophyGames = async (id) => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      const def = this.defById[id];
      const games = this.getTrophyGames(id);
      if (!def || !games.length) return;
      $('dialog.lichessTools-rosenGames').remove();
      const dialog = await lt.dialog({
        header: $('<h2>').textSafe(def.text),
        noDrag: true
      });
      const $dialog = $(dialog).addClass('lichessTools-rosenGames');
      const content = $dialog.find('.dialog-content');
      $('<p>').textSafe(def.desc).appendTo(content);
      const list = $('<div class="lichessTools-rosenGameList">').appendTo(content);
      for (const game of games) {
        const row = $('<a target="_blank">')
          .attrSafe('href', this.gameUrl(game.gameId, game.isBlack, game.ply))
          .appendTo(list);
        $('<span>').textSafe(new lt.global.Date(game.at).toLocaleDateString(lt.intl?.lang)).appendTo(row);
        $('<strong>').textSafe(game.opponent ? 'vs ' + game.opponent : game.gameId).appendTo(row);
        $('<span>').textSafe(trans.format(trans.noarg('rosenGameMoveText'), [lt.getMoveNumber(game.ply)])).appendTo(row);
      }
      if (games.length < this.entry.trophies[id].count) {
        $('<p>').textSafe(trans.noarg('rosenGamesMissingText')).appendTo(content);
      }
      $dialog.find('button.close-button').on('click', () => {
        $dialog.each((i, e) => e.close('cancel')).remove();
      });
      dialog.showModal();
    };

    // the store is keyed by trophy; this turns it around: game id -> the trophies it earned
    getTrophiesByGame = () => {
      const byGame = new Map();
      for (const def of this.trophies) {
        const kept = this.listEntry?.trophies?.[def.id];
        if (!kept) continue;
        for (const [gameId, ply, , isBlack] of kept.games || [[kept.gameId, kept.ply, 0, kept.color == 'black']]) {
          if (!byGame.has(gameId)) byGame.set(gameId, []);
          byGame.get(gameId).push({ def, ply, url: this.gameUrl(gameId, isBlack, ply) });
        }
      }
      return byGame;
    };

    // the id of the game the page shows; a player's own link carries four more characters. Other
    // eight letter paths match too, but no trophy is stored under them
    getPageGameId = () => {
      const lt = this.lichessTools;
      return /^\/(?:game\/)?(?<gameId>\w{8})(?:\w{4})?(?:\/(?:white|black))?\/?$/.exec(lt.location.pathname)?.groups?.gameId;
    };

    // the trophies the shown game earned, under the players and the opening name of its side panel
    showGameTrophies = () => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const section = $('div.game__meta section').eq(0);
      if (!section.length || section.children('.lichessTools-rosenMeta').length) return;
      const found = this.getTrophiesByGame().get(this.getPageGameId());
      if (!found) return;
      const box = $('<div class="lichessTools-rosenMeta">').appendTo(section);
      for (const { def, ply, url } of found) {
        const link = $('<a>')
          .attrSafe('href', url)
          .attrSafe('data-icon', lt.icon.Trophy)
          .attrSafe('title', lt.translator.noarg('rosenGameTrophyTitle'))
          .on('click', (ev) => this.gameTrophyClick(ev, ply))
          .appendTo(box);
        const text = $('<span>').appendTo(link);
        $('<strong>').textSafe(def.text).appendTo(text);
        $('<small>').textSafe(def.desc).appendTo(text);
      }
    };

    // the analysis board goes to the move in place; anywhere else the link opens it there
    gameTrophyClick = (ev, ply) => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      const analysis = this.lichessTools.lichess?.analysis;
      if (!analysis?.jumpToMain) return;
      ev.preventDefault();
      analysis.jumpToMain(ply);
      analysis.redraw();
    };

    // the games of your own lists that earned a trophy get its icon, linking to the move
    markGamesDirect = () => {
      const lt = this.lichessTools;
      const $ = lt.$;
      if (!this.listEntry) return;
      this.showGameTrophies();
      const rows = $('article.game-row');
      if (!rows.length) return;
      const byGame = this.getTrophiesByGame();
      rows.each((i, e) => {
        const href = $(e).find('.game-row__overlay').attr('href');
        const gameId = /^(?:\/game)?\/(?<gameId>[^\/#\?]{8})/.exec(href)?.groups?.gameId;
        const found = byGame.get(gameId);
        let icon = $(e).children('.lichessTools-rosenGame');
        if (!found) {
          icon.remove();
          return;
        }
        if (!icon.length) {
          icon = $('<a class="lichessTools-rosenGame" target="_blank">')
            .attrSafe('data-icon', lt.icon.Trophy)
            .appendTo(e);
        }
        icon
          .attrSafe('href', found[0].url)
          .attrSafe('title', lt.translator.noarg('options.rosenTrophies') + ': ' + found.map((t) => t.def.text).join(', '));
      });
    };
    markGames = this.lichessTools.debounce(this.markGamesDirect, 100);

    // the door every Rosen trophy goes through: the chip names the kind, answers the newest game that
    // earned it and carries the number of copies being handed in, so ten copies of a kind stand as one
    // chip written "10 x" rather than ten chips
    cabinetTrophy = (id, kept, count) => {
      const lt = this.lichessTools;
      const trans = lt.translator;
      const cabinet = lt.tools.TrophyCabinetTool;
      const def = this.defById[id];
      if (!cabinet || !def || !(count > 0) || !kept?.gameId) return;
      cabinet.addTrophy({
        key: 'rosen:' + id,
        group: trans.noarg('options.rosenTrophies'),
        text: def.text,
        title: trans.format(trans.noarg('rosenTrophyTitle'), [def.text, def.desc]),
        linkUrl: this.gameUrl(kept.gameId, kept.color == 'black', kept.ply),
        onClick: (ev) => this.trophyClick(ev, id),
        count
      });
    };

    // a copy the scan has just found goes in the moment the game that earned it is read, so the chips
    // and the number beside the pill grow while the games are still being read. It goes onto the chip
    // of the kind's newest earning game, which the game loop just moved when this game is the newest,
    // and it counts itself into what the page has handed.
    handTrophy = (id, kept) => {
      if (!this.defById[id]) return;
      this.shown[id] = (this.shown[id] || 0) + 1;
      this.cabinetTrophy(id, kept, 1);
    };

    // what a visit left stored and this page has not shown yet, as one chip per kind carrying the
    // number of copies; the copies this scan found went in at the finding, so they are counted already
    showTrophies = (userId, entry) => {
      for (const def of this.trophies) {
        const kept = entry.trophies[def.id];
        if (!kept?.count) continue;
        const delta = kept.count - (this.shown[def.id] || 0);
        if (delta <= 0) continue;
        this.shown[def.id] = kept.count;
        this.cabinetTrophy(def.id, kept, delta);
      }
    };

    // the door one copy of a trophy goes through: the store keeps the count and the newest game that
    // earned the kind, and the cabinet gets a chip for it right away
    keepTrophy = (entry, id, ply, game, color) => {
      const kept = entry.trophies[id] || { count: 0 };
      kept.count++;
      // the cabinet links to the most recent game that earned the trophy
      if (!kept.at || game.createdAt > kept.at) {
        kept.at = game.createdAt;
        kept.gameId = game.id;
        kept.color = color;
        kept.ply = ply;
      }
      const opponent = game.players?.[color == 'white' ? 'black' : 'white']?.user?.name;
      kept.games = kept.games || [];
      kept.games.push([game.id, ply, game.createdAt, color == 'black' ? 1 : 0, opponent]);
      entry.trophies[id] = kept;
      this.handTrophy(id, kept);
    };

    // the second read the clock figures pay, only when the switch is on and only for the games that
    // could still earn one: their exact ids go to the export route in batches, and the PGN answers
    // with the time control and the seconds left after every ply
    clockPass = async (entry, candidates) => {
      const lt = this.lichessTools;
      for (let i = 0; i < candidates.length; i += this.clockBatch) {
        const chunk = candidates.slice(i, i + this.clockBatch);
        let rows;
        try {
          rows = await lt.api.game.getPgns(chunk.map((c) => c.game.id), {
            moves: false, tags: true, clocks: true, ndjson: true, pgnInJson: true
          });
        } catch (e) {
          lt.global.console.debug('Rosen trophies: could not read the clocks of', chunk.length, 'games', e);
          return;
        }
        const byId = new Map((rows || []).filter((row) => row?.id && row?.pgn)
          .map((row) => [String(row.id).toLowerCase(), row.pgn]));
        for (const { game, color } of chunk) {
          const pgn = byId.get(String(game.id).toLowerCase());
          if (!pgn) continue;
          for (const { id, ply } of this.clockAwards(pgn)) this.keepTrophy(entry, id, ply, game, color);
        }
        if (i + this.clockBatch < candidates.length) await lt.timeout(1000);
      }
    };

    // the games route the Api already wraps, so the query shape and the ndjson answer stay
    // in one place; its memo keeps the answer for two minutes
    fetchGames = async (userId, query) => {
      const lt = this.lichessTools;
      const params = {
        max: this.batchSize,
        moves: true,
        tags: false,
        clocks: false,
        evals: false,
        opening: false,
        finished: true,
        ...query
      };
      try {
        const games = await lt.api.game.getUserGamesJson(userId, params);
        // an empty answer is no games
        return Array.isArray(games) ? games : [];
      } catch (e) {
        // null when the request failed, so a failure is not taken for the end of the history
        return null;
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
      let entry = store[userId];
      // a store from before the games were kept only has the counts, and a game is read once: the
      // history has to be read again from the start for the lists to be whole
      if (!entry?.listed) {
        entry = { trophies: {}, games: 0, listed: true };
        this.shown = {};
        lt.tools.TrophyCabinetTool?.removeTrophyGroup(lt.translator.noarg('options.rosenTrophies'));
      }
      store[userId] = entry;
      scan.entry = entry;
      this.entry = entry;
      this.listEntry = entry;

      // one batch of games: what it found goes to the store and the cabinet straight away, and the
      // games that could still earn a clock figure pay their second read once the batch is in
      const process = async (games) => {
        const clockCandidates = [];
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
          for (const { id, ply } of earned) this.keepTrophy(entry, id, ply, game, color);
          // the clock figures need a second, pricier read, so only a checkmate this colour won is
          // kept as a candidate - and only when the switch is on
          if (this.clockTrophies && game.status == 'checkmate' && game.winner == color) {
            clockCandidates.push({ game, color });
          }
        }
        if (clockCandidates.length) await this.clockPass(entry, clockCandidates);
      };

      const save = () => {
        entry.scanned = Date.now();
        this.saveStore(store);
        this.showTrophies(userId, entry);
        this.updateScanUi();
        this.markGames();
      };

      if (entry.newest) {
        // games played since the last scan, oldest first so a stopped scan leaves no gap
        while (!scan.stop) {
          const games = await this.fetchGames(userId, { since: entry.newest + 1, sort: 'dateAsc' });
          if (!games) throw new Error('Could not fetch the newer games');
          await process(games);
          save();
          if (games.length < this.batchSize) break;
        }
      }
      // then back through the history; a short batch is its end
      while (!scan.stop && !entry.complete) {
        const query = entry.oldest ? { until: entry.oldest - 1 } : {};
        const games = await this.fetchGames(userId, query);
        if (!games) throw new Error('Could not fetch the older games');
        await process(games);
        if (games.length < this.batchSize) entry.complete = true;
        save();
      }
      // the game count a finished scan covers: the account can count games the games route leaves
      // out, so this is what tells whether there is anything new, rather than the games read
      if (!scan.stop && scan.total) {
        entry.total = scan.total;
        save();
      }
    };

    // how many games the scan can go through: the finished games of the account, which is what the
    // games route answers with once the ones still going are left out. The user group of the Api
    // wraps the single account route as getUserPublicData, and its count.all is that number; the
    // batch route it also wraps answers with the ratings only, so it has no count to ask for;
    // unknown when the read fails, and the progress line then says so
    getSearchableGames = async (userId) => {
      const lt = this.lichessTools;
      try {
        return (await lt.api.user.getUserPublicData(userId))?.count?.all;
      } catch (e) {
        lt.global.console.debug('Rosen trophies: could not get the game count', e);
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

    // the action starts a scan, and stops the one this tab is running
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
      this.updateScanUi();
      try {
        const ran = await this.withScanLock(async () => {
          scan.total = await this.getSearchableGames(userId);
          this.updateScanUi();
          await this.scanUser(userId, scan);
        });
        if (!ran) scan.message = 'rosenScanBusyText';
      } catch (e) {
        lt.global.console.warn('Rosen trophies: scan failed', e);
        scan.message = 'rosenScanErrorText';
      } finally {
        scan.running = false;
        this.updateScanUi();
      }
      if (scan.message) {
        // the message shows for a while, then the action offers a scan again
        lt.global.setTimeout(() => {
          if (this.scan != scan) return;
          scan.message = null;
          this.updateScanUi();
        }, 5000);
      }
    };

    // the number of games the profile writes on its games tab, so knowing it costs no request
    getProfileGameCount = () => {
      const digits = this.lichessTools.$('.angles .to-games').text()?.replace(/\D/g, '');
      return digits ? +digits : undefined;
    };

    // whether a scan would find games it has not read; when the page does not say, it might
    isScanDue = () => {
      const entry = this.entry;
      if (!entry?.listed || !entry.complete) return true;
      const count = this.getProfileGameCount();
      if (count === undefined) return true;
      // the page may be older than the scan, so only a higher count means new games
      return entry.total ? count > entry.total : count != entry.games;
    };

    // the action of the More dropdown keeps one label - the words of a dropdown name what a click
    // does, not which state the scan is in - and the tooltip is what says that
    updateScanAction = () => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      const scan = this.scan?.userId == this.userId ? this.scan : null;
      let title;
      if (scan?.running) title = trans.noarg('rosenScanStopTitle');
      else if (scan?.message) title = trans.noarg(scan.message);
      else if (this.entry?.games && !this.entry.listed) title = trans.noarg('rosenRescanTitle');
      else title = this.entry?.games
        ? trans.format(trans.noarg('rosenScanLastTitle'), [this.entry.games])
        : trans.noarg('rosenScanTitle');
      $('.lichessTools-rosenScan')
        .textSafe(trans.noarg('rosenScanText'))
        .attrSafe('title', title);
      $('.lichessTools-rosenScanIcon')
        .attrSafe('data-icon', scan?.running ? lt.icon.Cancel : lt.icon.Reload)
        .attrSafe('title', title)
        .attrSafe('aria-label', title)
        .toggleClassSafe('lichessTools-rosenScanDue', !!(scan?.running || scan?.message) || this.isScanDue());
    };

    // how far the scan got is written into the row of trophies, beside the pill the cabinet folds
    // that row into, and only while a scan runs: an idle row carries no line. The second number is
    // what the account can be searched through, not what has been read so far, so the two only
    // meet when the history is done
    updateScanProgress = () => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      const row = $('body .box__top > .trophies').eq(0);
      if (!row.length) return;
      const scan = this.scan?.userId == this.userId ? this.scan : null;
      const progress = row.find('.lichessTools-rosenProgress');
      if (!scan?.running) {
        progress.remove();
        return;
      }
      const done = scan.entry?.games || 0;
      const text = trans.format(trans.noarg('rosenScanProgressText'), [done, scan.total ?? '?']);
      if (progress.length) progress.textSafe(text);
      else $('<span class="lichessTools-rosenProgress">').appendTo(row).textSafe(text);
    };

    // the action and the trophies row say the same state, so one call keeps them in step
    updateScanUi = () => {
      this.updateScanAction();
      this.updateScanProgress();
    };

    // the scan is started from an icon in the row of trophies, beside their number, and from the
    // More dropdown of the profile's button rack, as one more of the utility links there. Both layouts keep the
    // window of that dropdown inside the profile's menu container: the desktop rack names its parts
    // with btn-rack classes, the mobile menu only shows a visible dropdown, so the window itself is
    // what both have in common and is what gets asked for
    renderScanAction = () => {
      const lt = this.lichessTools;
      const $ = lt.$;
      $('.lichessTools-rosenScan,.lichessTools-rosenScanIcon').remove();
      if (!this.userId) return;
      $('<button type="button" class="lichessTools-rosenScanIcon">')
        .on('click', (ev) => {
          ev.stopPropagation();
          this.scanClick(ev);
        })
        .appendTo($('body .box__top > .trophies').eq(0));
      this.updateScanUi();
      const windows = $('.menu-container .dropdown-window');
      if (!windows.length) {
        lt.global.console.debug('Rosen trophies: no More dropdown on the page to hold the action');
        return;
      }
      const more = windows.eq(0);
      const action = $('<a class="text lichessTools-rosenScan">')
        .attrSafe('href', '#rosenTrophies')
        .attrSafe('data-icon', lt.icon.Trophy)
        .appendTo(more);
      action.on('click', this.scanClick);
      this.updateScanUi();
    };

    // the trophies are your own: the profile page of the logged in user only
    getOwnProfileUserId = () => {
      const lt = this.lichessTools;
      const page = lt.location.getPersonPage();
      if (page?.route != 'profile') return;
      const me = lt.getUserId()?.toLowerCase();
      if (!me) {
        lt.global.console.debug(' ... Disabled (not logged in)');
        return;
      }
      if (page.userId != me) return;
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
      this.renderScanAction();

      // the icons go on every list of your own games, the search page included, and the page of a
      // single game names the trophies you earned in it
      const me = lt.getUserId()?.toLowerCase();
      const isOwnPage = !!value && !!me && (lt.location.getUrlUser() == me || !!this.getPageGameId());
      this.listEntry = isOwnPage ? (this.entry && userId ? this.entry : this.loadStore()[me]) : undefined;
      lt.pubsub.off('lichessTools.redraw', this.markGames);
      lt.pubsub.off('lichessTools.contentLoaded', this.markGames);
      lt.$('.lichessTools-rosenGame,.lichessTools-rosenMeta').remove();
      if (!isOwnPage) return;
      lt.pubsub.on('lichessTools.redraw', this.markGames);
      lt.pubsub.on('lichessTools.contentLoaded', this.markGames);
      this.markGames();
    }

  }
  LiChessTools.Tools.RosenTrophies = RosenTrophiesTool;
})();
