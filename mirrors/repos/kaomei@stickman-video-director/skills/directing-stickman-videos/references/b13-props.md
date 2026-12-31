# B13 prop placement

For every new story, identify who holds or wears each prop and when contact starts or ends. Check the pose before the cut, the pose after it, and the motion in between. Keep the shared art library read-only.

## Rig the action

- Mark the actual grip, mouthpiece, rim and cloth fasteners on the drawing. Use the owner's local space. Apply the camera, actor scale and mirror once to the assembly. Keep handedness consistent across reverse angles.
- Let the action replace the default arm pose. Draw only the intended limbs. For a two-handed instrument, drive both wrists from distinct grips on the same rigid tube. Adjust the pose if the reach exceeds the character's arm length.
- During a note, draw the playing mouth and seat the mouthpiece on it. Animate the release fully before holding the resting pose. A smile must clear the instrument. Anchor hanging cloth at both fasteners and let the hem hang down.
- Seat a hat or crown at two points on the head. Give a deliberate jump an explicit start and landing. Allow room for the whole arc and return both points to their seats without a residual offset.

## Verify the drawn pose

Collect observations from the separate arm, face and prop draw calls in final canvas pixels. Include the shot and frame number in each label. Never compare a desired point with a copy of itself. Missing observations leave the shot unchecked.

Use [the local rig helpers](../scripts/b13/contacts.cjs) with Node. The geometry helpers use radians. Use `anchor` to place the prop, `point` to project a contact, `contact` to compare independent points within one pixel, `worn` for paired seats and `clear` for silhouette margins. Run these checks on each affected frame. For other props select the matching checks and specify the intended release direction and safe distance.

The two-handed horn example uses `held` at 1280 × 720. At rest the tip must finish more than 32 px below the mouth. The fringe must clear the floor by 8 px and the lower picture or active caption boundary by 6 px. Adapt these distances to the composition and output size. Keep the crown and feather clear of the top edge.

Test a deliberately slipped contact and a failed release. Check stills at first contact, maximum motion, the cut and final rest, then watch at normal speed. Look for extra limbs, reversed layering, a prop crossing a face, a clipped silhouette or cloth cutting through furniture. Resolve any defect before delivery.
