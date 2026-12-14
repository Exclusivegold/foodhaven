const B='https://djooauicyplraemfkgqn.supabase.co/storage/v1/object/public/assets/';
const CATS={Shawarma:['shawarma',[['Chicken Shawarma',3500],['Beef Shawarma',4000],['Double Sausage Shawarma',4800],['Shawarma Platter',6500],['Zobo / Chapman',1500]]],
'Fried Rice':['friedrice',[['Fried Rice & Chicken',4200],['Fried Rice & Beef',4800],['Fried Rice & Turkey',5800],['Shrimp Fried Rice',6500],['Fried Plantain (Dodo)',1000]]],
'Jollof & Rice':['rice',[['Party Jollof Rice',2800],['Fried Rice & Chicken',4200],['Ofada Rice & Stew',4500],['Coconut Rice',3500],['Fried Plantain',1000]]],
'Suya & Grills':['suya',[['Beef Suya (stick x5)',3000],['Chicken Suya',3800],['Ram Suya Special',5500],['Asun (spicy goat)',4500],['Suya Wrap',3500]]],
Seafood:['grilledfish',[['Grilled Catfish & Plantain',8500],['Peppersoup (Catfish)',6500],['Grilled Croaker',7500],['Jumbo Prawns',9500],['Boli & Fish',4000]]],
Pizza:['pizza',[['Pepperoni Pizza (12")',8500],['BBQ Chicken Pizza',9500],['Margherita',7000],['Suya Pizza',10000],['Garlic Bread',2500]]],
Burgers:['burger',[['Classic Cheeseburger',5500],['Double Smash Burger',7800],['Crispy Chicken Burger',6000],['Loaded Fries',3500],['Milkshake',3000]]],
Chicken:['chicken',[['Fried Chicken (2pcs)',4000],['Chicken & Chips',5500],['Spicy Wings (8pcs)',5200],['Chicken Bucket (8pcs)',14500],['Coleslaw',1200]]],
'Small Chops':['smallchops',[['Small Chops Platter',6500],['Puff Puff (10pcs)',2000],['Spring Rolls & Samosa',3500],['Peppered Gizzard',3500],['Party Pack (50pcs)',38000]]],
Pasta:['pasta',[['Creamy Chicken Pasta',6200],['Spaghetti Bolognese',5800],['Jollof Spaghetti',3800],['Seafood Pasta',8500],['Garlic Bread',2200]]],
Breakfast:['breakfast',[['Akara & Pap',2500],['Moi Moi & Custard',2800],['Full English Breakfast',6500],['Yam & Egg Sauce',3800],['Tea / Coffee',1500]]],
Healthy:['salad',[['Chicken Caesar Salad',5500],['Avocado Bowl',6200],['Grilled Fish Salad',7000],['Fruit Parfait',3500],['Fresh Smoothie',3000]]],
Desserts:['dessert',[['Chocolate Cake Slice',3500],['Ice Cream Sundae',4000],['Cupcakes (box of 6)',6500],['Waffles & Ice Cream',5500],['Milkshake',3200]]],
'Local Delicacies':['stew',[['Egusi & Pounded Yam',4800],['Efo Riro & Eba',4200],['Ogbono & Fufu',4500],['Ayamase Stew & Rice',4800],['Pepper Soup (Goat)',5000]]]};
const R=[
['Fry Rice Republic','Surulere','Fried Rice',4.8,25],['Wok & Dodo','Ikeja','Fried Rice',4.7,30],['Golden Grain Kitchen','Yaba','Fried Rice',4.6,28],['Rice Haven Lekki','Lekki Phase 1','Fried Rice',4.5,35],
['Shawarma Republic','Lekki Phase 1','Shawarma',4.8,20],['Wrap City Lagos','Victoria Island','Shawarma',4.7,22],['Sharp Shawarma','Yaba','Shawarma',4.5,18],['Roll & Wrap','Ikeja GRA','Shawarma',4.6,24],['Shawarma Hub','Ajah','Shawarma',4.4,30],
['Jollof Junction','Ikeja','Jollof & Rice',4.9,25],['Party Rice Kitchen','Magodo','Jollof & Rice',4.6,32],['Ofada Boy Lagos','Ikoyi','Jollof & Rice',4.7,30],['Rice & Spice','Surulere','Jollof & Rice',4.5,27],
['Mallam Suya Stop','Lekki','Suya & Grills',4.8,20],['Bukka Grill House','Victoria Island','Suya & Grills',4.7,25],['Asun Lounge','Ikoyi','Suya & Grills',4.6,30],['Smoke & Spice','Gbagada','Suya & Grills',4.5,26],
['Marina Fish Hut','Lagos Island','Seafood',4.7,35],['Catfish Republic','Ajah','Seafood',4.6,38],['Ocean Basket Lagos','Lekki Phase 1','Seafood',4.5,40],
['Slice Society','Victoria Island','Pizza',4.7,28],['Crust & Co','Lekki','Pizza',4.6,30],['Pizza Haven','Ikeja','Pizza',4.4,32],
['Grill House','Ikoyi','Burgers',4.8,22],['Smash Lagos','Yaba','Burgers',4.7,20],['Burger Bros','Ajah','Burgers',4.5,28],
['Crispy Crown Chicken','Maryland','Chicken',4.6,22],['Wing Kingdom','Lekki','Chicken',4.7,25],['Golden Fry','Surulere','Chicken',4.4,24],
['Party Platter Lagos','Ikeja','Small Chops',4.8,35],['Chops & More','Victoria Island','Small Chops',4.6,32],
['Pasta Lane','Ikoyi','Pasta',4.6,30],['Spaghetti Social','Lekki','Pasta',4.5,28],
['Morning Table','Yaba','Breakfast',4.7,20],['Akara Boss','Ojota','Breakfast',4.6,18],
['Green Bowl Lagos','Victoria Island','Healthy',4.8,25],['Fresh & Fit Kitchen','Lekki','Healthy',4.6,28],
['Sweet Tooth Bakery','Ikeja GRA','Desserts',4.8,25],['Cone Zone','Lekki','Desserts',4.5,22],['Cake Lagos','Surulere','Desserts',4.7,35],
["Mama's Kitchen",'Festac','Local Delicacies',4.9,28],['Iya Eba Special','Mushin','Local Delicacies',4.6,30],['Naija Pot','Ikeja','Local Delicacies',4.7,32]
].map((r,i)=>({id:i,name:r[0],area:r[1],cat:r[2],rating:r[3],mins:r[4],fee:[0,300,500,700][i%4],img:CATS[r[2]][0]}));
export {CATS,R,B};
export const naira=n=>'₦'+n.toLocaleString('en-NG');
export const menuOf=r=>{const f=0.9+(r.id%5)*0.05;return CATS[r.cat][1].map(m=>[m[0],Math.round(m[1]*f/100)*100])};
