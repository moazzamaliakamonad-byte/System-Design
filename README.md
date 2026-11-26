# System Design Notes

Learn system design by following one app as it grows up and keeps breaking.

**[Read it online →](https://moazzamaliakamonad-byte.github.io/System-Design/)**

![The course home page: Crumb's final architecture, where each part links to the lesson that built it](assets/home-preview.png)

## What this is

Most system design material is a list of concepts: here's a load balancer, here's sharding, here's the CAP theorem. This course is a story instead. You follow **Crumb**, a recipe-video app, from a laptop under a desk to a multi-region system with a recommendation engine. Each lesson opens on the next thing that breaks (a TV spike, a dead database at 3 a.m., a seat sold twice across the Atlantic) and ends with how it got fixed.

Every lesson has:

- **A scene from Crumb's team chat**, where the problem shows up
- **The ideas, explained properly**, with diagrams drawn for that specific problem
- **A simulator you can break**, with a "predict first" question and challenges to beat
- **A real production outage**, told accurately and with a source (GitHub, AWS S3, Cloudflare, Roblox, GitLab and others)
- **A back-of-envelope puzzle**: type your estimate and see how close you got
- **Interview tips and a quiz** that explains why every answer is right or wrong

![The CAP theorem simulator, mid-partition, with the same seat booked on both sides of the Atlantic](assets/lesson-preview.png)

## The lessons

| # | Lesson | What breaks at Crumb |
|---|--------|----------------------|
| 0 | [The words you need](1-fundamentals/0-prerequisites.html) | The whole company is one laptop, and it goes to sleep |
| 1 | [Storage](1-fundamentals/1-storage.html) | A 9 GB SQLite file, and backups take the site down |
| 2 | [Scalability](1-fundamentals/2-scalability.html) | A TV show sends 40× the traffic in 90 seconds |
| 3 | [Protocols and APIs](1-fundamentals/3-protocols.html) | 5,000 phones polling "anything new?" every two seconds |
| 4 | [Load balancing and proxies](1-fundamentals/4-load-balancing.html) | Exactly one request in three fails |
| 5 | [Latency and throughput](1-fundamentals/5-latency-throughput.html) | Average 180 ms, p99 over 4 seconds |
| 6 | [Fault tolerance](1-fundamentals/6-fault-tolerance.html) | The primary database dies at 3:12 a.m. |
| 7 | [The CAP theorem](1-fundamentals/7-cap-theorem.html) | Launching in Europe, and one seat sold twice |
| 8 | [Consistent hashing](databases/1-consistent-hashing.html) | Adding one cache server empties the cache |
| 9 | [Designing a recommendation system](real-systems/1-video-recommendation.html) | "Know what users want to cook before they do" |

Being written next: caching patterns, message queues, DNS and CDNs, rate limiting, replication in depth, and a URL shortener design.

## Running it locally

There's nothing to install. Clone the repo and open `index.html` in a browser:

```bash
git clone https://github.com/moazzamaliakamonad-byte/System-Design.git
cd System-Design
open index.html          # macOS. On Windows: start index.html. On Linux: xdg-open index.html
```

Everything works offline. The pages load a web font when they're online and fall back to system fonts when they aren't. Theme (light or dark), lesson progress and quiz scores are kept in your browser's local storage and never leave your machine.

## How it's built

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies.

```
index.html                 Home page and course map
assets/course.css          The shared design system (colours, type, every component)
assets/course.js           Shared behaviour: theme, quizzes, puzzles, chat scenes, code highlighting
1-fundamentals/            Lessons 0–7
databases/                 Lesson 8
real-systems/              Lesson 9
scripts/check.mjs          Site checker: links, lesson structure, dark-mode-safe diagrams, banned phrases
```

Each lesson page holds its own content and the code for its own simulators. Everything shared lives in `assets/`.

If you have Node.js installed, you can check the whole site before committing:

```bash
node scripts/check.mjs
```

## Contributing

Corrections are the most valuable contribution: if a fact, number or explanation is wrong, please [open an issue](https://github.com/moazzamaliakamonad-byte/System-Design/issues). New lessons and simulators are welcome too. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, because the course has a specific voice and structure.

## License

[MIT](LICENSE). Use it, share it, teach with it. A link back is appreciated.
