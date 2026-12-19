/* 수업 화면에 전달할 공개 자료만 구성한다. 토큰·주문·강사 메모는 포함하지 않는다. */
(function (root) {
  'use strict';
  const copy = (x) => JSON.parse(JSON.stringify(x));
  const keys = ['id','title','sub','goal','english','levels','steps','codes','build','demo','quiz','tips','fixes','rules','settings','coreSteps','missions','starterSteps','resources','required'];
  function publicBlock(block) {
    const out = {};
    keys.forEach((k) => { if (block[k] !== undefined) out[k] = copy(block[k]); });
    return out;
  }
  function queue(session, blocks) {
    return (session.blocks || []).flatMap((entry, i) => {
      if (entry && entry.note) return [{ key: 'note-' + i, block: { id: 'note-' + i, title: String(entry.note.t || '활동'), goal: String(entry.note.d || ''), steps: [] }, review: false }];
      const id = typeof entry === 'string' ? entry : entry.id;
      return blocks[id] ? [{ key: id + '-' + i, block: publicBlock(blocks[id]), review: !!entry.review }] : [];
    });
  }
  function payload(item, view, session) {
    return { block: publicBlock(item.block), review: !!item.review, session: String(session), view: {
      mode: ['explain','demo','review','mission'].includes(view.mode) ? view.mode : 'explain',
      step: Math.max(0, Number(view.step) || 0), code: Math.max(0, Number(view.code) || 0),
      question: Math.max(0, Number(view.question) || 0), reveal: !!view.reveal,
      level: ['min','basic','chal'].includes(view.level) ? view.level : 'min',
      codes: copy(view.codes || {})
    }};
  }
  const model = { publicBlock, queue, payload };
  if (typeof module !== 'undefined') module.exports = model;
  root.DMClassModel = model;
})(typeof window === 'undefined' ? globalThis : window);
