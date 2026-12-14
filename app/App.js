import React,{useState,useEffect,useRef,useMemo} from 'react';
import {View,Text,TextInput,TouchableOpacity,FlatList,Image,Modal,Pressable,ScrollView,SafeAreaView,StyleSheet,Alert,AppState,KeyboardAvoidingView,Platform,ActivityIndicator} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Ionicons} from '@expo/vector-icons';
import {createClient} from '@supabase/supabase-js';
import {CATS,R,B,naira,menuOf} from './data';

const sb=createClient('https://yhylstqjturkbboqeftq.supabase.co','sb_publishable_uKD-SABWOD7cYJFvg0sOLw_JyalsiX7',
 {auth:{storage:AsyncStorage,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false}});
// Keep the login token fresh only while the app is open.
AppState.addEventListener('change',st=>{if(st==='active')sb.auth.startAutoRefresh();else sb.auth.stopAutoRefresh()});
const nameOf=u=>u?((u.user_metadata&&u.user_metadata.full_name)||u.email.split('@')[0]):'';
const C={g:'#0ea5e9',d:'#0c1a26',l:'#bae6fd',c:'#f0f9ff',m:'#587184'};
const PLANS=[['Silver',1500,['Free delivery on 4 orders / month','5% off selected restaurants','1x Haven Points','Standard support']],
['Gold',3500,['Free delivery on all orders','10% off selected restaurants','2x Haven Points','Member-only weekly deals','Priority support']],
['Platinum',6500,['Free delivery, no minimum','15% off selected restaurants','3x Haven Points','Free monthly dessert or drink','Dedicated 24/7 concierge']]];
// Bundled photos used instead of remote ones. Fried rice: "Nigerian Fried Rice" by Johnnybam, CC BY-SA 4.0,
// https://commons.wikimedia.org/wiki/File:Nigerian_Fried_Rice.jpg (cropped)
const LOCAL_IMG={friedrice:require('./assets/friedrice.jpg')};
const imgSrc=k=>LOCAL_IMG[k]||{uri:B+k+'.jpg'};
const newCode=()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<6;i++)s+=a[Math.floor(Math.random()*a.length)];return s};

export default function App(){
 const [menu,setMenu]=useState(false);
 const [user,setUser]=useState(null);
 const [auth,setAuth]=useState(null); // 'login' | 'signup' | null
 useEffect(()=>{
  sb.auth.getSession().then(({data})=>setUser(data.session?data.session.user:null));
  const {data:{subscription}}=sb.auth.onAuthStateChange((_e,ses)=>setUser(ses?ses.user:null));
  return ()=>subscription.unsubscribe()},[]);
 const [code,setCode]=useState(null);
 const [st,setSt]=useState({rest:null,cart:[],plan:null});
 const [tab,setTab]=useState('home');
 const [authReason,setAuthReason]=useState(null);
 const pending=useRef(null); // locked tab the user wanted before logging in
 // Only Home is open to signed-out users. Logging in opens the tab they asked for; logging out goes back Home.
 useEffect(()=>{
  if(user&&pending.current){setTab(pending.current);pending.current=null}
  if(!user){setTab('home')}
 },[user]);
 const [browse,setBrowse]=useState({cat:null,q:'',k:0}); // filters the dashboard hands to Restaurants
 const stRef=useRef(st);stRef.current=st;
 const lastSent=useRef('');
 const push=async ns=>{setSt(ns);const j=JSON.stringify(ns);lastSent.current=j;
  await sb.from('rooms').update({state:ns,updated_at:new Date().toISOString()}).eq('code',code)};
 useEffect(()=>{if(!code)return;const t=setInterval(async()=>{
  const{data}=await sb.from('rooms').select('state').eq('code',code).maybeSingle();
  if(data){const j=JSON.stringify(data.state);if(j!==JSON.stringify(stRef.current)&&j!==lastSent.current){setSt({rest:null,cart:[],plan:null,...data.state})}
   if(j===JSON.stringify(stRef.current))lastSent.current=''}},1500);return()=>clearInterval(t)},[code]);
 if(!code)return <CodeScreen onJoin={(c,s)=>{setSt({rest:null,cart:[],plan:null,...s});setTab('home');setCode(c)}}/>;
 const n=user?st.cart.reduce((a,c)=>a+c.q,0):0;
 const LABEL={rest:'restaurants',cart:'your order',mem:'membership'};
 const openAuth=(m,reason=null)=>{setMenu(false);setAuthReason(reason);setTimeout(()=>setAuth(m),menu?350:0)};
 const go=k=>{
  if(k!=='home'&&!user){pending.current=k;openAuth('login','Log in or create an account to see '+LABEL[k]+'.');return}
  if(k==='rest')setBrowse(b=>({cat:null,q:'',k:b.k+1}));
  setTab(k);setMenu(false)};
 const openCat=c=>{setBrowse(b=>({cat:c,q:'',k:b.k+1}));setTab('rest')};
 const search=q=>{setBrowse(b=>({cat:null,q,k:b.k+1}));setTab('rest')};
 const openRest=id=>{setBrowse(b=>({cat:null,q:'',k:b.k+1}));push({...st,rest:id});setTab('rest')};
 const leave=()=>{setMenu(false);setTimeout(()=>Alert.alert('Leave room?','You can rejoin later with code '+code+'.',[{text:'Stay'},{text:'Leave',style:'destructive',onPress:()=>setCode(null)}]),350)};
 const logout=()=>{setMenu(false);pending.current=null;sb.auth.signOut()};
 const nav=<><NavMenu open={menu} onClose={()=>setMenu(false)} tab={tab} go={go} n={n} code={code} leave={leave} user={user} openAuth={openAuth} logout={logout}/>
  <AuthModal mode={auth} setMode={setAuth} reason={authReason} onClose={ok=>{setAuth(null);if(!ok)pending.current=null}}/></>;
 if(!user)return <View style={{flex:1}}><HomeHero onMenu={()=>setMenu(true)} n={n} user={user} openAuth={openAuth} logout={logout}/>{nav}</View>;
 if(tab==='home')return <View style={{flex:1}}><Dashboard user={user} st={st} n={n} onMenu={()=>setMenu(true)} open={go} openCat={openCat} openRest={openRest} search={search}/>{nav}</View>;
 return <SafeAreaView style={{flex:1,backgroundColor:'#fff'}}><StatusBar style="dark"/>
  <View style={s.top}><TouchableOpacity onPress={()=>setTab('home')}><Text style={s.logo}>Food<Text style={{color:C.d}}>Haven</Text></Text></TouchableOpacity>
   <Burger onPress={()=>setMenu(true)} n={n} color={C.d}/></View>
  <View style={{flex:1}}>{tab==='rest'?<Restaurants key={browse.k} st={st} push={push} initCat={browse.cat} initQ={browse.q}/>:tab==='cart'?<Cart st={st} push={push}/>:<Member st={st} push={push}/>}</View>
  {nav}
 </SafeAreaView>;
}

function Burger({onPress,n,color}){
 return <TouchableOpacity onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel="Open menu" style={s.burger}>
  {[0,1,2].map(i=><View key={i} style={{width:24,height:2.5,borderRadius:2,backgroundColor:color,marginVertical:2.5}}/>)}
  {n>0&&<View style={s.badge}><Text style={s.badgeT}>{n}</Text></View>}
 </TouchableOpacity>;
}

function NavMenu({open,onClose,tab,go,n,code,leave,user,openAuth,logout}){
 const items=[['home','🏠','Home'],['rest','🍽️','Restaurants'],['cart','🛍️','Order'+(n?` (${n})`:'')],['mem','⭐','Membership']];
 return <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
  <View style={{flex:1}}>
   <Pressable style={[StyleSheet.absoluteFill,{backgroundColor:'rgba(7,19,29,0.5)'}]} onPress={onClose} accessibilityLabel="Close menu"/>
   <SafeAreaView pointerEvents="box-none" style={{alignItems:'flex-end'}}>
    <View style={s.menu}>
     <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:6}}>
      <Text style={{fontWeight:'800',fontSize:18,color:C.d}}>Menu</Text>
      <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Close menu"><Text style={{fontSize:28,lineHeight:30,color:C.m}}>×</Text></TouchableOpacity></View>
     {user?<View style={s.acct}><View style={s.avatar}><Text style={{color:'#fff',fontWeight:'800'}}>{nameOf(user)[0].toUpperCase()}</Text></View>
       <View style={{flex:1}}><Text style={{fontWeight:'700',color:C.d}} numberOfLines={1}>{nameOf(user)}</Text><Text style={{color:C.m,fontSize:12}} numberOfLines={1}>{user.email}</Text></View>
       <TouchableOpacity onPress={logout} hitSlop={8}><Text style={{color:C.g,fontWeight:'700'}}>Log out</Text></TouchableOpacity></View>
      :<View style={{flexDirection:'row',gap:8,marginVertical:6}}>
       <TouchableOpacity style={[s.aBtn,{borderWidth:1.5,borderColor:C.d}]} onPress={()=>openAuth('login')}><Text style={{fontWeight:'700',color:C.d}}>Log in</Text></TouchableOpacity>
       <TouchableOpacity style={[s.aBtn,{backgroundColor:C.d}]} onPress={()=>openAuth('signup')}><Text style={{fontWeight:'700',color:'#fff'}}>Sign up</Text></TouchableOpacity></View>}
     {items.map(([k,ic,l])=><TouchableOpacity key={k} onPress={()=>go(k)} style={[s.mItem,tab===k&&{backgroundColor:C.c}]}>
      <Text style={{fontSize:18,width:32}}>{ic}</Text><Text style={[s.mItemT,tab===k&&{color:C.g},!user&&k!=='home'&&{color:'#9aaebd'}]}>{l}</Text>
      {!user&&k!=='home'&&<Text style={{marginLeft:'auto',fontSize:14}} accessibilityLabel="Log in required">🔒</Text>}</TouchableOpacity>)}
     {!user&&<Text style={{color:C.m,fontSize:12,marginTop:6,paddingHorizontal:4}}>Log in to unlock restaurants, ordering and membership.</Text>}
     <View style={{height:1,backgroundColor:'#e3eef6',marginVertical:12}}/>
     <Text style={{color:C.m,fontSize:13}}>Room code · share to sync screens</Text>
     <Text style={{fontWeight:'800',fontSize:22,letterSpacing:3,color:C.d,marginTop:2}}>{code}</Text>
     <TouchableOpacity onPress={leave} style={{marginTop:12,paddingVertical:6}}><Text style={{color:'#c62828',fontWeight:'700'}}>Leave room</Text></TouchableOpacity>
     <Text style={{color:'#9aaebd',fontSize:11,marginTop:10}}>Fried rice photo: Johnnybam, CC BY-SA 4.0 (Wikimedia Commons)</Text>
    </View>
   </SafeAreaView>
  </View>
 </Modal>;
}

// Signed-in home: greeting, search, quick access to every service, categories and popular picks.
function Dashboard({user,st,n,onMenu,open,openCat,openRest,search}){
 const [q,setQ]=useState('');
 const h=new Date().getHours();
 const hi=h<12?'Good morning':h<17?'Good afternoon':'Good evening';
 const total=st.cart.reduce((a,c)=>a+c.p*c.q,0);
 const popular=useMemo(()=>[...R].sort((a,b)=>b.rating-a.rating||a.mins-b.mins).slice(0,8),[]);
 const tiles=[
  ['rest','restaurant-outline','Restaurants',R.length+' places near you','#e0f2fe'],
  ['cart','bag-handle-outline','Your order',n?`${n} item${n>1?'s':''} · ${naira(total)}`:'Nothing yet','#fef3c7'],
  ['mem','star-outline','Membership',st.plan?`Haven ${st.plan}`:'Join & save','#ede9fe']];
 return <SafeAreaView style={{flex:1,backgroundColor:'#f7fbfe'}}><StatusBar style="dark"/>
  <View style={s.top}><Text style={s.logo}>Food<Text style={{color:C.d}}>Haven</Text></Text><Burger onPress={onMenu} n={n} color={C.d}/></View>
  <ScrollView contentContainerStyle={{paddingBottom:36}} showsVerticalScrollIndicator={false}>
   <View style={{paddingHorizontal:20,paddingTop:4}}>
    <Text style={{color:C.m,fontSize:16}}>{hi},</Text>
    <Text style={{fontSize:30,fontWeight:'800',color:C.d,letterSpacing:-0.5}}>{nameOf(user)} 👋</Text>
    <View style={s.search}><Ionicons name="search" size={20} color={C.m}/>
     <TextInput value={q} onChangeText={setQ} placeholder="Search dishes, restaurants, areas" placeholderTextColor="#8aa0b0"
      style={{flex:1,fontSize:16,marginLeft:10,paddingVertical:12}} returnKeyType="search" onSubmitEditing={()=>search(q.trim())}/></View>
   </View>

   <TouchableOpacity activeOpacity={0.9} onPress={()=>open('rest')} style={s.banner}>
    <Image source={require('./assets/welcome.jpg')} style={StyleSheet.absoluteFill} resizeMode="cover"/>
    <View style={[StyleSheet.absoluteFill,{backgroundColor:'rgba(7,19,29,0.55)'}]}/>
    <Text style={{color:'#bae6fd',fontWeight:'800',fontSize:12,letterSpacing:1}}>HOT & FRESH</Text>
    <Text style={{color:'#fff',fontSize:24,fontWeight:'800',marginTop:4,maxWidth:260}}>Authentic Nigerian dishes in minutes</Text>
    <View style={s.bannerBtn}><Text style={{fontWeight:'800',color:C.d}}>Order now</Text><Ionicons name="arrow-forward" size={16} color={C.d} style={{marginLeft:6}}/></View>
   </TouchableOpacity>

   <View style={{flexDirection:'row',gap:10,paddingHorizontal:20,marginTop:18}}>
    {tiles.map(([k,ic,t,sub,bg])=><TouchableOpacity key={k} activeOpacity={0.85} onPress={()=>open(k)} style={s.tile}>
     <View style={[s.tileIc,{backgroundColor:bg}]}><Ionicons name={ic} size={22} color={C.d}/></View>
     <Text style={{fontWeight:'800',color:C.d,marginTop:10}}>{t}</Text>
     <Text style={{color:C.m,fontSize:12,marginTop:2}} numberOfLines={2}>{sub}</Text></TouchableOpacity>)}
   </View>

   <Text style={s.secT}>What are you craving?</Text>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:20,gap:14}}>
    {Object.keys(CATS).map(c=><TouchableOpacity key={c} onPress={()=>openCat(c)} style={{alignItems:'center',width:74}}>
     <Image source={imgSrc(CATS[c][0])} style={s.catImg}/>
     <Text style={{fontSize:12,fontWeight:'700',color:C.d,marginTop:6,textAlign:'center'}} numberOfLines={2}>{c}</Text></TouchableOpacity>)}
   </ScrollView>

   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline',paddingRight:20}}>
    <Text style={s.secT}>Popular near you</Text>
    <Text onPress={()=>open('rest')} style={{color:C.g,fontWeight:'700'}}>See all</Text></View>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:20,gap:14}}>
    {popular.map(r=><TouchableOpacity key={r.id} activeOpacity={0.9} onPress={()=>openRest(r.id)} style={s.pop}>
     <Image source={imgSrc(r.img)} style={{height:110,width:'100%'}}/>
     <View style={s.popRt}><Text style={{color:'#fff',fontWeight:'800',fontSize:12}}>★ {r.rating}</Text></View>
     <View style={{padding:12}}><Text style={{fontWeight:'800',color:C.d}} numberOfLines={1}>{r.name}</Text>
      <Text style={{color:C.m,fontSize:12,marginTop:2}} numberOfLines={1}>{r.cat} · {r.mins} min · {r.fee?naira(r.fee):'Free delivery'}</Text></View>
    </TouchableOpacity>)}
   </ScrollView>

   {!st.plan&&<TouchableOpacity activeOpacity={0.9} onPress={()=>open('mem')} style={s.promo}>
    <View style={{flex:1}}><Text style={{color:'#bae6fd',fontWeight:'800',fontSize:12,letterSpacing:1}}>HAVEN MEMBERSHIP</Text>
     <Text style={{color:'#fff',fontSize:18,fontWeight:'800',marginTop:4}}>Free delivery on every order</Text>
     <Text style={{color:'#c5dbea',marginTop:4}}>Gold from {naira(3500)}/month</Text></View>
    <View style={[s.tileIc,{backgroundColor:C.g,width:46,height:46,borderRadius:23}]}><Ionicons name="arrow-forward" size={22} color="#fff"/></View>
   </TouchableOpacity>}
  </ScrollView>
 </SafeAreaView>;
}

function HomeHero({onMenu,n,user,openAuth,logout}){
 return <View style={{flex:1,backgroundColor:C.d}}>
  <StatusBar style="light"/>
  <Image source={require('./assets/welcome.jpg')} style={StyleSheet.absoluteFill} resizeMode="cover"/>
  <View style={[StyleSheet.absoluteFill,{backgroundColor:'rgba(7,19,29,0.35)'}]}/>
  <View style={{position:'absolute',left:0,right:0,bottom:0,height:'62%',backgroundColor:'rgba(7,19,29,0.72)'}}/>
  <SafeAreaView style={{flex:1}}>
   <View style={{flex:1,paddingHorizontal:28,paddingTop:12,paddingBottom:20,justifyContent:'space-between'}}>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginRight:-10}}>
     <Text style={[s.logo,{fontSize:28,color:'#38bdf8'}]}>Food<Text style={{color:'#fff'}}>Haven</Text></Text>
     <Burger onPress={onMenu} n={n} color="#fff"/></View>
    <View>
     <View style={s.wPill}><Text style={s.wPillT}>{user?`👋  Welcome back, ${nameOf(user)}`:'🛵  Delivered in about 25 min'}</Text></View>
     <Text style={s.wTitle}>Order with ease.</Text>
     <Text style={[s.wTitle,{color:'#38bdf8',fontSize:28,lineHeight:34,marginTop:6}]}>Satisfy your craving for authentic Nigerian dishes in minutes.</Text>
     <Text style={s.wSub}>Your favourite Lagos kitchens, hot and fresh at your door. Pick a meal, tap order, and relax.</Text>
     {user?<Text style={{color:'#9fc0d6',textAlign:'center',marginTop:14,fontSize:13}}>Signed in as {user.email} ·{' '}
       <Text onPress={logout} style={{color:'#fff',fontWeight:'700'}}>Log out</Text></Text>
      :<View style={{flexDirection:'row',gap:12,marginTop:12}}>
       <TouchableOpacity activeOpacity={0.85} style={[s.hBtn,{borderWidth:1.5,borderColor:'rgba(255,255,255,0.7)'}]} onPress={()=>openAuth('login')}><Text style={s.hBtnT}>Log in</Text></TouchableOpacity>
       <TouchableOpacity activeOpacity={0.85} style={[s.hBtn,{backgroundColor:'#fff'}]} onPress={()=>openAuth('signup')}><Text style={[s.hBtnT,{color:C.d}]}>Create account</Text></TouchableOpacity></View>}
    </View>
   </View>
  </SafeAreaView>
 </View>;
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
    <Text style={{fontSize:30,fontWeight:'800',color:C.d,marginTop:10}}>{signup?'Create your account':'Welcome back'}</Text>
    <Text style={{color:C.m,fontSize:15,marginTop:4,marginBottom:reason?12:20}}>{signup?'Join in seconds and start ordering.':'Log in to order your favourites.'}</Text>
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

function CodeScreen({onJoin}){
 const [v,setV]=useState('');const [msg,setMsg]=useState('');
 const create=async()=>{const c=newCode();const{error}=await sb.from('rooms').insert({code:c,state:{rest:null,cart:[],plan:null}});
  if(error)return setMsg(error.message);onJoin(c,{})};
 const join=async()=>{const c=v.trim().toUpperCase();if(c.length!==6)return setMsg('Enter the 6-character code');
  const{data,error}=await sb.from('rooms').select('state').eq('code',c).maybeSingle();
  if(error)return setMsg(error.message);if(!data)return setMsg('Code not found');onJoin(c,data.state)};
 return <SafeAreaView style={{flex:1,backgroundColor:C.c,justifyContent:'center',padding:28}}><StatusBar style="dark"/>
  <Text style={[s.logo,{fontSize:38}]}>Food<Text style={{color:C.d}}>Haven</Text></Text>
  <Text style={{color:C.m,fontSize:16,marginTop:8,marginBottom:34}}>Create a code and share it. Anyone who enters the same code sees the same screen.</Text>
  <TouchableOpacity style={s.btn} onPress={create}><Text style={s.btnT}>Create new code</Text></TouchableOpacity>
  <Text style={{textAlign:'center',color:C.m,marginVertical:18}}>or enter a code</Text>
  <TextInput value={v} onChangeText={setV} autoCapitalize="characters" maxLength={6} placeholder="ABC234" style={s.input}/>
  <TouchableOpacity style={[s.btn,{backgroundColor:C.g,marginTop:12}]} onPress={join}><Text style={s.btnT}>Join with code</Text></TouchableOpacity>
  <Text style={{color:'#c62828',textAlign:'center',marginTop:14}}>{msg}</Text></SafeAreaView>;
}

function Restaurants({st,push,initCat,initQ}){
 const [f,setF]=useState(initCat||'All');const [q,setQ]=useState(initQ||'');
 const cats=['All',...Object.keys(CATS)];
 const l=useMemo(()=>R.filter(r=>(f==='All'||r.cat===f)&&(!q||(r.name+r.area+r.cat+CATS[r.cat][1].map(m=>m[0]).join(' ')).toLowerCase().includes(q.toLowerCase()))),[f,q]);
 const r=st.rest!=null?R[st.rest]:null;
 return <View style={{flex:1}}>
  <FlatList data={l} keyExtractor={x=>String(x.id)} contentContainerStyle={{padding:16}}
   ListHeaderComponent={<View>
    <Text style={s.h2}>Restaurants in Lagos</Text>
    <TextInput value={q} onChangeText={setQ} placeholder="Search restaurants, areas, dishes" style={s.input}/>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginVertical:12}}>{cats.map(c=>
     <TouchableOpacity key={c} onPress={()=>setF(c)} style={[s.chip,f===c&&{backgroundColor:C.g,borderColor:C.g}]}><Text style={{fontWeight:'600',color:f===c?'#fff':C.d}}>{c}</Text></TouchableOpacity>)}</ScrollView></View>}
   renderItem={({item:x})=><TouchableOpacity style={s.card} onPress={()=>push({...st,rest:x.id})}>
    <Image source={imgSrc(x.img)} style={{height:150,width:'100%'}}/>
    <View style={{padding:14}}><Text style={{fontSize:17,fontWeight:'700'}}>{x.name}</Text>
    <Text style={{color:C.m}}>{x.cat} · {x.area}, Lagos</Text>
    <Text style={{fontWeight:'600',marginTop:6}}>★ {x.rating} · {x.mins} min · {x.fee?'Delivery '+naira(x.fee):'Free delivery'}</Text></View></TouchableOpacity>}/>
  <Modal visible={!!r} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>push({...st,rest:null})}>
   {r&&<SafeAreaView style={{flex:1}}><ScrollView>
    <Image source={imgSrc(r.img)} style={{height:200,width:'100%'}}/>
    <View style={{padding:20}}><Text style={{fontSize:26,fontWeight:'800'}}>{r.name}</Text>
    <Text style={{color:C.m,marginBottom:10}}>★ {r.rating} · {r.cat} · {r.area} · {r.mins} min</Text>
    {menuOf(r).map(m=><View key={m[0]} style={s.mi}><View style={{flex:1}}><Text style={{fontWeight:'700'}}>{m[0]}</Text><Text style={{color:C.m}}>{naira(m[1])}</Text></View>
     <TouchableOpacity style={[s.btn,{paddingVertical:8,paddingHorizontal:18}]} onPress={()=>{
      const add=()=>{const cart=[...(st.cartRest===r.id?st.cart:[])];const x=cart.find(i=>i.n===m[0]);if(x)x.q++;else cart.push({n:m[0],p:m[1],q:1});push({...st,cart,cartRest:r.id})};
      if(st.cart.length&&st.cartRest!==r.id)Alert.alert('New order?','Your order has items from '+R[st.cartRest].name+'.',[{text:'Cancel'},{text:'Start new',onPress:add}]);else add()}}><Text style={s.btnT}>Add</Text></TouchableOpacity></View>)}
    <TouchableOpacity style={[s.btn,s.out,{marginTop:20}]} onPress={()=>push({...st,rest:null})}><Text style={{fontWeight:'600'}}>Close</Text></TouchableOpacity></View></ScrollView></SafeAreaView>}
  </Modal></View>;
}

function Cart({st,push}){
 const t=st.cart.reduce((a,c)=>a+c.p*c.q,0);
 const chg=(i,d)=>{const cart=st.cart.map(c=>({...c}));cart[i].q+=d;push({...st,cart:cart.filter(c=>c.q>0)})};
 return <ScrollView contentContainerStyle={{padding:20}}><Text style={s.h2}>Your order</Text>
  {st.cartRest!=null&&st.cart.length>0&&<Text style={{color:C.m,marginBottom:10}}>From {R[st.cartRest].name}</Text>}
  {st.cart.length===0&&<Text style={{color:C.m}}>Your order is empty.</Text>}
  {st.cart.map((c,i)=><View key={c.n} style={s.mi}><View style={{flex:1}}><Text style={{fontWeight:'600'}}>{c.n}</Text><Text style={{color:C.m}}>{naira(c.p)}</Text></View>
   <TouchableOpacity style={s.q} onPress={()=>chg(i,-1)}><Text>−</Text></TouchableOpacity><Text style={{marginHorizontal:10}}>{c.q}</Text><TouchableOpacity style={s.q} onPress={()=>chg(i,1)}><Text>+</Text></TouchableOpacity></View>)}
  {st.cart.length>0&&<><Text style={{fontSize:20,fontWeight:'800',marginVertical:16}}>Total {naira(t)}</Text>
   <TouchableOpacity style={s.btn} onPress={()=>{push({...st,cart:[],cartRest:null});Alert.alert('Order placed','Your food is on the way 🛵')}}><Text style={s.btnT}>Place order</Text></TouchableOpacity></>}</ScrollView>;
}

function Member({st,push}){
 return <ScrollView contentContainerStyle={{padding:20}}><View style={{backgroundColor:'#0c2a3f',borderRadius:28,padding:22}}>
  <Text style={{color:C.l,fontWeight:'700',letterSpacing:1}}>PARTNER & REWARDS</Text>
  <Text style={{color:'#fff',fontSize:30,fontWeight:'800',marginVertical:8}}>Haven Membership</Text>
  <Text style={{color:'#c5dbea',marginBottom:18}}>Free delivery, member-only deals, Haven Points and priority support.</Text>
  {PLANS.map(([n,p,f])=>{const on=st.plan===n;return <View key={n} style={[s.plan,n==='Gold'&&{borderWidth:3,borderColor:C.g}]}>
   {n==='Gold'&&<Text style={{color:C.g,fontWeight:'800',fontSize:12}}>MOST POPULAR</Text>}
   <Text style={{fontSize:22,fontWeight:'800'}}>{n}</Text><Text style={{fontSize:30,fontWeight:'800'}}>{naira(p)}<Text style={{fontSize:14,color:C.m}}> /month</Text></Text>
   {f.map(x=><Text key={x} style={{marginTop:6}}>✓ {x}</Text>)}
   <TouchableOpacity style={[s.btn,{marginTop:14},on&&{backgroundColor:'#22c55e'}]} onPress={()=>push({...st,plan:n})}><Text style={s.btnT}>{on?'✓ Your plan':(st.plan?'Switch to ':'Join ')+n}</Text></TouchableOpacity></View>})}
  <Text style={{color:'#9fc0d6',textAlign:'center',fontSize:12}}>Cancel anytime.</Text></View></ScrollView>;
}

const s=StyleSheet.create({
 top:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingHorizontal:16,paddingVertical:10},
 logo:{fontSize:24,fontWeight:'800',color:C.g},codePill:{backgroundColor:C.l,borderRadius:99,paddingHorizontal:12,paddingVertical:6},
 tabs:{flexDirection:'row',borderTopWidth:1,borderColor:'#e3eef6'},tab:{flex:1,alignItems:'center',paddingVertical:14},tabT:{fontWeight:'700',color:C.m},
 h2:{fontSize:26,fontWeight:'800',marginBottom:12},input:{borderWidth:1.5,borderColor:'#d6e6f1',borderRadius:14,padding:14,fontSize:17,backgroundColor:'#fff'},
 chip:{paddingHorizontal:16,paddingVertical:8,borderRadius:99,borderWidth:1.5,borderColor:'#d6e6f1',marginRight:8},
 card:{borderRadius:20,overflow:'hidden',backgroundColor:'#fff',marginBottom:16,shadowColor:'#000',shadowOpacity:.1,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:3},
 btn:{backgroundColor:C.d,borderRadius:99,paddingVertical:15,alignItems:'center',paddingHorizontal:24},btnT:{color:'#fff',fontWeight:'700',fontSize:16},out:{backgroundColor:'transparent',borderWidth:2,borderColor:C.d},
 mi:{flexDirection:'row',alignItems:'center',paddingVertical:14,borderTopWidth:1,borderColor:'#e3eef6'},
 q:{width:30,height:30,borderRadius:15,borderWidth:1.5,borderColor:'#cfe2ef',alignItems:'center',justifyContent:'center'},
 plan:{backgroundColor:'#fff',borderRadius:22,padding:20,marginBottom:16},
 wPill:{alignSelf:'flex-start',backgroundColor:'rgba(255,255,255,0.14)',borderWidth:1,borderColor:'rgba(255,255,255,0.28)',borderRadius:99,paddingHorizontal:14,paddingVertical:7,marginBottom:18},
 wPillT:{color:'#fff',fontWeight:'700',fontSize:13},
 wTitle:{color:'#fff',fontSize:40,fontWeight:'800',lineHeight:46,letterSpacing:-0.5},
 wSub:{color:'#c5dbea',fontSize:16,lineHeight:23,marginTop:14,marginBottom:28},
 wBtn:{backgroundColor:C.g,borderRadius:99,paddingVertical:17,alignItems:'center',shadowColor:'#0ea5e9',shadowOpacity:.45,shadowRadius:16,shadowOffset:{width:0,height:6}},
 wBtnT:{color:'#fff',fontWeight:'800',fontSize:17},
 burger:{width:44,height:44,alignItems:'center',justifyContent:'center'},
 badge:{position:'absolute',top:2,right:0,minWidth:18,height:18,borderRadius:9,backgroundColor:C.g,alignItems:'center',justifyContent:'center',paddingHorizontal:4},
 badgeT:{color:'#fff',fontSize:11,fontWeight:'800'},
 menu:{marginTop:8,marginRight:12,width:270,backgroundColor:'#fff',borderRadius:22,padding:18,shadowColor:'#000',shadowOpacity:.25,shadowRadius:20,shadowOffset:{width:0,height:10},elevation:12},
 mItem:{flexDirection:'row',alignItems:'center',paddingVertical:12,paddingHorizontal:10,borderRadius:14,marginTop:2},
 mItemT:{fontSize:17,fontWeight:'700',color:C.d},
 hBtn:{flex:1,borderRadius:99,paddingVertical:14,alignItems:'center'},hBtnT:{color:'#fff',fontWeight:'800',fontSize:15},
 aBtn:{flex:1,borderRadius:99,paddingVertical:10,alignItems:'center'},
 acct:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:C.c,borderRadius:14,padding:10,marginVertical:6},
 avatar:{width:36,height:36,borderRadius:18,backgroundColor:C.g,alignItems:'center',justifyContent:'center'},
 lbl:{fontWeight:'700',color:C.d,marginTop:14,marginBottom:6},
 eye:{padding:8},
 search:{flexDirection:'row',alignItems:'center',backgroundColor:'#fff',borderRadius:16,paddingHorizontal:14,marginTop:16,borderWidth:1,borderColor:'#e3eef6'},
 banner:{marginHorizontal:20,marginTop:18,borderRadius:24,overflow:'hidden',padding:20,minHeight:170,justifyContent:'flex-end'},
 bannerBtn:{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',backgroundColor:'#fff',borderRadius:99,paddingHorizontal:16,paddingVertical:9,marginTop:12},
 tile:{flex:1,backgroundColor:'#fff',borderRadius:20,padding:14,borderWidth:1,borderColor:'#e9f1f7',shadowColor:'#0c1a26',shadowOpacity:.06,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:2},
 tileIc:{width:42,height:42,borderRadius:14,alignItems:'center',justifyContent:'center'},
 secT:{fontSize:20,fontWeight:'800',color:C.d,marginTop:26,marginBottom:12,paddingHorizontal:20},
 catImg:{width:66,height:66,borderRadius:33,backgroundColor:C.c},
 pop:{width:220,backgroundColor:'#fff',borderRadius:20,overflow:'hidden',borderWidth:1,borderColor:'#e9f1f7'},
 popRt:{position:'absolute',top:10,left:10,backgroundColor:'rgba(12,26,38,0.85)',borderRadius:99,paddingHorizontal:9,paddingVertical:4},
 promo:{flexDirection:'row',alignItems:'center',gap:14,marginHorizontal:20,marginTop:26,backgroundColor:'#0c2a3f',borderRadius:24,padding:20},
 reason:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:C.c,borderWidth:1,borderColor:C.l,borderRadius:14,padding:12,marginBottom:6}});
