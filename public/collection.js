/* Справочник витрины. Источники описаний нот и предметных снимков указаны у каждого аромата.
   Привычные покупателю названия в also помогают искать направление. Они не означают совпадения составов.
   На первом экране — иллюстрация на основе фотографии продавца. */
const shop = { telegram: 'arjenoir' };
const perfumes = [
  {
    id:'scorpio', name:'Scorpio', brand:'French Avenue', photo:'scorpio.jpg',
    notes:['Ром','Табак','Ваниль'], more:'Розовый перец, нероли, лимон, давана, ветивер, шалфей, стиракс',
    mood:'Пряный и тёплый', occasions:['evening','gift','cool'], family:['spice','sweet','wood'], exclude:['booze','tobacco','sweet'],
    text:'Розовый перец и лимон дают яркое начало. Затем появляется ром, а на коже остаётся тёплый табак с мягкой ванилью.',
    tip:'Для прохладного вечера, если нравится контраст сухого табака и сладкой ванили.',
    also:'Jazz Club Maison Margiela джаз клаб скорпио скорпион франц авеню', fill:0.84,
    source:'https://frenchavenue.com/products/scorpio'
  },
  {
    id:'cherry', name:'Cherry Bouquet', brand:'Afnan', photo:'cherry.jpg',
    notes:['Тёмная вишня','Миндаль','Роза'], more:'Вишнёвый ликёр, слива, жасмин, малина, гвоздика, кедр, пачули, ветивер, ваниль',
    mood:'Сочный и миндальный', occasions:['gift','evening','cool'], family:['fruit','sweet','flower'], exclude:['booze','sweet','flower'],
    text:'Сначала — кисло-сладкая вишня с миндалём и каплей ликёра. За ней раскрываются роза и слива, а в конце появляется тёплая древесина.',
    tip:'Если хочется ягодного аромата с лёгкой горчинкой вишнёвой косточки.',
    also:'Tom Ford Lost Cherry лост черри афнан черри букет ягоды вишневый', fill:0.90,
    source:'https://afnan.com/products/cherry-bouquet'
  },
  {
    id:'empire', name:'Amber Empire', brand:'French Avenue', photo:'empire.png',
    notes:['Амбра','Ликёр','Сандал'], more:'Кашемировое дерево, кедр, ванильное дерево, тростниковый сахар, мускус, бобы тонка',
    mood:'Бархатистый и амбровый', occasions:['cool','evening','gift'], family:['sweet','wood'], exclude:['booze','sweet'],
    text:'Ликёрная сладость постепенно уступает кедру и золотистой амбре. В послевкусии — сливочный сандал и мягкий мускус.',
    tip:'Стоит попробовать в холодную погоду, если нравятся сладкие древесные композиции.',
    also:'Blonde Amber Clive Christian блонд амбер клайв кристиан эмпайр амбровый',fill:0.69,
    source:'https://frenchavenue.com/products/amber-empire',imageSource:'Фото продавца'
  },
  {
    id:'wood', name:'Art of Wood', brand:'Lattafa', photo:'wood.webp',
    notes:['Грейпфрут','Кедр','Ветивер'], more:'Бергамот, розовый перец, роза, пачули, дубовый мох, ваниль',
    mood:'Свежий и древесный', occasions:['warm','day','office','gift'], family:['fresh','wood'], exclude:['flower'],
    text:'Грейпфрут и бергамот ощущаются как свежая цедра. Розовый перец добавляет остроты, а ветивер и мох делают аромат суше.',
    tip:'Если хочется цитрусовой свежести с прохладной древесной нотой на каждый день.',
    also:'арт оф вуд латтафа цитрус цитрусовые свежий лето дерево',fill:0.94,
    source:'https://lattafa.com/product/art-of-wood/',imageSource:'https://www.lattafa-usa.com/products/art-of-wood'
  },
  {
    id:'eclair', name:'Eclair Affair', brand:'French Avenue', photo:'eclair.jpg',
    notes:['Кокосовое молоко','Карамель','Ваниль'], more:'Жасмин, амбра, мускус, бобы тонка',
    mood:'Сливочный и сладкий', occasions:['gift','cool','evening'], family:['sweet','flower'], exclude:['sweet','flower'],
    text:'Пахнет нежным кокосовым кремом и ванилью. Жасмин оттеняет десертную сладость, а карамель становится заметнее чуть позже.',
    tip:'Для тех, кто ищет мягкий молочный аромат с ощущением тёплого десерта.',
    also:'рафаэлло эклер эклэр эклер афэр бланш бет Blanche Bete Liquides Imaginaires сливочный молочный',fill:1.13,
    source:'https://frenchavenue.com/products/eclair-affair'
  },
  {
    id:'pinnace', name:'Pinnace Noir', brand:'French Avenue', photo:'pinnace.jpg',
    notes:['Яблоко','Корица','Кедр'], more:'Бергамот, лимон, апельсиновый цвет, гвоздика, сандал, ваниль',
    mood:'Фруктовый и пряный', occasions:['day','office','warm','gift'], family:['fresh','fruit','spice','wood'], exclude:['flower'],
    text:'Сочное яблоко и цитрусы сменяются корицей и гвоздикой. Древесная база сглаживает пряность, оставляя немного ванили.',
    tip:'Вариант для офиса или учёбы, если хочется свежего начала и более тёплого раскрытия.',
    also:'пиннас нуар пинейс пиннасе boss bottled intense босс боттлд цитрусовый цитрусы',fill:1.04,
    source:'https://frenchavenue.com/products/pinnace-noir'
  },
  {
    id:'fakhar', name:'Fakhar Women', brand:'Lattafa', photo:'fakhar.webp',
    notes:['Гранат','Жасмин','Гардения'], more:'Лилия, роза, альдегиды, ваниль, белый мускус, сандал',
    mood:'Светлый и цветочный', occasions:['gift','day','warm','office'], family:['flower','fruit'], exclude:['flower','sweet'],
    text:'За ярким фруктовым началом с гранатом раскрывается букет белых цветов. В конце остаются нежный мускус и немного ванили.',
    tip:'Когда в подарке хочется передать ощущение свежего букета с фруктовой сладостью.',
    also:'фахар латтафа rose роза лантерди givenchy interdit белые цветы',fill:0.97,
    source:'https://lattafa.com/product/fakhar-lattafa-women/',imageSource:'https://www.lattafa-usa.com/products/fakhar'
  },
  {
    id:'asad', name:'Asad Bourbon', brand:'Lattafa', photo:'asad.jpg',
    notes:['Слива','Какао','Ваниль'], more:'Розовый перец, лаванда, давана, мускатный орех, ветивер, амбра',
    mood:'Пряный и гурманский', occasions:['cool','evening','gift'], family:['spice','sweet','fruit'], exclude:['sweet','flower'],
    text:'Мирабель и лаванда дают контраст сладкого и прохладного. Чуть позже слышны какао с мускатным орехом и бурбонская ваниль.',
    tip:'Хороший повод познакомиться с пряными ароматами, если любите какао и мягкую ваниль.',
    also:'асад бурбон латтафа armani stronger with you intensely azzaro the most wanted аззаро',fill:0.64,
    source:'https://lattafa.com/product/asad-bourbon/',imageSource:'https://dupes.se/en/products/lattafa-asad-bourbon-edp-100ml'
  },
  {
    id:'tobacco', name:'Amber Oud Tobacco Edition', brand:'Al Haramain', photo:'tobacco.jpg',
    notes:['Табак','Корица','Какао'], more:'Имбирь, чёрный перец, гвоздика, бобы тонка, ваниль, ладан, сухофрукты',
    mood:'Насыщенный и табачный', occasions:['cool','evening'], family:['spice','sweet','wood'], exclude:['tobacco','sweet'],
    text:'Вначале — табачный лист, имбирь и корица. Какао с ванилью смягчают пряности, а тёмный табак и сухофрукты остаются в шлейфе.',
    tip:'Для прохладного вечера, если хочется, чтобы табак был главной нотой.',
    also:'аль харамейн амбер уд тобакко ваниль Tom Ford Tobacco Vanille том форд',fill:0.79,
    source:'https://shop.alharamainperfumes.com/eu/amber-oud-tobacco-100ml.html'
  }
];
