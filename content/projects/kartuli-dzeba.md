+++
title = "Kartuli Dzeba"
description = "Events listing for Tbilisi with a search bar that understands phrases like \"jazz tonight in Vera\""
weight = 3

[extra]
link_to = "https://github.com/rproskuryakov/kartuli-dzeba"
+++

A static Astro site with rule-based natural-language search: dates, times of day, prices, districts and categories become removable chips, and leftover words are matched with typo tolerance across Latin, Georgian and Cyrillic scripts. Every event has add-to-calendar links and a booking link.

Crawlers (Python, Scrapy) collect real events from Georgian ticketing sites into Postgres.
