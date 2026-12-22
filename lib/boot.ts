import { DEFAULT_THEME, THEME_IDS, THEME_KEY } from './themes';

/**
 * Runs inline in <head>, before first paint, so nothing flashes or shifts:
 *  - html.js enables script-only styles.
 *  - html[data-theme]: a ?theme= link for this page view, else the visitor's
 *    saved choice, else Gallery. With no saved choice (a first visit) it adds
 *    html.discover, which opens the theme discovery screen; never for ?theme=
 *    links or crawlers.
 *  - html.motion when motion is allowed (not paused here, no reduced-motion),
 *    otherwise html[data-motion="off"].
 *  - html.fine for a mouse or trackpad (custom cursor); html.gl for desktops that
 *    get the live WebGL sculpture rather than its still image.
 *  - html[data-curtain]: the loading curtain (lib/curtain.ts), up from the first paint
 *    where a live scene has to load: once per session, and always for Dark, whose
 *    scene is the page. Never for crawlers.
 *  - html.seen skips the intro sequence on repeat views within a session.
 *  - Skips cross-document view transitions while motion is paused.
 * Plain ES5 in a string: it must not wait for, or depend on, any bundle.
 */
export const bootScript = `(function(){try{var d=document.documentElement;d.classList.add('js');
var ids=${JSON.stringify(THEME_IDS)},ok=function(v){return ids.indexOf(v)>-1},q=new URLSearchParams(location.search).get('theme'),s=localStorage.getItem('${THEME_KEY}'),t=ok(q)?q:ok(s)?s:'${DEFAULT_THEME}';d.dataset.theme=t;
var bot=/bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(navigator.userAgent);
if(!ok(q)&&!ok(s)&&!bot){d.classList.add('discover')}
var off=localStorage.getItem('motion')==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches;
if(off){d.dataset.motion='off'}else{d.classList.add('motion')}
var fine=matchMedia('(hover: hover) and (pointer: fine)').matches,c=navigator.connection;
if(fine){d.classList.add('fine')}
if(fine&&window.WebGL2RenderingContext&&!(c&&c.saveData)&&!((navigator.deviceMemory||8)<4)){d.classList.add('gl')}
if(location.pathname==='/'&&!bot&&d.classList.contains('gl')&&!d.classList.contains('discover')&&(t==='dark'||!sessionStorage.getItem('seen'))){d.dataset.curtain=t;d.dataset.curtainState='hold'}
if(sessionStorage.getItem('seen')){d.classList.add('seen')}else{sessionStorage.setItem('seen','1')}
var skip=function(e){if(e.viewTransition&&localStorage.getItem('motion')==='off')e.viewTransition.skipTransition()};addEventListener('pageswap',skip);addEventListener('pagereveal',skip)}catch(e){}})();`;
