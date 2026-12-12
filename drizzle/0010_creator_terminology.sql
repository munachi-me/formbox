UPDATE audit_events SET actor_type = 'creator' WHERE actor_type = 'member';
UPDATE audit_events SET target_type = 'creator' WHERE target_type = 'member';
UPDATE audit_events SET event_type = regexp_replace(event_type, '^member\.', 'creator.') WHERE event_type LIKE 'member.%';
