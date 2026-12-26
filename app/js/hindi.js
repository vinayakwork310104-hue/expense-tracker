// Hindi words and their English names, so "doodh 60" is saved as "Milk".
// Each line: English | Hindi in English letters | Hindi script. Dishes with no everyday English name stay as they are.
const LIST = `
tea|chai chaay chay|चाय
coffee|kaapi|कॉफी कॉफ़ी
milk|doodh dudh doodhh dood|दूध
curd|dahi dahee|दही
butter|makhan makkhan|मक्खन
buttermilk|chaach chhachh chaas|छाछ
water|paani pani|पानी
eggs|ande andey|अंडे अण्डे
egg|anda|अंडा अण्डा
bread|double-roti|ब्रेड
flour|atta aata|आटा
refined flour|maida|मैदा
gram flour|besan|बेसन
semolina|suji sooji rava|सूजी
rice|chawal chaawal|चावल
kidney beans|rajma|राजमा
chickpeas|chana chane|चना चने
sugar|cheeni chini shakkar|चीनी शक्कर
jaggery|gud gur|गुड़
salt|namak|नमक
oil|tel|तेल
spices|masala masale|मसाला मसाले
turmeric|haldi|हल्दी
cumin|jeera zeera|जीरा
meat|gosht|गोश्त
fish|machli machhli|मछली
vegetables|sabzi sabji subzi sabjiyan sabziyan sabziyaan tarkari|सब्जी सब्जियां सब्जियाँ
fruit|phal|फल
apples|seb|सेब
banana|kela|केला
bananas|kele|केले
mangoes|aam|आम
oranges|santra santre|संतरा संतरे
grapes|angoor angur|अंगूर
guava|amrud amrood|अमरूद
papaya|papita|पपीता
watermelon|tarbooj tarbuj|तरबूज
pomegranate|anar anaar|अनार
coconut|nariyal naariyal|नारियल
lemons|nimbu neembu|नींबू निम्बू
potatoes|aloo aaloo alu|आलू
onions|pyaz pyaaz pyaj|प्याज
tomatoes|tamatar tamaatar|टमाटर
carrots|gajar gaajar|गाजर
cauliflower|gobi gobhi|गोभी
cabbage|patta-gobhi|पत्तागोभी
spinach|palak paalak|पालक
garlic|lehsun lahsun|लहसुन
ginger|adrak|अदरक
chillies|mirchi mirch|मिर्ची मिर्च
coriander|dhaniya dhania|धनिया
okra|bhindi|भिंडी
peas|matar mattar|मटर
cucumber|kheera khira|खीरा
aubergine|baingan|बैंगन
cashews|kaju|काजू
almonds|badaam|बादाम
raisins|kishmish|किशमिश
groceries|kirana ration raashan rashan|किराना राशन
breakfast|nashta naashta|नाश्ता
food|khana khaana|खाना
sweets|mithai mithaai|मिठाई
samosas|samose|समोसे
clothes|kapde kapda kapade|कपड़े कपड़ा कपडे
shoes|joote joota jute|जूते जूता
slippers|chappal chappals|चप्पल
book|kitab kitaab|किताब
books|kitabein kitaben|किताबें
toys|khilona khilone|खिलौना खिलौने
gift|tohfa|तोहफा
watch|ghadi|घड़ी
glasses|chashma|चश्मा
jewellery|gehne|गहने
medicine|dawai dawa davai dawaai dawaiyan|दवाई दवा दवाइयां
hospital|aspatal|अस्पताल
electricity|bijli|बिजली
rent|kiraya kiraaya|किराया
house|ghar|घर
shop|dukaan dukan|दुकान
maid|bai kaamwali kamwali|बाई कामवाली
washerman|dhobi|धोबी
milkman|doodhwala dudhwala doodhwale|दूधवाला दूधवाले
ironing|istri|इस्त्री
temple|mandir|मंदिर
donation|daan chanda|दान चंदा
fees|fee|फीस
flowers|phool|फूल
rickshaw|riksha rikshaw|रिक्शा
car|gaadi gadi|गाड़ी
trip|safar yatra|सफर यात्रा
broom|jhadu jhaadu|झाड़ू
mop|pocha ponchha|पोछा पोंछा
bucket|balti baalti|बाल्टी
mug|magga|मग्गा
soap|sabun saabun|साबुन
utensils|bartan bartans|बर्तन
bedsheet|chadar chaadar|चादर
curtain|parda|पर्दा परदा
pillow|takiya|तकिया
mattress|gadda|गद्दा
blanket|kambal|कंबल कम्बल
towel|tauliya|तौलिया
lock|tala taala|ताला
key|chabi chaabi|चाबी
chair|kursi|कुर्सी
candles|mombatti|मोमबत्ती
matchbox|machis maachis|माचिस
incense sticks|agarbatti|अगरबत्ती
dustbin|kooda-dan kudadan|कूड़ेदान
cleaning|safai safaai|सफाई
household items|gharelu|घरेलू
goods|saaman saman samaan|सामान
dozen|darjan|दर्जन
half|aadha adha aadhi|आधा आधी
Blinkit|blinkit|ब्लिंकिट ब्लिंकइट
Zepto|zepto|जेप्टो ज़ेप्टो जैप्टो
Instamart|instamart|इंस्टामार्ट
`;
/** Groups of words that need their own English name. Little words like "ka" are already gone. */
export const PHRASES = {
  'chai patti': 'tea leaves', 'nariyal paani': 'coconut water', 'nariyal pani': 'coconut water', 'hari mirch': 'green chillies', 'patta gobhi': 'cabbage', 'patta gobi': 'cabbage', 'pani puri': 'pani puri', 'paani puri': 'pani puri', 'matar paneer': 'matar paneer', 'palak paneer': 'palak paneer',
  'ghar kiraya': 'house rent', 'auto kiraya': 'auto fare', 'riksha kiraya': 'rickshaw fare', 'bus kiraya': 'bus fare', 'cab kiraya': 'cab fare', 'taxi kiraya': 'taxi fare', 'train kiraya': 'train fare', 'kaam wali': 'maid', 'kaam wali bai': 'maid', 'doodh wala': 'milkman', 'doodh wale': 'milkman', 'ghar saaman': 'household items', 'ghar saman': 'household items', 'ghar samaan': 'household items', 'double roti': 'bread', 'dal chawal': 'dal and rice',
};
/** After an ingredient these make a dish: "aloo paratha" is not "potatoes paratha". */
export const DISH = new Set('paratha parathe tikki tikka manchurian dosa chaat kulcha curry bhaji bhajji pakora pakoda pakode korma masala puri poori roll shake halwa kheer raita bhature tadka fry'.split(' '));
export const EN = Object.create(null), SCRIPT = Object.create(null);
for (const l of LIST.trim().split('\n')) {
  const [en, roman, dev] = l.split('|'), r = roman.split(' ').map(x => x.replace(/-/g, ' '));
  for (const x of r) EN[x] = en; for (const x of dev.split(' ')) SCRIPT[x] = r[0];
}
const C = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h' };
const V = { अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', ऍ: 'e', ऋ: 'ri', 'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e', 'ृ': 'ri' };
/** Spells a word in Hindi script with English letters, for names and words that aren't listed: राहुल becomes rahul. */
export function spell(s) {
  const u = []; // [consonant, vowel, silent-able]
  for (const c of s) {
    if (C[c]) u.push([C[c], 'a', true]); else if (c === '्') { if (u.length) { u[u.length - 1][1] = ''; u[u.length - 1][2] = false; } }
    else if (/[ा-ौृॅॉ]/.test(c) && u.length) { u[u.length - 1][1] = V[c]; u[u.length - 1][2] = false; }
    else if (V[c]) u.push(['', V[c], false]); else if (c === 'ं' || c === 'ँ') u.push(['n', '', false]); else if (c !== 'ः' && c !== '\u093c') u.push([c, '', false]);
  }
  const L = u.length; if (L > 1 && u[L - 1][2]) u[L - 1][1] = '';
  for (let i = L - 2; i > 0; i--) if (u[i][2] && u[i - 1][1] && u[i + 1][1] && u[i + 1][0]) u[i][1] = '';
  return u.map(([c, v], i) => c + (v === 'aa' || (v === 'ee' && i === L - 1) ? v[0] === 'a' ? 'a' : 'i' : v)).join('');
}
