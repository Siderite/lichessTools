(() => {
  class CommonTeamsTool extends LiChessTools.Tools.ToolBase {

    dependencies = ['EmitRedraw'];

    preferences = [
      {
        name: 'commonTeams',
        category: 'play',
        type: 'single',
        possibleValues: [false, true],
        defaultValue: false,
        advanced: true
      }
    ];

    intl = {
      'en-US': {
        'options.play': 'Play',
        'options.commonTeams': 'Show common teams',
        'commonTeamsTitlePrefix:one': 'LiChess Tools - one common team',
        'commonTeamsTitlePrefix': 'LiChess Tools - %s common teams'
      },
      'ro-RO': {
        'options.play': 'Joc',
        'options.commonTeams': 'Arat\u0103 echipe comune',
        'commonTeamsTitlePrefix:one': 'LiChess Tools - o echip\u0103 comun\u0103',
        'commonTeamsTitlePrefix': 'LiChess Tools - %s echipe comune'
      }
    }

    teamsCache = new LiChessTools.MaxSizedMap(1000);
    refreshTeams = async () => {
      const lt = this.lichessTools;
      const $ = lt.$;
      const lichess = lt.lichess;
      const trans = lt.translator;
      const crosstable = $('div.crosstable');
      if (!crosstable.length || crosstable.prop('checkedCommonTeams')) return;
      const commonTeamsLink = $('a.lichessTools-commonTeams');
      if (commonTeamsLink.length) return;
      const teamsArr = [];
      const promises = [];
      const userLinks = $('.game__meta__players a.user-link');
      if (userLinks.length<2) return;
      // Mark the page scanned before the fetches, so a failing fetch still leaves it scanned once.
      crosstable.prop('checkedCommonTeams',true);
      userLinks
        .each((i, e) => {
          if (e.checkedCommonTeams) return;
          e.checkedCommonTeams = true;
          const hrefUserId = lt.userIdFromLink(e);
          if (!hrefUserId) return;
          promises.push((async () => {
            try {
              let teams = this.teamsCache.get(hrefUserId);
              if (!teams) {
                teams = await lt.api.team.getUserTeams(hrefUserId);
                this.teamsCache.set(hrefUserId,teams);
              }
              teamsArr.push(teams);
            } catch (err) {
              lt.debug && lt.global.console.debug('commonTeams teams fetch failed',err);
            }
          })());
        });
      await Promise.all(promises);
      if (teamsArr.length<2) return;

      let commonTeams = null;
      for (const teams of teamsArr) {
        commonTeams = commonTeams?.filter(t => teams.find(tt => tt.id == t.id)) || teams;
      }
      if (!commonTeams.length) return;
      const teamId = commonTeams[0].id;
      const prefix = trans.plural('commonTeamsTitlePrefix', commonTeams.length, commonTeams.length);
      const isLichessToolsTeam = !!commonTeams.find(t => t.id == 'l1chess-tools-users-team');
      const linkElement = $('<a class="lichessTools-commonTeams" target="_blank">')
        .attr('title', prefix + ':\r\n' + commonTeams.map(t => '  ' + t.name).join('\r\n'))
        .attr('href', '/team/' + lt.global.encodeURIComponent(teamId))
        .appendTo(crosstable);
      if (isLichessToolsTeam) {
        linkElement
          .addClass('lichessTools-lichessToolsTeam')
          .attr('data-icon', lt.icon.Tools);
      } else {
        const flair = commonTeams[0].flair;
        if (flair) {
          $('<img class="uflair">')
            .attr('src', lichess.asset.flairSrc(flair))
            .appendTo(linkElement);
        } else {
          linkElement
            .attr('data-icon', lt.icon.Group);
        }
      }
    };

    async start() {
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      const $ = lt.$;
      const value = lt.currentOptions.getValue('commonTeams');
      this.logOption('Common teams', value);
      $('a.lichessTools-commonTeams').remove();
      // Clear the scan markers as well as the link, so re-entering rescans the page.
      $('div.crosstable').prop('checkedCommonTeams',false);
      $('.game__meta__players a.user-link').each((i, e) => { e.checkedCommonTeams = false; });
      this.teamsCache.clear();
      lt.pubsub.off('lichessTools.redraw', this.refreshTeams);
      if (!value) return;
      lt.pubsub.on('lichessTools.redraw', this.refreshTeams);
      this.refreshTeams();
    }

  }
  LiChessTools.Tools.CommonTeams = CommonTeamsTool;
})();
