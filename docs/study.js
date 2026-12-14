 const b=demo();
 b.id='PriceLayout'+study;
 b.groups.forEach((g,i)=>g.items.forEach((p,j)=>p.id='sample'+i+j));
 state={boards:[b],current:b.id};
 document.body.dataset.study=study;
 render();
 if(!sample && location.hash!=='#list')detail(b.groups[0].items[0]);
