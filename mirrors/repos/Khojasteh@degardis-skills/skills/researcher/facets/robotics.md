---
title: Robotics and control
category: By field
description: Machines that sense and act, and feedback control.
x-claim-provenance:
- claim: For one navigation challenge, the correlation between performance in simulation and on a robot was 0.18 for success, largely because agents had learned to exploit imperfections of the simulator, and tuning the simulation raised it to 0.844.
  source: https://doi.org/10.1109/LRA.2020.3013848
  scope: Kadian et al. 2020, abstract.
- claim: Of 54 experiments in which a person secretly controlled a robot, 3.7 percent reported measuring the errors of that person and 5.4 percent any training beforehand.
  source: https://doi.org/10.5898/JHRI.1.1.Riek
  scope: Riek 2012, abstract; published 2001 to 2011.
---

A robot is a whole system, and success or failure can come from the gripper, the camera, the lighting, or the floor as well as from the method being studied. A claim about one part needs the rest held the same, and the same starting positions for each method. A video shows that something happened once.

The number of trials can be small, and a share of successes from ten or twenty trials carries a wide interval. What counts as success, how many attempts were allowed, when a person may step in, and the rule for leaving a trial out are fixed before the first one. Trials with one robot in one room, on objects used while the method was developed, say little about another room or other objects, so objects and places that were held back are tested separately.

Results in simulation carry over to hardware only as far as the simulator is right about contact, friction, delay, and sensing. A learned method can find and use its faults, so success in simulation can say little about success on the robot. A result that was obtained only in simulation is reported as one.

In control, a proof of stability or safety holds for the model, with its assumptions on noise, delay, and limits of the actuators. The real system departs from it, so what is asked is how far it may depart before the guarantee fails. A nominal model that was fitted to the machine and then tested on the same motion shows little. Comparisons give each controller the same information, the same limits on force and computing time, and equal care in tuning, since almost any method can be made to look good against a poorly tuned one.

Position error is measured against something more exact than the robot's own sensors. Average error hides the moment that breaks things, so the worst case and the way in which failures came about are reported. Whether the computation kept up with the machine is part of the result.

Safety of vehicles and other autonomous machines is a claim about rare events. Distance or hours without an accident show little until they are large against how often accidents happen, and the easy roads count for less than the hard ones. How often a person took over depends on when that person was told to.

Where people work with a robot, its novelty and the wish to please raise what they say of it. In some studies a hidden person drives the robot. What the study then shows is how people react to such a robot, not that it exists, and what the hidden person did and got wrong is part of the result.

The field publishes in conferences as well as journals, with preprints alongside. Competitions and shared tasks give comparisons under equal conditions, for the tasks they chose.
