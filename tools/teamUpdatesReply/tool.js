(() => {
  class TeamUpdatesReplyTool extends LiChessTools.Tools.ToolBase {

    preferences = [
      {
        name: 'teamUpdatesReply',
        category: 'community',
        type: 'single',
        possibleValues: [false, true],
        defaultValue: true,
        advanced: true
      }
    ];

    intl = {
      'en-US': {
        'options.community': 'Community',
        'options.teamUpdatesReply': 'Reply to team updates',
        'replyToUpdateText': 'Reply',
        'replyToUpdateTitle': 'LiChess Tools - reply to %s'
      },
      'ro-RO': {
        'options.community': 'Comunitate',
        'options.teamUpdatesReply': 'R\u0103spuns la actualiz\u0103ri echip\u0103',
        'replyToUpdateText': 'R\u0103spunde',
        'replyToUpdateTitle': 'LiChess Tools - r\u0103spunde-i lui %s'
      }
    }

    // The update blocks Lichess writes: the latest one on a team page and every entry
    // of the team updates page.
    updateSelector = 'article.team-show__update__last, div.team-update__convo__update';
    // The author is the name in the meta line, so the meta is read first: an update may
    // name or link other people in its body, and those are no one to reply to.
    metaSelector = 'div.team-show__update__meta, div.team-update__convo__update__meta';

    getAuthor = (update)=>{
      const lt = this.lichessTools;
      const $ = lt.$;
      const meta = $(this.metaSelector, update);
      const anchors = meta.length
        ? $('a[href^="/@/"]', meta)
        : $('a[href^="/@/"]', update);
      if (!anchors.length) return null;
      const href = $(anchors[0]).attr('href');
      // The id keeps the spelling the page writes; only the self-comparison is lowered.
      return /^\/@\/([\w.-]+)/i.exec(href)?.[1];
    };

    addReplyLink = (update)=>{
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      if ($('a.lichessTools-replyToUpdate', update).length) return;
      const author = this.getAuthor(update);
      // Your own inbox chat answers nothing, so an update you wrote gets no button.
      if (!author || author.toLowerCase() == lt.getUserId()?.toLowerCase()) return;
      $('<a class="lichessTools-replyToUpdate" target="_blank">')
        .attr('href', '/inbox/' + author)
        .attr('title', trans.format(trans.noarg('replyToUpdateTitle'), [author]))
        .attr('data-icon', lt.icon.Envelope)
        .text(trans.noarg('replyToUpdateText'))
        .appendTo(update);
    };

    addReplyLinks = ()=>{
      const lt = this.lichessTools;
      const $ = lt.$;
      if (!this.options.enabled) return;
      $(this.updateSelector).each((i,e)=>this.addReplyLink(e));
    };

    async start() {
      const lt = this.lichessTools;
      const $ = lt.$;
      const value = lt.currentOptions.getValue('teamUpdatesReply');
      this.logOption('Team updates reply', value);
      if (lt.currentOptions.enableLichessTools === false) return;
      this.options = { enabled: !!value };
      $('a.lichessTools-replyToUpdate').remove();
      // The page is a container only once Lichess has written it, so the observer is
      // bound to whichever one the page has.
      const container = $('main').length ? $('main') : $('body');
      container.observer().off(this.updateSelector, this.addReplyLinks);
      if (!this.options.enabled) return;
      if (!lt.location.isTeamPage()) return;
      container.observer().on(this.updateSelector, this.addReplyLinks, {
        subtree: true,
        childList: true,
        attributes: false,
        characterData: false,
        withNodes: true
      });
      this.addReplyLinks();
    }

  }
  LiChessTools.Tools.TeamUpdatesReply = TeamUpdatesReplyTool;
})();
