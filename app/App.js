import React,{useState,useEffect,useRef,useMemo} from 'react';
import {View,Text,TextInput,TouchableOpacity,Image,Modal,Pressable,ScrollView,SafeAreaView,StyleSheet,Alert,AppState,KeyboardAvoidingView,Platform,ActivityIndicator} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Ionicons} from '@expo/vector-icons';
import {createClient} from '@supabase/supabase-js';
import {CATS,R,B,naira,menuOf} from './data';

const sb=createClient('https://yhylstqjturkbboqeftq.supabase.co','sb_publishable_uKD-SABWOD7cYJFvg0sOLw_JyalsiX7',
 {auth:{storage:AsyncStorage,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false}});
// Keep the login token fresh only while the app is open.
AppState.addEventListener('change',st=>{if(st==='active')sb.auth.startAutoRefresh();else sb.auth.stopAutoRefresh()});

const C={g:'#0ea5e9',d:'#0c1a26',l:'#bae6fd',c:'#f0f9ff',m:'#587184'};
const nameOf=u=>u?((u.user_metadata&&u.user_metadata.full_name)||u.email.split('@')[0]):'';
// Same wording and layout as the website.
const PLANS=[
 {n:'Silver',p:1500,de:'Great for occasional orders.',f:['Free delivery on 4 orders / month','5% off selected restaurants','1x Haven Points','Standard support']},
 {n:'Gold',p:3500,pop:true,de:'The best value for regular foodies.',f:['Free delivery on all orders','10% off selected restaurants','2x Haven Points','Member-only weekly deals','Priority support']},
 {n:'Platinum',p:6500,de:'For families, teams and power users.',f:['Free delivery, no minimum','15% off selected restaurants','3x Haven Points','Free monthly dessert or drink','Dedicated 24/7 concierge']}];
const PERKS=[
 ['bicycle-outline','Free delivery','Zero delivery fees on every qualifying order.'],
 ['pricetags-outline','Member-only deals','Exclusive discounts and early access to promos.'],
 ['star-outline','Haven Points','Earn points on every order and redeem for meals.'],
 ['shield-checkmark-outline','Priority support','Skip the queue with a dedicated support line.']];
// Category tiles on Home: [label on screen, category key in data.js]
const TILES=[['Rice','Jollof & Rice'],['Burgers','Burgers'],['Pizza','Pizza'],['Chicken','Chicken'],['Healthy','Healthy'],['Desserts','Desserts']];
const STEPS=[['Choose a restaurant','Explore menus from kitchens near you.'],['Place your order','Pick your meals and pay securely.'],['Enjoy delivery','Track your rider live until it arrives.']];

// Bundled photos used instead of remote ones. Fried rice: "Nigerian Fried Rice" by Johnnybam, CC BY-SA 4.0,
// https://commons.wikimedia.org/wiki/File:Nigerian_Fried_Rice.jpg (cropped)
const LOCAL_IMG={friedrice:require('./assets/friedrice.jpg')};
const imgSrc=k=>LOCAL_IMG[k]||{uri:B+k+'.jpg'};
const newCode=()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<6;i++)s+=a[Math.floor(Math.random()*a.length)];return s};

export default function App(){
 const [user,setUser]=useState(null);
 const [myPlan,setMyPlan]=useState(null);
 const [auth,setAuth]=useState(null); // 'login' | 'signup' | null
 const [authReason,setAuthReason]=useState(null);
 const [menu,setMenu]=useState(false);
 const [screen,setScreen]=useState('home'); // 'home' | 'mem'
 const [cartOpen,setCartOpen]=useState(false);
 const [roomOpen,setRoomOpen]=useState(false);
 const [restId,setRestId]=useState(null);
 const [st,setSt]=useState({cart:[],cartRest:null});
 const [code,setCode]=useState(null);
 const [toast,setToast]=useState('');
 const [heroQ,setHeroQ]=useState('');
 const [q,setQ]=useState('');
 const [f,setF]=useState('All');
 const [shown,setShown]=useState(12);
 const scroll=useRef(null);const ys=useRef({});
 const tRef=useRef(null);
 const stRef=useRef(st);stRef.current=st;
 const lastSent=useRef('');

 useEffect(()=>{
  sb.auth.getSession().then(({data})=>setUser(data.session?data.session.user:null));
  const {data:{subscription}}=sb.auth.onAuthStateChange((_e,ses)=>setUser(ses?ses.user:null));
  return ()=>subscription.unsubscribe()},[]);

 useEffect(()=>{
  if(!user){setMyPlan(null);return}
  sb.from('memberships').select('plan').eq('user_id',user.id).maybeSingle().then(({data})=>setMyPlan(data?data.plan:null));
 },[user]);

 // Shared room: keeps the cart in sync between phones that use the same code.
 useEffect(()=>{if(!code)return;const t=setInterval(async()=>{
  const{data}=await sb.from('rooms').select('state').eq('code',code).maybeSingle();
  if(data){const j=JSON.stringify(data.state);if(j!==JSON.stringify(stRef.current)&&j!==lastSent.current){setSt({cart:[],cartRest:null,...data.state})}
   if(j===JSON.stringify(stRef.current))lastSent.current=''}},1500);return()=>clearInterval(t)},[code]);

 const flash=m=>{setToast(m);clearTimeout(tRef.current);tRef.current=setTimeout(()=>setToast(''),2600)};
 const push=ns=>{setSt(ns);if(!code)return;const j=JSON.stringify(ns);lastSent.current=j;
  sb.from('rooms').update({state:ns,updated_at:new Date().toISOString()}).eq('code',code)};

 const cartN=st.cart.reduce((a,c)=>a+c.q,0);
 const cartTotal=st.cart.reduce((a,c)=>a+c.p*c.q,0);
 const list=useMemo(()=>R.filter(r=>(f==='All'||r.cat===f)&&(!q||(r.name+r.area+r.cat+CATS[r.cat][1].map(m=>m[0]).join(' ')).toLowerCase().includes(q.toLowerCase()))),[f,q]);

 const openAuth=(m,reason=null,wait=0)=>{setMenu(false);setAuthReason(reason);setTimeout(()=>setAuth(m),menu?350:wait)};
 const goTo=k=>{setMenu(false);setScreen('home');setTimeout(()=>{scroll.current&&scroll.current.scrollTo({y:k==='top'?0:(ys.current[k]||0),animated:true})},350)};
 const openMembership=()=>{setMenu(false);setScreen('mem')};
 const openCart=()=>{setMenu(false);setCartOpen(true)};
 const findFood=()=>{setQ(heroQ.trim());setF('All');setShown(12);goTo('rest')};
 const pickCat=key=>{setQ('');setF(key);setShown(12);goTo('rest')};
 const logout=()=>{setMenu(false);sb.auth.signOut()};
 const leaveRoom=()=>{Alert.alert('Leave room?','You can rejoin later with code '+code+'.',[{text:'Stay',style:'cancel'},{text:'Leave',style:'destructive',onPress:()=>setCode(null)}])};

 const addItem=(r,m)=>{
  const cur=stRef.current;
  const doAdd=()=>{const cart=(cur.cartRest===r.id?cur.cart:[]).map(c=>({...c}));const x=cart.find(i=>i.n===m[0]);if(x)x.q++;else cart.push({n:m[0],p:m[1],q:1});push({cart,cartRest:r.id});flash(m[0]+' added')};
  if(cur.cart.length&&cur.cartRest!==r.id)Alert.alert('New order?','Your order has items from '+R[cur.cartRest].name+'.',[{text:'Cancel',style:'cancel'},{text:'Start new',onPress:doAdd}]);else doAdd()};
 const changeQty=(i,d)=>{const cur=stRef.current;const cart=cur.cart.map(c=>({...c}));cart[i].q+=d;const next=cart.filter(c=>c.q>0);push({cart:next,cartRest:next.length?cur.cartRest:null})};

 const placeOrder=async()=>{
  if(!user){openAuth('login','Log in to place your order.',400);setCartOpen(false);return}
  const cur=stRef.current;
  const{error}=await sb.from('orders').insert({user_id:user.id,restaurant:R[cur.cartRest].name,items:cur.cart,total:cur.cart.reduce((a,c)=>a+c.q*c.p,0)});
  if(error)return flash('Could not place order: '+error.message);
  push({cart:[],cartRest:null});setCartOpen(false);flash('Order placed! Your food is on the way 🛵')};

 const joinPlan=async p=>{
  if(!user){openAuth('login','Log in or sign up to join Haven Membership.');return}
  const{error}=await sb.from('memberships').upsert({user_id:user.id,plan:p,billing:'monthly'},{onConflict:'user_id'});
  if(error)return flash('Could not join: '+error.message);
  setMyPlan(p);flash('Welcome to Haven '+p+'!')};

 const nav=<>
  <MenuSheet open={menu} onClose={()=>setMenu(false)} user={user} cartN={cartN} goTo={goTo} openMembership={openMembership} openCart={openCart}
   openAuth={openAuth} logout={logout} code={code} leaveRoom={()=>{setMenu(false);setTimeout(leaveRoom,350)}} openRoom={()=>{setMenu(false);setTimeout(()=>setRoomOpen(true),350)}}/>
  <AuthModal mode={auth} setMode={setAuth} reason={authReason} onClose={()=>{setAuth(null);setAuthReason(null)}}/>
  <RoomModal open={roomOpen} onClose={()=>setRoomOpen(false)} code={code} onLeave={leaveRoom}
   onJoined={(c,state)=>{setSt({cart:[],cartRest:null,...state});setCode(c);setRoomOpen(false)}}/>
  <CartModal open={cartOpen} onClose={()=>setCartOpen(false)} st={st} total={cartTotal} changeQty={changeQty} placeOrder={placeOrder}/>
  <RestModal id={restId} onClose={()=>setRestId(null)} addItem={addItem}/>
 </>;

 return <SafeAreaView style={{flex:1,backgroundColor:'#fff'}}><StatusBar style="dark"/>
  <View style={s.top}>
   <TouchableOpacity onPress={()=>goTo('top')} accessibilityLabel="FoodHaven home"><Text style={s.logo}>Food<Text style={{color:C.d}}>Haven</Text></Text></TouchableOpacity>
   <Burger onPress={()=>setMenu(true)} n={cartN} color={C.d}/>
  </View>

  {screen==='mem'
   ?<Membership myPlan={myPlan} join={joinPlan} back={()=>setScreen('home')}/>
   :<ScrollView ref={scroll} contentContainerStyle={{paddingBottom:40}} showsVerticalScrollIndicator={false}>
     {/* Hero */}
     <View style={s.hero}>
      <View style={s.heroPill}><Text style={s.heroPillT}>{user?`👋 Welcome back, ${nameOf(user)}`:'🛵 Delivered in about 25 min'}</Text></View>
      <Text style={s.hTitle}>Order with ease and satisfy your craving for authentic Nigerian dishes in minutes.</Text>
      <Text style={s.hSub}>Order from the best restaurants and kitchens around you. Fresh, hot and at your doorstep.</Text>
      <View style={s.heroSearch}>
       <TextInput value={heroQ} onChangeText={setHeroQ} placeholder="Enter your delivery address" placeholderTextColor="#8aa0b0"
        style={s.heroSearchIn} returnKeyType="search" onSubmitEditing={findFood}/>
       <TouchableOpacity style={s.findBtn} onPress={findFood}><Text style={s.findT}>Find food</Text></TouchableOpacity>
      </View>
      <View style={s.art}>
       <Image source={require('./assets/welcome.jpg')} style={StyleSheet.absoluteFill} resizeMode="cover"/>
       <View style={[s.chip2,{top:16,left:14}]}><Text style={s.chip2T}>🛵 Rider on the way</Text></View>
       <View style={[s.chip2,{top:74,right:14,backgroundColor:C.l}]}><Text style={s.chip2T}>⏱ 25 min</Text></View>
       <View style={[s.chip2,{bottom:16,left:14}]}><Text style={s.chip2T}>⭐ 4.9 · Top rated</Text></View>
      </View>
     </View>

     {/* Stats */}
     <View style={s.stats}>{[['500+','Partner restaurants'],['50k+','Happy customers'],['25 min','Avg. delivery'],['24/7','Support']].map(([a,b])=>
      <View key={a} style={s.stat}><Text style={s.statN}>{a}</Text><Text style={s.statL}>{b}</Text></View>)}</View>

     {/* Categories */}
     <Text style={s.sec}>What are you craving?</Text>
     <Text style={s.secSub}>Browse by category.</Text>
     <View style={s.cats}>{TILES.map(([label,key])=>
      <TouchableOpacity key={key} style={s.cat} onPress={()=>pickCat(key)} accessibilityLabel={'Browse '+label}>
       <Image source={imgSrc(CATS[key][0])} style={s.catI}/><Text style={s.catT}>{label}</Text></TouchableOpacity>)}</View>

     {/* How it works */}
     <View onLayout={e=>{ys.current.how=e.nativeEvent.layout.y}}>
      <Text style={s.sec}>Order in three steps</Text>
      <Text style={s.secSub}>Simple, quick and reliable.</Text>
      {STEPS.map(([t,d],i)=><View key={t} style={s.step}>
       <View style={s.stepN}><Text style={s.stepNT}>{i+1}</Text></View>
       <View style={{flex:1}}><Text style={s.stepH}>{t}</Text><Text style={s.stepP}>{d}</Text></View></View>)}
     </View>

     {/* Restaurants */}
     <View onLayout={e=>{ys.current.rest=e.nativeEvent.layout.y}}>
      <Text style={s.sec}>Restaurants in Lagos</Text>
      <Text style={s.secSub}>Pick your craving, choose a restaurant, and order in a few taps.</Text>
      <View style={s.searchBox}>
       <Ionicons name="search" size={18} color={C.m}/>
       <TextInput value={q} onChangeText={v=>{setQ(v);setShown(12)}} placeholder="Search restaurants, areas or dishes" placeholderTextColor="#8aa0b0" style={s.searchIn}/>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:20,gap:8,marginBottom:16}}>
       {['All',...Object.keys(CATS)].map(c=><TouchableOpacity key={c} onPress={()=>{setF(c);setShown(12)}} style={[s.fc,f===c&&s.fcOn]}>
        <Text style={[s.fcT,f===c&&{color:'#fff'}]}>{c}</Text></TouchableOpacity>)}
      </ScrollView>
      <View style={s.grid}>{list.slice(0,shown).map(r=>
       <TouchableOpacity key={r.id} style={s.rc} onPress={()=>setRestId(r.id)} activeOpacity={0.9}>
        <Image source={imgSrc(r.img)} style={s.rcImg}/>
        <View style={s.rcTag}><Text style={s.rcTagT}>{r.cat}</Text></View>
        <View style={s.rcBody}>
         <Text style={s.rcName} numberOfLines={1}>{r.name}</Text>
         <Text style={s.rcArea} numberOfLines={1}>📍 {r.area}, Lagos</Text>
         <View style={s.rcMeta}><Text style={s.rcMetaT}>⏱ {r.mins} min</Text><Text style={s.rcMetaT}>★ {r.rating}</Text></View>
         <Text style={s.rcFee} numberOfLines={1}>{r.fee?'Delivery '+naira(r.fee):'Free delivery'}</Text>
        </View>
       </TouchableOpacity>)}
      </View>
      {list.length===0&&<Text style={s.empty}>No restaurants found. Try another search.</Text>}
      {list.length>shown&&<TouchableOpacity style={s.more} onPress={()=>setShown(x=>x+12)}><Text style={s.moreT}>Show more restaurants</Text></TouchableOpacity>}
     </View>

     {/* Membership teaser */}
     <TouchableOpacity activeOpacity={0.9} onPress={openMembership} style={s.promo}>
      <View style={{flex:1}}>
       <Text style={s.promoK}>HAVEN MEMBERSHIP</Text>
       <Text style={s.promoT}>Hungry for less? Free delivery on every order.</Text>
       <Text style={s.promoS}>Plans from {naira(1500)}/month</Text>
      </View>
      <View style={s.promoIc}><Ionicons name="arrow-forward" size={22} color="#fff"/></View>
     </TouchableOpacity>

     {/* Partner */}
     <View style={s.cta} onLayout={e=>{ys.current.partner=e.nativeEvent.layout.y}}>
      <Text style={s.ctaT}>Hungry? Or want to earn?</Text>
      <Text style={s.ctaP}>Download FoodHaven to order, or partner with us as a restaurant or rider.</Text>
      <TouchableOpacity style={s.ctaBtn} onPress={()=>user?flash('You are already signed in ✓'):openAuth('signup')}>
       <Text style={s.ctaBtnT}>Join FoodHaven</Text></TouchableOpacity>
     </View>

     {/* Footer */}
     <View style={s.foot}>
      <Text style={s.footLogo}>Food<Text style={{color:'#fff'}}>Haven</Text></Text>
      <Text style={s.footP}>Great food, delivered fast.</Text>
      <Text style={s.copy}>© 2026 FoodHaven. All rights reserved.</Text>
     </View>
    </ScrollView>}

  {/* Floating order button, same as the website */}
  {cartN>0&&screen==='home'&&<TouchableOpacity style={s.cartBtn} onPress={openCart} activeOpacity={0.9}>
   <Text style={s.cartBtnT}>View order</Text><View style={s.cartN}><Text style={s.cartNT}>{cartN}</Text></View></TouchableOpacity>}

  {toast!==''&&<View style={s.toast} pointerEvents="none"><Text style={s.toastT}>{toast}</Text></View>}
  {nav}
 </SafeAreaView>;
}

function Burger({onPress,n,color}){
 return <TouchableOpacity onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel="Open menu" style={s.burger}>
  {[0,1,2].map(i=><View key={i} style={{width:24,height:2.5,borderRadius:2,backgroundColor:color,marginVertical:2.5}}/>)}
  {n>0&&<View style={s.badge}><Text style={s.badgeT}>{n}</Text></View>}
 </TouchableOpacity>;
}

function MenuSheet({open,onClose,user,cartN,goTo,openMembership,openCart,openAuth,logout,code,leaveRoom,openRoom}){
 const items=[['top','home-outline','Home'],['how','list-outline','How it works'],['rest','restaurant-outline','Restaurants'],['mem','star-outline','Haven Membership'],['partner','people-outline','Partner']];
 const act=k=>k==='mem'?openMembership():goTo(k);
 return <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
  <View style={{flex:1}}>
   <Pressable style={[StyleSheet.absoluteFill,{backgroundColor:'rgba(7,19,29,0.5)'}]} onPress={onClose} accessibilityLabel="Close menu"/>
   <SafeAreaView pointerEvents="box-none" style={{alignItems:'flex-end'}}>
    <ScrollView style={s.menu}>
     <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:6}}>
      <Text style={{fontWeight:'800',fontSize:18,color:C.d}}>Menu</Text>
      <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Close menu"><Ionicons name="close" size={24} color={C.m}/></TouchableOpacity></View>
     {user?<View style={s.acct}><View style={s.avatar}><Text style={{color:'#fff',fontWeight:'800'}}>{nameOf(user)[0].toUpperCase()}</Text></View>
       <View style={{flex:1}}><Text style={{fontWeight:'700',color:C.d}} numberOfLines={1}>{nameOf(user)}</Text><Text style={{color:C.m,fontSize:12}} numberOfLines={1}>{user.email}</Text></View>
       <TouchableOpacity onPress={logout} hitSlop={8}><Text style={{color:C.g,fontWeight:'700'}}>Log out</Text></TouchableOpacity></View>
      :<View style={{flexDirection:'row',gap:8,marginVertical:6}}>
       <TouchableOpacity style={[s.aBtn,{borderWidth:1.5,borderColor:C.d}]} onPress={()=>openAuth('login')}><Text style={{fontWeight:'700',color:C.d}}>Log in</Text></TouchableOpacity>
       <TouchableOpacity style={[s.aBtn,{backgroundColor:C.d}]} onPress={()=>openAuth('signup')}><Text style={{fontWeight:'700',color:'#fff'}}>Sign up</Text></TouchableOpacity></View>}
     {items.map(([k,ic,l])=><TouchableOpacity key={k} onPress={()=>act(k)} style={s.mItem}>
      <Ionicons name={ic} size={20} color={C.d} style={{width:32}}/><Text style={s.mItemT}>{l}</Text></TouchableOpacity>)}
     <TouchableOpacity onPress={openCart} style={s.mItem}>
      <Ionicons name="bag-handle-outline" size={20} color={C.d} style={{width:32}}/><Text style={s.mItemT}>Your order{cartN?` (${cartN})`:''}</Text></TouchableOpacity>
     <View style={{height:1,backgroundColor:'#e3eef6',marginVertical:12}}/>
     <Text style={{color:C.m,fontSize:13}}>Share your screen with a room code</Text>
     {code
      ?<><Text style={s.menuCode}>{code}</Text>
        <TouchableOpacity onPress={leaveRoom} style={{marginTop:8,paddingVertical:4}}><Text style={{color:'#c62828',fontWeight:'700'}}>Leave room</Text></TouchableOpacity></>
      :<TouchableOpacity onPress={openRoom} style={[s.aBtn,{borderWidth:1.5,borderColor:C.d,marginTop:8,flex:0,paddingVertical:12}]}>
        <Text style={{fontWeight:'700',color:C.d}}>Room code…</Text></TouchableOpacity>}
     <Text style={{color:'#9aaebd',fontSize:11,marginTop:12}}>Fried rice photo: Johnnybam, CC BY-SA 4.0 (Wikimedia Commons)</Text>
    </ScrollView>
   </SafeAreaView>
  </View>
 </Modal>;
}

function RoomModal({open,onClose,code,onJoined,onLeave}){
 const [v,setV]=useState('');const [msg,setMsg]=useState('');
 const create=async()=>{setMsg('');const c=newCode();const{error}=await sb.from('rooms').insert({code:c,state:{cart:[],cartRest:null}});
  if(error)return setMsg(error.message);setV('');onJoined(c,{})};
 const join=async()=>{setMsg('');const c=v.trim().toUpperCase();if(c.length!==6)return setMsg('Enter the 6-character code');
  const{data,error}=await sb.from('rooms').select('state').eq('code',c).maybeSingle();
  if(error)return setMsg(error.message);if(!data)return setMsg('Code not found');setV('');onJoined(c,data.state)};
 return <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
  <ScrollView contentContainerStyle={{padding:24}}>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
    <Text style={s.h2}>Share your screen</Text>
    <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Close"><Ionicons name="close" size={26} color={C.d}/></TouchableOpacity></View>
   {code?<>
    <Text style={{color:C.m}}>Anyone who enters this code sees the same cart and restaurant.</Text>
    <Text style={s.roomCode}>{code}</Text>
    <TouchableOpacity style={[s.btn,s.out]} onPress={onLeave}><Text style={{fontWeight:'700',color:'#c62828'}}>Leave room</Text></TouchableOpacity>
   </>:<>
    <Text style={{color:C.m,marginBottom:14}}>Create a code and share it, or enter a code to join someone else's screen.</Text>
    <TouchableOpacity style={s.btn} onPress={create}><Text style={s.btnT}>Create new code</Text></TouchableOpacity>
    <Text style={{textAlign:'center',color:C.m,marginVertical:18}}>or enter a code</Text>
    <TextInput value={v} onChangeText={setV} autoCapitalize="characters" maxLength={6} placeholder="ABC234" style={s.input}/>
    <TouchableOpacity style={[s.btn,{backgroundColor:C.g,marginTop:12}]} onPress={join}><Text style={s.btnT}>Join with code</Text></TouchableOpacity>
    {!!msg&&<Text style={{color:'#c62828',textAlign:'center',marginTop:12}}>{msg}</Text>}
   </>}
  </ScrollView>
 </Modal>;
}

function RestModal({id,onClose,addItem}){
 const r=id!=null?R[id]:null;
 return <Modal visible={!!r} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
  {r&&<ScrollView>
   <View>
    <Image source={imgSrc(r.img)} style={{height:220,width:'100%'}}/>
    <TouchableOpacity onPress={onClose} style={s.xBtn} accessibilityLabel="Close"><Ionicons name="close" size={22} color={C.d}/></TouchableOpacity>
   </View>
   <View style={{padding:20}}>
    <Text style={s.rmName}>{r.name}</Text>
    <Text style={s.rmInfo}>★ {r.rating} · {r.cat} · {r.area}, Lagos · {r.mins} min · {r.fee?'Delivery '+naira(r.fee):'Free delivery'}</Text>
    {menuOf(r).map(m=><View key={m[0]} style={s.mi}>
     <View style={{flex:1}}><Text style={{fontWeight:'700',color:C.d}}>{m[0]}</Text><Text style={{color:C.m}}>{naira(m[1])}</Text></View>
     <TouchableOpacity style={[s.btn,{paddingVertical:8,paddingHorizontal:18}]} onPress={()=>addItem(r,m)}><Text style={s.btnT}>Add</Text></TouchableOpacity></View>)}
    <TouchableOpacity style={[s.btn,s.out,{marginTop:20}]} onPress={onClose}><Text style={{fontWeight:'700',color:C.d}}>Close</Text></TouchableOpacity>
   </View>
  </ScrollView>}
 </Modal>;
}

function CartModal({open,onClose,st,total,changeQty,placeOrder}){
 const from=st.cartRest!=null?R[st.cartRest]:null;
 return <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
  <ScrollView contentContainerStyle={{padding:24,paddingBottom:40}}>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:6}}>
    <Text style={s.h2}>Your order</Text>
    <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Close"><Ionicons name="close" size={26} color={C.d}/></TouchableOpacity></View>
   {from&&<Text style={{color:C.m,marginBottom:6}}>From {from.name}</Text>}
   {st.cart.length===0&&<Text style={{color:C.m,marginTop:10}}>Your cart is empty.</Text>}
   {st.cart.map((c,i)=><View key={c.n} style={s.mi}>
    <View style={{flex:1}}><Text style={{fontWeight:'700',color:C.d}}>{c.n}</Text><Text style={{color:C.m}}>{naira(c.p)}</Text></View>
    <View style={s.qty}>
     <TouchableOpacity style={s.q} onPress={()=>changeQty(i,-1)}><Text style={s.qT}>−</Text></TouchableOpacity>
     <Text style={s.qN}>{c.q}</Text>
     <TouchableOpacity style={s.q} onPress={()=>changeQty(i,1)}><Text style={s.qT}>+</Text></TouchableOpacity></View></View>)}
   {st.cart.length>0&&<>
    <View style={s.totRow}><Text style={s.totL}>Total</Text><Text style={s.totV}>{naira(total)}</Text></View>
    <TouchableOpacity style={s.btn} onPress={placeOrder}><Text style={s.btnT}>Place order</Text></TouchableOpacity>
    <TouchableOpacity style={[s.btn,s.out,{marginTop:10}]} onPress={onClose}><Text style={{fontWeight:'700',color:C.d}}>Keep browsing</Text></TouchableOpacity></>}
  </ScrollView>
 </Modal>;
}

function Membership({myPlan,join,back}){
 return <ScrollView contentContainerStyle={{padding:20,paddingBottom:40}}>
  <TouchableOpacity onPress={back} style={{marginBottom:14}}><Text style={{color:C.g,fontWeight:'700',fontSize:16}}>← Back to home</Text></TouchableOpacity>
  <View style={s.mem}>
   <Text style={s.eyebrow}>PARTNER & REWARDS</Text>
   <Text style={s.memH}>Haven Membership</Text>
   <Text style={s.memLead}>Eat more, pay less. Join Haven Membership for free delivery, member-only deals and priority support from Lagos' favourite kitchens.</Text>
   <View style={s.perks}>{PERKS.map(([ic,t,d])=><View key={t} style={s.perk}>
    <Ionicons name={ic} size={26} color={C.l}/><Text style={s.perkT}>{t}</Text><Text style={s.perkD}>{d}</Text></View>)}</View>
  </View>
  {!!myPlan&&<Text style={s.mStatus}>You are a Haven {myPlan} member 🎉</Text>}
  {PLANS.map(p=>{const on=myPlan===p.n;return <View key={p.n} style={[s.plan,p.pop&&s.planPop]}>
   {p.pop&&<View style={s.planBadge}><Text style={s.planBadgeT}>MOST POPULAR</Text></View>}
   <Text style={s.planN}>{p.n}</Text>
   <Text style={s.planPr}>{naira(p.p)}<Text style={s.planPrS}> /month</Text></Text>
   <Text style={s.planDe}>{p.de}</Text>
   {p.f.map(x=><View key={x} style={s.planLi}><Ionicons name="checkmark-circle" size={18} color={C.g}/><Text style={s.planLiT}>{x}</Text></View>)}
   <TouchableOpacity style={[s.btn,{marginTop:16},on&&{backgroundColor:'#22c55e'}]} onPress={()=>join(p.n)}>
    <Text style={s.btnT}>{on?'✓ Your plan':(myPlan?'Switch to ':'Join ')+p.n}</Text></TouchableOpacity></View>})}
  <Text style={s.note}>Cancel anytime. You need a FoodHaven account to join — log in or sign up first.</Text>
 </ScrollView>;
}

function AuthModal({mode,setMode,reason,onClose}){
 const [name,setName]=useState('');const [email,setEmail]=useState('');const [pw,setPw]=useState('');
 const [busy,setBusy]=useState(false);const [msg,setMsg]=useState(null); // {t,ok}
 const [showPw,setShowPw]=useState(false);
 const signup=mode==='signup';
 const switchMode=m=>{setMsg(null);setPw('');setMode(m)};
 const close=(ok=false)=>{setMsg(null);setPw('');setShowPw(false);onClose(ok===true)};
 const submit=async()=>{
  const e=email.trim();
  if(signup&&!name.trim())return setMsg({t:'Please enter your name.'});
  if(!/^\S+@\S+\.\S+$/.test(e))return setMsg({t:'Please enter a valid email.'});
  if(pw.length<6)return setMsg({t:'Password must be at least 6 characters.'});
  setBusy(true);setMsg(null);
  if(signup){
   const{data,error}=await sb.auth.signUp({email:e,password:pw,options:{data:{full_name:name.trim()}}});
   setBusy(false);
   if(error)return setMsg({t:error.message});
   if(data.session){setName('');setEmail('');close(true);return}
   setPw('');setMode('login');setMsg({ok:true,t:'Account created! Check '+e+' to confirm it, then log in here.'});
  }else{
   const{error}=await sb.auth.signInWithPassword({email:e,password:pw});
   setBusy(false);
   if(error)return setMsg({t:/confirm/i.test(error.message)?'Please confirm your email first. Check your inbox.':error.message});
   setName('');setEmail('');close(true);
  }};
 return <Modal visible={!!mode} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>close()}>
  <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1,backgroundColor:'#fff'}}>
   <ScrollView contentContainerStyle={{padding:28,paddingTop:22}} keyboardShouldPersistTaps="handled">
    <View style={{flexDirection:'row',justifyContent:'flex-end'}}><TouchableOpacity onPress={()=>close()} hitSlop={10} accessibilityLabel="Close"><Text style={{fontSize:30,color:C.m}}>×</Text></TouchableOpacity></View>
    <Text style={[s.logo,{fontSize:22}]}>Food<Text style={{color:C.d}}>Haven</Text></Text>
    <Text style={{fontSize:30,fontWeight:'800',color:C.d,marginTop:10}}>{signup?'Join FoodHaven':'Welcome back'}</Text>
    <Text style={{color:C.m,fontSize:15,marginTop:4,marginBottom:reason?12:20}}>{signup?'Create your account in seconds.':'Log in to order your favourites.'}</Text>
    {reason&&<View style={s.reason}><Text style={{fontSize:16}}>🔒</Text><Text style={{flex:1,color:C.d,fontWeight:'600'}}>{reason}</Text></View>}
    {signup&&<><Text style={s.lbl}>Full name</Text><TextInput value={name} onChangeText={setName} placeholder="Ada Okafor" autoComplete="name" textContentType="name" style={s.input}/></>}
    <Text style={s.lbl}>Email</Text>
    <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" style={s.input}/>
    <Text style={s.lbl}>Password</Text>
    <View style={[s.input,{flexDirection:'row',alignItems:'center',paddingVertical:0,paddingRight:6}]}>
     <TextInput value={pw} onChangeText={setPw} placeholder="At least 6 characters" secureTextEntry={!showPw} autoCapitalize="none" autoCorrect={false}
      autoComplete={signup?'new-password':'current-password'} textContentType={signup?'newPassword':'password'}
      style={{flex:1,fontSize:17,paddingVertical:14}} onSubmitEditing={submit} returnKeyType="go"/>
     <TouchableOpacity onPress={()=>setShowPw(v=>!v)} hitSlop={8} style={s.eye} accessibilityRole="button" accessibilityLabel={showPw?'Hide password':'Show password'}>
      <Ionicons name={showPw?'eye-off-outline':'eye-outline'} size={22} color="#111"/>
     </TouchableOpacity></View>
    {msg&&<Text style={{marginTop:14,color:msg.ok?'#15803d':'#c62828',fontWeight:'600'}}>{msg.t}</Text>}
    <TouchableOpacity style={[s.btn,{marginTop:22,opacity:busy?0.7:1}]} onPress={submit} disabled={busy}>
     {busy?<ActivityIndicator color="#fff"/>:<Text style={s.btnT}>{signup?'Create account':'Log in'}</Text>}</TouchableOpacity>
    <Text style={{textAlign:'center',marginTop:18,color:C.m}}>{signup?'Already have an account? ':'New to FoodHaven? '}
     <Text style={{color:C.g,fontWeight:'700'}} onPress={()=>switchMode(signup?'login':'signup')}>{signup?'Log in':'Create an account'}</Text></Text>
   </ScrollView>
  </KeyboardAvoidingView>
 </Modal>;
}

const s=StyleSheet.create({
 top:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingHorizontal:16,paddingVertical:10,backgroundColor:'#fff'},
 logo:{fontSize:24,fontWeight:'800',color:C.g},
 burger:{width:44,height:44,alignItems:'center',justifyContent:'center'},
 badge:{position:'absolute',top:2,right:0,minWidth:18,height:18,borderRadius:9,backgroundColor:C.g,alignItems:'center',justifyContent:'center',paddingHorizontal:4},
 badgeT:{color:'#fff',fontSize:11,fontWeight:'800'},
 // Hero
 hero:{paddingHorizontal:20,paddingTop:10,paddingBottom:8},
 heroPill:{alignSelf:'flex-start',backgroundColor:C.c,borderWidth:1,borderColor:C.l,borderRadius:99,paddingHorizontal:14,paddingVertical:7,marginBottom:14},
 heroPillT:{color:C.d,fontWeight:'700',fontSize:13},
 hTitle:{color:C.d,fontSize:30,fontWeight:'800',lineHeight:36,letterSpacing:-0.5},
 hSub:{color:C.m,fontSize:16,lineHeight:23,marginTop:12},
 heroSearch:{flexDirection:'row',alignItems:'center',backgroundColor:'#fff',borderRadius:99,padding:6,marginTop:18,shadowColor:'#000',shadowOpacity:.1,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:3},
 heroSearchIn:{flex:1,fontSize:15,paddingHorizontal:14,paddingVertical:10},
 findBtn:{backgroundColor:C.d,borderRadius:99,paddingHorizontal:18,paddingVertical:12},
 findT:{color:'#fff',fontWeight:'800'},
 art:{height:250,borderRadius:28,overflow:'hidden',marginTop:20,backgroundColor:C.d},
 chip2:{position:'absolute',backgroundColor:'#fff',borderRadius:14,paddingHorizontal:12,paddingVertical:8,shadowColor:'#000',shadowOpacity:.2,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:4},
 chip2T:{fontWeight:'700',fontSize:13,color:C.d},
 // Stats
 stats:{flexDirection:'row',flexWrap:'wrap',paddingHorizontal:16,paddingVertical:24},
 stat:{width:'50%',alignItems:'center',paddingVertical:10},
 statN:{fontSize:28,fontWeight:'800',color:C.g},
 statL:{color:C.m,fontSize:13,marginTop:2,textAlign:'center'},
 // Section titles
 sec:{fontSize:26,fontWeight:'800',color:C.d,paddingHorizontal:20,marginTop:20,letterSpacing:-0.4},
 secSub:{color:C.m,fontSize:15,paddingHorizontal:20,marginTop:4,marginBottom:16},
 // Categories
 cats:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',paddingHorizontal:20,rowGap:12},
 cat:{width:'31%',backgroundColor:C.c,borderRadius:20,paddingVertical:14,alignItems:'center'},
 catI:{width:60,height:60,borderRadius:30,backgroundColor:'#fff'},
 catT:{fontWeight:'700',color:C.d,marginTop:8,fontSize:13},
 // Steps
 step:{flexDirection:'row',gap:14,backgroundColor:C.c,borderRadius:22,padding:18,marginHorizontal:20,marginBottom:12},
 stepN:{width:40,height:40,borderRadius:20,backgroundColor:C.g,alignItems:'center',justifyContent:'center'},
 stepNT:{color:'#fff',fontWeight:'800',fontSize:16},
 stepH:{fontWeight:'800',color:C.d,fontSize:16},
 stepP:{color:C.m,marginTop:2},
 // Restaurants
 searchBox:{flexDirection:'row',alignItems:'center',gap:8,marginHorizontal:20,backgroundColor:'#fff',borderWidth:1.5,borderColor:'#d6e6f1',borderRadius:99,paddingHorizontal:16,marginBottom:12},
 searchIn:{flex:1,fontSize:15,paddingVertical:13},
 fc:{paddingHorizontal:16,paddingVertical:9,borderRadius:99,borderWidth:1.5,borderColor:'#d6e6f1',backgroundColor:'#fff'},
 fcOn:{backgroundColor:C.g,borderColor:C.g},
 fcT:{fontWeight:'700',color:C.d,fontSize:13},
 grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',paddingHorizontal:20},
 rc:{width:'48%',backgroundColor:'#fff',borderRadius:20,overflow:'hidden',marginBottom:14,shadowColor:'#0c1a26',shadowOpacity:.1,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:3},
 rcImg:{width:'100%',height:110},
 rcTag:{position:'absolute',top:8,left:8,backgroundColor:'#fff',borderRadius:99,paddingHorizontal:8,paddingVertical:3},
 rcTagT:{fontSize:10,fontWeight:'800',color:C.d},
 rcBody:{padding:10},
 rcName:{fontWeight:'800',color:C.d,fontSize:14},
 rcArea:{color:C.m,fontSize:12,marginTop:2},
 rcMeta:{flexDirection:'row',justifyContent:'space-between',marginTop:6},
 rcMetaT:{fontWeight:'700',fontSize:12,color:C.d},
 rcFee:{color:C.m,fontSize:11,marginTop:4},
 empty:{textAlign:'center',color:C.m,paddingVertical:30},
 more:{alignSelf:'center',borderWidth:2,borderColor:C.d,borderRadius:99,paddingHorizontal:22,paddingVertical:11,marginTop:4},
 moreT:{fontWeight:'800',color:C.d},
 // Membership teaser
 promo:{flexDirection:'row',alignItems:'center',gap:14,marginHorizontal:20,marginTop:26,backgroundColor:'#0c2a3f',borderRadius:24,padding:20},
 promoK:{color:C.l,fontWeight:'800',fontSize:12,letterSpacing:1},
 promoT:{color:'#fff',fontSize:18,fontWeight:'800',marginTop:4},
 promoS:{color:'#c5dbea',marginTop:4},
 promoIc:{width:46,height:46,borderRadius:23,backgroundColor:C.g,alignItems:'center',justifyContent:'center'},
 // Partner
 cta:{marginHorizontal:20,marginTop:26,backgroundColor:C.g,borderRadius:28,padding:24},
 ctaT:{color:'#fff',fontSize:24,fontWeight:'800'},
 ctaP:{color:'#e0f2fe',marginTop:8,fontSize:15,lineHeight:21},
 ctaBtn:{alignSelf:'flex-start',backgroundColor:'#fff',borderRadius:99,paddingHorizontal:20,paddingVertical:12,marginTop:16},
 ctaBtnT:{fontWeight:'800',color:C.d},
 // Footer
 foot:{backgroundColor:C.d,marginTop:30,padding:24,paddingBottom:36},
 footLogo:{fontSize:24,fontWeight:'800',color:C.l},
 footP:{color:'#cbd9e4',marginTop:8},
 copy:{color:'#8aa0b0',fontSize:12,marginTop:24},
 // Floating order button
 cartBtn:{position:'absolute',right:20,bottom:24,flexDirection:'row',alignItems:'center',backgroundColor:C.d,borderRadius:99,paddingLeft:20,paddingRight:8,paddingVertical:10,shadowColor:'#0c1a26',shadowOpacity:.35,shadowRadius:14,shadowOffset:{width:0,height:8},elevation:6},
 cartBtnT:{color:'#fff',fontWeight:'800',fontSize:15},
 cartN:{backgroundColor:C.g,borderRadius:99,minWidth:26,height:26,alignItems:'center',justifyContent:'center',marginLeft:10,paddingHorizontal:7},
 cartNT:{color:'#fff',fontWeight:'800'},
 toast:{position:'absolute',left:24,right:24,bottom:30,backgroundColor:C.d,borderRadius:14,padding:14,alignItems:'center'},
 toastT:{color:'#fff',fontWeight:'600'},
 // Menu
 menu:{marginTop:8,marginRight:12,width:280,maxHeight:'85%',backgroundColor:'#fff',borderRadius:22,padding:18,shadowColor:'#000',shadowOpacity:.25,shadowRadius:20,shadowOffset:{width:0,height:10},elevation:12},
 mItem:{flexDirection:'row',alignItems:'center',paddingVertical:12,paddingHorizontal:10,borderRadius:14,marginTop:2},
 mItemT:{fontSize:16,fontWeight:'700',color:C.d},
 aBtn:{flex:1,borderRadius:99,paddingVertical:10,alignItems:'center'},
 acct:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:C.c,borderRadius:14,padding:10,marginVertical:6},
 avatar:{width:36,height:36,borderRadius:18,backgroundColor:C.g,alignItems:'center',justifyContent:'center'},
 menuCode:{fontWeight:'800',fontSize:22,letterSpacing:3,color:C.d,marginTop:4},
 // Membership screen
 mem:{backgroundColor:'#0c2a3f',borderRadius:28,padding:22,overflow:'hidden'},
 eyebrow:{alignSelf:'flex-start',color:C.l,fontWeight:'800',fontSize:12,letterSpacing:1,backgroundColor:'#ffffff1a',borderWidth:1,borderColor:'#ffffff33',borderRadius:99,paddingHorizontal:12,paddingVertical:5},
 memH:{color:'#fff',fontSize:30,fontWeight:'800',marginTop:14},
 memLead:{color:'#c5dbea',fontSize:15,lineHeight:22,marginTop:8},
 perks:{marginTop:18,gap:12},
 perk:{backgroundColor:'#ffffff10',borderWidth:1,borderColor:'#ffffff20',borderRadius:18,padding:16},
 perkT:{color:'#fff',fontWeight:'800',fontSize:16,marginTop:8},
 perkD:{color:'#b5cfe0',fontSize:13,marginTop:3},
 mStatus:{marginTop:18,textAlign:'center',fontWeight:'800',color:C.g},
 plan:{backgroundColor:'#fff',borderRadius:24,padding:22,marginTop:18,borderWidth:1,borderColor:'#e9f1f7'},
 planPop:{borderWidth:2,borderColor:C.g,backgroundColor:'#f3fbff'},
 planBadge:{position:'absolute',top:-12,alignSelf:'center',left:'30%',backgroundColor:C.g,borderRadius:99,paddingHorizontal:12,paddingVertical:4},
 planBadgeT:{color:'#fff',fontSize:11,fontWeight:'800',letterSpacing:0.8},
 planN:{fontSize:22,fontWeight:'800',color:C.d},
 planPr:{fontSize:30,fontWeight:'800',color:C.d,marginTop:6},
 planPrS:{fontSize:14,color:C.m,fontWeight:'600'},
 planDe:{color:C.m,marginTop:4,marginBottom:10},
 planLi:{flexDirection:'row',alignItems:'center',gap:8,marginTop:7},
 planLiT:{color:C.d,fontSize:14,flex:1},
 note:{color:'#9fc0d6',textAlign:'center',fontSize:12,marginTop:22},
 // Shared
 btn:{backgroundColor:C.d,borderRadius:99,paddingVertical:15,alignItems:'center',paddingHorizontal:24},
 btnT:{color:'#fff',fontWeight:'700',fontSize:16},
 out:{backgroundColor:'transparent',borderWidth:2,borderColor:C.d},
 h2:{fontSize:26,fontWeight:'800',color:C.d},
 input:{borderWidth:1.5,borderColor:'#d6e6f1',borderRadius:14,padding:14,fontSize:17,backgroundColor:'#fff'},
 mi:{flexDirection:'row',alignItems:'center',paddingVertical:14,borderTopWidth:1,borderColor:'#e3eef6'},
 qty:{flexDirection:'row',alignItems:'center',gap:10},
 q:{width:30,height:30,borderRadius:15,borderWidth:1.5,borderColor:'#cfe2ef',alignItems:'center',justifyContent:'center'},
 qT:{fontSize:16,fontWeight:'700',color:C.d},
 qN:{minWidth:20,textAlign:'center',fontWeight:'700',color:C.d},
 totRow:{flexDirection:'row',justifyContent:'space-between',marginVertical:18},
 totL:{fontSize:18,fontWeight:'800',color:C.d},
 totV:{fontSize:18,fontWeight:'800',color:C.d},
 roomCode:{fontWeight:'800',fontSize:34,letterSpacing:4,color:C.d,marginVertical:20,textAlign:'center'},
 xBtn:{position:'absolute',top:14,right:14,backgroundColor:'#fff',borderRadius:99,width:38,height:38,alignItems:'center',justifyContent:'center'},
 rmName:{fontSize:26,fontWeight:'800',color:C.d},
 rmInfo:{color:C.m,marginTop:4,marginBottom:10},
 lbl:{fontWeight:'700',color:C.d,marginTop:14,marginBottom:6},
 eye:{padding:8},
 reason:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:C.c,borderWidth:1,borderColor:C.l,borderRadius:14,padding:12,marginBottom:6}});
