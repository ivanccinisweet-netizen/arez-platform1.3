
import React, { useMemo, useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { seedProducts } from './data/products'
import './styles.css'

const WA = 'https://wa.me/529611753260'

function normalizePrice(value){
  if(!value || value === 'None' || String(value).toLowerCase().includes('consultar')) return 0
  const n = Number(String(value).replace(/[^0-9.]/g,''))
  return Number.isFinite(n) ? n : 0
}
function formatPrice(value){
  const n = typeof value === 'number' ? value : normalizePrice(value)
  return n > 0 ? `$${n.toLocaleString('es-MX')}` : 'Consultar'
}
function mlFromPresentation(p){ return String(p).includes('10') ? 10 : 5 }

function App(){
  const [products, setProducts] = useLocalStorage('arez-products-v1', seedProducts)
  const [cart, setCart] = useLocalStorage('arez-cart-v1', [])
  const [orders, setOrders] = useLocalStorage('arez-orders-v1', [])
  const [query, setQuery] = useState('')
  const [gender, setGender] = useState('')
  const [brand, setBrand] = useState('')
  const [family, setFamily] = useState('')
  const [selected, setSelected] = useState(null)
  const [view, setView] = useState(window.location.hash === '#admin' ? 'adminLogin' : 'store')
  const [isAdmin, setIsAdmin] = useLocalStorage('arez-admin-session-v1', false)

  const brands = useMemo(() => [...new Set(products.map(p => p.brand).filter(Boolean))].sort(), [products])
  const families = useMemo(() => [...new Set(products.map(p => p.family).filter(Boolean))].sort(), [products])
  const lowDisponibilidad = products.filter(p => Number(p.disponibilidadMl || 0) <= 20).length

  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    return products.filter(p => {
      const text = `${p.brand} ${p.name} ${p.gender} ${p.family} ${p.perfumer} ${p.top} ${p.heart} ${p.base}`.toLowerCase()
      return (!q || text.includes(q)) &&
        (!gender || String(p.gender).toLowerCase().includes(gender.toLowerCase())) &&
        (!brand || p.brand === brand) &&
        (!family || p.family === family)
    })
  }, [products, query, gender, brand, family])

  function addToCart(product, presentation){
    const ml = mlFromPresentation(presentation)
    const price = presentation === '10 ml' ? normalizePrice(product.price10) : normalizePrice(product.price5)
    setCart(prev => {
      const key = `${product.id}-${presentation}`
      const found = prev.find(i => i.key === key)
      if(found) return prev.map(i => i.key === key ? {...i, qty:i.qty+1} : i)
      return [...prev, {key, id:product.id, name:product.name, brand:product.brand, presentation, ml, price, qty:1}]
    })
  }

  function checkout(customer){
    const totalMlById = {}
    cart.forEach(i => totalMlById[i.id] = (totalMlById[i.id] || 0) + i.ml * i.qty)
    setProducts(prev => prev.map(p => ({...p, disponibilidadMl: Math.max(0, Number(p.disponibilidadMl || 0) - (totalMlById[p.id] || 0))})))
    const order = {id:`PED-${Date.now()}`, date:new Date().toLocaleString('es-MX'), customer, items:cart, total:cart.reduce((s,i)=>s+i.price*i.qty,0)}
    setOrders(prev => [order, ...prev])
    setCart([])
    return order
  }

  return (
    <>
      <header className="nav">
        <a className="brand" href="#inicio" onClick={()=>setView('store')}>
          <img src="/logo-arez.jpg" alt="AREZ" />
          <div><strong>AREZ SELECT PARFUM</strong><span>La firma de tu esencia</span></div>
        </a>
        <nav>
          <button onClick={()=>setView('store')}>Tienda</button>
          <button onClick={()=>setView('cart')}>Carrito ({cart.reduce((s,i)=>s+i.qty,0)})</button>
        </nav>
        <a className="navCta" href={`${WA}?text=Hola%20AREZ%2C%20quiero%20hacer%20un%20pedido`} target="_blank">WhatsApp</a>
      </header>

      {view === 'store' && <Store products={products} filtered={filtered} brands={brands} families={families}
        query={query} setQuery={setQuery} gender={gender} setGender={setGender} brand={brand} setBrand={setBrand}
        family={family} setFamily={setFamily} setSelected={setSelected} addToCart={addToCart} lowDisponibilidad={lowDisponibilidad} />}

      {view === 'cart' && <Cart cart={cart} setCart={setCart} checkout={checkout} />}

      {view === 'admin' && <Admin products={products} setProducts={setProducts} orders={orders} lowDisponibilidad={lowDisponibilidad} />}

      <footer><img src="/logo-arez.jpg" /><div><strong>AREZ Select Parfum</strong><p>WhatsApp: +52 961 175 3260 · Facebook: Arez Select Parfum · Instagram: @arezselectparfum</p><button className="adminAccess" onClick={()=>setView('adminLogin')}>Acceso interno</button></div></footer>
      <a className="floating" href={`${WA}?text=Hola%20AREZ%2C%20quiero%20informaci%C3%B3n`} target="_blank">☏</a>

      {selected && <ProductModal p={selected} onClose={() => setSelected(null)} addToCart={addToCart} />}
    </>
  )
}

function Store({products, filtered, brands, families, query, setQuery, gender, setGender, brand, setBrand, family, setFamily, setSelected, addToCart, lowDisponibilidad}){
  const featured = products.filter(p => p.featured).slice(0, 8)
  return (
    <main>
      <section id="inicio" className="hero">
        <div>
          <p className="eyebrow">Fragancias originales · Decants premium</p>
          <h1>AREZ Select Parfum</h1>
          <h2>La firma de tu esencia</h2>
          <p className="lead">Catálogo premium, pedidos por WhatsApp y carrito de compra. El catálogo real permanece privado.</p>
          <div className="actions"><a className="btn gold" href="#catalogo">Explorar catálogo</a><a className="btn outline" href={`${WA}?text=Hola%20AREZ%2C%20quiero%20una%20recomendaci%C3%B3n%20personalizada`} target="_blank">Pedir recomendación</a></div>
        </div>
        <div className="seal"><img src="/logo-arez.jpg" /><p>Un perfume no se recuerda por su nombre, se recuerda por la impresión que deja.</p></div>
      </section>

      <section className="stats">
        <div><strong>{products.length}</strong><span>fragancias</span></div>
        <div><strong>{brands.length}</strong><span>marcas</span></div>
        <div><strong>{lowDisponibilidad}</strong><span>alertas disponibilidad bajo</span></div>
        <div><strong>5 ml / 10 ml</strong><span>presentaciones</span></div>
      </section>

      <section className="block">
        <div className="title"><p className="eyebrow">Selección AREZ</p><h2>Perfumes destacados</h2></div>
        <div className="grid">{featured.map(p => <ProductCard key={p.id} p={p} setSelected={setSelected} addToCart={addToCart}/>)}</div>
      </section>

      <section id="catalogo" className="block">
        <div className="title"><p className="eyebrow">Catálogo completo</p><h2>Encuentra tu próxima fragancia</h2><p>Filtra por marca, género, familia o notas.</p></div>
        <div className="filters">
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar perfume, marca, nota..." />
          <select value={gender} onChange={e=>setGender(e.target.value)}><option value="">Género</option><option>Caballero</option><option>Dama</option><option>Unisex</option></select>
          <select value={brand} onChange={e=>setBrand(e.target.value)}><option value="">Marca</option>{brands.map(b=><option key={b}>{b}</option>)}</select>
          <select value={family} onChange={e=>setFamily(e.target.value)}><option value="">Familia</option>{families.map(f=><option key={f}>{f}</option>)}</select>
        </div>
        <div className="found">{filtered.length} perfumes encontrados</div>
        <div className="grid">{filtered.slice(0,160).map(p => <ProductCard key={p.id} p={p} setSelected={setSelected} addToCart={addToCart}/>)}</div>
      </section>
    </main>
  )
}

function ProductCard({p, setSelected, addToCart}){
  return (
    <article className="card">
      <div>
        <div className="imagePlaceholder"><img src="/logo-arez.jpg" /><span>Imagen pendiente</span></div>
        <span className="badge">{p.gender || 'Selecto'}</span>
        <h3>{p.name}</h3><h4>{p.brand}</h4>
        <p className="family">{p.family}</p>
        <p className="notes">{[p.top,p.heart,p.base].filter(Boolean).join(' · ') || 'Notas por curaduría AREZ.'}</p>
      </div>
      <div>
        <div className="prices"><span>5 ml: {formatPrice(p.price5)}</span><span>10 ml: {formatPrice(p.price10)}</span></div>
        <div className="disponibilidad">{Number(p.disponibilidadMl || 0) > 0 ? 'Disponible' : 'Agotado'}</div>
        <div className="cardActions"><button onClick={()=>setSelected(p)}>Ver</button><button onClick={()=>addToCart(p,'5 ml')}>+5 ml</button><button onClick={()=>addToCart(p,'10 ml')}>+10 ml</button></div>
      </div>
    </article>
  )
}

function ProductModal({p,onClose,addToCart}){
  const msg = encodeURIComponent(`Hola AREZ, me interesa ${p.name} de ${p.brand}. ¿Me das información de 5 ml y 10 ml?`)
  return (
    <div className="modalBg" onClick={onClose}><div className="modal" onClick={e=>e.stopPropagation()}>
      <button className="close" onClick={onClose}>×</button>
      <div className="modalImage"><img src="/logo-arez.jpg" /><span>Imagen del perfume pendiente</span></div>
      <span className="badge">{p.gender}</span><h2>{p.name}</h2><h3>{p.brand}</h3><p>{p.description}</p>
      <div className="detail"><div><b>Familia</b><span>{p.family}</span></div><div><b>Perfumista</b><span>{p.perfumer || 'Consultar'}</span></div><div><b>Disponibilidad</b><span>{Number(p.disponibilidadMl || 0) > 0 ? 'Disponible' : 'Agotado'}</span></div><div><b>Salida</b><span>{p.top || 'Consultar'}</span></div><div><b>Corazón</b><span>{p.heart || 'Consultar'}</span></div><div><b>Fondo</b><span>{p.base || 'Consultar'}</span></div></div>
      <div className="modalButtons"><button onClick={()=>addToCart(p,'5 ml')}>Agregar 5 ml</button><button onClick={()=>addToCart(p,'10 ml')}>Agregar 10 ml</button><a className="btn gold" href={`${WA}?text=${msg}`} target="_blank">WhatsApp</a></div>
    </div></div>
  )
}

function Cart({cart,setCart,checkout}){
  const [customer,setCustomer]=useState({name:'',phone:'',city:''})
  const total = cart.reduce((s,i)=>s+i.price*i.qty,0)
  const msg = encodeURIComponent(`Hola AREZ, quiero confirmar mi pedido:%0A${cart.map(i=>`- ${i.qty} x ${i.name} ${i.presentation}`).join('%0A')}%0ATotal: ${formatPrice(total)}`)
  function changeQty(key,delta){ setCart(prev => prev.map(i=>i.key===key?{...i,qty:Math.max(1,i.qty+delta)}:i).filter(i=>i.qty>0)) }
  function remove(key){ setCart(prev=>prev.filter(i=>i.key!==key)) }
  return <main className="block page"><div className="title"><p className="eyebrow">Pedido</p><h2>Carrito AREZ</h2><p>Estás a un paso de recibir una fragancia excepcional.</p></div>
    {cart.length===0 ? <p className="empty">Tu carrito está vacío.</p> : <>
      <div className="cartList">{cart.map(i=><div className="cartItem" key={i.key}><div><b>{i.name}</b><span>{i.brand} · {i.presentation} · {formatPrice(i.price)}</span></div><div className="qty"><button onClick={()=>changeQty(i.key,-1)}>-</button><strong>{i.qty}</strong><button onClick={()=>changeQty(i.key,1)}>+</button><button onClick={()=>remove(i.key)}>Quitar</button></div></div>)}</div>
      <div className="checkout">
        <h3>Total: {formatPrice(total)}</h3>
        <input placeholder="Nombre del cliente" value={customer.name} onChange={e=>setCustomer({...customer,name:e.target.value})}/>
        <input placeholder="WhatsApp" value={customer.phone} onChange={e=>setCustomer({...customer,phone:e.target.value})}/>
        <input placeholder="Ciudad" value={customer.city} onChange={e=>setCustomer({...customer,city:e.target.value})}/>
        <button className="btn gold" onClick={()=>checkout(customer)}>✨ Finalizar compra</button>
        <a className="btn outline" href={`${WA}?text=${msg}`} target="_blank">Enviar pedido por WhatsApp</a>
        <button className="btn disabled" disabled>💳 Pago en línea próximamente</button>
      </div>
    </>}
  </main>
}

function Admin({products,setProducts,orders,lowDisponibilidad}){
  const [q,setQ]=useState('')
  const filtered=products.filter(p=>`${p.name} ${p.brand}`.toLowerCase().includes(q.toLowerCase())).slice(0,80)
  function update(id,field,value){ setProducts(prev=>prev.map(p=>p.id===id?{...p,[field]:value}:p)) }
  return <main className="block page">
    <div className="title"><p className="eyebrow">Panel interno</p><h2>Administrador AREZ</h2><p>Cambia precios y disponibilidad desde aquí. Esta versión guarda cambios en tu navegador; la siguiente conexión será con base de datos real.</p><button className="btn outline" onClick={()=>{setIsAdmin(false);setView('store')}}>Cerrar sesión</button></div>
    <section className="stats adminStats"><div><strong>{products.length}</strong><span>productos</span></div><div><strong>{orders.length}</strong><span>pedidos</span></div><div><strong>{lowDisponibilidad}</strong><span>disponibilidad bajo</span></div><div><strong>{orders.reduce((s,o)=>s+o.total,0).toLocaleString('es-MX')}</strong><span>ventas demo</span></div></section>
    <input className="adminSearch" placeholder="Buscar producto para editar..." value={q} onChange={e=>setQ(e.target.value)}/>
    <div className="adminTable">{filtered.map(p=><div className="adminRow" key={p.id}>
      <div><b>{p.name}</b><span>{p.brand}</span></div>
      <input value={p.price5} onChange={e=>update(p.id,'price5',e.target.value)} placeholder="Precio 5 ml"/>
      <input value={p.price10} onChange={e=>update(p.id,'price10',e.target.value)} placeholder="Precio 10 ml"/>
      <input type="number" value={p.disponibilidadMl} onChange={e=>update(p.id,'disponibilidadMl',Number(e.target.value))} placeholder="Disponibilidad ml"/>
    </div>)}</div>
    <h3>Últimos pedidos</h3>
    <div className="cartList">{orders.slice(0,10).map(o=><div className="cartItem" key={o.id}><div><b>{o.id}</b><span>{o.date} · {o.customer?.name || 'Cliente'} · {o.items.length} productos</span></div><strong>{formatPrice(o.total)}</strong></div>)}</div>
  </main>
}

function useLocalStorage(key, initial){
  const [value,setValue]=useState(()=>{
    try{ const saved=localStorage.getItem(key); return saved?JSON.parse(saved):initial }catch{return initial}
  })
  useEffect(()=>{ try{localStorage.setItem(key,JSON.stringify(value))}catch{} },[key,value])
  return [value,setValue]
}

createRoot(document.getElementById('root')).render(<App />)
