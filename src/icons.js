const Art = (()=>{
  const p=d=>'<path d="'+d+'"/>';
  const circ=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const square=(x,y,w,h=w,r=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const line=(d,dash)=>`<path d="${d}" stroke-dasharray="${dash}"/>`;
  const dots=[5,12,19].map(x=>circ(x,12,1)).join('');
  const paths={
    left:p("M15.5 4 7.5 12l8 8"),right:p("m9 5 7 7-7 7"),down:p("m5 9 7 7 7-7"),up:p("m5 15 7-7 7 7"),
    arrowRight:p("M3 12h17m-7-7 7 7-7 7"),back:p("M20 12H4m7 7-7-7 7-7"),
    home:p("M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2z"),
    puzzle:square(3,3,18,18,3)+p('M9 3v18M15 3v18M3 9h18M3 15h18'),
    grid:square(3,3,7,7,.6)+square(14,3,7,7,.6)+square(3,14,7,7,.6)+square(14,14,7,7,.6),
    keypad:[5,12,19].map(x=>[5,12,19].map(y=>square(x-1.6,y-1.6,3.2,3.2,.6)).join('')).join(''),
    pen:p('m15 5 4 4m-16 9 1-4L16.6 1.8a1.6 1.6 0 0 1 2.2 0l2.4 2.4a1.6 1.6 0 0 1 0 2.2L8.1 19l-5 .8zM4 21.8c4 1.2 7-4 9-2s3 4 6 1.5l2.5-2'),
    draw:p("M13 5.5 18.5 11M3.5 20.5l5.5-1L21 7.4a1.8 1.8 0 0 0 0-2.5L18.9 3a2 2 0 0 0-2.9 0L4 15.1z"),
    pencil:p('M15 4.5 19.5 9M4 15 16.3 2.7a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L9 20l-6 1zM4 15l5 5'),
    notebook:square(5,3,15,18,2)+p("M3 7h4M3 12h4M3 17h4M10 8h6M10 12h5"),
    hash:p("M8 3v18M16 3v18M3 8h18M3 16h18"),
    undo:p('M9 3 3 8.5 9 14V10c6 0 10.5 2.1 10.5 7 0 2-1.2 3.7-2.2 4.2 2.5-.8 4.2-3.4 4.2-6.2C21.5 9 16 6.5 9 6.5z'),
    redo:p("M15 5l6 5-6 5m6-5H10a6 6 0 0 0-6 6v3"),
    return:p("m8 3-6 6 6 6M2 9h12a6 6 0 0 1 0 12H9"),
    eraser:p("M12 20H7l-5-5L14 3a2 2 0 0 1 2.8 0l4.1 4.2a2 2 0 0 1 0 2.8zM7 10l7 7M11 20h11"),
    chain:p("M10 13.8a5 5 0 0 1 0-7l3-3a5 5 0 0 1 7 7l-2.3 2.4M14 10.2a5 5 0 0 1 0 7l-3 3a5 5 0 0 1-7-7l2.3-2.4"),
    broom:p('M10 10V4a2 2 0 0 1 4 0v6h4.5l.5 4.5 2 6.5H3l2-6.5.5-4.5zM5 14.5h14M9 17l-1 4m5-4v4'),
    trash:p("M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7"),
    pause:circ(12,12,9.4)+p("M10 8.5v7M14 8.5v7"),
    play:p("M7 4v16l13-8z"),clock:circ(12,12,9)+p("M12 7v5l3.5 2.5"),
    stats:p("M4 20V10m8 10V4m8 16v-7"),bars:p('M3 20v-4m6 4v-9m6 9V7m6 13V3'),
    calendar:square(3,5,18,16,3)+p("M7 3v4m10-4v4M3 10h18M7.5 15l3 3 5-5"),
    flag:p("M5 22V4c5-4 9 4 15 0v10c-6 4-10-4-15 0"),
    trophy:p('M6 3h12v6a6 6 0 0 1-12 0zM6 5H2v2a5 5 0 0 0 5 5m11-7h4v2a5 5 0 0 1-5 5m-5 3v6M7 21h10'),
    medal:circ(12,9,6)+p("m8 14-3 8 7-3 7 3-3-8M12 6v5"),
    book:p("M12 6C9 3 5 4 2 4v15c3 0 7-1 10 2 3-3 7-2 10-2V4c-3 0-7-1-10 2v15"),
    palette:p('M12 2a10 10 0 1 0 0 20h1.2a2.2 2.2 0 0 0 1.4-3.9 2.2 2.2 0 0 1 1.5-3.9H18a4 4 0 0 0 4-4C22 5.7 17 2 12 2Z')+
      [[6.7,12.5],[8.5,7.8],[13.5,6.8],[17.8,9.5]].map(([x,y])=>circ(x,y,.75)).join(''),
    gear:p('M9.6 2h4.8l.7 2.6 1.8 1.1 2.6-.6 2.3 4.1-1.9 1.9v2.1l1.9 1.8-2.3 4.1-2.6-.6-1.8 1-.7 2.5H9.6l-.7-2.5-1.8-1-2.6.6L2.2 15l1.9-1.8v-2.1L2.2 9.2l2.3-4.1 2.6.6 1.8-1.1z')+circ(12,12,3.3),
    quick:p("M14 2 4 14h7l-1 8 10-12h-7z"),
    wand:p("M3 18 15 6l3 3L6 21zm9-9 3 3M5 3v5M2.5 5.5h5M19 14v6m-3-3h6M19 2v3m-1.5-1.5h3"),
    bulb:p("M9 17c0-3-4-3.4-4-8a7 7 0 1 1 14 0c0 4.6-4 5-4 8zm1 4h4M10 10l2 2 2-2m-2 2v5"),
    plus:p("M12 5v14M5 12h14"),minus:p("M5 12h14"),more:dots,close:p('M6 6l12 12M18 6 6 18'),
    star:p('m12 2 3 6.3 7 1-5.1 4.9 1.2 7L12 18l-6.1 3.2 1.2-7L2 9.3l7-1z'),
    bookmark:p('M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4z'),
    share:p("M12 15V2m-5 5 5-5 5 5M5 11H3v9a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-9h-2"),
    download:p("M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5"),
    copy:square(8,8,13,13,2)+p("M15 5V3H3v12h2"),
    history:p("M3 5v5h5M3 10a9 9 0 1 1 1 7M12 7v5l4 2"),
    reset:p("M3 3v6h6M3 9a9 9 0 1 1 0 6"),
    upload:p("M12 15V3m-5 5 5-5 5 5M4 16v5h16v-5"),
    camera:p("M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z")+circ(12,13,4),
    circle:circ(12,12,8.3),square:square(4,4,16,16,1),free:p('M20 3C9 3 6 10 13 12s1 9-10 9'),
    line:p('M3 21 21 3'),dash:line("M3 21 21 3","3 3"),
    arrow:p('M3 21 19 5')+'<path d="m21 3-8 2 6 6z" fill="currentColor" stroke-width="1"/>',
    dashed:line("M3 21 19 5","3 3")+'<path d="m21 3-8 2 6 6z" fill="currentColor" stroke-width="1"/>',
    target:circ(12,12,8)+circ(12,12,2.4),
    snap:p('M8 3H4a1 1 0 0 0-1 1v4M16 3h4a1 1 0 0 1 1 1v4M8 21H4a1 1 0 0 1-1-1v-4m13 5h4a1 1 0 0 0 1-1v-4')+circ(12,12,4),
    check:p("m4 12 5 5L20 6"),filter:p("M3 6h18M6 12h12m-9 6h6"),
    search:circ(10.5,10.5,7)+p("m16 16 5 5"),
    pair:square(3,4,8,13,2)+square(13,7,8,13,2),pairFind:square(3,4,8,14,2)+square(13,6,8,14,2),
    help:circ(12,12,9.5)+p("M9 9a3 3 0 0 1 6 0c0 2.5-3 2.3-3 5M12 17h.01"),
    info:circ(12,12,9.5)+p('M12 11v6m0-10h.01'),
    keyboard:square(2,5,20,14,2)+p('M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8'),
    switch:p("m3 8 5-5M3 8h18M21 16H3m18 0-5 5"),lock:square(5,10,14,11,2)+p('M8 10V7a4 4 0 0 1 8 0v3m-4 4v3'),
    eye:p('M2 12c6-10 14-10 20 0-6 10-14 10-20 0Z')+circ(12,12,3),
    noteAuto:square(3,3,18,18,3)+p("M8 7v10M16 7v10M6 12h12"),
    library:p("M4 4v16M9 4v16M14 4l5 16"),mark:p('m3 16 12-12 5 5L8 21H3zM6 13l5 5m2 3h8'),
    six:square(3,5,18,14,1.5)+p('M3 12h18M9 5v14m6-14v14'),
    menu:p("M4 6h16M4 12h16M4 18h16"),
    sun:circ(12,12,4)+p("M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5")
  };
  function icon(i,size=22,weight=1.8){
    return `<svg viewBox="0 0 24 24" class="icon i-${i}" aria-hidden="true" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${paths[i]||''}</svg>`;
  }
  const logo=`<svg class="brand-mark" width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="var(--blue)"/><g fill="#fff"><rect x="6.5" y="6.5" width="6" height="6" rx="1.3"/><rect x="15" y="6.5" width="6" height="6" rx="1.3" opacity=".55"/><rect x="23.5" y="6.5" width="6" height="6" rx="1.3"/><rect x="6.5" y="15" width="6" height="6" rx="1.3" opacity=".55"/><rect x="15" y="15" width="6" height="6" rx="1.3"/><rect x="23.5" y="15" width="6" height="6" rx="1.3" opacity=".55"/><rect x="6.5" y="23.5" width="6" height="6" rx="1.3"/><rect x="15" y="23.5" width="6" height="6" rx="1.3" opacity=".55"/><rect x="23.5" y="23.5" width="6" height="6" rx="1.3"/></g></svg>`;
  return {icon,logo};
})();
