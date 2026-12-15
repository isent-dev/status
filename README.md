# isent status

Public site for [status.isent.dev](https://status.isent.dev). Served independently of the main application. The page fetches aggregate probe results only. It needs no API key, customer data or build step.

Checks run every five minutes. After fifteen minutes without fresh data the page shows unknown status. Each bar records one UTC hour with an explicit no-data state. The page lists the last twelve failures from up to seven days of observations.
