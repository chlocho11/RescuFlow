// Read-only browser regression. Paste this arrow function into the browser
// evaluation tool/console and invoke it on a signed-in chat page. It returns
// colours and contrast only; message text, contacts and identifiers are not read.
() => {
 const luminance = color => {
  const rgb = color.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
  return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
 };
 const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 const bubbles=[...document.querySelectorAll('.rescue-message')].map(el=>{
  const bubble=getComputedStyle(el), paragraph=getComputedStyle(el.querySelector('p')), time=getComputedStyle(el.querySelector('time'));
  return {own:el.classList.contains('is-own'),paragraph:paragraph.color,bubble:bubble.color,background:bubble.backgroundColor,time:time.color,
   inheritsBubble:paragraph.color===bubble.color, textContrast:+contrast(paragraph.color,bubble.backgroundColor).toFixed(2),timeContrast:+contrast(time.color,bubble.backgroundColor).toFixed(2)};
 });
 return {pass:bubbles.length>0&&bubbles.every(x=>x.inheritsBubble&&x.textContrast>=4.5&&x.timeContrast>=4.5),
  samples:bubbles.length,hasSent:bubbles.some(x=>x.own),hasReceived:bubbles.some(x=>!x.own),
  styles:[...new Map(bubbles.map(x=>[x.own,x])).values()], horizontalOverflow:document.documentElement.scrollWidth>innerWidth};
}
