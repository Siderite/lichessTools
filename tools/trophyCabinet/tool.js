(() => {
  class TrophyCabinetTool extends LiChessTools.Tools.ToolBase {

    dependencies = ['Dialog'];

    preferences = [
      {
        name: 'trophyCabinet',
        category: 'appearance',
        type: 'single',
        possibleValues: [false, true],
        defaultValue: true,
        advanced: true
      }
    ];

    intl = {
      'en-US': {
        'options.appearance': 'Appearance',
        'options.trophyCabinet': 'Trophy cabinet',
        'trophyCabinetTitle': 'LiChess Tools - Trophy cabinet',
        'trophyCabinetHeader': 'Trophy cabinet',
        'lichessTrophiesHeader': 'Lichess trophies',
        'otherTrophiesHeader': 'Other trophies'
      },
      'ro-RO': {
        'options.appearance': 'Aspect',
        'options.trophyCabinet': 'Vitrin\u0103 trofee',
        'trophyCabinetTitle': 'LiChess Tools - vitrin\u0103 trofee',
        'trophyCabinetHeader': 'Vitrin\u0103 trofee',
        'lichessTrophiesHeader': 'Trofee Lichess',
        'otherTrophiesHeader': 'Alte trofee'
      }
    }

    // the hashed asset url answers the same path always, so it is worked out once and kept
    get defaultIconUrl() {
      if (!this._defaultIconUrl) {
        const lt = this.lichessTools;
        this._defaultIconUrl = lt.assetUrl('images/trophy/Gold-Cup.png');
      }
      return this._defaultIconUrl;
    }

    // the awards of the row that opened the cabinet, and the custom ones a tool adds once
    lichessTrophies = [];
    customTrophies = [];

    // the least awards a row needs for the fold to pay off; a custom trophy always draws the pill
    summaryMinCount = 5;
    // whether this row deserves the pill right now: enough awards, or a trophy another tool added
    summaryWorth = (awards,custom) => custom > 0 || awards + custom > this.summaryMinCount;

    // the parent keeps the selector off the awards of the site's own modal
    setTrophySummary = () => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      if (this._applyingTrophySummary) return;
      try {
        this._applyingTrophySummary = true;
        $('body .box__top > .trophies').each((i,e)=>{
          const packed = $(e);
          const custom = this.getCustomTrophyCount();
          const awards = packed.find('.trophy,.shield-trophy').length;
          let summary = packed.find('.lichessTools-trophySummary');
          if (!this.options.enabled || !this.summaryWorth(awards,custom)) {
            packed.removeAttrSafe('data-lt-trophies');
            summary.remove();
            return;
          }
          const count = awards + custom;
          packed.attrSafe('data-lt-trophies',count);
          if (!summary.length) {
            summary = $('<span class="lichessTools-trophySummary"><img class="lichessTools-trophyCup"/></span>')
              .appendTo(packed);
            summary.find('img').attrSafe('src',this.defaultIconUrl);
            summary.on('click',(ev)=>{
              ev.preventDefault();
              ev.stopPropagation();
              this.openTrophyCabinet(packed);
            });
          }
          summary
            .attrSafe('data-lt-trophies',count)
            .attrSafe('title',trans.noarg('trophyCabinetTitle'));
        });
      } finally {
        this._applyingTrophySummary = false;
      }
    };

    // the trophies of both sources, in the order the cabinet shows them
    getCabinetTrophies = () => this.lichessTrophies.concat(this.customTrophies);

    // the copies the custom trophies stand for, which is what the pill counts beside the awards
    getCustomTrophyCount = () => this.customTrophies.reduce((sum,trophy)=>sum+trophy.count,0);

    // whether any row on the page is due a pill; if none is the profile can show straight away
    summaryWorthwhile = () => {
      if (!this.options?.enabled) return false;
      const lt = this.lichessTools;
      const custom = this.getCustomTrophyCount();
      let worth = false;
      lt.$('body .box__top > .trophies').each((i,e)=>{
        if (this.summaryWorth(lt.$(e).find('.trophy,.shield-trophy').length,custom)) worth = true;
      });
      return worth;
    };

    // the door every trophy goes through; a disabled tool takes nothing, so callers never guard it
    addTrophy = (trophy,lichessTrophy) => {
      if (!this.options?.enabled || !trophy) return;
      const lt = this.lichessTools;
      const $ = lt.$;
      const node = lichessTrophy ? $(trophy.node || trophy) : undefined;
      if (lichessTrophy && !node.length) return;
      const icon = lichessTrophy ? undefined : trophy.icon;
      const iconUrl = lichessTrophy
        ? undefined
        : (trophy.iconUrl || (icon ? undefined : this.defaultIconUrl));
      const list = lichessTrophy ? this.lichessTrophies : this.customTrophies;
      const text = lichessTrophy
        ? (trophy.text || (node.attr('aria-label') || node.attr('title') || ''))
        : String(trophy.text ?? '');
      // a caller that names its kind keeps one chip for it, whatever game the link moves to
      const key = lichessTrophy
        ? undefined
        : (trophy.key ?? String(icon||'')+'|'+String(iconUrl||'')+'|'+text+'|'+String(trophy.linkUrl||''));
      if (!lichessTrophy) {
        for (const kept of list) {
          if (kept.key != key) continue;
          kept.count += Math.max(1,Number(trophy.count)||1);
          if (trophy.linkUrl) kept.linkUrl = trophy.linkUrl;
          this.setTrophySummary();
          this.scheduleCabinetRefresh();
          return;
        }
      }
      list.push({
        lichess: !!lichessTrophy,
        node,
        icon,
        iconUrl,
        text,
        title: lichessTrophy ? text : String(trophy.title ?? text),
        linkUrl: lichessTrophy ? undefined : (trophy.linkUrl || undefined),
        group: lichessTrophy ? undefined : (trophy.group || undefined),
        onClick: lichessTrophy ? undefined : trophy.onClick,
        count: Math.max(1,Number(trophy.count)||1),
        key,
      });
      if (!lichessTrophy) {
        this.setTrophySummary();
        this.scheduleCabinetRefresh();
      }
    };

    // takes back every trophy handed in under a group, for a caller that starts its count again
    removeTrophyGroup = (group) => {
      this.customTrophies = this.customTrophies.filter(trophy=>trophy.group!=group);
      this.setTrophySummary();
      this.scheduleCabinetRefresh();
    };

    // the sections of the cabinet: the site's awards, then one per group, in the order they came
    getCabinetSections = (trophies) => {
      const trans = this.lichessTools.translator;
      const sections = new Map();
      for (const trophy of trophies) {
        const name = trophy.lichess
          ? trans.noarg('lichessTrophiesHeader')
          : (trophy.group || trans.noarg('otherTrophiesHeader'));
        if (!sections.has(name)) sections.set(name,[]);
        sections.get(name).push(trophy);
      }
      return [...sections].map(([name,items])=>({ name, items }));
    };

    // identical awards collapse into one chip, the dialog only ever shows one per kind
    getCabinetGroups = (packed) => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const groups = [];
      const byIcon = new Map();
      packed.find('.trophy,.shield-trophy').each((i,e)=>{
        const node = $(e);
        const img = node.find('img');
        const key = node.attr('class') + '|' + (img.length ? img.attr('src') : '') + '|' + (node.attr('aria-label') || node.attr('title') || '');
        const group = byIcon.get(key);
        if (group) {
          group.count++;
          return;
        }
        const entry = { count: 1, node: e };
        byIcon.set(key,entry);
        groups.push(entry);
      });
      return groups;
    };

    buildTrophyChips = (trophies,target) => {
      const lt = this.lichessTools;
      const $ = lt.$;
      for (const trophy of trophies) {
        const chip = $(trophy.linkUrl ? '<a class="lichessTools-trophyChip">' : '<span class="lichessTools-trophyChip">')
          .appendTo(target);
        if (trophy.linkUrl) {
          chip
            .attrSafe('href',String(trophy.linkUrl))
            .attrSafe('target','_blank');
        }
        if (trophy.onClick) chip.on('click',trophy.onClick);
        const icon = $('<span class="lichessTools-trophyIcon">').appendTo(chip);
        if (trophy.lichess) icon.append(trophy.node.clone());
        else if (trophy.iconUrl) icon.append(
          $('<img class="lichessTools-trophyImg"/>')
            .attrSafe('src',String(trophy.iconUrl))
            .attrSafe('alt',trophy.title)
        );
        else icon.append(
          $('<span class="lichessTools-trophyGlyph">').textSafe(String(trophy.icon||''))
        );
        if (trophy.title) chip.attrSafe('title',trophy.title);
        const chars = Array.from(trophy.text);
        if (chars.length) {
          const ring = $('<span class="lichessTools-trophyRing">')
            .appendTo(chip)
            .attrSafe('aria-hidden','true');
          // cap the step and centre the run so a short label stays a tight cluster
          const n = chars.length;
          const step = Math.min(30,360/n);
          const offset = (n-1)/2;
          chars.forEach((char,i)=>{
            const charEl = $('<i class="lichessTools-trophyChar">').text(char);
            charEl.appendTo(ring);
            charEl[0].style.setProperty('--lt-a',String((i-offset)*step)+'deg');
          });
          if (n > 24) ring.addClass('lichessTools-trophyWideRing');
        }
        if (trophy.count > 1) chip.attrSafe('data-lt-count',trophy.count);
      }
    };

    // css cannot divide one length by another, so the chip grid is measured from the laid-out box
    getCabinetSizing = (dialog,content,chip,header,kinds,heading) => {
      const lt = this.lichessTools;
      if (!content||!chip) return;
      const st = lt.global.getComputedStyle(content);
      const chipSt = lt.global.getComputedStyle(chip);
      const dlgSt = lt.global.getComputedStyle(dialog);
      const em = parseFloat(st.fontSize)||16;
      const padX = parseFloat(st.paddingLeft)||0;
      const padY = parseFloat(st.paddingTop)||0;
      const gapX = parseFloat(st.columnGap)||1.2*em;
      const gapY = parseFloat(st.rowGap)||em;
      const room = (parseFloat(st.width)||0)-2*padX;
      const chipW = parseFloat(chipSt.width)||0;
      const chipH = parseFloat(chipSt.height)||0;
      const frameX = 2*(padX+(parseFloat(dlgSt.borderLeftWidth)||0));
      const frameY = 2*(padY+(parseFloat(dlgSt.borderTopWidth)||0));
      const headerH = header ? parseFloat(lt.global.getComputedStyle(header)?.height)||0 : 0;
      if (chipW<1||chipH<1||room<chipW||!kinds.length) return;
      // a hair of slack: a line that fits to the last pixel fraction cannot wrap the next chip in
      const cols = Math.max(1,Math.min(4,Math.floor((room+gapX-1)/(chipW+gapX)),Math.max(...kinds)));
      // each section heading takes a line of its own over the chips
      const headingH = heading ? (parseFloat(lt.global.getComputedStyle(heading).height)||0)+gapY : 0;
      return {
        cols,
        rows: kinds.reduce((sum,count)=>sum+Math.ceil(count/cols),0),
        step: chipW+gapX+10,
        line: chipH+gapY,
        gapX,
        gapY,
        frameX,
        frameY,
        header: headerH+(heading ? kinds.length*headingH : 0),
      };
    };

    openTrophyCabinet = async (packed) => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      $('dialog.lichessTools-trophyCabinet').remove();
      this.lichessTrophies = [];
      for (const group of this.getCabinetGroups(packed)) this.addTrophy(group,true);
      const trophies = this.getCabinetTrophies();
      if (!trophies.length) return;
      const dialog = await lt.dialog({
        header: $('<h2>').textSafe(trans.noarg('trophyCabinetHeader')),
        help: 'https://siderite.dev/blog/lichess-tools---user-manual#trophyCabinet',
        noDrag: true
      });
      const $dialog = $(dialog)
        .addClass('lichessTools-trophyCabinet');
      const content = $dialog.find('.dialog-content');
      // measured at the widest the viewport allows, so the chips get the room they are counted in
      dialog.style?.setProperty('width','90vw');
      dialog.showModal();
      $dialog.find('button.close-button')
        .on('click',()=>{
          $dialog
            .each((i,e)=>e.close('cancel'))
            .remove();
        });
      this.fillCabinetDialog($dialog,content,trophies);
    };

    // the probe width gives the chips the room they are laid out in, then the grid is measured back
    fillCabinetDialog = ($dialog,content,trophies) => {
      const $ = this.lichessTools.$;
      const dlgEl = $dialog.get(0);
      dlgEl.style?.setProperty('width','90vw');
      const sections = this.getCabinetSections(trophies);
      for (const { name, items } of sections) {
        // a cabinet of one kind of trophies needs no heading
        if (sections.length > 1) $('<h3 class="lichessTools-trophySection">').textSafe(name).appendTo(content);
        this.buildTrophyChips(items,content);
      }
      const chips = content.find('.lichessTools-trophyChip');
      const header = $dialog.find('.dialog-header').get(0);
      const sizing = chips.length
        ? this.getCabinetSizing(dlgEl,content.get(0),chips.get(0),header,sections.map(s=>s.items.length),content.find('.lichessTools-trophySection').get(0))
        : undefined;
      // the strings keep the custom properties typed - a raw number can be dropped by the engine
      if (sizing) $dialog.each((i,dlg)=>{
        dlg.style.setProperty('--lt-cols',String(sizing.cols));
        dlg.style.setProperty('--lt-rows',String(sizing.rows));
        dlg.style.setProperty('--lt-step',sizing.step+'px');
        dlg.style.setProperty('--lt-line',sizing.line+'px');
        dlg.style.setProperty('--lt-gapx',sizing.gapX+'px');
        dlg.style.setProperty('--lt-gapy',sizing.gapY+'px');
        dlg.style.setProperty('--lt-framex',sizing.frameX+'px');
        dlg.style.setProperty('--lt-framey',sizing.frameY+'px');
        dlg.style.setProperty('--lt-header',sizing.header+'px');
      });
      dlgEl.style?.removeProperty('width');
    };

    // rebuilds the chip set of an open cabinet; the pill count moved there through addTrophy
    refreshCabinetDialog = () => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const $dialog = $('dialog.lichessTools-trophyCabinet');
      if (!$dialog.length) return;
      const content = $dialog.find('.dialog-content');
      if (!content.length) return;
      content.find('.lichessTools-trophyChip,.lichessTools-trophySection').remove();
      this.fillCabinetDialog($dialog,content,this.getCabinetTrophies());
    };

    // one deferred pass per burst, so a scan of many adds rebuilds the cabinet once
    scheduleCabinetRefresh = () => {
      const lt = this.lichessTools;
      if (this._cabinetRefreshScheduled) return;
      if (!lt.$('dialog.lichessTools-trophyCabinet').length) return;
      this._cabinetRefreshScheduled = true;
      lt.global.setTimeout(()=>{
        this._cabinetRefreshScheduled = false;
        this.refreshCabinetDialog();
      },0);
    };

    async init() {
      const lt = this.lichessTools;
      if (!lt.currentOptions?.getValue('trophyCabinet')) return;
      this.setInitClass('lichessTools-trophyCabinetHold');
    }

    async start() {
      const lt = this.lichessTools;
      const $ = lt.$;
      const value = lt.currentOptions.getValue('trophyCabinet');
      this.logOption('Trophy cabinet', value);
      this.options = { enabled: !!value };
      this.customTrophies = [];

      $('body').observer().off('.box__top > .trophies',this.setTrophySummary);
      this.setTrophySummary();
      // the window the later tools get to hand trophies in before the row shows again
      if (this.summaryWorthwhile()) {
        lt.global.setTimeout(()=>{
          $('body').removeClass('lichessTools-trophyCabinetHold');
        },500);
      } else $('body').removeClass('lichessTools-trophyCabinetHold');
      if (!value) return;
      $('body').observer().on('.box__top > .trophies',this.setTrophySummary,{ characterData: false });
    }

  }
  LiChessTools.Tools.TrophyCabinet = TrophyCabinetTool;
})();
