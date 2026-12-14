import React,{useState,useEffect,useRef,useMemo} from 'react';
import {View,Text,TextInput,TouchableOpacity,FlatList,Image,Modal,ScrollView,SafeAreaView,StyleSheet,Alert} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import {createClient} from '@supabase/supabase-js';
import {CATS,R,B,naira,menuOf} from './data';

const sb=createClient('https://djooauicyplraemfkgqn.supabase.co','sb_publishable_hW3-iu6ELqjGt7b1iXH4TQ_WnNnC4d3');
const C={g:'#0ea5e9',d:'#0c1a26',l:'#bae6fd',c:'#f0f9ff',m:'#587184'};
const PLANS=[['Silver',1500,['Free delivery on 4 orders / month','5% off selected restaurants','1x Haven Points','Standard support']],
['Gold',3500,['Free delivery on all orders','10% off selected restaurants','2x Haven Points','Member-only weekly deals','Priority support']],
['Platinum',6500,['Free delivery, no minimum','15% off selected restaurants','3x Haven Points','Free monthly dessert or drink','Dedicated 24/7 concierge']]];
const newCode=()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<6;i++)s+=a[Math.floor(Math.random()*a.length)];return s};

export default function App(){
 const [code,setCode]=useState(null);
 const [st,setSt]=useState({rest:null,cart:[],plan:null});
 const [tab,setTab]=useState('home');
 const stRef=useRef(st);stRef.current=st;
 const lastSent=useRef('');
 const push=async ns=>{setSt(ns);const j=JSON.stringify(ns);lastSent.current=j;
  await sb.from('rooms').update({state:ns,updated_at:new Date().toISOString()}).eq('code',code)};
 useEffect(()=>{if(!code)return;const t=setInterval(async()=>{
  const{data}=await sb.from('rooms').select('state').eq('code',code).maybeSingle();
  if(data){const j=JSON.stringify(data.state);if(j!==JSON.stringify(stRef.current)&&j!==lastSent.current){setSt({rest:null,cart:[],plan:null,...data.state})}
   if(j===JSON.stringify(stRef.current))lastSent.current=''}},1500);return()=>clearInterval(t)},[code]);
 if(!code)return <CodeScreen onJoin={(c,s)=>{setSt({rest:null,cart:[],plan:null,...s});setCode(c)}}/>;
 return <SafeAreaView style={{flex:1,backgroundColor:'#fff'}}><StatusBar style="dark"/>
  <View style={s.top}><Text style={s.logo}>Food<Text style={{color:C.d}}>Haven</Text></Text>
   <TouchableOpacity onPress={()=>Alert.alert('Leave room?','Share this code to sync: '+code,[{text:'Stay'},{text:'Leave',onPress:()=>setCode(null)}])}><View style={s.codePill}><Text style={{fontWeight:'700',color:C.d}}>Code {code}</Text></View></TouchableOpacity></View>
  <View style={{flex:1}}>{tab==='home'?<Home st={st} push={push}/>:tab==='cart'?<Cart st={st} push={push}/>:<Member st={st} push={push}/>}</View>
  <View style={s.tabs}>{[['home','Restaurants'],['cart','Order'+(st.cart.length?` (${st.cart.reduce((a,c)=>a+c.q,0)})`:'')],['mem','Membership']].map(([k,l])=>
   <TouchableOpacity key={k} style={s.tab} onPress={()=>setTab(k)}><Text style={[s.tabT,tab===k&&{color:C.g}]}>{l}</Text></TouchableOpacity>)}</View>
 </SafeAreaView>;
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

function Home({st,push}){
 const [f,setF]=useState('All');const [q,setQ]=useState('');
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
    <Image source={{uri:B+x.img+'.jpg'}} style={{height:150,width:'100%'}}/>
    <View style={{padding:14}}><Text style={{fontSize:17,fontWeight:'700'}}>{x.name}</Text>
    <Text style={{color:C.m}}>{x.cat} · {x.area}, Lagos</Text>
    <Text style={{fontWeight:'600',marginTop:6}}>★ {x.rating} · {x.mins} min · {x.fee?'Delivery '+naira(x.fee):'Free delivery'}</Text></View></TouchableOpacity>}/>
  <Modal visible={!!r} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>push({...st,rest:null})}>
   {r&&<SafeAreaView style={{flex:1}}><ScrollView>
    <Image source={{uri:B+r.img+'.jpg'}} style={{height:200,width:'100%'}}/>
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
 plan:{backgroundColor:'#fff',borderRadius:22,padding:20,marginBottom:16}});
