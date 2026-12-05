# Handler boundaries
- Airport Info persists one reference row per ICAO with separate source/manual fields and revision-checked authenticated saves, independent of operational calculations and session-file retention.
- Airport Info lists are paged server-side and totals/countries come from the `airport_profile_stats` RPC, never from fetched rows, because the Data API caps a read at 1000 rows; the RFFS filter uses the generated `arff_cat` column so free-text ARFF never needs parsing per request.
