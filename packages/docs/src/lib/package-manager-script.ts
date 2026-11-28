/** `localStorage` key prefix for the reader's package manager, one key per registry id. */
export const PM_PREFIX = "wrksz-docs:package-manager:";

/**
 * Runs before the page paints. Static pages render the default package manager, so for every
 * saved choice this adds CSS that shows the saved option instead, until the component marks
 * itself `data-pm-ready` after hydration. Elements opt in with `data-pm-registry` on the
 * container and `data-pm` plus one of `data-pm-panel`, `data-pm-text` or `data-pm-tab` on
 * each option.
 */
export const packageManagerScript = `(function(){try{var p=${JSON.stringify(PM_PREFIX)},c="";for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(!k||k.indexOf(p)!==0)continue;var r=CSS.escape(k.slice(p.length)),m=CSS.escape(localStorage.getItem(k)||""),s='[data-pm-registry="'+r+'"]:not([data-pm-ready]) ',o='[data-pm="'+m+'"]',n=':not('+o+')';c+=s+'[data-pm-panel]'+n+'{display:none!important}'+s+'[data-pm-panel]'+o+'{display:block!important}'+s+'[data-pm-text]'+n+'{visibility:hidden!important}'+s+'[data-pm-text]'+o+'{visibility:visible!important}'+s+'[data-pm-tab]'+n+'{color:var(--color-fd-muted-foreground)!important}'+s+'[data-pm-tab]'+n+'::after{opacity:0!important}'+s+'[data-pm-tab]'+o+'{color:var(--color-fd-foreground)!important}'+s+'[data-pm-tab]'+o+'::after{opacity:1!important}'}if(c){var e=document.createElement("style");e.textContent=c;document.head.appendChild(e)}}catch(e){}})()`;
