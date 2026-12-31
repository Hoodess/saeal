-- Old rooms were scheduled for deletion on submission. A new expiry is set on unanimous approval.
UPDATE rooms SET expires=NULL, version=version+1
WHERE expires IS NOT NULL AND json_extract(body,'$.openedAt') IS NULL
AND json_array_length(body,'$.members')=json_extract(body,'$.count')
AND coalesce(json_extract(body,'$.openDate'),json_extract(body,'$.year')||'-01-01')>date('now','+9 hours');
