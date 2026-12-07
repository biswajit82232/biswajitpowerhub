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

export function buildGoogleReviewsWidgetDocument(autoplay = '4') {
  const safeAutoplay = autoplay === '0' ? '0' : '4';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:transparent;font:16px system-ui,sans-serif;color:#f8faf7}body{min-height:100px}#rotf-root{width:100%;min-height:100px}</style></head><body><div id="rotf-root"></div><script>
    const root=document.getElementById('rotf-root');
    let sent=false;
    const signal=(type)=>{if(!sent){sent=true;parent.postMessage({source:'bph-reviews-widget',type},'*')}};
    const hasWidget=()=>Boolean(root.textContent.trim()||[...root.children].some((node)=>node.tagName!=='SCRIPT'));
    let observer=new MutationObserver(()=>{if(hasWidget())signal('ready')});
    observer.observe(root,{childList:true,subtree:true,characterData:true});
    const script=document.createElement('script');
    script.src='https://www.replyonthefly.com/widget/reviews.js'; script.async=true;
    script.setAttribute('data-place-id','${GOOGLE_REVIEWS_PLACE_ID}');
    script.setAttribute('data-layout','slider'); script.setAttribute('data-theme','dark');
    script.setAttribute('data-min-rating','4'); script.setAttribute('data-size','3');
    script.setAttribute('data-autoplay','${safeAutoplay}');
    script.onload=()=>setTimeout(()=>{if(hasWidget())signal('ready');else signal('empty')},2500);
    script.onerror=()=>signal('error'); root.appendChild(script);
    setTimeout(()=>signal('timeout'),10000);
  </script></body></html>`;
}
