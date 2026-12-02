# Mobile Lighthouse audit

On December 2, 2026, Lighthouse 13.6.0 audited the Vite production preview of `tape.html` on localhost in headless Edge. The default mobile throttling and a fresh browser profile were used.

| Metric | First run | After accessibility fixes |
| --- | ---: | ---: |
| Performance | 99 | 100 |
| Accessibility | 92 | 100 |
| Largest contentful paint | 2.3 s | 0.9 s |
| Total blocking time | 0 ms | 0 ms |
| Cumulative layout shift | 0.004 | 0.004 |

The repeat run followed a footer contrast adjustment, an accessible chart group and a screen-reader text alternative for the animated hero line. Performance varies with the host and live feeds. These scores describe the local preview.
