"use strict";
(() => {
const dom = (id) => document.getElementById(id);
const make = (tag,text,classes) => {
  const el=document.createElement(tag);if(text)el.textContent=text;if(classes)el.className=classes;return el;
};
const announce = (message) => { dom("cart-announcer").textContent=message; };
const button = (name, handler, classes) => {
  const el=make("button",name,classes);el.type="button";el.addEventListener("click",handler);return el;
};
const keyName="grl-cart-v1";
const storefront=window.GRLStorefrontData;
const catalog=new Map();
const byTitle=new Map();
const cart=new Map();
const keyFor=(id,color,size)=>JSON.stringify([id,color,size]);
const variant=(p,color,size)=>p?.options.some(option=>option.color===color&&option.sizes.includes(size));
const priceOf=(product)=>Number.isSafeInteger(product?.commerce?.priceCents)&&product.commerce.priceCents>0?product.commerce.priceCents:undefined;
const usd=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
let persistent=true;
function refreshCount() {
  const count=[...cart.values()].reduce((a,x)=>a+x.qty,0);
  dom("cart-count").textContent=String(count);
}
function restore() {
  let raw;
  try { raw=localStorage.getItem(keyName); } catch { persistent=false; }
  let parsed=[];try { parsed=JSON.parse(raw||"[]"); } catch {}
  if(!Array.isArray(parsed))return;
  for(const row of parsed) {
    if(!row||!variant(catalog.get(row.id),row.color,row.size)||!Number.isInteger(row.qty)||row.qty<1||row.qty>99)continue;
    cart.set(keyFor(row.id,row.color,row.size),row);
  }
}
function persist() {
  try { localStorage.setItem(keyName,JSON.stringify([...cart.values()])); } catch { persistent=false; }
  refreshCount();
}
function renderCart(focusKey,focusControl) {
  const list=dom("cart-lines");
  list.replaceChildren();
  dom("cart-storage-note").textContent=persistent?"Saved on this device.":"Saved for this visit only.";
  dom("cart-ask").hidden=!cart.size;
  dom("cart-copy-status").textContent="";
  dom("cart-message").hidden=true;
  dom("cart-message").value="";
  const count=[...cart.values()].reduce((a,x)=>a+x.qty,0);
  const values=[...cart.values()].map(row=>[priceOf(catalog.get(row.id)),row.qty]);
  const complete=values.length&&values.every(([cents])=>Number.isSafeInteger(cents));
  const subtotal=complete?values.reduce((sum,[cents,qty])=>sum+cents*qty,0):0;
  dom("cart-total").textContent=count ? count+(count===1?" item":" items")+(complete?" · Item subtotal "+usd.format(subtotal/100)+" before tax or shipping":""):"Your cart is empty.";
  let restoreFocus;
  for (const [id,row] of cart) {
    const product=catalog.get(row.id);
    const item=make("li",null,"cart-line");
    const price=priceOf(product);
    item.append(make("h3",product.title),make("p",row.color+" · "+row.size+(Number.isSafeInteger(price)?" · "+usd.format(price/100)+" each":""),"cart-line-opts"));
    const controls=make("div",null,"cart-line-controls");
    function change(qty) {
      if(qty<1)cart.delete(id);else cart.set(id,{...row,qty});
      persist();renderCart(id,qty>=99?"minus":qty===1?"plus":focusControl);
      announce(qty<1?product.title+" removed.":"Quantity for "+product.title+" is "+qty+".");
    }
    const dec=button("−",()=>{focusControl="minus";change(row.qty-1)});
    const inc=button("+",()=>{focusControl="plus";change(row.qty+1)});
    const remove=button("Remove",()=>change(0));
    dec.disabled=row.qty<=1;inc.disabled=row.qty>=99;
    dec.setAttribute("aria-label","Decrease quantity for "+product.title+" "+row.color+" "+row.size);
    inc.setAttribute("aria-label","Increase quantity for "+product.title+" "+row.color+" "+row.size);
    remove.setAttribute("aria-label","Remove "+product.title+" "+row.color+" "+row.size);
    controls.append(dec,make("span",String(row.qty)),inc,remove);item.append(controls);list.append(item);
    const productUrl=storefront?.purchaseUrl(product.commerce);
    if(product.commerce?.stockStatus==="sold-out"){
      item.append(make("strong","Sold out"));
      inc.disabled=true;
    }else if(productUrl){
      const buy=make("a",product.commerce.checkoutUrl?"Buy now":"View purchase options","merch-button product-buy");
      buy.href=productUrl;
      buy.rel="external";
      buy.dataset.checkout=product.commerce.id;
      controls.append(buy);
    }
    if(id===focusKey)restoreFocus=focusControl==="minus"&&!dec.disabled?dec:!inc.disabled?inc:remove;
  }
  if(focusKey)(restoreFocus||list.querySelector("button:not([disabled])")||dom("cart-dialog").querySelector("button")).focus();
}
dom("cart-copy").addEventListener("click",async()=>{
  if(!cart.size)return;
  const lines=Array.from(cart.values(),row=>{
    const item=catalog.get(row.id);
    const label=item.commerce?.title || item.originalTitle;
    const name=item.title===label ? item.title : item.title+" ("+label+")";
    return row.qty+" × "+name+" · "+row.color+" · "+row.size;
  });
  const message=["Hi GRL! Could you confirm the price and availability of these items?",...lines].join("\n");
  const manual=dom("cart-message");
  const status=dom("cart-copy-status");
  manual.hidden=true;
  try {
    await navigator.clipboard.writeText(message);
    status.textContent="Copied. Paste your request into a message to GRL.";
  }catch{
    manual.hidden=false;
    manual.value=message;
    manual.focus();
    manual.select();
    status.textContent="Copy the selected text and send it to GRL.";
  }
});
function openCart() {
  for(const id of ["art-dialog","fitted-dialog"]) if(dom(id).open)dom(id).close();
  renderCart();dom("cart-dialog").showModal();
}
function formFor(panel,p) {
  panel.replaceChildren();
  if(!p) {
    panel.append(make("p","Size and color options aren’t listed for this item yet."));
    return;
  }
  const form=make("form",null,"variant-form");
  const commerce=p.commerce;
  const colorLabel=make("label",p.choiceLabel||"Color");
  const sizeLabel=make("label","Size");
  const color=make("select");color.required=true;color.setAttribute("aria-label",p.choiceLabel||"Color");
  const size=make("select");size.required=true;size.setAttribute("aria-label","Size");
  function option(text,value) { const el=make("option",text);el.value=value;return el; }
  const blankColor=option("Choose a color","");color.append(blankColor);
  for(const entry of p.options)color.append(option(entry.color,entry.color));
  const add=make("button","Save to cart","merch-button");add.type="submit";add.disabled=true;
  const availability=()=>commerce?.stockStatus==="sold-out"?"Sold out.":commerce?.stockStatus==="limited"?"Limited availability.":"";
  const update = () => {
    size.replaceChildren(option("Choose a size",""));
    const choices=p.options.find(opt=>opt.color===color.value)?.sizes||[];
    for(const choice of choices)size.append(option(choice,choice));
    size.disabled=!choices.length;
    add.disabled=true;
    confirmation.textContent=availability();
  };
  color.addEventListener("change",()=>{update();window.GRLVisuals?.choose(p.title,color.value);});
  size.addEventListener("change",()=>{
    add.disabled=!variant(p,color.value,size.value)||commerce?.stockStatus==="sold-out";
    const price=priceOf(p);
    confirmation.textContent=[Number.isSafeInteger(price)?usd.format(price/100)+" before tax or shipping":"",availability()].filter(Boolean).join(" · ");
  });
  colorLabel.append(color);sizeLabel.append(size);
  if(p.fixedDesign){colorLabel.hidden=true;color.value=p.options[0].color;}
  const actions=make("div",null,"cart-form-actions");
  actions.append(add,button("View cart",openCart,"merch-button cart-secondary"));
  const purchaseUrl=storefront?.purchaseUrl(commerce);
  if(purchaseUrl&&commerce.stockStatus!=="sold-out") {
    const buy=make("a",commerce.checkoutUrl?"Buy now":"View purchase options","merch-button product-buy");
    buy.href=purchaseUrl;buy.rel="external";
    buy.dataset.checkout=commerce.id;
    actions.prepend(buy);
  }
  const confirmation=make("p","");confirmation.setAttribute("role","status");
  form.append(colorLabel,sizeLabel,actions,confirmation);
  const remembered=window.GRLVisuals?.get(p.title);
  if(remembered)color.value=remembered;
  update();
  form.addEventListener("submit",event=>{
    event.preventDefault();
    if(!variant(p,color.value,size.value)||commerce?.stockStatus==="sold-out")return;
    const key=keyFor(p.id,color.value,size.value);
    const row=cart.get(key);
    if(row?.qty>=99){confirmation.textContent="This option is already at the 99-item limit.";return;}
    cart.set(key,{id:p.id,color:color.value,size:size.value,qty:(row?.qty||0)+1});
    persist();
    confirmation.textContent="Added "+p.title+" · "+color.value+" · "+size.value+".";
  });
  panel.append(form);
}
document.addEventListener("grl:product",e=>formFor(dom("photo-variant-panel"),byTitle.get(e.detail)));
dom("cart-open").addEventListener("click",openCart);
async function mount() {
  let data=[];
  try {
    const [res]=await Promise.all([
      fetch("variants.json?v=options-2",{cache:"no-cache",credentials:"same-origin"}),
      storefront?.ready||Promise.resolve(false),
    ]);
    if(!res.ok)throw Error("missing");
    data=await res.json();
    if(!Array.isArray(data))throw Error("format");
  } catch { return; }
  for(const p of data) {
    if(!p||typeof p.id!=="string"||typeof p.title!=="string"||catalog.has(p.id)||!Array.isArray(p.options))continue;
    const commerce=storefront?.get(p.id,p.title);
    if((storefront?.list().length && !commerce)||commerce?.active===false)continue;
    const seen=new Set();
    const choices=p.options.filter(o=>o&&typeof o.color==="string"&&o.color.trim()&&Array.isArray(o.sizes)&&o.sizes.some(s=>typeof s==="string"&&s.trim())&&!seen.has(o.color)&&seen.add(o.color))
      .map(o=>{
        const sizes=[...new Set(o.sizes.filter(s=>typeof s==="string"&&s.trim()))];
        return {color:o.color,sizes};
      });
    if(!choices.length)continue;
    const product={...p,title:storefront?.displayTitle?.(p.id,p.title,commerce)||p.title,originalTitle:p.title,commerce,options:choices};catalog.set(p.id,product);
    byTitle.set(p.title,product);
  }
  window.GRLVisuals?.catalog(catalog.values());
  restore();
  refreshCount();
  dom("cart-open").hidden=!catalog.size;
  for(const p of catalog.values()) {
    if(!p.fitted)continue;
    const article=make("article",null,"fitted-option");
    article.append(make("h3",p.title),button("Choose color & size",()=>{
      dom("fitted-product-title").textContent=p.title;
      window.GRLVisuals?.fitted(p);
      formFor(dom("fitted-variant-panel"),p);
      dom("fitted-dialog").showModal();
    },"merch-button"));
    window.GRLVisuals?.fitCard(p,article);
    dom("fitted-cards").append(article);
  }
  if(dom("fitted-cards").childElementCount) {
    dom("fitted").hidden=false;
    const shirtsLink=document.querySelector('.rack-nav a[href="#shirts"]');
    if (shirtsLink) { shirtsLink.href="#fitted"; shirtsLink.hidden=false; }
  }
}
mount();
})();
