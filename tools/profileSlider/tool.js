(() => {
  class ProfileSliderTool extends LiChessTools.Tools.ToolBase {

    dependencies = ['NoUiSlider'];

    preferences = [
      {
        name: 'profileSlider',
        category: 'appearance',
        type: 'multiple',
        possibleValues: ['showText', 'add1w', 'fixSize','minmax'],
        defaultValue: 'showText,add1w,fixSize',
        advanced: true
      }
    ];

    intl = {
      'en-US': {
        'options.appearance': 'Appearance',
        'options.profileSlider': 'Profile slider options',
        'profileSlider.showText': 'Show dates',
        'profileSlider.add1w': 'Add 1W filter',
        'profileSlider.fixSize': 'Fix small intervals',
        'profileSlider.minmax': 'Specify rating interval',
        'sliderLabelTitle': 'LiChess Tools - Profile slider options',
        'button1wTitle': 'LiChess Tools - one week'
      },
      'ro-RO': {
        'options.appearance': 'Aspect',
        'options.profileSlider': 'Op\u0163iuni pentru slider-ul din Profil',
        'profileSlider.showText': 'Arat\u0103 datele',
        'profileSlider.add1w': 'Adaug\u0103 filtru 1W',
        'profileSlider.fixSize': 'Repar\u0103 intervale mici',
        'profileSlider.minmax': 'Specific\u0103 interval rating',
        'sliderLabelTitle': 'LiChess Tools - op\u0163iuni pentru slider-ul din Profil',
        'button1wTitle': 'LiChess Tools - o s\u0103pt\u0103m\u00e2n\u0103'
      }
    }

    updateSlider = (ev) => {
      if (!this.options.showText) return;
      const start = new Date(+ev[0]).toDateString().substr(4);
      const end = new Date(+ev[1]).toDateString().substr(4);
      $('.time-selector-buttons label.lichessTools-profileSliderText')
        .empty()
        .append($('<span>').text(start))
        .append('<span> - </span>')
        .append($('<span>').text(end));
    };

    setSlider = (ev) => {
      if (!this.options.fixSize) return;
      if (this._setSlider) return;
      const lt = this.lichessTools;
      const $ = lt.$;
      const uiSlider = this.uiSlider;
      const [currentStart, currentEnd] = uiSlider.get().map(x => parseInt(x));
      const { min: rangeStart, max: rangeEnd } = uiSlider.options.range;
      let newRangeStart = currentEnd - (currentEnd - currentStart) * 10;
      let newRangeEnd = currentStart + (currentEnd - currentStart) * 10;
      if (newRangeStart < this.rangeStart) {
        newRangeStart = this.rangeStart;
      }
      if (newRangeEnd > this.rangeEnd) {
        newRangeEnd = this.rangeEnd;
      }
      if (uiSlider.options.range.min != newRangeStart || uiSlider.options.range.max != newRangeEnd) {
        try {
          this._setSlider = true;
          uiSlider.updateOptions({
            range: { min: newRangeStart, max: newRangeEnd },
            start: [currentStart, currentEnd]
          });
        } finally {
          this._setSlider = false;
        }
      }
      $(uiSlider.target)
        .toggleClassSafe('lichessTools-moreToTheLeft', uiSlider.options.range.min > this.rangeStart)
        .toggleClassSafe('lichessTools-moreToTheRight', uiSlider.options.range.max < this.rangeEnd);
    };

    restoreFullRange = (ev) => {
      const uiSlider = this.uiSlider;
      if (!uiSlider) return;
      ev.preventDefault();
      uiSlider.updateOptions({
        range: { min: this.rangeStart, max: this.rangeEnd },
        start: [this.rangeStart, this.rangeEnd],
        animate: false
      });
    };

    check1wActive = () => {
      const uiSlider = this.uiSlider;
      if (!uiSlider) return;
      const lt = this.lichessTools;
      const $ = lt.$;
      const newValues = [this.rangeEnd - 7 * 86400000, this.rangeEnd];
      const current = uiSlider.get();
      const isActive = (newValues[0] == current[0] && newValues[1] == current[1]);
      $('.time-selector-buttons button.lichessTools-1w')
        .toggleClassSafe('active', isActive);
    };

    ratingRangeUpdate = ([minValue, maxValue],...rest)=>{
      const lt = this.lichessTools;
      if (!this.chart) return;
      let yScale = this.chart.options?.scales?.y;
      if (!yScale) return;
      yScale.suggestedMin=minValue;
      yScale.suggestedMax=maxValue;

      const findPlugin = (id)=>this.chart._plugins._init.find(p=>p.plugin.id==id);

      this.chart.options.plugins.datalabels = findPlugin('datalabels')?.options || false;
      this.chart.options.plugins.tooltip = findPlugin('tooltip')?.options || false;
      this.chart.update('none');
    };

    ratingRangeChange = ([minValue, maxValue],...rest)=>{
      const lt = this.lichessTools;
      if (!this.chart) return;
      const slider = rest.at(-1);
      let yScale = this.chart.scales?.y;
      if (!yScale) return;
      const newValues = [yScale.min, yScale.max];
      slider.set(newValues);
      lt.storage.set('LiChessTools.ratingRange',newValues);
    };

    setupUiSlider = async ()=>{
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;

      if (this.uiSlider) return;

      let uiSlider = null;
      for (let i=0; i<20 && !uiSlider; i++) {
        uiSlider = $('#time-range-slider').prop('noUiSlider');
        if (uiSlider) break;
        await lt.timeout(200);
      }
      if (!uiSlider) {
        return;
      }
      this.uiSlider = uiSlider;
      if (!this.rangeStart) {
        this.rangeStart = uiSlider.options.range.min;
        this.rangeEnd = uiSlider.options.range.max;
      }
      $('.time-selector-buttons label.lichessTools-profileSliderText,.time-selector-buttons button.lichessTools-1w').remove();
      $('.time-selector-buttons button:nth-last-of-type(1)')
        .off('mousedown', this.restoreFullRange);
      uiSlider.off('.lichessTools');
      if (this.options.showText) {
        $('<label class="lichessTools-profileSliderText">')
          .attr('title', trans.noarg('sliderLabelTitle'))
          .appendTo('.time-selector-buttons');
        uiSlider.on('update.lichessTools', this.updateSlider);
        this.updateSlider(uiSlider.get());
      }
      if (this.options.fixSize) {
        uiSlider.on('set.lichessTools', this.setSlider);
        this.setSlider();
        $('.time-selector-buttons button:not(.lichessTools-1w)')
          .on('mousedown', this.restoreFullRange);
      }
      if (this.options.add1w && $('.time-selector-buttons .btn-rack__btn').length>1) {
        $('<button class="btn-rack__btn lichessTools-1w">')
          .text('1w')
          .attr('title', trans.noarg('button1wTitle'))
          .prependTo('.time-selector-buttons')
          .on('mousedown', ev => {
            ev.preventDefault();
            uiSlider.updateOptions({
              range: { min: this.rangeEnd - 21 * 86400000, max: this.rangeEnd },
              start: [this.rangeEnd - 7 * 86400000, this.rangeEnd]
            });
            if (this.options.fixSize) {
              this.setSlider();
            } else {
              uiSlider.updateOptions({
                range: { min: this.rangeStart, max: this.rangeEnd }
              });
            }
            if (this.options.showText) {
              this.updateSlider(uiSlider.get());
            }
          });
        uiSlider.on('set.lichessTools', this.check1wActive);
      }
    };

    setupMinMax = async ()=>{
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      if (this.options.minmax) {
        if (this.chart) return;
        let canvas = null;
        for (let i=0; i<20 && !canvas?.length; i++) {
          canvas = $('canvas.rating-history');
          if (canvas.length) break;
          await lt.timeout(200);
        }

        if (!this.chart && canvas.length) {
          lt.getChart(canvas[0]).then(async (c)=>{
            this.chart=c;
            const parent = canvas.parent();
            let elem = $('#rating-range-slider');
            if (!elem.length) {
              elem = $('<div id="rating-range-slider">')
                .appendTo(parent);
              const noUiSlider = await lt.noUiSlider();
              const values = lt.storage.get('LiChessTools.ratingRange') || [c.scales.y.min,c.scales.y.max];
              const slider = noUiSlider.create(elem[0],{
                start: values,
                connect: true,
                range: { min: 0, max: 3000 },
                orientation: 'vertical',
                direction: 'rtl',
                step: 1
              });
              slider.on('change',this.ratingRangeChange);
              slider.on('update',this.ratingRangeUpdate);
            }
          });
        }
      } else {
        lt.storage.remove('LiChessTools.ratingRange');
      }
    };

    async start() {
      const lt = this.lichessTools;
      const $ = lt.$;
      const value = lt.currentOptions.getValue('profileSlider');
      this.logOption('Profile slider', value);
      this.options = {
        showText: lt.isOptionSet(value, 'showText'),
        add1w: lt.isOptionSet(value, 'add1w'),
        fixSize: lt.isOptionSet(value, 'fixSize'),
        minmax: lt.isOptionSet(value, 'minmax')
      };
      const userId = lt.location.getUrlUser();
      if (!userId) return;
      this.setupUiSlider();
      this.setupMinMax();
    }

  }
  LiChessTools.Tools.ProfileSlider = ProfileSliderTool;
})();
