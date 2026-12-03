'use strict';
const BookingLogic = (() => {
 const devices = ['丹真·霍爾森(EC4015-Edge)','EC4015-Mapping','陳瑩綺(封裝Array, solar)','朴昌淑(GC、mapping可同時使用)','Andrew(中光學桌)','菜々子(陀螺轉台)'];
 const col = n => { let s=''; for(n++;n;n=Math.floor((n-1)/26)) s=String.fromCharCode(65+(n-1)%26)+s; return s; };
 const quote = s => "'"+s.replaceAll("'","''")+"'";
 const iso = v => { if(typeof v==='number' && Number.isInteger(v) && v>=20000 && v<80000) return new Date(Date.UTC(1899,11,30)+v*86400000).toISOString().slice(0,10); const m=String(v??'').trim().match(/^(\d{4})[年/.-](\d{1,2})[月/.-](\d{1,2})日?$/); if(!m)return null; const s=`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`; const d=new Date(s+'T00:00:00Z'); return Number.isNaN(+d)||d.toISOString().slice(0,10)!==s?null:s; };
 const mins = s => { const m=s.match(/^(\d{1,2}):([0-5]\d)$/); if(!m||+m[1]>23)throw Error('不支援時間：'+s); return +m[1]*60 + +m[2]; };
 const label = n => `${n>=1440?'翌日 ':''}${String(Math.floor(n%1440/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
 const value = c => c?.effectiveValue?.numberValue ?? c?.effectiveValue?.stringValue ?? c?.userEnteredValue?.numberValue ?? c?.userEnteredValue?.stringValue;
 const occupied = c => Boolean(c && (Object.keys(c.userEnteredValue||{}).length || Object.keys(c.effectiveValue||{}).length || c.note));
 function parse(sheet){
  const title=sheet.properties.title, id=sheet.properties.sheetId;
  if(!devices.includes(title))throw Error('不支援的設備分頁：'+title);
  if(sheet.data?.length!==1)throw Error(title+'：無法確認表格範圍');
  const g=sheet.data[0]; if((g.startRow||0)!==0||(g.startColumn||0)!==0)throw Error(title+'：表格未從 A1 開始');
  const cell=(r,c)=>g.rowData?.[r]?.values?.[c];
  const dates=[]; let seen=new Set();
  for(let c=1;c<(g.rowData?.[0]?.values?.length||0);c++){
   const v=value(cell(0,c)); if(v===undefined||v==='')continue;
   const date=iso(v); if(!date||seen.has(date))throw Error(title+'：第1列存在無效或重複日期 '+col(c));
   if(dates.length&&date<=dates.at(-1).date)throw Error(title+'：日期順序異常');
   seen.add(date);dates.push({date,c});
  }
  // 日期可暫時為空；執行時才判斷目標日期是否存在。
  const slots=[], count=title===devices[5]?6:20;
  let prev=null;
  for(let r=2;r<2+count;r++){
   const raw=String(value(cell(r,0))??'').trim(), m=raw.match(/^(\d{1,2}:\d{2})\s*[-–—~～至]\s*(\d{1,2}:\d{2})$/);
   if(!m)throw Error(title+'：A'+(r+1)+' 時段格式不符範本');
   let a=mins(m[1]),b=mins(m[2]); if(prev!==null){while(a<prev)a+=1440;if(a!==prev)throw Error(title+'：時段不連續');}
   while(b<=a)b+=1440; if(b-a>1440)throw Error('時段異常');
   slots.push({r,a,b,raw});prev=b;
  }
  if(slots.at(-1).b-slots[0].a!==1440)throw Error(title+'：時段未構成24小時預約日');
  for(const d of dates)for(const s of slots)if((sheet.merges||[]).some(m=>s.r>=(m.startRowIndex||0)&&s.r<m.endRowIndex&&d.c>=(m.startColumnIndex||0)&&d.c<m.endColumnIndex))throw Error(title+'：存在合併預約格，停止');
  return {title,id,dates,slots,cell};
 }
 function plan(items,models){const results=[], used=new Set();for(const item of items){const model=models.get(item.title),content=item.content.trim();if(!model||!content)throw Error('請填妥設備及內容');const d=model.dates.find(x=>x.date===item.date);if(!d)throw Error(item.title+'：日期已不存在，請重新整理');const start=model.slots.findIndex(s=>s.a===item.start),end=model.slots.findIndex(s=>s.b===item.end);if(start<0||end<start)throw Error(item.title+'：起訖時間已變更或無效');for(const s of model.slots.slice(start,end+1)){const range=quote(item.title)+'!'+col(d.c)+(s.r+1),key=model.id+':'+s.r+':'+d.c; if(used.has(key))throw Error('預約項目重複：'+range);used.add(key);results.push({range,content,title:item.title,sheetId:model.id,r:s.r,c:d.c,date:d.date,time:s.raw,status:occupied(model.cell(s.r,d.c))?'occupied':'ready'});}}return results;}
 function availableItems(items,models){const active=[],missing=[];for(const item of items){const m=models.get(item.title);if(!m)throw Error('找不到設備：'+item.title);if(!iso(item.date)||!item.content.trim())throw Error('請填妥日期及預約內容');(m.dates.some(d=>d.date===item.date)?active:missing).push(item);}return {active,missing};}
 return {devices,col,quote,iso,label,parse,plan,availableItems};
})();
if(typeof module!=='undefined')module.exports=BookingLogic;
