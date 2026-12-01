(() => {
  class TeamStatsTool extends LiChessTools.Tools.ToolBase {

    dependencies = ['AddNotifications'];

    preferences = [
      {
        name: 'teamStats',
        category: 'community',
        type: 'multiple',
        possibleValues: ['memberCount','notification'],
        defaultValue: 'memberCount',
        needsLogin: true
      }
    ];

    intl = {
      'en-US': {
        'options.community': 'Community',
        'options.teamStats': 'Team statistics',
        'teamStats.memberCount': 'Member count',
        'teamStats.notification': 'New members notification',
        'teamMemberCountTitle': 'LiChess Tools - member count chart',
        'newMembersText': '%s new members joined the team'
      },
      'ro-RO': {
        'options.community': 'Comunitate',
        'options.teamStats': 'Statistici echipe',
        'teamStats.memberCount': 'Num\u0103r membri',
        'teamStats.notification': 'Notificare membri noi',
        'teamMemberCountTitle': 'LiChess Tools - grafic cu num\u0103rul de membri',
        'newMembersText': '%s membri noi au intrat \u00een echip\u0103'
      }
    }

    deletedKey = '_deleted';

    drawTeamChart = (teamMap, width) => {
      if (!teamMap.size) return;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = Math.floor(width/1.75);

      const entries = Array.from(teamMap.entries())
        .filter(([dateKey])=>dateKey != this.deletedKey)
        .map(([dateStr, data]) => ({
          date: new Date(dateStr),
          value: data.nbMembers
        }))
        .sort((a, b) => a.date - b.date);
      if (!entries.length) return;
      const values = entries.map(e => e.value);

      const minVal = Math.min(...values);
      const maxVal = Math.max(...values);
      const valRange = maxVal - minVal || 1;

      const minDate = entries[0].date;
      const maxDate = entries.at(-1).date;
      const timeRange = maxDate - minDate || 86400000; // at least 1 day

      const w = canvas.width;
      const h = canvas.height;
      const ctx = canvas.getContext('2d');

      ctx.clearRect(0, 0, w, h);

      const padLeft = 50;
      const padRight = 20;
      const padTop = 20;
      const padBottom = 45;
      const plotW = w - padLeft - padRight;
      const plotH = h - padTop - padBottom;
      const yTicks = 5;

      ctx.fillStyle = '#f8f8f8';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#eee';
      ctx.lineWidth = 1;
      for (let i = 0; i <= yTicks; i++) {
        const y = padTop + (plotH * i) / yTicks;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(w - padRight, y);
        ctx.stroke();
      }

      const pts = entries.map(entry => ({
        x: padLeft + ((entry.date - minDate) / timeRange) * plotW,
        y: padTop + plotH * (1 - (entry.value - minVal) / valRange),
        label: entry.date.toISOString().slice(5, 10) // MM-DD
      }));

      ctx.strokeStyle = '#4499EE';
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();

      pts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();

      ctx.fillStyle = '#0066cc';
      pts.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#333';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      const labelStep = Math.max(1, Math.floor(pts.length / 6));
      pts.forEach((p, i) => {
        if (i % labelStep !== 0 && i !== pts.length - 1) return;
        ctx.fillText(p.label, p.x, h - padBottom + 8);
      });

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= yTicks; i++) {
        const val = Math.round(minVal + (valRange * (yTicks - i)) / yTicks);
        const y = padTop + (plotH * i) / yTicks;
        ctx.fillText(val.toLocaleString(), padLeft - 8, y);
      }

      ctx.strokeStyle = '#999';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, padTop);
      ctx.lineTo(padLeft, h - padBottom);
      ctx.lineTo(w - padRight, h - padBottom);
      ctx.stroke();

      return canvas;
    }

    handleTeamPage = async ()=>{
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;

      const info = lt.location.getTeamInfo();
      const teamName = info?.teamId;
      if (!teamName || teamName=='me') return;

      const userId = lt.getUserId().toLowerCase();
      const isLeader = !!$('section.team-show__meta a').filter((i,e)=>$(e).attr('href')?.toLowerCase().includes(userId)).length;

      await this.ensureLeaderTeams();
      const teamData = this.leaderTeams.get(teamName);

      if (!isLeader) {
        if (teamData) {
          lt.global.console.warn('Not a leader: deleting data for team name',teamName);
          teamData?.set(this.deletedKey,true);
          this.saveLeaderTeams();
        }
        return;
      }

      if (teamData) {
        teamData.delete(this.deletedKey);
        const container = $('.team-show__content__col2');
        if (container.length) {
          const canvas = this.drawTeamChart(teamData, container.width());
          if (canvas) {
            $(canvas)
              .addClass('lichessTools-memberCount')
              .attr('title',trans.noarg('teamMemberCountTitle'))
              .appendTo(container);
          }
        }
      } else {
        this.leaderTeams.set(teamName,new Map());
        this.saveLeaderTeams();
      }
    };

    updateStats = async ()=>{
      const lt = this.lichessTools;
      const $ = lt.$;
      const trans = lt.translator;
      await this.ensureLeaderTeams();
      if (!this.leaderTeams.size) return;

      const timeKey = new Date().toISOString().slice(0, 10);
      let save = false;
      for (const team of this.leaderTeams.keys()) {
        const existingData = this.leaderTeams.get(team);
        let teamData;
        if (!existingData.get(timeKey)) {
          teamData = await lt.api.team.getTeam(team);
          if (!teamData) {
            lt.global.console.warn('Team not found: deleting data for team',team);
            existingData.set(this.deletedKey,true);
            save = true;
            continue;
          }
          existingData.delete(this.deletedKey);
          existingData.set(timeKey,{ nbMembers: teamData.nbMembers });
          save = true;
        }
        if (this.options.notification && !existingData.get(this.deletedKey)) {
          const [prev, curr] = [...existingData].slice(-2).map(a=>a[1]);
          if (prev && curr && !curr.notifSeen) {
            const currMembers = curr.nbMembers || 0;
            const prevMembers = prev.nbMembers || 0;
            if (currMembers>prevMembers) {
              teamData ||= await lt.api.team.getTeam(team);
              const notification = {
                getEntries: async () => {
                  const entry = {
                    id: 'teamStats_'+team,
                    isNew: true,
                    icon: lt.icon.Group,
                    href: '/team/' + lt.global.encodeURIComponent(team),
                    content: $('<div>')
                      .append($('<strong>').text(teamData.name))
                      .append($('<span>').text(trans.pluralSame('newMembersText',currMembers - prevMembers)))
                      .html(),
                    handler: ()=> {
                      curr.notifSeen = true;
                      this.saveLeaderTeams();
                    }
                  };
                  return [entry];
                }
              };
              lt.notifications.add(notification);
            }
          }
        }
      }
      if (save) {
        await this.saveLeaderTeams();
      }
    };

    ensureLeaderTeams = async ()=>{
      const lt = this.lichessTools;
      if (!this.leaderTeams) {
        const dbKey = 'lichessTools/LT/teamData';
        let data = await lt.storage.get(dbKey,{ db: true });
        data = data ? lt.global.JSON.parse(data) : [];
        this.leaderTeams=new Map();
        for (const [k,v] of data) {
          this.leaderTeams.set(k,new Map(v));
        }
        if (!this.leaderTeams.size) {
          const leaderTeams = await lt.api.team.getLeaderTeams();
          for (const team of leaderTeams) {
            this.leaderTeams.set(team.id,new Map());
          }
        }
      }
    };

    saveLeaderTeams = async ()=>{
      const lt = this.lichessTools;
      if (!this.leaderTeams) return;
      const dbKey = 'lichessTools/LT/teamData';
      const data = [];
      for (const [k,v] of this.leaderTeams) {
        data.push([k,[...v.entries()]]);
      }
      await lt.storage.set(dbKey,data,{ db: true });
    };

    async start() {
      const lt = this.lichessTools;
      if (lt.location.isDevPage()) return;
      const value = lt.currentOptions.getValue('teamStats');
      this.logOption('Team stats', value);
      if (!lt.getUserId()) {
        lt.global.console.debug(' ... Disabled (not logged in)');
        return;
      }
      if (lt.currentOptions.enableLichessTools === false) return;
      this.options = {
        memberCount: lt.isOptionSet(value, 'memberCount'),
        notification: lt.isOptionSet(value, 'notification')
      };
      if (this.options.memberCount) {
        await this.handleTeamPage();
      }
      if (this.options.memberCount || this.options.notification) {
        await this.updateStats();
      }
    }

  }
  LiChessTools.Tools.TeamStats = TeamStatsTool;
})();
