# Realistic 3D: the prompt stack and when to switch to code

Load this when a brief asks for a realistic 3D scene, a rendered product shot or a cinematic still, whether it comes
from an image model, a real-time 3D library or a 3D suite.

## Why vague words fail

A model cannot act on an adjective like "lifelike". It can act on the names graphics artists use for specific
effects. So describe the scene the way a renderer builds it, in five stages. Within each stage, name only the
techniques the brief needs.

## The five stages

**1. Geometry.** Decide what the objects are and how detailed their shapes must be. Ask for procedurally modelled
forms when the scene needs many varied objects (shelves of products, a row of houses). Add terrain displacement only
when the ground itself is part of the story. If the shapes are wrong, nothing later will rescue them.

**2. Materials.** Say what each surface is made of and ask for physically based (PBR) materials, so each one responds
to light the way the real thing would. Name the family: ceramic, anodised aluminium, linen, oiled oak. Add procedural
textures for fine surface detail. Mark any surface that gives off its own light as emissive (a display, an indicator
LED, a lit menu board).

**3. Lighting.** Light makes an object feel heavy and present. Ask for shadow mapping so objects rest on what holds
them, global or baked illumination so light bounces onto nearby surfaces and reflections on the surfaces that should
mirror (a glossy counter, a glass case).

**4. Air and camera.** Depth comes from the space between objects. Volumetric light shows a beam through dust or steam.
Exponential fog makes distance read as distance. Then set the camera: lens length, height, a touch of bloom on the
brightest points, motion blur only if something moves and a fine grain if the brief wants a filmed look. Particles
(dust, steam, petals) go here too.

**5. The grade.** Colour grading comes last and sets the mood of the whole frame. Keep it to one sentence.

Skip any stage the brief does not need, but keep the order. A word about light means little before the materials are
named.

## A template

```
<subject and setting>. Geometry: <procedural forms or terrain, if needed>.
Materials: PBR <material families>, procedural textures, emissive <glowing parts>.
Lighting: shadow mapping, <global or baked> illumination, reflections on <surfaces>.
Air and camera: <volumetric light or fog>, <lens and height>, bloom, <grain or none>.
Grade: <mood>. Keep clear: <text zone>.
```

The rules in `prompt-anatomy.md` still apply: viewer's left and right, stated backgrounds and a named text zone.

## When a prompt is the wrong tool

A prompt gives you one picture. It cannot promise the same picture twice. Move to a scene built in code when:

- The same scene must appear at many sizes, angles or frames and nothing may shift between them.
- Objects must keep true dimensions, for example a product mock-up that a buyer will measure against.
- The scene animates, such as a product turntable or a hero loop.
- Someone needs to change one object next month without redoing the rest.

Choose software an agent can control through text it writes: a 3D library driven entirely by code, or a 3D suite whose
every action is open to a scripting language. Agents are reliable at producing code. They are unreliable at dragging
handles in a graphical editor, and logic stored only as wired boxes on a canvas is hard for them to inspect or edit.
Hand the scene to an engineer or a scripted pipeline, with the five stages above as the written spec.

## Checks for a 3D render

- Each object rests on its support. Nothing hovers.
- Every glowing part actually brightens what is next to it.
- Glossy surfaces reflect and matte surfaces do not.
- Things further away look softer and paler.
- No warped lettering or logos. The designer sets text afterwards.
