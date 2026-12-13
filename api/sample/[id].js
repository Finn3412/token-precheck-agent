import {evaluateToken} from '../../src/checks.mjs';
import {SAMPLE_TOKENS} from '../../src/sample-data.mjs';
export default function handler(req,res){const s=SAMPLE_TOKENS.find(t=>t.id===req.query.id);if(!s)return res.status(404).json({error:'unknown sample id'});res.status(200).json({source:'sample',isSample:true,disclaimer:s.disclaimer,name:s.name,symbol:s.symbol,metrics:s.metrics,report:evaluateToken(s.metrics)})}
