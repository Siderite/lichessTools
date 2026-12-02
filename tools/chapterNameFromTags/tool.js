(() => {
  class ChapterNameFromTagsTool extends LiChessTools.Tools.ToolBase {

    dependencies = ['DetectThirdParties', 'ChessOps', 'ExportPGN'];

    preferences = [
      {
        name: 'chapterNameFromTags',
        category: 'study',
        type: 'single',
        possibleValues: [false, true],
        defaultValue: true,
        advanced: true,
        needsLogin: true
      }
    ];

    intl = {
      'en-US': {
        'options.study': 'Study',
        'options.chapterNameFromTags': 'Change chapter name from PGN tags',
        'changeNameToText': ' "%s"',
        'changeNameToTitle': 'LiChess Tools - Easy change name'
      },
      'ro-RO': {
        'options.study': 'Studiu',
        'options.chapterNameFromTags': 'Schimb\u0103 numele capitolului din taguri PGN',
        'changeNameToText': ' "%s"',
        'changeNameToTitle': 'LiChess Tools - Schimb\u0103 numele cu u\u015furin\u0163\u0103'
      }
    }

    nameInputSelector = '#chapter-name';
    changeNameButtonClass = 'lichessTools-changeNameButton';

    getPgn = async (studyId, chapterId) => {
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      let pgn = null;
      try {
        pgn = await lt.api.study.getChapterPgn(studyId, chapterId);
      } catch(e) {
        lt.global.console.warn('Could not get Chapter PGN from API', studyId, chapterId, e);
        const study = lichess.analysis?.study;
        if (lt.exportPgn && study && study.data.id === studyId && study.data.chapter.id === chapterId) {
          pgn = await lt.exportPgn('');
        }
      }
      return pgn;
    };

    setupButtons = async (studyId, chapterId) => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const pgn = await this.getPgn(studyId, chapterId);
      if (!pgn) return;
      const co = await lt.chessops();
      if (!co) {
        lt.global.console.warn('Chessops could not be loaded!');
        return;
      }
      const nameInput = $(this.nameInputSelector);
      const target = nameInput.closest('.form-group');
      $('.'+this.changeNameButtonClass, target).remove();
      const chapterName = nameInput.val();
      const names = this.getTagNames(pgn).concat(this.getMoveNames(co, pgn));
      this.addNameButtons(names, chapterName, target);
    };

    getTagNames = (pgn) => {
      const lt = this.lichessTools;
      const names = [];
      const event = lt.getPgnTag(pgn, 'Event');
      const white = lt.getPgnTag(pgn, 'White');
      const black = lt.getPgnTag(pgn, 'Black');
      if (event?.trim()) {
        let text = event;
        const studyName = lt.lichess.analysis.study.data.name;
        if (studyName && text.startsWith(studyName + ':')) {
          text = text.slice(studyName.length + 1).trim();
        }
        names.push(text);
      }
      if (white?.trim() && black?.trim()) {
        const text = white + ' - ' + black;
        names.push(text);
      }
      return names;
    };

    getMoveNames = (co, pgn) => {
      const lt = this.lichessTools;
      const { parsePgn } = co.pgn;
      const { parseFen } = co.fen;
      const game = parsePgn(pgn)[0];
      const fenText = game.headers.get('FEN');
      let ply = 1;
      if (fenText) {
        const fen = parseFen(fenText).unwrap();
        ply = fen.fullmoves*2;
        if (fen.turn === 'white') ply--;
      }   
      const moveLabel = (plyNumber, ellipsis) => ' '+lt.getMoveNumber(plyNumber)+(ellipsis?'... ':'.');
      let node = game.moves;
      let line = '';
      while (node.children.length === 1 && ply < 13) {
        node = node.children[0];
        line += lt.getMoveColor(ply) === 'white' ? moveLabel(ply, false) : ' ';
        line += node.data.san;
        ply++;
      }
      const names = [line];
      if (node.children.length && ply < 13) {
        let child = node.children[0];
        if (lt.getMoveColor(ply) === 'white') line += moveLabel(ply, false);
        else line += line ? ' ' : moveLabel(ply, true);
        line += child.data.san;
        for (let i = 1; i < node.children.length && i < 10; i++) {
          child = node.children[i];
          const variation = ' ('+moveLabel(ply, lt.getMoveColor(ply) !== 'white')+child.data.san+')';
          if ((line+variation).length > 80) break;
          line += variation;
        }
      }
      names.push(line);
      return names;
    };

    addNameButtons = (names, chapterName, target) => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      for (const text of new Set(names)) {
        if (!text || text === chapterName) continue;
        const namesButton = $('<button type="button" class="button button-empty">')
          .addClass(this.changeNameButtonClass)
          .text(trans.pluralSame('changeNameToText', text))
          .attr('title', trans.noarg('changeNameToTitle'))
          .attr('data-icon', lt.icon.ArrowUpRight)
          .on('click', ev => {
            ev.preventDefault();
            $(this.nameInputSelector).val(text)[0].select();
          });
        target.append(namesButton);
      }
    };

    async start() {
      const lt = this.lichessTools;
      const value = lt.currentOptions.getValue('chapterNameFromTags');
      this.logOption('Chapter name from tags', value);
      if (!lt.getUserId()) {
        lt.global.console.debug(' ... Disabled (not logged in)');
        return;
      }
      const lichess = lt.lichess;
      const $ = lt.$;
      const study = lichess?.analysis?.study;
      if (!study) return;
      study.chapters.editForm.toggle = lt.unwrapFunction(study.chapters.editForm.toggle, 'chapterNameFromTags');
      if (!value) return;
      study.chapters.editForm.toggle = lt.wrapFunction(study.chapters.editForm.toggle, {
        id: 'chapterNameFromTags',
        after: ($this, result, data) => {
          const interval = lt.global.setInterval(() => {
            const input = $(this.nameInputSelector);
            if (!input.length) return;
            lt.global.clearInterval(interval);
            this.setupButtons(study.data.id, data.id);
          }, 100);
        }
      });
    }

  }
  LiChessTools.Tools.ChapterNameFromTags = ChapterNameFromTagsTool;
})();
