# Answer bank

Each question has: what they're really checking, **prompts** for what to cover (questions to *you*, not answers), the shape of a good answer, and traps. You write the anchors and the words.

## Tell me about yourself

> group: Pitch
> time: 60–90 s
> priority: core

### What they're really checking
Can you explain your career clearly and briefly? Is there a thread that leads to *this* role? Do you sound like someone who'd be good to put in front of the client?

### Prompts
1. **Now:** In one line, what do you do today? Role, kind of problems, kind of company.
2. **Thread:** What has connected your career so far? Which word would you use for that thread?
3. **2–3 stops:** Which moments in your career explain how you got here? Why did each move happen?
4. **Proof:** What's the one result you want them to remember? Is there a number?
5. **Next:** Why this kind of role, now? How does it connect to the thread?

### Shape
Present → past (2–3 stops, the thread) → one proof point → why this, now. **Stop at 90 seconds** and let them ask.

### Traps
- Reading out your CV year by year.
- Starting at university.
- Ending with "…and yeah, that's it." Finish on *why this role*.

## Why are you looking right now?

> group: Motivation
> time: 30–45 s
> priority: core

### What they're really checking
Are you running *towards* something or *away from* something? Is there a hidden problem (performance, conflict, instability)?

### Prompts
1. What's true about your current situation that makes this the right time?
2. What do you want more of in your next role? (problems, ownership, domain, team, location)
3. Is relocating to London part of the reason? How do you say it briefly?
4. What's one positive thing about where you are now, so it doesn't sound like an escape?

### Shape
One sentence of context → what you're moving **towards** → link to the role.

### Traps
- Complaining about your current employer or manager.
- Long explanations. Keep it to 3 sentences.

## Why this company / this role?

> group: Motivation
> time: 45–60 s
> priority: core

### What they're really checking
Have you read the job description? Is your interest specific to them, or would you say the same to anyone?

### Prompts
1. What in their mission, in **their** words, genuinely interests you? Why you personally?
2. Which 2 lines of the job description match what you've done? Name them.
3. What would you be excited to work on in the first months?
4. Is there something in your background that makes this a natural next step? (domain, data type, stage of company)

### Shape
Mission (why it matters to you) → match (2 JD lines ↔ your experience) → what excites you about the work.

### Traps
- Generic answers ("I love AI", "great culture").
- Not knowing what the company does. Read the brief.

> [!NOTE]
> This answer is different for every company. Write the version for a specific company on its **screen brief** (the "Why this company" field). Use this page for your reusable reasons.

## What are you looking for in your next role?

> group: Motivation
> time: 30–45 s

### What they're really checking
Will this role actually satisfy you, or will you leave in a year?

### Prompts
1. What 3 things matter most to you, in priority order? (problems, ownership, impact, team, learning, mission, comp, location)
2. What's a deal-breaker, if any?
3. Which of these does *this* role clearly offer?

### Shape
Your top 3 → how this role ticks them.

### Traps
- Listing compensation first.
- Being so vague it fits any job.

## Walk me through a project you're proud of

> group: Experience
> time: 2–3 min
> priority: core

### What they're really checking
Real ownership, impact you can measure, and whether you can tell a technical story to a non-specialist.

### Prompts
1. **Situation:** What was the problem, and why did it matter to the business or the users?
2. **You:** What did *you* own, as opposed to the team?
3. **Hard part:** What was the most difficult decision or obstacle? What did you choose, and why?
4. **Result:** What changed? A number: accuracy, latency, cost, time, money, users.
5. **Lesson:** What would you do differently?

### Shape
STAR, with most of the time on the **actions** and the **hard part**. One minute on context at most.

### Traps
- "We did…" all the way through. Say "I" for your own part.
- Too much jargon for a recruiter. Use plain words, and offer to go deeper.

## Story slot: model to production

> group: Story bank
> time: 1–2 min

### What they're really checking
That you've taken ML from a notebook to something real customers relied on, and kept it working.

### Prompts
1. Which model, and who used its output?
2. What did "production" mean there? (serving, batch, latency, scale, monitoring)
3. What broke, or what could have broken, and how did you make it reliable? (tests, validation, monitoring)
4. Is there a number for scale or reliability?

### Shape
Model → users → what made it production-grade → result.

### Traps
- Describing only the training part.

## Story slot: improved a model by understanding the maths

> group: Story bank
> time: 1–2 min

### What they're really checking
Depth: that you can find *why* a model is weak, not just tune hyperparameters, and prove the gain properly.

### Prompts
1. What was wrong with the model, and how did you find out?
2. What was the underlying reason? (an assumption, the loss, data distribution, leakage, calibration)
3. What did you change, and why should that fix it in theory?
4. How did you prove it worked? (the evaluation setup, baseline, metric)
5. The result, as a number?

### Shape
Symptom → diagnosis → fix based on the theory → rigorous evaluation → result.

### Traps
- "I tried a bigger model and it got better." That's tuning, not understanding.

## Story slot: made code fast

> group: Story bank
> time: 1–2 min

### What they're really checking
That you can profile before optimising, and you know where time goes in Python/PyTorch code.

### Prompts
1. What was slow, and why did it matter?
2. How did you measure it? (which profiler, what you found)
3. What did you change? (vectorisation, batching, GPU, memory, algorithm, sparse operations)
4. How much faster: X → Y?

### Shape
Pain → measure → bottleneck → fix → speed-up.

### Traps
- Optimising without measuring first.

## Story slot: explained a model to non-specialists

> group: Story bank
> time: 1 min

### What they're really checking
Whether you can explain what a model does, and **where it is weak**, to people who don't work in ML (clients, domain experts, managers).

### Prompts
1. Who was the audience, and what decision did they need to make?
2. What did they misunderstand or worry about?
3. How did you explain it? (an analogy, a picture, examples, uncertainty)
4. What changed after your explanation?

### Shape
Audience → their need → how you explained it → outcome.

### Traps
- Explaining the method instead of what it means for their decision.

## Story slot: hard choice / ambiguity

> group: Story bank
> time: 1–2 min

### What they're really checking
Whether you can decide the next step without a backlog handed to you, which matters most for small startups.

### Prompts
1. When did you not have a clear task, or have several bad options?
2. How did you decide what mattered most?
3. What did you do, and what happened?
4. Would you decide the same way now?

### Shape
Ambiguous situation → how you framed it → decision → result.

### Traps
- A story where someone else made the decision.

## Story slot: failure or setback

> group: Story bank
> time: 1 min

### What they're really checking
Self-awareness and resilience. Can you own a mistake and learn from it without drama?

### Prompts
1. What went wrong, and what was your part in it?
2. What did you do right after?
3. What do you do differently now, concretely?

### Shape
Short facts → your part → what changed in how you work.

### Traps
- A fake failure ("I work too hard").
- Blaming others.

## Where are you based, and do you need sponsorship?

> group: Logistics
> time: 15–20 s
> priority: core

### What they're really checking
Can you legally and practically start, and how much effort is it for them?

### Prompts
1. Where are you now, and where do you want to be?
2. Do you need a visa or sponsorship? Say it directly.
3. How quickly could you relocate once you have an offer? Is anything already in motion?
4. Can you come to London for an in-person stage? How soon?

### Shape
Current location → plan → sponsorship need → timeline. Calm and matter-of-fact.

### Traps
- Sounding unsure about relocating.

## What salary are you looking for?

> group: Logistics
> time: 15–20 s
> priority: core

### What they're really checking
Whether you're inside the budget, so nobody wastes time.

### Prompts
1. What's your target number for this role and location? Decide **before** the call.
2. If they've shared a band, where in it do you put yourself, and why?
3. Is equity, relocation support or a sign-on bonus important to you?
4. If they push for your current salary: how will you redirect to what you're targeting?

### Shape
If a band is known: "Based on the band, I'm targeting around [your number] base, open to discussing the overall package." If unknown: ask for their band first.

### Traps
- Giving a number below the band.
- A long justification. Keep it to one sentence.

## Notice period, availability and other processes

> group: Logistics
> time: 15–20 s

### What they're really checking
Timeline: when you could start, and how fast they need to move.

### Prompts
1. What is your real notice period? Is there flexibility?
2. When could you start, counting relocation?
3. How many other processes are you in, and at what stage? (no company names)
4. When are you free for interviews this week and next?

### Shape
Notice → earliest start → "I'm in a few other processes, early-to-mid stage" → availability.

### Traps
- Over-sharing details about other companies.

## Your questions for them

> group: Your questions
> time: 3–5 min
> priority: core

### What they're really checking
Real interest and judgement. Your questions say as much about you as your answers.

### Prompts
1. What do you actually need to know to decide if you want this job?
2. What would you ask about the **team** and who you'd work with every day?
3. What would you ask about the **next steps** and timeline?
4. What one question would show you've read the job description closely?

### Shape
2–3 questions. Ask a recruiter about process, team and the client's priorities, not deep technical details.

### Traps
- "No, I think you covered everything."
- Asking about holidays and perks first.
