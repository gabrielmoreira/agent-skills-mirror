/*
 * popost-times.js: the voice's times in a scene of the popost Skill. Part of the popost Skill (CLIPCAT AI LTD), under
 * the Skill's licence.
 *
 * The engine gives every scene the lines and the words that are spoken while its shot is on screen, in seconds of the
 * shot: the time render(seconds) is given and the position of a tween on a timeline. Bring a thing on when it is said,
 * and it moves with the voice when the narration is spoken again (another voice, a changed line, a faster reading).
 * The times are there when the scene's script runs, before its first frame.
 *
 *   popostTimes.line(2)                 seconds where the shot's 2nd line starts; undefined when it has fewer lines
 *   popostTimes.line(2, 1.4)            ... or 1.4 when it has fewer (no voice: a sheet, a scene alone)
 *   popostTimes.lineEnd(2, 3)           where that line ends
 *   popostTimes.word('price', 2.0)      where the first spoken word that begins "price" starts (case, spaces and
 *                                       punctuation do not count; a word may run over several tokens)
 *   popostTimes.word('price', 2.0, popostTimes.line(3, 0))   the same, not before the 3rd line
 *   popostTimes.lines                   [{ at, end }] of every line that starts in the shot, in order
 *   popostTimes.words                   [{ text, at, end }] of every word that starts in the shot
 *   popostTimes.beat(9, 2.4)            where a clip of the shot says the line of beat 9 (its speech receipt's
 *                                       number for the line), or 2.4; popostTimes.beatEnd(9, 4) where it stops
 *   popostTimes.beats                   [{ beat, at, end }] of every line a clip says that starts in the shot
 *   popostTimes.seconds                 the length of the shot (null without times)
 *   popostTimes.voiced                  whether the engine gave times
 *   popostTimes.missed                  the lines, beats and words asked for that the shot did not have, while it had
 *                                       times (scene check names them)
 *
 * A video without a voice gives the times of its caption lines; a shot in which nothing is said gives none, and every
 * call returns what it was given to use otherwise. A scene written for another length ("planned") gets every time on
 * its own clock.
 */
(function () {
  var KEY = 'popost-times=';
  var given = null;
  try {
    var hash = String(location.hash || ''), at = hash.indexOf(KEY);
    if (at >= 0) given = JSON.parse(decodeURIComponent(hash.slice(at + KEY.length)));
  } catch (e) {
    given = null;
  }
  var lines = given && Array.isArray(given.lines) ? given.lines : [];
  var words = given && Array.isArray(given.words) ? given.words : [];
  var beats = given && Array.isArray(given.beats) ? given.beats : [];
  var missed = [];
  // What the scene asked for and did not get, while the shot had times: it waits for something its shot does not have.
  var miss = function (what, otherwise) { if (given !== null && missed.indexOf(what) < 0) missed.push(what); return otherwise; };
  var plain = function (s) { return String(s).toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, ''); };
  var line = function (n, otherwise) { var l = lines[n - 1]; return l ? l.at : miss('line ' + n, otherwise); };
  var lineEnd = function (n, otherwise) { var l = lines[n - 1]; return l ? l.end : miss('line ' + n, otherwise); };
  var beatOf = function (n) { for (var i = 0; i < beats.length; i++) if (beats[i].beat === n) return beats[i]; return null; };
  var beat = function (n, otherwise) { var b = beatOf(n); return b ? b.at : miss('beat ' + n, otherwise); };
  var beatEnd = function (n, otherwise) { var b = beatOf(n); return b ? b.end : miss('beat ' + n, otherwise); };
  var word = function (text, otherwise, after) {
    var want = plain(text);
    if (!want) return otherwise;
    for (var i = 0; i < words.length; i++) {
      if (after !== undefined && words[i].at < after - 0.001) continue;
      var own = plain(words[i].text), joined = own;
      for (var j = i + 1; j < words.length && joined.length < own.length + want.length; j++) joined += plain(words[j].text);
      var found = joined.indexOf(want);
      if (found >= 0 && found < Math.max(1, own.length)) return words[i].at;
    }
    return words.length ? miss('word "' + text + '"', otherwise) : otherwise;
  };
  window.popostTimes = {
    voiced: given !== null,
    seconds: given && typeof given.seconds === 'number' ? given.seconds : null,
    lines: lines,
    words: words,
    beats: beats,
    missed: missed,
    line: line,
    lineEnd: lineEnd,
    beat: beat,
    beatEnd: beatEnd,
    word: word,
  };
})();
