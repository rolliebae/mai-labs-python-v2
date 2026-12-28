/* Справочник проверяемых направлений. Указание inspired означает только
   явно заявленное производителем вдохновение, а не гарантию идентичности.
   inCatalog — идентификатор позиции существующей витрины, не факт наличия.
   Отдельные позиции без inCatalog не добавляются в ассортимент автоматически. */
const dupeOriginals = [
 {name:'Armani Power of You',source:'https://www.armanibeauty.co.uk/perfume/womens-perfumes/emporio-armani-for-her/emporio-armani-power-of-you-eau-de-parfum/ww-01050-arm.html',aliases:['Power of You','Giorgio Armani Power of You','Emporio Armani Power of You','Армани Пауэр оф Ю','Пауэр оф ю','Павер оф ю'],
  options:[
   {name:'DUA She Is Power',kind:'inspired',why:'Производитель прямо указывает Power of You как источник вдохновения.',source:'https://theduabrand.com/collections/new-arrivals/products/she-is-power'},
   {name:'Bujairami Only Ever',kind:'inspired',why:'Автор композиции указывает Power of You; заявлены маракуйя, франжипани и ваниль.',source:'https://bujairami.com.au/products/only-ever-inspired-by-power-of-you-giorgio-armani-50ml'},
   {name:'Lattafa Ana Abiyedh Passion',kind:'similar',why:'Общее фруктово-ванильное направление: маракуйя и ваниль. У Lattafa иная цветочная и древесная основа.',source:'https://lattafa.com/product/ana-abiyedh-passion/'}
  ]},
 {name:'Tom Ford Lost Cherry',aliases:['Lost Cherry','Лост Черри','Том Форд Лост Черри'],
  options:[{inCatalog:'cherry',kind:'similar',why:'Вишня, горький миндаль и сладкая ликёрная нота.'},
  {name:'DUA Popped Cherry',kind:'inspired',why:'Производитель прямо называет Lost Cherry оригиналом, на который ориентировался.',source:'https://theduabrand.com/collections/cherry-collection/products/popped-cherry'}]},
 {name:'Maison Margiela Jazz Club',aliases:['Jazz Club','Replica Jazz Club','Maison Martin Margiela Jazz Club','Джаз Клаб','Джаз Клуб'],
  options:[{inCatalog:'scorpio',kind:'similar',why:'Тёплый аккорд рома, табака и ванили.'},{name:'DUA Jazz',kind:'inspired',why:'Производитель прямо называет Jazz Club источником вдохновения.',source:'https://theduabrand.com/products/jazz?variant=42433008631985'}]},
 {name:'MFK Baccarat Rouge 540',aliases:['Baccarat Rouge 540','Baccarat Rouge','Maison Francis Kurkdjian Baccarat Rouge 540','Баккара Руж 540','Баккара 540','Баккара Руж'],
 options:[{name:'DUA Casino Royale',kind:'inspired',why:'Интерпретация Baccarat Rouge 540 по заявлению производителя; шафран, цветочная амбра и древесное тепло.',source:'https://theduabrand.com/products/casino-royale'}]},
 {name:'Clive Christian Blonde Amber',aliases:['Blonde Amber','Блонд Амбер','Клайв Кристиан Блонд Амбер'],
 options:[{inCatalog:'empire',kind:'similar',why:'Амбровый, древесный и сладко-ликёрный характер.'}]},
 {name:'Liquides Imaginaires Blanche Bête',aliases:['Blanche Bete','Blanche Bête','Бланш Бет','Бланш Бэт'],
 options:[{inCatalog:'eclair',kind:'similar',why:'Сливочно-молочное, цветочное и ванильное направление.'}]},
 {name:'Hugo Boss Bottled Intense',aliases:['Boss Bottled Intense','Bottled Intense','Босс Боттлд Интенс'],
 options:[{inCatalog:'pinnace',kind:'similar',why:'Яблочно-пряный характер с древесной базой.'}]},
 {name:'Givenchy L’Interdit',aliases:['Givenchy L Interdit','Givenchy Interdit','L’Interdit','L Interdit','Linterdit','Живанши Лантерди','Лантерди'],
 options:[{inCatalog:'fakhar',kind:'similar',why:'Белые цветы и сладкая фруктовая свежесть.'}]},
 {name:'Armani Stronger With You Intensely',aliases:['Emporio Armani Stronger With You Intensely','Stronger With You Intensely','Стронгер виз ю интенсли'],
 options:[{inCatalog:'asad',kind:'similar',why:'Тёплое сладкое пряное направление; не точная копия.'}]},
 {name:'Azzaro The Most Wanted',aliases:['The Most Wanted','Azzaro Most Wanted','Аззаро Мост Вантед'],
 options:[{inCatalog:'asad',kind:'similar',why:'Согревающий сладко-пряный характер с бурбонской ванилью.'}]},
 {name:'Tom Ford Tobacco Vanille',aliases:['Tobacco Vanille','Tom Ford Tobacco Vanilla','Табакко Ваниль','Табако ваниль','Том Форд Табакко Ваниль'],
 options:[{inCatalog:'tobacco',kind:'similar',why:'Табак, ваниль, пряности и какао.'}]}
];
