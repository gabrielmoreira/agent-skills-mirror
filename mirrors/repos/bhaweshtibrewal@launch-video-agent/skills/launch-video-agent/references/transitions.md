# Transitions

In the study (1,381 named transitions in 349 videos, primary family) the most used were: hard cut or hard switch
12%, type-on or text build 8%, morph 7%, zoom-through or push-in 7%, fly-in or drop 6%, light or colour change 6%,
UI state change 6%, object swap 6% and a continuous take with no cut 5%. Match cuts, whip pans and speed ramps
were each under 1%: they stand out because they are rare. See `evidence.md`.

How the picture moves from one beat to the next. Every transition in the study was noted with its timing.

Big lesson: many of the cleanest motion films have zero hard cuts. Things change inside one continuous frame.

## Default timing (30 fps)

- Most transitions: 8 to 12 frames (0.27 to 0.4 s).
- Flash frames: 2 to 4 frames of white or brand colour.
- Morphs: 12 to 20 frames.
- Never let a transition be longer than the beat it leads into.
- Land the transition's peak on a sound: a whoosh, a click or the music downbeat.

## The transitions, how to do them

### Hard cut
- Cut on action: the hand presses, the cut lands as the finger hits.
- Cut on a sound hit or a word.
- Use for talking heads, b-roll and the cut from a timeline to the final film.

### Object swap in a fixed frame
- Keep one object (phone, card, window) locked in place. Swap what is inside it on the beat.
- Add a 4-frame scale pulse (100% to 103% to 100%) on the swap so the eye notices.

### Morph
- One shape becomes the next: the logo becomes the app window, a dot grows into a pill, a line splits into threads.
- In After Effects: animate the path or use a shape layer with matched points. In code: interpolate size, radius
  and position together with the same easing.
- Match colour at the moment of change.

### Zoom-through or push-in
- Scale into an element (a send button, a screen, an eye) until it fills the frame, then the next scene starts
  from inside it.
- Add motion blur on the fastest frames.
- 10 to 14 frames with an ease-in on the way in and an ease-out on the way out.

### Camera move carry-over
- The camera moves in the same direction across a cut, so two shots feel like one move.
- A pull back at the end of shot A matches a pull back at the start of shot B.

### Mask or wipe
- A shape (circle, blob, a line, a page curl) reveals the next scene.
- Circle wipes from the point of action (where the cursor clicked).
- Code diff wipe: a line sweeps down and changes red code to green.

### Light flash
- 2 to 4 frames of white or brand colour, often with a whoosh.
- Hides any cut. Use it at most 3 times in a 30 second film.

### Colour wash or flip
- The background flips dark to white (or one colour to the next) on a beat.
- Use it to mark a turn: problem (dark) to solution (light).

### Rotate, flip or spin
- A card, phone or tile flips to reveal its other side, which is the next scene.
- 3D tilt into a UI panel to move from overview to detail.

### Slide or push
- The new scene pushes the old one off screen. Direction carries meaning: left to right for "next", upward for "more".

### Ripple or pulse
- A button press sends a concentric ring out that floods into the next scene.

### Particle burst
- A button or logo bursts into particles that become the frame of the result.

### Draw-on or line carry
- A stroke draws on and carries the eye to the next element. A single thread line can run through a whole film
  as a continuity device.

### Split or panel
- The frame splits into two or four panels, or a panel expands to full screen. Good for comparisons and recaps.

### Throw to lens
- An object thrown toward the camera fills the frame. Cut while it covers everything.

### Cut at the apex
- A person jumps. Cut at the highest point. They land somewhere else.

### Dissolve and blur
- Use for slow, calm films and for moving out of a real-world shot into UI (frosted dissolve).

### Glitch
- 3 to 6 frames of RGB split and offset slices. Use only for alarm, error or tech-gone-wrong beats.

## Rules

- Pick 2 or 3 transition types per film and repeat them. A different trick every beat looks like a template pack.
- A transition must carry meaning: a morph says "this becomes that", a wipe says "now look here".
- If you can remove a transition and nothing is lost, remove it.
