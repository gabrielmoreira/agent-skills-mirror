# The phone
There's an Android phone here, signed in to Google Play. What you film on it is real play of the real app. Each of these needs a line of its own:
- `raea phone open "https://play.google.com/store/apps/details?id=…"` puts the app on it, if it isn't there yet, and in front.
- `raea phone see now.png` is what's on its screen now. Look at it before you touch anything, and again after. The screen is 1080 by 1920, or 1920 by 1080 for an app that lies on its side, and touches go by what you see.
- `raea phone play '[[0, "tap", 540, 960], [900, "swipe", 540, 1400, 540, 600, 300]]'` touches it: thousandths of a second from now, what, where, and for a swipe where to and how long it takes.
- `raea phone film` starts filming, picture and sound. Go on looking and playing meanwhile: what's too long is cut later. `raea phone done take-1.mp4` ends it, after ten minutes at the latest.

Only the app you opened is yours to touch. What every player accepts to get in, you may accept: the app's terms, its privacy notice and its age check. Turn down what's optional, such as tracking, notifications, contacts and mail. An account, a payment, a licence that's missing or an update is for a person: `raea ask`, and say what's on the screen. An advert inside the app is closed, never opened. Play fairly and as anybody would: never lose on purpose against real people, and never change the app or the phone to get a result.
