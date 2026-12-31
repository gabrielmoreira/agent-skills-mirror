'use strict'
// Fictional timing study. Write a new composition and gestures for each story.
module.exports = (a, t, {ratio}) => {
  const {actor, box, brass, cream, column, crest, e, grad, h, ink, oval, w} = a
  const tall = ratio === '9:16', feet = tall ? 900 : 578
  const lift = e(.4, .58), realization = e(2.35, .14), lookAway = e(3.48, .37)
  box(0, 0, w, h, grad(0, 0, 0, h, '#213447', '#738487'))
  box(0, feet - 60, w, h, '#845541', ink)
  box(0, feet - 68, w, 10, brass, ink)
  for (const x of [18, w - 18]) column(x, feet - 68, tall ? 1.9 : 1.22)
  crest(w/2, tall ? 214 : 100, 2)
  function decree(pt) {
    const x = -8, y = -82, width = 90, height = 120
    box(x, y, width, height, cream, ink, 2)
    box(x - 6, y - 1, width + 12, 8, brass, ink)
    box(x - 6, y + height, width + 12, 8, brass, ink)
    oval(59, 26, 10, 10, '#a82625', ink)
    return pt(x + 8, y + 82)
  }
  actor(12, tall ? 165 : 370, feet, 1.25, 1, {
    back: [88 + 21*lift, -98 - 68*lift], prop: decree, grip: 'back',
    angle: .36*(1-lift), tilt: -.05*lift, blink: t > 3.4 && t < 3.55
  })
  actor(2, tall ? 545 : 910, feet, 1.28, -1, {
    lean: 10*lift - 21*realization, tilt: .1*lift - .27*realization,
    wide: realization && !lookAway, look: 1 - 2*lookAway, mouth: realization > .5 ? -1 : 0
  })
}
