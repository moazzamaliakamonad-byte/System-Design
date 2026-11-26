# Fundamentals

Lessons 0 to 7 of the course. They follow Crumb, a recipe app, from a single laptop to a fault-tolerant system running on two continents. Read them in order for the story; each one also stands on its own.

| # | File | Topic | Crumb's crisis |
|---|------|-------|----------------|
| 0 | `0-prerequisites.html` | The words you need | One laptop, asleep |
| 1 | `1-storage.html` | Storage | A 9 GB SQLite file |
| 2 | `2-scalability.html` | Scalability | 40× traffic from a TV mention |
| 3 | `3-protocols.html` | Protocols and APIs | 5,000 phones polling |
| 4 | `4-load-balancing.html` | Load balancing and proxies | One request in three fails |
| 5 | `5-latency-throughput.html` | Latency and throughput | p99 over 4 seconds |
| 6 | `6-fault-tolerance.html` | Fault tolerance | The database dies at 3:12 a.m. |
| 7 | `7-cap-theorem.html` | The CAP theorem | One seat, sold twice |

The story continues in [`../databases/1-consistent-hashing.html`](../databases/1-consistent-hashing.html) and ends (for now) in [`../real-systems/1-video-recommendation.html`](../real-systems/1-video-recommendation.html).

If something doesn't click the first time, keep going. These ideas lean on each other, and most of them make more sense the second time you see them used.
