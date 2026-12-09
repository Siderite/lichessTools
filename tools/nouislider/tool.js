(() => {
  class NoUiSliderTool extends LiChessTools.Tools.ToolBase {

    preferences = [{
      name: 'nouislider',
      category: 'appearance',
      type: 'single',
      possibleValues: [false, true],
      defaultValue: true,
      advanced: true,
      hidden: true
    }
    ];

    intl = {
      'en-US': {
        'options.appearance': 'Appearance',
        'options.nouislider': 'noUiSlider support'
      },
      'ro-RO': {
        'options.appearance': 'Aspect',
        'options.nouislider': 'Suport pentru noUiSlider'
      }
    }

    async start() {
      const lt = this.lichessTools;
      const value = lt.currentOptions.getValue('nouislider');
      this.logOption('noUiSlider support', value);
      if (!value) {
        lt.noUiSlider = null;
        return;
      }
      if (!lt.noUiSlider) {
        let noUiSlider = null;
        let pending = null;
        lt.noUiSlider=()=>{
          if (noUiSlider) {
            return Promise.resolve(noUiSlider);
          }
          if (pending) {
            return pending;
          }
          pending=new Promise((resolve)=>{
            // generate this with the BundleJsLibraries project from LiChessToolsAdjacent
            lt.comm.getChromeUrl('tools/nouislider/nouislider.bundle.mjs').then(async (url)=>{
              if (!url) {
                lt.global.console.warn('noUiSlider bundle url unavailable');
                resolve(null);
                return;
              }
              noUiSlider = await import(url);
              resolve(noUiSlider);
            }).catch((e)=>{
              lt.global.console.warn('noUiSlider load failed',e);
              pending=null;
              resolve(null);
            });
          });
          return pending;
        };
      }
    }

  }
  LiChessTools.Tools.NoUiSlider = NoUiSliderTool;
})();
