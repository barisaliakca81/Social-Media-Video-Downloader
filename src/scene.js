// Draw a low-resolution sunset, keeping the stepped contours of pixel art.
const canvas = document.querySelector('#land');
const ctx = canvas.getContext('2d');
let seed = 107;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function rect(x,y,w,h,color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
}
const sky = ['#9b83bc','#b593c4','#cda1c4','#e3a7ba','#f0b3ab','#ffc49d','#ffd2a4'];
sky.forEach((c,i)=>rect(0,i*11,240,12,c));
for(let i=0;i<75;i++) {
  const y=Math.floor(random()*60);
  rect(random()*240,y,2+random()*23,1,sky[Math.min(6,Math.floor(y/11)+1)]);
}
for(let y=-17;y<=17;y++){
  const width=Math.round(Math.sqrt(17*17-y*y));
  rect(147-width,44+y,width*2,1,y<4?'#fff3b9':'#ffe3a5');
}
for(const [x,y,w] of [[22,22,27],[48,25,12],[111,12,20],[163,32,23],[192,20,33]]) {
  rect(x+4,y-1,w*.4,2,'#eac3d0');rect(x,y,w,2,'#f5d3cf');rect(x-4,y+2,w*1.5,1,'#f2c2c8');
}
function ridge(points, color) {
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1], [c,d]=points[i];
    for(let x=a;x<c;x++) {
      const y=Math.round(b+(d-b)*(x-a)/(c-a)+random()*1.5);
      rect(x,y,1,123-y,color);
    }
  }
}
ridge([[0,54],[21,37],[34,45],[50,32],[83,59],[108,48],[124,58],[144,52],[167,62],[190,45],[201,48],[221,32],[240,46]],'#a48ab4');
ridge([[0,48],[12,44],[37,59],[58,47],[91,65],[119,62],[147,69],[172,64],[195,48],[213,55],[240,37]],'#867ca0');
ridge([[0,50],[28,56],[46,62],[67,68],[87,65],[115,73],[140,70],[166,68],[193,58],[212,59],[240,46]],'#5b7281');
rect(0,74,240,50,'#91a5ad');
for(let i=0;i<450;i++){
  const y=75+random()*47,x=random()*240;
  let c=random()>.5?'#b6b1b3':'#758f9e';
  if(Math.abs(x-146)<(y-74)*.7+7 && random()>.2) c=random()>.5?'#f6d0a6':'#d9b7ac';
  rect(x,y,1+random()*9,1,c);
}
function pine(x,y,h,col){
  rect(x,y-h,1,h,col);
  for(let j=2;j<h-2;j++){
    const w=Math.max(1,Math.floor((j/h)*h*.25)-(Math.floor(j%5)/2|0));
    rect(x-w,y-h+j,w*2+1,1,col);
  }
}
for(let x=0;x<240;x+=3){
  let edge=Math.max(0,1-x/87,(x-162)/78);
  if(!edge)continue;
  const y=74+edge*2;
  pine(x,y,3+edge*(6+random()*11),'#476578');
}
for(let x=0;x<99;x++){
  const top=71+x*.11+Math.sin(x*.18)*.9;
  const shore=89-x*.073;
  rect(x,top,1,Math.max(1,shore-top),'#3a5868');
}
for(let y=83;y<123;y++)rect(0,y,Math.max(0,68-(y-83)*2.9),1,'#344d5c');
for(let y=79;y<123;y++)rect(240-Math.max(0,61-(y-79)*1.9),y,61,1,'#375763');
for(const [x,y,h] of [[4,82,44],[17,82,34],[28,81,21],[38,81,17],[56,81,11],[235,82,36],[225,80,26],[214,80,18],[201,80,13]])pine(x,y,h,'#314b5b');
for(let i=0;i<48;i++){const x=random()*110;rect(x,111+Math.sin(x*.11)*2+random()*11,1+random()*4,1,'#455e66');}
for(const [x,y,h] of [[-1,124,51],[8,125,33],[25,127,22],[237,125,36],[230,125,23]])pine(x,y,h,'#283a4f');
for(const [x,y] of [[93,25],[100,22],[191,35]]){rect(x-2,y-1,2,1,'#665875');rect(x,y,1,1,'#665875');rect(x+1,y-1,2,1,'#665875');}

