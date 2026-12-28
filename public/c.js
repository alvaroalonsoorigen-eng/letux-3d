/* Contador de visitas anónimo: solo suma totales. Sin cookies, sin guardar nada en el dispositivo y sin identificar a nadie. */
(function(){
var l=location,m=l.pathname.match(/^\/([a-z-]+)-3d\//);
if(l.hostname!=='alvaroalonsoorigen-eng.github.io'||!m||navigator.webdriver||/bot|crawl|spider|slurp|google-|inspection|lighthouse|headless|preview/i.test(navigator.userAgent))return;
var p=m[1],r=(document.referrer||'').toLowerCase(),ua=navigator.userAgent,h='';
try{h=r?new URL(r).hostname:''}catch(e){}
function s(k){try{fetch('https://abacus.jasoncameron.dev/hit/pueblos3d-15551faa44/'+p+'_'+k,{credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(function(){})}catch(e){}}
if(/que-ver-en/.test(l.pathname)){s('guia');return}
var d=new Date(),z=function(n){return(n<10?'0':'')+n};
s('total');s('d'+d.getFullYear()+z(d.getMonth()+1)+z(d.getDate()));
s('o-'+(/linkedin|lnkd\.in/.test(r)||/LinkedInApp/i.test(ua)?'linkedin':/(^|\.)google\./.test(h)?'google':h===l.hostname?'interno':/whatsapp|wa\.me/.test(r)?'whatsapp':h?'otras':'directo'));
s('m-'+(/Mobi|Android|iPhone|iPad/i.test(ua)?'movil':'ordenador'));
var t=0,i=setInterval(function(){if(document.visibilityState!=='visible')return;t+=5;if(t===30)s('t30');if(t===120){s('t120');clearInterval(i)}},5000);
})();
