/** Exact source-frame selections shared by contact sheets and standalone review pictures. */
const balancedSum = (terms: readonly string[]): string => {
  if (terms.length <= 16) return terms.join('+');
  const middle = Math.floor(terms.length / 2);
  return '(' + balancedSum(terms.slice(0, middle)) + ')+(' + balancedSum(terms.slice(middle)) + ')';
};

/** Sorted, distinct frame numbers; adjacent frames use one between() term. */
export const pickExpression = (frames: readonly number[]): string => {
  const terms: string[] = [];
  for (let i = 0; i < frames.length;) {
    let j = i;
    while (j + 1 < frames.length && frames[j + 1] === (frames[j] as number) + 1) j++;
    terms.push(i === j ? 'eq(n,' + frames[i] + ')' : 'between(n,' + frames[i] + ',' + frames[j] + ')');
    i = j + 1;
  }
  return balancedSum(terms);
};

/** Bound individual command arguments without changing any selected frame. */
export const frameChunks = (frames: readonly number[], most = 50_000): number[][] => {
  const out: number[][] = [];
  let cur: number[] = [], length = 0;
  for (const f of frames) {
    if (length > most && cur.length && f !== (cur[cur.length - 1] as number) + 1) { out.push(cur); cur = []; length = 0; }
    cur.push(f);
    length += 16;
  }
  if (cur.length) out.push(cur);
  return out;
};
