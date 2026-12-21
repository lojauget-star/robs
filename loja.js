(() => {
  'use strict';
  // Cadastro de exemplo. Os valores são expressos em centavos.
  const catalogo = [
    {id:'bacon', nome:'Bacon artesanal', peso:'350 g', tipo:'Peça', preco:3890,
      texto:'Barriga suína com crosta dourada e camadas bem marcadas de carne e gordura. Corte em cubos para o feijão ou em tiras para dourar na frigideira.'},
    {id:'linguica', nome:'Linguiça defumada', peso:'500 g', tipo:'Gomos', preco:3490,
      texto:'Linguiça suína de textura rústica, com sabor de alho e um toque de pimenta. Prepare na grelha ou na frigideira e sirva com pão e vinagrete.'},
    {id:'copa', nome:'Copa defumada', peso:'150 g', tipo:'Fatiada', preco:2990,
      texto:'Fatias finas de copa suína, com gordura delicadamente entremeada. Sirva em uma tábua de frios com queijo meia-cura, frutas frescas e pão.'}
  ];
  const whatsappDaLoja = '';
  const key = 'castilho.sacola.v1', $ = selector => document.querySelector(selector);
  const list = $('#produtos-grid'), details = $('#detalhes'), drawer = $('#sacola');
  const items = $('#itens'), checkout = $('#acoes'), summary = $('#resumo'), count = $('#quantidade');
  const real = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
  const money = valor => real.format(valor/100);
  const img = p => '<img loading="lazy" src="assets/produto-'+p.id+'.webp" alt="'+p.nome+'">';
  const symbol = id => '<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>';
  let bag = {}, view = 'cart';
  function load() {
    let obj = {};
    try { obj = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
    for(const {id} of catalogo)bag[id]=Number.isInteger(obj[id]) && obj[id]>0?Math.min(99,obj[id]):0;
  }
  load();
  const spec = p => '<span class="spec">'+p.tipo+' · '+p.peso+'</span>';
  const productFor = id => catalogo.find(p=>p.id===id);
  const selected = () => catalogo.filter(p=>bag[p.id]);
  const subtotal = () => selected().reduce((total,p)=> total+bag[p.id]*p.preco,0);
  list.innerHTML = catalogo.map(p=>`
    <article class="product">
      <button class="product-info" data-detail="${p.id}" aria-label="Ver detalhes de ${p.nome}" aria-haspopup="dialog">
        <figure>${img(p)}</figure>
        <div class="info"><h3>${p.nome}</h3>${spec(p)}</div>
      </button>
      <div class="buy">
        <span class="price">${money(p.preco)}</span>
        <button class="pill" data-add="${p.id}" aria-label="Adicionar ${p.nome} à sacola">${symbol('plus')} Adicionar</button>
      </div>
    </article>`).join('');
  function showProduct(p){
    $('#conteudo').innerHTML=img(p)+`
      <div class="info">
        <h2 id="nome-produto">${p.nome}</h2>${spec(p)}<p>${p.texto}</p>
        <div class="buy"><span class="price">${money(p.preco)}</span>
          <button class="pill" data-add="${p.id}">Adicionar à sacola</button>
        </div>
      </div>`;
    details.showModal();
  }
  function updateCount(){
    const total=Object.values(bag).reduce((a,b)=>a+b,0);
    count.hidden=!total;
    count.textContent=total;
    $('.cart').setAttribute('aria-label','Sacola, '+total+(total===1?' item':' itens'));
  }
  function orderText(){
    return ['Olá, Casa Castilho! Gostaria de confirmar a disponibilidade destes itens:', '',
      ...selected().map(p=>bag[p.id]+' × '+p.nome+' ('+p.peso+') — '+money(bag[p.id]*p.preco)),
      '','Subtotal estimado: '+money(subtotal()),'','Podem confirmar os valores e as opções de entrega ou retirada?'].join('\n');
  }
  function render(){
    const empty=!selected().length;
    if(empty)view='cart';
    const reviewing=view==='summary';
    items.hidden=reviewing;
    summary.hidden=!reviewing;
    $('#titulo-sacola').textContent=reviewing?'Seu pedido':'Sua sacola';
    items.innerHTML=empty?`<div class="empty">${symbol('bag')}<h3>Sua sacola está vazia.</h3><p>Escolha os defumados que quer levar à mesa.</p></div>`:selected().map(p=>
      `<div class="bag-row">
        ${img(p)}
        <div>
          <div class="item-head">${p.nome} <span>${money(bag[p.id]*p.preco)}</span></div>
          <p>${p.peso} · ${money(p.preco)} por unidade</p>
          <div class="item-head">
            <div class="qty">
              <button data-less="${p.id}" aria-label="Diminuir quantidade de ${p.nome}">${symbol('minus')}</button>
              <output aria-label="Quantidade de ${p.nome}">${bag[p.id]}</output>
              <button data-more="${p.id}" ${bag[p.id]>=99?'disabled':''} aria-label="Aumentar quantidade de ${p.nome}">${symbol('plus')}</button>
            </div>
            <button class="remove" data-remove="${p.id}" aria-label="Remover ${p.nome}">Remover</button>
          </div>
        </div>
      </div>`).join('');
    if(reviewing){
      const message=orderText();
      $('#resumo textarea').value=message;
      $('.status').textContent='';
      checkout.innerHTML=`
        <p class="demo">Compartilhe a lista com a loja para confirmar disponibilidade, valores e entrega.</p>
        <a class="pill" target="_blank" rel="noopener noreferrer" href="https://wa.me/${whatsappDaLoja}?text=${encodeURIComponent(message)}">${whatsappDaLoja?'Pedir pelo WhatsApp':'Compartilhar no WhatsApp'}</a>
        <button class="text-link" data-copy>Copiar pedido</button>
        <button class="text-link" data-back>Editar sacola</button>`;
    }else{
      checkout.innerHTML=empty?'<button class="pill" data-shop>Ver produtos</button>':`
        <p class="total" aria-live="polite">Subtotal <span>${money(subtotal())}</span></p>
        <p class="demo">Valores ilustrativos. Frete a combinar.</p>
        <button class="pill" data-next>Preparar pedido</button>
        <button class="text-link" data-shop>Continuar comprando</button>`;
    }
  }
  function edit(id,n){
    bag[id]=Math.max(0,Math.min(99,n));
    try{localStorage.setItem(key,JSON.stringify(bag))}catch{}
    updateCount();render();
  }
  function openCart(){
    view='cart';
    if(details.open)details.close();
    render();
    drawer.showModal();
    drawer.scrollTop=0;
  }
  function changeReview(newView){
    view=newView;render();
    drawer.scrollTop=0;
    $('#sacola .close').focus({preventScroll:true});
  }
  async function copy(){
    const field=$('#resumo textarea');
    try{
      await navigator.clipboard.writeText(field.value);
      $('.status').textContent='Pedido copiado.';
    }catch{
      field.focus();field.select();
      $('.status').textContent=document.execCommand('copy')?'Pedido copiado.':'Selecione Copiar no seu dispositivo.';
    }
  }
  document.addEventListener('click',e=>{
    if(e.target.matches('dialog')){
      const rect=e.target.getBoundingClientRect();
      if(e.clientX<rect.left||e.clientY<rect.top||e.clientX>rect.right||e.clientY>rect.bottom)e.target.close();
    }
    const btn=e.target.closest('button');if(!btn)return;
    const d=btn.dataset;
    if(btn.matches('.close'))btn.closest('dialog').close();
    if(btn.matches('.cart'))openCart();
    if(d.detail)showProduct(productFor(d.detail));
    if(d.add){edit(d.add,bag[d.add]+1);openCart()}
    const id=d.more||d.less||d.remove;
    if(id){
      edit(id,d.remove?0:bag[id]+(d.more?1:-1));
      const same=$('[data-'+(d.more?'more':'less')+'="'+id+'"]');
      (same&&!same.disabled?same:$('#sacola .close')).focus({preventScroll:true});
    }
    if('next' in d)changeReview('summary');
    if('back' in d)changeReview('cart');
    if('copy' in d)copy();
    if('shop' in d){drawer.close();$('#links a[href="#produtos"]').click()}
  });
  window.addEventListener('storage',e=>{
    if(e.key===key){load();updateCount();if(drawer.open)render()}
  });
  updateCount();
})();
