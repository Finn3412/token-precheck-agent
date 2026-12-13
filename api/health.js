export default function handler(req,res){res.status(200).json({ok:true,liveDataConfigured:Boolean(process.env.COINGECKO_API_KEY)})}
