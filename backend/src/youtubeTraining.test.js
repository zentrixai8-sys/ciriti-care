import test from 'node:test';
import assert from 'node:assert/strict';
import { youtubeVideoId } from './youtube.js';
import router, { validateTraining } from './routes/trainingVideos.js';
const id='M7lc1UVf-VE';
test('watch, short, share, embed, live and mobile links resolve the same video ID',()=>{
  for(const url of [`https://www.youtube.com/watch?v=${id}&list=ignored`,`https://youtu.be/${id}?si=share`,`https://youtube.com/shorts/${id}`,`https://m.youtube.com/watch?v=${id}`,`https://youtube.com/live/${id}`,`https://www.youtube-nocookie.com/embed/${id}`,`https://youtube.com/embed/${id}`]){
    assert.equal(youtubeVideoId(url),id);
    assert.equal(validateTraining({module:'Attendance',url}).url,`https://www.youtube.com/watch?v=${id}`);
  }
});
test('malformed, unsafe and playlist-only URLs cannot produce thumbnails or embeds',()=>{
  for(const value of [null,{},'https://youtube.com','https://youtube.com/playlist?list=123','https://evil.example/watch?v='+id,'https://youtube.com.evil.example/watch?v='+id,'javascript:alert(1)','http://youtu.be/'+id,'https://user:pass@youtu.be/'+id,'https://youtu.be/short','https://youtube.com/anything/'+id,'https://youtu.be/'+id+'/extra','https://youtu.be:444/'+id])assert.equal(youtubeVideoId(value),null);
});
test('only module name and URL are required; extra metadata is bounded',()=>{
  const body={module:'Sales training',url:'https://youtu.be/'+id};
  assert.equal(validateTraining(body).title,'Sales training');
  assert.equal(validateTraining(body).description,'');
  assert.throws(()=>validateTraining({...body,module:'x'.repeat(101)}));
  assert.throws(()=>validateTraining({...body,description:'x'.repeat(3001)}));
});
test('training mutations reject staff accounts and accept administrators',()=>{
  const guard=router.stack.find(layer=>!layer.route).handle;
  for(const accountRole of ['employee','sales','hr','accounts','inventory']){
    let status,next=false;
    guard({accountRole},{status:value=>{status=value;return{json:()=>{}};}},()=>{next=true;});
    assert.equal(status,403);assert.equal(next,false);
  }
  for(const accountRole of ['admin','superadmin']){let next=false;guard({accountRole},{},()=>{next=true;});assert.equal(next,true);}
});
