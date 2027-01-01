<!-- DRAFT for Head (Pookie) review. Placeholders in [BRACKETS] must be
     filled from real sessions, the real bill, and the user's own words.
     No quote, number, lesson, or cost in this draft is a claim yet.
     Category tag: #personal-expression
     AUDIT (Worker 4): body 1,208 words; 12 VERIFY tags tied to claims
     rows; placeholders open (opening, lessons, results, cost, links);
     no buzzwords from the banned list; only numbers are design
     constants 90 BPM / eight matras and elder up to 15 seconds with
     VERIFY row 16. No session/cost/quote numbers present. -->

# One Mohalla Starts the Taal. The City Answers

One mohalla starts the taal. The city answers.

That is the whole idea of Silsila. An elder's voice opens the chain.
Someone in one mohalla plays a short dholak groove and sends a link;
family in another mohalla answers with the missing part. After three
layers, the third player lands a guided tihai, the whole chain
resolves on sam, and the music travels across a stylised map of
Karachi before settling into a Memory Capsule you can keep and resend.
[REAL CHAIN PLACEHOLDER: the actual family, areas, and elder line from
the first completed chain, with consent — this paragraph becomes
their story, in specific nouns, not a feature list.]

[USER'S OWN OPENING — why this, why Karachi, why a chain: two or three
sentences in the user's words. Worker 4 will not write this for them.]

## Why a chain, and why non-musicians first

Most of the people we want to reach are not musicians. They are
families and friends in different homes, sometimes different cities,
who already send each other voice notes, photos, and jokes all day.
What they do not have is a way to make something together that is
more than a reaction. A chain mehfil fits that gap: nobody has to be
in the same room, nobody has to perform live, and nobody has to know
music theory. You add your layer when you have a minute, and the
mehfil grows.

So the design rule from the start was simple: a person who says
"mujhe music nahi aata" should still be able to add a layer, guided.
Our target is sixty seconds from landing to a saved layer; whether
real non-musicians meet it is a result, not a slogan, and it will be
reported from session records. [REAL RESULT PLACEHOLDER: how many
non-musicians tried it, median time from landing to saved layer, how
many finished within sixty seconds and without help — final wording
of this paragraph follows those real numbers.] Everything else in
the product bends around that target.

## How a chain works

A chain has exactly three roles. Dholak plays the bols Dha, Ge, and
Na. Harmonium plays Sa, Re, Ga, and Pa. Taali is a clap. There are no
extra instruments, no feed, no accounts, and no live multiplayer.
Keeping the scope that small is deliberate: three roles are enough
for a mehfil to feel complete, and small scope is what makes the
guidance good.

The groove is keherwa, the eight-matra cycle behind countless dholki
songs: Dha Ge Na Ti, Na Ka Dhi Na. Sam, the first matra, is home.
Khali, the fifth, is the open, empty beat. The backing theka plays
all eight matras at 90 BPM, so even a sparse layer sits inside a
complete groove. A layer is a four-beat count-in followed by two
cycles. Your hits are quantized to the nearest half-matra so the
chain holds together, and playback keeps half of your raw timing
offset too, because the small human push and pull is part of the feel.
[VERIFY BEFORE PUBLISHING: raw-timing claim, claims matrix row 15.]

You can play with your hands in front of the camera, or simply tap.
Before recording there is a short guided practice with a ghost hand
and beat cues that make sam and khali visible, not just audible.
An elder can add a short voice line (up to 15 seconds) — a dua, a
laugh, a "shuru karo" — and that line is the only recorded audio in
the whole system. [VERIFY: claims matrix row 6.] [VERIFY BEFORE PUBLISHING: elder limits, claims
matrix row 16.]
Everything else is triggered sound, which keeps chains light and
keeps people's voices exactly where they chose to put them: inside
their own chain, behind an unlisted link.

When the third layer lands, that player is guided through a tihai:
Dha Ge Na, three times, with the ninth hit landing on sam. It is the
moment a chain stops being three separate recordings and becomes one
piece of music. Then the route playback carries the sound across the
map, area by area, in the order people played, and the Memory
Capsule holds the finished chain: who played, from which area, and
the whole mehfil ready to replay.

## Privacy, in plain words

Camera frames stay on the device. [VERIFY: claims matrix row 1.]
There is no exact location, only the area label a player types, like
Nazimabad or Lyari. [VERIFY: row 2, including server-log retention.]
Links are unlisted, which means only people with the link can listen
— and anyone with the link can forward it, so we say that plainly
instead of pretending unlisted means secret. [VERIFY: row 3.]
Playing needs no login. [VERIFY: row 4.] The creator can delete a
chain. [VERIFY: row 5.] The same player cannot add two layers in a
row, judged best-effort by player name, because there are no accounts
— and we would rather state that limit honestly than dress it up as
identity proof. [VERIFY: claims matrix row 10.] A different family member on the same shared phone
can still add the next layer, because that is how families actually
share devices.

## Building it

Silsila is built with React, TypeScript, and Vite, uses MediaPipe
Hand Landmarker for hand tracking, and the Web Audio API for sound.
It runs on AWS Amplify. [VERIFY: claims matrix row 12.] [WHAT AMPLIFY ACTUALLY DOES IN THIS BUILD —
hosting, data, storage — written from the real implementation and
checked against current official Amplify documentation. No invented
commands or APIs.] There is no realtime server and no paid AI
service. [VERIFY: claims matrix row 11.]

Running cost: [REAL RUNNING COST, the period it covers, and what it
includes — from the actual bill, not an estimate.]

The sounds and artwork are original or openly licensed, and every
asset is listed with its source and licence in CREDITS.md.
[VERIFY: row 7.] The code is public under
MIT so anyone can read
how a chain is stored, quantized, and played back.

## What real people did with it

[REAL NUMBERS ONLY: how many participants, how many were
non-musicians, how many complete chains — family, dholki, and
intergenerational — from the session data sheet.]

[REAL TIMES: median and range for landing-to-saved-layer, how many
non-musicians finished within sixty seconds, how many needed no help
at all. Report the failures too.]

[ONE OR TWO REAL QUOTES, in the speaker's own words, only with their
permission. Mark any translation as translation.]

[WHAT CONFUSED PEOPLE OR BROKE, honestly, and what changed because
of it. Specific screens and moments, not generalities.]

## Lessons

[LESSON 1 — in the user's own experience and words.]

[LESSON 2 — in the user's own experience and words.]

[LESSON 3, IF THE USER WANTS ONE — in their own words.]

## Try it, read it, answer it

Play a chain: [LIVE LINK]. Start with the example mehfil if you want
to hear one first; it is clearly labelled, and playing it changes
nothing. Read the code: [PUBLIC REPO LINK]. Watch the demo:
[VIDEO LINK].

And if someone sends you a Silsila link, you already know what to do.
The taal has started. The city answers. Your layer is the missing
one.

#personal-expression
