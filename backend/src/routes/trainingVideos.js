import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../db.js';
export const TRAINING_MODULES = ['Dashboard','Attendance','My Leaves','One-Time Tasks','Customers','Customer Equipment','Website Enquiries','Quotations','Sales Orders','Targets','Billing','Payment Follow-up','Visit Plans','GPS Tracking','Expenses','Service Calls','Workshop Calls','Catalog','Parts','Store Management','Human Resources','Career Jobs','Settings'];
export function validateTraining(body = {}) {
  const data = Object.fromEntries(['title','module','description','url'].map(key => [key, String(body[key] || '').trim()]));
  if (!data.title || data.title.length > 180 || !TRAINING_MODULES.includes(data.module) || data.description.length > 3000 || data.url.length > 2000) throw Error('Enter a title, valid module and video URL.');
  let url; try { url = new URL(data.url); } catch { throw Error('Enter a valid video URL.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || !['youtube.com','www.youtube.com','youtu.be','vimeo.com','www.vimeo.com','res.cloudinary.com'].includes(url.hostname)) throw Error('Use a YouTube, Vimeo or Cloudinary HTTPS video link.');
  return data;
}
const router = Router();
router.get('/', async (req,res) => {
  try { const rows = await (await getDb()).collection('trainingvideos').find({}).sort({ module:1, createdAt:-1 }).limit(1000).toArray(); res.json({ok:true, rows}); }
  catch { res.status(500).json({ok:false,error:'Could not load training videos.'}); }
});
router.use((req,res,next) => ['admin','superadmin'].includes(req.accountRole) ? next() : res.status(403).json({ok:false,error:'Only administrators can manage training videos.'}));
for (const method of ['post','patch']) router[method](method === 'post' ? '/' : '/:id', async (req,res) => {
  let data; try { data=validateTraining(req.body); } catch(error) { return res.status(400).json({ok:false,error:error.message}); }
  if(method==='patch' && !ObjectId.isValid(req.params.id)) return res.status(400).json({ok:false,error:'Invalid video.'});
  try { const col=(await getDb()).collection('trainingvideos');
    if(method==='post') await col.insertOne({...data,createdAt:new Date(),createdBy:req.accountUserId});
    else { const result=await col.updateOne({_id:new ObjectId(req.params.id)},{$set:{...data,updatedAt:new Date()}}); if(!result.matchedCount) return res.status(404).json({ok:false,error:'Video not found.'}); }
    res.json({ok:true});
  } catch { res.status(500).json({ok:false,error:'Could not save video.'}); }
});
router.delete('/:id',async(req,res)=>{
  if(!ObjectId.isValid(req.params.id)) return res.status(400).json({ok:false,error:'Invalid video.'});
  try { const result=await(await getDb()).collection('trainingvideos').deleteOne({_id:new ObjectId(req.params.id)}); if(!result.deletedCount)return res.status(404).json({ok:false,error:'Video not found.'}); res.json({ok:true}); }
  catch {res.status(500).json({ok:false,error:'Could not delete video.'});}
});
export default router;
