2 findings are failing in the refreshed SEO foundations review.

| Finding | Level | State |
| --- | --- | --- |
| Crawler rules need attention | mid | failing |
| Sitemap needs attention | mid | failing |
| Home page is reachable | low | passing |
| AI assistants can see your site as markdown | low | passing |
| Search engines see your fully-rendered pages | low | passing |
| Page basics are set | low | passing |
| Site icon is set up for search | low | passing |
| Home page search metadata is set | low | passing |
| Social preview basics are set | low | passing |

## Important hostname conflict

Both failing findings recommend replacing sor.myproduct.life with project-sor.lovable.app. Your chosen main address is sor.myproduct.life, and the current crawler rules and sitemap already use it. Applying that recommendation would conflict with your choice. Any approved investigation will preserve sor.myproduct.life rather than change the address just to satisfy the scanner.

The foundations checks were rerun on 2026-12-26 at 19:10 UTC. All three foundations scanners completed and were current for commit d9546baf6de972644de4487f440eed65d2b40cf2. The separate content, advanced metadata and Search Console scanners are not presented as current findings. This review does not establish Google indexing status.

## Approved verification on 2026-12-26

The rule is that crawler instructions, sitemap links and page search addresses must agree on the owner’s chosen sor.myproduct.life address.

- Live /robots.txt allows crawling and points to https://sor.myproduct.life/sitemap.xml.
- The live sitemap is valid XML with 56 unique page URLs, all on sor.myproduct.life.
- The sitemap handler and generator use that same fixed address. All five existing sitemap tests passed.
- Read the root and route search-address declarations, including the separate dynamic work and example routes. The inspected declarations use the chosen address. No conflicting project-sor.lovable.app declaration was found in the route or sitemap search.
- The project URL lookup still reports project-sor.lovable.app as its primary URL while also listing sor.myproduct.life as a custom domain. The scanner’s recommendation matches that project URL, not the owner’s chosen canonical address.

Both findings remain failing after the fresh scan. Live checks at 19:10 UTC again confirmed crawling is allowed and the sitemap contains 56 unique URLs, all on sor.myproduct.life. No corrective site change is warranted, and current no-op findings cannot be marked fixed. Neither finding was ignored.

## Required review-target correction

Official Lovable documentation says the review follows the project's primary domain. The project URL lookup still names project-sor.lovable.app as primary and lists sor.myproduct.life as a custom domain. The scan tool provides no domain-target argument, and the finding-update tool provides no false-positive outcome.

In More > Domains, open the menu beside the existing sor.myproduct.life domain and choose Set as primary. Then rerun More > Analytics > SEO & AEO > Scan again. This selects the existing chosen domain rather than replacing it or changing site code. No available tool in this session can set the primary domain. No findings were marked fixed without a corrective action.

Sources: https://docs.lovable.dev/tips-tricks/launch-on-a-custom-domain and https://docs.lovable.dev/features/seo-aeo.

Google indexing was not checked in this verification. No application code or settings were changed and nothing was published.
