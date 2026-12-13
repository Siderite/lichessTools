(() => {
  class MainPageElementsTool extends LiChessTools.Tools.ToolBase {
    dependencies = ['Dialog', 'ChessOps'];


    preferences = [
      {
        name: 'mainPageElements',
        category: 'appearance',
        type: 'multiple',
        possibleValues: [
          'side', 'side_streams', 'side_spotlights', 'side_timeline', 
          'app','app_bullet','app_blitz','app_rapid','app_classical',
          'table', 'tv', 'blog', 'puzzle', 'support', 'feed', 'tours', 
          'about', 'extraCounters', 'recentGames','checkOrDie'],
        defaultValue: 'side, side_streams, side_spotlights, side_timeline,'+ 
          'app, app_bullet, app_blitz, app_rapid, app_classical,'+
          'table, tv, blog, puzzle, support, feed, tours,'+ 
          'about, extraCounters',
        advanced: true
      }
    ];

    intl = {
      'en-US': {
        'options.appearance': 'Appearance',
        'options.mainPageElements': 'Lobby page elements',
        'mainPageElements.side': 'Side',
        'mainPageElements.app': 'Play grid',
        'mainPageElements.table': 'Play buttons',
        'mainPageElements.tv': 'TV',
        'mainPageElements.blog': 'Blog',
        'mainPageElements.puzzle': 'Daily puzzle',
        'mainPageElements.support': 'Support',
        'mainPageElements.feed': 'Feed',
        'mainPageElements.tours': 'Tournaments',
        'mainPageElements.about': 'About',
        'mainPageElements.side_streams': 'Side:streams',
        'mainPageElements.side_spotlights': 'Side:spotlights',
        'mainPageElements.side_timeline': 'Side:timeline',
        'mainPageElements.app_bullet': 'Play:bullet',
        'mainPageElements.app_blitz': 'Play:blitz',
        'mainPageElements.app_rapid': 'Play:rapid',
        'mainPageElements.app_classical': 'Play:classical',
        'mainPageElements.extraCounters': 'Extra counters',
        'mainPageElements.recentGames': 'Recent games',
        'mainPageElements.checkOrDie': 'Check or Die puzzle',
        'totalGamesPlayed': 'Total games: %s',
        'yearGamesPlayed': 'Games this year: %s',
        'monthGamesPlayed': 'Games this month: %s',
        'dayGamesPlayed': 'Games today: %s',
        'recentGamesHeaderText': 'Recent games',
        'moreGamesText': 'More >',
        'AiGameText': 'Computer level %s',
        'counterPieTimeMode': 'time',
        'counterPieCountMode': 'count',
        'countersPieTitle': `Time controls last month ($mode):
  Bullet: $bullet%
  Fast: $fast%
  Slow: $slow%`,
        'checkOrDieText': 'Check or Die',
        'checkOrDieManualTitle': 'LiChess Tools - Lobby page elements manual (EN)',
        'checkOrDiePlayTitle': 'LiChess Tools - Check or Die puzzle',
        'checkOrDieDialogTitle': 'Check or Die',
        'nextPuzzleButtonText': 'Next puzzle',
        'checkOrDieWebsiteButtonText': 'Check or Die website',
        'seeSolutionButtonText': 'See solution',
        'checkOrDieRulesText': 'Mate with only checks in %s moves'
      },
      'ro-RO': {
        'options.appearance': 'Aspect',
        'options.mainPageElements': 'Elemente pagin\u0103 principal\u0103',
        'mainPageElements.side': 'Lateral',
        'mainPageElements.app': 'Gril\u0103 jocuri',
        'mainPageElements.table': 'Butoane joc',
        'mainPageElements.tv': 'TV',
        'mainPageElements.blog': 'Blog',
        'mainPageElements.puzzle': 'Puzzle zilnic',
        'mainPageElements.support': 'Suport',
        'mainPageElements.feed': 'Nout\u0103\u0163i',
        'mainPageElements.tours': 'Turnee',
        'mainPageElements.about': 'Despre',
        'mainPageElements.side_streams': 'Lateral:stream-uri',
        'mainPageElements.side_spotlights': 'Lateral:prim-plan',
        'mainPageElements.side_timeline': 'Lateral:activitate recent\u0103',
        'mainPageElements.app_bullet': 'Joc:bullet',
        'mainPageElements.app_blitz': 'Joc:blitz',
        'mainPageElements.app_rapid': 'Joc:rapid',
        'mainPageElements.app_classical': 'Joc:clasic',
        'mainPageElements.extraCounters': 'Contoare \u00een plus',
        'mainPageElements.recentGames': 'Jocuri recente',
        'mainPageElements.checkOrDie': 'Puzzle Check or Die',
        'totalGamesPlayed': 'Total jocuri: %s',
        'yearGamesPlayed': 'Jocuri anul acesta: %s',
        'monthGamesPlayed': 'Jocuri luna aceasta: %s',
        'dayGamesPlayed': 'Jocuri azi: %s',
        'recentGamesHeaderText': 'Jocuri recente',
        'moreGamesText': 'Mai mult >',
        'AiGameText': 'Calculator de nivel %s',
        'counterPieTimeMode': 'timp',
        'counterPieCountMode': 'num\u0103r',
        'countersPieTitle': `Controale timp luna trecut\u0103 ($mode):
  Bullet: $bullet%
  Rapide: $fast%
  \u00e2ncete: $slow%`,
        'checkOrDieText': 'Check or Die',
        'checkOrDieManualTitle': 'LiChess Tools - manual pentru Elemente pagin\u0103 principal\u0103 (EN)',
        'checkOrDiePlayTitle': 'LiChess Tools - puzzle Check or Die',
        'checkOrDieDialogTitle': 'Check or Die',
        'nextPuzzleButtonText': 'Urm\u0103torul puzzle',
        'checkOrDieWebsiteButtonText': 'Pagina Check or Die',
        'seeSolutionButtonText': 'Vezi solu\u0163ia',
        'checkOrDieRulesText': 'D\u0103 mat doar cu \u015furi \u00een %s mut\u0103ri'
      }
    }

    hashChange = () => {
      const lt = this.lichessTools;
      lt.location.reload();
    }

    applyLobbyElements = async ()=>{
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const trans = lt.translator;
      const $ = lt.$;
      if (!this.initialGrid) {
        this.initialGrid = $('main').css('grid-template-areas');
      }
      $('main')
        .toggleClass('lichessTools-lobbyPlay', this.isPlay);
      if (this.isPlay) {
        lt.global.document.title = $('#topnav > section:first-child span.play').text() + ' ' + lt.icon.BulletPoint + ' ' + lt.location.hostname;
      } else {
        const grid = this.initialGrid.replace(/[a-z]+/g, t => {
          const ft = t === 'timeline' ? 'side' : t;
          const res = this.options[ft]
                        || (ft == 'side' && $('.lichessTools-pins *,.lichessTools-dailyQuote.side').length)
                        || (ft == 'puzzle' && this.options.checkOrDie)
            ? t
            : (ft == 'tv' && !this.options.tv ? 'side' :  '.').padEnd(t.length, ' ');
          return res;
        });
        $('main').css('grid-template-areas', grid);
        $('main .lobby__side').toggleClassSafe('lichessTools-hideElement', !this.options.side);
        $('main .lobby__streams').toggleClassSafe('lichessTools-hideElement', !this.options.side || !this.options.side_streams);
        $('main .lobby__spotlights').toggleClassSafe('lichessTools-hideElement', !this.options.side || !this.options.side_spotlights);
        $('main .lobby__timeline').toggleClassSafe('lichessTools-hideElement', !this.options.side || !this.options.side_timeline);
        $('main .lobby__app').toggleClassSafe('lichessTools-hideElement', !this.options.app);
        $('main .lobby__app').find('div[data-id="1+0"],div[data-id="2+1"]')
          .toggleClassSafe('lichessTools-hideElement', !this.options.app || !this.options.app_bullet);
        $('main .lobby__app').find('div[data-id="3+0"],div[data-id="3+2"],div[data-id="5+0"],div[data-id="5+3"]')
          .toggleClassSafe('lichessTools-hideElement', !this.options.app || !this.options.app_blitz);
        $('main .lobby__app').find('div[data-id="10+0"],div[data-id="10+5"],div[data-id="15+10"]')
          .toggleClassSafe('lichessTools-hideElement', !this.options.app || !this.options.app_rapid);
        $('main .lobby__app').find('div[data-id="30+0"],div[data-id="30+20"]')
          .toggleClassSafe('lichessTools-hideElement', !this.options.app || !this.options.app_classical);
        $('main .lobby__table').toggleClassSafe('lichessTools-hideElement', !this.options.table);
        $('main .lobby__tv').toggleClassSafe('lichessTools-hideElement', !this.options.tv);
        $('main .lobby__blog').toggleClassSafe('lichessTools-hideElement', !this.options.blog);
        $('main .lobby__puzzle').toggleClassSafe('lichessTools-hideElement', !this.options.puzzle);
        $('main .lobby__support').toggleClassSafe('lichessTools-hideElement', !this.options.support);
        $('main .lobby__feed').toggleClassSafe('lichessTools-hideElement', !this.options.feed);
        $('main .lobby__tournaments-simuls').toggleClassSafe('lichessTools-hideElement', !this.options.tours);
        $('main .lobby__about').toggleClassSafe('lichessTools-hideElement', !this.options.about);

        if (this.options.side && !this.options.side_timeline && this.options.feed) {
          if (!$('.lobby__side').parent().is('.lobby__feed')) {
            $('.lobby__feed').appendTo('.lobby__side');
          }
        } else {
          if (!$('.lobby__side .lobby__feed').parent().is('main.lobby')) {
            $('.lobby__side .lobby__feed').appendTo('main.lobby');
          }
        }

        this.addRecentGames();

        this.addCheckOrDie();
      }
    };

    addRecentGames = async ()=>{
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const trans = lt.translator;
      const $ = lt.$;
      $('.lichessTools-recentGames').remove();
      const userId = lt.getUserId();
      if (!userId || !this.options.recentGames) return;

      const playAgainstComputerTitle = trans.noarg('playAgainstComputer');
      if (!playAgainstComputerTitle) {
        lt.global.console.warn('Could not determine playAgainstComputer translation string!');
      }
      $('button.lobby__start__button--ai').attr('title',playAgainstComputerTitle);
      const container = $('<div class="lichessTools-recentGames">')
        .append($('<div class="header">').text(trans.noarg('recentGamesHeaderText')));

      const results = [];
      const games = await lt.api.game.getUserGamesJson(userId,{ moves: false, max: 8 });
      games.sort((g1,g2)=>(g2.lastMoveAt || g2.createdAt) - (g1.lastMoveAt || g1.createdAt));
      for (const game of games) {
        const id = game.id
        const variant = game.variant;
        const variantClass = variant
          ? variant.toLowerCase()
          : 'standard';
        let timeControlClass =  game.perf;
        const white = game.players?.white?.aiLevel
          ? trans.pluralSame('AiGameText',game.players.white.aiLevel)
          : game.players?.white?.user?.name;
        const black = game.players?.black?.aiLevel
          ? trans.pluralSame('AiGameText',game.players.black.aiLevel)
          : game.players?.black?.user?.name;
        const userWhite = game.players?.white?.user?.id == userId;
        const opponentId = userWhite ? black : white;
        const [opponentRating, yourRating, deltaRating] = userWhite 
          ? [+game.players?.black?.rating || '',+game.players?.white?.rating || '',+game.players?.white?.ratingDiff || '']
          : [+game.players?.white?.rating || '',+game.players?.black?.rating || '',+game.players?.black?.ratingDiff || ''];
        const href = '/game/' + id + (userWhite?'':'/black');
        const winner = game.winner;
        let resultClass = '';
        if (winner === 'white') resultClass = userWhite?'win':'loss';
        if (winner === 'black') resultClass = userWhite?'loss':'win';
        results.push({
         href,
         variantClass,
         timeControlClass,
         opponentId,
         opponentRating,
         resultClass,
         userWhite,
         yourRating,
         deltaRating
        });
      }

      const users = await lt.api.user.getUsers([...new Set(results.map(r=>r.opponentId).filter(id=>id))]);
      for (const result of results) {
        const user = users.find(u=>u.id == result.opponentId);
        if (user) {
          result.opponentName = (user.title?user.title+' ':'') + user.username;
        }
        const name = result.opponentName || result.opponentId;
        let titleText='';
        if (result.yourRating) titleText+=result.yourRating;
        if (result.deltaRating) {
          titleText+=' ('+(result.deltaRating>0?'+':'')+result.deltaRating+')';
        }
        $('<a class="game">')
          .attr('title',titleText)
          .addClass(result.variantClass)
          .addClass(result.resultClass)
          .addClass(result.timeControlClass)
          .toggleClass('white',result.userWhite)
          .attr('href',result.href)
          .append($('<span>').text(name+(result.opponentRating?' '+result.opponentRating:'')))
          .appendTo(container)
          .each((i,e)=>lichess.powertip?.manualGame(e));
      }
      $('<a class="moreGames">')
        .attr('href',`https://lichess.org/@/${userId}/search#games`)
        .text(trans.noarg('moreGamesText'))
        .appendTo(container);

      container
        .insertAfter('.lobby__start')
      
    };


    addCheckOrDie = async ()=>{
      const CheckOrDieClass = this.constructor.CheckOrDie;
      if (!CheckOrDieClass) return;
      if (!this.checkOrDie) this.checkOrDie = new CheckOrDieClass(this);
      await this.checkOrDie.add();
    };

    addPieChart = async (container)=>{
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const $ = lt.$;
      const trans = lt.translator;

      const data = this.explorerInfo;
      if (!data?.bulletGames) return;

      const bullet = data.bulletGames * (this.pieTime ? 2 : 1);
      const fast = data.fastGames * (this.pieTime ? 8 : 1);
      const slow = data.slowGames * (this.pieTime ? 40 : 1);

      const total = bullet + fast + slow;
      if (total === 0) return;

      const bulletPerc = Math.round((bullet / total) * 10000)/100;
      const fastPerc = Math.round((fast / total) * 10000)/100;
      const slowPerc = Math.round(10000 - (bulletPerc + fastPerc)*100)/100;

      container.find('.lichessTools-countersPie').remove();
      const pie = $('<div class="lichessTools-countersPie">')
        .css('--p1',bulletPerc + '%')
        .css('--p2',(bulletPerc+fastPerc) + '%')
        .on('click',(ev)=>{
          ev.preventDefault();
          this.pieTime = !this.pieTime;
          this.addPieChart(container);
        })
        .appendTo(container);

      const formatter = new Intl.NumberFormat('en-US');
      const tooltip = trans.noarg('countersPieTitle')
                        .replace('$mode',this.pieTime
                                           ? trans.noarg('counterPieTimeMode')
                                           : trans.noarg('counterPieCountMode')
                        )
                        .replace('$bullet',formatter.format(bulletPerc))
                        .replace('$fast',formatter.format(fastPerc))
                        .replace('$slow',formatter.format(slowPerc));
      pie.attr('title',tooltip);
    }

    updateCounters = async ()=>{
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const $ = lt.$;
      const console = lt.global.console;
      const Intl = lt.global.Intl;
      const trans = lt.translator;
      const countersElem = $('.lobby__counters');
      if (!countersElem.length) return;
      if (!this.explorerInfo) {
        this.explorerInfo=await lt.api.game.getLichessGameData();
      }
      if (!this.explorerInfo) {
        console.log('Could not get Lichess game data!');
        return;
      }
      let container = countersElem.find('.lichessTools-extraCounters');
      if (!this.options.extraCounters) {
        container.remove();
        return;
      }
      if (!container.length) {
        container = $('<span class="lichessTools-extraCounters">')
          .append('<span class="total">')
          .append('<span class="year">')
          .append('<span class="month">')
          .append('<span class="day">')
          .appendTo(countersElem);
        this.addPieChart(countersElem);
      }
      const gamesInPlay = +(countersElem.find('a[href="/games"] strong').text().replaceAll(/,/g,'')) || 0;
      const currentDate = new Date();
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1;
      
      const millisecondsPerMonth = 365.25*86400*1000/12;

      const lastDateInDb = new Date(this.explorerInfo.dbYear,this.explorerInfo.dbMonth,1);
      const qMonth = (currentDate-lastDateInDb) / millisecondsPerMonth;
      const totalGames = Math.round(this.explorerInfo.totalGames+this.explorerInfo.monthGames*qMonth+gamesInPlay);

      const startOfYear = new Date(year, 0, 1, 0, 0, 0);
      const startOfNextYear = new Date(year + 1, 0, 1, 0, 0, 0);
      const qYear = (currentDate - startOfYear) / (startOfNextYear - startOfYear);
      const yearGames = Math.round(this.explorerInfo.monthGames*12*qYear+gamesInPlay);

      const startOfMonth = new Date(year, month-1, 1);
      const startOfNextMonth = new Date(year, month, 1);
      const monthGames = Math.round((currentDate - startOfMonth) / (startOfNextMonth - startOfMonth) * this.explorerInfo.monthGames + gamesInPlay) ;
      const daysPerMonth = (startOfNextMonth-startOfMonth)/86400000;
      
      const startOfDay = new Date(year, month-1, currentDate.getDate());
      const startOfNextDay = new Date(year, month-1, currentDate.getDate()+1);
      const dayGames = Math.round((currentDate - startOfDay) / (startOfNextDay - startOfDay) * this.explorerInfo.monthGames/daysPerMonth + gamesInPlay) ;

      const formatter = new Intl.NumberFormat('en-US');
      container.find('.total').text(trans.pluralSame('totalGamesPlayed',formatter.format(totalGames)));
      container.find('.year').text(trans.pluralSame('yearGamesPlayed',formatter.format(yearGames)));
      container.find('.month').text(trans.pluralSame('monthGamesPlayed',formatter.format(monthGames)));
      container.find('.day').text(trans.pluralSame('dayGamesPlayed',formatter.format(dayGames)));

      this.extraCountersTimeout = lt.global.setTimeout(this.updateCounters,lt.random()*1500);
    };

    async start() {
      const lt = this.lichessTools;
      const value = lt.currentOptions.getValue('mainPageElements');
      this.logOption('Lobby page elements', value);
      const lichess = lt.lichess;
      const $ = lt.$;
      const trans = lt.translator;
      const userId = lt.getUserId();
      this.options = {
        get side() {
          return lt.isOptionSet(value, 'side')
                   ? this.side_streams || this.side_spotlights || this.side_timeline
                   : false;
        },
        get app_all() {
          return this.app_bullet && this.app_blitz && this.app_rapid && this.app_classical;
        },
        side_streams: lt.isOptionSet(value, 'side_streams'),
        side_spotlights: lt.isOptionSet(value, 'side_spotlights'),
        side_timeline: userId && lt.isOptionSet(value, 'side_timeline'),
        app: lt.isOptionSet(value, 'app'),
        app_bullet: lt.isOptionSet(value, 'app_bullet'),
        app_blitz: lt.isOptionSet(value, 'app_blitz'),
        app_rapid: lt.isOptionSet(value, 'app_rapid'),
        app_classical: lt.isOptionSet(value, 'app_classical'),
        table: lt.isOptionSet(value, 'table'),
        tv: lt.isOptionSet(value, 'tv'),
        blog: lt.isOptionSet(value, 'blog'),
        puzzle: lt.isOptionSet(value, 'puzzle'),
        support: lt.isOptionSet(value, 'support'),
        feed: lt.isOptionSet(value, 'feed'),
        tours: lt.isOptionSet(value, 'tours'),
        about: lt.isOptionSet(value, 'about'),
        extraCounters: lt.isOptionSet(value, 'extraCounters'),
        recentGames: lt.isOptionSet(value, 'recentGames'),
        checkOrDie: lt.isOptionSet(value, 'checkOrDie'),
        get allSet() {
          return this.side && this.app && this.app_all && this.table && this.tv && this.blog &&
            this.puzzle && this.support && this.feed && this.tours && this.about && this.extraCounters && this.recentGames && this.checkOrDie;
        },
        get noneSet() {
          return !this.side && !this.app && !this.table && !this.tv && !this.blog &&
            !this.puzzle && !this.support && !this.feed && !this.tours && !this.about && !this.extraCounters && !this.recentGames && !this.checkOrDie;
        }
      };
      if (!this.options.side_streams && !this.options.side_spotlights && !this.options.side_timeline) {
        this.options.side_streams = true;
        this.options.side_spotlights = true;
        this.options.side_timeline = true;
      }
      if (!this.options.app_bullet && !this.options.app_blitz && !this.options.app_rapid && !this.options.app_classical) {
        this.options.app_bullet = true;
        this.options.app_blitz = true;
        this.options.app_rapid = true;
        this.options.app_classical = true;
      }
      $('main.lobby').observer()
        .off('.lobby__app-pools',this.applyLobbyElements);
      if (this.options.allSet || this.options.noneSet) {
        if (this.initialGrid) {
          $('main')
            .removeClass('lichessTools-lobbyPlay')
            .css('grid-template-areas', '');
          $('main.lobby .lichessTools-hideElement')
            .removeClass('lichessTools-hideElement');
        }
        if (!$('.lobby__side .lobby__feed').parent().is('main.lobby')) {
          $('.lobby__side .lobby__feed').appendTo('main.lobby');
        }
        return;
      }
      this.isPlay = false;
      if (!this.options.app) {
        if (!lt.isMobile()) {
          $('#topnav > section:first-child > a').attr('href', '/#play');
        }
        this.isPlay = lt.location.hash == '#play';
      } else {
        $('#topnav > section:first-child > a').attr('href', '/');
      }
      if (!$('main').is('.lobby')) return;
      $('.lichessTools-extraCounters').remove();
      lt.global.clearTimeout(this.extraCountersTimeout);
      if (this.options.extraCounters) {
        this.extraCountersTimeout = lt.global.setTimeout(this.updateCounters,1000);
      }
      $(lt.global).off('hashchange', this.hashChange);
      if (!this.options.app) {
        $(lt.global).on('hashchange', this.hashChange);
      }
      this.applyLobbyElements();
      $('main.lobby').observer()
        .on('.lobby__app-pools',this.applyLobbyElements);
    }
  }
  LiChessTools.Tools.MainPageElements = MainPageElementsTool;
})();
