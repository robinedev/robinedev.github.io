---
layout: post
title: "Home Assistant's new installer fixes setup, but voice still has a long way to go"
description: >-
  Setting it up no longer calls for a separate flashing tool, and I'm a
  little too excited about it!
date: 2026-12-23 09:00:00 -0500
tags: [home-assistant, homelab, smart-home]
reading_time: "3 min read"
# the address this post first went out under. feed readers know it by this,
# so keep it or they show the post as new again.
feed_id: /doc/blog/home-assistant-installer/
---

Home Assistant [released an official installer](https://www.home-assistant.io/blog/2026/12/21/meet-the-home-assistant-installer/)
on Monday, a free desktop app for every major OS (well, except ChromeOS
:( ) that sets up the smart home platform on a Raspberry Pi, a mini PC, or
a Proxmox server. This wasn't supposed to be my first blog post (I have a
bigger one planned for another day), but I got excited, and if you have a
perfectly good computer gathering dust in a closet, you should be too!

If you haven't used Home Assistant before, it's open source software that
runs on practically anything, controls your smart home gear from one
place, and can set up automations as well. Installing it has always been a
bit of a project, though (which I can attest to!). My last setup ran on a
Raspberry Pi 5, and back then you had to figure out which image went with
your hardware, flash it with a separate tool, sit through a first boot
that could take 20 minutes, and then go spelunking through your router for
the IP address. Some people, like me, also had to spend about 3 hours
debugging to figure out why HA didn't want to connect.

But now this new app does all of that setup for you. If you already run a
homelab, you could probably do this half asleep, but try pointing it at a
Proxmox server. It'll create the virtual machine, upload Home Assistant,
and start it, and you don't have to paste in a mysterious helper script
from the internet (no judgment).

If you'd rather not install anything, the
[Home Assistant Green](https://www.home-assistant.io/green/) is a $199 USD
box that ships with the software already on it. It's the one they
recommend now that the
[Home Assistant Yellow](https://www.home-assistant.io/yellow/) has been
retired. The Yellow was built around a Raspberry Pi Compute Module, and
given the current [Pi prices](https://www.raspberrypi.com/news/more-memory-driven-price-rises/),
I can't say I blame them for moving on. I wanted to see what the Green was
like, so I bought one and started migrating everything over from my Pi
(still ongoing, please send snacks). It's already the brain of my entire
smart home.

But despite being the brain, it doesn't have ears. There's no microphone
or speaker built in, so it won't replace the HomePod or Echo on your
kitchen counter by itself. Home Assistant did provide a solution with the
[Voice Preview Edition](https://www.home-assistant.io/voice-pe/), a
separate $69 USD device that came out in December 2024, though it's still
in the preview stage. I have one of those as well (of course I do), and
I'm still testing it. There are a few things I'm definitely struggling
with that deserve their own blog post, but for now I'll say that I
wouldn't expect anyone who's happy with Alexa to switch today.

What I'm most excited to work on next is proximity. I recently got the
[Aqara Presence Multi-Sensor FP300](https://www.macrumors.com/2025/11/12/aqara-fp-300-presence-sensor/),
as I'm planning some fun automations for my pet (more on that in the
future!).

With this quality of life feature from HA breaking ground, I also want to
see brands like IKEA get behind Home Assistant in 2027. IKEA's
[newer smart home line](https://www.ikea.com/global/en/newsroom/retail/the-new-smart-home-from-ikea-matter-compatible-251106)
is built on Matter, which
[Home Assistant already supports](https://www.home-assistant.io/integrations/matter/),
so even a small mention on the packaging would help. Plenty of people who
would never read a forum thread about Zigbee dongles will happily grab a
smart bulb on the way to the checkout (right after the meatballs).

Mostly, I hope this gets people who tried Home Assistant before and found
it too difficult to install to come back. If that's you, give it another
go and tell me in the comments what you put it on. 2027 is the year of
Home Assistant!!!
