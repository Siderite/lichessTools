(() => {
  class FixChessgroundResizeTool extends LiChessTools.Tools.ToolBase {

    preferences = [
      {
        name: 'fixChessgroundResize',
        category: 'general',
        type: 'single',
        possibleValues: [false, true],
        defaultValue: true,
        advanced: true,
        hidden: true
      }
    ];

    intl = {
      'en-US': {
        'options.fixChessgroundResize': 'Fix Chessground resize'
      },
      'ro-RO': {
        'options.fixChessgroundResize': 'Resolv\u0103 redimensionarea Chessground'
      }
    }

    monitorElement = (element, callback, identity) => {
      const lt = this.lichessTools;
      const screen = lt.global.window;

      const getElementAndParents = (el) => {
        const arr = [el];
        let current = el.parentElement;
        while (current && current !== document) {
          arr.push(current);
          current = current.parentElement;
        }
        return arr;
      };

      const elemAndParents = getElementAndParents(element);

      const resizeObserver = new ResizeObserver(entries => {
        for (let entry of entries) {
          const { width, height } = entry.contentRect;
          callback({
            type: 'size',
            width,
            height,
            element: entry.target
          });
        }
      });

      const mutationObserver = new MutationObserver(mutations => {
        mutations.forEach(mutation => {
          callback({
            type: 'position',
            element: mutation.target,
            attribute: mutation.attributeName,
            value: mutation.target.getAttribute(mutation.attributeName)
          });
        });
      });

      // Re-anchor when this element or its slot in the tree stops being the
      // monitored one: a replacement anywhere up the chain detaches it, and a
      // move of the same element changes its parent.
      const anchorParent = element.parentElement;
      const identityObserver = new MutationObserver(() => {
        if (element.isConnected && element.parentElement === anchorParent) return;
        identity();
      });
      elemAndParents.slice(1).forEach(ancestor => identityObserver.observe(ancestor, {childList:true}));

      resizeObserver.observe(element);

      elemAndParents.forEach(parent => {
        mutationObserver.observe(parent, {
          attributes: true,
          attributeFilter: ['style', 'class']
        });
      });

      // Viewport changes move the board without touching any node attribute.
      const screenResize = () => callback({
        type: 'position',
        element: screen,
        attribute: 'viewport',
        value: (screen.innerWidth||0)+'x'+(screen.innerHeight||0)
      });
      if (screen) screen.addEventListener('resize', screenResize, {passive:true});

      // Return a cleanup function
      return () => {
        resizeObserver.disconnect();
        mutationObserver.disconnect();
        identityObserver.disconnect();
        if (screen) screen.removeEventListener('resize', screenResize);
      };
    }

    _prevSize = null;
    _prevRect = null;
    _lastElement = null;
    _lastAttribute = null;
    _lastValue = null;

    layoutMoveSearch = /(?:^|[;\s])(?:position|left|top|right|bottom|inset|width|height|margin|padding|transform|display|flex|grid|align|justify|order|float|clear|font|line|zoom)(?:-[a-z]+)*\s*:/i

    maybeMoved = (ev)=>{
      if (ev?.type != 'position') return false;
      if (!this._prevRect) return true;

      const same = ev.element === this._lastElement && ev.attribute === this._lastAttribute && ev.value === this._lastValue;
      this._lastElement = ev.element;
      this._lastAttribute = ev.attribute;
      this._lastValue = ev.value;
      if (same) return false;
      if (ev.attribute != 'style') return true;
      // An inline style taken away can undo layout rules, so it always counts.
      if (!ev.value) return true;
      // A style write that names no layout property cannot move the board.
      return this.layoutMoveSearch.test(ev.value);
    };

    fireResizeDirect = (ev)=>{
      const lt = this.lichessTools;
      const container = this.container;
      if (!this.board || !container || !container.length) return;
      let fireEvent = false;

      if (ev?.type=='size') {
        // The ResizeObserver entry carries the box, so no layout read is needed.
        const size = (ev.width||0)+'x'+(ev.height||0);
        if (size != this._prevSize) {
          fireEvent = !!this._prevSize;
          this._prevSize = size;
        }
      } else if (this.maybeMoved(ev)) {
        // One native read; only a plausible CSS change reaches this point.
        const box = this.board.getBoundingClientRect();
        if (!this._prevRect || box.left != this._prevRect.left || box.top != this._prevRect.top) {
          fireEvent = !!this._prevRect;
          this._prevRect = {left:box.left,top:box.top};
        }
      }

      if (fireEvent) {
        lt.debug && lt.global.console.debug('Firing board resize event');
        container.trigger('resize');
      }
    };
    fireResize = lichessTools.debounce(this.fireResizeDirect,200);

    checkBoardPosition = () => {
      try {
        if (this.inCheckBoardPosition) return;
        this.inCheckBoardPosition = true;
        const lt = this.lichessTools;
        if (lt.global.document.readyState != 'complete') {
          // Until the page is ready this is the only way to find the board.
          if (!this.interval) this.interval = lt.global.setInterval(this.checkBoardPosition, 500);
          return;
        }
        lt.global.clearInterval(this.interval);
        this.interval = null;
        const $ = lt.$;
        const element = $('.main-board cg-board')[0];
        if (element!==this.board) {
          lt.debug && lt.global.console.debug('Resetting board element');
          if (this.cleanup) this.cleanup();
          this.board = element;
          this.container = element ? $('.main-board cg-container') : null;
          this._prevSize = null;
          this._prevRect = null;
          this._lastElement = null;
          this._lastAttribute = null;
          this._lastValue = null;
          if (element) {
            // Seed the baseline once so the first observed change is a real compare.
            const seed = element.getBoundingClientRect();
            if (seed) this._prevRect = {left:seed.left,top:seed.top};
            this.cleanup = this.monitorElement(element, this.fireResize, this.checkBoardPosition);
          }
        }
        if (!this.board && !this.interval) {
          // No board on this page yet; keep looking until one shows up.
          this.interval = lt.global.setInterval(this.checkBoardPosition, 500);
        }
      } finally {
        this.inCheckBoardPosition=false;
      }
    }

    async start() {
      const lt = this.lichessTools;
      const value = lt.currentOptions.getValue('fixChessgroundResize');
      this.logOption('Fix Chessground resize', value);
      lt.global.clearInterval(this.interval);
      this.interval = null;
      if (!value) {
        if (this.cleanup) {
          this.cleanup();
          this.cleanup = null;
        }
        this.board = null;
        return;
      }
      this.checkBoardPosition();
    }
  }
  LiChessTools.Tools.FixChessgroundResize = FixChessgroundResizeTool;
})();
