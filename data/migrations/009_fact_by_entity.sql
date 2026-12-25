-- The export looks up each published fact's earlier version by person and field. Without this index every one of
-- the 33,000 lookups read the whole table, and rebuilding the site data took over six minutes.
CREATE INDEX approved_fact_by_entity ON approved_fact (entity_id, predicate);
