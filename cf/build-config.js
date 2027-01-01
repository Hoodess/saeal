// Workers Builds runs in a fresh checkout. Never overwrite a local deployment config.
import {readFileSync,writeFileSync} from 'node:fs'

const config=JSON.parse(readFileSync('wrangler.example.jsonc','utf8'))
const {D1_DATABASE_ID,SITE_KEY}=process.env
if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(D1_DATABASE_ID||'')||!SITE_KEY?.trim()){
 throw Error('Set D1_DATABASE_ID and SITE_KEY in Workers Builds before deploying.')
}
config.d1_databases[0].database_id=D1_DATABASE_ID
config.vars.SITE_KEY=SITE_KEY
writeFileSync('wrangler.jsonc',JSON.stringify(config,null,2),{flag:'wx'})
