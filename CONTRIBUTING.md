# Contributing

Thanks for wanting to help. This course tries to be accurate, deep and genuinely enjoyable to read, and contributions that push in that direction are very welcome.

## The most useful contributions

1. **Corrections.** A wrong fact, a misleading simplification, a number that doesn't add up, a simulator that behaves unrealistically. [Open an issue](../../issues) with the file, what's wrong, and a source if you have one.
2. **Clarity fixes.** A paragraph you had to read three times. Tell us where you got lost.
3. **Accessibility and mobile fixes.** Anything that doesn't work with a keyboard, a screen reader, or a small screen.
4. **New lessons.** Please open an issue to discuss the topic and Crumb's story beat first.

## How the course is written

### The story

Every lesson follows **Crumb**, a recipe-video app, through its next crisis. Keep the story consistent:

- The only named person is **Moazzam**, the engineer. Everyone else is a role: the cofounder, pagerbot, the SRE (who joins in lesson 6), a viewer in Leeds, a user in Berlin.
- Story scenes are short team-chat transcripts (`.chat`). The humour comes from the situation: the cofounder promising investors things that don't exist yet, pagerbot's relentlessness, Moazzam's dry replies. It never comes from jokes inserted for their own sake.
- Each lesson ends with what Crumb shipped and a one-line hook into the next lesson's crisis.

### The voice

- Write like a senior engineer explaining something to a smart colleague: plain words, short sentences, specific numbers.
- Real-world analogies are welcome when they clarify. Remove them when they don't.
- **No meme formats or internet-slang humour.** The course used to have these, and they made it read as robotic. Don't bring them back.
- Avoid filler ("In today's world…", "Let's dive in", "It's important to note that"). Start with the point.
- Use sentence case for headings, and keep emoji out of the content.

### Accuracy

- Every incident needs a primary source (the company's own postmortem or engineering blog where possible), named in the `.incident-src` line.
- Don't round claims into something stronger than the source says. "About 6 hours" is fine if the source says that; "millions of users lost data" is not unless it does.
- Prefer careful statements over popular simplifications. For example, CAP labels for databases depend on configuration; say so.

## Lesson structure

Every lesson page uses the same anatomy, and the checker enforces the core pieces:

1. Story opening: a `.chat` scene
2. Core ideas, with inline SVG diagrams in `.figure` blocks
3. At least one `.sim` simulator with a `.predict` prompt and `.challenge` goals
4. An `.incident` from the archive, with a source
5. A `.puzzle` (back-of-envelope estimate) with `data-answer` and worked solution
6. `.deep` accordions for advanced material
7. Code where it earns its place (`pre.code[data-lang]`)
8. An interview section
9. A `.quiz` with at least 5 questions, each option carrying a `data-why` explanation
10. A `.ship` block (what Crumb shipped, plus the hook) and `.pager-nav`

Copy an existing lesson (for example `1-fundamentals/7-cap-theorem.html`) as your starting point. The shared components are grouped by section in `assets/course.css`, and the markup each script expects is described in comments in `assets/course.js`.

### Diagrams

- Draw diagrams as inline SVG with a `<title>` and `role="img"`.
- Never hard-code colours in SVG. Use the classes from `course.css` (`n`, `n-teal`, `l`, `t`, `t-b`, `f-amber` and so on), so diagrams work in both light and dark mode. The checker will flag `fill="#..."`.

### Quizzes

```html
<div class="q" data-answer="1">
  <p class="q-text">Question?</p>
  <div class="q-options">
    <button data-why="Why this is wrong.">Option A</button>
    <button data-why="Why this is right.">Option B</button>
  </div>
</div><!-- /q -->
```

`data-answer` is the zero-based index of the correct option. Keep the `<!-- /q -->` marker: the checker uses it.

## Technical rules

- Plain HTML, CSS and JavaScript only. No frameworks, build tools or npm packages.
- Shared styles and behaviour go in `assets/`. Page-level `<style>` blocks are only for that page's simulators, and stay small.
- Wrap every `localStorage` access in `try/catch` (or use `Course.store`), so pages work in private windows and from `file://`.
- Respect `prefers-reduced-motion`, keep controls keyboard-operable, and check layouts at 375 px wide.

## Before you open a pull request

```bash
node scripts/check.mjs
```

It must print `OK`. Then open the pages you changed in a browser, in light and dark mode and at phone width, and play through every simulator challenge.

Use clear commit messages (`Fix replication lag explanation in fault tolerance lesson`), and describe what you changed and why in the pull request.

## Questions

Open an issue with the `question` label.
