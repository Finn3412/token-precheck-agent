import {SAMPLE_TOKENS} from '../src/sample-data.mjs';
export default function handler(req,res){res.status(200).json(SAMPLE_TOKENS.map(({id,name,symbol,isSample,disclaimer})=>({id,name,symbol,isSample,disclaimer})))}
