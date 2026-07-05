# StretchBreak, a UX Case Study

> Part of the [StretchBreak](README.md) project, a cross platform stretch break reminder built with Electron and React.

**Role.** UX Design, Research and Development, solo project.
**Users.** Two remote workers sharing a home office, my partner and me.
**Status.** Shipped and in daily use. A two person diary study is currently running, results are updated as data comes in.

## The problem

My partner and I work side by side at home. We sit down to work, and by the time either of us notices, more than an hour has passed hunched over a laptop. Standing up feels stiff, the lower back complains, and the pattern repeats while gaming at night, sometimes to the point of a genuinely locked back.

We knew the fix. We even agreed on a rule, stand up every hour, walk, do some squats. We never followed it. Knowing was never the problem.

## Why existing solutions failed us

I wear an Oura ring that sends inactivity alerts, and it regularly logs **7+ hours of inactivity** on work days. The alerts changed nothing, and understanding why became the founding insight of this project.

**The alert arrived on the wrong device.** The notification lands on my phone, but the sitting happens at my computer. A phone notification competes with every other notification and is processed with the same reflex, glance, dismiss, forget. It interrupts nothing, so it changes nothing.

There was also a second failure mode, guilt of the unfinished task. When absorbed in work, the internal response to any reminder is the same, I will stand up when I finish this. A dismissible alert makes that negotiation effortless, and the task always wins.

Framed as a design problem, **a reminder that can be ignored at zero cost will be ignored, and a reminder on a different device than the behavior is zero cost by default.**

## Design principles

1. **Interrupt where the behavior happens.** The break must appear on the computer screen, on every connected display, at the moment of sitting too long. No second device, no notification tray.
2. **Friction should persuade, never punish.** A full screen overlay makes ignoring the break more effortful than taking it, but Esc always works, there are no guilt screens and no lockouts. The app is a nudge with weight, not a jail.
3. **Count activity, not clock time.** If the user walks away for lunch, the cycle must reset by itself. A break request ten minutes after returning from an hour away would destroy trust in the app immediately.
4. **Never interrupt a meeting.** A full screen takeover during a video call would get the app uninstalled the same day. The app detects active Zoom and Webex meetings by process heuristics and silently postpones, and a manual Do not disturb toggle covers browser based calls like Google Meet.
5. **Tell the user what to do, not just to stop.** The overlay includes a short written routine, rotating between neck and shoulders, walking, back and hips, and eyes and wrists, so the pause has content instead of being an empty countdown.

## Early signals, first sessions

- **90 seconds feels eternal at first, then right.** The initial reaction to the countdown was that it was too long, but the length is what makes it a real pause. It was long enough to actually rest without falling into phone scrolling, which shorter pauses tend to invite.
- **The overlay felt sudden but deserved.** The first real interruption produced exactly the reaction the design was aiming for, in the user's own words, it felt like a real pause, and the world will not fall apart for 90 seconds.
- **The eyes routine is the sleeper hit.** The 20-20-20 exercise was rated the most immediately valuable routine, which suggests expanding low effort, high relief content over athletic stretches.
- **The walking routine has a distraction risk.** Leaving the desk for water can turn into ten minutes of doing something else entirely. For an easily distracted user, the routine that leaves the room competes with the goal of returning to work, a genuinely interesting tension to design around.

## The study in progress

A two person diary study is running for one work week. Each participant tracks, per triggered break, whether it was completed, snoozed or skipped, and the honest reason for any skip. We also log subjective back stiffness at the end of each day and compare Oura inactivity hours against previous weeks as a passive baseline.

Questions the study should answer.

1. What is the real completion rate per person, and does it decay over the week as novelty wears off.
2. What are the true reasons behind snoozes and skips, mental state of the task, meetings, or plain reluctance.
3. Does the 48 minute default interval match real work rhythm, or does it need per person tuning.
4. Does Oura registered inactivity actually decrease.

*Results will be added here at the end of the study week.*

<!-- WEEK 1 RESULTS, fill in:
- breaks triggered / completed / snoozed / skipped, per person
- top skip reasons, verbatim if possible
- back stiffness trend
- Oura inactivity hours vs baseline
- at least one thing that surprised us
- one design change decided from the data
-->

## What I learned so far

1. **The device is part of the interaction design.** The Oura alerts failed not because of their content but because of their location. Moving the same message to the screen where the sitting happens changes its power completely.
2. **Length can be the feature.** The instinct was to make the pause short and painless. The early experience suggests the opposite, the discomfort of the first 20 seconds is what makes the remaining 70 restful.
3. **Designing for two users beats designing for one.** Having a second participant with a different distraction profile already surfaced a tension, the walking routine, that solo testing would have missed.