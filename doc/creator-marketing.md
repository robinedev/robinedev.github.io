---
layout: page
title: Creator and community marketing
permalink: /doc/creator-marketing/
description: "What I've been writing and making for dev tools, for whoever I sent this link to."
---

# Creator and community marketing, for dev tools

If you're reading this, I sent you the link! It isn't in the nav, because I'd rather hand it to people than leave it on my front page.

I do startup IT the rest of the week, so I'm writing for the people who do my job. I've also been the admin on the paying account for tools like yours. That shows you a side of a product a demo doesn't.

### What I'll make for you

<p class="block-title">writing</p>
<div class="deliverables">
  <div class="deliverable">
    <h4>Industry news and newsletters</h4>
    <p>A CVE lands and every vendor runs the same post. I find the angle for somebody who has already read ten of them. I'll write, edit, and send the monthly newsletter too.</p>
  </div>
  <div class="deliverable">
    <h4>Tutorials and walkthroughs</h4>
    <p>Written from having done the thing, not from the docs about it.</p>
  </div>
</div>

<p class="block-title">visual</p>
<div class="deliverables">
  <div class="deliverable">
    <h4>Illustrated and comic posts</h4>
    <p>Concept, script, and art direction.</p>
  </div>
  <div class="deliverable">
    <h4>Memes and reactive posts</h4>
    <p>Spotting a format while it's still moving. Turning something around fast while your corner of the internet is still talking about it.</p>
  </div>
  <div class="deliverable">
    <h4>Ad copy</h4>
    <p>Words that carry a real technical promise without reading like a spec sheet.</p>
  </div>
</div>

<p class="block-title">community</p>
<div class="deliverables">
  <div class="deliverable">
    <h4>Community engagement and distribution</h4>
    <p>Getting your work into the Slack and Discord communities where a company account gets scrolled straight past. And sticking around afterwards.</p>
  </div>
</div>

### Selected work

Industry news, newsletters, and a comic, mostly for Fleet, the open
source device management tool I contribute to. The newest pieces are
below. Everything else is on the
[featured page]({{ '/doc/featured/' | relative_url }}), along with
everything I've contributed on
[GitHub](https://github.com/fleetdm/fleet/pulls?q=is%3Apr+author%3Arobinedev).

{%- comment -%} pulled from _data/featured.yml, so this list stays as
current as the featured page without editing this file. {%- endcomment %}
<ul class="work-list">
  {% for item in site.data.featured limit: 5 %}
    <li>
      <a href="{{ item.url }}">{{ item.title }}</a>
      <span>{% if item.where %}<em class="where">{{ item.where }}</em>{% endif %}{{ item.note }}</span>
    </li>
  {% endfor %}
</ul>

<div class="pitch-cta">
  <p class="pitch-cta-lead">Give me fifteen minutes.</p>
  <p>I'll walk you through five ideas shaped around what you're building rather than recycled from someone else's deck. If none of them land, you keep them anyway.</p>
  <p class="pitch-cta-link"><a href="{{ '/doc/contact/' | relative_url }}">Book a time, or just say hi</a></p>
</div>
