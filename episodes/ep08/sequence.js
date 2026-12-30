'use strict';
// V7.4.2. The director switches playing roles. Scene previews never dispatch story actions.
const names08=['林序','阿野','陈默','周之之','程希','纪衡'],places08=['家中饭厅','职业赛道','游戏发布会','自己的房间','设计工作室','海边餐桌'];
const keepsakes=['洗净的碗','父亲的水瓶','署名作品页','空行李箱','剪开内衬的外套','空白日历'];
const voices=[
 [['接过哥哥夹的鱼','哥哥　还愣着干什么？凉了。'],['低头吃鱼','哥哥　毕业以后想去哪儿？　　　 林序　还没想好。'],['看盘里的鱼','哥哥　明天还吃鱼吗？'],['再看看碗里','林序　这是第几次了？'],['吃完最后一口，端起碗','林序　明天我想吃别的。'],['洗净碗，关上水龙头','林序　我会记得你。']],
 [['蹬离起跑器','发令枪响。'],['越线接水','父亲　你还跑吗？　　　 阿野　跑啊。'],['再次起跑','又是同一声枪响。'],['把水还给父亲','阿野　你刚才说过这句。　　　 父亲　哪句？'],['转身回答','阿野　跑。但不是为了证明给谁看。'],['拿起看台边的水瓶','看台空了。']],
 [['查看署名','陈默　让每个人都能找到出口。'],['接过话筒','陈默　我……　　　 掌声打断了他。'],['查看空白作者栏','主持人　你要感谢谁？'],['关掉大屏','陈默　我还没说完。'],['拿回话筒，等掌声停下','陈默　作者是我。'],['放稳话筒，取走作品页','台下没有立即鼓掌。']],
 [['回复手机','周之之　都可以。再看吧。我没事。'],['打开房门','母亲　你想先去哪家？　　　 父亲　或者都去。'],['看看两碗热汤','周之之　那我想不出来呢？'],['走到门边','周之之　我不想选你们给我的答案。'],['打开四只箱子，取出衣服','四只箱子都空着。'],['给两个家庭发消息，关掉手机','周之之　我这周不回去。下周也不一定。']],
 [['翻看外套内衬','母亲　这件很适合你。'],['剪开内衬','里面什么都没有。'],['重读纸条','完全符合你的期待。'],['再次剪开内衬','程希　自由不是没人管我。'],['在设计图上署名','程希　不是给谁满意。'],['卷起图纸，带上外套','程希。']],
 [['翻看旅行照片','朋友　明年去冰岛？　　　 纪衡　都行。'],['写下「空着」','墨迹消失。'],['再写一次','纪衡　我想空一天。'],['撕下一页','纪衡　我想看看空白后面是什么。'],['翻到空白页','手机接连亮起。'],['调成静音，带上空白页','纪衡　我知道你们在。']]
];
const signatureOrder=[3,1,4,5,2,0];
function opening08(){return {act:'arrival',who:0,phase:0,dayDone:[],nightDone:[],choices:Array(6).fill(null),returned:[],bookOpen:false,offered:false,marks:[],doors:Array(6).fill(false),passed:[],fresh:-1,line:'',invited:false,seventh:false,exited:0}}
function storyStep(old,command,actorID,trial={}){
 const s=JSON.parse(JSON.stringify(old)),i=s.who;
 if(actorID!==i)return null;
 s.fresh=-1;s.line='';s.lastThrough=-1;
 const nextDoor=()=>{
  const j=s.choices.findIndex((c,k)=>c==='leave'&&!s.doors[k]);
  if(j!==-1){s.act=j===0&&!s.covered?'sensor':'open';s.who=j;return}
  const l=s.choices.findIndex((c,k)=>c==='leave'&&!s.passed.includes(k));
  if(l!==-1){s.act=s.looked?'pass':'lookback';s.who=l;return}
  s.act='teacher';s.who=6;
 };
 // Keep the first classroom visit intact. No one brings a keepsake until the second visit.
 const nextGoodbye=()=>{
  const j=s.choices.findIndex((c,k)=>c==='leave'&&!s.returned.includes(k));
  if(j>=0){s.who=j;s.phase=4;s.act='life';return}
  s.act='assemble';s.who=0;s.line='周之之　您呢？　　 徐主任　我还没有决定。'
 };
 switch(s.act){
  case 'arrival':if(command!=='begin')return null;s.act='key';s.line='周之之　那它刚才是谁开的？';break;
  case 'key':if(command!=='use')return null;s.act='city';s.line='徐主任　这次没有人追你们。';break;
  case 'city':if(command!=='use')return null;s.act='gate';s.line='徐主任　过你们想要的生活。';break;
  case 'gate':
   if(command==='use'){s.act='life';s.phase=0}
   else if(Number.isInteger(command)&&command>=0&&command<6&&!s.dayDone.includes(command)){s.who=command;s.revealed=true}
   else return null;
   break;
  case 'life':
   if(command!=='use'||s.phase<0||s.phase>5)return null;
   s.line=voices[i][s.phase][1];s.phase++;
   if(!(s.phase%2))s.act='cut';break;
  case 'cut':
   if(command!=='next')return null;
   if(s.phase===2){
    s.dayDone.push(i);
    if(s.dayDone.length<6){s.who=names08.findIndex((_,k)=>!s.dayDone.includes(k));s.act='gate';s.phase=0}
    else {s.who=0;s.act='life';s.phase=2}
   }else if(s.phase===4){
    s.nightDone.push(i);
    if(s.nightDone.length<6){s.who=i+1;s.act='life';s.phase=2}
    else {s.act='choice';s.who=0;s.line='徐主任　你们会记得自己放弃过什么。'}
   }else if(s.phase===6){if(s.choices[i]!=='leave'||s.returned.includes(i))return null;s.returned.push(i);s.act='record';s.line=names08[i]+'　带回了'+keepsakes[i]+'。'}
   else return null;
   break;
  case 'choice':
   if(s.choices[i]||s.nightDone.length!==6||!['leave','stay'].includes(command))return null;
   s.choices[i]=command;
   if(!s.choices.every(Boolean)){s.who=s.choices.indexOf(null);s.line='徐主任　你们会记得自己放弃过什么。'}
   else nextGoodbye();
   break;
  case 'record':
   if(command!=='next'||!s.returned.includes(i))return null;
   nextGoodbye();break;
  case 'assemble':
   if(command!=='next'||i!==0||s.choices.some((c,k)=>!c||c==='leave'&&!s.returned.includes(k)))return null;
   s.act='unseal';break;
  case 'unseal':
   if(command!=='use'||i!==0||s.bookOpen)return null;
   s.bookOpen=true;s.act='invite';s.who=signatureOrder[0];s.line='林序把红笔递给周之之。';break;
  case 'invite':
   if(!s.bookOpen||!s.choices.every(Boolean)||signatureOrder[s.marks.length]!==i||!['sign','decline'].includes(command))return null;
   s.act='yieldPen';s.declined=command==='decline';
   if(s.declined)s.line='邀请未成立。';
   else{
    s.marks.push(true);s.invited=s.marks.length===6;
    s.line=s.invited?'林序最后落笔。':names08[i]+'在空白行旁留下了第 '+s.marks.length+' 个记号。'
   }
   break;
  case 'yieldPen':
   if(command!=='use')return null;
   if(s.declined)nextDoor();
   else if(s.invited){s.act='offer';s.who=2}
   else{s.who=signatureOrder[s.marks.length];s.act='invite'}
   break;
  case 'offer':
   if(i!==2||command!=='use'||!s.invited||s.offered)return null;
   s.offered=true;nextDoor();s.line='陈默　老师，还差一个人。　　 阿野　这次没人替你答。';break;
  case 'sensor':
   if(i!==0||command!=='use'||s.covered||s.choices[i]!=='leave')return null;
   s.covered=true;s.act='open';s.line='林序　我们已经选过了。　　 系统　选择未登记。　　 林序　那就别登记。';break;
  case 'open':
   if(command!=='use'||s.choices[i]!=='leave'||s.doors[i]||!s.choices.every(Boolean))return null;
   s.doors[i]=true;s.fresh=i;s.line=names08[i]+'　转动了门把。';nextDoor();
   if(s.act==='lookback')s.line='周之之　我们还会见到您吗？　　 徐主任　如果有人再点名。';
   break;
  case 'lookback':
   if(command!=='next'||s.choices.some((c,k)=>c==='leave'&&!s.doors[k]))return null;
   s.looked=true;nextDoor();break;
  case 'pass':
   if(command!=='use'||!s.doors[i]||s.passed.includes(i)||s.choices[i]!=='leave')return null;
   s.lastThrough=i;s.passed.push(i);s.exited=s.passed.length;nextDoor();break;
  case 'teacher':
   if(command==='wait'||(command==='decline'&&s.invited)){
    s.refused=command==='decline';s.act='closing';s.line=s.invited?(command==='wait'?'徐主任　我想再看一会儿。':'徐主任拒绝了邀请。'):'第七行仍然空着。'
   }else if(command==='answer'&&s.invited&&s.marks.length===6&&s.marks.every(Boolean)){
    s.seventh=true;s.exited=s.passed.length;s.act=s.exited===6?'withdraw':'closing';s.line='徐主任　到。'+(s.exited===6?'':'　七人尚未全部离场，观察不启动。')
   }else return null;
   break;
  case 'withdraw':
   if(command!=='use'||s.exited!==6||!s.seventh)return null;
   s.exited=7;s.act='observation';s.takeTools=trial.takeTools!==false;break;
  case 'observation':
   if(command!=='elapsed'||s.exited!==7||!s.seventh||!Number.isFinite(trial.seconds)||trial.seconds<180)return null;
   s.act='closing';s.observed=s.takeTools?'received':'untouched';
   s.line=(s.takeTools?'居民接过了灯和工具。':'灯和工具仍留在原处。')+'观察结束，比赛成绩保持不变。';break;
  case 'closing':
   if(command!=='next')return null;
   s.act=s.passed.length===6?'campus':'end';if(s.act==='campus')s.who=0;s.line=s.act==='campus'?'阿野　晚上吃什么？':'每个人都作出了自己的选择。';break;
  case 'campus':if(command!=='use'||i!==0||s.passed.length!==6)return null;s.act='end';s.line='《人间乐园》　第一季终';break;
  default:return null
 }
 return s
}
