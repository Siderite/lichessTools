(() => {
  class PreferencesTool extends LiChessTools.Tools.PageToolBase {

    dependencies = ['DetectThirdParties'];

    // The hash of the page: '#<pref>#<filter>', both optional.
    pageHash = /^#(?<pref>[^\/?&#]*)(#(?<filter>.*))?$/;
    // The hash of the legacy locations: '#lichessTools[/<pref>][#<filter>]'.
    legacyHash = /^#lichessTools(?:\/(?<pref>[^\/?&#]*))?(#(?<filter>.*))?$/;

    hashFromLegacy = (hash) => {
      const m = this.legacyHash.exec(hash);
      if (!m) return hash;
      const { pref, filter } = m.groups;
      if (!pref && !filter) return '';
      return '#' + (pref || '') + (filter ? '#' + filter : '');
    };

    pageUrl = '/page/ltPreferences';
    pageClass = 'preferences';
    pageCss = ['user.account'];
    // The tab title, held over Lichess's 404 shell by PageToolBase from init until a
    // render owns it.
    pageTitle = 'lichessToolsPreferences';
    // The old ways of reaching the preferences, now redirected onto the page.
    pageAliases = [
      { url: '/team/all', test: this.legacyHash, convert: this.hashFromLegacy },
      { url: '/account/preferences/display', test: this.legacyHash, convert: this.hashFromLegacy },
    ];

    preferences = [
      {
        name: 'advancedPreferences',
        category: 'general',
        type: 'single',
        possibleValues: [false, true],
        defaultValue: false,
        advanced: true,
        hidden: true
      },
      {
        name: 'ltHelp',
        category: 'general',
        type: 'single',
        possibleValues: [false, true],
        defaultValue: true
      }
    ];

    intl = {
      'en-US': {
        yes: 'Yes',
        no: 'No',
        'preferencesSaved': 'Your preferences have been saved',
        'rateThisText': 'Rate this!',
        'rateThisTitle': 'Ratings help me a lot',
        'blogLinkTitle': 'The page of the extension. Leave me a message.',
        'enableExtension': 'Enable LiChess Tools extension',
        'advancedPreferences': 'Advanced preferences (show a lot more!)',
        'options.advancedPreferences': 'Advanced preferences',
        'options.ltHelp': 'LiChess Tools help menu',
        'author': 'by %s',
        'lichessTools': 'LiChess Tools',
        'lichessToolsPreferences': 'LiChess Tools preferences',
        'feedbackButtonTitle': 'Send feedback about LiChess Tools',
        'feedbackTitle': 'Send a message to the developer',
        'resetSettingsButtonText': 'Reset',
        'resetSettingsButtonTitle': 'LiChess Tools - reset settings',
        'resetSettingsButtonWarning': 'Are you sure? This will restore all settings to defaults. I recommend a backup first.',
        'minimalButtonText': 'All off',
        'minimalButtonTitle': 'LiChess Tools - turn all features individually off',
        'minimalButtonWarning': 'Are you sure? You will have to reenable each feature one by one. I recommend a backup first.',
        'backupButtonText': 'Backup',
        'backupButtonTitle': 'LiChess Tools - backup preferences in a file',
        'restoreButtonText': 'Restore',
        'restoreButtonTitle': 'LiChess Tools - restore preferences from a file',
        'defaultValueLegend': '*Blue bordered preferences are the ones enabled by default',
        'noDirectoryPickerWarning': 'This browser does not support this functionality',
        'folderButtonTitle': 'Pick a folder',
        'removeFolderButtonTitle': 'Clear folder',
        'fileButtonTitle': 'Pick a file',
        'userManualLinkTitle': 'User manual (EN)',
        'preferenceFilterPlaceholder': 'Filter preferences',
        'expandAllButtonText': 'Expand/collapse all',
        'expandAllButtonTitle': 'Expand/collapse all preferences',
        'toggleLiChessToolsTitle': 'Enable/disable LiChess Tools',
        'disableLiChessToolsForTodayQuestion': 'Disable LiChess Tools for today?',
        'lichessToolsHelpTitle': 'LiChess Tools - ask for help',
        'lichessToolsHelpText': 'Help',
        'ltHelpPrompt': 'Ask ChatGPT a question about LiChess Tools'
      },
      'ro-RO': {
        yes: 'Da',
        no: 'Nu',
        'preferencesSaved': 'Preferin\u0163ele tale au fost salvate',
        'rateThisText': 'D\u0103-i o not\u0103!',
        'rateThisTitle': 'Notele date m\u0103 ajut\u0103 foarte mult',
        'blogLinkTitle': 'Pagina extensiei. Trimite-mi un mesaj.',
        'enableExtension': 'Activeaz\u0103 extensia LiChess Tools',
        'advancedPreferences': 'Preferin\u0163e avansate (arat\u0103 mult mai multe!)',
        'options.advancedPreferences': 'Preferin\u0163e avansate',
        'options.ltHelp': 'Meniu ajutor LiChess Tools',
        'author': 'de %s',
        'lichessTools': 'LiChess Tools',
        'lichessToolsPreferences': 'Preferin\u0163e LiChess Tools',
        'feedbackButtonTitle': 'Trimite p\u0103reri despre LiChess Tools',
        'feedbackTitle': 'Trimite un mesaj programatorului',
        'resetSettingsButtonText': 'Resetare',
        'resetSettingsButtonTitle': 'LiChess Tools - reseteaz\u0103 op\u0163iunile',
        'resetSettingsButtonWarning': 'Sigur? Toate op\u0163iunile vor fi resetate pe valori standard. Recomand un backup \u00eenainte.',
        'minimalButtonText': 'Toate oprite',
        'minimalButtonTitle': 'LiChess Tools - opre\u015fte toate op\u0163iunile individual',
        'minimalButtonWarning': 'Sigur? Va trebui sa porne\u015fti fiecare op\u0163iune una c\u00e2te una. Recomand un backup \u00eenainte.',
        'backupButtonText': 'Backup',
        'backupButtonTitle': 'LiChess Tools - Descarc\u0103 preferin\u0163ele \u00eentr-un fi\u015Fier',
        'restoreButtonText': 'Restaurare',
        'restoreButtonTitle': 'LiChess Tools - \u00CEncarc\u0103 preferin\u0163ele dintr-un fi\u015Fier',
        'defaultValueLegend': '*Preferin\u0163ele cu margine alb\u0103strie sunt cele implicite',
        'noDirectoryPickerWarning': 'Acest browser nu suport\u0103 aceast\u0103 func\u0163ionalitate',
        'folderButtonTitle': 'Alege un director de fi\u015fiere',
        'removeFolderButtonTitle': 'Cur\u0103\u0163\u0103 director',
        'fileButtonTitle': 'Alege un fi\u015fier',
        'userManualLinkTitle': 'Manual utilizator (EN)',
        'preferenceFilterPlaceholder': 'Filtru preferin\u0163e',
        'expandAllButtonText': 'Extinde/restr\u00e2nge toate',
        'expandAllButtonTitle': 'Extinde/restr\u00e2nge toate preferin\u0163ele',
        'toggleLiChessToolsTitle': 'Activeaz\u0103/dezactiveaz\u0103 LiChess Tools',
        'disableLiChessToolsForTodayQuestion': 'Dezactivez LiChess Tools pentru azi?',
        'lichessToolsHelpTitle': 'LiChess Tools - cere ajutor',
        'lichessToolsHelpText': 'Ajutor',
        'ltHelpPrompt': '\u00centreab\u0103 ChatGPT despre LiChess Tools'
      }
    }

    checkGlobalSwitch = () => {
      const lt = this.lichessTools;
      const $ = lt.$;
      $.cached('body').toggleClassSafe('lichessTools-globalDisable', !lt.currentOptions.enableLichessTools);
      $('#toggleLiChessTools').prop('checked',!!lt.currentOptions.enableLichessTools);
    };

    openPreferences = () => {
      const self = this;
      const lt = this.lichessTools;
      const Math = lt.global.Math;
      const $ = lt.$;
      const trans = lt.translator;
      const tools = lt.tools;
      const htmlEncode = lt.htmlEncode;
      const currentOptions = lt.currentOptions;
      const saveOptions = (options,optionName) => {
        if (['enableLichessTools','advancedPreferences'].includes(optionName)) {
          lt.applyOptions(options);
        } else {
          lt.saveOptions(options);
        }
      };
      const lichess = lt.lichess;
      const isOptionSet = lt.isOptionSet;
      const isLoggedIn = !!lt.getUserId();

      const main = $('main.lichessTools-preferences');
      if (!main.length) return;
      main.empty();
      const container = $('<div class="lichessTools-preferences">').appendTo(main);
      lt.global.document.title = this.pageTitleText();

      $('body').toggleClassSafe('lichessTools-page',true);

      const subnav = $('main nav.subnav').hide();

      const showSaved = () => {
        $('.saved').removeClass('none');
        lt.global.setTimeout(() => $('.saved').addClass('none'), 2000);
      };
      const checkAdvanced = () => {
        this.options.advanced = !!lt.currentOptions.getValue('advancedPreferences');
        $.cached('body').toggleClassSafe('lichessTools-advancedPreferences', this.options.advanced);
      };

      const versionString = lt.currentOptions.version
        ? 'v'+lt.currentOptions.version
        : '';
      let html = `<div class="account box box-pad">
            <h1 class="box__top">$trans(lichessToolsPreferences)<span>${versionString}</span></h1>
            <div class="links">
              <a class="rate" title="$trans(rateThisTitle)"
                 href="https://chromewebstore.google.com/detail/lichess-tools-by-siderite/langlhlcknngldkeliapahbhbcmlcbcj/reviews" target="_blank">$trans(rateThisText)</a>
              <a class="blog" title="$trans(blogLinkTitle)"
                 href="https://siderite.dev/LiChessTools" target="_blank">siderite.dev</a>
            </div>
            <form>`;
      if (isLoggedIn) {
        html += `<div class="feedback shiny-text" title="$trans(feedbackButtonTitle)">
  <a class="user-link" href="/inbox/TotalNoob69" data-href="/@/TotalNoob69">$trans(feedbackTitle)</a>
</div>`;
      }
      const emptyToggle=(id)=>{
        const toggle = $.createToggle(id,'','',true);
        toggle.find('#'+id).attr('value','true');
        return $('<div>').append(toggle).html();
      };
      html += `<table class="allows lichessTools-globalSwitch">
    <tbody>
        <tr>
            <td>$trans(enableExtension)</td>
            <td>${emptyToggle('enableLichessTools')}</td>
        </tr>
        <tr>
            <td>$trans(advancedPreferences)</td>
            <td>${emptyToggle('advancedPreferences')}</td>
        </tr>
    </tbody>
</table>
<div class="prefTools">
  <button class="expandAll"></button>
  <input type="text" class="prefFilter" placeholder="$trans(preferenceFilterPlaceholder)" autofocus>
</div>`;

      const categs = {};
      for (const tool of tools) {
        if (!tool.preferences) continue;
        for (const pref of tool.preferences) {
          if (!lt.debug) {
            if (pref.hidden) continue;
            if (!isLoggedIn && pref.needsLogin) continue;
          }
          let categ = categs[pref.category];
          if (!categ) {
            categ = [];
            categs[pref.category] = categ;
          }
          categ.push(pref);
        }
      }

      const order = ['languages', 'community', 'general', 'appearance', 'analysis', 'analysis2', 'study', 'friends', 'play', 'puzzles', 'TV', 'mobile', 'comm', 'command', 'integration'];
      if (lt.debug) order.push('filesystem');
      if (lt.arrayDifferent(order,Object.keys(categs))) {
        lt.global.setTimeout(()=>lt.global.console.warn('There is a difference between category keys and order!'));
      }
      for (const key of order) {
        const categ = categs[key];
        if (!categ) continue;
        const prefCount = categ.filter(pref=>(this.options.advanced||!pref.advanced) && !pref.hidden && (isLoggedIn || !pref.needsLogin)).length;
        const existing = $('#chk_'+key);
        const checkedStr = !existing.length || existing.prop('checked') ? 'checked' : '';
        html += '<div><h3><label for="chk_' + key + '"><span class="lichessTools-prefCount">(' + prefCount + ')</span> $trans(options.' + key + ')</label></h3><input type="checkbox" id="chk_' + key + '" class="categoryToggle" '+ checkedStr + '>';
        for (const pref of categ) {
          const defaultValue = (!isLoggedIn && pref.defaultNotLoggedInValue !== undefined) ? pref.defaultNotLoggedInValue : pref.defaultValue;

          html += `<section data-pref="${pref.name}"`;
          const classes = [];
          if (pref.advanced) {
            classes.push('lichessTools-advancedPreference');
          }
          if (pref.hidden || (!isLoggedIn && pref.needsLogin)) {
            classes.push('lichessTools-hiddenPreference');
          } else {
            if (!pref.advanced) {
              classes.push('lichessTools-normalPreference');
            }
          }
          if (pref.wip) classes.push('lichessTools-wipPreference');
          if (classes.length) html += ' class="' + classes.join(' ') + '"'
          html += `><h2>$trans(options.${pref.name})`;
          if (pref.author) {
            html += '<span class="lichessTools-author">$trans(author,' + htmlEncode(pref.author) + ')</span>';
          }
          html += '</h2>';
          switch (pref.type) {
            case 'single': {
              html += `<group class="radio">`;
              for (const val of pref.possibleValues) {
                const textKey = typeof val === 'boolean'
                  ? (val ? 'yes' : 'no')
                  : (pref.valuePrefix || pref.name + '.') + val;
                html += `<div` + (lt.isOptionSet(defaultValue, val) ? ' class="defaultValue"' : '') + `>
                  <input type="radio" value="${val}" name="${pref.name}"/>
                  <label>$trans(${textKey})</label>
                </div>`;
              }
              html += `</group>`;
            }
              break;
            case 'multiple': {
              html += `<group class="radio">`;
              for (const val of pref.possibleValues) {
                const textKey = typeof val === 'boolean'
                  ? (val ? 'yes' : 'no')
                  : (pref.valuePrefix || pref.name + '.') + val;
                html += `<div` + (lt.isOptionSet(defaultValue, val) ? ' class="defaultValue"' : '') + `>
                  <input type="checkbox" value="${val}" name="${pref.name}"/>
                  <label>$trans(${textKey})</label>
                </div>`;
              }
              html += `</group>`;
            }
              break;
            case 'number': {
              html += `<group>
                <div>
                  <input class="form-control" type="number" name="${pref.name}"/>
                </div></group>`;
            }
              break;
            case 'select': {
              html += `<group>
                <div>
                  <select class="form-control" name="${pref.name}">`;
              for (const [v,n] of pref.possibleValues) {
                html += `<option value="${lt.htmlEncode(v?.toString()||'')}">${lt.htmlEncode(n?.toString()||'')}</option>`;
              }
              html += `</select></div></group>`;
            }
              break;
            case 'text': {
              html += `<group>
                <div>
                  <input class="form-control" type="text" name="${pref.name}"/>
                </div></group>`;
            }
              break;
            case 'folder': {
              html += `<group>
                <div class="folder">
                  <input class="form-control" type="text" name="${pref.name}" readonly/>
                  <button class="form-control button picker" type="button" name="${pref.name}-picker" title="$trans(folderButtonTitle)">&#x1F4C1;</button>
                  <button class="form-control button delete" type="button" name="${pref.name}-delete" title="$trans(removeFolderButtonTitle)">&#x2716;</button>
                </div></group>`;
            }
              break;
            case 'file': {
              html += `<group>
                <div class="file">
                  <input class="form-control" type="text" name="${pref.name}" readonly/>
                  <button class="form-control button picker" type="button" name="${pref.name}-picker" title="$trans(folderButtonTitle)" 
                     data-filedescription="${pref.fileDescription||''}" data-fileextension="${pref.fileExtension||''}">&#x1F4C1;</button>
                  <button class="form-control button delete" type="button" name="${pref.name}-delete" title="$trans(removeFolderButtonTitle)">&#x2716;</button>
                </div></group>`;
            }
              break;
            default:
              throw new Error('Preference type ' + pref.type + ' not supported');
          }
          html += `</section>`;
        }
        html += `</div>`;
      }

      html += `</form>
<div class="actionButtons">
<span>$trans(defaultValueLegend)</span>
<button id="btnReset" type="button" class="btn button button-red" title="$trans(resetSettingsButtonTitle)">$trans(resetSettingsButtonText)</button>
<button id="btnMinimal" type="button" class="btn button button-red" title="$trans(minimalButtonTitle)">$trans(minimalButtonText)</button>
<button id="btnBackup" type="button" class="btn button" title="$trans(backupButtonTitle)">$trans(backupButtonText)</button>
<button id="btnRestore" type="button" class="btn button" title="$trans(restoreButtonTitle)">$trans(restoreButtonText)</button>
</div>
</div>`;
      html = html.replace(/\$trans\(([^\),]+?)(?:\s*,\s*([^\)]+?))?\)/g, function (m, name, value) {
        return htmlEncode(value ? trans.pluralSame(name, value) : trans.noarg(name));
      });

      const prevFilter = $('input.prefFilter').val();

      let saved = $('p.saved', container);
      saved = saved.length ? saved.clone() : $('<p class="saved text none">').attr('data-icon',lt.icon.Checkmark).text(trans.noarg('preferencesSaved'));
      container
        .append(html);

      $('.prefFilter').each((i,e)=>e.focus());

      $('input.prefFilter',container)
        .on('input',ev=>{
          const tokens = (ev.target.value?.split(/\s+/) || []).filter(t=>t).map(t=>t.toLowerCase());
          const prefs = [];
          for (const key in categs) {
            const categ = categs[key];
            const items = categ
                            .filter(pref=>/*(this.options.advanced||!pref.advanced) && */!pref.hidden && (isLoggedIn || !pref.needsLogin))
                            .map(pref=>({ 
                               name: pref.name,
                               text: [pref.name, pref.category, trans.noarg('options.'+pref.name),trans.noarg('options.'+pref.category)]
                                       .concat((pref.possibleValues||[]).map(v=>{
                                         if (typeof(v) === 'boolean') return v?'yes':'no';
                                         return pref.name+'.'+v;
                                       }).map(v=>trans.noarg(v)))
                                       .concat((pref.possibleValues||[]).map(v=>{
                                         if (typeof(v) !== 'boolean') return pref.name+'.'+v;
                                       }))
                                       .join(' ').toLowerCase()
                             }));
            prefs.push.apply(prefs,items);
          }
          const visiblePrefs = prefs.filter(p=>!tokens.find(t=>!p.text.includes(t))).map(p=>p.name);
          $('section[data-pref]').each((i,e)=>{
            const pref = $(e).attr('data-pref');
            const shown = visiblePrefs.includes(pref);
            $(e)
              .toggleClassSafe('filteredIn',shown && tokens.length)
              .toggleClassSafe('filteredOut',!shown);
          });
        });

      if (prevFilter) {
        $('input.prefFilter')
          .val(prevFilter)
          .trigger('input');
      }

      $('button.expandAll')
        .attr('data-icon',lt.icon.PlusButton)
        .text(trans.noarg('expandAllButtonText'))
        .attr('title',trans.noarg('expandAllButtonTitle'))
        .on('click',ev=>{
          ev.preventDefault();
          const checks = $('input[id^=chk_]');
          const val = !checks.get().find(e=>$(e).prop('checked'));
          checks.prop('checked',val);
        });

      $('form', container).append(saved);
      $('form input:not(.categoryToggle,.prefFilter)', container).add($('main nav.subnav input:not(.categoryToggle,.prefFilter)'))
        .each((i, e) => {
          const type = $(e).prop('type');
          const isCheckable = type == 'radio' || type == 'checkbox';
          const optionName = $(e).attr('name');
          const optionValue = $(e).attr('value');
          const currentValue = currentOptions[optionName];
          const preferences = lt.tools
            .find(t => t.preferences?.find(p => p.name == optionName))?.preferences
            .find(p => p.name == optionName);
          if (currentValue !== undefined) {
            if (isCheckable) {
              const defaultValue = (!isLoggedIn && preferences?.defaultNotLoggedInValue !== undefined) ? preferences?.defaultNotLoggedInValue : preferences?.defaultValue;
              const checked = isOptionSet(currentValue, optionValue, defaultValue);
              $(e).prop('checked', checked);
            }
            else {
              $(e).val(currentValue);
            }
          }
          const label = $(e).next('label');
          if (label.length) {
            let id = $(e).attr('id');
            if (!id) {
              id = (lt.random() + 1).toString(36).substring(8);
              $(e).attr('id', id);
            }
            label.attr('for', id);
          }
        })
        .on('change keyup paste', lt.debounce(async function () {
          const type = $(this).prop('type');
          const isCheckable = type == 'radio' || type == 'checkbox';
          const optionName = $(this).attr('name');
          const optionValues = isCheckable
            ? $('input[name="' + optionName + '"]').filter((i, e) => $(e).is(':checked')).map((i, e) => $(e).attr('value')).get()
            : [$(this).val()];
          let value = optionValues.join(',');
          switch(value) {
            case 'true': value = true; break;
            case 'false': value = false; break;
          }
          currentOptions[optionName] = value;
          await saveOptions(currentOptions,optionName);
          lt.fireReloadOptions();
          self.checkGlobalSwitch();
          checkAdvanced();
          showSaved();
        }, 500));
      $('form select')
        .each((i, e) => {
          const optionName = $(e).attr('name');
          const optionValue = $(e).attr('value');
          const currentValue = currentOptions[optionName];
          const preferences = lt.tools
            .find(t => t.preferences?.find(p => p.name == optionName))?.preferences
            .find(p => p.name == optionName);
          if (currentValue !== undefined) {
            $(e).val(currentValue);
          }
        })
        .on('change',lt.debounce(async function () {
          const optionName = $(this).attr('name');
          let value = $(this).val();
          switch(value) {
            case 'true': value = true; break;
            case 'false': value = false; break;
          }
          currentOptions[optionName] = value;
          await saveOptions(currentOptions);
          lt.fireReloadOptions();
          self.checkGlobalSwitch();
          checkAdvanced();
          showSaved();
        }, 500));
      const feedbackLink = $('div.feedback a', container)[0];
	  if (feedbackLink) {
        lichess.powertip?.manualUser(feedbackLink);
	  }
      $('.folder button.picker', container)
        .on('click', async ev => {
          ev.preventDefault();
          const input=$(ev.target).siblings('input[type="text"]');
          const name = input.attr('name');
          if (!name) {
            throw new Error('Could not find input for folder select button');
          }
          let handle;
          let handleName;
          if (lt.global.showDirectoryPicker) {
            handle = await lt.global.showDirectoryPicker({
              id: 'ltf-'+name,
              mode: 'readwrite',
              startIn: 'documents'
            });
            handleName = handle?.name;
          } else 
          if (lt.global.navigator?.storage?.getDirectory) {
            handle = await lt.global.navigator.storage.getDirectory();
            handleName = handle ? 'internal' : '';
          } else {
            lt.announce(trans.noarg('noDirectoryPickerWarning'));
            return;
          }
          if (!handle) return;
          await lt.storage.set('lichessTools/LT/'+name+'-folder', handle, { db: true, raw: true });
          input
            .val(handleName)
            .trigger('change');
        });
      $('.folder button.delete', container)
        .on('click', async ev => {
          ev.preventDefault();
          const input=$(ev.target).siblings('input[type="text"]');
          const name = input.attr('name');
          if (!name) {
            throw new Error('Could not find input for folder select button');
          }
          await lt.storage.set('lichessTools/LT/'+name+'-folder', undefined, { db: true, raw: true });
          input
            .val('')
            .trigger('change');
        });
      $('.file button.picker', container)
        .on('click', async ev => {
          ev.preventDefault();
          const input=$(ev.target).siblings('input[type="text"]');
          const name = input.attr('name');
          if (!name) {
            throw new Error('Could not find input for file select button');
          }
          let handle;
          let handleName;
          const btn = $(ev.currentTarget);
          if (lt.global.showOpenFilePicker) {
            const filetype = {};
            const description = btn.attr('data-filedescription');
            if (description) filetype.description = description;
            const extension = btn.attr('data-fileextension');
            if (extension) filetype.accept = {
              "application/octet-stream": [ extension ]
            }
            handle= await lt.global.showOpenFilePicker({
              id: 'ltf-'+name,
              multiple: false,
              startIn: 'documents',
              types: [ filetype ]
            });
            handle = handle?.[0];
            handleName = handle?.name;
          } else {
            handle = await new Promise((resolve)=>{
              $('<input type="file" />')
                .on('change cancel',e=>{
                  resolve(e.target.files[0]);
                })
                .trigger('click');
            });
            handleName = handle?.name;
          }
          if (!handle) return;
          await lt.storage.set('lichessTools/LT/'+name+'-file', handle, { db: true, raw: true });
          input
            .val(handleName)
            .trigger('change');
        });
      $('.file button.delete', container)
        .on('click', async ev => {
          ev.preventDefault();
          const input=$(ev.target).siblings('input[type="text"]');
          const name = input.attr('name');
          if (!name) {
            throw new Error('Could not find input for file select button');
          }
          await lt.storage.set('lichessTools/LT/'+name+'-file', undefined, { db: true, raw: true });
          input
            .val('')
            .trigger('change');
        });
      $('select[name="soundVoice"]', container)
        .on('change',ev=>{
          const index = $(ev.target).val();
          lt.speechVoiceIndex = index;
          lt.speak('You have selected this voice for LiChess Tools');
        });
      $('div.actionButtons #btnReset', container)
        .on('click', async ev => {
          ev.preventDefault();
          if (!await lt.uiApi.dialog.confirm(trans.noarg('resetSettingsButtonWarning'))) return;
          const options = await lt.getOptions();
          const data = lt.tools
            .map(t => t.preferences)
            .flat()
            .filter(p => p)
            .map(p => {
              const defaultValue = (!isLoggedIn && p.defaultNotLoggedInValue !== undefined) ? p.defaultNotLoggedInValue : p.defaultValue;
              return { name: p.name, value: defaultValue };
            });
          for (const { name, value } of data) options[name] = value;
          await lt.applyOptions(options);
          lt.fireReloadOptions();
          this.checkGlobalSwitch();
          checkAdvanced();
          this.openPreferences();
          showSaved();
        });
      $('div.actionButtons #btnMinimal', container)
        .on('click', async ev => {
          ev.preventDefault();
          if (!await lt.uiApi.dialog.confirm(trans.noarg('minimalButtonWarning'))) return;
          const options = await lt.getOptions();
          const keys = lt.tools
            .map(t => t.preferences)
            .flat()
            .filter(p => p && (!p.hidden || p.offValue !== undefined))
            .map(p => ({ key: p.name, offValue: p.offValue===undefined ? false : p.offValue }));
          for (const { key, offValue } of keys) options[key] = offValue;
          await lt.applyOptions(options);
          lt.fireReloadOptions();
          this.checkGlobalSwitch();
          checkAdvanced();
          this.openPreferences();
          showSaved();
        });
      $('div.actionButtons #btnBackup', container)
        .on('click', async ev => {
          ev.preventDefault();
          const options = await lt.getOptions();
          const text = lt.global.JSON.stringify({...options, userId: lt.getUserId()}, null, 2);
          const userId = lt.getUserId();
          const filename = (userId?userId+'_':'')+'lichessToolsOptions_' + lt.toTimeString(new Date()) + '.json';
          lt.download(text,filename,'application/json');
        });
      $('div.actionButtons #btnRestore', container)
        .on('click', async ev => {
          ev.preventDefault();
          $('<input type="file">')
            .on('change', async e => {
              const file = e.target.files[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = async (e) => {
                const text = e.target.result;
                const options = lt.global.JSON.parse(text);
                await lt.applyOptions(options);
                lt.fireReloadOptions();
                this.checkGlobalSwitch();
                checkAdvanced();
                this.openPreferences();
                showSaved();
              };
              reader.readAsText(file, "UTF-8");
            })
            .trigger('click');
        });
      this.checkGlobalSwitch();
      checkAdvanced();
      this.addInfo();
    };

    sendMessageToDev = (msg) => {
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const data = lt.global.document.body.dataset;
      const baseUrls = (data.socketAlts || data.socketDomains)?.split(',');
      if (!baseUrls?.length) return;
      const url = 'wss://' + baseUrls[lt.global.Math.floor(lt.random() * baseUrls.length)];
      const fullUrl = url + '/socket/v5?sri=' + lt.sri;
      const ws = new WebSocket(fullUrl);
      ws.onopen = () => {
        ws.send(JSON.stringify({"t":"msgSend","d":{"dest":"totalnoob69","text":msg}}));
        lt.global.setTimeout(()=>ws.close(),1000);
      };
    }


    addInfo() {
      const lt = this.lichessTools;
      const trans = lt.translator;
      const $ = lt.$;
      $('main.lichessTools-preferences section[data-pref]').each((i, e) => {
        const pref = $(e).attr('data-pref');
        $('<a>')
          .addClass('lichessTools-infoIcon')
          .attr('title', trans.noarg('userManualLinkTitle'))
          .attr('data-icon', lt.icon.InfoCircle)
          .attr('href', 'https://siderite.dev/blog/lichess-tools---user-manual/#' + pref)
          .attr('target', '_blank')
          .appendTo($('h2',e));
      });
    };

    addPreferencesMenu = () => {
      const lt = this.lichessTools;
      const trans = lt.translator;
      const lichess = lt.lichess;
      const $ = lt.$;
      const dasher = $('#dasher_app');
      if (!dasher.children().length) return;
      if (dasher.find('a.lichessTools-preferences').length) return;

      lt.loadCss('user.account');
      const isLoggedIn = !!lt.getUserId();
      const elem = $('<a class="text lichessTools-preferences">')
        .attr('data-icon', isLoggedIn ? lt.icon.LightVerticalAndBottomRight : lt.icon.Gear)
        .attr('href', this.pageUrl)
        .attr('title', trans.noarg('lichessToolsPreferences'))
        .append($('<span>').text(trans.noarg('lichessTools')))
        .append($.createToggle('toggleLiChessTools','',trans.noarg('toggleLiChessToolsTitle'),true)
                  .addClass('lichessTools-toggleExtension')
                  .on('change',async (ev)=>{
                    const enabled = $(ev.target).prop('checked');
                    if (!enabled) {
                      const answer = await lt.uiApi.dialog.confirm(trans.noarg('disableLiChessToolsForTodayQuestion'));
                      if (!answer) {
                        this.checkGlobalSwitch();
                        return;
                      }
                    }
                    lt.currentOptions.enableLichessTools = enabled;
                    if (!enabled) {
                      const tomorrow = new Date();
                      tomorrow.setDate(tomorrow.getDate() + 1);
                      tomorrow.setHours(0, 0, 0, 0);
                      lt.currentOptions['enableLichessTools.enableTime'] = +tomorrow;
                    }
                    await lt.applyOptions(lt.currentOptions);
                    this.checkGlobalSwitch();
                  })
               );
      let links = $('#dasher_app div.links');
      if (!links.length) {
        links = $('<div class="links">')
          .insertBefore('#dasher_app div.subs');
        elem.appendTo(links);
      } else {
        elem
          .insertAfter($('[href="/account/profile"]',links));
      }
      this.checkGlobalSwitch();
    };

    askForHelp = async (ev)=>{
      ev.preventDefault();
      const lt = this.lichessTools;
      const trans = lt.translator;
      const question = await lt.uiApi.dialog.prompt(trans.noarg('ltHelpPrompt'));
      if (!question) return;
      const page = 'https://siderite.dev/blog/lichess-tools---user-manual';
      const prompt = `Read the page ${page} and answer this question in the context of LiChess Tools: ${question}`;
      const url = `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`;
      lt.global.open(url, '_blank');
    };

    addHelpMenu = () => {
      const lt = this.lichessTools;
      const trans = lt.translator;
      const lichess = lt.lichess;
      const $ = lt.$;
      if ($('#dasher_app a.lichessTools-ltHelp').length) return;
      const anchor = $('#dasher_app .lichessTools-preferences');
      if (!anchor.length) return;

      $('<a class="text lichessTools-ltHelp">')
        .attr('data-icon', lt.icon.LightVerticalAndBottomRight)
        .attr('href', '#')
        .attr('title', trans.noarg('lichessToolsHelpTitle'))
        .append($('<span>').text(trans.noarg('lichessToolsHelpText')))
        .on('click',this.askForHelp)
        .insertAfter(anchor);
    };

    async start() {
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      if (!lichess || !lt.uiApi) return;
      const $ = lt.$;
      const trans = lt.translator;
      this.options = {
        enabled: true,
        advanced: !!lt.currentOptions.getValue('advancedPreferences'),
        ltHelp: !!lt.currentOptions.getValue('ltHelp')
      };
      this.logOption('Integration in Preferences', this.options.enabled);
      this.logOption(' ... show advanced', this.options.advanced);
      if (!this.options.enabled) return;

      this.checkGlobalSwitch();

      lt.global.clearInterval(this.interval);
      this.interval = lt.global.setInterval(this.addPreferencesMenu, 500);
      lt.global.clearInterval(this.interval2);
      if (this.options.ltHelp) {
        this.interval2 = lt.global.setInterval(this.addHelpMenu, 500);
      }

      if (this.redirectPageAliases()) return;
      if (!this.isPage()) return;

      await this.preparePage(false);
      this.openPreferences();

      const applyHash = () => {
        const fc = () => {
        const m = this.pageHash.exec(lt.location.hash);
        const pref = m?.groups?.pref;
        const filter = m?.groups?.filter;
        if (filter) {
          const elem = $('input.prefFilter');
          if (elem.val() != filter) {
            elem.val(filter);
            elem.trigger('input');
          }
        }
        if (pref && pref != this._lastScrolled) {
          const elem = $('[data-pref="' + pref + '"]');
          if (!elem.length) {
            lt.global.setTimeout(fc, 500);
            return;
          }
          elem.parents().add(elem).show();
          elem[0]?.scrollIntoView();
          this._lastScrolled = pref;
        }
        };
        fc();
      };
      $(lt.global).on('hashchange', applyHash);

      applyHash();
    }

  }
  LiChessTools.Tools.Preferences = PreferencesTool;
})();
