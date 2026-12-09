export const GOOGLE_REVIEWS_PLACE_ID = 'ChIJP_miqYx9-TkR9z1fb-iGyxI';
export const GOOGLE_REVIEWS_ATTRIBUTION = 'https://www.replyonthefly.com/tools/google-reviews-widget?utm_source=embed-seed&utm_medium=referral&utm_campaign=reviews-widget-badge';

export const SELECTED_GOOGLE_REVIEWS = [
  {
    name: 'sanjoy roy chowdhury',
    date: '2026-09-25',
    text: 'First time visiting this electric scooter dealer for a scooter purchase. The staff explained the options clearly and helped me choose the right one. Good value for the quality.',
  },
  {
    name: 'KRISHNENDU MANDAL',
    date: '2026-08-12',
    text: 'Came in for a scooter test ride and electric scooter purchase at this electric scooter dealer. The battery replacement and installation were handled well, and the scooter service was quick. I’m happy with the support and will be back.',
  },
  { name: 'Ramkrishna Biswas', date: '2026-08-12', text: 'Very good' },
  {
    name: 'sariful auto mobiles',
    date: '2026-08-12',
    text: 'Solid electric scooter dealer. I came in for service and maintenance, and the work was done properly. The staff was helpful and the scooter was ready on time. I’ll be back when needed.',
  },
  {
    name: 'SUMAN DAS',
    date: '2026-08-12',
    text: 'Solid electric scooter dealer in Berhampore. I purchased an electric scooter here and found the staff helpful and the process smooth. The scooter was explained clearly and everything went well.',
  },
];

export function buildGoogleReviewsWidgetDocument() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:transparent;font:16px system-ui,sans-serif;color:#173449}body{min-height:100px}#rotf-root{display:flow-root;width:100%;min-height:100px}</style></head><body><div id="rotf-root"></div><script>
    const root=document.getElementById('rotf-root');
    let lastHeight=0;
    const signal=(type,height)=>parent.postMessage({source:'bph-reviews-widget',type,height},'*');
    const prepareAndMeasure=()=>{
      const container=[...root.children].find((node)=>node.tagName!=='SCRIPT');
      const widget=container?.shadowRoot||container;
      if(!widget?.querySelector('.rotf-rw-text'))return;
      if(!widget.querySelector('[data-bph-review-flow]')){
        const css=document.createElement('style'); css.setAttribute('data-bph-review-flow','');
        css.textContent='.rotf-rw-list .rotf-rw-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5em;overflow:visible;max-height:none}.rotf-rw-list .rotf-rw-card{min-width:0;padding:.6em}.rotf-rw-list .rotf-rw-text:not(.rotf-rw-text-open){-webkit-line-clamp:4;overflow-wrap:anywhere}.rotf-rw-list .rotf-rw-text-open{overflow-wrap:anywhere}@media(max-width:640px){.rotf-rw-list .rotf-rw-cards{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:47%;overflow-x:auto;overscroll-behavior-inline:contain;scroll-snap-type:x proximity;scrollbar-width:none}.rotf-rw-list .rotf-rw-cards::-webkit-scrollbar{display:none}.rotf-rw-list .rotf-rw-card{scroll-snap-align:start}}';
        widget.appendChild(css);
      }
      const cards=widget.querySelector('.rotf-rw-cards');
      if(cards && !cards.hasAttribute('tabindex')){
        cards.tabIndex=0; cards.setAttribute('role','region'); cards.setAttribute('aria-label','Selected Google reviews');
      }
      const available=document.documentElement.clientWidth;
      const height=Math.ceil(Math.max(root.getBoundingClientRect().height,root.scrollHeight))+2;
      if(root.scrollWidth>available+1||height>4000){signal('unfit');return}
      if(height>=64&&height!==lastHeight){lastHeight=height;signal('ready',height)}
    };
    const observer=new MutationObserver(prepareAndMeasure);
    observer.observe(root,{childList:true,subtree:true,characterData:true});
    if(typeof ResizeObserver!=='undefined')new ResizeObserver(prepareAndMeasure).observe(root);
    window.addEventListener('resize',prepareAndMeasure);
    const script=document.createElement('script');
    script.src='https://www.replyonthefly.com/widget/reviews.js'; script.async=true;
    script.setAttribute('data-place-id','${GOOGLE_REVIEWS_PLACE_ID}'); script.setAttribute('data-theme','light');
    script.setAttribute('data-layout','list'); script.setAttribute('data-min-rating','4');
    script.setAttribute('data-size','3'); script.setAttribute('data-autoplay','0');
    script.setAttribute('data-summary','none'); script.setAttribute('data-quotes','false');
    script.onload=()=>setTimeout(prepareAndMeasure,2500);
    script.onerror=()=>signal('error'); root.appendChild(script);
    setTimeout(()=>{if(!lastHeight)signal('timeout')},10000);
  </script></body></html>`;
}
