// Nail outlines are in the original photo coordinates. No hand is generated.
export const handTemplates={
 Hand:{id:'women-v1',image:'assets/templates/women.png',width:735,height:919,nails:[
  [[244,554],[265,539],[304,538],[349,543],[375,558],[382,581],[375,604],[357,617],[321,624],[279,621],[250,608],[239,583]],
  [[239,351],[251,341],[274,339],[290,351],[297,373],[292,419],[282,443],[268,453],[248,454],[235,444],[230,423],[232,383]],
  [[335,376],[350,367],[374,369],[393,380],[401,398],[394,430],[380,467],[368,480],[347,481],[329,471],[319,452],[321,428]],
  [[425,450],[441,439],[458,438],[473,446],[480,461],[474,484],[449,522],[431,539],[414,544],[399,537],[392,522],[398,499]],
  [[497,525],[515,510],[533,505],[546,511],[552,525],[543,545],[510,571],[492,578],[476,572],[466,559],[472,545]]
 ]},
 MasculineHand:{id:'men-v1',image:'assets/templates/men.png',width:901,height:1200,nails:[
  [[216,539],[239,527],[267,524],[286,532],[300,551],[305,579],[299,600],[280,612],[251,615],[230,607],[219,587]],
  [[353,378],[366,359],[387,352],[411,356],[426,371],[426,391],[415,415],[394,430],[373,429],[356,417],[349,396]],
  [[446,439],[461,420],[484,412],[504,417],[522,432],[527,452],[514,475],[492,492],[470,490],[451,477],[443,459]],
  [[516,563],[535,544],[552,537],[570,542],[585,555],[592,573],[583,589],[562,607],[543,613],[526,608],[512,592]],
  [[566,659],[582,651],[601,649],[615,655],[622,670],[620,686],[608,696],[584,699],[571,693],[563,679]]
 ]}
};
export const editShapes=['Oval','Square'];
export function templateFor(presentation){return handTemplates[presentation]||null;}
export function insidePolygon(x,y,points){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
// Interpolate traced boundaries rather than exposing straight polygon joins.
// The small outward correction covers the source polish rim; it is not a nail extension.
export function nailContour(points){
 const center=points.reduce((a,p)=>[a[0]+p[0]/points.length,a[1]+p[1]/points.length],[0,0]);
 const p=points.map(([x,y])=>{const d=Math.hypot(x-center[0],y-center[1]);return [x+1.4*(x-center[0])/d,y+1.4*(y-center[1])/d];}),out=[];
 for(let i=0;i<p.length;i++)for(let step=0;step<8;step++){
  const t=step/8,a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length],d=p[(i+2)%p.length];
  out.push([0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t)));
 }return out;
}
export function nailMask(template){const mask=new Uint8Array(template.width*template.height);for(const points of template.nails){const polygon=nailContour(points),xs=polygon.map(p=>p[0]),ys=polygon.map(p=>p[1]);for(let y=Math.max(0,Math.floor(Math.min(...ys)));y<Math.min(template.height,Math.ceil(Math.max(...ys)));y++)for(let x=Math.max(0,Math.floor(Math.min(...xs)));x<Math.min(template.width,Math.ceil(Math.max(...xs)));x++){let coverage=0;for(let sy=0;sy<4;sy++)for(let sx=0;sx<4;sx++)if(insidePolygon(x+(sx+.5)/4,y+(sy+.5)/4,polygon))coverage++;mask[y*template.width+x]=Math.max(mask[y*template.width+x],Math.round(255*coverage/16));}}return mask;}
export function compositeNails(base,edited,mask){if(base.length!==edited.length||base.length!==mask.length*4)throw new Error('Image dimensions do not match');const result=new Uint8ClampedArray(base);for(let i=0;i<mask.length;i++)if(mask[i]){const a=mask[i]/255;for(let c=0;c<4;c++)result[i*4+c]=Math.round(base[i*4+c]*(1-a)+edited[i*4+c]*a);}return result;}
export function unchangedOutsideNails(base,result,mask){if(base.length!==result.length||base.length!==mask.length*4)return false;for(let i=0;i<mask.length;i++)if(mask[i]===0)for(let c=0;c<4;c++)if(base[i*4+c]!==result[i*4+c])return false;return true;}
