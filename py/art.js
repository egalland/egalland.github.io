const art=i=>'<span class="art a'+i+'" aria-hidden="true"></span>';
const wave=(size=22)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3.1" aria-hidden="true"><path d="M3 13v6M9 8v16M15 3v26M21 11v10M27 6v20"/></svg>';
const flower=(s=24)=>'<svg aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="-16 -16 32 32" fill="currentColor">'+[0,72,144,216,288].map(a=>'<path transform="rotate('+a+')" d="M0-2Q-8-7-4-14L-1-15 0-12 2-15 5-13Q7-6 0-2Z"/>').join('')+'<circle r="1.5"/></svg>';
const chapterNames=['Le souffle de l’eau','La floraison des glycines','Le train de braise','Le temple de la foudre','Le masque du renard','La lune écarlate'];
const scene=(idx,head,story)=>'<div class="pageTitle">'+art(idx)+'<div><h1>'+head+'</h1><p>'+story+'</p></div></div>';

// Warm sparks above the fire, a few cold droplets over the wave.
// Positions, travel and negative delays keep the field stable on navigation.
const embers='<span class="embers" aria-hidden="true">'+[
 [29,90,17,-54,5.3,-1.7],[33,88,32,-78,5.8,-3.3],[39,78,-12,-55,4.7,-2.8],
 [42,75,25,-83,5.1,-.8],[48,86,-23,-73,5.6,-4.6],[52,92,42,-55,4.9,-1.9],
 [56,88,-22,-73,5.9,-.4],[61,86,33,-88,5.4,-3.2],[70,96,44,-75,4.9,-.9],
 [80,87,31,-72,6.3,-1.4],[83,75,41,-62,5.1,-3.5],[91,68,-19,-89,5.7,-1.1],
 [90,87,25,-71,5.4,-2.3],[95,52,-21,-73,6.2,-4.8],[88,30,27,-54,5.4,-1.5]
].map(([x,y,dx,dy,d,t])=>'<i style="left:'+x+'%;top:'+y+'%;--dx:'+dx+'px;--dy:'+dy+'px;animation-duration:'+d+'s;animation-delay:'+t+'s"></i>').join('')+'</span>';
function verdictMark(ok){
 const pen=ok?'<path class="stroke" pathLength="1" d="M10 19l5.5 5.5L29 10"/>':'<path class="stroke" pathLength="1" d="M12.5 12.5l11 11M23.5 12.5l-11 11"/>';
 return '<span class="seal" aria-hidden="true"><svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path class="arc" pathLength="1" d="M31.8 15.6A14.3 14.3 0 1 1 25.7 6.1"/>'+pen+'</svg>'+
   (ok?[4,51,97,145,192,238,285,331].map(deg=>'<i style="--angle:'+deg+'deg"></i>').join(''):'')+'</span>';
}
function responseCard(ok,title,explanation){
 return '<section class="feedback '+(ok?'win':'try')+'"><strong>'+verdictMark(ok)+title+'</strong> <p>'+rich(explanation)+'</p></section>';
}
