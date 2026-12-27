export function formatBallSymbol(ball) {
  if (!ball) return '0';
  if (typeof ball === 'string' || typeof ball === 'number') return String(ball);
  if (ball.wicket) return 'W';
  const extraType = String(ball.extraType || 'NONE').toUpperCase();
  const extras = Number(ball.extras ?? 0);
  const batterRuns = Number(ball.batterRuns ?? 0);
  if (extraType === 'WIDE') return extras > 1 ? `${extras}Wd` : 'Wd';
  if (extraType === 'NO_BALL') return batterRuns > 0 ? `${batterRuns}+Nb` : 'Nb';
  if (extraType === 'BYE') return `${extras || 1}B`;
  if (extraType === 'LEG_BYE') return `${extras || 1}Lb`;
  return String(ball.runs ?? ball.totalRuns ?? 0);
}

export function classifyBallEvent(ball) {
  if (!ball) return null;
  if (ball.wicket) return 'WICKET';
  const extraType = String(ball.extraType || 'NONE').toUpperCase();
  if (extraType !== 'NONE') {
    if (extraType === 'WIDE') return 'WD';
    if (extraType === 'NO_BALL') return 'NB';
    if (extraType === 'BYE') return 'BYE';
    if (extraType === 'LEG_BYE') return 'LB';
    return 'EXTRA';
  }
  const runs = Number(ball.batterRuns ?? ball.runs ?? ball.totalRuns ?? 0);
  if (runs === 6) return 'SIX';
  if (runs === 4) return 'FOUR';
  if (runs === 0) return 'DOT';
  return null;
}

export function sortBallsDesc(list) {
  return [...list].sort((a, b) => {
    const sa = Number(a?.seq ?? a?.sequenceNo ?? 0);
    const sb = Number(b?.seq ?? b?.sequenceNo ?? 0);
    return sb - sa;
  });
}
