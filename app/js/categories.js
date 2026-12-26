import { EN } from './hindi.js';
// Colour order is fixed: neighbours were checked to stay distinguishable for colour-blind readers.
export const CATS = [
  { id: 'groc', name: 'Groceries', short: 'Groceries', color: '#12a573' },
  { id: 'shop', name: 'Shopping', short: 'Shopping', color: '#a763d9' },
  { id: 'eat', name: 'Eating out', short: 'Eating out', color: '#c98a1b' },
  { id: 'trav', name: 'Travel', short: 'Travel', color: '#3f86ee' },
  { id: 'bill', name: 'Bills and subscriptions', short: 'Bills', color: '#e0466b' },
  { id: 'fun', name: 'Entertainment', short: 'Fun', color: '#0fa3b1' },
  { id: 'home', name: 'Home and EMI', short: 'Home, EMI', color: '#8a9a1f' },
  { id: 'health', name: 'Health and care', short: 'Health', color: '#d977b4' },
  { id: 'house', name: 'Household items', short: 'Household', color: '#b5532a' },
  { id: 'quick', name: 'Blinkit and Zepto', short: 'Blinkit, Zepto', color: '#f0d24a' },
  { id: 'other', name: 'Other', short: 'Other', color: '#7d8b9c' },
  { id: 'est', name: 'Estimates', short: 'Estimates', color: '#a39a8c' },
];
export const PAYS = { upi: 'UPI', cash: 'Cash', card: 'Card', bank: 'Bank transfer' };

const words = {
  groc: 'grocery groceries kirana ration sabzi sabji subzi sabjiyan vegetable veg veggies tarkari fruit fruits phal apple seb banana kela mango aam orange santra grape angoor papaya papita guava amrud watermelon tarbooj pomegranate anar pineapple lemon nimbu coconut nariyal potato aloo onion pyaz pyaaz tomato tamatar carrot gajar cabbage gobi gobhi cauliflower spinach palak garlic lehsun ginger adrak chilli mirchi coriander dhaniya bhindi matar peas mushroom milk doodh curd dahi paneer butter makhan ghee cheese egg eggs anda ande bread atta flour rice chawal dal daal lentil rajma chana besan sugar cheeni chini salt namak oil tel masala spice spices tea-leaves biscuit biscuits namkeen chips maggi noodles chocolate juice water paani bigbasket dmart jiomart chicken mutton fish machli meat honey jam ketchup sauce almonds badam cashew kaju dryfruits poha suji oats cereal cornflakes',
  eat: 'chai tea coffee kaapi lunch dinner breakfast brunch nashta naashta khana food meal thali snack snacks samosa samose vada vadapav pav pavbhaji bhaji pakora pakoda chaat panipuri golgappa golgappe puchka momo momos pizza burger sandwich roll biryani dosa idli uttapam paratha chole bhature kebab tandoori pasta fries icecream kulfi cake pastry dessert mithai sweets jalebi lassi shake smoothie cola coke pepsi restaurant cafe hotel-food dhaba canteen mess tiffin swiggy zomato dominos mcdonalds mcd kfc subway starbucks ccd chinese manchurian maggi-point beer drinks sutta-chai treat party-food takeaway',
  trav: 'auto rickshaw riksha rikshaw cab taxi uber ola rapido bus metro train rail irctc flight plane ticket-train petrol diesel cng fuel parking toll fastag fare kiraya-auto bike-taxi scooter ferry travel trip hotel oyo airbnb makemytrip redbus indigo puncture tyre servicing car-wash',
  shop: 'shopping clothes kapde kapda shirt tshirt jeans pant pants trouser dress kurta kurti saree sari jacket sweater hoodie shoes shoe joote sandal chappal slippers socks bag backpack purse wallet belt watch sunglasses jewellery jewelry earrings amazon flipkart myntra meesho ajio nykaa headphones earphones earbuds charger cable phone mobile laptop mouse keyboard gadget electronics cover furniture bottle toy toys gift gifts book books kitab stationery pen notebook copy perfume makeup cosmetics',
  bill: 'bill bills recharge electricity bijli wifi internet broadband postpaid prepaid dth cable-tv gas cylinder lpg water-bill netflix spotify hotstar jiohotstar prime youtube-premium icloud subscription subscriptions sonyliv zee5 airtel jio vi bsnl insurance premium tax chatgpt claude membership',
  fun: 'movie movies film cinema pvr inox concert show game games gaming steam playstation xbox bowling park amusement museum zoo club pub bar party event match cricket turf arcade bookmyshow comedy picnic entertainment outing',
  home: 'rent kiraya emi loan maid bai cook maintenance society plumber electrician carpenter repair repairs mortgage deposit furniture-repair laundry dhobi ironing istri',
  house: 'household broom mop bucket mug soap handwash detergent surf dishwash vim harpic lizol phenyl colin cleaner cleaning scrubber scrub brush toothbrush toothpaste tissue tissues napkin napkins towel doormat dustbin garbage trash foil utensils utensil bedsheet curtain pillow mattress blanket lamp bulb bulbs tubelight battery batteries plug socket extension-board tape glue hanger hangers clothesline container jar candle candles matchbox lighter incense lock padlock chair stool mosquito repellent goodknight allout odonil freshener screwdriver hammer nails iron-box',
  quick: 'blinkit zepto instamart',
  health: 'medicine medicines dawai dawa davai doctor hospital clinic pharmacy chemist apollo pharmeasy 1mg tablet tablets syrup test checkup dentist dental gym yoga protein haircut salon saloon parlour parlor barber spa facial shampoo skincare facewash sunscreen lotion glasses lens physiotherapy',
  other: 'donation charity daan temple mandir fees fee school college tuition course exam courier stationary-fee fine penalty atm withdrawal',
};
/** Phrases win over single words, longest first. */
const phrases = {
  'incense sticks': 'house', 'household items': 'house', 'garbage bags': 'house', 'garbage bag': 'house', 'dish wash': 'house', 'hand wash': 'house', 'mosquito coil': 'house', 'good knight': 'house', 'all out': 'house', 'room freshener': 'house', 'tube light': 'house', 'toilet cleaner': 'house', 'toilet paper': 'house', 'tissue paper': 'house', 'clothes hanger': 'house', 'lunch box': 'house', 'coconut water': 'eat', 'aloo paratha': 'eat', 'gobi paratha': 'eat', 'paneer paratha': 'eat', 'aloo tikki': 'eat', 'chana masala': 'eat', 'gobi manchurian': 'eat', 'paneer tikka': 'eat', 'auto fare': 'trav', 'rickshaw fare': 'trav', 'taxi fare': 'trav', 'bus fare': 'trav', 'train fare': 'trav', 'dal and rice': 'eat', 'amazon fresh': 'groc', 'ice cream': 'eat', 'cold drink': 'eat', 'cold drinks': 'eat', 'cold coffee': 'eat', 'street food': 'eat', 'pani puri': 'eat', 'pav bhaji': 'eat', 'vada pav': 'eat', 'gol gappe': 'eat', 'milk shake': 'eat', 'egg roll': 'eat', 'chicken roll': 'eat', 'chicken biryani': 'eat', 'chicken burger': 'eat', 'paneer roll': 'eat', 'butter chicken': 'eat', 'fried rice': 'eat', 'masala dosa': 'eat', 'masala chai': 'eat', 'fruit juice': 'eat', 'tea leaves': 'groc', 'tea powder': 'groc', 'coffee powder': 'groc', 'chai patti': 'groc', 'dry fruits': 'groc', 'water bottle': 'groc',
  'amazon prime': 'bill', 'prime video': 'bill', 'apple music': 'bill', 'youtube premium': 'bill', 'phone recharge': 'bill', 'mobile recharge': 'bill', 'phone bill': 'bill', 'mobile bill': 'bill', 'water bill': 'bill', 'electricity bill': 'bill', 'bijli bill': 'bill', 'gas bill': 'bill', 'gas cylinder': 'bill', 'cable tv': 'bill', 'credit card bill': 'bill', 'google one': 'bill',
  'metro card': 'trav', 'metro recharge': 'trav', 'metro card recharge': 'trav', 'fastag recharge': 'trav', 'train ticket': 'trav', 'bus ticket': 'trav', 'flight ticket': 'trav', 'bike taxi': 'trav', 'bike servicing': 'trav', 'car servicing': 'trav', 'car wash': 'trav', 'car rent': 'trav', 'cab fare': 'trav', 'auto fare': 'trav', 'bus pass': 'trav',
  'movie ticket': 'fun', 'movie tickets': 'fun', 'movie snacks': 'fun', 'video game': 'fun', 'water park': 'fun', 'phone emi': 'home', 'mobile emi': 'home', 'laptop emi': 'home', 'bike emi': 'home', 'car emi': 'home', 'home loan': 'home', 'house rent': 'home', 'room rent': 'home', 'ghar ka kiraya': 'home', 'phone repair': 'home', 'gym fees': 'health', 'gym membership': 'health', 'doctor fees': 'health', 'blood test': 'health', 'hair cut': 'health', 'face wash': 'health', 'eye test': 'health', 'school fees': 'other', 'college fees': 'other', 'phone cover': 'shop', 'mobile cover': 'shop', 'birthday gift': 'shop', 'tea cup': 'shop',
};
const DICT = new Map();
for (const [cat, list] of Object.entries(words)) for (const w of list.split(' ')) DICT.set(w.replace(/-/g, ' '), cat);
for (const [k, c] of Object.entries(phrases)) DICT.set(k, c);

const single = w => w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 4 && /(sh|ch|x|ss|o)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
// Hindi words not listed above get the category of their English name.
for (const [h, e] of Object.entries(EN)) if (!DICT.has(h)) { const c = DICT.get(e) || DICT.get(single(e)); if (c) DICT.set(h, c); }
const near = (a, b) => { // true when one edit (or swap) apart
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
};
/** Ordering from these apps is its own category, whatever was bought. */
const QUICK = new Set(['blinkit', 'zepto', 'instamart']);
const SUBS = /\b(netflix|spotify|hotstar|jiohotstar|prime|youtube|icloud|subscriptions?|sonyliv|zee5|chatgpt|claude|apple music|apple tv|google one)\b/;
export const isSub = key => SUBS.test(key);
/**
 * Works out the category for a name. `sure` is false when the app should ask.
 * What the user chose before always wins.
 */
export function guess(key, learned = {}) {
  if (!key) return { cat: 'other', sure: false };
  const own = k => Object.hasOwn(learned, k) ? learned[k] : null, L = own(key);
  if (L && !L.del) return { cat: L.cat, sure: true };
  const w = key.split(' ');
  if (w.some(x => QUICK.has(x))) return { cat: 'quick', sure: true };
  for (let n = w.length; n > 1; n--) for (let i = 0; i + n <= w.length; i++) {
    const c = DICT.get(w.slice(i, i + n).join(' ')); if (c) return { cat: c, sure: true };
  }
  const hits = [];
  for (const x of w) { const l = own(x); const c = (l && !l.del && l.cat) || DICT.get(x) || DICT.get(single(x)); if (c) hits.push(c); }
  if (hits.length) return { cat: hits[hits.length - 1], sure: new Set(hits).size === 1 };
  for (const x of w) if (x.length >= 5) for (const [k, c] of DICT) if (k.length >= 5 && near(x, k)) return { cat: c, sure: false };
  return { cat: 'other', sure: false };
}
