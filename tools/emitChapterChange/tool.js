(() => {
  class EmitChapterChangeTool extends LiChessTools.Tools.ToolBase {

    async start() {
      const lt = this.lichessTools;
      const lichess = lt.lichess;
      if (!lichess) return;
      const study = lichess?.analysis?.study;
      if (!study) return;

      let previousChapterId = study.currentChapter()?.id;
      let prevChapters = new Set(study.chapters.list.all().map(c=>c.id));

      if (!lt.isWrappedFunction(study.onReload, 'chapterChange')) {
        study.onReload = lt.wrapFunction(study.onReload, {
          id: 'chapterChange',
          after:($this,result,...args) => {
            const study = lichess.analysis.study;
            const currChapterId = study.currentChapter()?.id;
            if (previousChapterId != currChapterId) {
              previousChapterId = currChapterId;
              lt.pubsub.emit('lichessTools.chapterChange', currChapterId);
            }
            const chapterList = new Set(study.chapters.list.all().map(c=>c.id));
            const newChapters = chapterList.difference(prevChapters);
            if (newChapters.size) {
              lt.pubsub.emit('lichessTools.chapterAdd', [...newChapters]);
            }
            const deletedChapters = prevChapters.difference(chapterList);
            if (deletedChapters.size) {
              lt.pubsub.emit('lichessTools.chapterDelete', [...deletedChapters]);
            }
            prevChapters = chapterList;
          }
        });
      }
    }
  }
  LiChessTools.Tools.EmitChapterChange = EmitChapterChangeTool;
})();
