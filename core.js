/* ShortFrame: offline storyboard prompt compiler. MIT licensed. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ShortFrame=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const ASPECTS=['9:16','16:9','1:1','4:3'];
const fields=['action','camera','light','transition'];
const str=x=>typeof x==='string'?x.trim():'';
const time=x=>typeof x==='number'?x:(typeof x==='string'&&x.trim()!==''?Number(x):NaN);
const fmt=n=>Number(n.toFixed(2)).toString();
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function validate(p){
 const errors=[],warnings=[];
 if(!isObj(p))return {errors:['项目必须是 JSON 对象。'],warnings};
 const d=time(p.duration);
 if(!Number.isFinite(d)||d<=0||d>300)errors.push('总时长必须大于 0 且不超过 300 秒。');
 if(!ASPECTS.includes(p.aspect))errors.push('请选择有效画幅。');
 if(!str(p.subject))errors.push('请描述人物或主体。');
 if(!str(p.scene))errors.push('请描述场景。');
 if(!Array.isArray(p.shots)||!p.shots.length)return {errors:[...errors,'至少添加一个镜头。'],warnings};
 if(p.shots.length>100)errors.push('镜头数量最多 100 个。');
 let previous=0;
 p.shots.forEach((s,i)=>{
   const n=i+1;
   if(!isObj(s)){errors.push('镜头 '+n+' 不是有效对象。');return;}
   const start=time(s.start),end=time(s.end);
   if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start){errors.push('镜头 '+n+' 的开始/结束时间无效。');return;}
   if(Math.abs(start-previous)>0.005) errors.push('镜头 '+n+(start<previous?' 与前段重叠。':' 前有时间空档。'));
   if(Number.isFinite(d)&&end>d+0.005)errors.push('镜头 '+n+' 超过总时长。');
   if(end-start<1.5)warnings.push('镜头 '+n+' 不足 1.5 秒，复杂动作可能无法完成。');
   if(!str(s.action))errors.push('镜头 '+n+' 缺少动作描述。');
   if(!str(s.camera))warnings.push('镜头 '+n+' 缺少摄影说明。');
   previous=end;
 });
 if(Number.isFinite(d)&&Math.abs(previous-d)>0.005)errors.push('最后一段必须结束于总时长。');
 return {errors,warnings};
}
function compile(p){
 const result=validate(p);if(result.errors.length)throw new Error(result.errors.join('\n'));
 const parts=['# '+(str(p.title)||'未命名分镜'),'画幅：'+p.aspect+'；总时长：'+fmt(time(p.duration))+' 秒。','主体：'+str(p.subject),'场景：'+str(p.scene)];
 if(str(p.references))parts.push('参考素材分工：'+str(p.references));
 if(str(p.style))parts.push('全局摄影风格：'+str(p.style));
 parts.push('声音：'+(str(p.audio)||'静音，无配乐。'),'\n## 时间轴');
 p.shots.forEach((s,i)=>{
   parts.push('### '+(i+1)+' | '+fmt(time(s.start))+'–'+fmt(time(s.end))+'s');
   [['action','动作'],['camera','镜头'],['light','光线'],['transition','连接']].forEach(([f,label])=>{if(str(s[f]))parts.push(label+'：'+str(s[f]));});
 });
 if(str(p.constraints))parts.push('\n## 连续性约束\n'+str(p.constraints));
 parts.push('保持主体与场景连续；如为合成内容，遵循平台原生导出与发布标注要求。');
 return parts.join('\n');
}
function example(){return {title:'窗边的一杯咖啡',duration:10,aspect:'9:16',subject:'成年虚拟角色，浅色针织上衣，自然妆容。',scene:'上午的咖啡馆，桌面、杯子与窗边自然光。',references:'如提供人物图，仅作为人物特征参考；如提供服装图，仅参考穿搭。',style:'普通手机拍摄，轻微手持位移，自然曝光，动作连续且克制。',audio:'静音，无配乐，后期自行处理。',constraints:'同一角色、服装、光线方向一致；手指与杯子接触符合物理；不要突然变脸、改变道具或跳帧。',shots:[{start:0,end:3,action:'手自然伸向杯柄，轻轻拿起咖啡。',camera:'桌边半身中景，固定取景。',light:'侧窗柔光，杯身有自然反光。',transition:'一镜连续。'},{start:3,end:7,action:'看向窗外，停顿片刻，轻轻喝一口。',camera:'略微抬高但保持原机位方向。',light:'窗光保持不变。',transition:'动作接续。'},{start:7,end:10,action:'放下杯子，视线回到桌面，嘴角放松。',camera:'回到原构图。',light:'自然光稳定。',transition:'自然结束。'}]};}
function normalize(p,{allowInvalid=false}={}){
 if(!isObj(p))throw new Error('导入文件必须包含 JSON 对象');
 if(!Array.isArray(p.shots)||p.shots.length>100)throw new Error('镜头列表无效或超过上限');
 const q={title:str(p.title),duration:time(p.duration),aspect:str(p.aspect),subject:str(p.subject),scene:str(p.scene),references:str(p.references),style:str(p.style),audio:str(p.audio),constraints:str(p.constraints),shots:p.shots.map(s=>{if(!isObj(s))throw new Error('镜头数据无效');const o={start:time(s.start),end:time(s.end)};fields.forEach(k=>o[k]=str(s[k]));return o;})};
 const v=validate(q);if(v.errors.length&&!allowInvalid)throw new Error(v.errors.join('\n'));return q;
}
return {validate,compile,example,normalize};
});
