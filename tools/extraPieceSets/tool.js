(() => {
  class ExtraPieceSetsTool extends LiChessTools.Tools.ToolBase {

    dependencies = ['D3', 'Dialog'];

    preferences = [
      {
        name: 'extraPieceSets',
        category: 'appearance',
        type: 'multiple',
        possibleValues: [
          'siderite','chesscom','hollowleaf','fordCrownVictoria','bend-n','comfysage','tage64','OwOHamper','DragurKnight','LichessHelper','basedpolymer','FelixKling','Moldenke1',
          'sharechess','NayukiMafuyu','tsoj','davidssmith','Djapec','olliecampbell','mowi12','swapnilvasave24-web','withmy27',
          'code-and-chill','mannubhai1','lukasmonk','chessskins','Mad_Amateur','FrogSF', 'piece-packager','Space-Capybara'
        ],
        defaultValue: 'siderite,chesscom,hollowleaf',
        advanced: true
      }
    ];

    intl = {
      'en-US': {
        'options.appearance': 'Appearance',
        'options.extraPieceSets': 'Extra piece sets',
        'pieceSetTitle': 'LiChess Tools - %s',
        'userManualLinkTitle': 'User manual (EN)',
        'pieceFilterPlaceholder': '... filter',
        'pieceFilterTitle': 'LiChess Tools - filter piece sets by name',
        'pieceSetTreeTitle': 'LiChess Tools - show tree of piece sets',
        'pieceSetGridTitle': 'LiChess Tools - show piece sets grid',
        'pieceSetTreeHeader': 'Piece sets',

        'extraPieceSets.siderite': 'Siderite', // don't translate these
        'extraPieceSets.chesscom': 'chess.com',
        'extraPieceSets.hollowleaf': 'HollowLeaf',
        'extraPieceSets.fordCrownVictoria': 'FordCrownVictoria',
        'extraPieceSets.bend-n': 'bend-n',
        'extraPieceSets.comfysage': 'comfysage',
        'extraPieceSets.tage64': 'tage64',
        'extraPieceSets.OwOHamper': 'OwOHamper',
        'extraPieceSets.DragurKnight': 'DragurKnight',
        'extraPieceSets.LichessHelper': 'LichessHelper',
        'extraPieceSets.basedpolymer': 'basedpolymer',
        'extraPieceSets.FelixKling': 'FelixKling',
        'extraPieceSets.Moldenke1': 'Moldenke1',
        'extraPieceSets.sharechess': 'sharechess',
        'extraPieceSets.NayukiMafuyu': 'NayukiMafuyu',
        'extraPieceSets.tsoj': 'tsoj',
        'extraPieceSets.davidssmith': 'davidssmith',
        'extraPieceSets.Djapec': 'Djapec',
        'extraPieceSets.olliecampbell': 'olliecampbell',
        'extraPieceSets.mowi12': 'mowi12',
        'extraPieceSets.swapnilvasave24-web': 'swapnilvasave24-web',
        'extraPieceSets.withmy27': 'withmy27',
        'extraPieceSets.code-and-chill': 'code-and-chill',
        'extraPieceSets.mannubhai1': 'mannubhai1',
        'extraPieceSets.lukasmonk': 'lukasmonk',
        'extraPieceSets.chessskins': 'ChessSkins',
        'extraPieceSets.Mad_Amateur': 'Mad Amateur',
        'extraPieceSets.FrogSF': 'Frog Software Foundation',
        'extraPieceSets.piece-packager': 'Piece Packager',
        'extraPieceSets.Space-Capybara': 'Space Capybara'
      },
      'ro-RO': {
        'options.appearance': 'Aspect',
        'options.extraPieceSets': 'Seturi suplimentare de piese',
        'pieceSetTitle': 'LiChess Tools - %s',
        'userManualLinkTitle': 'Manual utilizator (EN)',
        'pieceFilterPlaceholder': '... filtru',
        'pieceFilterTitle': 'LiChess Tools - filtreaz\u0103 seturile de piese dup\u0103 nume',
        'pieceSetTreeTitle': 'LiChess Tools - arat\u0103 arborele seturilor de piese',
        'pieceSetGridTitle': 'LiChess Tools - arat\u0103 grila seturilor de piese',
        'pieceSetTreeHeader': 'Seturi de piese'
      }
    }

    removePieceStyleAttributes = ()=>{
      const lt = this.lichessTools;
      const $ = lt.$;
      const bodyStyle = $('body').attr('style');
      const newStyle = bodyStyle
                         .split(';')
                         .filter(s=>!/^\s*---(white|black)-(pawn|knight|bishop|rook|queen|king)/.test(s))
                         .join(';');
      if (newStyle != bodyStyle) {
        $('body').attr('style',newStyle);
      }
    };

    updatePieceSet = (forced)=>{
      const lt = this.lichessTools;
      const $ = lt.$;
      const existingStyle = $('style#lichessTools-extraPieceSets');
      if (!this.pieceSets) {
        existingStyle.remove();
        return;
      }
      if (forced) {
        existingStyle.remove();
      } else
      if (existingStyle.length) {
        return;
      }
      lt.storage.remove('extraPieceSets-lastStyle');
      const setName = lt.storage.get('extraPieceSets-set');
      if (!setName) return;
      this.removePieceStyleAttributes();
      const pieceSet = this.pieceSets.find(ps=>ps.name == setName);
      if (!pieceSet) {
        lt.global.console.warn('Piece set '+setName+' not loaded!');
        return;
      }
      let styleStr = '<style id="lichessTools-extraPieceSets">:root body.lichessTools {';
      for (const piece of ['pawn','knight','bishop','rook','queen','king']) {
        for (const color of ['white','black']) {
          const url = this.getUrl(pieceSet,piece,color);
          styleStr += `---${color}-${piece}:  url(${url});`;
        }
      }
      styleStr+='}</style>';
      lt.storage.set('extraPieceSets-lastStyle',styleStr);
      $(styleStr).appendTo('head');
      this.addPieces();
    };

    setPieceSet = (name) =>{
      const lt = this.lichessTools;
      const $ = lt.$;
      if (!name) {
        lt.storage.remove('extraPieceSets-set');
      } else {
        lt.storage.set('extraPieceSets-set',name);
      }
      this.updatePieceSet(true);
    };

    getUrl = (pieceSet,piece,color) => {
      switch(pieceSet.cap || pieceSet.category) {
        case 'wN':
        { // wN
          const pieceLetter = piece == 'knight' ? 'N' : piece[0].toUpperCase();
          return pieceSet.url+color[0]+pieceLetter+'.'+pieceSet.type;
        }
        case 'wn':
        { // wn
          const pieceLetter = piece == 'knight' ? 'n' : piece[0];
          return pieceSet.url+color[0]+pieceLetter+'.'+pieceSet.type;
        }
        case 'nw':
        { // nw
          const pieceLetter = piece == 'knight' ? 'n' : piece[0];
          return pieceSet.url+pieceLetter+color[0]+'.'+pieceSet.type;
        }
        case 'WN':
        { // WN
          const pieceLetter = piece == 'knight' ? 'N' : piece[0].toUpperCase();
          return pieceSet.url+color[0].toUpperCase()+pieceLetter+'.'+pieceSet.type;
        }
        case 'WhiteKnight':
        {
          const filename = color[0].toUpperCase()+color.slice(1).toLowerCase()+ piece[0].toUpperCase()+piece.slice(1).toLowerCase();
          return pieceSet.url+filename+'.'+pieceSet.type;
        }
        case 'white_knight':
        {
          const filename = color.toLowerCase() + '_' + piece.toLowerCase();
          return pieceSet.url+filename+'.'+pieceSet.type;
        }
        case 'knight-w':
        {
          const filename = piece.toLowerCase() + '-' + color[0].toLowerCase();
          return pieceSet.url+filename+'.'+pieceSet.type;
        }
        case 'basedpolymer':
        { // weird
          const pieceLetter = piece == 'knight' ? 'n' : piece[0];
          let key = color[0]+pieceLetter;
          if (pieceSet.name == 'ichess_basedpolymer') {
            const ring = {
              'bp':'j2WrNG',
              'br':'fzAmF1',
              'bn':'JAq5BZ',
              'bb':'ZxcpUI',
              'bq':'tgDj55',
              'bk':'Eu0v0L',
              'wp':'snAUn',
              'wr':'ZB0EnP',
              'wn':'AKcFJe',
              'wb':'IzedLx',
              'wq':'qfWM82',
              'wk':'3H6DG9'
            };
            key = ring[key];
          }
          return pieceSet.url+key+'.'+pieceSet.type;
        }
        case 'comfysage':
        { // w/wn
          const pieceLetter = piece == 'knight' ? 'n' : piece[0];
          return pieceSet.url+color[0]+'/'+color[0]+pieceLetter+'.'+pieceSet.type;
        }
        case 'DragurKnight':
        { // w_knight
          return pieceSet.url+color[0]+'_'+piece+'.'+pieceSet.type;
        }
        default:
          throw new Error('Unknown piece set type' + type);
      }
    };


    previewSize = 240;
    previewDelay = 200;
    previewPopup = null;
    previewButton = null;
    previewRoot = null;
    previewSetName = null;
    previewTimer = null;
    // Lichess draws this board with its own powerTip plugin, hooked onto the buttons
    // it renders itself and fed with urls built from its asset manifest; none of that
    // reaches our buttons or our external images, so the board is drawn here, in the
    // shape the page's css already knows how to lay out.
    previewVars = (pieceSet)=>{
      if (!this._previewCache) this._previewCache = new Map();
      const cached = this._previewCache.get(pieceSet.name);
      if (cached) return cached;
      let vars = '';
      for (const piece of ['pawn','knight','bishop','rook','queen','king']) {
        for (const color of ['white','black']) {
          vars += `---${color}-${piece}: url(${this.getUrl(pieceSet,piece,color)});`;
        }
      }
      this._previewCache.set(pieceSet.name,vars);
      return vars;
    };

    // one board serves every set: only the properties on its root change
    previewBoard = ()=>{
      if (this._previewBoardHtml) return this._previewBoardHtml;
      const backRank = ['rook','knight','bishop','queen','king','bishop','knight','rook'];
      const pawnRank = backRank.map(r=>'pawn');
      const rows = [
        [0,'black',backRank],
        [1,'black',pawnRank],
        [6,'white',pawnRank],
        [7,'white',backRank]
      ];
      const cell = this.previewSize/8;
      let pieces = '';
      for (const row of rows) {
        const y = row[0]*cell;
        row[2].forEach((role,i)=>{
          pieces += `<piece class="${row[1]} ${role}" style="transform: translate(${i*cell}px, ${y}px);"></piece>`;
        });
      }
      this._previewBoardHtml = `<div class="is2d"><div class="preview-board" style="width: ${this.previewSize}px;"><div class="cg-wrap orientation-white"><cg-container style="width: ${this.previewSize}px; height: ${this.previewSize}px;"><cg-board>${pieces}</cg-board></cg-container></div></div></div>`;
      return this._previewBoardHtml;
    };

    ensurePreviewPopup = ()=>{
      const $ = this.lichessTools.$;
      let popup = $('div#lichessTools-piecePreview');
      if (!popup.length) popup = $('<div id="lichessTools-piecePreview">').appendTo('body');
      let root = popup.find('div.is2d');
      if (!root.length) {
        popup.html(this.previewBoard());
        root = popup.find('div.is2d');
        this.previewSetName = null;
      }
      this.previewPopup = popup[0];
      this.previewRoot = root[0];
      return popup;
    };

    showPreview = (pieceSet,button)=>{
      const lt = this.lichessTools;
      const popup = this.ensurePreviewPopup();
      this.previewButton = button[0];
      const rect = button[0].getBoundingClientRect();
      const size = this.previewSize;
      let left = rect.left - size - 12;
      if (left < 8) left = Math.min(rect.left + rect.width + 12,(lt.global.innerWidth||0) - size - 8);
      let top = rect.top + rect.height/2 - size/2;
      top = Math.max(8,Math.min(top,(lt.global.innerHeight||0) - size - 8));
      popup
        .css('left',Math.round(left)+'px')
        .css('top',Math.round(top)+'px')
        .css('opacity','1');
      if (this.previewSetName != pieceSet.name)
        lt.$(this.previewRoot).attrSafe('style',this.previewVars(pieceSet));
      this.previewSetName = pieceSet.name;
    };

    hidePreview = ()=>{
      if (this.previewPopup) this.lichessTools.$(this.previewPopup).css('opacity','0');
    };

    // the wait is the throttle: a sweep over the list never holds the pointer still
    requestPreview = (pieceSet,button)=>{
      const global = this.lichessTools.global;
      if (this.previewTimer) global.clearTimeout(this.previewTimer);
      this.previewTimer = global.setTimeout(()=>{
        this.previewTimer = null;
        this.showPreview(pieceSet,button);
      },this.previewDelay);
    };

    cancelPreview = ()=>{
      const global = this.lichessTools.global;
      if (this.previewTimer) {
        global.clearTimeout(this.previewTimer);
        this.previewTimer = null;
      }
      this.previewButton = null;
      this.hidePreview();
    };

    addPieces = ()=>{
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      const list = $('#dasher_app .sub.piece.d2 .list');
      if (!list.length) return;
      // a re-render detached the button the popup is open for, so nothing hides it
      if (this.previewButton && this.previewButton.isConnected === false) this.cancelPreview();
      const moreButton = list.parent().find('button.more');
      moreButton
        .off('click',this.addPieces)
        .on('click',this.addPieces);
      const isCollapsed = moreButton.text() == lt.translator.noarg('showMore');
      let searchContainer = list.parent().find('div.lichessTools-extraPieceSets')
      if (isCollapsed) {
        list.find('button.lichessTools-extraPieceSets').remove();
        searchContainer.remove();
      } else
      if (!searchContainer.length)
      {
        searchContainer = $('<div class="lichessTools-extraPieceSets">')
          .insertBefore(list);
        const searchInput = $('<input type="text" class="search">')
          .attr('placeholder',trans.noarg('pieceFilterPlaceholder'))
          .attr('title',trans.noarg('pieceFilterTitle'))
          .on('input',()=>{
            const text = searchInput.val().toLowerCase();
            list
              .find('button')
              .each((i,e)=>$(e).toggleClassSafe('lichessTools-filteredPieces',!$(e).attr('title').toLowerCase().includes(text)));
          })
          .appendTo(searchContainer);
        $('<button type="button" class="button grid">')
          .text(lt.icon.Keypad)
          .attr('title',trans.noarg('pieceSetGridTitle'))
          .on('click',ev=>{
            ev.preventDefault();
            this.buildPieceSetVisual('grid');
          })
          .appendTo(searchContainer);
        $('<button type="button" class="button tree">')
          .text(lt.icon.PalmBranch)
          .attr('title',trans.noarg('pieceSetTreeTitle'))
          .on('click',ev=>{
            ev.preventDefault();
            this.buildPieceSetVisual('tree');
          })
          .appendTo(searchContainer);
        const maxHeight = parseInt(list.css('max-height'));
        if (maxHeight) list.css('max-height',maxHeight-searchContainer.height());
      }
      list.find('button:not(.lichessTools-extraPieceSets)')
        .each((i,e)=>{
          if (e._initExtraPieceSets) return;
          e._initExtraPieceSets = true;
          $(e).on('click',()=>{
            this.setPieceSet(null);
            list.find('button.active').removeClass('active');
            $(e).addClass('active');
          });
        });
      const template = list.find('button').eq(0).clone().removeClass('active');
      if (!this.pieceSets) return;
      const head = $('#dasher_app .sub.piece.d2 button.head');
      if (!head.find('.lichessTools-infoIcon').length) {
        head.append($('<a class="lichessTools-infoIcon" target="_blank">')
          .attr('title',trans.noarg('userManualLinkTitle'))
          .attr('data-icon',lt.icon.InfoCircle)
          .attr('href','https://siderite.dev/blog/lichess-tools---user-manual/#extraPieceSets')
        );
      }
      const currentSetName = lt.storage.get('extraPieceSets-set');
      const categories = Object.keys(this.options);
      let index=0;
      const pieces = ['rook','knight','bishop','queen','king','pawn'];
      for (const category of categories) {
        if (category == 'lichess') continue; // don't duplicate lichess pieces
        if (!this.options[category]) {
          list.find('button.lichessTools-extraPieceSets.'+category).remove();
          continue;
        }
        const pieceSets = this.pieceSets.filter(ps=>ps.category==category);
        for (const pieceSet of pieceSets) {
          if (isCollapsed && pieceSet.name != currentSetName) continue;
          if (list
                .find('button.lichessTools-extraPieceSets')
                .filter((i,e)=>$(e).attr('data-setName')==pieceSet.name).length) continue;
          const title = category + ' ' + pieceSet.name.replace('_'+category,'');
          const button = template.clone()
            .attr('title',trans.pluralSame('pieceSetTitle',title))
            .attr('data-setName',pieceSet.name)
            .addClass('lichessTools-extraPieceSets')
            .toggleClass('lichessTools-duplicate',!!pieceSet.duplicate)
            .addClass(category)
            .addClass('i'+(index%5+1))
            .on('click',()=>this.setPieceSet(pieceSet.name))
            .appendTo(list);
          button
            .find('piece')
            .each((i,e)=>{
              const piece = pieces[i];
              const url = this.getUrl(pieceSet,piece,'white');
              $(e).css('background-image','url('+url+')');
            });
          button
            .on('mouseover',(ev)=>this.requestPreview(pieceSet,button))
            .on('mouseout',this.cancelPreview);
        }
        index++;
      }
      if (currentSetName) {
        const activeElems = list.find('button.active');
        if (activeElems.get().find(e=>$(e).attr('data-setName') != currentSetName)) {
          activeElems.removeClass('active');
          list.find('button')
            .filter((i,e)=>$(e).attr('data-setName') == currentSetName)
            .addClass('active');
        }
      }
      lt.scrollIntoViewIfNeeded(list.find('button.active'));
    };

    buildPieceSetVisual = async (mode)=>{
      if (!this.pieceSets) return;
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;

      const dialog = await lt.dialog({
        header: trans.noarg('pieceSetTreeHeader')
      });
      $(dialog).addClass('lichessTools-extraPieceSets');
      dialog.showModal();

      await lt.timeout(100);

      const impl = mode == 'grid' ? PieceSetGrid : PieceSetTree;
      const graph = new impl(
        this.pieceSets,//.filter(ps=>!ps.duplicate),
        ps => this.getUrl(ps, 'knight', 'white'),
        await lt.d3(),
        ps=>{
          this.setPieceSet(ps.name);
          const dlg = $('dialog.lichessTools-extraPieceSets');
          dlg.addClass('changed');
          lt.global.clearTimeout(this._clearChanged);
          this._clearChanged = lt.global.setTimeout(()=>dlg.removeClass('changed'),1000);
        },
        ()=>lt.storage.get('extraPieceSets-set')
      );
      const container = graph.getContainer();
      $('.dialog-content',dialog)
        .append(container);

      lt.requestAF(()=>graph.fillContainer(),'extraPieceSets.buildPieceSetVisual');
    };

    async init() {
      const lt = this.lichessTools;
      const $ = lt.$;
      if (lt.currentOptions?.enableLichessTools === false) return;
      if (!lt.currentOptions?.getValue('extraPieceSets')) return;

      $('html').observer()
        .on('style',(mutations)=>{
          const ltRemovedStyle = mutations
                                 .flatMap(m=>m.removedNodes||[])
                                 .find(n=>n.tagName==='STYLE' && n.id == 'lichessTools-extraPieceSets');
          const lichessStyle = mutations
                                 .map(m=>m.target)
                                 .find(t=>t.tagName==='STYLE' && !t.id?.startsWith('lichessTools-') && t.innerHTML.includes('---white-king'));
          if (!ltRemovedStyle && !lichessStyle) return;
          const styleStr = lt.storage.get('extraPieceSets-lastStyle');
          if (!styleStr) return;
          if (lichessStyle) {
            let originalStyle = $('style#lichessTools-removedStyle');
            if (!originalStyle.length) {
              originalStyle = $(lichessStyle).clone()
                 .attr('id','lichessTools-removedStyle');
              lt.global.setTimeout(()=>originalStyle.prependTo('head'),2000);
            }
            lichessStyle.id = 'lichessTools-extraPieceSets';
            lichessStyle.innerHTML=styleStr;
          }
          if ($('style#lichessTools-extraPieceSets').length) return;
          $(styleStr).appendTo('head');
        },{ executeDirect: true });


      $('html').observer()
        .on('body',()=>{
          if ($('style#lichessTools-extraPieceSets').length) {
            this.removePieceStyleAttributes();
          }

        },{
          attributes: true,
          attributeFilter: ['style']
        });
    }

    async start() {
      const lt = this.lichessTools;
      const $ = lt.$;
      const value = lt.currentOptions.getValue('extraPieceSets');
      this.logOption('Extra piece sets', value);
      this.options = {}
      const categories = this.preferences.find(p=>p.name=='extraPieceSets').possibleValues;
      for (const category of categories) {
        this.options[category] = lt.isOptionSet(value, category);
      }

      $('#dasher_app')
        .observer()
        .off('.sub.piece.d2',this.addPieces);
      $('#dasher_app .sub.piece.d2 .list button.more')
        .off('click',this.addPieces);

      // the hover popup lives in body, it is not part of the tool's elements
      $('style#lichessTools-extraPieceSets,button.lichessTools-extraPieceSets,input.lichessTools-extraPieceSets,#lichessTools-piecePreview').remove();
      this.cancelPreview();
      this.previewPopup = null;
      this.previewButton = null;
      this.previewRoot = null;
      if (!value) return;

      if (!this.pieceSets) {
        const self = this;
        lt.comm.getData('pieceSets.json').then(data=>{
          if (!data) {
            lt.global.console.warn('Could not load piece sets!');
          }
          self.pieceSets = data?.pieceSets || [];
          for (const pieceSet of self.pieceSets) {
            if (pieceSet.category == 'chesscom') continue;
            pieceSet.name+='_'+pieceSet.category;
          }
          this.updatePieceSet();
        });
      }

      this.updatePieceSet();
      $('#dasher_app')
        .observer()
        .on('.sub.piece.d2',this.addPieces);
      this.addPieces();
    }

  }

class PieceSetTree {
    constructor(pieceSets, getPieceUrl, d3, onSelect, getSelected) {
        this.pieceSets = pieceSets;
        this.getPieceUrl = getPieceUrl;
        this.d3 = d3;
        this.onSelect = onSelect;
        this.getSelected = getSelected;

        this.width = 1400;
        this.height = 900;

        this.nodes = pieceSets.map((set, i) => {
          const title = set.category + ' ' + set.name.replace('_'+set.category,'');
          return {
            id: i,
            set,
            name: title
          };
        });

        this.distanceMatrix = this.buildDistanceMatrix();
        this.parent = this.buildMST(this.distanceMatrix);
        this.root = this.buildHierarchy();

        this.container = this.render();
    }

    // -----------------------
    // Distance
    // -----------------------
    buildDistanceMatrix() {
        const n = this.nodes.length;
        const D = Array.from({ length: n }, () => Array(n).fill(0));

        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                const d = this.getDistance(this.nodes[i].set, this.nodes[j].set);
                D[i][j] = D[j][i] = d;
            }
        }

        return D;
    }

    getDistance(a, b) {
        let total = 0, count = 0;

        for (let p in a.hashes) {
            if (b.hashes?.[p] !== undefined) {
                total += this.hammingDistance(a.hashes[p], b.hashes[p]);
                count++;
            }
        }

        return count ? total / count : 999;
    }

    hammingDistance(a, b) {
        let x = BigInt(a) ^ BigInt(b);
        let d = 0;
        while (x) {
            d += Number(x & 1n);
            x >>= 1n;
        }
        return d;
    }

    base64ToBytes(b64) {
      const binStr = atob(b64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) {
        bytes[i] = binStr.charCodeAt(i);
      }
      return bytes;
    }

    popcount(byte) {
      let count = 0;
      byte &= 0xff;
      while (byte) {
        count += byte & 1;
        byte >>= 1;
      }
      return count;
    }

    hammingDistance(base64A, base64B) {
      const bytesA = this.base64ToBytes(base64A);
      const bytesB = this.base64ToBytes(base64B);
      if (bytesA.length !== bytesB.length) {
        throw new Error("Byte arrays must have equal length");
      }
      let dist = 0;
      for (let i = 0; i < bytesA.length; i++) {
        dist += this.popcount(bytesA[i] ^ bytesB[i]);
      }
      return dist;
    }

    // -----------------------
    // MST (Prim)
    // -----------------------
    buildMST(D) {
        const n = D.length;
        const parent = Array(n).fill(-1);
        const key = Array(n).fill(Infinity);
        const inTree = Array(n).fill(false);

        key[0] = 0;

        for (let _ = 0; _ < n; _++) {
            let u = -1;

            for (let i = 0; i < n; i++) {
                if (!inTree[i] && (u === -1 || key[i] < key[u])) {
                    u = i;
                }
            }

            inTree[u] = true;

            for (let v = 0; v < n; v++) {
                if (inTree[v]) continue;

                const adjusted = D[u][v] + v * 1e-9;

                if (adjusted < key[v]) {
                    key[v] = adjusted;
                    parent[v] = u;
                }
            }
        }

        return parent;
    }

    // -----------------------
    // Build hierarchy
    // -----------------------
    buildHierarchy() {
        const nodes = this.nodes.map(n => ({
            id: n.id,
            name: n.name,
            set: n.set,
            children: []
        }));

        const root = nodes[0];

        for (let i = 1; i < nodes.length; i++) {
            const p = this.parent[i];
            if (p >= 0) {
                nodes[p].children.push(nodes[i]);
            } else {
                root.children.push(nodes[i]);
            }
        }

        return root;
    }

    // -----------------------
    // Render with D3
    // -----------------------
    render() {
        const container = document.createElement("div");

        const svg = this.d3.select(container)
            .append("svg")
            .attr("width", "100%")
            .attr("height", "100%");
        const g = svg.append("g");

        svg.call(
            this.d3.zoom()
                .scaleExtent([0.2, 1e6])
                .on("zoom", (event) => {
                    g.attr("transform", event.transform);
                })
        );

        const root = this.d3.hierarchy(this.root);

        const tree = this.d3.tree().size([4000, 4000]);
        tree(root);

        // LINKS
        g.selectAll("path.link")
            .data(root.links())
            .enter()
            .append("path")
            .attr("d", this.d3.linkVertical()
                .x(d => d.x + 100)
                .y(d => d.y + 50)
            );

        // NODES
        this.nodes = g.selectAll("g.node")
            .data(root.descendants())
            .enter()
            .append("g")
            .attr("transform", d => `translate(${d.x + 100},${d.y + 50})`);

        // CIRCLE
        this.nodes.append("circle")
            .attr("r", 30);

        // IMAGE
        this.nodes.append("image")
            .attr("href", d => this.getPieceUrl(d.data.set))
            .attr("width", 48)
            .attr("height", 48)
            .attr("x", -24)
            .attr("y", -24)
            .on("click", (event, d) => {
              this.onSelect(d.data.set);
              this.updateSelection();
            })
            .append("title")
            .text(d => d.data.name);

        const simulation = this.d3.forceSimulation(root.descendants())
            .force("x", this.d3.forceX(d => d.x + 100).strength(1))
            .force("y", this.d3.forceY(d => d.y + 50).strength(1))
            .force("collide", this.d3.forceCollide(36)) // radius + padding
            .stop();

        for (let i = 0; i < 60; i++) {
          simulation.tick();
        }

        this.nodes.attr("transform", d =>
            `translate(${d.x},${d.y})`
        );

        this.rendered = {
          g:g,
          svg:svg
        };
        this.updateSelection();
        return container;
    }

    updateSelection() {
      const setName = this.getSelected();
      this.nodes.select("circle")
        .attr("class", d =>
            d.data.set.name === setName ? "selected" : ""
        );
    }
    // -----------------------
    // Public API
    // -----------------------
    getContainer() {
        return this.container;
    }

    fillContainer() {
        const bounds = this.rendered?.g.node().getBBox();

        this.rendered?.svg.attr("viewBox", [
          bounds.x,
          bounds.y,
          bounds.width,
          bounds.height
        ].join(" "));
    }
}

class PieceSetGrid {
    constructor(pieceSets, getPieceUrl, d3, onSelect, getSelected) {
        this.pieceSets = pieceSets || [];
        this.getPieceUrl = getPieceUrl;
        this.d3 = d3;
        this.onSelect = typeof onSelect === "function" ? onSelect : null;
        this.getSelected = typeof getSelected === "function" ? getSelected : null;

        this.width = 1400;
        this.height = 900;
        this.cellSize = 90;

        // Determine grid dimensions
        this.Nx = 0;
        this.Ny = 0;
        for (const ps of this.pieceSets) {
            if (ps.coordinates) {
                this.Nx = Math.max(this.Nx, (ps.coordinates.x || 0) + 1);
                this.Ny = Math.max(this.Ny, (ps.coordinates.y || 0) + 1);
            }
        }
        if (this.Nx < 1) this.Nx = 1;
        if (this.Ny < 1) this.Ny = 1;

        this.container = this.render();
    }

    render() {
        const container = document.createElement("div");
        container.style.width = "100%";
        container.style.height = "100%";
        container.style.overflow = "hidden";

        const totalWidth = this.Nx * this.cellSize;
        const totalHeight = this.Ny * this.cellSize;

        const svg = this.d3.select(container)
            .append("svg")
            .attr("width", "100%")
            .attr("height", "100%")
            .attr("viewBox", `0 0 ${totalWidth} ${totalHeight}`);

        const g = svg.append("g");

        // Zoom behavior
        const zoom = this.d3.zoom()
            .scaleExtent([0.1, 8])           // wide zoom range: zoom out a lot + zoom in
            .on("zoom", (event) => {
                g.attr("transform", event.transform);
            });

        svg.call(zoom);

        // Build grid
        for (const ps of this.pieceSets) {
            if (!ps.coordinates) continue;
            const cellX = Math.floor(ps.coordinates.x) * this.cellSize;
            const cellY = Math.floor(ps.coordinates.y) * this.cellSize;

            // Background circle
            const circle = g.append("circle")
                .attr("data-key", ps.name)
                .attr("cx", cellX + this.cellSize / 2)
                .attr("cy", cellY + this.cellSize / 2)
                .attr("r", this.cellSize / 2 - 5);
            circle.attr("cursor", "pointer");

            const title = ps.category + ' ' + ps.name.replace('_'+ps.category,'');

            // Image
            g.append("image")
                .attr("x", cellX + 6)
                .attr("y", cellY + 6)
                .attr("width", this.cellSize - 12)
                .attr("height", this.cellSize - 12)
                .attr("href", this.getPieceUrl(ps))
                .attr("preserveAspectRatio", "xMidYMid meet")
                .attr("cursor", "pointer")
                .on("click", () => {
                    this.onSelect(ps);
                    this.updateSelection();
                })
                .append("title")
                .text(title);
        }

        this.svg = svg;
        this.g = g;
        this.rendered = { svg, g, container, zoom };

        this.updateSelection();
        return container;
    }

    updateSelection() {
        if (!this.getSelected || !this.g) return;

        const setName = this.getSelected();

        this.g.node().querySelectorAll('circle[data-key]')
            .forEach(e=>{
              e.classList.toggle('selected',e.getAttribute('data-key')==setName);
            });

    }

    getContainer() {
        return this.container;
    }

    setCellSize(newSize) {
        this.cellSize = newSize || 90;
        if (this.rendered && this.rendered.container) {
            const newContainer = this.render();
            const parent = this.rendered.container.parentNode;
            if (parent) {
                parent.replaceChild(newContainer, this.rendered.container);
            }
            this.container = newContainer;
        }
    }

    fillContainer() {
        if (this.rendered && this.rendered.svg) {
            const totalWidth = this.Nx * this.cellSize;
            const totalHeight = this.Ny * this.cellSize;
            this.rendered.svg.attr("viewBox", `0 0 ${totalWidth} ${totalHeight}`);
        }
    }
}

  LiChessTools.Tools.ExtraPieceSets = ExtraPieceSetsTool;
})();
