# Controls

> [!NOTE]
> This page comes from TotK Recomp. DKB Recomp uses the same input code, so it applies to Bananza too; setting and file
> names are written below with the TotK Recomp names. In the Bananza build read `DKB_*` as `DKB_*` (both work, `DKB_`
> wins) and `dkb.ini` (a `totk.ini` of an older build is copied to it on the first run).

Input comes from the selected SDL3 gamepad, the keyboard and the mouse, merged into one Switch controller (`runtime/input.c`). Buttons are ORed; each stick takes the source with the larger deflection. Keys and mouse buttons count only while the game window is in the foreground. `DKB_INPUT=none` disables both (automated runs). `DKB_*` settings can also be set in `dkb.ini` next to `dkb.exe` (`input = none`, `motion = 0`, `rumble = 0`); the environment overrides the file. `DKB_RUMBLE_STRENGTH` is the rumble strength in percent (0 to 300, default 130; 0 is the same as `rumble = 0`). `DKB_RUMBLE_CURVE` is the exponent applied to the amplitude before the strength (0.2 to 1.5, default 0.6; lower makes weak pulses stronger, 1 is linear). `DKB_RUMBLE_TRIGGERS=1` also drives the impulse triggers of an Xbox pad. `DKB_RUMBLE_HD` (`auto` or `off`, default `off` since three third-party Switch Pro pads broke with it: stuck vibration, slow or held buttons, or a dropped link, #363, #383): with `auto`, on a Switch Pro Controller or Joy-Con the game's amplitude and frequency pairs go to the pad as an HD rumble packet (SDL's `SDL_SendGamepadEffect`, strength and curve applied to the amplitudes) instead of the two-motor `SDL_RumbleGamepad` path; `off` keeps that path. A pad that disconnects after HD packets falls back to the two-motor path for the rest of the session, because some Switch-mode clone pads drop the link at their first HD packets (#363). Other pads are unchanged.

## Controller device

Choose **Controller Device** in F1 > Controls > Controller. Changes apply to gameplay and the menu without restarting.
At startup, a saved manual choice is used when available; otherwise the first available controller is used.
A newly connected controller takes over automatically, including after a manual choice. If the active controller
disconnects, another available controller takes over. With no controllers, keyboard and mouse remain available.
Only the currently active controller controls gameplay and the controller shortcuts.

A manual menu choice applies immediately and is saved for the next startup. Automatic takeovers and fallbacks
show **Auto: controller name** and do not overwrite that saved startup preference. Choosing Auto explicitly
resets startup selection to the first available controller. Refreshing the list, opening the menu or changing
an unrelated setting does not count as a new connection. Devices already connected at launch are a baseline;
if several arrive between polls, the last enumerated new device is chosen. Discovery may take about one second.

Identities are cached per connected SDL instance ID: routine scans do not repeatedly initialize USB/Bluetooth
controllers. Failed opens are also remembered until that device disconnects; reconnecting allows a fresh attempt.
A new/reconnected device can still cause a brief initialization hitch.

The selection is saved as `pad_device` in `dkb.ini`. Set it to `auto` to reset it, or use
`DKB_PAD_DEVICE` to override it. The other values are opaque device keys written by the menu.
Devices with serial numbers can be identified across sessions; otherwise identical devices use fallback ordinals,
which can become ambiguous if their connection order changes. Duplicate names have numbered menu labels.

Motion and vibration use the selected controller's existing capabilities. Switching devices keeps the existing
button mappings and button-layout setting.

`DKB_PAD_LAYOUT` (`pad_layout`, the *Button Layout* row on the Controls tab, live) picks which physical buttons send the Switch face-button actions:

- `nintendo`: by position, as on a Switch (the table below).
- `xbox`: south A, east B, west X, north Y, as an Xbox pad labels them; on a PlayStation pad cross is A, circle B, square X, triangle Y.
- `auto` (default): `nintendo` for a pad whose east button SDL reports labelled A (Switch Pro Controller, Nintendo-layout pads), `xbox` for the others.
- `xbox_prompts`: the buttons as `nintendo`, and the game's prompts name the Xbox labels (see Xbox button prompts below).

The log names the layout in effect (`input: gamepad layout ...`); the menu shows it under *Automatic*. With `nintendo`, `xbox` and `auto` the game's button prompts stay Switch letters; `xbox_prompts` changes them.

| Switch | Gamepad (by position, Nintendo layout) | Keyboard and mouse | Action in the world |
|---|---|---|---|
| Left stick | left stick | W A S D | move |
| Right stick | right stick | mouse; arrow keys as a second source | camera |
| Y | west | left mouse button | attack |
| ZL | left trigger (over 50%) | right mouse button, Z | shield, lock on |
| ZR | right trigger (over 50%) | F, X | bow |
| X | north | Space | jump |
| B | south | Left Shift | run, cancel |
| A | east | E | interact, pick up |
| L | left shoulder | Q | abilities |
| R | right shoulder | R | throw weapon |
| Left stick click | left stick click | Left Ctrl | crouch |
| Right stick click | right stick click | C | first-person view |
| D-pad left, up, right, down | D-pad | 1 2 3 4 | quick-select |
| Plus | Start | Tab | menu, inventory |
| Minus | Back | M | map |

Esc is unbound in the game; it opens the settings menu and releases the mouse cursor (see Mouse camera). Z and X duplicate ZL and ZR so menu pages turn with two neighbouring keys; the menu tabs (L, R) are Q and R. The mouse wheel is unbound. The bindings are the tables of `input_map` in `runtime/input_map.c`: the keys (platform-neutral key ids) and one gamepad table per layout (gamepad inputs by position); `runtime/input_win.c` translates Win32 virtual keys and SDL buttons.

## Controller input in the background

By default the gamepads keep playing while another window is in front, so the game can be played with a pad while a
browser or a chat window has the focus. **Controller input in background** in F1 > Controls > Controller
(`pad_background = 0`, or `DKB_PAD_BACKGROUND`) turns that off: the game then ignores both
players' gamepads, including the guide button and the gyro, until its window is in front again, as it always does with
the keyboard and the mouse (#502). A button still held when the window comes back, such as the one that closed an
overlay, counts only once every button is released. The setting takes effect at once. It decides what the game reads,
not whether the game runs in the background: that is **Keep running in background** (`assume_focus`).

It goes by the window system's focus (`ikb_foreground` in `runtime/input_win.c` and `runtime/input_sdl.c`). An overlay
drawn into the game's own window without taking the focus, as Steam's overlay is under some compositors, leaves the
game window in front, and the gamepad then still plays.

## Two players (Bananza co-op)

With two gamepads connected, the second one is player 2 (`runtime/ov_input.c`, npad No.2 as a Pro Controller): in the
pause menu, Co-op mode > Share controllers starts the game's controller check, which the host answers with both
players at once, and player 2 plays Pauline. The first gamepad stays player 1, and a gamepad plugged in while one is
connected joins as player 2 instead of taking player 1 over. The exception is a second gamepad that gives input while player 1's gamepad has had no input since it
was opened: it takes player 1 over (`input_poll2` in `runtime/input.c`), which covers streaming setups such as Sunshine or
Steam Remote Play and a paired pad lying idle. Player 2 uses the gamepad table of its own layout and the
`bind_` lines, and rumbles its own gamepad (the game's vibration for npad No.2, including in single-player, where the
game reads it too). Her motion comes from her own gamepad into its own fusion (`motion_global2` in
`runtime/motion_fusion.c`), so her aim never follows player 1's controller; her gyro is not calibrated and no bias is
saved for it. Under Steam Input her motion comes from the real controller behind Steam's virtual pad, as for player 1.
If Steam keeps that controller from SDL entirely (the log has no `player 2 motion from` line) and her motion does
nothing, turn Steam Input off for that controller. `coop = 0` (`DKB_COOP=0`) keeps one controller. Without a gamepad on player 1 (keyboard only) there is no
player 2. GameShare is not supported.

## Xbox button prompts

`pad_layout = xbox_prompts` (*Switch layout + swapped letters* in Tears of the Kingdom) is the older combined setting. It keeps the original Switch button positions and swaps the letters in button prompts. In Bananza, choose **Switch layout** under **Button Layout** and **Xbox** under **Button Prompt Style** for the same combination.

The swapped letters are part of the game's textures, fonts and messages, so they follow the layout and not the bindings. A button remapped with a `bind_` line or on the Controls tab keeps the letter the game draws for it, and the prompt then names the wrong button. Use `xbox_prompts` with the default bindings.

Bananza is the exception: there the Switch letters follow the bindings too. Its button font holds the letters as glyphs, and the setup makes three more font overlays from the game's own glyphs (`tools/dkb_ps_prompts.py --keys`): `romfs-patches-keys-ABYX` (X and Y swapped), `-BAXY` (A and B swapped) and `-BAYX` (both). When PlayStation prompts are not on, the game loads the one whose letters match the labels printed on the buttons now doing each Switch button (`runtime/romfs.c`, `keys_prompts_init`): the Xbox labels for `xbox`, `xbox_prompts` and `auto`, the Nintendo ones for `nintendo`. So `pad_layout = xbox_prompts` shows B and A, Y and X, and `bind_X`/`bind_Y` swapped on an Xbox pad shows the swapped letters. The prompts change at the next start. A setup from before this has no such folders: the log says to run the setup again and the Switch letters stay. Combinations of binds that none of the three covers keep the Switch letters, and the log says so. `auto` assumes an Xbox-labelled pad, since a Nintendo pad is known only after the game has read its fonts.

The buttons change at once, but the game reads its UI archive and fonts once at boot, so the prompts change at the next start (the menu says *prompts change after restart*). `xbox_prompts` loads `romfs-patches-xbox` next to `romfs-index.bin` in place of `romfs-patches` (`runtime/romfs.c`, `overlay_init`): the same 60 fps patches, with the swap made from the game's own files by `tools/make_romfs_patches.py --xbox-prompts`, which the setup runs next to the plain one:

- the action prompt (`DoCommand_00`) draws the letter images `Nt_KeyTexA/B/X/Y_00`, whose image data is swapped, in a diamond that names the other face buttons. The diamond's letters are text the game takes from `LayoutMsg/DoCommand_00.msbt` of each language's `Mals` archive (and the layout's own text panes behind it); both are swapped. The diamond's shape shows the button's position and stays.
- every other prompt is text in the button font (`scft/External.bfotf` in each `Font/Font*.Nin_NX_NVN.bfarc.zs`, glyphs U+E040 to U+E043); the A and B, X and Y glyphs are swapped.

Without the folder (an install made by an older setup, or one where the setup could not prepare it and showed a warning) the menu says the files are missing, the log has `RomFS overlay: pad_layout = xbox_prompts, but ...`, and the Switch prompts stay; running the setup again on the install folder writes it. In a source build, `.venv-py314\Scripts\python tools\make_romfs_patches.py --version <ver> --xbox-prompts` writes `build\<ver>\romfs-patches-xbox`.

## PlayStation button prompts (Bananza)

In F1 > Controls > Controller, choose **Switch layout** or **Swap A/B and X/Y** under **Button Layout**. Physical button changes apply immediately. The game reloads prompts for the new button positions on restart. An existing automatic layout continues to follow the controller until you choose a layout.

**Button Prompt Style** selects the icons shown in Bananza. **Automatic** detects PlayStation controllers at startup and otherwise uses the existing layout-based letters. **Nintendo** and **Xbox** use the respective controller's letters at the configured button positions. **PlayStation** uses symbols at those positions. The choices save as `auto`, `nintendo`, `xbox`, and `playstation` in `dkb.ini`, and apply on restart. The older `switch` value keeps its layout-based letter behavior.

**Xbox** also shows LB, RB, LT, and RT, plus the Menu and View icons in place of + and −. Setup generates the Xbox fonts from the installed game files. Older installs keep the Xbox face letters until setup prepares the new fonts.

PlayStation prompts show a cross, circle, square and triangle for the face buttons, L1, R1, L2 and R2 for the shoulder buttons and triggers, and the Options and Create marks for + and -. The log says `RomFS overlay: PlayStation button prompts` when they are on.

Each face-button symbol names the button that does it, so it follows `pad_layout` and the `bind_` lines, as the buttons do:

- `auto` (a Sony pad counts as `xbox`) and `xbox`: Switch A is the bottom button, so A shows the cross, B the circle, X the square and Y the triangle. The face-button diamonds that point at one button point at the bottom one for A, and so on.
- `nintendo` and `xbox_prompts`: Switch A is the right button, so A shows the circle, B the cross, X the triangle and Y the square.

- `bind_` lines that swap one pair of face buttons: with `bind_X = pad:north` and `bind_Y = pad:west` over the Xbox layout (A cross, B circle, X triangle, Y square), or `bind_A = pad:south` and `bind_B = pad:east` over the Nintendo one (the same four), and the opposite mix (A circle, B cross, X square, Y triangle), the symbols follow. A setup from before this change has no folder for these; the log then says to run the setup again and the symbols stay those of `pad_layout`. Other face-button remaps, and the other buttons, keep the symbol of the Switch button they were.

`auto` looks at every pad connected at start, not at the one `pad_device` chooses (the choice is made later, when input starts): with a PlayStation pad connected next to the one you play with, set `pad_prompts = switch`.

Every prompt is a glyph of one font, `scft/NinDev-HardKey.bfotf`, the same in each `Font/Font*.Nin_Ounce_NVN2.bfarc.zs`: an irregular plate with the button's letter cut out of it (`tools/dkb_prompt_survey.py` found it). The setup runs `tools/dkb_ps_prompts.py`, which keeps each plate of the user's own font and cuts the PlayStation symbol into it instead of the letter: the symbols, the 1 and the 2 are drawn by the tool, and the L and R are the game's, from its ZL and ZR glyphs. It writes `romfs-patches-ps` and `romfs-patches-ps-nintendo`, and `romfs-patches-ps-senw` and `romfs-patches-ps-eswn` for the two mixes (the positions of A, B, X and Y: south, east, west, north), next to `romfs-index.bin`; `runtime/romfs.c` (`ps_prompts_init`) loads the one for the face buttons in effect next to the other overlays, which replace no Font archive. The D-pad, the sticks, Home and the controller pictures stay as the game draws them.

## Keyboard prompts (Bananza)

`pad_prompts = keyboard` (**Keyboard** in F1 > Controls > Button Prompt Style) makes every A, B, X, Y, L, R, ZL, ZR, + and - prompt show the first key bound to that button in F1 > Controls > Mouse & Keyboard, so a player on mouse and keyboard reads `E` where the game says A. The game loads the overlay at startup if it matches the current bindings.

The overlay is made for the bindings of the moment, and the runtime builds nothing. Setup makes it from the `bind_` lines of the install's `dkb.ini` (`romfs-patches-keyboard` next to `romfs-index.bin`) and makes it again when they change. After rebinding in F1, the Button Prompt Style row says the keyboard prompts need the setup run again: its manifest records a hash of the `bind_` lines it was made from (`binds=` on the first line). To make it without setup, run `.venv-py314\Scripts\python tools\dkb_ps_prompts.py --romfs <install>\romfs --out <install>\romfs-patches-keyboard --keyboard dkb.ini` (a few seconds). Without the folder the log says `pad_prompts = keyboard, but ... has no manifest.tsv` and the Switch prompts stay. `--keyboard` with no file uses the default keys.

Labels are drawn by the tool in a 5x7 pixel font, one to three characters per plate, from the first `key:` entry of the button's `bind_` line (`key:default` stands for the default keys; a line with no `key:` entry leaves the button its Switch glyph):

| Key | Label | Key | Label |
|---|---|---|---|
| a-z, 0-9 | the character | space | SP |
| tab | TB | enter, backspace | EN, BS |
| lshift, rshift | hollow up arrow | lctrl, rctrl | CT |
| lalt, capslock | AL, CL | up, down, left, right | arrows |
| mouse_l, mouse_r, mouse_m | M1, M2, M3 | mouse_x1, mouse_x2 | M4, M5 |
| wheel_up, wheel_down | WU, WD | | |
| f2 to f7, f9, f12 | F2 to F7, F9, F12 | num0 to num9 | N0 to N9 |
| num_add, num_sub, num_mul, num_div, num_decimal | N+, N-, N*, N/, N. | insert, delete, home, end | IN, DL, HM, ED |
| pageup, pagedown | PU, PD | minus, equals, brackets, semicolon, apostrophe, comma, period, slash, backslash, grave | - = [ ] ; ' , . / \ ` |

The D-pad, stick clicks, diamonds and controller pictures stay as the game draws them.

## Window keys

| Key | Gamepad | Action |
|---|---|---|
| F1 or Esc | Guide / Home button, or Minus + Plus together (default) | open or close the settings menu; the game gets no input while it is open |
| F10 | L3 + R3 (both stick clicks) | performance overlay: off, frame rate, full panel, full panel with the frame time broken into its parts, counter |
| F11 | Hold Start + Back for 0.5 seconds (opt-in) | windowed, or back to the last full-screen mode (`window_mode`), saved to `dkb.ini` |

A hint with the settings shortcuts shows at the top left for 15 seconds after the game starts, until the menu is
opened once; turn it off with **Start-up hint** in F1 > Menu (`menu_hint = 0`, or `DKB_MENU_HINT`).

The menu's size follows the window's height. `menu_scale` in `dkb.ini` (percent, 50 to 200) makes it larger or
smaller; the handheld profiles set 120, as their screens are small.

By default, the original immediate Minus + Plus settings shortcut remains available and follows the current bindings.
Enable **Fullscreen hold shortcut** in F1 > Controls > Controller (`pad_fullscreen_hold = 1`, or
`DKB_PAD_FULLSCREEN_HOLD`) to replace that combination with fullscreen.
The setting defaults to off and takes effect immediately. Guide / Home and keyboard F1 work in either mode.

Turn off **Controller shortcuts** in the same page (`pad_shortcuts = 0`, or `DKB_PAD_SHORTCUTS`) to remove every controller
shortcut (settings, performance overlay, fullscreen hold): all buttons go to the game and only keyboard F1 opens settings.
Useful on Steam Deck, whose own menu shortcuts use these buttons. The default is on.
In Steam Deck Game Mode, enabling the fullscreen hold leaves only keyboard F1 to open settings when Steam intercepts Guide / Home.

The opt-in fullscreen hold uses the selected controller's physical SDL Start and Back buttons (Options + Create on DualSense), independently of button remapping. It fires once per hold; release both buttons before repeating. Once the buttons overlap, neither reaches the game until both are released. An individual button pressed before the combination forms still works normally. Switching or reconnecting controllers does not inherit a held shortcut.

The read-only **Shortcuts** section above **Buttons** shows settings, fullscreen and performance shortcuts using the selected controller's button labels and the enabled shortcut mode. Performance data follows the current stick-click bindings, as before. Guide / Home must be forwarded by the operating system or streaming client.

In the menu the arrow keys, the D-pad or the left stick move, Enter or A selects, Q and E or L and R switch tabs, Esc or B goes back (Switch button names, as in the table above).

## Remapping

Under *Controls*, open *Controller* to remap controller buttons or *Mouse & Keyboard* to assign up to two keys or mouse buttons per action, including movement and camera directions. Click a binding or activate it with A or Enter, then press the new input. Esc or five seconds without a press cancels, and a controller button cancels a key binding. Delete, Backspace or X clears the selected binding. A key already in use moves to the new action, and a controller button swaps with the one it replaces. Remapped face buttons (A B X Y) stay in the same physical positions when changing the button layout. *Reset all bindings* restores both devices to their defaults. F1, F8, F10, F11 and Esc are reserved. The menu displays punctuation keys using the current keyboard layout.

The tab writes `dkb.ini` lines, one per Switch button or stick direction: `bind_<button> = <entry>, <entry>, ...`. The button is `A B X Y L R ZL ZR PLUS MINUS LEFT UP RIGHT DOWN LCLICK RCLICK`, or a stick direction `LSTICK_LEFT LSTICK_UP LSTICK_RIGHT LSTICK_DOWN` (movement, W A S D by default) and `RSTICK_...` (camera, the arrow keys). An entry is `pad:<name>` or `key:<name>`:

- pad names: `south east west north l r zl zr start back lstick rstick dpad_left dpad_up dpad_right dpad_down lpaddle1 rpaddle1 lpaddle2 rpaddle2 touchpad` (`zl`, `zr` are the triggers; the paddles are the back buttons of an Xbox Elite, DualSense Edge or Steam Controller, upper pair 1, lower pair 2; `touchpad` is the DualSense and DualShock 4 touchpad click; no Switch button has the paddles or the touchpad by default)
- key names: `a` to `z`, `0` to `9`, `f2` to `f7`, `f9`, `f12`, `num0` to `num9`, `space tab enter backspace lshift rshift lctrl rctrl lalt capslock insert delete home end pageup pagedown up down left right`, `num_add num_sub num_mul num_div num_decimal`, `minus equals lbracket rbracket semicolon apostrophe comma period slash backslash grave`, `mouse_l mouse_r mouse_m mouse_x1 mouse_x2`, `wheel_up wheel_down` (one wheel notch reads as the key held for 80 ms from the last notch, so the game sees a press; like the mouse buttons it counts only while the cursor is captured, and the horizontal wheel is ignored)
- `key:default` and `pad:default` keep that part's defaults (`pad:default` is each layout's own button).
- `none` leaves the button unbound.

A line replaces every default of that button, pad and keyboard, so list the keys you still want or use `key:default`. Pad names are physical positions, so a line means the same in both layouts and replaces the layout's own button for that Switch button. Stick directions take keys only: the controller's sticks and the mouse camera always work. Buttons without a line keep the table above. Names are case-insensitive. An invalid entry logs one `input: bind ...` line and is skipped; a line without a valid entry changes nothing. The `DKB_BIND_<button>` environment variables work like any other setting. A changed line applies at once (`runtime/input_win.c` builds the tables again at its next poll).

A pad that reports its face buttons swapped (A/B and X/Y, as some GuliKit models do) is fixed with:

```
bind_A = pad:south, key:E
bind_B = pad:east, key:lshift
bind_X = pad:west, key:space
bind_Y = pad:north, key:mouse_l
```

### Bindings for the map screen

`bind_map_<button>` lines take the same entries as `bind_<button>` and apply only while the 3D map screen is open (`DKB_BIND_MAP_<button>` in the environment). A button with no `bind_map_` line keeps its normal binding there, so a line is only needed for what should differ. Four buttons also get a built-in map key on top of the normal binding (keyboard, pad and any `bind_` line stay): A adds the left mouse button (it places markers; Y gives the key up on the map), ZL the wheel down, ZR the wheel up (zoom) and X the middle mouse button. A `bind_map_` line for one of them, even one equal to the normal binding, replaces the built-in key, and a key another button's `bind_map_` line takes is not added (`bind_map_ZL = key:mouse_m` leaves X without the middle mouse button). The D-pad has no built-in key: the arrow keys are the camera in play; the lines below can still give them to the D-pad. The log has one `input: map screen defaults:` line listing what was applied. A line replaces every normal key and pad button of its button, as `bind_` does, and a key or pad button it gives to a map line is taken from the other buttons on that screen (`bind_map_A = key:mouse_l` makes the left mouse button A and no longer Y). Outside the map nothing changes. Pad entries work too and apply to every connected pad.

The lines can be set in F1 > Controls, on both the Controller and the Mouse & Keyboard page: the first row under **Buttons**, *Bindings for*, switches the page between **Play** (the normal bindings) and **Map**. A map row without a line shows the normal binding with the note *Same as play* (the rows with a built-in map key show the binding with that key added, without the note); capturing a key or pad button on it writes its `bind_map_<button>` line (the mouse wheel can be captured too, as `wheel_up` and `wheel_down`). Delete, Backspace or X on a map row removes its line, so the row follows the play binding again. *Reset all bindings* clears both sets.

"Map open" is the game's own map state, from the moment its enter handler runs until its exit handler runs (`recomp/patches-dkb458752.txt` and `patches-dkb100.txt`, patch set `mapstate`, on by default; `DKB_MAP_STATE=0` turns the detection off). The log has one `input: map opened` or `input: map closed` line per change. The pause menu is not the map. Opening any `StageData/*.alsarc*` file (a stage loading) also counts as closed, so a missed exit cannot leave the map bindings on. Teleporting from the map's Places list closes it through the exit handler, like B.

The inputs the binding syntax has: every key above, the five mouse buttons (`mouse_l mouse_r mouse_m mouse_x1 mouse_x2`) and the wheel (`wheel_up wheel_down`). It has no Esc (Esc stays the menu key, see Remapping). So of the map wishes A = left mouse, B = Esc, X = middle mouse, Y = C, ZL = wheel down, ZR = wheel up, D-pad = arrow keys, Minus = Tab, everything but B = Esc can be written now:

```
bind_map_A = key:mouse_l, pad:default
bind_map_X = key:mouse_m, pad:default
bind_map_Y = key:c, pad:default
bind_map_ZL = key:wheel_down, pad:default
bind_map_ZR = key:wheel_up, pad:default
bind_map_LEFT = key:left, pad:default
bind_map_UP = key:up, pad:default
bind_map_RIGHT = key:right, pad:default
bind_map_DOWN = key:down, pad:default
bind_map_MINUS = key:tab, pad:default
```

`pad:default` keeps the controller's own button on the map: a line without it replaces the pad buttons too, so a controller would lose them while the map is open. The keyboard button prompts on the map still show the normal keys.

Outside the map the arrow keys are the camera stick (`bind_RSTICK_...`) and C is the right stick click; on the map the D-pad and Y take them, as above. Tab is Plus outside the map and Minus on it, and the left mouse button is Y outside it and A on it.

## Mouse camera

Enable **Direct mouse camera** in F1 > Controls to use raw mouse distance for rotation in Bananza 1.0.0's normal ground-follow camera: each count turns `0.064 * DKB_MOUSE_SENS` degrees. It is off by default. The toggle and sensitivity apply live. This bypasses the stick's dead zone, acceleration and smoothing, so small movements register and fast turns are not capped at full-stick speed. The game's camera inversion settings and vertical limits still apply, and the native camera handles its orbit and collision. Vertical mouse movement can interrupt the native pitch-adjustment waiting states, just as stick input does. Controller and arrow-key input retain the game's normal behavior when the mouse is idle.

Other camera modes use the existing mouse-to-stick fallback. Each presented frame converts raw counts into `counts per second * DKB_MOUSE_SENS / 3000` of full stick deflection, held for that frame. In that path the game's stick curve and dead zone still apply, and the larger deflection wins between mouse, controller and arrow keys. Aiming and special transformations still need gameplay validation. The setting is stored as `mouse_camera` in `dkb.ini`; `DKB_MOUSE_CAMERA=0|1` overrides it. Direct rotation requires regenerating the game code with `recomp/patches-dkb100.txt`.

`DKB_MOUSE_SENS` (0 to 10, default 1; higher turns faster, 0 turns the mouse camera and the cursor capture off). While the window is the foreground window the cursor is hidden and confined to the client area. It is released on focus loss, on minimise, while F11 changes the window, during a size or move loop and while a text entry is open. Esc releases it by hand: the cursor shows, the mouse camera and mouse buttons stop, and the window can be moved, minimised or closed. A mouse click inside the client area captures it again; that click does not reach the game. Activating the window by a click on its title bar or border does not capture, so it can be dragged or closed right away; Alt+Tab or a click in the client area captures as before. `DKB_INPUT=none` disables the capture too.

`DKB_STICK_DEADZONE` (0 to 50, default 8) is the gamepad stick dead zone in percent of full deflection. `DKB_STICK_DEADZONE_LEFT` and `DKB_STICK_DEADZONE_RIGHT` (the two sliders in F1 > Controls) set one stick each; a stick without its own value uses `DKB_STICK_DEADZONE`. It is round: a stick inside the circle reads centred, and the rest of its travel is scaled to start at 0 at the edge, so full deflection still reaches full. Raise it for a stick that drifts. The game's own dead zone applies after it.

`DKB_TRIGGER_THRESHOLD` (5 to 95, default 50) is how far ZL and ZR must be pressed, in percent of their travel, to count as the Switch's digital ZL and ZR buttons. Lower it for triggers that feel late.

The stick direction bits (`StickLLeft` to `StickRDown`) are derived from the sticks at 50% deflection. A gamepad plugged in later is picked up within one second; with none connected the log says `input: no gamepad`.

## Nintendo Switch 2 controllers

### Over Bluetooth (built in)

With `switch2 = 1` in `dkb.ini` (F1 > Controls > Controller > "Switch 2 controllers (Bluetooth)", applied at the next
start) the game talks to a Pro Controller 2 or Joy-Con 2 over Bluetooth LE itself: no bridge program. On Windows it
uses the system's Bluetooth through WinRT (`runtime/switch2_win.c`; Windows 10 or 11, a Bluetooth LE adapter), on Linux
BlueZ over D-Bus (`runtime/switch2_bluez.c`); macOS has no transport yet. The code is ported from
[mkw-recomp](https://github.com/adriadam10/mkw-recomp) (`runtime/input/switch2*.c`, MIT), whose protocol header comes
from seedds/mkw-neo.

- **Pairing:** start the game, then hold the small Sync button on the controller until its lights sweep. The log shows
  `input: Pro Controller 2 ... paired with this PC`. From then on, any button wakes it and it reconnects to this PC
  (pairing it with the console again moves it back there). Do not pair it in Windows' Bluetooth
  settings: the game connects it itself.
- **Joy-Con 2:** one Joy-Con alone is held sideways; a left and a right connected together are one controller.
- **What works:** buttons, both sticks with the controller's own calibration, Home, gyro and accelerometer (the
  six-axis sensor), player lights, and the game's **HD rumble**: every vibration value the game sets (amplitude and
  frequency of the low and the high band, left and right) goes to the controller's actuators as it comes, three 5 ms
  samples a packet, left side to the left grip and right side to the right grip (`switch2.c` `rumble`,
  `ov_input.c` `rumble_update`). `rumble_strength` and `rumble_curve` apply; `rumble_hd` does not matter for these
  controllers. Each controller appears as an SDL gamepad named "Pro Controller 2 (Bluetooth)" or
  "Joy-Con 2 (Bluetooth)" and can be picked in Controller Device like any other.
- **Not found?** `switch2 = 2` also logs every Bluetooth LE device that advertises, once. Close other programs that
  talk to the controller (a bridge, Steam), and turn Bluetooth on before starting the game.

### Over USB

SDL 3.4 drives the Switch 2 controllers over USB (`SDL_hidapi_switch2.c`) when it is built with libusb: buttons,
sticks, gyro and two-motor rumble at fixed frequencies. On Linux distribution SDL3 packages usually have
libusb. On Windows the setup release builds its `SDL3.dll` with libusb and puts `libusb-1.0.dll` beside `dkb.exe`
(`tools/make_release.py` `build_sdl`, #496): without them a Switch 2 controller on USB, such as the GameCube
controller (057e:2073), is listed as a gamepad but sends nothing unless Steam Input wakes it. libusb reaches the
controller's second USB interface only through the WinUSB driver. Windows usually puts it there by itself (a GameCube
controller on Windows 10 played with no other step, #496); if the controller is still silent, put that interface on
WinUSB once per controller with Zadig (Options > List All Devices, the controller's **Interface 1**,
WinUSB, Replace Driver; never Interface 0). A developer build with MSYS2's SDL3 has no libusb (neither has the upstream
Windows SDL3 release); it needs an SDL3 built with `-DSDL_HIDAPI_LIBUSB=ON -DSDL_HIDAPI_LIBUSB_SHARED=ON` and
`libusb-1.0.dll` beside `dkb.exe`, such as the release's `bin/`. Because `libusb_get_device_list` on Windows can hang
certain USB XInput controllers (such as the 8BitDo Pro 2 in XInput mode, #627), `pad_libusb = auto` (the default;
F1 > Controls > Controller > "Switch 2 controllers (USB / libusb)", `DKB_PAD_LIBUSB`) enables SDL's libusb backend on
Windows only when a Switch 2 controller or Nintendo GameCube adapter is already connected over USB at startup. Plug the
controller in before starting the game, or set `pad_libusb = on` to keep libusb enabled for hot-plugging (`off` never
loads `libusb-1.0.dll`; changes apply at the next start). With libusb on, such an XInput controller connected at the
same time can still hang the start or the controller scan, so plug only one of them in when that happens. The Switch 1 HD packet setting (`rumble_hd`) does
not apply to these controllers. RenHDrum can take over rumble for a physical USB Switch 2 Pro Controller
if the SDL driver accepts its experimental HD Rumble 2 report (tested on Windows only). `rumble_strength` and `rumble_curve` also scale its amplitudes, relative to their defaults (130 and 0.6), so the defaults leave RenHDrum as the game sends it. Otherwise the game uses two-motor rumble.

### Through a bridge program

Without the above, Windows does not present the Switch 2 Pro Controller as a gamepad SDL can open (the log says `input: no gamepad`), so it needs a bridge program that wakes it and creates a virtual gamepad. The DS4Windows fork by hbashton ([github.com/hbashton/DS4Windows](https://github.com/hbashton/DS4Windows), tested with release VIIPERRC4.5.1, a pre-release) with the output set to an emulated DualSense gives buttons, rumble, gyro and accelerometer, and reads the sticks through the controller's calibration (they rest at 0 to 2%). The game reads its virtual DualSense directly; the log then shows `input: gamepad "DualSense Wireless Controller" (rumble, gyro and accelerometer, ...)` and `input: motion sensors on`. Its release notes also list Joy-Con 2 support, which is untested here.

Bridges that output a ViGEm DualShock 4 (ProCon2Windows, connectyourpro as tested) give buttons and rumble but no motion: their virtual DualShock 4 reports a gyro and an accelerometer that never change, so motion aiming and Ultrahand rotation do nothing. Run one bridge at a time; Steam Input can also claim the controller, so close Steam if the bridge does not find it.

## Detailed haptics (RenHDrum, Windows and Linux)

The setup downloads [RenHDrum](https://github.com/trzz1214/RenHDrum)'s library (v0.9.1, pinned by SHA-256, MIT OR
Apache-2.0, with its license files) next to the game: `renhdrum.dll` on Windows, `librenhdrum.so` on Linux. With it the
game's HD vibration plays on a DualSense (USB or Bluetooth), a Switch Pro Controller and an Xbox pad instead of the
two-motor rumble. It is off by
default, since it also drives third-party Switch Pro pads, some of which drop with HD packets: `renhdrum = auto`
(F1 > Controls > Detailed haptics, `DKB_RENHDRUM`) uses it, `off` (the default) never loads it; either change applies at
the next start. A failed download is only a warning in the setup, and the game then keeps the normal rumble. When
enabled, `renhdrum_speaker` (`DKB_RENHDRUM_SPEAKER`, F1 > Controls > Controller > Controller speaker volume
(DualSense), `0..100`, default `60`, live) controls the DualSense controller speaker volume; `0` mutes the speaker
while keeping haptic vibration and adaptive triggers. On game version 3.2.0 the DualSense's triggers also follow what DK
does (#802): L2 vibrates while he rolls; R2 pulses while he digs a chunk out, pulls heavily while he carries it, tightens
while he aims it, kicks when he throws it and knocks when the ground is too hard to dig. `trigger_effect_left` and
`trigger_effect_right` (`DKB_TRIGGER_EFFECT_LEFT`, `DKB_TRIGGER_EFFECT_RIGHT`, F1 > Controls, "L2 / R2 trigger effects
(DualSense)", `0..100`, default `70`, live) set the strength of each; `0` leaves that trigger to the rumble. The
triggers let go in the pause menu and on the map.

Global `renhdrum_trigger_strength` (0..125, default 100) scales the action strengths once; `renhdrum_trigger_sensitivity` (0 low, 1 normal, 2 high) changes response live. Zero global strength releases trigger force. The game action settings take effect before global scaling.

Details and the log lines are in [dkb-testing.md](dkb-testing.md#detailed-haptics-with-renhdrum-optional).

On Linux a DualSense or Switch Pro Controller must be readable as a `/dev/hidraw*` device: install your
distribution's `steam-devices` package (Steam's udev rules) and reconnect the pad; without it the log says
`renhdrum: pad ... not opened through hidraw`. Over USB a DualSense plays the haptics through its own sound card, so
set that card's output (for example "DualSense wireless controller (PS5) Direct" in the sound settings, or
`wpctl set-volume <id> 100%`) to 100%: PipeWire may start it lower, which makes the haptics faint.

## Gyro drift and calibration

The six-axis fusion (`runtime/motion_fusion.c`) corrects pitch and roll toward gravity, but yaw has no reference, so a
controller whose gyro reads a little off at rest turns the aim slowly on its own. Each controller has its own offset
(TotK Recomp's pull request #1197 measured about 8 degrees per second on one Switch Pro Controller). **Calibrate gyro** in F1 > Controls > Controller measures it: put the controller down or hold it still,
press the row, and leave the controller alone for about two seconds. The first half second is skipped (the press shakes
it), the next second is averaged per axis, and that average is taken off every gyro sample from then on. An attempt
where the controller moved (a per-axis standard deviation over 0.04 rad/s) is rejected, the row says so and the bias in
effect stays. The row shows the controller's name once a bias is in effect.

The bias goes to `dkb.ini` (`gyro_bias_x`, `gyro_bias_y`, `gyro_bias_z` in rad/s and `gyro_bias_pad`, the controller's
name plus a hash of its serial number) and is loaded when that same controller is opened again; another controller, or
the same one read through Steam Input, starts with none. `gyro_calibration = 0` (*Gyro bias calibration*, live) takes
the raw gyro again without deleting the saved keys. `gyro_auto_bias = 1` (*Gyro drift learning at rest*, live, off by
default) also learns the drift left after calibration whenever the controller lies still on a table for half a second,
for a bias that changes as the controller warms up; a controller held in the hand is not learned from. The log has
`motion: gyro bias calibrated ...`, `input: gyro bias loaded from dkb.ini ...` and `motion: gyro drift at rest learned
...` lines. This is TotK Recomp's calibration (pull request #1197, its follow-ups and the drift tracker after pull
request #380). Switch 2 controllers over Bluetooth (`switch2 = 1`) already take their factory and resting gyro offset
off in `runtime/switch2.c` before the fusion sees them.

## Steam Input and motion

A game Steam starts sees Steam's virtual gamepad in place of the controllers Steam Input reads (Steam lists them in
`SDL_GAMECONTROLLER_IGNORE_DEVICES`), and that virtual pad has no gyro or accelerometer. With `motion = 1` the game
clears that list before SDL starts (`runtime/input.c`, `steam_reveal`): buttons and sticks still come from the virtual
pad, so Steam's remapping applies and nothing is read twice, and when the virtual pad has no sensors the motion thread
opens the real controller behind it for its gyro and accelerometer only (`motion_source`). The log then shows
`input: motion from "<name>" (<vendor>:<product>), the controller behind Steam Input's virtual gamepad`. Gyro therefore
works under Steam Input: the Steam Controller, the Steam Deck's built-in controls (Steam Input cannot be turned off
for them) and other controllers Steam Input wraps. A controller Steam hid serves for buttons only while no other
gamepad is there (Steam's virtual pad can come up after the game starts). With `motion = 0` at start Steam's list
stays in force.

Steam switches the controller's gyro off while the game's layout binds nothing to it: the reports keep coming with the
gyro at zero, and the game's request for it (SDL renews it every 3 s) does not win. The Steam layout must bind the
gyro to something, for example Gyro Behavior "As Mouse" with an activation button the game does not use (a back
button): the activation only decides when Steam itself moves the mouse, the game gets the gyro all the time, and a
button the game needs would make Steam's mouse turn the camera on top of the game's own motion.
Under Steam the Steam Controller's gyro arrives already corrected, so it keeps a bias of its own (`gyro_bias_pad`
ends in "(under Steam)", or "(Steam Input)" for the virtual pad's own sensors).

This follows TotK Recomp's Steam Input motion support (patch by St5sz2Jk, upstream issue #1282); here it is issue #551.

## Scripted input

`DKB_INPUT_SCRIPT=<file>` replays presses. It is ORed with real input and still applies under `DKB_INPUT=none`. One event per line, `#` starts a comment:

```
<frame> <button> [hold_frames]            # A B X Y L R ZL ZR PLUS MINUS LEFT UP RIGHT DOWN LCLICK RCLICK; hold defaults to 4
<frame> LSTICK|RSTICK <x> <y> [hold_frames]   # -32767..32767, up is +y
@<ms> <button> [hold_ms]                  # timed on the world clock
@<ms> LSTICK|RSTICK <x> <y> [hold_ms]
[@<ms>|<frame>] wait world|file <name> [timeout_ms]   # hold the lines after it until the game gets there
[@<ms>|<frame>] MARK <label>              # logs "input: mark <label> at frame N"; starts a DKB_FNPROF window (docs/dkb-testing.md)
```

`<frame>` counts 60 Hz ticks of game time since the first frame (presented frames at 60 fps), so the title menus get the presses at the same game time at any frame limit. `@<ms>` counts milliseconds of the world clock: game time stepped since the end of the first save load (TotK: the player leaves the title screen's origin; Bananza: the first frame), so a timed event lands at the same game time at any frame rate and load length. Both clocks add the game time each frame stepped (the real-time step, or whole vsyncs of the game's present interval without it), never the display time, so a load or a shader-compile stall does not move the events that follow. A later load, such as fast travel, still shifts what follows when the game presents a different number of frames during it. In a script with timed lines the untimed ones stop when the world clock starts, as the load ends at another tick in each run. Each event logs once with the time it asked for (`input: script frame N tick T (asked A): X`, `input: script frame N at T ms (asked A): X`), so two replays compare line by line; once no event can land any more a summary follows (`input: script done at frame N: L of M events landed, latest K ticks and D ms after the time asked`): fewer events than M, or a large lateness, mark a run whose input did not land as written. If the run ends first (the game quits, `--seconds` runs out), the exit path logs `input: script ended at frame N: L of M events landed, P pending` instead, so an early end shows how much of the script never ran. `tools/input/load_save.txt` loads the first save from the title screen.

Game time alone does not cover a load that runs in the background while the game keeps presenting frames, as the level load after the save-select screen does: on a slower machine it takes more game time, and a press timed for the end of it lands on the loading screen. A wait line holds every line after it until the game reaches a state the host can see, then shifts the clocks of those lines so they read the wait's time at that moment: the lines keep their spacing from the condition, earlier or later than in the recorded run. The conditions:

- `wait file <name>`: the game opens a file (RomFS or save) whose path contains `<name>`. Opens before the wait is reached do not count. A stream the game starts when a screen appears (the title music, the music of a level) marks that screen; `DKB_TRACE=fs` logs each open with the world clock (`fs <s> @<ms> rom <path>`), which gives both the name and the time to write (a recording writes these lines itself, see below).
- `wait world`: the world clock has started (TotK: the first save load ended; Bananza: the first frame).

A wait is reached once the wait before it held (or at the start); the lines before it are not held back. Its time is optional (a bare `wait` is tick 0, so the lines after it count from the moment it held, and its timeout runs from the moment it was reached) and names the moment the condition held in the recorded run. A timed wait that holds before the world clock starts logs `held before the world clock` and does not shift the lines after it. If it has not held when its clock reaches its time plus `timeout_ms` (60000 by default, also for 0; always milliseconds of game time, and for a timed wait not counted before the world clock starts) it falls through as if it had held then. Each wait logs once: `input: script frame N: wait file X held at T ms (asked A): the lines after it move by +D ms` (or `timed out`); T, and the times logged for the lines after it, are on the script's clock, the world clock less the shifts of the earlier waits. The summary adds `input: script waits: W, K of them timed out`. For example, before the first press on the title screen and before the first press in the level (the times from the `DKB_TRACE=fs` log of the recorded run):

```
@14567.0 wait file <title music stream>
@14952.2 A 133.3
...
@28367.2 wait file <level music stream>
@30171.8 PLUS 866.7
```

For A/B and image tests, `DKB_FIXED_STEP=1`with the real-time step on (`DKB_REALTIME=1`) steps the game 1/60 s per presented frame whatever the frame took, so game time is frames / 60 in every run: the game runs slower than real time when frames take longer than 1/60 s. Without the real-time step the game already steps whole vsyncs of its own present interval, which its controller can raise when a frame runs late.

`DKB_INPUT_RECORD=<file>` (`input_record` in `dkb.ini`, or Input recording in the menu) writes the merged input in the same format, one line per button press and per stick segment: events before the world clock starts by tick, the rest timed; a button or stick held when the world clock starts is cut there and goes on as a timed event. The file replays as a script, which makes it the repro to attach to a bug report. The recording also writes `wait file` lines at the screen changes, from the game's RomFS opens (no `DKB_TRACE=fs` needed): an open of a music or ambience stream, `Sound/Resource/Stream/<name>.bwav`, other than the interface sounds (`Ui_`) and player voices (`Pv_`), which play on any screen, becomes `@<ms> wait file <name>` at the world clock of that open (`<tick> wait file <name>` before the clock starts), at most one per file per second. A wait is written once no button or stick is held, after the lines of the presses that began before it, so a press that straddles a screen change is not held by it. Add other waits by hand where a press must follow a screen the streams do not mark. When the recording ends (the game exits), the game also writes `scenarios/<date>-<time>/` beside `dkb.exe`: `input.txt` (the recording), a copy of the save folder the game used, taken when the recording started (`account.uid` and `save/` of the profile; the profile itself is not touched), `scenario.toml` in the `tests/scenarios/` format (`seconds` is the length of the play plus 5, with the default checks) and a `README.txt`. `python tools/scenario.py path/to/scenarios/<date>-<time>` replays it as a run of the repro without anyone playing. The folder holds the player's own save and no game files, so it can be attached to an issue zipped.

`DKB_LIVE_INPUT=<file>` drives player 1 from the first line of a file the harness rewrites while the game runs
(button names as above, `LSTICK:x:y`, `RSTICK:x:y`); `DKB_LIVE_INPUT2=<file>` does the same for player 2, which counts
as connected while it is set (with `coop = 1`), so the two-player mode can be tested with one gamepad or none.

`DKB_TEST_PAD=<lx>,<ly>,<rx>,<ry>` attaches an SDL virtual gamepad at start whose sticks rest at these raw SDL axis values (-32768 to 32767, down is +y), so a drifting or held stick can be tested without a controller: the values go through the gamepad mapping and `DKB_STICK_DEADZONE` like a real pad's, and `DKB_INPUT_RECORD` shows what reached the game.

## RenderDoc capture (blocked)

`DKB_RDOC=<frame>[,...]` (`runtime/rdoc_win.c`; `DKB_RDOC_DIR`, `DKB_RDOC_DLL`) loads RenderDoc before `vkCreateInstance`. RenderDoc hides `VK_EXT_external_memory_host`, which the back end requires for guest pool imports (`runtime/vk_memory.c`), so device creation fails under it. A capture needs a copy-based pool fallback first.
