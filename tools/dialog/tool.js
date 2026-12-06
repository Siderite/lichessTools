(() => {
  // Edges a dialog can grab: top and left edges stay at placement.
  const resizeEdges = ['e', 'se', 's', 'sw', 'w'];

  // Resize machine: edge strips, gesture gate, policy hooks, content floor.
  class DialogResize {
    constructor(dialog, policy, lichessTools) {
      this.dialog = dialog;
      this.policy = policy;
      this.lichessTools = lichessTools;
      this.gesture;
    }

    // The `.dialog-content` box the dialog box is built around.
    content() {
      return this.dialog.find('.dialog-content');
    }

    // One primary strip press opens one gesture and captures the pointer.
    start(event) {
      const lt = this.lichessTools;
      if (!event || !event.isPrimary || this.gesture) return;
      if (event.button !== 0 && event.button !== -1) return;
      const capture = lt.$(event.target);
      const edge = capture.attr('data-resize');
      if (!edge) return;
      const bounds = this.dialog[0]?.getBoundingClientRect?.();
      if (!bounds) return;
      const contentBox = this.content()[0]?.getBoundingClientRect?.();
      event.preventDefault?.();
      this.gesture = {
        edge,
        base: { left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height },
        floor: this.floor(),
        // The room the dialog keeps around its content: the box the gesture sizes is the dialog's,
        // and the content gets what is left inside it.
        pad: {
          x: Math.max(0, bounds.width - (contentBox?.width || bounds.width)),
          y: Math.max(0, bounds.height - (contentBox?.height || bounds.height)),
        },
        moved: false,
        capture,
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
      this.policy?.begin?.();
      capture[0]?.setPointerCapture?.(event.pointerId);
    }

    // Measured when a gesture opens, before the gesture sizes anything.
    floor() {
      const content = this.content()[0];
      if (!content) return;
      const dialogBounds = this.dialog[0]?.getBoundingClientRect?.() || { width: 0, height: 0 };
      const contentBounds = content.getBoundingClientRect?.() || { width: 0, height: 0 };
      const padX = Math.max(0, dialogBounds.width - contentBounds.width);
      const padY = Math.max(0, dialogBounds.height - contentBounds.height);
      let required = 0;
      if (content.style) {
        const previous = content.style.width;
        content.style.width = '0px';
        required = content.scrollWidth || 0;
        content.style.width = previous || '';
      }
      const overflowX = (content.scrollWidth || 0) - (content.clientWidth || 0);
      const width = Math.max(required, overflowX > 0 ? content.scrollWidth || 0 : 0) + padX;
      const scrollable = this.dialog.find('.scrollable').length > 0;
      return { width, height: scrollable ? 0 : contentBounds.height + padY };
    }

    // Grow a box back along the moved axis to its content floor.
    grow(rect, edge, floor) {
      if (!floor || !rect) return rect;
      const width = Math.max(rect.width, floor.width);
      const height = Math.max(rect.height, floor.height);
      return {
        left: edge?.includes('w') ? rect.left + rect.width - width : rect.left,
        top: rect.top,
        width,
        height,
      };
    }

    // Move only the grabbed edge of the base box.
    propose(base, dx, dy, edge) {
      let left = base.left;
      let right = base.left + base.width;
      let bottom = base.top + base.height;
      if (edge.includes('w')) left += dx;
      if (edge.includes('e')) right += dx;
      if (edge.includes('s')) bottom += dy;
      return { left, top: base.top, width: right - left, height: bottom - base.top };
    }

    // Write the dialog box, then size the content to the room left inside it.
    apply(rect) {
      this.lichessTools.placeDialog(this.dialog, rect);
      const content = this.content();
      const pad = this.gesture?.pad;
      if (!content.length || !pad) return;
      content.css({
        width: Math.max(0, rect.width - pad.x),
        height: Math.max(0, rect.height - pad.y),
      });
    }

    // Six pixels start the move; policy boxes are floored before applying.
    move(event) {
      const gesture = this.gesture;
      if (!gesture || !event || gesture.pointerId !== event.pointerId) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (!gesture.moved) {
        if (Math.hypot(dx, dy) < 6) return;
        gesture.moved = true;
        this.dialog.addClass('resizing');
      }
      let rect = this.grow(this.propose(gesture.base, dx, dy, gesture.edge), gesture.edge, gesture.floor);
      if (this.policy?.resize)
        rect = this.grow(this.policy.resize(rect, gesture.edge, dx, dy, gesture.base), gesture.edge, gesture.floor);
      if (!Number.isFinite(rect?.left) || !Number.isFinite(rect?.top) || !Number.isFinite(rect?.width) || !Number.isFinite(rect?.height)) return;
      this.apply(rect);
    }

    // Release lands the box, emits placement, and swallows the browser click.
    async end(event, emitPlacement) {
      if (!this.gesture || !event || this.gesture.pointerId !== event.pointerId) return;
      this.move(event);
      const gesture = this.gesture;
      this.clear();
      if (!gesture.moved) return;
      emitPlacement?.();
      const lt = this.lichessTools;
      const document = lt.global.document;
      const consumeClick = (ev) => {
        ev.preventDefault?.();
        ev.stopImmediatePropagation?.();
        document.removeEventListener('click', consumeClick, true);
      };
      document.addEventListener('click', consumeClick, true);
    }

    // Close a page-taken pointer without release signals.
    stop(event) {
      if (event && event.pointerId === this.gesture?.pointerId) this.clear();
    }

    clear() {
      const gesture = this.gesture;
      if (!gesture) return;
      this.gesture = undefined;
      this.dialog.removeClass('resizing');
      if (gesture.capture[0]?.hasPointerCapture?.(gesture.pointerId)) gesture.capture[0].releasePointerCapture(gesture.pointerId);
    }
  }

  class DialogTool extends LiChessTools.Tools.ToolBase {

    async createDialog(options) {
      const lt = this.lichessTools;
      const $ = lt.$;
      const lichess = lt.lichess;
      const document = lt.global.document;
      options = { closeButton: !options.noCloseButton, ...options };

      const dialogWrapper = await lt.uiApi.dialog.domDialog(options);
      const dialogElement = dialogWrapper.dialog;
      const dialog = $(dialogElement)
        .addClass('lichessTools-dialog');
      // Detaching instead of closing skips the style pass that a modal close forces over the
      // whole document. The teardown other code hangs off the close event still has to run, and
      // removal does not fire that event, so fire it at the element, then detach in case nothing
      // listened to it.
      dialogElement.dismissDialog = () => {
        dialogElement.dispatchEvent(new Event('close'));
        dialogElement.remove();
      };
      const view = dialog.find('.dialog-content');

      if (options.noCloseButton) {
        dialog.find('button.close-button').remove();
      }
      if (options.help) {
        $('<a class="help-button" aria-label="Help" target="_blank">')
          .attr('href', options.help)
          .attr('data-icon', lt.icon.InfoCircle)
          .appendTo(dialog.find('.close-button-anchor'));
      }

      const emitPlacement = lt.debounce(() => {
        const { left, top, width, height } = dialog[0].getBoundingClientRect();
        // Cash's `$(window)` answers the viewport; the global's own numbers are the same measure, read
        // where the factory already has the global.
        const windowHeight = lt.global.window?.innerHeight || 0;
        const windowWidth = lt.global.window?.innerWidth || 0;
        // The box the machine sized: the dialog's own border box, and the room the content was given
        // inside it. A content sized as a percentage of its parent only follows a parent that has a
        // size of its own, so a tool that re-opens a dialog needs both to put the size back.
        const content = dialog.find('.dialog-content');
        const contentBox = content.length ? content[0].getBoundingClientRect?.() : undefined;
        const data = { width: width + 'px', height: height + 'px' };
        if (contentBox) {
          data.contentWidth = contentBox.width + 'px';
          data.contentHeight = contentBox.height + 'px';
        }
        // The centre the dialog is placed by, from the edge the page put it on: Lichess centres a
        // dialog with left/top, so a dialog right of centre hands back the distance its centre sits
        // in from the right edge, which is where a `right` rule puts a centre the same way.
        const centreX = left + width / 2;
        const centreY = top + height / 2;
        if (centreX < windowWidth / 2) {
          data.left = centreX + 'px';
        } else {
          data.right = (windowWidth - centreX) + 'px';
        }
        if (centreY < windowHeight / 2) {
          data.top = centreY + 'px';
        } else {
          data.bottom = (windowHeight - centreY) + 'px';
        }
        lt.pubsub.emit('lichessTools.setDialogPlacement', data);
      },50);

      const header = await this.addHeader(dialog, options);
      await this.addDragBar(dialog, options, header, emitPlacement);

      await this.addResizeStrips(dialog, options, emitPlacement);
      dialog
        .on('close',()=>{
          lt.global.setTimeout(()=>dialog.remove(),100)
        });
      await this.addFitContentWatch(dialog, view);
      await this.addEscBlocker(dialog, options);

      return dialog[0];
    }

    // One box write: centre plus size, clearing the opposite edges and page min/max.
    placeDialog(dialog, rect) {
      const node = dialog.length ? dialog[0] : dialog;
      if (!node || !rect) return;
      const set = (name, value) => {
        if (node.style?.setProperty) node.style.setProperty(name, value);
        else node.style[name] = value;
      };
      set('left', rect.left + rect.width / 2 + 'px');
      set('top', rect.top + rect.height / 2 + 'px');
      set('width', rect.width + 'px');
      set('height', rect.height + 'px');
      set('right', 'unset');
      set('bottom', 'unset');
      set('min-width', 'auto');
      set('min-height', 'auto');
      set('max-width', 'none');
      set('max-height', 'none');
    }

    async addHeader(dialog, options) {
      if (options.header === undefined) return;
      const lt = this.lichessTools;
      const $ = lt.$;
      const header = $('<div class="dialog-header">')
        .insertBefore(dialog.find('.scrollable,.not-scrollable'));
      if (typeof(options.header) === 'string') {
        header.text(options.header);
      } else if (options.header) {
        header
          .empty()
          .append($(options.header));
      }
      return header;
    }

    async addDragBar(dialog, options, header, emitPlacement) {
      if (!header || options.noDrag) return;
      const lt = this.lichessTools;
      const $ = lt.$;
      const document = lt.global.document;
      header
        .addClass('draggable')
        .on('pointerdown', ev => {
          const rect = dialog[0].getBoundingClientRect();
          // Keep the press-space shift: pointer deltas are viewport deltas.
          const shiftX = ev.clientX - rect.x - rect.width/2;
          const shiftY = ev.clientY - rect.y - rect.height/2;
          let left = 0;
          let top = 0;

          const onMouseMove = (ev) => {
            left = ev.clientX - shiftX;
            top = ev.clientY - shiftY;
            dialog.addClass('dragged');
            lt.placeDialog(dialog, { left: left - rect.width / 2, top: top - rect.height / 2, width: rect.width, height: rect.height });
          };

          $(document).on('pointermove', onMouseMove);

          $(document).one('pointerup', () => {
            $(document).off('pointermove', onMouseMove);
            dialog
              .removeClass('dragged');
            emitPlacement();
          });
        });

      header.on('dragstart', () => false);
    }

    async addResizeStrips(dialog, options, emitPlacement) {
      if (!options.resizable) return;
      const lt = this.lichessTools;
      const $ = lt.$;
      const gesture = new DialogResize(dialog, options.resizable === true ? {} : options.resizable, lt);
      dialog
        .on('pointerdown', (ev) => gesture.start(ev))
        .on('pointermove', (ev) => gesture.move(ev))
        .on('pointerup', (ev) => gesture.end(ev, emitPlacement))
        .on('pointercancel', (ev) => gesture.stop(ev))
        .on('lostpointercapture', (ev) => gesture.stop(ev));
      for (const edge of resizeEdges) {
        dialog.append(
          $('<span class="dialog-resize">')
            .addClass('dialog-resize-' + edge)
            .attr('data-resize', edge)
            .on('dragstart', () => false)
        );
      }
    }

    // Firefox: keep the content height in sync while the dialog is not resizing.
    async addFitContentWatch(dialog, view) {
      let resizeInterval;
      dialog
        .on('toggle',(ev)=>{
          const lt = this.lichessTools;
          lt.global.clearInterval(resizeInterval);
          if (ev.newState === 'open') {
            resizeInterval = lt.global.setInterval(()=>{
              if (dialog.is('.resizing')) return;
              const scrollHeight = view.prop('scrollHeight')||0;
              if (scrollHeight) {
                const diff = scrollHeight-view.outerHeight();
                if (diff > 5) {
                  view.height(scrollHeight);
                }
              }
            },100);
          }
        });
    }

    // Escape suppression: capture-phase key handlers while the dialog is open.
    async addEscBlocker(dialog, options) {
      if (!options.noEscClose) return;
      const lt = this.lichessTools;
      const document = lt.global.document;
      dialog.attr('closedby', 'none');
      const escBlocker = (ev) => {
        if (!dialog[0]?.open) {
          detachEsc();
          return;
        }
        if (ev.key === 'Escape' || ev.keyCode === 27) {
          ev.preventDefault();
          ev.stopPropagation();
          ev.stopImmediatePropagation();
        }
      };
      const attachEsc = () => {
        document.addEventListener('keydown', escBlocker, true);
        document.addEventListener('keyup', escBlocker, true);
      };
      const detachEsc = () => {
        document.removeEventListener('keydown', escBlocker, true);
        document.removeEventListener('keyup', escBlocker, true);
      };
      dialog
        .on('toggle', (ev) => {
          if (ev.newState === 'open') attachEsc();
        })
        .on('close', () => detachEsc());
    }

    async init() {
      const lt = this.lichessTools;
      lt.dialog = this.createDialog.bind(this);
      lt.placeDialog = this.placeDialog.bind(this);
    }
  }
  LiChessTools.Tools.Dialog = DialogTool;
})();
