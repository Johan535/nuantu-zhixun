const $ = id => document.getElementById(id);
const points = [
 [223,247,'15:20','家门口','蓝牙'],[320,247,'15:24','小区东口','GPS'],
 [320,157,'15:29','松林路口','Wi-Fi'],[380,157,'15:33','公园南门','GPS'],
 [458,157,'15:36','花市北口','Wi-Fi'],[546,157,'15:40','东桥北侧','GPS'],
 [546,247,'15:43','东桥南侧','GPS']
];
const leads=[
 [411,205,'15:28','花市','黄外套，手提蓝色布袋','早于末次定位 15 分钟。这条线索不能说明她过桥后去了哪里。'],
 [640,354,'15:48','社区服务站','黄外套，手提蓝色布袋','服务站人员确认，一位衣着吻合的老人正在休息。请家属到场确认。'],
 [148,305,'15:49','卫生站','灰色外套，背双肩包','衣着和随身物品均不符，卫生站核实是另一位老人。']
];
let timer, radius, step, selected,checked,record;
const distance=i=>Math.hypot(points[i][0]-points[0][0],points[i][1]-points[0][1]);
const stamp=(x,y,color)=>'<circle cx="'+x+'" cy="'+y+'" r="17" fill="'+color+'" stroke="#fff" stroke-width="4"/><path d="M-9 0H9M0 -9V9" transform="translate('+x+' '+y+')" stroke="white" stroke-width="5"/>';
function markers(){
 let html=$('resources').getAttribute('aria-pressed')==='true'?stamp(140,298,'#168778')+stamp(639,342,'#168778'):'';
 if(selected!==null){const [x,y]=leads[selected];html+='<circle cx="'+x+'" cy="'+y+'" r="22" fill="#7441bb" stroke="white" stroke-width="4"/><text x="'+x+'" y="'+(y+8)+'" font-size="24" fill="white" text-anchor="middle">'+(selected+1)+'</text>'}
 $('cluepoint').innerHTML=html;
}
function locate(n){
 const [x,y,time,name,source]=points[n];$('moment').value=n;
 $('clock').textContent=time;$('where').textContent=name+' · 距家 '+Math.round(distance(n))+' 米';$('source').textContent=source;
 $('area').setAttribute('r', radius);
 const segment=points.slice(0,n+1);
 for(const id of ['trail','line'])$(id).setAttribute('points',segment.map(a=>a.slice(0,2).join(',')).join(' '));
 $('stops').innerHTML=segment.map(([a,b])=>'<circle cx="'+a+'" cy="'+b+'" r="6" fill="white" stroke="#215ee5" stroke-width="3"/>').join('');
 $('pin').setAttribute('transform','translate('+x+' '+y+')');
 $('pin').querySelector('path').setAttribute('fill',distance(n)>radius?'#f36332':'#128678');
 document.querySelector('.legend').style.setProperty('--marker',distance(n)>radius?'#f36332':'#128678');
 $('moment').setAttribute('aria-valuetext',time+' '+name);
}
function pause(){clearInterval(timer);timer=null;$('play').textContent='▶ 回放'}
$('play').onclick=()=>{
 if(timer)return pause();
 if(+$('moment').value===6)locate(0);
 $('play').textContent='Ⅱ 暂停';timer=setInterval(()=>{locate(+$('moment').value+1);if(+$('moment').value===6)pause()},950);
};
$('moment').oninput=e=>{pause();locate(+e.target.value)};
$('latest').onclick=()=>{pause();locate(6)};
$('resources').onclick=()=>{const active=$('help').hidden;$('help').hidden=!active;$('help').open=active;$('resources').setAttribute('aria-pressed',String(active));markers()};
function action(label,next,primary=true){return '<button class="'+(primary?'primary':'alt')+'" data-do="'+next+'">'+label+'</button>'}
function updateFence(){
 const first=points.findIndex((_,i)=>distance(i)>radius);
 $('meters').textContent=radius+' 米';$('alarm').textContent=distance(6)>radius?'末次定位超出围栏 '+(distance(6)-radius)+' 米':'末次定位在围栏内';
 $('alarm').className=distance(6)>radius?'warn':'safe';
 $('cross').textContent=first<0?'沿途 7 个采样点均在围栏内。':points[first][2]+' 首次检测到越界，地点在'+points[first][3]+'。';locate(+$('moment').value);
}
function draw(){
 let html='';
 if(step==='alert')html='<h2 id="alarm"></h2><p id="cross"></p><label for="radius">围栏半径 <b id="meters"></b></label><input id="radius" type="range" min="100" max="400" step="25" value="'+radius+'"><p>尝试调整半径，观察越界提醒的变化。</p>'+action('联系家人核实','verify');
 if(step==='verify')html='<h2>家人联系上她了吗？</h2><p>15:43 后没有新位置。家属尝试联系王奶奶，核实她是否安全。</p>'+action('暂时失联，查看协助信息','authorize')+action('已经联系上，她很安全','safe',false);
 if(step==='authorize')html='<h2>确认共享范围</h2><p>社区志愿者将看到以下寻人信息。</p><div class="excerpt">东桥附近 · 15:43 左右<br>老人穿黄外套，手提蓝色布袋。</div><p>不共享姓名、住址、联系方式及完整轨迹。</p>'+action('模拟授权，获取社区线索','search')+action('返回核实','verify',false);
 if(step==='search'){
  html='<h2>核对社区线索</h2><p>对照 15:43 东桥的记录、黄外套和蓝色布袋，选择一条线索。</p>';
  leads.forEach((l,i)=>{html+='<button class="lead" aria-pressed="'+(selected===i)+'" data-do="pick'+i+'"><strong>'+(i+1)+'　'+l[2]+'　'+l[3]+(checked.has(i)?'　已核实':'')+'</strong><br>'+l[4]+'</button>'});
  if(selected!==null)html+=checked.has(selected)?'<p class="result">'+leads[selected][5]+'</p>'+(selected===1?action('家属到场确认，结束协助','done'):''):action('请社区核实这条线索','inspect');
  html+=action('撤回共享','withdraw',false);
 }
 if(['safe','done','withdraw'].includes(step)){
 const end={safe:['已确认安全','家人已联系上王奶奶，未向社区共享信息。'],done:['已平安找到','家属在社区服务站接到了王奶奶。协助已结束，信息共享已停止。'],withdraw:['已撤回共享','社区协助已停止，当前还未确认安全。可以返回重新核实。']}[step];
 html='<h2 class="safe">'+end[0]+'</h2><p>'+end[1]+'</p><details><summary>本次记录</summary><ol>'+record.map(s=>'<li>'+s+'</li>').join('')+'</ol></details>'+action('保存模拟记录','save')+action(step==='withdraw'?'返回核实':'再体验一次',step==='withdraw'?'verify':'reset',false);
 }
 $('task').innerHTML=html;if(step==='alert'){$('radius').oninput=e=>{radius=+e.target.value;updateFence()};updateFence()}markers();
}
function reset(){pause();selected=null;checked=new Set();record=[];step='alert';radius=200;$('resources').setAttribute('aria-pressed','false');$('help').hidden=true;locate(6);draw()}
$('task').onclick=e=>{
 const btn=e.target.closest('button');if(!btn)return;const cmd=btn.dataset.do;
 if(cmd==='reset')return reset();
 if(cmd==='save'){
  const a=document.createElement('a');a.download='暖途智寻-模拟记录.txt';a.href=URL.createObjectURL(new Blob([['暖途智寻 · 虚构场景演练','围栏半径 '+radius+' 米','末次定位 15:43 东桥南侧',...record].join('\n')],{type:'text/plain;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);return;
 }
 pause();locate(6);
 if(cmd.startsWith('pick'))selected=Number(cmd.at(-1));
 else if(cmd==='inspect'){checked.add(selected);record.push(leads[selected].slice(2).join(' · '))}
 else {record.push(btn.textContent);step=cmd;if(step!=='search'){selected=null;checked.clear()}}
 draw();
};
$('again').onclick=reset;reset();
