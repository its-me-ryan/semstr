// Local-only OCR. Canvas pixels and OCR text never leave this browser.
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
  let result=TermGPA.readText(full);
  if(result.gpa==null&&status.isConnected&&h>w*.15){
   const y=Math.floor(h*.72);
   const footer=await scan(y,h-y,'11');
   result=TermGPA.readText(full+'\n'+footer)
  }
  return result
 }finally{bitmap.close();if(worker)await worker.terminate()}
}

