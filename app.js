'use strict';
const SF=window.ShortFrame,$=id=>document.getElementById(id);
const key='shortframe-v1';let p;
try{p=SF.normalize(JSON.parse(localStorage.getItem(key)||'null'),{allowInvalid:true});}catch{p=SF.example();}
const specs=[['title','项目名称','text'],['duration','时长（秒）','number'],['aspect','画幅','select'],['subject','人物 / 主体','textarea'],['scene','地点 / 场景','textarea'],['references','参考素材分工','textarea'],['style','摄影与质感','textarea'],['audio','声音','textarea'],['constraints','连续性与负面约束','textarea']];
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
function field(parent, label, type, value, set, id, wide=false){
 const wrap=el('div',wide?'wide':'');const lab=el('label','',label);lab.htmlFor=id;
 let input=el(type==='textarea'?'textarea':type==='select'?'select':'input');input.id=id;
 if(type==='select'){['9:16','16:9','1:1','4:3'].forEach(s=>{let o=el('option','',s);o.value=s;input.append(o);});}
 else if(type!=='textarea'){input.type=type;if(type==='number'){input.step='0.1';input.min='0';}}
 input.value=value??'';if(type==='textarea')input.rows=2;
 input.addEventListener('input',()=>{set(type==='number'?input.value:input.value);refresh();});
 wrap.append(lab,input);parent.append(wrap);
}
function render(){
 const settings=$('settings');settings.replaceChildren();let grid=el('div','grid');settings.append(grid);
 for(const [k,label,type] of specs)field(grid,label,type,p[k],v=>p[k]=v,'p-'+k,type==='textarea');
 const list=$('shots'); list.replaceChildren();
 p.shots.forEach((s,i)=>{const card=el('div','shot'),head=el('div','shothead'),del=el('button','secondary small','删除');del.type='button';del.disabled=p.shots.length<=1;del.onclick=()=>{p.shots.splice(i,1);render();};
 head.append(el('strong','','镜头 '+String(i+1).padStart(2,'0')),del);card.append(head);
 let g=el('div','grid');
 for(const [f,lab,type] of [['start','开始（秒）','number'],['end','结束（秒）','number'],['action','动作','textarea'],['camera','机位 / 运镜','textarea'],['light','光线','textarea'],['transition','转场 / 连接','textarea']])field(g,lab,type,s[f],v=>s[f]=v,'shot-'+i+'-'+f,type==='textarea');
 card.append(g);list.append(card);});
 refresh();
}
function refresh(){
 const {errors,warnings}=SF.validate(p);const v=$('validation');v.replaceChildren();v.className='status '+(errors.length?'bad':warnings.length?'warn':'');
 v.append(el('strong','',errors.length?'请修正 '+errors.length+' 处问题':warnings.length?'通过校验，含 '+warnings.length+' 条建议':'时间轴校验通过 ✓'));
 if(errors.length||warnings.length){let ul=el('ul');[...errors,...warnings].forEach(x=>ul.append(el('li','',x)));v.append(ul);}
 const timeline=$('timeline');timeline.replaceChildren();let bar=el('div','bar');const d=Number(p.duration);
 p.shots.forEach((s,i)=>{let width=Number(s.end)-Number(s.start);if(Number.isFinite(width)&&width>0&&d>0){let seg=el('div','segment',String(i+1));seg.style.flexBasis=Math.max(0,Math.min(100,width/d*100))+'%';seg.title='镜头 '+(i+1)+'：'+s.start+'–'+s.end+' 秒';bar.append(seg);}});
 let m=el('div','meta');m.append(el('span','','0 s'),el('span','',String(p.duration||'—')+' s'));timeline.append(bar,m);
 $('output').value=errors.length?'':SF.compile(p);$('copy').disabled=$('download').disabled=$('saveJson').disabled=!!errors.length;
 try{localStorage.setItem(key,JSON.stringify(p));}catch{}
}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('add').onclick=()=>{if(p.shots.length>=100)return;const previous=Number(p.shots.at(-1)?.end)||0;p.shots.push({start:previous,end:previous+3,action:'',camera:'',light:'',transition:''});if(previous+3>Number(p.duration))p.duration=previous+3;render();};
$('sample').onclick=()=>{if(confirm('载入示例会替换当前项目，确定？')){p=SF.example();render();}};
$('importBtn').onclick=()=>$('import').click();
$('import').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>1000000)throw new Error('文件不能超过 1 MB');const next=SF.normalize(JSON.parse(await f.text()));if(confirm('导入项目会替换当前内容，确定？')){p=next;render();$('notice').textContent='项目已导入。';}}catch(err){$('notice').textContent='导入失败：'+err.message;}finally{e.target.value='';}};
$('saveJson').onclick=()=>download('shortframe-project.json',JSON.stringify(SF.normalize(p),null,2),'application/json');
$('download').onclick=()=>download('shortframe-prompt.md',SF.compile(p),'text/markdown;charset=utf-8');
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('output').value);$('notice').textContent='提示词已复制。';}catch{$('output').focus();$('output').select();$('notice').textContent='已选中提示词，请按 Ctrl/Cmd+C 复制。';}};
render();
