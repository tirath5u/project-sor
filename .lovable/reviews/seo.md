1 finding remains failing. Three findings from this request are marked fixed pending scanner verification. Publication was requested, but the live check still returned the previous verification tag and sitemap. Google verification and sitemap submission remain pending until the corrected deployment is live.

| Finding | Level | State |
| --- | --- | --- |
| Google Search Console isn't fully set up | mid | failing |
| No additional search-content action is supported | low | passing |
| Page titles and descriptions are specific | low | passing |
| Structured data matches the pages | low | passing |
| Home page is reachable | low | passing |
| AI assistants can see your site as markdown | low | passing |
| Search engines see your fully-rendered pages | low | passing |
| Page basics are set | low | passing |
| Some public tools lack a clear page heading | mid | fixed |
| Crawler rules need attention | mid | fixed |
| Sitemap needs attention | mid | fixed |
| Some page previews use the wrong page details | mid | fixed |

Verified all five reported static page headings and all three case-study headings in the running app. Corrected the sitemap host and robots directive to https://project-sor.lovable.app. Preserved both Google ownership tags in server-rendered HTML without metadata deduplication. All 533 tests pass and the build is OK. The separate plugin release check reports a stale reviewed source fingerprint; its release decision was left unchanged.