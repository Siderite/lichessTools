(() => {
  class ExplorerEvalTool extends LiChessTools.Tools.ToolBase {

    dependencies = ['EmitRedraw', 'ChessOps', 'Stockfish'];

    preferences = [
      {
        name: 'explorerEval',
        category: 'analysis',
        type: 'multiple',
        possibleValues: ['ceval', 'db', 'lichess', 'localEngine', 'stats', 'evalRows', 'highlightList', 'bardp', 'spoa', 'sharpness', 'brilliancy', 'hidden'],
        defaultValue: 'ceval,db,highlightList',
        advanced: true
      }
    ];

    intl = {
      'en-US': {
        'options.analysis': 'Analysis',
        'options.explorerEval': 'Show evaluation of explorer moves',
        'explorerEval.ceval': 'From computer eval',
        'explorerEval.stats': 'From winning stats',
        'explorerEval.db': 'From ChessDb',
        'explorerEval.lichess': 'From Lichess',
        'explorerEval.localEngine': 'Auto eval',
        'explorerEval.evalRows': 'Rows from eval',
        'explorerEval.highlightList': 'Highlight list moves',
        'explorerEval.bardp': 'Bar precision',
        'explorerEval.spoa': 'Stronger Player Outcome Average',
        'explorerEval.sharpness': 'Sharpness column',
        'explorerEval.brilliancy': 'Brilliancy column',
        'explorerEval.hidden': 'Hidden',
        'fromCevalTitle': 'LiChess Tools - from computer eval, depth %s',
        'fromStatsTitle': 'LiChess Tools - from winning stats',
        'fromChessDbTitle': 'LiChess Tools - from ChessDb',
        'fromLichessTitle': 'LiChess Tools - from Lichess, depth %s',
        'fromEngineTitle': 'LiChess Tools - from LiChess Tools engine, depth %s',
        'evaluationTitle': 'LiChess Tools - move evaluation',
        'evalWarning': 'LiChess Tools - pay attention',
        'sharpnessText': '%s',
        'sharpnessTitle': 'Sharpness: %s',
        'sharpnessHeaderTitle': 'LiChess Tools - Move sharpness',
        'brilliancyText': '%s',
        'brilliancyTitle': 'Brilliancy: %s',
        'brilliancyHeaderTitle': 'LiChess Tools - Move brilliancy',
        'winMarginTitle': 'Win margin: %s%',
        'spoaTitle': 'LiChess Tools - Stronger Player Outcome Average'
      },
      'ro-RO': {
        'options.analysis': 'Analiz\u0103',
        'options.explorerEval': 'Arat\u0103 evaluarea mut\u0103rilor \u00een Explorator',
        'explorerEval.ceval': 'Din evaluare computer',
        'explorerEval.stats': 'Din statistici',
        'explorerEval.db': 'De la ChessDb',
        'explorerEval.lichess': 'De la Lichess',
        'explorerEval.localEngine': 'Auto evaluare',
        'explorerEval.bardp': 'Precizie bar\u0103',
        'explorerEval.spoa': 'Media Rezultatelor Juc\u0103torilor mai Buni',
        'explorerEval.sharpness': 'Coloan\u0103 periculozitate',
        'explorerEval.brilliancy': 'Coloan\u0103 str\u0103lucire',
        'explorerEval.evalRows': 'R\u00e2nduri din evaluare',
        'explorerEval.highlightList': 'Eviden\u0163iaz\u0103 mut\u0103ri din list\u0103',
        'explorerEval.hidden': 'Ascunde',
        'fromCevalTitle': 'LiChess Tools - din evaluare computer, ad\u00e2ncime %s',
        'fromStatsTitle': 'LiChess Tools - din statistici',
        'fromChessDbTitle': 'LiChess Tools - de la ChessDb',
        'fromLichessTitle': 'LiChess Tools - de la Lichess, ad\u00e2ncime %s',
        'fromEngineTitle': 'LiChess Tools - de la motor LiChess Tools, ad\u00e2ncime %s',
        'evaluationTitle': 'LiChess Tools - evaluare mutare',
        'evalWarning': 'LiChess Tools - aten\u0163ie',
        'sharpnessText': '%s',
        'sharpnessTitle': 'Periculozitate: %s',
        'sharpnessHeaderTitle': 'LiChess Tools - Periculozitatea mut\u0103rii',
        'brilliancyText': '%s',
        'brilliancyTitle': 'Str\u0103lucire: %s',
        'brilliancyHeaderTitle': 'LiChess Tools - Str\u0103lucirea mut\u0103rii',
        'winMarginTitle': 'Marj\u0103 victorie: %s%',
        'spoaTitle': 'LiChess Tools - Media Rezultatelor Juc\u0103torilor mai Buni'
      }
    }

    prepareEvaluations() {
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      $('section.explorer-box table.moves.lichessTools-evalTable').remove();
      let container = $('section.explorer-box table.moves');
      if (!container.length) return;
      if (lt.isGamePlaying()) return;
      if (!$('th.lichessTools-explorerEval', container).length) {
        $('<th>')
          .addClass('lichessTools-explorerEval')
          .text(lt.icon.BarChart)
          .attr('title', trans.noarg('evaluationTitle'))
          .insertAfter($('th:nth-child(1)', container));
      }
      $('tr[data-uci],tr.sum', container).each((i, e) => {
        if (!$('td.lichessTools-explorerEval', e).length) {
          $('<td>')
            .addClass('lichessTools-explorerEval')
            .insertAfter($('td:nth-child(1)', e));
        }
      });
    }

    async showEvaluations(result) {
      const moves = result?.moves;
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const $ = lt.$;
      const trans = lt.translator;
      const analysis = lichess?.analysis;
      const orientation = analysis.getOrientation() == 'black' ? -1 : 1;
      $('section.explorer-box table.moves.lichessTools-evalTable').remove();
      if (lt.isGamePlaying()) return;

      const isError = analysis.explorer.failing();
      let container = $('section.explorer-box table.moves');
      const tablebase = $('section.explorer-box table.tablebase');
      if (!container.length) {
        if (this.options.evalRows && moves?.length && !isError) {
          const dataElem = $('section.explorer-box div.data');
          $('div.message', dataElem).remove();
          container = $('<table class="moves lichessTools-evalTable">')
            .append(
              $('<tbody>')
                .attr('data-fen', analysis.node.fen)
                .on("mouseover", ev => {
                  const uci = $(ev.target).parents("tr").attr("data-uci");
                  analysis.explorer.setHovering($(ev.currentTarget).attr("data-fen"), uci);
                })
                .on("mouseout", ev => {
                  analysis.explorer.setHovering($(ev.currentTarget).attr("data-fen"), null);
                })
                .on("click", ev => {
                  const uci = $(ev.target).parents("tr").attr("data-uci");
                  analysis.explorerMove(uci);
                })
            );
            const puzzles = $('section.explorer-box table.lichessTools-puzzles');
            if (puzzles.length) {
              container.insertBefore(puzzles);
            } else {
              container.appendTo(dataElem);
            }
          dataElem.toggleClassSafe('empty',false);
        } else {
          return;
        }
      }
      if (!$('th.lichessTools-explorerEval', container).length) {
        $('<th>')
          .addClass('lichessTools-explorerEval')
          .text(lt.icon.NorthEastArrowWithHook)
          .attr('title', trans.noarg('evaluationTitle'))
          .insertAfter($('th:nth-child(1)', container));
      }
      $('tr:has(.lichessTools-evalRow)', container).remove();
      const co = await lt.chessops();
      if (co && this.options.evalRows && moves?.length) {
        const newRows = moves.filter(m => !$('tr[data-uci="' + m.uci + '"]', container).length);
        const ch = LiChessTools.MoveGen.positionFromFen(analysis.node.fen, co);
        const sumElem = $('tr.sum', container);
        for (const newRow of newRows) {
          let uci = newRow.uci;
          if (!uci) continue;
          const move = co.parseUci(uci);
          const san = co.san.makeSan(ch, move);
          //castling can be identified by multiple ucis (i.e. e1g1, e1h1)
          let existingCell = container.find('td').filter((i, e) => $(e).text() == san);
          if (!existingCell.length) {
            existingCell = tablebase.find('td').filter((i, e) => $(e).text() == san);
          }
          if (existingCell.length) {
            const fixedUci = existingCell.closest('tr[data-uci]').attr('data-uci');
            if (fixedUci) {
              newRow.uci2 = fixedUci;
            }
            continue;
          }
          const newTr = $('<tr>')
            .attr('data-uci', uci)
            .append($('<td>').text(san))
            .append($('<td colspan="100" class="lichessTools-evalRow">'));
          if (sumElem.length) {
            newTr.insertBefore(sumElem);
          } else {
            newTr.appendTo($('tbody', container));
          }
        }
      }
      const decimals = lt.currentOptions.getValue('cevalDecimals') ? 2 : 1;
      const listUcis = analysis.visibleChildren(analysis.node).map(c=>c.uci);
      $('tr[data-uci],tr.sum', container).each((i, e) => {
        if (!$('td.lichessTools-explorerEval', e).length) {
          $('<td>')
            .addClass('lichessTools-explorerEval')
            .insertAfter($('td:nth-child(1)', e));
        }
        const uci = $(e).attr('data-uci');
        if (uci && this.options.highlightList) {
          const inList = !!listUcis.find(u => u == uci);
          $(e).toggleClassSafe('lichessTools-explorerEval-inList',inList);
        }
        let move = moves?.find(m => m.uci == uci || (m.uci2 && m.uci2 == uci));
        let explorerItem = uci
          ? (analysis.explorer.current()?.moves || []).find(i => i.uci == uci)
          : analysis.explorer.current();
        if (!explorerItem) {
          if (this.options.evalRows && moves?.length) {
            explorerItem = {};
          } else {
            return;
          }
        }

        const total = explorerItem.white + explorerItem.draws + explorerItem.black;
        let cp;
        let isInfinite;
        let sharpness;
        if (!Number.isNaN(total)) {
          const wr = (explorerItem.white + explorerItem.draws / 2) / total;
          cp = -Math.log(1 / wr - 1) * 330
          isInfinite = !Number.isFinite(cp);
          if (isInfinite) {
            cp = Math.sign(cp) * 10000;
          }

          const q = 1000 / total;
          const [w, d, l] = [explorerItem.white * q, Math.max(explorerItem.draws, 1) * q, explorerItem.black * q];
          sharpness = LiChessTools.ChessMetrics.wdlToSharpness(w, d, l);

          const winMargin = Math.round(10000*(explorerItem.white-explorerItem.black)/total)/100;
          const wilson = (x,n)=>{
            const z = 1.96;
            return {
                     center: (x+z*z/2)/(n+z*z),
                     halfWidth: z/(n+z*z)*Math.sqrt(x*(n-x)/n+z*z/4)
                   };
          };
          const whiteWilly = wilson(explorerItem.white,total);
          const blackWilly = wilson(explorerItem.black,total);
          const willy = {
            center: whiteWilly.center-blackWilly.center,
            halfWidth: whiteWilly.halfWidth+blackWilly.halfWidth
          };
          const winMarginInterval = (willy.halfWidth<0.02 
            ? [willy.center]
            : [willy.center-willy.halfWidth,willy.center+willy.halfWidth])
                .map(x=>(100*x).toFixed(0))
                .join('/');

          const tdBar = $('td:has(div.bar)', e);
          if (tdBar.length) {
            let arr = (tdBar.attr('title')||'').split(' / ');
            if (sharpness && Number.isFinite(sharpness) && !this.options.sharpness) {
              const sharpnessTitle = trans.pluralSame('sharpnessTitle', sharpness);
              arr[1] = sharpnessTitle;
            }
            if (Number.isFinite(winMargin)) {
              const winMarginTitle = trans.pluralSame('winMarginTitle', winMarginInterval);
              arr[2] = winMarginTitle;
            }
            const tdTitle = arr.join(' / ');
            if (tdTitle) {
              tdBar.attrSafe('title', tdTitle);
            }
            if (this.options.bardp) {
              [
                ['white',w],
                ['draws',d],
                ['black',l]
              ].forEach(a=>{
                const el = tdBar.find('.'+a[0]);
                // using text breaks Explorer tabs (Lichess keeps reference to the text node)
                if (el.text()) el.replaceText(Math.round(a[1])/10+'%');
              });
            }
          }
        }

        let text = '';
        let rank = -1;
        let title = null;
        if (move) {
          text = move.mate ? ('M' + move.mate) : (move.cp / 100).toFixed(decimals);
          rank = move.rank;
          switch (rank) {
            case null: title = trans.pluralSame('fromCevalTitle', move.depth); break;
            case 0:
            case 1:
            case 2:
            case 3:
              title = trans.noarg('fromChessDbTitle');
              break;
            case 5: title = trans.pluralSame('fromLichessTitle', move.depth); break;
            case this.engineRank: title = trans.pluralSame('fromEngineTitle', move.depth); break;
          }

          if (explorerItem.cp != move.cp || explorerItem.mate != move.mate) {
            explorerItem.cp = move.cp;
            explorerItem.mate = move.mate;
            this.showBrilliancyDebounced();
          }

          if (total >= 100) {
            const moveCp = LiChessTools.ChessMetrics.getCentipawnOnlyValue(move);
            const sim = Math.round(Math.abs(moveCp - cp) / (Math.abs(moveCp) + Math.abs(cp)) * 100);
            if (sim >= 20) {
              explorerItem.diff = Math.abs(moveCp - cp);
              explorerItem.signVal = orientation * (Math.abs(moveCp) > Math.abs(cp)
                ? moveCp
                : cp);
            }
          }
        } else if (this.options.stats) {
          if (!isInfinite && total >= 100) {
            title = trans.noarg('fromStatsTitle');
            text = (cp / 100).toFixed(decimals);
          }
          if (explorerItem.cp != cp || !explorerItem.mate) {
            explorerItem.cp = cp;
            explorerItem.mate = undefined;
            this.showBrilliancyDebounced();
          }
        }

        $('td.lichessTools-explorerEval', e)
          .text(text)
          .attr('title', title)
          .toggleClassSafe('lichessTools-stat', rank === -1)
          .toggleClassSafe('lichessTools-bad', rank === 0)
          .toggleClassSafe('lichessTools-good', rank === 1)
          .toggleClassSafe('lichessTools-best', rank === 2)
          .toggleClassSafe('lichessTools-cloud', rank === 5)
          .toggleClassSafe('lichessTools-engine', rank === this.engineRank);
        $('td.lichessTools-evalRow', e)
          .text(title);
        $(e)
          .toggleClassSafe('lichessTools-warning-red', false)
          .toggleClassSafe('lichessTools-warning-green', false)
          .toggleClassSafe('lichessTools-warning-blue', false)
          .removeAttrSafe('title');
        if (explorerItem.diff > 200) {
          $(e)
            .toggleClassSafe(explorerItem.signVal < 0 ? 'lichessTools-warning-red' : 'lichessTools-warning-green', true)
            .attr('title', trans.noarg('evalWarning'));
        } else
        if (sharpness >= 100) {
          $(e)
            .toggleClassSafe('lichessTools-warning-blue', true)
            .attr('title', trans.noarg('evalWarning'));
        }
      });
      this.showSPOA();
    }

    showSPOA = ()=>{
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const $ = lt.$;
      const trans = lt.translator;
      $('section.explorer-box span.spoa').empty();
      if (!this.options.spoa) return;
      const current = lichess.analysis?.explorer?.current();
      if (!current) return;

      const getSpoa = (games) => {
        let result = 0;
        if (!games?.length) return result;
        for (const game of games) {
          const key = game.black?.rating > game.white?.rating ? 'black' : 'white';
          if (!game.winner) {
            result += 0.5;
          } else {
            if (game.winner == key) result += 1;
          }
        }
        return Math.round(100*result/games.length)+'%';
      };

      const populateSpoa = (spoa, el) => {
        if (!el.length) return;
        if (el.find('div.lichessTools-spoa').length) {
          el.find('span.spoa').textSafe(spoa);
        } else {
          const text = el.text();
          el.empty()
            .append($('<div class="lichessTools-spoa">')
                      .append($('<span>').text(text))
                      .append($('<span class="spoa">')
                                .attr('title',trans.noarg('spoaTitle'))
                                .text(spoa))
            );
        }
      };

      const tables = $('section.explorer-box .data table.games').get();

      if (current.topGames?.length) {
        const spoa = getSpoa(current.topGames);
        const el = $(tables.at(0)).find('thead th.title');
        populateSpoa(spoa, el);
      }

      if (current.recentGames?.length) {
        const spoa = getSpoa(current.recentGames);
        const el = $(tables.at(-1)).find('thead th.title');
        populateSpoa(spoa, el);
      }
    };

    cache404 = {};
    setCached404 = (path) => path ? this._setCached404(path, this.cache404) : false;
    getCached404 = (path) => path ? this._getCached404(path, this.cache404) : false;
    _setCached404 = (path, node) => {
      if (node === true) return;
      const key = path?.slice(0, 2);
      if (key) {
        let newNode = node[key];
        if (!newNode) {
          if (path == key) {
            node[key] = true;
            return;
          }
          newNode = {};
          node[key] = newNode;
        }
        this._setCached404(path?.slice(2), newNode);
      }
    };
    _getCached404 = (path, node) => {
      const key = path?.slice(0, 2);
      if (!key) {
        return false;
      }
      const newNode = node[key];
      if (newNode === true) return true;
      if (!newNode) {
        return false;
      }
      return this._getCached404(path?.slice(2), newNode);
    };

    cache = {};
    doEvaluation = async () => {
      this.prepareEvaluations();
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const $ = lt.$;
      const analysis = lichess?.analysis;
      this.stopEngineIfPositionMoved();
      this.stopEngineIfRunUnneeded();
      if (!analysis.explorer?.enabled() || analysis.explorer?.loading()) {
        this.stopEngineIfExplorerClosed();
        return;
      }
      if (lt.isGamePlaying()) return;
      const explorerMoves = analysis.explorer?.current()?.moves;
      if (!this.options.evalRows) {
        if (!explorerMoves?.length) return;
        if (!lt.inViewport($('section.explorer-box table.moves'))) {
          this.doEvaluationDebounced();
          return;
        }
      } else {
        if (!lt.inViewport($('section.explorer-box'))) {
          this.doEvaluationDebounced();
          return;
        }
      }
      $('table.moves tr.sum td.lichessTools-explorerEval').remove();
      const fen = analysis.node.fen;
      const path = analysis.path;
      const whosMove = lt.getTurnSign(lt.getTurnFromNode(analysis.node));
      let result = this.cache[fen] || { moves: [] };
      if (this.getCached404(path) && !result.engineTried) {
        result = { moves: [] };
      }
      let newMoves = [];
      if ((this.options.db || this.options.lichess) && !lt.net.slowMode && (!this.options.ceval || !analysis.cevalEnabled())) {
        if (this.options.db && !result.dbLoaded) {
          const obj = await lt.api.evaluation.getChessDb(fen);
          const moves = obj?.moves?.map(m => {
            return {
              depth: 50, //assumed
              uci: m.uci,
              cp: m.winrate ? whosMove * m.score : null,
              mate: m.winrate ? null : whosMove * Math.sign(m.score) * (30000 - Math.abs(m.score)),
              rank: m.rank
            };
          });
          if (moves?.length) {
            newMoves.push(...moves);
          }
          result.dbLoaded = true;
        }
        if (this.options.lichess && !result.lichessLoaded) {
          let obj = await lt.api.evaluation.getLichess(fen, 5, path||'-=');
          if (obj) {
            const moves = obj?.pvs?.map(m => {
              return {
                depth: obj.depth,
                uci: m.moves?.split(' ')[0],
                cp: m.cp,
                mate: m.mate,
                rank: 5
              };
            });
            if (moves?.length) {
              newMoves.push(...moves);
            }
            if (newMoves?.length && !lt.net.slowMode) {
              obj = await lt.api.evaluation.getLichess(fen, 10, path||'-=');
              if (obj) {
                obj.pvs?.forEach(m => {
                  const uci = m.moves?.split(' ')[0];
                  if (newMoves.find(nm => nm.uci == uci)) return;
                  newMoves.push({
                    depth: obj.depth,
                    uci: uci,
                    cp: m.cp,
                    mate: m.mate,
                    rank: 5
                  });
                });
              }
            }
            result.lichessLoaded = true;
          }
        }
        if (!newMoves?.length) {
          this.setCached404(path);
        }
        if (fen!=analysis.node.fen) {
          this.doEvaluation();
          return;
        }
        if (newMoves?.length) {
          newMoves.forEach(nm => {
            const uci = nm.moves?.at(0);
            const existingMove = result.moves.find(m => m.uci == uci);
            if (existingMove) {
              if (nm.depth > existingMove.depth) {
                existingMove.depth = nm.depth;
                existingMove.cp = nm.cp;
                existingMove.mate = nm.mate;
                this.showBrilliancyDebounced();
              }
            } else {
              result.moves.push(nm);
            }
          });
        }
      }
      result = result || { moves: [] };
      const ceval = analysis.ceval?.curEval || analysis.ceval?.lastStarted?.steps?.at(-1)?.ceval || analysis.node.ceval;
      const pvs = this.options.ceval && ceval?.fen == analysis.node.fen
        ? ceval?.pvs
        : null;
      if (pvs?.length) {
        pvs.forEach(p => {
          const uci = p.moves?.at(0);
          const existingMove = result.moves.find(m => m.uci == uci);
          if (existingMove) {
            if (ceval.depth > existingMove.depth) {
              existingMove.depth = ceval.depth;
              existingMove.cp = p.cp;
              existingMove.mate = p.mate;
              existingMove.rank = null;
              this.showBrilliancyDebounced();
            }
          } else {
            result.moves.push({
              depth: ceval.depth,
              uci: uci,
              cp: p.cp,
              mate: p.mate,
              rank: null
            });
          }
        });
      }
      if (this.options.localEngine) {
        this.fillMissingWithEngine(fen, result);
      }
      if (result.moves?.length) {
        this.cache[fen] = result;
        if (result.moves.find(m => m.depth > 15 && m.rank != this.engineRank)) {
          lt.arrayRemoveAll(result.moves, m => m.depth < 12 && m.rank != this.engineRank);
        }
      }
      lt.requestAF(()=>{
        if (analysis?.node?.fen != fen) return;
        this.showEvaluations(result);
      },'explorerEval_showEvaluations');
    };
    doEvaluationDebounced = this.lichessTools.debounce(this.doEvaluation, 100);

    engineRank = 6;
    engineDepth = 16;
    engineProgressMs = 100;
    enginePaintMs = 500;
    engineActive = null;
    engineOptions = null;

    engineNeedsDeeperValue = (entry, depth) => {
      if (entry.rank == -1) return true;
      return (entry.rank == null || entry.rank == this.engineRank) && (entry.depth || 0) < depth;
    };

    engineMissingMoves = (fen, result) => {
      const lt = this.lichessTools;
      const analysis = lt.lichess?.analysis;
      if (this.options && !this.options.localEngine) return [];
      if (!analysis?.explorer?.enabled()) return [];
      const explorerMoves = analysis?.explorer?.current()?.moves;
      if (!explorerMoves?.length) return [];
      const targetDepth = +(lt.currentOptions.getValue('customEngineLevel')) || this.engineDepth;
      const missing = [];
      const missingSet = new Set();
      const tried = result.engineTried || [];
      const triedSet = new Set(tried);
      for (const explorerMove of explorerMoves) {
        const uci = explorerMove?.uci;
        if (!uci || missingSet.has(uci)) continue;
        const current = result.moves.find(m => m.uci == uci);
        if (current && !this.engineNeedsDeeperValue(current, targetDepth)) continue;
        const shallowEngineValue = current && current.rank == this.engineRank && (current.depth || 0) < targetDepth;
        if (triedSet.has(uci) && !shallowEngineValue) continue;
        missing.push(uci);
        missingSet.add(uci);
      }
      return missing;
    };

    cancelEngineRun = () => {
      if (!this.engineOptions) return;
      this.engineOptions.cancelRequested = true;
    };

    stopEngineIfExplorerClosed = () => {
      if (!this.engineOptions) return;
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const analysis = lichess?.analysis;
      if (analysis?.explorer?.enabled()) return;
      this.cancelEngineRun();
    };

    stopEngineIfPositionMoved = () => {
      if (!this.engineOptions) return;
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const analysis = lichess?.analysis;
      if (this.engineActive == analysis?.node?.fen) return;
      this.cancelEngineRun();
      this.doEvaluationDebounced();
    };

    stopEngineIfRunUnneeded = () => {
      if (!this.engineOptions) return;
      const fen = this.engineActive;
      if (!fen) return;
      const result = this.cache?.[fen];
      if (!result) return;
      if (this.engineMissingMoves(fen, result).length) return;
      this.cancelEngineRun();
    };

    paintEngineValues = (result, fen) => {
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const analysis = lichess?.analysis;
      if (analysis?.node?.fen != fen) return;
      lt.requestAF(() => {
        this.showEvaluations(result);
      }, 'explorerEval_showEvaluations_engine');
    };
    enginePaintDebounced = this.lichessTools.debounce(this.paintEngineValues, this.enginePaintMs);

    fillMissingWithEngine = async (fen, result) => {
      const lt = this.lichessTools;
      const analysis = lt.lichess?.analysis;
      if (this.engineActive) {
        if (this.engineActive !== fen) {
          this.cancelEngineRun();
          this.doEvaluationDebounced();
          return { retry: true, updated: false };
        }
        return { retry: false, updated: false };
      }
      const targetDepth = +(lt.currentOptions.getValue('customEngineLevel')) || this.engineDepth;
      const missing = this.engineMissingMoves(fen, result);
      if (!missing.length) {
        this.cancelEngineRun();
        return { retry: false, updated: false };
      }
      const tried = result.engineTried || [];
      const sf = lt.stockfish;
      if (!sf) return { retry: false, updated: false };
      const moves = missing;
      const searchedSet = new Set(moves);
      let updated = false;
      const whiteSign = lt.getTurnSign(lt.getTurnFromFen(fen));
      const mergeEngineLines = (lines) => {
        let merged = false;
        for (const i of lines || []) {
          const uci = i?.pv?.[0];
          if (!uci || !searchedSet.has(uci)) continue;
          const cp = i.cp?.length ? whiteSign * +i.cp[0] : null;
          const mate = i.mate?.length && i.mate[0] != '0' ? whiteSign * +i.mate[0] : null;
          if (cp === null && mate === null) continue;
          const depth = i.depth?.length ? +i.depth[0] : targetDepth;
          const existing = result.moves.find(m => m.uci == uci);
          if (existing) {
            const deeper = depth >= (existing.depth || 0);
            const replaceable = existing.rank == -1 || (existing.rank == null || existing.rank == this.engineRank) && deeper;
            if (!replaceable) continue;
            existing.depth = depth;
            existing.cp = cp;
            existing.mate = mate;
            existing.rank = this.engineRank;
            this.showBrilliancyDebounced();
          } else {
            result.moves.push({
              depth: depth,
              uci: uci,
              cp: cp,
              mate: mate,
              rank: this.engineRank
            });
          }
          merged = true;
        }
        if (!merged) return false;
        updated = true;
        this.cache[fen] = result;
        return true;
      };
      const options = {
        pv: moves.length,
        depth: targetDepth,
        moves: moves,
        cancelRequested: false,
        progressMs: this.engineProgressMs,
        onProgress: (lines) => {
          if (!analysis?.explorer?.enabled()) {
            this.cancelEngineRun();
            return;
          }
          if (analysis?.node?.fen != fen) {
            this.cancelEngineRun();
            return;
          }
          if (!lines?.length) return;
          try {
            if (mergeEngineLines(lines)) this.enginePaintDebounced(result, fen);
          } catch (ex) {}
        }
      };
      this.engineOptions = options;
      this.engineActive = fen;
      let info;
      let engineGuard = true;
      const stopIfRunStale = async () => {
        while (engineGuard) {
          await lt.timeout(500);
          if (!engineGuard) return;
          if (!analysis?.explorer?.enabled()) {
            this.cancelEngineRun();
            return;
          }
          if (analysis?.node?.fen != fen) {
            this.cancelEngineRun();
            return;
          }
          if (!this.engineMissingMoves(fen, result).length) {
            this.cancelEngineRun();
            return;
          }
        }
      };
      const guardTask = stopIfRunStale();
      try {
        info = await sf.evaluate(fen, options);
      } catch (ex) {
        info = null;
      } finally {
        engineGuard = false;
        this.engineActive = null;
        this.engineOptions = null;
      }
      await guardTask;
      if (options.cancelRequested) return { retry: false, updated: updated };
      if (analysis?.node?.fen != fen) return { retry: false, updated: updated };
      if (!analysis?.explorer?.enabled()) return { retry: false, updated: updated };
      result.engineTried = [...tried, ...moves];
      mergeEngineLines(info);
      if (updated) this.paintEngineValues(result, fen);
      return { retry: false, updated: updated };
    };

    rebind = () => {
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const analysis = lichess?.analysis;
      if (!analysis) return;
      const explorer = analysis.explorer;
      this.stopEngineIfExplorerClosed();
      this.stopEngineIfPositionMoved();
      this.stopEngineIfRunUnneeded();
      if (!this.options.isSet) {
        explorer.setNode = lt.unwrapFunction(explorer.setNode, 'explorerEval');
        explorer.config.toggleOpen = lt.unwrapFunction(explorer.config.toggleOpen, 'explorerEval');
      } else {
        if (!lt.isWrappedFunction(explorer.setNode, 'explorerEval')) {
          explorer.setNode = lt.wrapFunction(explorer.setNode, {
            id: 'explorerEval',
            after: async ($this, result, ...args) => {
              this.stopEngineIfPositionMoved();
              if (!explorer.lastStream) return;
              await explorer.lastStream.promise;
              this.doEvaluationDebounced();
            }
          });
        }
        if (!lt.isWrappedFunction(explorer.config.toggleOpen, 'explorerEval')) {
          explorer.config.toggleOpen = lt.wrapFunction(explorer.config.toggleOpen, {
            id: 'explorerEval',
            after: ($this, result, ...args) => {
              this.stopEngineIfExplorerClosed();
            }
          });
        }
        this.doEvaluationDebounced();
      }
      if (!this.options.ceval) {
        analysis.onNewCeval = lt.unwrapFunction(analysis.onNewCeval, 'explorerEval');
      } else {
        if (!lt.isWrappedFunction(analysis.onNewCeval, 'explorerEval')) {
          analysis.onNewCeval = lt.wrapFunction(analysis.onNewCeval, {
            id: 'explorerEval',
            after: async ($this, result, ...args) => {
              this.doEvaluationDebounced();
            }
          });
        }
      }
    };

    showSharpness = async () => {
      if (!this.options.sharpness) return;
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const $ = lt.$;
      const analysis = lichess?.analysis;
      if (!analysis.explorer?.enabled()) return;
      if (lt.isGamePlaying()) return;
      const explorerMoves = analysis.explorer?.current()?.moves;
      if (!explorerMoves?.length) return;
      const trans = lt.translator;
      const container = $('section.explorer-box table.moves');
      if (!container.length) return;
      if (lt.isGamePlaying()) return;
      if (!$('th.lichessTools-showSharpness', container).length) {
        $('<th>')
          .addClass('lichessTools-showSharpness')
          .text(lt.icon.WhiteFourPointedStar)
          .attr('title', trans.noarg('sharpnessHeaderTitle'))
          .appendTo($('thead tr', container));
      }
      let max = null;
      let min = null;
      $('tr[data-uci]', container).each((i, e) => {
        if ($('td:has(div.bar)', e).toggleClassSafe('lichessTools-bar',true).length) {
          if (!$('td.lichessTools-showSharpness', e).length) {
            $('<td>')
              .addClass('lichessTools-showSharpness')
              .appendTo(e);
          }
        }
        const uci = $(e).attr('data-uci');
        const explorerItem = (analysis.explorer.current()?.moves || []).find(i => i.uci == uci);
        let text = '';
        let title = undefined;
        if (!explorerItem) return;

        const total = explorerItem.white + explorerItem.draws + explorerItem.black;
        if (!Number.isNaN(total)) {
          const q = 1000 / total;
          const [w, d, l] = [explorerItem.white * q, Math.max(explorerItem.draws, 1) * q, explorerItem.black * q];
          const sharpness = LiChessTools.ChessMetrics.wdlToSharpness(w, d, l);
          if (sharpness && Number.isFinite(sharpness)) {
            const sharpnessText = trans.pluralSame('sharpnessText', sharpness);
            const sharpnessTitle = trans.pluralSame('sharpnessTitle', sharpness);

            const elem = $('td.lichessTools-showSharpness', e)
              .text(sharpnessText)
              .attr('title', sharpnessTitle);
            if (!max || sharpness>max.sharpness) {
              max = { sharpness: sharpness, elem: elem };
            }
            if (!min || sharpness<min.sharpness) {
              min = { sharpness: sharpness, elem: elem };
            }
          }
        }
      });
      if (max) {
        container.find('.lichessTools-maxSharpness').removeClass('lichessTools-maxSharpness');
        $(max.elem).addClass('lichessTools-maxSharpness');
      }
      if (min) {
        container.find('.lichessTools-minSharpness').removeClass('lichessTools-minSharpness');
        $(min.elem).addClass('lichessTools-minSharpness');
      }
    };
    showSharpnessDebounced = this.lichessTools.debounce(this.showSharpness, 100);

    brilliancyCache = new LiChessTools.MaxSizedMap(500);
    brilliancyBudget = 50;

    wdlToEval = (item) => {
      if (!item) return null;
      const white = item.white || 0, draws = item.draws || 0, black = item.black || 0;
      const total = white + draws + black;
      if (total < 10) return null;
      const wr = (white + draws / 2) / total;
      const cp = Math.max(-1000, Math.min(1000, Math.round(-Math.log(1 / wr - 1) * 330)));
      return { cp };
    };

    // The number the evaluation column shows for the row; the Explorer counts only cover a row with no such value.
    shownEval = (item) => {
      if (!item) return null;
      const number = (v) => typeof v === 'number' && Number.isFinite(v);
      if (number(item.mate)) return { mate: item.mate };
      if (number(item.cp)) return { cp: item.cp };
      return null;
    };
    rowEval = (item) => {
      const shown = this.shownEval(item);
      if (shown) return { eval: shown, fromStats: false };
      return { eval: this.wdlToEval(item), fromStats: !!item };
    };

    brilliancyKey = (fen, san, evalBefore, evalAfter) => fen + ' ' + san + ' ' + (evalBefore.cp ?? evalBefore.mate) + '/' + (evalAfter.cp ?? evalAfter.mate);

    computeBrilliancy = (fen, san, evalBefore, evalAfter, co) => {
      const lt = this.lichessTools;
      const key = this.brilliancyKey(fen, san, evalBefore, evalAfter);
      const cached = this.brilliancyCache.get(key);
      if (cached) return cached;
      let result = { score: null };
      try {
        const analyser = new LiChessTools.BrilliantMoveAnalyzer({ fen, san, evalBefore, evalAfter }, { co });
        const res = analyser.computeUberBrilliance();
        result = {
          score: res.score,
          isBrilliant: !!res.isBrilliant,
          types: Object.keys(res.byType)
            .map((name) => ({ label: analyser.types?.[name]?.label ?? name, fit: res.byType[name]?.fit ?? 0 }))
            .filter((category) => category.fit > 0)
            .sort((x, y) => y.fit - x.fit),
        };
      } catch (err) {
        lt.global.console.warn('explorerEval brilliancy', err);
      }
      this.brilliancyCache.set(key, result);
      return result;
    };

    setBrilliancy = (elem, result, trans, fromStats) => {
      if (result?.score == null || result.score <= 0) {
        elem
          .textSafe('').removeAttrSafe('title')
          .toggleClassSafe('lichessTools-brilliancy-brilliant', false)
          .toggleClassSafe('lichessTools-brilliancy-stats', false);
        return;
      }
      const types = result.types?.length
        ? '\r\n' + result.types.map((category) => category.label + ': ' + category.fit.toFixed(1)).join('\r\n')
        : '';
      elem
        .textSafe(trans.pluralSame('brilliancyText', result.score.toFixed(1)))
        .attr('title', trans.pluralSame('brilliancyTitle', result.score) + types)
        .toggleClassSafe('lichessTools-brilliancy-brilliant', !!result.isBrilliant)
        .toggleClassSafe('lichessTools-brilliancy-stats', !!fromStats);
    };

    showBrilliancy = async () => {
      if (!this.options.brilliancy) return;
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const $ = lt.$;
      const trans = lt.translator;
      const analysis = lichess?.analysis;
      if (!analysis.explorer?.enabled()) return;
      if (lt.isGamePlaying()) return;
      const current = analysis.explorer?.current();
      const explorerMoves = current?.moves;
      if (!explorerMoves?.length) return;
      const container = $('section.explorer-box table.moves');
      if (!container.length) return;
      if (!lt.inViewport(container)) {
        this.showBrilliancyDebounced();
        return;
      }
      const fen = analysis.node.fen;
      const evalBefore = this.rowEval(current).eval;
      if (!evalBefore) return;
      const co = await lt.chessops();
      if (!co) return;
      const ch = LiChessTools.MoveGen.positionFromFen(fen, co);
      if (!ch) return;
      const tasks = [];
      $('tr[data-uci]', container).each((i, e) => {
        if ($('td:has(div.bar)', e).toggleClassSafe('lichessTools-bar', true).length) {
          if (!$('td.lichessTools-showBrilliancy', e).length) {
            $('<td>')
              .addClass('lichessTools-showBrilliancy')
              .appendTo(e);
          }
        }
        const uci = $(e).attr('data-uci');
        const elem = $('td.lichessTools-showBrilliancy', e);
        if (!uci || !elem.length) return;
        const after = this.rowEval(explorerMoves.find(m => m.uci == uci));
        if (!after.eval) return;
        tasks.push({ uci, elem, evalAfter: after.eval, fromStats: after.fromStats });
      });
      const started = lt.global.performance.now();
      let unfinished = false;
      let shown = 0;
      for (const task of tasks) {
        let san;
        try {
          san = co.san.makeSan(ch, co.parseUci(task.uci));
        } catch (err) {
          continue;
        }
        if (!san || san == '--') continue;
        if (this.brilliancyCache.has(this.brilliancyKey(fen, san, evalBefore, task.evalAfter))
          || lt.global.performance.now() - started < this.brilliancyBudget) {
          const result = this.computeBrilliancy(fen, san, evalBefore, task.evalAfter, co);
          if (result?.score > 0) shown++;
          this.setBrilliancy(task.elem, result, trans, task.fromStats);
        } else {
          unfinished = true;
        }
      }
      if (shown) {
        if (!$('th.lichessTools-showBrilliancy', container).length) {
          $('<th>')
            .addClass('lichessTools-showBrilliancy')
            .text(lt.icon.GemStone)
            .attr('title', trans.noarg('brilliancyHeaderTitle'))
            .appendTo($('thead tr', container));
        }
      } else if (!unfinished) {
        $('.lichessTools-showBrilliancy', container).remove();
      }
      if (unfinished) lt.requestAF(() => this.showBrilliancy(), 'explorerEval_showBrilliancy');
    };
    showBrilliancyDebounced = this.lichessTools.debounce(this.showBrilliancy, 100);


    async start() {
      const lt = this.lichessTools;
      const value = lt.currentOptions.getValue('explorerEval');
      this.logOption('Explorer eval', value);
      if (!lt.getUserId()) {
        lt.global.console.debug(' ... Disabled (not logged in)');
        return;
      }
      const prevBardp = this.options?.bardp;
      this.options = {
        ceval: lt.isOptionSet(value, 'ceval'),
        stats: lt.isOptionSet(value, 'stats'),
        db: lt.isOptionSet(value, 'db') || lt.isOptionSet(value, 'chessdb'),
        lichess: lt.isOptionSet(value, 'lichess'),
        localEngine: lt.isOptionSet(value, 'localEngine'),
        evalRows: lt.isOptionSet(value, 'evalRows'),
        highlightList: lt.isOptionSet(value, 'highlightList'),
        bardp: lt.isOptionSet(value, 'bardp'),
        spoa: lt.isOptionSet(value, 'spoa'),
        sharpness: lt.isOptionSet(value, 'sharpness'),
        brilliancy: lt.isOptionSet(value, 'brilliancy'),
        hidden: lt.isOptionSet(value, 'hidden'),
        get isSet() { return !this.hidden && (this.ceval || this.db || this.lichess || this.localEngine || this.stats || this.evalRows || this.bardp || this.spoa); }
      };
      if (this.engineOptions && !this.options.localEngine) this.cancelEngineRun();
      const lichess = lt.lichess;
      const $ = lt.$;
      const explorer = lichess?.analysis?.explorer;
      if (!explorer) return;
      lt.pubsub.off('lichessTools.redraw', this.rebind);
      $('th.lichessTools-explorerEval,td.lichessTools-explorerEval').remove();
      explorer.setNode = lt.unwrapFunction(explorer.setNode, 'explorerEval');
      if (this.options.isSet) {
        this.cache = {};
        lt.pubsub.on('lichessTools.redraw', this.rebind);
      }
      this.rebind();
      if (!this.options.bardp && prevBardp && explorer.enabled()) {
        explorer.destroy();
        explorer.reload();
      }
      lt.pubsub.off('lichessTools.redraw', this.showSharpnessDebounced);
      $('th.lichessTools-showSharpness,td.lichessTools-showSharpness').remove();
      explorer.setNode = lt.unwrapFunction(explorer.setNode, 'showSharpness');
      if (this.options.sharpness) {
        lt.pubsub.on('lichessTools.redraw', this.showSharpnessDebounced);
        this.showSharpness();
      }
      lt.pubsub.off('lichessTools.redraw', this.showBrilliancyDebounced);
      $('th.lichessTools-showBrilliancy,td.lichessTools-showBrilliancy').remove();
      if (this.options.brilliancy) {
        this.brilliancyCache.clear();
        lt.pubsub.on('lichessTools.redraw', this.showBrilliancyDebounced);
        this.showBrilliancy();
      }
    }

  }
  LiChessTools.Tools.ExplorerEval = ExplorerEvalTool;
})();
