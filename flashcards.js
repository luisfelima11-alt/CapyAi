// ── Deck definitions ─────────────────────────────────────────────────────────
const DECKS = {
    forest: {
        id: 'forest',
        label: 'Forest Friends',
        emoji: '🌿',
        badgeId: 'explorer',
        cards: [
            { word:'Apple',    pronunciation:'/ˈæp.əl/',    icon:'eco',           image:'', aiEmoji:'🍎' },
            { word:'River',    pronunciation:'/ˈrɪv.ər/',   icon:'water',         image:'https://images.unsplash.com/photo-1437482078695-73f5ca6c96e2?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Sun',      pronunciation:'/sʌn/',        icon:'light_mode',    image:'https://images.unsplash.com/photo-1533316238634-118805fdbac9?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Mountain', pronunciation:'/ˈmaʊn.tən/', icon:'landscape',     image:'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Bird',     pronunciation:'/bɜːrd/',      icon:'flutter_dash',  image:'https://images.unsplash.com/photo-1444464666168-49d633b86797?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Tree',     pronunciation:'/triː/',        icon:'forest',        image:'https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Water',    pronunciation:'/ˈwɔː.tər/',  icon:'water_drop',    image:'https://images.unsplash.com/photo-1504701954957-2010ec3bcec1?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Flower',   pronunciation:'/ˈflaʊ.ər/',  icon:'local_florist', image:'https://images.unsplash.com/photo-1490750967868-88df5691cc5e?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Star',     pronunciation:'/stɑːr/',      icon:'star',          image:'https://images.unsplash.com/photo-1516339901601-2e1b62dc0c45?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Rain',     pronunciation:'/reɪn/',        icon:'rainy',         image:'https://images.unsplash.com/photo-1428592953211-077101b2021b?auto=format&fit=crop&q=80&w=400&h=400' },
        ]
    },
    animals: {
        id: 'animals',
        label: 'Animal Kingdom',
        emoji: '🐾',
        badgeId: 'explorer',
        cards: [
            { word:'Dog',     pronunciation:'/dɒɡ/',        icon:'pets',          image:'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Cat',     pronunciation:'/kæt/',        icon:'cruelty_free',  image:'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Fish',    pronunciation:'/fɪʃ/',        icon:'set_meal',      image:'https://images.unsplash.com/photo-1524704654690-b56c05c78a00?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Bear',    pronunciation:'/beər/',       icon:'forest',        image:'https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Fox',     pronunciation:'/fɒks/',       icon:'eco',           image:'https://images.unsplash.com/photo-1474511320723-9a56873867b5?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Rabbit',  pronunciation:'/ˈræb.ɪt/',   icon:'cruelty_free',  image:'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Owl',     pronunciation:'/aʊl/',        icon:'flutter_dash',  image:'https://images.unsplash.com/photo-1579551053957-09d648e70e3b?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Turtle',  pronunciation:'/ˈtɜː.tl̩/',   icon:'water',         image:'https://images.unsplash.com/photo-1437622368342-7a3d73a34c8f?auto=format&fit=crop&q=80&w=400&h=400' },
        ]
    },
    colors: {
        id: 'colors',
        label: 'Colour World',
        emoji: '🎨',
        badgeId: 'explorer',
        cards: [
            { word:'Red',    pronunciation:'/red/',          icon:'palette', color:'#ef4444', image:'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Blue',   pronunciation:'/bluː/',         icon:'palette', color:'#3b82f6', image:'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Green',  pronunciation:'/ɡriːn/',        icon:'palette', color:'#22c55e', image:'https://images.unsplash.com/photo-1491466424936-e304919aada7?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Yellow', pronunciation:'/ˈjel.əʊ/',     icon:'palette', color:'#eab308', image:'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Pink',   pronunciation:'/pɪŋk/',         icon:'palette', color:'#ec4899', image:'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Purple', pronunciation:'/ˈpɜː.pl̩/',     icon:'palette', color:'#a855f7', image:'https://images.unsplash.com/photo-1550159930-40066082a4fc?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Orange', pronunciation:'/ˈɒr.ɪndʒ/',    icon:'palette', color:'#f97316', image:'https://images.unsplash.com/photo-1557800636-894a64c1696f?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Brown',  pronunciation:'/braʊn/',        icon:'palette', color:'#92400e', image:'https://images.unsplash.com/photo-1559181567-c3190ca9d5db?auto=format&fit=crop&q=80&w=400&h=400' },
        ]
    },
    numbers: {
        id: 'numbers',
        label: 'Numbers 1–10',
        emoji: '🔢',
        badgeId: 'number_wizard',
        cards: [
            { word:'One',   pronunciation:'/wʌn/',   icon:'looks_one',  numeral:'1',  image:'https://images.unsplash.com/photo-1632933630253-1f1da3bb2168?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Two',   pronunciation:'/tuː/',   icon:'looks_two',  numeral:'2',  image:'https://images.unsplash.com/photo-1620411862-6a13012e2a7b?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Three', pronunciation:'/θriː/',  icon:'looks_3',    numeral:'3',  image:'https://images.unsplash.com/photo-1617440168937-c6497eaa8db5?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Four',  pronunciation:'/fɔːr/',  icon:'looks_4',    numeral:'4',  image:'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Five',  pronunciation:'/faɪv/',  icon:'looks_5',    numeral:'5',  image:'https://images.unsplash.com/photo-1558591710-4b4a1ae0f665?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Six',   pronunciation:'/sɪks/',  icon:'looks_6',    numeral:'6',  image:'https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Seven', pronunciation:'/ˈsev.ən/', icon:'filter_7', numeral:'7',  image:'https://images.unsplash.com/photo-1541252260730-0412e8e2108e?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Eight', pronunciation:'/eɪt/',   icon:'filter_8',   numeral:'8',  image:'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Nine',  pronunciation:'/naɪn/',  icon:'filter_9',   numeral:'9',  image:'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Ten',   pronunciation:'/ten/',   icon:'filter_9_plus', numeral:'10', image:'https://images.unsplash.com/photo-1519996529931-28324d5a630e?auto=format&fit=crop&q=80&w=400&h=400' },
        ]
    },
    food: {
        id: 'food',
        label: 'Yummy Food',
        emoji: '🍕',
        badgeId: 'food_explorer',
        cards: [
            { word:'Pizza',      pronunciation:'/ˈpiːt.sə/',    icon:'local_pizza',    image:'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Cake',       pronunciation:'/keɪk/',         icon:'cake',           image:'https://images.unsplash.com/photo-1558636508-e0969431e2c4?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Milk',       pronunciation:'/mɪlk/',         icon:'water_drop',     image:'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Bread',      pronunciation:'/bred/',          icon:'breakfast_dining',image:'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Egg',        pronunciation:'/eɡ/',            icon:'egg',            image:'https://images.unsplash.com/photo-1612257416648-11e5e5e5e5e5?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Rice',       pronunciation:'/raɪs/',          icon:'rice_bowl',      image:'https://images.unsplash.com/photo-1536304993881-ff86e8c6f9d3?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Soup',       pronunciation:'/suːp/',          icon:'soup_kitchen',   image:'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Cookie',     pronunciation:'/ˈkʊk.i/',       icon:'cookie',         image:'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Banana',     pronunciation:'/bəˈnɑː.nə/',    icon:'local_florist',  image:'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Juice',      pronunciation:'/dʒuːs/',         icon:'local_drink',    image:'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&q=80&w=400&h=400' },
        ]
    },
    body: {
        id: 'body',
        label: 'My Body',
        emoji: '🧍',
        badgeId: 'body_champ',
        cards: [
            { word:'Head',       pronunciation:'/hed/',           icon:'face',           image:'https://images.unsplash.com/photo-1590086782957-93c06ef21604?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Eyes',       pronunciation:'/aɪz/',           icon:'visibility',     image:'https://images.unsplash.com/photo-1483095348487-53dbf97d8d5b?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Nose',       pronunciation:'/nəʊz/',          icon:'face_retouching_natural', image:'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Mouth',      pronunciation:'/maʊθ/',          icon:'sentiment_satisfied', image:'https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Hand',       pronunciation:'/hænd/',          icon:'back_hand',      image:'https://images.unsplash.com/photo-1509023464722-18d996393ca8?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Foot',       pronunciation:'/fʊt/',           icon:'directions_walk',image:'https://images.unsplash.com/photo-1533000971552-6a962ff0b9f9?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Ear',        pronunciation:'/ɪər/',           icon:'hearing',        image:'https://images.unsplash.com/photo-1516939884455-1445c8652f83?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Hair',       pronunciation:'/heər/',          icon:'face_3',         image:'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=400&h=400' },
        ]
    },
    feelings: {
        id: 'feelings',
        label: 'How I Feel',
        emoji: '😊',
        badgeId: 'emotion_star',
        cards: [
            { word:'Happy',      pronunciation:'/ˈhæp.i/',       icon:'sentiment_very_satisfied', image:'https://images.unsplash.com/photo-1531747056595-07f6cbbe10ad?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Sad',        pronunciation:'/sæd/',           icon:'sentiment_dissatisfied', image:'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Angry',      pronunciation:'/ˈæŋ.ɡri/',      icon:'mood_bad',       image:'https://images.unsplash.com/photo-1542728928-1413d1894ed1?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Scared',     pronunciation:'/skeərd/',        icon:'pan_tool',       image:'https://images.unsplash.com/photo-1520811350916-03bd1b04a7cb?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Excited',    pronunciation:'/ɪkˈsaɪ.tɪd/',  icon:'celebration',    image:'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Tired',      pronunciation:'/ˈtaɪərd/',      icon:'bedtime',        image:'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Surprised',  pronunciation:'/səˈpraɪzd/',    icon:'back_hand',      image:'https://images.unsplash.com/photo-1485546246426-74dc88dec4d9?auto=format&fit=crop&q=80&w=400&h=400' },
            { word:'Brave',      pronunciation:'/breɪv/',         icon:'shield',         image:'https://images.unsplash.com/photo-1519125323398-675f0ddb6308?auto=format&fit=crop&q=80&w=400&h=400' },
        ]
    },
    family: {
        id: 'family',
        label: 'My Family',
        emoji: '👨‍👩‍👧',
        badgeId: 'explorer',
        cards: [
            { word:'Mother',   pronunciation:'/ˈmʌð.ər/',      icon:'woman',            image:'', aiEmoji:'👩' },
            { word:'Father',   pronunciation:'/ˈfɑː.ðər/',     icon:'man',              image:'', aiEmoji:'👨' },
            { word:'Sister',   pronunciation:'/ˈsɪs.tər/',     icon:'girl',             image:'', aiEmoji:'👧' },
            { word:'Brother',  pronunciation:'/ˈbrʌð.ər/',     icon:'boy',              image:'', aiEmoji:'👦' },
            { word:'Baby',     pronunciation:'/ˈbeɪ.bi/',       icon:'child_care',       image:'', aiEmoji:'👶' },
            { word:'Grandma',  pronunciation:'/ˈɡræn.mɑː/',    icon:'elderly_woman',    image:'', aiEmoji:'👵' },
            { word:'Grandpa',  pronunciation:'/ˈɡræn.pɑː/',    icon:'elderly',          image:'', aiEmoji:'👴' },
            { word:'Family',   pronunciation:'/ˈfæm.əl.i/',    icon:'family_restroom',  image:'', aiEmoji:'👨‍👩‍👧' },
        ]
    },
    jobs: {
        id: 'jobs',
        label: 'Jobs & Work',
        emoji: '👷',
        badgeId: 'explorer',
        cards: [
            { word:'Doctor',      pronunciation:'/ˈdɒk.tər/',       icon:'medical_services',      image:'', aiEmoji:'🧑‍⚕️' },
            { word:'Teacher',     pronunciation:'/ˈtiː.tʃər/',      icon:'school',                image:'', aiEmoji:'🧑‍🏫' },
            { word:'Farmer',      pronunciation:'/ˈfɑːr.mər/',      icon:'agriculture',           image:'', aiEmoji:'🧑‍🌾' },
            { word:'Chef',        pronunciation:'/ʃef/',             icon:'restaurant',            image:'', aiEmoji:'🧑‍🍳' },
            { word:'Pilot',       pronunciation:'/ˈpaɪ.lət/',       icon:'flight',                image:'', aiEmoji:'🧑‍✈️' },
            { word:'Nurse',       pronunciation:'/nɜːrs/',           icon:'health_and_safety',     image:'', aiEmoji:'💉' },
            { word:'Artist',      pronunciation:'/ˈɑːr.tɪst/',      icon:'palette',               image:'', aiEmoji:'🧑‍🎨' },
            { word:'Firefighter', pronunciation:'/ˈfaɪərˌfaɪ.tər/', icon:'local_fire_department', image:'', aiEmoji:'🧑‍🚒' },
        ]
    },
    house: {
        id: 'house',
        label: 'House & Home',
        emoji: '🏠',
        badgeId: 'explorer',
        cards: [
            { word:'House',  pronunciation:'/haʊs/',        icon:'home',              image:'', aiEmoji:'🏠' },
            { word:'Door',   pronunciation:'/dɔːr/',         icon:'door_front',        image:'', aiEmoji:'🚪' },
            { word:'Window', pronunciation:'/ˈwɪn.dəʊ/',    icon:'window',            image:'', aiEmoji:'🪟' },
            { word:'Bed',    pronunciation:'/bed/',           icon:'bed',               image:'', aiEmoji:'🛏️' },
            { word:'Chair',  pronunciation:'/tʃeər/',        icon:'chair',             image:'', aiEmoji:'🪑' },
            { word:'Table',  pronunciation:'/ˈteɪ.bəl/',     icon:'table_restaurant',  image:'', aiEmoji:'🪑' },
            { word:'Lamp',   pronunciation:'/læmp/',          icon:'light',             image:'', aiEmoji:'💡' },
            { word:'Key',    pronunciation:'/kiː/',           icon:'key',               image:'', aiEmoji:'🔑' },
        ]
    },
    actions: {
        id: 'actions',
        label: 'Actions & Verbs',
        emoji: '🏃',
        badgeId: 'explorer',
        cards: [
            { word:'Run',   pronunciation:'/rʌn/',     icon:'directions_run',       image:'', aiEmoji:'🏃' },
            { word:'Jump',  pronunciation:'/dʒʌmp/',   icon:'sports_martial_arts',  image:'', aiEmoji:'🤸' },
            { word:'Eat',   pronunciation:'/iːt/',      icon:'restaurant',           image:'', aiEmoji:'🍽️' },
            { word:'Sleep', pronunciation:'/sliːp/',    icon:'bedtime',              image:'', aiEmoji:'😴' },
            { word:'Read',  pronunciation:'/riːd/',     icon:'menu_book',            image:'', aiEmoji:'📖' },
            { word:'Write', pronunciation:'/raɪt/',     icon:'edit',                 image:'', aiEmoji:'✍️' },
            { word:'Play',  pronunciation:'/pleɪ/',     icon:'sports_soccer',        image:'', aiEmoji:'⚽' },
            { word:'Swim',  pronunciation:'/swɪm/',     icon:'pool',                 image:'', aiEmoji:'🏊' },
        ]
    },
    town: {
        id: 'town',
        label: 'Around Town',
        emoji: '🏙️',
        badgeId: 'explorer',
        cards: [
            { word:'City',     pronunciation:'/ˈsɪt.i/',        icon:'location_city',        image:'', aiEmoji:'🏙️' },
            { word:'Street',   pronunciation:'/striːt/',         icon:'add_road',             image:'', aiEmoji:'🛣️' },
            { word:'Park',     pronunciation:'/pɑːrk/',          icon:'park',                 image:'', aiEmoji:'🌳' },
            { word:'Shop',     pronunciation:'/ʃɒp/',            icon:'storefront',           image:'', aiEmoji:'🏪' },
            { word:'Market',   pronunciation:'/ˈmɑːr.kɪt/',     icon:'local_grocery_store',  image:'', aiEmoji:'🧺' },
            { word:'Hospital', pronunciation:'/ˈhɒs.pɪ.təl/',   icon:'local_hospital',       image:'', aiEmoji:'🏥' },
            { word:'Library',  pronunciation:'/ˈlaɪ.brer.i/',   icon:'local_library',        image:'', aiEmoji:'📚' },
            { word:'Bridge',   pronunciation:'/brɪdʒ/',          icon:'route',                image:'', aiEmoji:'🌉' },
        ]
    },
    time: {
        id: 'time',
        label: 'Time & Days',
        emoji: '🕐',
        badgeId: 'explorer',
        cards: [
            { word:'Day',      pronunciation:'/deɪ/',           icon:'light_mode',       image:'', aiEmoji:'☀️' },
            { word:'Night',    pronunciation:'/naɪt/',          icon:'dark_mode',        image:'', aiEmoji:'🌙' },
            { word:'Morning',  pronunciation:'/ˈmɔːr.nɪŋ/',    icon:'wb_twilight',      image:'', aiEmoji:'🌅' },
            { word:'Today',    pronunciation:'/təˈdeɪ/',        icon:'today',            image:'', aiEmoji:'📅' },
            { word:'Tomorrow', pronunciation:'/təˈmɒr.əʊ/',    icon:'event_upcoming',   image:'', aiEmoji:'⏭️' },
            { word:'Week',     pronunciation:'/wiːk/',           icon:'date_range',       image:'', aiEmoji:'🗓️' },
            { word:'Month',    pronunciation:'/mʌnθ/',           icon:'calendar_month',   image:'', aiEmoji:'📆' },
            { word:'Year',     pronunciation:'/jɪər/',           icon:'event',            image:'', aiEmoji:'🎊' },
        ]
    },
    travel: {
        id:'travel', label:'Travel Ready', emoji:'✈️', badgeId:'explorer', cards:[
            {word:'Passport',pronunciation:'/ˈpɑːs.pɔːrt/',icon:'badge',image:'',aiEmoji:'🛂'},
            {word:'Airport',pronunciation:'/ˈeə.pɔːrt/',icon:'flight',image:'',aiEmoji:'🛫'},
            {word:'Ticket',pronunciation:'/ˈtɪk.ɪt/',icon:'confirmation_number',image:'',aiEmoji:'🎫'},
            {word:'Suitcase',pronunciation:'/ˈsuːt.keɪs/',icon:'luggage',image:'',aiEmoji:'🧳'},
            {word:'Hotel',pronunciation:'/həʊˈtel/',icon:'hotel',image:'',aiEmoji:'🏨'},
            {word:'Map',pronunciation:'/mæp/',icon:'map',image:'',aiEmoji:'🗺️'},
            {word:'Train',pronunciation:'/treɪn/',icon:'train',image:'',aiEmoji:'🚆'},
            {word:'Beach',pronunciation:'/biːtʃ/',icon:'beach_access',image:'',aiEmoji:'🏖️'},
            {word:'Journey',pronunciation:'/ˈdʒɜː.ni/',icon:'route',image:'',aiEmoji:'🧭'},
            {word:'Arrival',pronunciation:'/əˈraɪ.vəl/',icon:'flight_land',image:'',aiEmoji:'📍'}
        ]
    },
    school: {
        id:'school', label:'School Day', emoji:'🎒', badgeId:'explorer', cards:[
            {word:'Backpack',pronunciation:'/ˈbæk.pæk/',icon:'backpack',image:'',aiEmoji:'🎒'},
            {word:'Pencil',pronunciation:'/ˈpen.səl/',icon:'edit',image:'',aiEmoji:'✏️'},
            {word:'Notebook',pronunciation:'/ˈnəʊt.bʊk/',icon:'menu_book',image:'',aiEmoji:'📓'},
            {word:'Classroom',pronunciation:'/ˈklɑːs.ruːm/',icon:'school',image:'',aiEmoji:'🏫'},
            {word:'Homework',pronunciation:'/ˈhəʊm.wɜːk/',icon:'assignment',image:'',aiEmoji:'📝'},
            {word:'Question',pronunciation:'/ˈkwes.tʃən/',icon:'help',image:'',aiEmoji:'❓'},
            {word:'Answer',pronunciation:'/ˈɑːn.sər/',icon:'check_circle',image:'',aiEmoji:'✅'},
            {word:'Lesson',pronunciation:'/ˈles.ən/',icon:'auto_stories',image:'',aiEmoji:'📖'},
            {word:'Learn',pronunciation:'/lɜːn/',icon:'psychology',image:'',aiEmoji:'🧠'},
            {word:'Practice',pronunciation:'/ˈpræk.tɪs/',icon:'fitness_center',image:'',aiEmoji:'🎯'}
        ]
    },
    conversation: {
        id:'conversation', label:'Everyday Phrases', emoji:'💬', badgeId:'chat_master', cards:[
            {word:'Hello!',pronunciation:'/həˈləʊ/',icon:'waving_hand',image:'',aiEmoji:'👋'},
            {word:'Please',pronunciation:'/pliːz/',icon:'volunteer_activism',image:'',aiEmoji:'🙏'},
            {word:'Thank you',pronunciation:'/θæŋk juː/',icon:'favorite',image:'',aiEmoji:'💛'},
            {word:'Excuse me',pronunciation:'/ɪkˈskjuːz miː/',icon:'record_voice_over',image:'',aiEmoji:'🙋'},
            {word:'How are you?',pronunciation:'/haʊ ɑː juː/',icon:'sentiment_satisfied',image:'',aiEmoji:'😊'},
            {word:'I am fine',pronunciation:'/aɪ æm faɪn/',icon:'thumb_up',image:'',aiEmoji:'👍'},
            {word:'I need help',pronunciation:'/aɪ niːd help/',icon:'support',image:'',aiEmoji:'🆘'},
            {word:'Where is it?',pronunciation:'/weər ɪz ɪt/',icon:'location_on',image:'',aiEmoji:'📍'},
            {word:'See you soon',pronunciation:'/siː juː suːn/',icon:'waving_hand',image:'',aiEmoji:'👋'},
            {word:'Have a good day!',pronunciation:'/hæv ə ɡʊd deɪ/',icon:'light_mode',image:'',aiEmoji:'☀️'}
        ]
    }
};

// ── Web Speech ────────────────────────────────────────────────────────────────
let speechVersion = 0;
function speakWord(word) {
    const version = ++speechVersion;
    const status = document.getElementById('fc-audio-status');
    const failed = () => {
        if (status && version === speechVersion) status.textContent = 'Áudio indisponível. Tente ouvir de novo.';
    };
    // Voz da Capy (ElevenLabs, voz-capy.js); a do navegador fica de reserva lá dentro.
    if (window.CapyVoz) {
        if (status) status.textContent = '';
        CapyVoz.falar(word, { rate: 0.85 });
        return;
    }
    try {
        if (!window.speechSynthesis) return failed();
        if (status) status.textContent = '';
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(word);
        utt.lang = 'en-US';
        utt.rate = 0.85;
        utt.pitch = 1.1;
        utt.onerror = failed;
        window.speechSynthesis.speak(utt);
    } catch (_) { failed(); }
}

// ── Active deck state ─────────────────────────────────────────────────────────
let activeDeckId    = 'forest';
let currentCardIndex = 0;

function getActiveDeck() {
    return DECKS[activeDeckId];
}

// ── Switch deck ───────────────────────────────────────────────────────────────
function switchDeck(deckId) {
    activeDeckId     = deckId;
    currentCardIndex = 0;
    updateFlashcard();
    updateDeckPicker();
}

// ── Card display ──────────────────────────────────────────────────────────────
function updateFlashcard() {
    stopReviewEntry();
    const deck = getActiveDeck();
    const card = deck.cards[currentCardIndex];

    if (typeof resetTranslation === 'function') resetTranslation();
    speechVersion++;
    const audioStatus = document.getElementById('fc-audio-status');
    if (audioStatus) audioStatus.textContent = '';
    const imgEl = document.getElementById('card-image');
    const placeholder = document.getElementById('card-emoji-placeholder');
    const fallback = () => {
        imgEl.style.display = 'none';
        placeholder.classList.toggle('material-symbols-outlined', !card.aiEmoji);
        placeholder.textContent = card.aiEmoji || card.icon || 'style';
        placeholder.style.display = '';
    };
    if (imgEl && placeholder) {
        imgEl.onload = imgEl.onerror = null;
        imgEl.removeAttribute('src');
        fallback();
        if (card.image) {
            imgEl.onerror = fallback;
            imgEl.onload = () => {
                imgEl.style.display = '';
                placeholder.style.display = 'none';
            };
            imgEl.src = card.image;
        }
    }

    document.getElementById('card-icon').innerText  = card.icon  || 'style';
    document.getElementById('card-word').innerText  = card.word;
    document.getElementById('card-pron').innerText  = card.pronunciation;

    // Deck label
    const deckLabelEl = document.getElementById('deck-label');
    if (deckLabelEl) deckLabelEl.textContent = deck.emoji + ' ' + deck.label;

    // Progress
    document.getElementById('progress-text').innerText =
        `${currentCardIndex + 1} / ${deck.cards.length} ${deck.cards.length === 1 ? 'cartão' : 'cartões'}`;
    const progressPercent = ((currentCardIndex + 1) / deck.cards.length) * 100;
    document.getElementById('progress-bar-fill').style.width = `${progressPercent}%`;

    // Reset flip
    const container = document.getElementById('card-container');
    if (container) container.classList.remove('flipped');
    updateFavoriteButton();
}

function nextCard() {
    const deck = getActiveDeck();
    if (currentCardIndex < deck.cards.length - 1) {
        currentCardIndex++;
        updateFlashcard();
    } else {
        finishDeck();
    }
}

function flashcardKey(card) {
    return `${activeDeckId}:${card.word}`;
}

function getFlashcardRatings() {
    try { return JSON.parse(localStorage.getItem('capyFlashcardRatings') || '{}'); }
    catch (e) { return {}; }
}

function getFavoriteCards() {
    try { return JSON.parse(localStorage.getItem('capyFlashcardFavorites') || '{}'); }
    catch (e) { return {}; }
}

function toggleFavoriteCard() {
    const card = getActiveDeck().cards[currentCardIndex];
    const favorites = getFavoriteCards();
    const key = flashcardKey(card);
    if (favorites[key]) delete favorites[key]; else favorites[key] = { deckId:activeDeckId, word:card.word };
    localStorage.setItem('capyFlashcardFavorites', JSON.stringify(favorites));
    updateFavoriteButton();
    updateMasterySummary();
}

function updateFavoriteButton() {
    const btn = document.getElementById('favorite-card-btn');
    if (!btn) return;
    const card = getActiveDeck().cards[currentCardIndex];
    const active = !!getFavoriteCards()[flashcardKey(card)];
    btn.textContent = active ? '★ Favoritado' : '☆ Favoritar';
    btn.setAttribute('aria-pressed', String(active));
}

function shuffleActiveDeck() {
    const deck = getActiveDeck();
    deck.cards = [...deck.cards].sort(() => Math.random() - .5);
    currentCardIndex = 0;
    updateFlashcard();
}

function startQuickSession() {
    const source = getActiveDeck();
    const cards = [...source.cards].sort(() => Math.random() - .5).slice(0, 5);
    const id = `quick_${source.id}`;
    DECKS[id] = { id, label:'Sessão rápida', emoji:'⚡', badgeId:'explorer', cards };
    switchDeck(id);
}

function reviewFavoriteCards() {
    const favorites = getFavoriteCards();
    const cards = [];
    Object.values(DECKS).forEach(deck => deck.cards.forEach(card => {
        if (favorites[`${deck.id}:${card.word}`] && !cards.some(item => item.word === card.word)) cards.push(card);
    }));
    if (!cards.length) return;
    DECKS.favorites = { id:'favorites', label:'Favoritos', emoji:'⭐', badgeId:'explorer', cards };
    switchDeck('favorites');
}

function rateCard(status) {
    const card = getActiveDeck().cards[currentCardIndex];
    const ratings = getFlashcardRatings();
    ratings[flashcardKey(card)] = status;
    localStorage.setItem('capyFlashcardRatings', JSON.stringify(ratings));
    updateMasterySummary();
    nextCard();
}

// A temporary, inert surface grows from the tapped button. The real card
// never moves or loses its hit area, and changing cards cancels the effect.
let stopReviewEntry = () => {};
function enterReviewCard(from) {
    const target = document.getElementById('card-container');
    const flip = document.getElementById('fc-flip-button');
    if (!target || !flip) return;
    const bounds = target.getBoundingClientRect();
    if (bounds.top < 75 || flip.getBoundingClientRect().bottom > innerHeight - 75) {
        target.scrollIntoView({ block:'center', behavior:'instant' });
    }
    flip.focus({ preventScroll:true });
    if (!from?.width || !from.height || !target.animate ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const to = target.getBoundingClientRect();
    if (!to.width || !to.height) return;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const surface = document.createElement('span');
    surface.className = 'fc-review-entry';
    surface.setAttribute('aria-hidden', 'true');
    target.appendChild(surface);
    const motion = surface.animate([
        { transform:`translate(${dx}px, ${dy}px) scale(${from.width/to.width}, ${from.height/to.height})`, opacity:1 },
        { transform:'translate(0, 0) scale(1, 1)', opacity:0.88, offset:0.75 },
        { transform:'translate(0, 0) scale(1, 1)', opacity:0 }
    ], { duration:340, easing:'cubic-bezier(.22,.78,.32,1)' });
    const reveal = target.querySelector('.card-flip-inner').animate(
        [{ opacity:0 }, { opacity:0, offset:0.36 }, { opacity:1 }],
        { duration:340, easing:'ease-out' }
    );
    const cleanup = () => {
        if (stopReviewEntry !== cleanup) return;
        stopReviewEntry = () => {};
        motion.cancel();
        reveal.cancel();
        surface.remove();
        target.removeEventListener('pointerdown', cleanup);
        flip.removeEventListener('click', cleanup);
    };
    stopReviewEntry = cleanup;
    target.addEventListener('pointerdown', cleanup);
    flip.addEventListener('click', cleanup);
    motion.onfinish = motion.oncancel = cleanup;
}

function reviewLearningCards(source) {
    const ratings = getFlashcardRatings();
    const cards = getActiveDeck().cards.filter(card => ratings[flashcardKey(card)] === 'learning');
    if (!cards.length) return;
    const from = source?.getBoundingClientRect();
    const reviewId = `review_${activeDeckId}`;
    DECKS[reviewId] = { id:reviewId, label:'Revisão de difíceis', emoji:'🧠', badgeId:'explorer', cards };
    switchDeck(reviewId);
    if (from) enterReviewCard(from);
}

function updateMasterySummary() {
    const el = document.getElementById('mastery-summary');
    if (!el) return;
    const ratings = getFlashcardRatings();
    const deck = getActiveDeck();
    const known = deck.cards.filter(card => ratings[flashcardKey(card)] === 'known').length;
    const learning = deck.cards.filter(card => ratings[flashcardKey(card)] === 'learning').length;
    const favoriteCount = Object.keys(getFavoriteCards()).length;
    el.innerHTML = `<span><strong>${known}</strong>Já sei</span><span><strong>${learning}</strong>Revisando</span><span><strong>${favoriteCount}</strong>Favoritos</span>`;
    const hint = document.getElementById('fc-review-hint');
    if (hint) hint.hidden = learning > 0 || favoriteCount > 0;
    const reviewBtn = document.getElementById('review-learning-btn');
    if (reviewBtn) reviewBtn.disabled = learning === 0;
    const reviewNow = document.getElementById('fc-review-now');
    if (reviewNow) {
        reviewNow.hidden = learning === 0;
        document.getElementById('fc-review-now-label').textContent = learning === 1
            ? 'Revisar 1 cartão difícil'
            : `Revisar ${learning} cartões difíceis`;
    }
    const favoriteBtn = document.getElementById('review-favorites-btn');
    if (favoriteBtn) favoriteBtn.disabled = favoriteCount === 0;
}

function finishDeck() {
    const deck = getActiveDeck();
    if (window.Store) {
        Store.addXP(50);
        Store.activateStreak();
        Store.unlockBadge(deck.badgeId || 'explorer');
        Store.completeActivity('flashcards');
    }
    // Per-day flag read by the "Flashcards do Dia" node on the daily trail
    // (learn.html) to show its done state — same convention as newsline,
    // historyline and music_lab.
    try {
        const today = capyHojeBR();
        localStorage.setItem('capyFlashXpDone_' + today, '1');
    } catch (e) { /* storage unavailable — the deck still counts, just no badge on the trail */ }
    showDeckComplete();
}

function showDeckComplete() {
    const deck = getActiveDeck();
    const dialog = document.createElement('dialog');
    dialog.id = 'deck-complete-overlay';
    dialog.className = 'fc-done';
    dialog.setAttribute('aria-labelledby', 'fc-done-title');
    dialog.innerHTML = `
        <div id="deck-complete-card">
            <span class="material-symbols-outlined fc-award" aria-hidden="true">workspace_premium</span>
            <h2 id="fc-done-title">Sessão concluída!</h2>
            <p class="fc-xp">+50 XP</p>
            <p class="fc-finished-deck"></p>
            <div class="fc-finish-actions">
                <button type="button" class="fc-button fc-button-primary" id="fc-again" autofocus>
                    <span class="material-symbols-outlined fc-icon" aria-hidden="true">replay</span>Estudar de novo
                </button>
                <button type="button" class="fc-button" id="fc-quiz">
                    <span class="material-symbols-outlined fc-icon" aria-hidden="true">auto_awesome</span>Quiz com IA
                </button>
                <a class="fc-button fc-next" href="6_Home_Forest_Expedition.html">Voltar ao início</a>
            </div>
        </div>`;
    dialog.querySelector('.fc-finished-deck').textContent =
        `${deck.label} · ${deck.cards.length} ${deck.cards.length === 1 ? 'cartão' : 'cartões'}`;
    dialog.querySelector('#fc-again').onclick = () => dialog.close();
    dialog.querySelector('#fc-quiz').onclick = launchAIQuiz;
    dialog.addEventListener('close', () => {
        dialog.remove();
        currentCardIndex = 0;
        updateFlashcard();
        document.getElementById('fc-flip-button')?.focus();
    }, { once:true });
    document.body.appendChild(dialog);
    dialog.showModal();
}

// ── Launch AI Quiz ────────────────────────────────────────────────────────────
function launchAIQuiz() {
    const deck  = getActiveDeck();
    const words = deck.cards.map(c => c.word).join(',');
    const url   = `ai_quiz.html?deck=${deck.id}&label=${encodeURIComponent(deck.label)}&words=${encodeURIComponent(words)}`;
    window.location.href = url;
}

// ── Deck picker renderer ──────────────────────────────────────────────────────
function updatePaging() {
    const picker = document.getElementById('deck-picker');
    const back = document.getElementById('fc-back');
    const next = document.getElementById('fc-next');
    if (!picker || !back || !next) return;
    back.disabled = picker.scrollLeft <= 1;
    next.disabled = picker.scrollLeft + picker.clientWidth >= picker.scrollWidth - 1;
}

function updateDeckPicker() {
    const picker = document.getElementById('deck-picker');
    if (!picker) return;
    const restoreFocus = picker.contains(document.activeElement);
    picker.replaceChildren();
    Object.values(DECKS).forEach(deck => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'fc-chip';
        chip.setAttribute('aria-pressed', String(deck.id === activeDeckId));
        chip.textContent = deck.emoji + ' ' + deck.label;
        chip.onclick = () => switchDeck(deck.id);
        picker.appendChild(chip);
    });
    const active = picker.querySelector('[aria-pressed="true"]');
    if (active) {
        if (restoreFocus) active.focus({ preventScroll:true });
        const box = active.getBoundingClientRect();
        const bounds = picker.getBoundingClientRect();
        if (box.left < bounds.left || box.right > bounds.right) {
            picker.scrollLeft += box.left - bounds.left - 4;
        }
    }
    updatePaging();
    updateMasterySummary();
    syncAITopics();
}

// ── AI Topic Discovery ────────────────────────────────────────────────────────
const AI_TOPICS = [
    { id: 'weather',   label: 'Weather',   emoji: '⛅' },
    { id: 'transport', label: 'Transport', emoji: '🚗' },
    { id: 'space',     label: 'Space',     emoji: '🚀' },
    { id: 'clothes',   label: 'Clothes',   emoji: '👕' },
    { id: 'sports',    label: 'Sports',    emoji: '⚽' },
    { id: 'school',    label: 'School',    emoji: '🏫' },
    { id: 'kitchen',   label: 'Kitchen',   emoji: '🍳' },
    { id: 'garden',    label: 'Garden',    emoji: '🌻' },
    { id: 'ocean',     label: 'Ocean',     emoji: '🌊' },
    { id: 'music',     label: 'Music',     emoji: '🎵' },
    { id: 'technology',label: 'Technology',emoji: '💻' },
    { id: 'travel',    label: 'Travel',    emoji: '✈️' },
    { id: 'health',    label: 'Health',    emoji: '🩺' },
    { id: 'shopping',  label: 'Shopping',  emoji: '🛒' },
    { id: 'birthday',  label: 'Birthday',  emoji: '🎂' },
    { id: 'camping',   label: 'Camping',   emoji: '⛺' },
    { id: 'farm',      label: 'Farm',      emoji: '🚜' },
    { id: 'restaurant',label: 'Restaurant',emoji: '🍽️' },
    { id: 'toys',      label: 'Toys',      emoji: '🧸' },
    { id: 'insects',   label: 'Insects',   emoji: '🐞' },
];

const topicNames = {
    weather:'Clima', transport:'Transporte', space:'Espaço', clothes:'Roupas', sports:'Esportes',
    school:'Escola', kitchen:'Cozinha', garden:'Jardim', ocean:'Oceano', music:'Música',
    technology:'Tecnologia', travel:'Viagem', health:'Saúde', shopping:'Compras', birthday:'Aniversário',
    camping:'Acampamento', farm:'Fazenda', restaurant:'Restaurante', toys:'Brinquedos', insects:'Insetos'
};
let aiDeckLoading = false;
function syncAITopics() {
    const container = document.getElementById('ai-topics-row');
    if (!container) return;
    container.querySelectorAll('[data-topic]').forEach(chip => {
        chip.disabled = aiDeckLoading;
        chip.setAttribute('aria-pressed', String('ai_' + chip.dataset.topic === activeDeckId));
    });
    const status = document.getElementById('ai-deck-status');
    if (status?.dataset.state === 'ready' && status.dataset.deck !== activeDeckId) {
        status.textContent = '';
        status.dataset.state = '';
        document.getElementById('fc-ai-start').hidden = true;
    }
}
function renderAITopics() {
    const container = document.getElementById('ai-topics-row');
    if (!container) return;
    container.innerHTML = `
        <div class="fc-topic-grid" role="group" aria-label="Temas dos baralhos com IA">
            ${AI_TOPICS.map(t => `
                <button type="button" id="ai-chip-${t.id}" class="fc-chip" data-topic="${t.id}">
                    <span aria-hidden="true">${t.emoji}</span>${topicNames[t.id]}
                </button>`).join('')}
        </div>
        <div id="ai-deck-status" role="status"></div>
        <button type="button" class="fc-button" id="fc-ai-retry" hidden>Tentar novamente</button>
        <button type="button" class="fc-button fc-button-primary" id="fc-ai-start" hidden>Ir para o baralho</button>`;
    container.querySelectorAll('[data-topic]').forEach(chip => {
        chip.onclick = () => loadAIDeck(chip.dataset.topic);
    });
    document.getElementById('fc-ai-start').onclick = () => {
        document.querySelector('.fc-study').scrollIntoView({ block:'center' });
        document.getElementById('fc-flip-button').focus({ preventScroll:true });
    };
    syncAITopics();
}
function validAICards(cards) {
    return Array.isArray(cards) && cards.length > 0 &&
        cards.every(c => typeof c?.word === 'string' && c.word.trim());
}
async function loadAIDeck(topicId) {
    if (aiDeckLoading) return;
    const topic = AI_TOPICS.find(t => t.id === topicId);
    if (!topic) return;
    const name = topicNames[topic.id];
    const cacheKey = `capyAIDeck_${topicId}_${capyHojeBR()}`;
    const status = document.getElementById('ai-deck-status');
    const retry = document.getElementById('fc-ai-retry');
    const start = document.getElementById('fc-ai-start');
    function setState(state, message) {
        status.dataset.state = state;
        status.dataset.deck = 'ai_' + topicId;
        status.textContent = message;
        retry.hidden = state !== 'error' && state !== 'empty';
        start.hidden = state !== 'ready';
        retry.onclick = () => loadAIDeck(topicId);
        if (state === 'loading') status.scrollIntoView({ block:'nearest' });
    }
    aiDeckLoading = true;
    syncAITopics();
    setState('loading', `Preparando o baralho: ${name}…`);
    try {
        let cards;
        try { cards = JSON.parse(localStorage.getItem(cacheKey) || 'null'); }
        catch (_) { /* invalid cache: fetch a fresh deck below */ }
        if (!validAICards(cards)) {
            const res = await fetch('/api/flashcard-deck', {
                method:'POST', headers:{ 'Content-Type':'application/json' },
                body:JSON.stringify({ topic:topic.label })
            });
            if (!res.ok) throw new Error('deck');
            const json = await res.json();
            if (json?.error) throw new Error('deck');
            const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
            cards = JSON.parse(raw.replace(/```json|```/gi, '').trim());
            if (!validAICards(cards)) {
                setState('empty', `Nenhum cartão disponível para ${name}. Escolha outro tema ou tente novamente.`);
                return;
            }
            try { localStorage.setItem(cacheKey, JSON.stringify(cards)); }
            catch (_) { /* keep this session usable without storage */ }
        }
        applyAIDeck(topic, cards);
        setState('ready', `${name} · ${cards.length} ${cards.length === 1 ? 'cartão pronto' : 'cartões prontos'}`);
    } catch (_) {
        setState('error', `Não foi possível carregar o baralho: ${name}.`);
    } finally {
        aiDeckLoading = false;
        syncAITopics();
    }
}

function applyAIDeck(topic, cards) {
    // Build deck object in the same shape as DECKS entries
    const deckId = `ai_${topic.id}`;
    DECKS[deckId] = {
        id:      deckId,
        label:   `${topicNames[topic.id]} (IA)`,
        emoji:   topic.emoji,
        badgeId: 'explorer',
        cards:   cards.map(c => ({
            word:          c.word,
            pronunciation: c.pronunciation || '',
            icon:          'auto_awesome',
            image:         '',
            hint:          c.hint || '',
            example:       c.example || '',
            aiEmoji:       c.emoji || topic.emoji,
        }))
    };
    switchDeck(deckId);
}

// ── Boot ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    updateDeckPicker();
    updateFlashcard();
    renderAITopics();
    const picker = document.getElementById('deck-picker');
    if (!picker) return;
    const page = dir => picker.scrollBy({ left:dir * picker.clientWidth * .8 });
    document.getElementById('fc-back')?.addEventListener('click', () => page(-1));
    document.getElementById('fc-next')?.addEventListener('click', () => page(1));
    picker.addEventListener('scroll', updatePaging, { passive:true });
    window.addEventListener('resize', updatePaging);
    document.fonts?.ready.then(updatePaging);
});
