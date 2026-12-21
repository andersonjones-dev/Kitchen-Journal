/* Bottom tab bar: the MagicTabBar bubble. One instance lives for the whole session;
   draw() rebuilds the screen, so each draw hands the same element back to its slot. */
let TABBAR=null,TBEL=null;
function mountTabs(){
 const slot=$('#mtb-slot');if(!slot)return;
 if(!TBEL){TBEL=document.createElement('div');TBEL.className='mtb-host'}
 slot.appendChild(TBEL);
 if(!TABBAR){
  const it=(id,icon,label)=>({id,label,icon:ICONS[icon]});
  TABBAR=new MagicTabBar(TBEL,{showLabels:true,bubbleSize:50,notchDepth:30,active:U.tab,
   items:[it('home','home','Home'),it('recipes','book','Recipes'),{id:'add',label:'Add recipe',icon:ICONS.plus,action:true},it('plan','cal','Plan'),it('books','shelf','Cookbooks')],
   onChange:(i,item)=>{U.stack=[];endCook();U.tab=item.id;draw()},
   onAction:()=>A.add()})
 }else if(TABBAR.items[TABBAR.getActive()].id!==U.tab)TABBAR.select(U.tab,{silent:true})
}
