"use strict";
(() => {
  // Digital approximations sampled from the Next Level 6210 manufacturer's swatches.
  // District DT6000 shades sampled from SanMar’s named digital swatches.
  const palette = new Map(Object.entries({
    "CVC Black":"#232227", "CVC Charcoal":"#34343c", "CVC Midnight Navy":"#1f2a3e",
    "Dark Heather Grey":"#6c6970", "CVC Espresso":"#5b4134", "Heather Forest Green":"#1e5454",
    "CVC Cream":"#ddc8b5", "CVC Ice Blue":"#dceaed", "CVC Mint":"#91d8c6",
    "CVC Sand":"#cfc7bc", "CVC Indigo":"#2d404f", "CVC Storm":"#203259", "CVC Teal":"#029695",
    "New Navy":"#1d2134", "Charcoal Heather":"#5f5f63", "Black":"#232227",
  }));
  // Fill only with a specifically confirmed color and existing image-reference filename.
  const verifiedDefaults = new Map(Object.entries({}));
  const products = new Map();
  const cards = new Map();
  const variants = new Map();
  const selections = new Map();
  let active;
  let nextSvg=0;
  const ns="http://www.w3.org/2000/svg";
  const dom=id=>document.getElementById(id);
  const shape = {
    regular:"M89 29 Q110 19 134 17 Q158 42 182 17 Q206 19 227 29 L284 65 L260 122 L225 106 L230 265 Q158 273 86 265 L91 106 L56 122 L32 65 Z",
    mens:"M91 29 Q109 20 134 17 Q158 42 182 17 Q207 20 225 29 L280 60 L258 114 L222 101 Q219 170 226 267 Q158 273 90 267 Q97 170 94 101 L58 114 L36 60 Z",
    womens:"M97 30 Q116 21 135 18 Q158 43 181 18 Q200 21 219 30 L268 63 L250 109 L214 96 Q203 143 205 166 Q207 207 220 265 Q158 276 96 265 Q109 207 111 166 Q113 143 102 96 L66 109 L48 63 Z",
  };
  function tag(name,clazz,text) {
    const e=document.createElement(name); if(clazz)e.className=clazz;if(text)e.textContent=text;return e;
  }
  function svgElem(name, attributes){
    const e=document.createElementNS(ns,name);
    for(const [k,v] of Object.entries(attributes))e.setAttribute(k,v);
    return e;
  }
  function figure(title,color,kind,art) {
    const figure=tag("figure","variant-figure");
    const stage=tag("div","variant-stage");
    const svg=svgElem("svg",{viewBox:"0 0 316 284","aria-hidden":"true",focusable:"false"});
    const gradId="cloth-"+(++nextSvg);
    const defs=svgElem("defs",{});
    const grad=svgElem("linearGradient",{id:gradId,x1:"0",x2:"1",y1:"0",y2:".65"});
    for(const [stop,opacity] of [["0",".25"],[".24","0"],[".47",".08"],[".68","0"],["1",".27"]]){
      grad.append(svgElem("stop",{offset:stop,"stop-color":stop===".47"?"white":"black","stop-opacity":opacity}));
    }
    defs.append(grad);svg.append(defs);
    svg.append(svgElem("ellipse",{cx:158,cy:272,rx:87,ry:6,fill:"#3d323c",opacity:".1"}));
    const contour=shape[kind]||shape.regular;
    svg.append(svgElem("path",{d:contour,fill:palette.get(color),stroke:"#241d27","stroke-opacity":".34","stroke-width":"1.35","stroke-linejoin":"round"}));
    svg.append(svgElem("path",{d:contour,fill:"url(#"+gradId+")"}));
    svg.append(svgElem("path",{d:"M134 17 Q158 42 182 17 Q177 46 158 46 Q139 46 134 17Z",fill:"#17151c",opacity:".31"}));
    svg.append(svgElem("path",{d:"M137 23 Q158 49 179 23 M91 107 Q86 89 89 63 M225 107 Q230 89 227 63 M109 248 Q132 255 152 252 M201 238 Q197 251 185 254",fill:"none",stroke:"#15111a","stroke-width":"1.1","stroke-linecap":"round",opacity:".24"}));
    stage.append(svg);
    if(art && /^\.\.\/assets\/merch\/[a-z\d_-]+\.(?:webp|png)$/i.test(art)){
      const img=tag("img","variant-print");img.src=art;img.alt="";img.loading="lazy";img.decoding="async";stage.append(img);
    }
    figure.append(stage);
    figure.setAttribute("aria-label",title+" in "+color+", illustration, not a product photo");
    return figure;
  }
  function exact(product,color) {
    const known=verifiedDefaults.get(product?.title), current=product?.views?.[0]?.src;
    return known?.color===color&&typeof current==="string"&&current===known.src;
  }
  function stageSrc(product,color) {
    const choices=product?.stageViews;
    if(!choices||typeof choices!=="object")return null;
    const url=color?choices[color]:Object.values(choices)[0];
    return typeof url==="string"&&/^\.\.\/assets\/stage-product\/[a-z\d_-]+\.webp$/i.test(url)?url:null;
  }
  function stageImg(img,product,color) {
    const src=stageSrc(product,color);
    img.hidden=!src;
    if(!src)return;
    img.removeAttribute("srcset");
    img.removeAttribute("sizes");
    img.width=864;img.height=700;img.src=src;
    img.alt=product.title+(color?" · "+color:"")+" · new design illustration";
  }
  function syncCard(title) {
    const entry=cards.get(title), p=products.get(title), color=selections.get(title)||"";
    if(!entry)return;
    if(entry.select)entry.select.value=color;
    if(!entry.media)return;
    entry.media.querySelector(".variant-figure")?.remove();
    const original=entry.media.querySelector(".product-photo");
    if(p?.stageViews&&original) {
      stageImg(original,p,color);
      return;
    }
    const illustration=!!(p&&color&&palette.has(color)&&(entry.fitted||!exact(p,color)));
    if(original)original.hidden=illustration;
    if(illustration)entry.media.prepend(figure(p.title,color,entry.fitted?(p.id.includes("womens")?"womens":"mens"):"regular",entry.fitted?null:p.art));
  }
  function syncModal() {
    if(!active)return;
    const {product, mode}=active, color=selections.get(product.title)||"";
    const host=mode==="fitted"?dom("fitted-color-preview"):dom("photo-color-preview");
    if(!host)return;
    if(product.stageViews) {
      const src=stageSrc(product,color);
      if(mode==="photo") {
        stageImg(dom("art-detail"),product,color);
        dom("product-photo-full").hidden=!src;
        if(src)dom("product-photo-full").href=src;
        dom("product-dialog-views").hidden=true;
        host.hidden=true;
      } else {
        host.replaceChildren();
        host.hidden=!src;
        if(src) {
          const img=tag("img","fitted-stage-image");
          stageImg(img,product,color);host.append(img);
        }
      }
      return;
    }
    const illustration=color&&palette.has(color)&&(mode==="fitted"||(variants.get(product.title)?.options.length>1&&!exact(product,color)));
    host.replaceChildren();host.hidden=!illustration;
    if(illustration) {
      const kind=mode==="fitted"?(product.id.includes("womens")?"womens":"mens"):"regular";
      host.append(figure(product.title,color,kind,mode==="fitted"?null:product.art));
    }
    if(mode==="photo") {
      for(const id of ["art-detail","product-photo-full","product-dialog-views"])if(dom(id))dom(id).hidden=!!illustration;
    }
  }
  function choose(title,color) {
    const options=variants.get(title)?.options;
    if(!options?.some(option=>option.color===color))color="";
    if(color)selections.set(title,color);else selections.delete(title);
    syncCard(title);
    if(active?.product.title===title)syncModal();
  }
  function attachControl(title){
    const entry=cards.get(title), p=variants.get(title);
    if(!entry||!entry.media||!p||entry.select||p.options.length<2||!p.options.every(o=>stageSrc(products.get(title),o.color)||palette.has(o.color)))return;
    const label=tag("label","variant-card-control");
    const select=tag("select");
    select.setAttribute("aria-label","Preview color for "+title);
    const initial=tag("option",null,"Preview a color");initial.value="";select.append(initial);
    for(const o of p.options){const option=tag("option",null,o.color);option.value=o.color;select.append(option);}
    label.append(select);entry.card.append(label);entry.select=select;
    select.addEventListener("change",()=>choose(title,select.value));
    syncCard(title);
  }
  window.GRLVisuals={
    get:title=>selections.get(title)||"",
    choose,
    catalog(items) { for(const p of items){variants.set(p.title,p);attachControl(p.title);} },
    card(product,card) {
      products.set(product.title,product);
      cards.set(product.title,{card,media:card.querySelector(".product-media")});
      attachControl(product.title);
    },
    photo(product) { active={product,mode:"photo"};syncModal(); },
    fitCard(product,card) {
      const media=tag("div","fitted-visual");card.insertBefore(media,card.firstElementChild);
      if(stageSrc(product,""))media.append(tag("img","product-photo fitted-stage-image"));
      products.set(product.title,product);cards.set(product.title,{card,media,fitted:true});
      attachControl(product.title);
      syncCard(product.title);
    },
    fitted(product) { active={product,mode:"fitted"};syncModal(); },
  };
})();
