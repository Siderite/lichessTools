(() => {
  class LiChessTools {
    constructor(global, cash) {
      if (!cash || !global) throw new Error('usage: new LiChessTools(window, cash)');
      this.$ = cash;
      this.global = global;
      this.sri = this.randomToken();
      this.translator = new LiChessTools.Translator(this);
      this.net = new LiChessTools.Network(this);
      this.storage = new LiChessTools.Storage(this);
      this.comm = new LiChessTools.Comm(this);
      this.cache = new LiChessTools.Cache(this);
      this.api = new LiChessTools.Api(this);
      this.location = new LiChessTools.Location(this);
      this.comm.init();
    }

    $ = null;
    global = null;
    lichess = null;


    icon = {
      CautionTriangle: '\uE000',
      Link: '\uE001',
      Rabbit: '\uE002',
      ShareIos: '\uE003',
      ShareAndroid: '\uE004',
      Gear: '\uE005',
      DieSix: '\uE006',
      FlagKingHill: '\uE007',
      FlameBlitz: '\uE008',
      Feather: '\uE009',
      Turtle: '\uE00A',
      FlagChessboard: '\uE00B',
      ArcheryTarget: '\uE00C',
      ThreeCheckStack: '\uE00D',
      UploadCloud: '\uE00E',
      ExternalArrow: '\uE00F',
      AnalogTv: '\uE010',
      RssFeed: '\uE011',
      StudyBoard: '\uE012',
      Shield: '\uE013',
      InkQuill: '\uE014',
      Target: '\uE015',
      Crown: '\uE016',
      LineGraph: '\uE017',
      GraduateCap: '\uE018',
      PaperAirplane: '\uE019',
      ZoomIn: '\uE01A',
      Expand: '\uE01B',
      Atom: '\uE01C',
      List: '\uE01D',
      Antichess: '\uE01E',
      Microscope: '\uE01F',
      ChasingArrows: '\uE020',
      CrownElite: '\uE021',
      Funnel: '\uE022',
      Checkmark: '\uE023',
      InternalArrow: '\uE024',
      PlayTriangle: '\uE025',
      GreaterThan: '\uE026',
      LessThan: '\uE027',
      DiscBig: '\uE028',
      DiscBigOutline: '\uE029',
      X: '\uE02A',
      ArrowDownRight: '\uE02B',
      ArrowUpRight: '\uE02C',
      PlusButton: '\uE02D',
      MinusButton: '\uE02E',
      Fire: '\uE02F',
      DownTriangle: '\uE030',
      UpTriangle: '\uE031',
      Bullet: '\uE032',
      Swords: '\uE033',
      JumpLast: '\uE034',
      JumpFirst: '\uE035',
      JumpNext: '\uE036',
      JumpPrev: '\uE037',
      Pause: '\uE038',
      Hamburger: '\uE039',
      Globe: '\uE03A',
      Book: '\uE03B',
      BarGraph: '\uE03C',
      Keypad: '\uE03D',
      Berserk: '\uE03E',
      Padlock: '\uE03F',
      FlagOutline: '\uE040',
      BubbleSpeech: '\uE041',
      BubbleConvo: '\uE042',
      Envelope: '\uE043',
      Group: '\uE044',
      Trophy: '\uE045',
      ThumbsUp: '\uE046',
      Back: '\uE047',
      CautionCircle: '\uE048',
      NotAllowed: '\uE049',
      RandomColor: '\uE04A',
      Pencil: '\uE04B',
      Cogs: '\uE04C',
      Tag: '\uE04D',
      Clock: '\uE04E',
      Trash: '\uE04F',
      User: '\uE050',
      StarOutline: '\uE051',
      Star: '\uE052',
      MoreTriangle: '\uE053',
      Eye: '\uE054',
      Power: '\uE055',
      Download: '\uE056',
      Search: '\uE057',
      Forward: '\uE058',
      UltraBullet: '\uE059',
      Storm: '\uE05A',
      Tools: '\uE05B',
      Bullseye: '\uE05C',
      Agent: '\uE05D',
      Mic: '\uE05E',
      BarChart: '\uE05F',
      InfoCircle: '\uE060',
      ScreenDesktop: '\uE061',
      PhoneMobile: '\uE062',
      Multiboard: '\uE063',
      HeartOutline: '\uE064',
      FlagRacingKings: '\uE065',
      Crazyhouse: '\uE066',
      Tshirt: '\uE067',
      Heart: '\uE068',
      RadioTower: '\uE069',
      BellOutline: '\uE06A',
      Disc: '\uE06B',
      Wings: '\uE06C',
      DiscOutline: '\uE06D',
      Language: '\uE06E',
      ArrowThruApple: '\uE06F',
      Clipboard: '\uE070',
      Move: '\uE071',
      Ibeam: '\uE072',
      Cancel: '\uE073',
      Voice: '\uE074',
      OneHalf: '\uE076',
      Mute: '\uE077',
      Reload: '\uE078',
      AccountCircle: '\uE079',
      Logo: '\uE07A',
      Switch: '\uE07B',
      Cpu: '\uE07E',
      Prune: '\uE07F',
      Friends: '\uE080',

      // LiChess Tools icons
      ShowTranspositions: 'T',
      FloppyDisk: '\uD83D\uDCBE',
      LeftwardsDoubleHeadedArrow: '\u219E',
      LeftwardsArrow: '\u2190',
      DownwardsZigzagArrow: '\u21AF',
      RightwardsArrow: '\u2192',
      RightwardsDoubleHeadedArrow: '\u21A0',
      SquareFourCorners: '\u26F6',
      Mirror: '\uD83E\uDE9E',
      NorthEastDoubleArrow: '\u21D7',
      RightwardsPairedArrows: '\u21C9',
      WhiteScissors: '\u2704',
      BlackScissors: '\u2702',
      CircledLatinCapitalLetterY: '\u24CE',
      EditorialCoronis: '\u2E0E',
      PushPin: '\uD83D\uDCCC',
      WarningSign: '\u26A0',
      CryingFace: '\uD83D\uDE22',
      SlightlyFrowningFace: '\uD83D\uDE41',
      NeutralFace: '\uD83D\uDE10',
      SlightlySmilyingFace: '\uD83D\uDE42',
      GrinningFaceWithSmilingEyes: '\uD83D\uDE01',
      NorthEastArrowWithHook: '\u2924',
      Comet: '\u2604',
      WhiteChessKnight: '\u2658',
      WhiteChessBishop: '\u2657',
      WhiteChessRook: '\u2656',
      WhiteChessQueen: '\u2655',
      WhiteChessKing: '\u2654',
      WhiteChessPawn: '\u2659',
      BlackChessKnight: '\u265E',
      BlackChessBishop: '\u265D',
      BlackChessRook: '\u265C',
      BlackChessQueen: '\u265B',
      BlackChessKing: '\u265A',
      BlackChessPawn: '\u265F',
      WhiteStar: '\u2606',
      BulletPoint: '\u2022',
      Ellipsis: '\u2026',
      ThumbsUpSign: '\uD83D\uDC4D',
      ThumbsDownSign: '\uD83D\uDC4E',
      PoutingFace: '\uD83D\uDE21',
      SmilingFaceWithHorns: '\uD83D\uDE08',
      SparklingHeart: '\uD83D\uDC96',
      SuperscriptCapitalL: '\u00a0\u1D38',
      SuperscriptCapitalT: '\u00a0\u1D40',
      Opposition: '\u260D',
      Document: '\uD83D\uDDCE',
      UpwardsWhiteArrow: '\u21E7',
      DownwardsWhiteArrow: '\u21E9',
      Mate: '\u266F',
      OpenBook: '\uD83D\uDCD6',
      Checked: '\u2713',
      RedX: '\u2716',
      Print: '\uD83D\uDDB6',
      LightVerticalAndBottomRight: '\u23BF',
      ExclamationQuestionMark: '\u2049',
      BlackDownPointingSmallTriangle: '\u25B8',
      BlackRightPointingSmallTriangle: '\u25BE',
      TrigramForHeaven: '\u2630',
      WhiteSmilingFace: '\u263A',
      WhiteFrowningFace: '\u2639',
      BlackSquare: '\u25A0',
      PalmBranch: '\u2E19',
      Hourglass: '\u231B',
      CyrillicCapitalLetterI: '\u0418',
      Ladder: '\uD83E\uDE9C',
      WhiteFourPointedStar: '\u2727',
      GemStone: '\uD83D\uDC8E',
      Scroll: '\uD83D\uDCDC',
      PositionIndicator: '\u2316',
      SquarePositionIndicator: '\u2BD0',
      FileFolder: '\uD83D\uDCC1',

      toEntity: function(s) {
        let result='';
        for (let i=0; i<s.length; i++) {
          result+= '&#x'+s.charCodeAt(i).toString(16)+';';
        }
        return result;
      }
    };

    iconClassToIcon = (cls)=>{
      const lt = this;
      const m = /^\.?icon-(?<name>.*)/.exec(cls);
      if (!m) throw new Error('unknown icon class '+cls);
      const name = m.groups.name;
      return name[0].toUpperCase()+name.substr(1);
    };

    getTimeText = (value) => {
      const trans = this.translator;
      let result;
      const days = Math.round(value / 86400000);
      if (Math.trunc(value / 86400000)) {
        result = trans.plural('daysText', days, days);
      } else {
        const hours = Math.round(value / 3600000);
        if (Math.trunc(value / 3600000)) {
          result = trans.plural('hoursText', hours, hours);
        } else {
          const minutes = Math.round(value / 60000);
          result = trans.plural('minutesText', minutes, minutes)
        }
      }
      result = trans.pluralSame('timeText', result);
      return result;
    };

    getNodeCeval = (node) => {
      const ceval = node.ceval;
      return !ceval || (node.eval && node.eval._originator!='lichessTools' && (node.eval?.depth || 16) > ceval.depth)
        ? node.eval
        : ceval;
    };

    crc24 = (data) => {
      const polynomial = 0x864CFB;
      let crc = 0xFFFFFF;
      for (let i = 0; i < data.length; i++) {
        crc ^= data.charCodeAt(i);
        for (let j = 0; j < 8; j++) {
          crc = (crc >>> 1) ^ (crc & 1 ? polynomial : 0);
        }
      }
      return crc ^ 0xFFFFFF;
    };

    spinnerHtml = `<div class="spinner" aria-label="loading">
    <svg viewBox="-2 -2 54 54">
        <g mask="url(#spinner-mask)" fill="none">
            <path id="a" stroke-width="3.779" d="m21.78 12.64c-1.284 8.436 8.943 12.7 14.54 17.61 3 2.632 4.412 4.442 5.684 7.93"/>
            <path id="b" stroke-width="4.157" d="m43.19 36.32c2.817-1.203 6.659-5.482 5.441-7.623-2.251-3.957-8.883-14.69-11.89-19.73-0.4217-0.7079-0.2431-1.835 0.5931-3.3 1.358-2.38 1.956-5.628 1.956-5.628"/>
            <path id="c" stroke-width="4.535" d="m37.45 2.178s-3.946 0.6463-6.237 2.234c-0.5998 0.4156-2.696 0.7984-3.896 0.6388-17.64-2.345-29.61 14.08-25.23 27.34 4.377 13.26 22.54 25.36 39.74 8.666"/>
        </g>
    </svg>
</div>`;

    pubsub = {
      lichessTools: this,
      allSubs: new Map(),
      on: function (name, cb) {
        let subs = this.allSubs.get(name);
        if (!subs) {
          subs = new Set();
          this.allSubs.set(name, subs);
        }
        subs.add(cb);
      },
      off: function (name, cb) {
        this.allSubs.get(name)?.delete(cb);
      },
      emit: function (name, ...args) {
        const lt = this.lichessTools;
        if (lt.debug) console.debug('Emitting '+name,args);
        for (const fn of this.allSubs.get(name) || []) fn.apply(null, args);
      }
    };

    get uiApi() {
      return this.global.lichess;
    }

    get debug() {
      if (this._debug === undefined) {
        const debug = this.global.localStorage.getItem('LiChessTools2.debug');
        this._debug = +debug
          ? +debug
          : debug === 'true';
      }
      return this._debug;
    }
    set debug(value) {
      value = +value
        ? +value
        : value == 'true';
      if (this._debug === value) return;
      this._debug = value;
      this.global.localStorage.setItem('LiChessTools2.debug', this._debug.toString());
      if (this._debug) {
        this.global.console.debug('%c Debug mode is reserved for developers. Might lead to undesired consequences.', 'color: red;');
      }
    }

    lazyLoad = (obj, key, func) => {
      Object.defineProperty(obj, key, {
        get() {
          let value = null;
          try {
            value = func();
          } catch(e) {
            console.warn('Error lazy loading data:',e);
          }
          Object.defineProperty(obj, key, {
            value: value,
            writable: true,
            enumerable: true,
            configurable: true
          });
          return value;
        },
        enumerable: true,
        configurable: true
      });
    };

    async arrayRemoveAllAsync(arr,asyncPredicate) {
      const result = [];
      if (!arr?.length) return result;
      const kept = [];
      for (const item of arr) {
        const target = await asyncPredicate(item) ? result : kept;
        target.push(item);
      }
      arr.length = 0;
      arr.push(...kept);
      return result;
    }

    arrayRemoveAll(arr, predicate) {
      const result = [];
      if (!arr?.length) return result;
      const kept = [];
      for (const item of arr) {
        const target = predicate(item) ? result : kept;
        target.push(item);
      }
      arr.length = 0;
      arr.push(...kept);
      return result;
    }

    arrayDifferent(arr1, arr2) {
      if (arr1 === arr2) return false;
      if (arr1.length !== arr2.length) return true;
      const frequencyMap = new Map();
      for (const item of arr1) {
        frequencyMap.set(item, (frequencyMap.get(item) || 0) + 1);
      }

      for (const item of arr2) {
        const count = frequencyMap.get(item);
        if (!count) return true;
        frequencyMap.set(item, count - 1);
      }

      for (const count of frequencyMap.values()) {
        if (count !== 0) return true;
      }

      return false;
    }


    normalizeString = (text)=>{
      if (!text) return '';
      return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, '');
    };


    sigmoidClamp(x, min = 0, max = 100, expectedRange = 1000) {
      const k = expectedRange / 5; // Adjust transition steepness based on expected range
      return min + (max - min) / (1 + Math.exp(-x / k));
    }

    rafIds=new Map();
    requestAF = (func,id) => {
      if (!id) throw new Error('You need to specify an id in requestAF!');
      let rafId = this.rafIds.get(id);
      if (rafId!==undefined) this.global.cancelAnimationFrame(rafId);
      rafId = this.global.requestAnimationFrame(()=>{
        func();
        this.rafIds.delete(id);
      });
      this.rafIds.set(id,rafId);
    };

    isWrappedFunction(func, id) {
      if (!func) return false;
      if (!id || func.__wrapId === id) {
        return !!func.__originalFunction;
      }
      return this.isWrappedFunction(func.__originalFunction, id);
    }

    wrapFunction(func, options) {
      const console=this.global.console;
      if (!func) {
        console.warn('Trying to wrap no function', options);
      }
      const wrappedFunc = function () {
        let args = [...arguments];
        if (options?.changeArgs) {
          args = options.changeArgs(args);
        }
        let executeOriginal = true;
        if (options?.before) {
          const execute = options.before(this, ...args);
          if (execute === false) executeOriginal = false;
          if (Array.isArray(execute)) args = execute;
        }
        let result = null;
        const func = wrappedFunc.__originalFunction;
        if (executeOriginal && func) {
          if (options?.ignoreErrors) {
            (async () => { return func.apply(this, args); })()
              .then(r => { result = r; })
              .catch(e => console.log('Wrapped function error:', e));
          } else {
            result = func.apply(this, args);
          }
        }
        if (options?.after) {
          const newResult = options.after(this, result, ...args);
          if (newResult !== undefined) result = newResult;
        }
        return result;
      };
      wrappedFunc.__originalFunction = func;
      wrappedFunc.__wrapId = options.id;
      return wrappedFunc;
    }

    unwrapFunction(func, id) {
      if (!func) return;
      if (!id || func.__wrapId === id) {
        return func.__originalFunction || func;
      }
      func.__originalFunction = this.unwrapFunction(func.__originalFunction, id);
      return func;
    }

    patchMousetrap = (mt)=>{
      if (mt._ltPatched) return;
      mt._ltPatched = true;
      mt.getMatches = this.wrapFunction(mt.getMatches,{
        id: 'lichessTools',
        before: ($this,e)=>{
          const codeToKey = [
            ['Period','.']
          ];

          for (const [code, key] of codeToKey) {
            if (e?.code!=code) continue;
            e = new KeyboardEvent(e.type, {
                  key: key,
                  code: e.code,
                  shiftKey: e.shiftKey,
                  ctrlKey: e.ctrlKey,
                  altKey: e.altKey,
                  metaKey: e.metaKey,
                  bubbles: e.bubbles,
                  cancelable: e.cancelable,
                  composed: e.composed
                });
            return [e];
          }
        }
      });
    };

    getKeysFromShortcut(shortcut) {
      return shortcut
        .split('+')
        .map(key => key.trim())
        .filter(Boolean)
        .map(key => ({
          right: '&rarr;',
          left: '&larr;'
        }[key] || key));
    }

    getKeyHandler(combo, onlyMine) {
      const mousetrap = this.lichess.mousetrap;
      if (!mousetrap) return null;
      this.patchMousetrap(mousetrap);
      for (const key in mousetrap.bindings) {
        const arr = mousetrap.bindings[key];
        const index = arr.findIndex(b => b.combination == combo);
        if (index >= 0) {
          return !onlyMine || arr[index].lichessTools
            ? arr[index].callback
            : null;
        }
      }
    }

    getPuzzleId() {
      const $ = this.$;
      const puzzleUrl = $('main.puzzle div.infos.puzzle a[href^="/training"]').attr('href');
      if (!puzzleUrl) return;
      const m = /\/training\/([^\/]+)$/.exec(puzzleUrl);
      if (!m) return;
      return m[1];
    };

    unbindKeyHandler(combo, onlyMine) {
      const mousetrap = this.lichess.mousetrap;
      if (!mousetrap) return null;
      this.patchMousetrap(mousetrap);
      for (const key in mousetrap.bindings) {
        const arr = mousetrap.bindings[key];
        this.arrayRemoveAll(arr, b => (!onlyMine || b.lichessTools) && b.combination === combo);
      }
    }

    bindKeyHandler(combo, func, notMine) {
      const mousetrap = this.lichess.mousetrap;
      if (!mousetrap) return null;
      this.patchMousetrap(mousetrap);
      const handler = this.getKeyHandler(combo);
      if (handler) {
        this.global.console.warn('Key handler for ' + combo + ' already bound!');
        return false;
      }
      mousetrap.bind(combo, func);
      if (!notMine) {
        for (const key in mousetrap.bindings) {
          const arr = mousetrap.bindings[key];
          const item = arr.find(b => b.combination == combo);
          if (item) {
            item.lichessTools = true;
          }
        }
      }
      return true;
    }

    download(text,name,mimeType) {
      const $ = this.$;
      const blob = new this.global.Blob([text], { type: mimeType || 'text/plain' });
      const url = this.global.URL.createObjectURL(blob);
      $('<a>')
        .attr('download', name)
        .attr('href', url)
        .trigger('click');
    }

    toTimeString(date) {
      return new this.global.Date(date).toISOString().replace(/[\-T:]/g, '').slice(0, 14);
    };

    async writeToClipboard(value, successText, failText, asHtml) {
      const navigator = this.global.navigator;
      const console = this.global.console;
      const announce = this.announce;
      const hasPermission = async ()=>{
        try {
          const permission = await navigator.permissions.query({ name: 'clipboard-write' });
          return ['granted', 'prompt'].includes(permission?.state);
        } catch (e) {
        }
      };
      let announcement = failText;
      const permission = await hasPermission();
      if (permission !== false) {
        try {
          const item = asHtml
            ? new ClipboardItem({
               'text/html': new Blob([value], { type: 'text/html' }),
               'text/plain': new Blob([value], { type: 'text/plain' }) // Fallback for plain text
             })
            : new ClipboardItem({
               'text/plain': new Blob([value], { type: 'text/plain' })
             });
          await navigator.clipboard.write([ item ]);
          announcement = successText;
        } catch(e) {
          console.warn('Error copying PGN to clipboard',e);
        }
      }
      announce(announcement);
    }

    getChart = async (canvas) => {
      let chart = canvas?.chart;
      if (chart) return chart;
      const lt = this;
      if (!canvas) canvas = lt.global.document.createElement('canvas');
      const lichess = lt.lichess;
      const mod = await lichess.asset.loadEsm('chart.game');
      chart = await mod.acpl(canvas, {}, []); 
      if (!chart.$datalabels) {
        chart.$datalabels = {
          _actives: [],
          _listened: false,
          _listeners: {},
          _labels: [],
        };
      }
      lt.Chart = chart.constructor;
      canvas.chart = chart;
      return chart;
    };

    htmlEncode = (text) => {
      const document = this.global.document;
      return document.createElement('div')
        .appendChild(document.createTextNode(text))
        .parentNode.innerHTML;
    };

    htmlDecode = (html) => {
      if (!html) return '';
      const doc = this.global.document;
      return new DOMParser()
        .parseFromString(html, "text/html")
        .documentElement
        .textContent;
    };

    async getMemorySize() {
      return this.global.navigator?.deviceMemory || (await this.global.navigator?.storage?.estimate())?.quota/(1024*1024*1024);
    }

    debounce(fn, wait) {
      let scheduled = null;
      let isRunning = false;
      let pendingArgs = null;
      let pendingContext = null;
      const self = this;

      const execute = () => {
        scheduled = null;
        if (isRunning) return;
        const args = pendingArgs;
        const context = pendingContext;
        pendingArgs = null;
        pendingContext = null;
        isRunning = true;

        try {
          const result = fn.apply(context, args);

          if (result?.finally) {
            result.finally(() => isRunning = false);
          } else {
            isRunning = false;
          }
        } catch (err) {
          isRunning = false;
          throw err;
        }
      };

      return function() {
        pendingArgs = arguments;
        pendingContext = this;

        // One timer per wait window; a call that arrives inside the window only
        // refreshes the args, it never re-schedules.
        if (scheduled !== null || isRunning) return;
        scheduled = self.global.setTimeout(execute, wait);
      };
    }

    getPgnTag(text, tagName) {
      if (!text) return null;
      const m = new RegExp('\\[\s*' + this.escapeRegex(tagName) + '\\s+"([^"]+)"\s*\\]').exec(text);
      return m && m[1];
    }

    announce = this.debounce((text, duration, date, parentSelector) => {
      this.announceDirect({
        msg: text,
        duration: duration,
        date: date,
        parentSelector: parentSelector
      });
    }, 1000);

    announceDirect = (d) => {
      const $ = this.$;
      let timeout;
      const kill = () => {
        if (timeout) this.global.clearTimeout(timeout);
        timeout = undefined;
        this.global.requestAnimationFrame(()=>$('#announce').remove());
      };
      $('#announce').remove();
      if (!d?.msg) return;
      $('<div id="announce" class="announce">')
        .append($('<span>').text(d.msg))
        .append(d.date ? $('<time class="timeago">').attr('datetime', d.date) : '')
        .append($('<div class="actions">').append($('<a class="close">').text('x').on('click', kill)))
        .appendTo($(d.parentSelector || 'body'));
      const duration = +d.duration || (d.date ? new Date(d.date).getTime() - Date.now() : 5000);
      timeout = this.global.setTimeout(kill, duration);
      if (d.date) {
        this.uiApi.initializeDom();
      }
    };

    timeout(ms) {
      return new Promise(resolve => this.global.setTimeout(resolve, ms));
    }

    escapeRegex = (text) => {
      if (text === undefined || text === null) return '';
      return text.replace(/[/\-\\^$*+?.()|[\]{}]/g, '\\$&');
    };

    isOptionSet = (optionValues, searchValue, defaultValue) => {
      if (optionValues === undefined || optionValues === null) return false;
      if (new RegExp(',\\s*' + this.escapeRegex(searchValue.toString()) + '\\s*,', 'i').test(',' + optionValues + ',')) return true;
      if (optionValues === true || optionValues === 'true') {
        if (searchValue === false || searchValue === 'false') return false;
        if (defaultValue && typeof(defaultValue) == 'string') return new RegExp(',\\s*' + this.escapeRegex(searchValue.toString()) + '\\s*,', 'i').test(',' + defaultValue + ',');
        return true;
      }
      return false;
    };

    getGameTime(timeControl, notPgn) {
      if (!timeControl) return '';
      const m = /^([\d\u00bc\u00bd]+)(?:\+(\d+))?$/.exec(timeControl);
      if (!m) return timeControl;
      let initial;
      switch (m[1]) {
        case '\u00bd': initial = 0.5; break;
        case '\u00bc': initial = 0.25; break;
        default: initial = +m[1]; break;
      }
      initial *= notPgn ? 60 : 1;
      const increment = m[2] ? +m[2] : 0;
      const time = initial + 40 * increment;
      if (!time) return timeControl;
      if (time >= 1500) return 'classical';
      if (time >= 480) return 'rapid';
      if (time >= 180) return 'blitz';
      if (time >= 30) return 'bullet';
      return 'ultrabullet';
    }

    async isAudioAllowed() {
      if (this.audioAllowed) return true;
      // TODO maybe readd when Chrome allows knowing if the 'sound' permission has been granted for the site
      //if (!navigator.userActivation.hasBeenActive) return false;
      const ac = new AudioContext();
      await this.timeout(10);
      const state = ac.state != 'suspended';
      this.audioAllowed = state;
      return state;
    }

    getTvOptions = () => {
      const $ = this.$;
      const isTv = this.location.isTvPage();
      const tvChannel = isTv && this.location.getTvChannel();
      const urlUser = this.location.getUrlUser();
      const analysisUrl = $('div.buttons a.analysis,.rbuttons-tag a.analysis').attr('href') || '';
      const mAnalysis = /^\/game\/(?<gameId>[^\/]+)\/?(?<isBlack>black)?/.exec(analysisUrl);
      const orientation = $('.main-board > .cg-wrap').is('.orientation-black') ? 'black' : 'white';
      return {
        isTv: isTv,
        isUserTv: isTv && !!urlUser,
        user: isTv && urlUser,
        channel: !urlUser && this.location.getTvChannel(),
        gameId: mAnalysis?.groups?.gameId,
        orientation: orientation,
        isBlack: mAnalysis?.groups?.isBlack
      };
    };

    getNodeComment(node) {
      const userId = this.getUserId();
      const comment = (node?.comments || []).find(c => c?.by?.id.toLowerCase() == userId?.toLowerCase())?.text;
      return comment;
    }

    getNodeCommentsText(node) {
      const commentText = (node?.comments || []).map(c => c.text).join('\r\n');
      return commentText;
    }

    saveComment = (text, path, chapterId) => {
      const analysis = this.lichess?.analysis;
      if (!chapterId) chapterId = analysis.study.currentChapter().id;
      if (!path) path = analysis.path;
      analysis.study.makeChange('setComment',
        {
          ch: chapterId,
          path: path,
          text
        });
    };

    isCommented(node) {
      return !!node.comments?.length;
    }

    isLastInLine(node) {
      return !node.children?.length;
    }

    getNodePosition(node) {
      return this.getFenPosition(node.fen);
    }

    getFenPosition(fen) {
      // position identity is board + side to move + castling + en-passant; counting the
      // two fields back from the end dropped the castling and en-passant fields whenever
      // the move counters were missing (issue #1816)
      const fields = String(fen ?? '').split(' ');
      return fields.slice(0, Math.min(4, fields.length)).join(' ');
    }

    treeviewVisibleCache = {
      time: 0,
      value: true
    };
    isTreeviewVisible = (forced) => {
      const $ = this.$;
      const document = this.global.document;
      const now = Date.now();
      if (forced || now - this.treeviewVisibleCache.time > 100) {
        this.treeviewVisibleCache={
          time: now,
          value: !!document.querySelector('div.tview2')
        };
      }
      return this.treeviewVisibleCache.value;
    };

    rectIntersection = (r1, r2) => {
      const intersection = Math.max(0, Math.min(r1.x + r1.width, r2.x + r2.width) - Math.max(r1.x, r2.x)) * Math.max(0, Math.min(r1.y + r1.height, r2.y + r2.height) - Math.max(r1.y, r2.y));
      const minArea = Math.min(r1.width * r1.height, r2.width * r2.height);
      return minArea ? intersection / minArea : 0;
    };

    inViewport = (element, forced) => {
      if (!element) return 0;
      if ('length' in element) element = element[0];
      if (!element) return 0;
      if (this.global.document.readyState != 'complete') return 1;
      if (this.global.document.hidden) return 0;
      if (!element.isConnected) return 0;

      if (!forced) return 1; // this is too expensive

      const calculateViewport = ()=>{
        if (this.traverseState?.nodeIndex > 1000) return element.parentNode ? 1 : 0; // for large studies, stop caring about this

        if (element.checkVisibility) {
          if (!element.checkVisibility({ visibilityProperty: true, opacityProperty:true })) return 0;
        } else {
          if (!element.offsetParent && $(element).css('position') != 'fixed') return 0;
        }
        const rect = element.getBoundingClientRect();
        const port = new DOMRect(0, 0, $(this.global).width(), $(this.global).height());
      
        return this.rectIntersection(rect, port);
      };

      const result = calculateViewport();
      element.__inViewport = {
        time: Date.now(),
        value: result
      };
      return result;
    };

    scrollIntoViewIfNeeded = (selector) => {
      const $ = this.$;
      $(selector).each((i,elem)=>{
        if (elem.scrollIntoViewIfNeeded) {
          elem.scrollIntoViewIfNeeded();
        } else {
          if (!this.inViewport(elem, true)) {
            elem.scrollIntoView();
          }
        }
      });
    }

    computeCollapsedRegex = () => {
      const $ = this.$;
      const container = $('div.analyse__moves');

      const collapsedPaths = [];
      $('lines.collapsed', container).each((i, e) => {
        let interrupt = false;
        let $e = $(e);
        if ($e.parent().is('interrupt')) {
          $e = $e.parent();
          interrupt = true;
        }
        $e = $e.prev('move');
        if ($e.is('.empty')) $e = $e.prev('move');
        const p = $e.attr('p');
        if (p) {
          collapsedPaths.push(interrupt ? p.slice(0, -2) : p);
        }
      });
      $('move.lichessTools-bookmark.lichessTools-collapsed').each((i,e)=>{
        const p = $(e).attr('p');
        if (p) {
          collapsedPaths.push(p);
        }
      });
      const collapsedRegex = collapsedPaths.length
        ? new RegExp('^(' + collapsedPaths.map(p => this.escapeRegex(p)).join('|') + ')')
        : null;
      if (this.collapsedRegex?.source != collapsedRegex?.source) {
        this.collapsedRegex = collapsedRegex;
        this?.emitRedraw();
      }
      this.debug && this.global.console.debug('Computed collapsed regex');
    };
    computeCollapsedRegexDebounced = this.debounce(this.computeCollapsedRegex, 500);

    elementCache = new Map();
    resetCache = () => {
      const $ = this.$;
      this.elementCache.clear();
      const container = $('div.analyse__moves');

      $('move:not(.empty)', container).each((i, e) => {
        const p = e.getAttribute('p') || '';
        this.elementCache.set(p, e);
      });
      this.debug && this.global.console.debug('Element cache reset');
    };

    getElementForPath(path) {
      let elem = this.elementCache?.get(path);
      if (!this.inViewport(elem)) {
        if (!elem) {
          if (this.collapsedRegex?.test(path)) {
            this.debug && this.global.console.debug(path + ' is collapsed');
            this.computeCollapsedRegexDebounced();
            return;
          }
          this.computeCollapsedRegex();
          if (this.collapsedRegex?.test(path)) {
            this.debug && this.global.console.debug(path + ' is collapsed');
            return;
          }
        }
        if (!elem?.isConnected) {
          this.resetCache();
          elem = this.elementCache.get(path);
        }
      } else {
        if (this.debug && this.collapsedRegex?.test(path)) {
          if (!this.lichess.analysis.tree.pathIsMainline(path)) {
            this.global.console.debug('Elem for non mainline path ' + path + ' exists, but is marked as collapsed!');
          }
        }
      }
      if (path && !elem) {
        if (this.isTreeviewVisible(true)) {
          this.debug && this.global.console.warn('Could not find elem for path ' + path, this.location.href);
        }
      }
      return elem;
    }

    assertPathSet(node) {
      if (!node) return;
      if (node.path === undefined) {
        this.traverse();
      }
      if (node.path === undefined) throw new Error('Path for node ' + node.ply + ' ' + node.id + '( ' + node.san + ') not set!');
    }

    getElementForNode(node) {
      this.assertPathSet(node);
      const path = node.path || '';
      return this.getElementForPath(path);
    }

    traverse = (snode, func, forced) => {
      const lt = this;
      if (!snode) {
        snode = lt.lichess?.analysis?.tree.root;
        snode.depth = 0;
        this.isTreeviewVisible(true);
      }
      const state = {
        lastMoves: [],
        checks: [],
        positions: {},
        glyphs: {},
        branching: [],
        nodeIndex: +(snode?.nodeIndex) || 0
      };
      lt.traverseState = state;
      if (!snode) return;
      const nodes = [{
        node: snode,
        path: ''
      }];
      while (nodes.length) {
        let { node, path } = { ...nodes.shift() };
        if (!node) continue;
        path = (path || '') + node.id;
        node.path = path;
        node.nodeIndex = state.nodeIndex;
        state.nodeIndex++;
        if (node.comp) node.ltComp = true;
        if (!node.ltComp && (forced || this.isTreeviewVisible())) {
          node.isCommentedOrMate = this.isCommented(node) || LiChessTools.ChessMetrics.isSanMate(node);
          node.lt_position = this.getNodePosition(node);
          let pos = state.positions[node.lt_position];
          if (!pos) {
            pos = [];
            state.positions[node.lt_position] = pos;
          }
          pos.push(node);
          if (pos.length > 1) {
            for (const transpoNode of pos) {
              transpoNode.transposition = ()=>pos;
            }
          } else {
            node.transposition = null;
          }
          if (node.glyphs) {
            for (const glyph of node.glyphs) {
              const arr = state.glyphs[glyph.symbol] || [];
              arr.push(node);
              state.glyphs[glyph.symbol] = arr;
            }
          }
          if (this.isLastInLine(node)) {
            state.lastMoves.push(node);
          }
          if (LiChessTools.ChessMetrics.isSanCheck(node)) {
            state.checks.push(node);
          }
        }

        if (func) func(node, state);
        let first = true;
        let count = 0;
        for (const child of node.children) {
          child.depth = first ? node.depth : node.depth + 1;
          child.ltComp = node.ltComp;
          first = false;
          nodes.push({ node: child, path: path });
          if (!child.ltComp && !child.comp) count++;
        }
        if (count>1) {
          state.branching.push(node);
        }
      }
      return state;
    };

    getUserId = () => {
      return this.global.document.body?.dataset?.user;
    };

    userIdFromLink = (elem) => {
      const $ = this.$;
      const href = $(elem).attr('href');
      if (!href) return undefined;
      return /\/([^\/\?]*?)$/.exec(href)?.[1]?.toLowerCase();
    };

    findGlyphNode = (color, symbols) => {
      if (typeof symbols === 'string') symbols = [symbols];
      const analysis = this.lichess?.analysis;
      if (!analysis) return;
      const state = this.traverse();
      if (!state) return;
      const arr = [].concat.apply([], symbols.map(s => state.glyphs[s]).filter(a => !!a?.length));
      if (!arr.length) return;
      arr.sort((n1, n2) => n1.nodeIndex - n2.nodeIndex);
      const index = analysis.node.nodeIndex;
      const moverColor = color === 'white' ? 'white' : 'black';
      return arr.find(n => this.getMoverFromNode(n) === moverColor && n.nodeIndex > index)
        || arr.find(n => this.getMoverFromNode(n) === moverColor);
    };

    analysisRedraw = ()=>{
      const lt = this;
      const analysis = lt.lichess.analysis;
      if (!analysis) return;

      if (lt._inAnalysisRedrawTimeout || lt._inApplyOptions) {
        lt.global.clearTimeout(lt._inAnalysisRedrawTimeout);
        lt._inAnalysisRedrawTimeout = lt.global.setTimeout(()=>{
          lt.debug && lt.global.console.debug('Delayed analysis redraw');
          analysis.redraw();
          lt._inAnalysisRedrawTimeout = 0;
        },100);
        return;
      }
      lt._inAnalysisRedrawTimeout = -1;
      try {
        lt.debug && lt.global.console.debug('Direct analysis redraw');
        analysis.redraw();
      } finally {
        lt._inAnalysisRedrawTimeout = 0;
      }
    };

    jumpToGlyphSymbols = (symbols, side) => {
      const analysis = this.lichess?.analysis;
      if (!analysis) return;
      let color = 'white';
      if (['undefined', 'boolean'].includes(typeof side)) {
        color = analysis.getOrientation();
        if (side) {
          color = color == 'black' ? 'white' : 'black';
        }
      } else {
        color = side;
      }
      const node = this.findGlyphNode(color, symbols);
      if (!node) return;
      this.assertPathSet(node);
      analysis.userJumpIfCan(node.path);
      this.analysisRedraw();
    };

    getPositionFromFen = (fen, deep) => {
      if (!fen) return;
      let result = fen.split(' ').slice(0, (deep ? 4 : 2)).join('')
                      .replaceAll('/', '')
                      .replaceAll(/,.*$/g,'');
      
      return result;
    };

    getTurnFromFen = (fen) => {
      if (!fen) return;
      const field = String(fen).trim().split(/\s+/)[1];
      if (field === 'w' || field === 'b') return field === 'w' ? 'white' : 'black';
    };

    getTurnFromPly = (ply) => Number.isInteger(ply) ? (ply % 2 ? 'black' : 'white') : null;

    getTurnFromNode = (node) => node?.fen
      ? this.getTurnFromFen(node.fen) || this.getTurnFromPly(node.ply)
      : this.getTurnFromPly(node?.ply);

    getMoverFromNode = (node) => this.getOppositeTurn(this.getTurnFromNode(node));

    getOppositeTurn = (turn) => turn === 'white' ? 'black' : 'white';

    getTurnSign = (turn) => turn === 'black' ? -1 : 1;

    getMoveNumber = (ply) => Math.floor((ply + 1) / 2);

    getSanPrefix = (ply, separator) => `${Math.floor((ply + 1) / 2)}${ply % 2 === 1 ? '.' : '...'}${separator ?? ''}`;

    getMoveColor = (moveIndex) => moveIndex % 2 ? 'white' : 'black';

    getPositionFromBoard = (el, asFen) => {
      if (!el) return;
      const $ = this.$;
      const map = {
        'king': 'k',
        'queen': 'q',
        'rook': 'r',
        'bishop': 'b',
        'knight': 'n',
        'pawn': 'p'
      }
      const elem = $(el).is('cg-container')
        ? el
        : $(el).find('cg-container')[0]
      const container = $(elem);
      if (!container.length || !this.inViewport(container)) return;

      const orientation = container.closest('.cg-wrap').is('.orientation-black') ? 'black' : 'white';
      const getKey = orientation == 'white'
        ? res => res.x + ',' + res.y
        : res => (7 - res.x) + ',' + (7 - res.y);

      const lastMove = {};
      let width = null;
      let parentOffset = null;
      $('square.last-move:not([style*="hidden"],[style*="display: none"])', container).each((i, s) => {
        let res;
        let key;
        if (s.cgKey) {
          res = {
            x: 104 - s.cgKey.charCodeAt(0),
            y: s.cgKey.charCodeAt(1) - 49
          };
          key = (7 - res.x) + ',' + (7 - res.y);
        } else {
          width = container.width() / 8;
          parentOffset = container.offset();
          const offset = $(s).offset();
          res = {
            x: Math.round((offset.left - parentOffset.left) / width),
            y: Math.round((offset.top - parentOffset.top) / width)
          };
          key = getKey(res)
        }
        lastMove[key] = true;
      });

      const positionKey = this.global.JSON.stringify(lastMove);
      const cacheKey = '__lastPositionKey'+(asFen?'_f':'');
      if (container.prop(cacheKey)===positionKey) {
        return container.prop(`__lastPosition`);
      }

      let turn = '';
      const pieceDict = {};
      $('piece:not(.fading)', container).each((i, p) => {
        const piece = $(p);
        let res;
        let key;
        if (p.cgKey) {
          res = {
            x: 104 - p.cgKey.charCodeAt(0),
            y: p.cgKey.charCodeAt(1) - 49
          };
          key = (7 - res.x) + ',' + (7 - res.y);
        } else {
          if (!width) width = container.width() / 8;
          if (!parentOffset) parentOffset = container.offset();
          const offset = piece.offset();
          res = {
            x: Math.round((offset.left - parentOffset.left) / width),
            y: Math.round((offset.top - parentOffset.top) / width)
          };
          key = getKey(res);
        }
        const type = Array.from(p.classList).find(c => !['black', 'white'].includes(c));
        res.p = map[type];
        if (piece.is('.white')) {
          res.p = res.p?.toUpperCase();
          if (lastMove[key]) turn = 'black';
        } else
          if (piece.is('.black')) {
            if (lastMove[key]) turn = 'white';
          }
        if (res.p) pieceDict[key] = res;
      });
      if (!turn) {
        if (lastMove['4,7'] && (lastMove['0,7'] || lastMove['7,7'])) {
          turn = 'black';
        } else
          if (lastMove['4,0'] && (lastMove['0,0'] || lastMove['7,0'])) {
            turn = 'white';
          }
      }

      let pos = '';
      let s = 0;
      const putEmpties = () => {
        if (!s) return;
        pos += s;
        s = 0;
      };
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const key = x + ',' + y;
          const p = pieceDict[key]?.p;
          if (p) {
            putEmpties();
            pos += p;
          } else {
            s++;
          }
        }
        putEmpties();
        if (asFen && y < 7) pos += '/';
      }
      if (asFen) pos += ' ';
      if (!turn) {
        const maybeTurn = Array.from($('.copyables input'))
          .map(el => {
            const text = $(el).val();
            const m = /^\s*[rnbqkpRNBQKP1-8\/]+ ([wb])/.exec(text);
            return m && m[1];
          })
          .find(t => t);
        if (maybeTurn) {
          turn = maybeTurn;
        } else {
          turn = 'white';
        }
      }
      pos += turn[0];

      container.prop('__lastPosition',pos);
      container.prop(cacheKey,positionKey);

      return pos;
    };


    fenToBoard = new LiChessTools.MaxSizedMap(10000);
    getBoardFromFen = fen => {
      if (!fen) return null;
      const co = LiChessTools.chessopsModule;
      if (!co?.fen?.parseBoardFen) return null;
      let result = this.fenToBoard.get(fen);
      if (result) return result.clone();
      try {
        const parsed = co.fen.parseBoardFen(String(fen).split(' ')[0]);
        result = parsed && typeof parsed.unwrap === 'function' ? parsed.unwrap() : parsed;
        if (!result) return null;
        this.fenToBoard.set(fen, result);
        return result.clone();
      } catch (e) {
        return null;
      }
    };

    getFenFromBoard = (board) => {
      if (!board) return '';
      const co = LiChessTools.chessopsModule;
      if (co?.fen?.makeBoardFen) return co.fen.makeBoardFen(board);
      let fen = '';
      const letters = { king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p' };
      for (let r = 7; r >= 0; r--) {
        let emptyCount = 0;
        for (let f = 0; f < 8; f++) {
          const piece = board.get(r * 8 + f);
          if (!piece) {
            emptyCount++;
          } else {
            if (emptyCount > 0) {
              fen += emptyCount;
              emptyCount = 0;
            }
            const ch = letters[piece.role];
            fen += piece.color === 'white' ? ch.toUpperCase() : ch;
          }
        }
        if (emptyCount > 0) {
          fen += emptyCount;
        }
        if (r > 0) {
          fen += '/';
        }
      }
      return fen;
    };

    makeSvg = (svgText, chessground) => {
      return {
        html: svgText
        //,center: 'orig'
      };
    }

    getChessground = ()=>{
      const lt = this;
      return lt.lichess?.analysis?.chessground;// || lt.uiApi.chessground();
    };

    isIOS = () => {
      return /iPhone|iPod|iPad|Macintosh/.test(navigator.userAgent);
    };

    speechVolume = 0.7;
    speechRate = null;
    speechVoiceIndex = undefined;
    speak = async (text, options) => {
      let volume = +options?.volume;
      if (Number.isNaN(volume)) {
        volume = this.soundVolume == undefined
                   ? this.speechVolume
                   : this.soundVolume/100;
      }
      options = {
        volume: volume,
        voiceIndex: options?.voiceIndex === undefined ? this.speechVoiceIndex : options.voiceIndex,
        translated: !!options?.translated,
        rate: options?.rate || this.speechRate || +this.storage.get('speech.rate') || 1
      };
      const console = this.global.console;
      try {
        const msg = new SpeechSynthesisUtterance(text);
        msg.volume = options.volume;
        msg.lang = options.translated ? document.documentElement.lang : 'en-US';
        msg.rate = options.rate;
        if (options.voiceIndex !== undefined) {
          const voices = this.global.speechSynthesis?.getVoices();
          if (voices) msg.voice = voices[options.voiceIndex];
        }
        if (!this.isIOS()) {
          // speech events are unreliable on iOS, but iphones do their own cancellation
          const sound = this.lichess?.sound;
          msg.onstart = () => sound?.listeners.forEach(l => l('start', text));
          msg.onend = msg.onerror = () => sound?.listeners.forEach(l => l('stop'));
        }
        this.global.speechSynthesis?.speak(msg);
        return new Promise(resolve => {
          msg.onend = msg.onerror = () => {
            resolve();
          }
        });
      } catch (e) {
        console.debug('Speech error:', e);
      }
    };
    stopSpeaking = ()=>{
      this.global.speechSynthesis.cancel();
    };

    getSpeakableText = (text,options)=>{
      options ||= {};

      const urlRegex = /(\b(https?|ftp|file):\/\/[-A-Z0-9+&@#\/%?=~_|!:,.;]*[-A-Z0-9+&@#\/%=~_|])/ig;
      const regChessMove = /(?<number>\d+\.\s?(\.\.)?\s*)?(?<move>\b((?<castle>[0O]-[0O](-[0O])?)|(?<piece>[NBRQK\u2654\u2655\u2656\u2657\u2658])?(?<p1>([a-h])?([1-8])?(x)?([a-h][1-8]))(=(?<promotion>[NBRQK\u2654\u2655\u2656\u2657\u2658]))?)(?<p2>\+|#)?)(?<glyph>[!\?]{1,2})?/g;
      const pieces = {
        'p':'pawn',
        'n':'knight',
        'b':'bishop',
        'r':'rook',
        'q':'queen',
        'k':'king'
      };
      const annotations = {
        '!':'good move',
        '?':'mistake',
        '!!':'brilliant',
        '??':'blunder',
        '?!':'inaccuracy',
        '!?':'interesting'
      };
      const unicode = {
        '\u2654': 'white king',
        '\u2655': 'white queen',
        '\u2656': 'white rook',
        '\u2657': 'white bishop',
        '\u2658': 'white knight',
        '\u2659': 'white pawn',
        '\u265A': 'black king',
        '\u265B': 'black queen',
        '\u265C': 'black rook',
        '\u265D': 'black bishop',
        '\u265E': 'black knight',
        '\u265F': 'black pawn'
      };

      text = (text||'').replaceAll(/(cls|bkm|prc|rnd):([^\s]*)\s*/gi,'');
      const withColors = options.pieceColors !== false;
      for (const ch in unicode) {
        const uname = withColors ? unicode[ch] : unicode[ch].replace(/^(white|black) /,'');
        text = text.replaceAll(ch, uname+', ');
      }
      if (options?.stripEmoji) {
        text = text.replaceAll(/\p{Extended_Pictographic}+/ugi,' ');
      }
      text = text.replaceAll(/e\.\s*p\./gi,'un phsaant');
      text = text.replaceAll(/(\d+)-(\d+)/gi,'$1, $2');
      text = text.replaceAll(/(\d+)\s+-\s+(\d+)/gi,'$1, $2');
      text = text.replaceAll(urlRegex,(m)=>{
        const url = new URL(m);
        const host = url.host
                        .replaceAll(/youtu.be/gi,'youtube')
                        .replaceAll(/(^www\.|\.com$|\.org|\.net$|\.co\.\w+$)/gi,'');
        return host+' URL ';
      });
      if (options.dotDecimalWord) text = text.replaceAll(/\b(\d+)\.(\d+)/g,'$1point$2');
      if (options.periodsToCommas) text = text.replaceAll(/[\r\n.]+/g,',');
      text = text.replaceAll(/#(?<black>-)?(?<moves>\d+)/gi,(...args)=>{
        const m = args.at(-1);
        return 'mate in '+m.moves+' for '+(m.black?'black':'white');
      });
      let firstMovePlaced = false;
      text = text.replaceAll(regChessMove,(...arr)=>{
        const result = [];
        const g = arr.at(-1);
        let m;
        if (g.number) {
          const num = /\d+/.exec(g.number)[0];
          result.push(num);
          if ([...g.number.matchAll(/\./g)].length==3) result.push(', black moves');
        }
        if (g.move) {
          let sanWords = g.move
            .split('')
            .map(c => {
              if (c === 'x') return 'takes';
              if (c === '+') return 'check';
              if (c === '#') return options?.briefMateWord?'mate':'checkmate';
              if (c === '=') return 'promotes to';
              if (c === '@') return 'at';
              if (c === '0') return 'O';
              const code = c.charCodeAt(0);
              if (code > 48 && code < 58) return c; // 1-8
              if (code > 96 && code < 105) return c.toUpperCase(); // a-h
              return pieces[c.toLowerCase()] ?? c;
            })
            .join(' ');
          if (options?.fileAid) sanWords = sanWords.replace(/A (?=\d)/g,'A-').replace(/A (?=[A-H] \d)/g,'A-');
          result.push(sanWords);
        }
        if (g.glyph) {
          const ann = g.name || annotations[g.glyph];
          if (ann) result.push(', '+ann);
        }
        return result.join(' ')
            .replace('O - O - O', options?.castlePhrase!==false?'long castle':'castles long')
            .replace('O - O', options?.castlePhrase!==false?'short castle':'castles')
            .replace(/^A /, '"A"') // "A takes" & "A 3" are mispronounced
            .replace(/(\d) E (\d)/, '$1,E $2') // Strings such as 1E5 are treated as scientific notation
            .replace(/C /, 'c ') // Capital C is pronounced as "degrees celsius" when it comes after a number (e.g. R8c3)
            .replace(/F /, 'f ') // Capital F is pronounced as "degrees fahrenheit" when it comes after a number (e.g. R8f3)
            .replace(/(\d) H (\d)/, '$1H$2') // "H" is pronounced as "hour" when it comes after a number with a space (e.g. Rook 5 H 3)
            .replace(/(\d) H (\d)/, '$1H$2')
            + (options?.glyphsAfterMove && !firstMovePlaced ? (firstMovePlaced = true, ', \u0001') : ', ');
      });
      if (options.readAnnotations && (options.glyphs?.length || options.isCheck || options.isMate)) {
        const additional = (options.glyphs || [])
          .map(g=>{
            let name = g.name;
            if (name?.toLowerCase() == 'dubious move' && !options.keepDubiousMoveName) name='inaccuracy';
            return name || annotations[g.symbol]
          })
          .concat([
            options.isCheck?'check':'',
            options.isMate?(options?.briefMateWord?'mate':'checkmate'):''
          ])
          .filter(g=>g)
          .filter(g=>!text.toLowerCase().includes(g.toLowerCase()))
          .join(', ');
        if (!text) {
          text = additional;
        } else if (additional && !text.toLowerCase().includes(additional.toLowerCase())) {
          if (options?.glyphsAfterMove && text.includes('\u0001')) {
            text = text.replace('\u0001', additional + ', ');
          } else if (options?.glyphsAfter) {
            text = `${text.replace(/, $/,'')}, ${additional}`;
          } else {
            text = `${additional}, ${text}`;
          }
        }
      }

      text = text.replaceAll(/lichess/gi,'lee chess');
      return text.replaceAll('\u0001','');
    };

    play = async (path, volume) => {
      const sound = await this.lichess.sound.load(path, this.lichess.sound.url(path));
      volume = +volume;
      if (Number.isNaN(volume)) {
        volume = this.soundVolume == undefined
                   ? 0.7
                   : this.soundVolume/100;
      }
      await sound.play(this.lichess.sound.getVolume() * volume);
    };

    isDark = () => {
      const $ = this.$;
      const html = $.cached('html');
      if (html.is('.light')) return false;
      if (html.is('.dark')) return true;
      return this.global.matchMedia && this.global.matchMedia('(prefers-color-scheme: dark)').matches;
    };

    random = () => {
      if (!this.global.crypto) {
        return this.global.Math.random();
      }
      const arr = new Uint32Array(2);
      this.global.crypto.getRandomValues(arr);
      const m = (arr[0] * 0x100000) + (arr[1] >>> 12);
      return m * 2.220446049250313e-16; // 1 / 2^52
    };

    range = (start, end, step) => {
      if (start == end) return [start];
      if (!step) step = end>start ? 1 : -1;
      return Array.from(
        { length: this.global.Math.floor((end - start) / step) + 1 },
        (_, i) => start + i * step
      );
    };

    hash = (text) => {
      let hval = 0x811c9dc5;
      if (!text) return hval;
      for (let i = 0; i < text.length; i++) {
        hval = hval ^ (text.charCodeAt(i));
        hval += (hval << 1) + (hval << 4) + (hval << 7) + (hval << 8) + (hval << 24);
      }
      return (hval >>> 0).toString(16);
    }

    randomToken = () => {
      const crypto = this.global.crypto;
      if (crypto) {
        try {
          const data = crypto.getRandomValues(new Uint8Array(9));
          return btoa(String.fromCharCode(...data)).replace(/[/+]/g, '_');
        } catch (_) { };
      }
      return this.global.Math.random().toString(36).slice(2, 12);
    };

    arrayShuffle = (array) => {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
    };

    jsonParse = (funcOrText, defaultValue) => {
      const console = this.global.console;
      let json = 'unknown';
      try {
        json = typeof funcOrText == 'function'
          ? funcOrText()
          : funcOrText;
        if (!json || json === 'undefined') return defaultValue;
        const result = this.global.JSON.parse(json);
        return result || defaultValue;
      } catch (ex) {
        console.warn('Error parsing JSON: ', json, ex);
        return defaultValue;
      }
    };

    ndjsonParse = (funcOrText, defaultValue) => {
      const console = this.global.console;
      let json = 'unknown';
      try {
        json = typeof funcOrText == 'function'
          ? funcOrText()
          : funcOrText;
        if (!json || json === 'undefined') return defaultValue;
        const result = json.split(/\r?\n/).filter(s => s?.trim()).map(s => this.global.JSON.parse(s));
        return result || defaultValue;
      } catch (ex) {
        console.warn('Error parsing JSON: ', json, ex);
        return defaultValue;
      }
    };

    dateParseUTC = (text) => {
      if (!text) return 0;
      const isUtc = text.endsWith('Z');
      const localDate = new this.global.Date(text);
      if (isUtc) return localDate;
      return +this.global.Date.UTC(
        localDate.getFullYear(),
        localDate.getMonth(),
        localDate.getDate(),
        localDate.getHours(),
        localDate.getMinutes(),
        localDate.getSeconds(),
        localDate.getMilliseconds()
      );
    };

    getColor = (text) => {
      const m = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})?$/.exec(text);
      const parseInt = this.global.parseInt;
      return {
        R: parseInt(m[1], 16),
        G: parseInt(m[2], 16),
        B: parseInt(m[3], 16),
        A: m[4] ? parseInt(m[4], 16) : 255
      };
    };

    getGradientColor = (q, gradient) => {
      let prev = null;
      for (const gr of gradient) {
        if (!prev) {
          prev = gr;
          if (q<prev.q) break;
        }
        if (q >= prev.q && q <= gr.q) {
          const c1 = this.getColor(prev.color);
          const c2 = this.getColor(gr.color);
          const localQ = gr.q == prev.q ? 0.5 : (q - prev.q) / (gr.q - prev.q);
          const color = '#' + Math.round(c1.R + (c2.R - c1.R) * localQ).toString(16).padStart(2, '0')
            + Math.round(c1.G + (c2.G - c1.G) * localQ).toString(16).padStart(2, '0')
            + Math.round(c1.B + (c2.B - c1.B) * localQ).toString(16).padStart(2, '0')
            + Math.round(c1.A + (c2.A - c1.A) * localQ).toString(16).padStart(2, '0');
          return color;
        }
        prev = gr;
      }
      return prev?.color;
    };

    loadCss = (key)=>{
      const lt = this;
      const asset = lt.lichess.asset;
      if (asset.loadCssPath) {
        return asset.loadCssPath(key);
      } else {
        return asset.loadCss({key});
      }
    };

    clone = (obj) => {
      if (!obj) return obj;
      return this.global.JSON.parse(this.global.JSON.stringify(obj));
    };

    isGamePlaying() {
      return this.lichess.analysis?.ongoing || this.lichess.analysis?.study?.practice;
      /*const game = this.lichess.analysis?.data?.game;
      if (!game) return false;
      if (game.id=='synthetic') return false;
      if (game.status.id>20) return false;
      return true;*/
    }

    assetUrl(url) {
      const func = this.lichess.asset.url.bind(this.lichess);
      return func(url);
    }

    isTouchDevice() {
      return !this.global.matchMedia('(hover: hover) and (pointer: fine)').matches;
    }

    isMobile() {
      const $ = this.$;
      return $('body').is('.mobile');
    }

    addRetries = (obj, key, maxRetries) => {
      const lt = this;
      const original = obj[key];
      if (typeof original !== "function") {
        throw new Error("Key must point to a function");
      }

      let delayMs = 100;
      obj[key] = async function (...args) {
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
          try {
            const result = original.apply(this, args);
            delayMs = 100;
            return await Promise.resolve(result);
          } catch (err) {
            if (attempt === maxRetries) {
              throw err;
            }
            await lt.timeout(delayMs);
            delayMs *= 2;
          }
        }
      };
      obj[key].__originalFunction = original;
    };

    tools = [];
    loadTool(toolClass) {
      const setTimeout = this.global.setTimeout;
      const console = this.global.console;
      if (!toolClass) {
        console.warn('No tool class to load.');
        return;
      }
      try {
        const tool = new toolClass(this);
        this.tools.push(tool);
        this.tools[toolClass.name] = tool;
        if (tool.intl) {
          for (const lang in tool.intl) {
            let existingLang = this.intl[lang];
            if (!existingLang) {
              existingLang = {};
              this.intl[lang] = existingLang;
            }
            const toolLang = tool.intl[lang];
            for (const key in toolLang) {
              if (existingLang[key] === undefined) {
                existingLang[key] = toolLang[key];
              } else if (existingLang[key] != toolLang[key]) {
                this.global.console.warn('Translation key '+key+' used for different texts');
              }
            }
          }
        }
        if (tool.dependencies) {
          for (const name of tool.dependencies) {
            const toolName = LiChessTools.Tools[name]?.name;
            if (!toolName || !this.tools[toolName]) throw new Error('Tool ' + tool.name + ' has a dependency on ' + name + ' which was not loaded');
          }
        }
      } catch (e) {
        setTimeout(() => { throw e; }, 100);
      }
    }

    async init() {
      const $ = this.$;
      $('html').attr('data-page-href',this.location.href);
      this.api.init();
      const setTimeout = this.global.setTimeout;
      const setInterval = this.global.setInterval;
      const clearInterval = this.global.clearInterval;
      const console = this.global.console;
      const document = this.global.document;
      this.global.addEventListener('pagehide', () => {
        this.net.storeLog();
      });
      // The title of a tool page has to be in place before the title of Lichess's 404
      // shell paints in the tab, so it goes in here, before the options wait for a store.
      for (const tool of this.tools) {
        tool?.guardPageTitle?.();
      }
      this.currentOptions = await this.getOptions(true);
      let totalCount = 0;
      let endedCount = 0;
      for (const tool of this.tools) {
        if (!tool?.init) continue;
        totalCount++;
        try {
          // init all tools at the same time, don't await
          tool.init()
            .catch(e => { setTimeout(() => { throw e; }, 100); })
            .finally(()=>{ endedCount++; });
        } catch (e) {
          endedCount++;
          setTimeout(() => { throw e; }, 100);
        }
      }
      const checkBody = ()=>{
        if (this.currentOptions?.enableLichessTools === false) {
          clearInterval(bodyInterval);
          return;
        }
        if (!document.body) return;
        const body = $(document.body);
        for (const tool of this.tools) {
          const cls = tool._initClassName;
          if (!cls) continue;
          tool._initClassName = null;
          body.addClass(cls);
          if (+tool._initClassTimeout) {
            setTimeout(()=>body.removeClass(cls),tool._initClassTimeout);
          }
        }
        if (endedCount == totalCount) clearInterval(bodyInterval);
      };
      const bodyInterval = setInterval(checkBody,10);
      checkBody();
    }

    async start(lichess) {
      performance.mark('LiChessTools.start');
      if (!lichess) return;
      this.lichess = lichess;
      await lichess.load;
      const age = lichess.info?.date
        ? (Date.now() - new Date(lichess.info.date).getTime()) / 86400000
        : 0;
      let style = '';
      if (age<7) {
        const background = this.getGradientColor(age, [{ q: 0, color: '#FF0000' }, { q: 2, color: '#FF8000' }, { q: 5, color: '#FFFF00' }, { q: 8, color: '#808080' }]);
        const text = this.getGradientColor(age, [{ q: 0, color: '#FFFFFF' }, { q: 1.99, color: '#FFFFFF' }, { q: 2, color: '#000000' }]);
        style = background&&text ? 'background:'+background+'; color:'+text+';':'';
      }
      this.global.console.debug('%c site code age: ' + Math.round(age * 10) / 10 + ' days', style);
      await this.applyOptions();
      const debouncedApplyOptions = this.debounce(this.applyOptions, 250);
      this._reloadOptionsClean?.();
      this._reloadOptionsClean=this.storage?.listen('lichessTools.reloadOptions', () => {
        debouncedApplyOptions();
      });
      performance.mark('LiChessTools.end');
    }

    fireReloadOptions = (samePage) => {
      this.storage.fire('lichessTools.reloadOptions');
      if (samePage) {
        this.global.dispatchEvent( new Event('storage') );
      }
    };

    getDefaultOptions() {
      const options = {
        enableLichessTools: true,
        showOptionsTableInConsole: false
      };
      const isLoggedIn = !!this.getUserId();
      for (const tool of this.tools) {
        if (!tool.preferences) continue;
        for (const preference of tool.preferences) {
          const defaultValue = (!isLoggedIn && preference.defaultNotLoggedInValue !== undefined) ? preference.defaultNotLoggedInValue : preference.defaultValue;
          options[preference.name] = defaultValue;
        }
      }
      return options;
    }

    newerVersion(v1,v2) {
      if (!v1) return false;
      if (!v2) return true;
      const arr1 = v1.split('.');
      const arr2 = v2.split('.');
      const l = Math.max(arr1.length, arr2.length);
      for (let i=0; i<l; i++) {
        const sv1 = +arr1[i]||0;
        const sv2 = +arr2[i]||0;
        if (sv1<sv2) return false;
        if (sv1>sv2) return true;
      }
      return false;
    }

    upgradeOptions(options) {
      for (const tool of this.tools) {
        if (!tool.upgrades?.length) continue;
        const upgrades = tool.upgrades
                                .filter(u=>!u.type || u.type=='new')
                                .filter(u=>this.newerVersion(u.version,options.version));
        for (const upgrade of upgrades) {
          const pref = tool.preferences.find(p=>p.name == upgrade.name);
          if (!pref) {
            this.global.console.warn('Cannot find preference with name',upgrade.name);
            continue;
          }
          if (!this.isOptionSet(pref.defaultValue,upgrade.value)) {
            this.global.console.warn('Preference value',upgrade.name+'.'+upgrade.value,'is not enabled by default');
            continue;
          }
          let currentValue = options[upgrade.name];
          if (currentValue === true) {
            options[upgrade.name] = upgrade.value;
          } else {
            if (!this.isOptionSet(currentValue,upgrade.value)) {
              options[upgrade.name] = currentValue
                                  ? currentValue+','+upgrade.value
                                  : upgrade.value;
            }
          }
        }
      }
    }

    obsoleteOptions(options) {
      for (const tool of this.tools) {
        if (!tool.upgrades?.length) continue;
        const upgrades = tool.upgrades
                           .filter(u=>u.type=='obsolete')
                           .filter(u=>!this.newerVersion(u.version,options.version));
        for (const upgrade of upgrades) {
          const pref = tool.preferences.find(p=>p.name == upgrade.name);
          if (!pref) {
            this.global.console.warn('Cannot find preference with name',upgrade.name);
            continue;
          }
          let currentValue = options[upgrade.name];
          if (typeof currentValue == 'string' && this.isOptionSet(currentValue,upgrade.value)) {
            options[upgrade.name] = currentValue.split(/\s*,\s*/).filter(v=>v?.toString()!=upgrade.value).join(',');
          }
        }
      }
    }

    async getOptions(fromInit) {
      let options = this.global.localStorage.getItem('LiChessTools2.options');
      options = this.jsonParse(options);
      const defaults = this.getDefaultOptions();
      options = {
        loaded: !!options,
        ...defaults,
        ...options
      };
      options.getValue = function (optionName, optionValue) {
        if (!this.enableLichessTools) return false;
        return this[optionName]
      };
      if (!fromInit) {
        this.comm.send({ type: 'getVersion' },
          data=>{
            if (data?.version) {
              options.version = data.version;
              this._loadedVersion = true;
            }
            this.upgradeOptions(options);
          }).catch(e=>{
            console.warn('Error loading the extension version',e);
          });
      }
      return options;
    }

    applyOptions = async (options) => {
      const setTimeout = this.global.setTimeout;
      const console = this.global.console;
      if (options) {
        await this.saveOptions(options);
      }
      options = await this.getOptions();
      const enableTime = +(options['enableLichessTools.enableTime']||0);
      if (enableTime) {
        let saveOptions = false;
        if (options.enableLichessTools) {
          delete options['enableLichessTools.enableTime'];
          saveOptions = true;
        } else {
          if (Date.now()>enableTime) {
            console.log('Re-enabling LiChess Tools');
            options.enableLichessTools = true;
            delete options['enableLichessTools.enableTime'];
            saveOptions = true;
          }
        }
        if (saveOptions) {
          this.saveOptions(options);
        }
      }
      if (this.prevOptions === this.global.JSON.stringify(options)) {
        return;
      }
      this.prevOptions = this.global.JSON.stringify(options);
      this.currentOptions = options;
      this.$.cached('body').toggleClass('lichessTools', options.enableLichessTools);
      const group = options.getValue('showOptionsTableInConsole')
        ? console.group
        : console.groupCollapsed;
      group('Applying LiChess Tools options...');
      const totStart = performance.getEntriesByName('LiChessTools.start')[0].startTime;
      const perfData = [];
      this._inApplyOptions = true;
      for (const tool of this.tools) {
        if (tool.dependencies) {
          for (const name of tool.dependencies) {
            const toolName = LiChessTools.Tools[name]?.name;
            const dep = this.tools[toolName];
            if (!dep) throw new Error('Tool ' + tool.name + ' has a dependency on ' + name + ' which was not found');
            if (dep.start && !dep.ranStart) throw new Error('Tool ' + tool.name + ' has a dependency on ' + name + ' which was not started before it');
          }
        }
        if (!tool?.start) continue;
        try {
          const start = performance.now();
          await tool.start().catch(e => { setTimeout(() => { throw e; }, 100); });
          tool.ranStart = true;
          const end = performance.now();
          const duration = Math.round(end-start);
          if (this.debug) {
            console.debug(tool.name,duration+'ms','Tot:',Math.round(end-totStart)+'ms');
          }
          perfData.push({
            name: tool.name,
            startDuration: duration
          });
        } catch (e) {
          setTimeout(() => { throw e; }, 100);
        }
      }
      this._inApplyOptions = false;
      perfData.sort((a,b)=>a.startDuration-b.startDuration);
      if (!this.debug) this.arrayRemoveAll(perfData,p=>p.startDuration<100);
      if (perfData.length) {
        console.log('Tool load times:');
        console.table(perfData);
      }
      console.groupEnd();
    }

    async saveOptions(options) {
      this.obsoleteOptions(options);
      const optionsJson = this.global.JSON.stringify(options);
      this.global.localStorage.setItem('LiChessTools2.options', optionsJson);
    }
  }

  window.LiChessTools = LiChessTools;
})();