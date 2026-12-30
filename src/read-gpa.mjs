// Local-only OCR. Canvas pixels and OCR text never leave this browser.
// Only structured, reviewable fields leave the reader. Ignore unrelated ERP text.
export function readTranscript(text,footer=''){
 const summary=TermGPA.readText(text+'\n'+footer);
 const subjects=[],seen=new Set();
 let missing=0;
 const lines=text.split(/\r?\n/).map(line=>line.replace(/[|¦\t]+/g,' ').replace(/\s+/g,' ').trim());
 const start=/^(?:\d{1,2}[.)]?\s*)?([A-Z]{2,6})\s*[- ]?\s*(\d{3,5})\b/i;
 const marks=/^(?:(.*?)\s+)?(\d{1,2}(?:[.,]\d{1,2})?)\s+([A-Z](?:\s*\+)?|AB|NP)(?=\s|$)/i;
 const terms=new Set([...text.matchAll(/\b(?:Monsoon|Spring|Summer|Winter|Fall|Autumn)\s+20\d\d\b/ig)].map(m=>m[0].toLowerCase()));
 if(terms.size>1)return {name:'',gpa:null,credits:null,subjects:[],incomplete:true};
 for(let i=0;i<lines.length;i++){
  const m=start.exec(lines[i]);
  if(!m||/^(?:TERM|GPA|SGPA|CGPA|FALL|SPRING|SUMMER|WINTER|AUTUMN|PAGE)$/i.test(m[1]))continue;
  const code=(m[1]+m[2]).toUpperCase();
  let end=i,body=lines[i].slice(m[0].length).trim(), match=marks.exec(body);
  // Table cells sometimes wrap onto a second line before credits and grade.
  for(let j=1;j<=2&&!match&&lines[i+j];j++){
   const next=lines[i+j];
   if(start.test(next)||/\b(?:GPA|SGPA|CGPA|TERM|TOTAL)\b/i.test(next)||/@|https?:/i.test(next))break;
   end=i+j;body=(body+' '+next).trim();match=marks.exec(body)
  }
  if(!match){missing++;continue}
  const grade=TermGPA.grades.find(g=>g.toUpperCase()===match[3].replace(/\s/g,'').toUpperCase());
  let title=(match[1]||'').trim();
  // In a multiline ERP row the grade can precede the last line of the name.
  const tail=lines[end+1]||'',after=lines[end+2]||'';
  if(/^[\p{L}][\p{L} .,&'()\/:+-]{0,65}$/u.test(tail)&&
     !/\b(?:term|credits|grade|status|total|student|email|GPA|transcript|passed|failed)\b/i.test(tail)&&
     (start.test(after)||/^(?:S?GPA|CGPA)\b/i.test(after)))title=(title+' '+tail).trim();
  if(!grade||seen.has(code)||subjects.length>=80||title.length>140||/@|https?:/i.test(title)){missing++;continue}
  subjects.push({code,title,credits:Number(match[2].replace(',','.')),grade});
  seen.add(code)
 }
 const total=+subjects.reduce((sum,row)=>sum+row.credits,0).toFixed(2);
 return {...summary,credits:!missing&&total>0&&total<=200?total:null,subjects,incomplete:!!missing||!subjects.length}
}
export async function readImage(file,status){
 if(!file||!file.size||file.size>10*1024*1024||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Choose a PNG, JPG or WebP screenshot under 10 MB.');
 const bitmap=await createImageBitmap(file);
 const {width:w,height:h}=bitmap;
 let worker;
 try{
  if(w*h>20000000||w<100||h<25)throw Error('Crop the screenshot to the ERP result and try again.');
  const {default:T}=await import('./tesseract.esm.min.js');
  const root=location.origin+'/ocr';
  worker=await T.createWorker('eng',1,{workerPath:root+'/worker.min.js',corePath:root+'/tesseract-core-lstm.wasm.js',langPath:root,workerBlobURL:false,cacheMethod:'none',gzip:true,errorHandler:()=>{}});
  if(!status.isConnected)return;
  const scan=async(y,height,psm)=>{
   const canvas=document.createElement('canvas');
   const scale=Math.min(3,2450/w,2350/height);
   canvas.width=Math.round(w*scale);canvas.height=Math.round(height*scale);
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(bitmap,0,y,w,height,0,0,canvas.width,canvas.height);
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),a=pixels.data;
   for(let i=0;i<a.length;i+=4){
    const v=(a[i]*.3+a[i+1]*.6+a[i+2]*.1)>139?255:0;
    a[i]=a[i+1]=a[i+2]=v
   }
   ctx.putImageData(pixels,0,0);
   await worker.setParameters({tessedit_pageseg_mode:psm});
   const {data}=await worker.recognize(canvas);
   return data.text
  };
  status.textContent='Reading the term and GPA on this device…';
  const full=await scan(0,h,'6');
  let result=readTranscript(full);
  if(result.gpa==null&&status.isConnected&&h>w*.15){
   const y=Math.floor(h*.72);
   const footer=await scan(y,h-y,'11');
   result=readTranscript(full,footer)
  }
  return result
 }finally{bitmap.close();if(worker)await worker.terminate()}
}

