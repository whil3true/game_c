export const local = (pair, lang) => pair[lang === 'ru' ? 0 : 1];
export const families = {
  sword:{range:2.55,arc:1.04,wind:.18,hit:.15,recover:.27,cost:12,damage:23,poise:13,block:true},
  daggers:{range:1.8,arc:.89,wind:.10,hit:.13,recover:.16,cost:8,damage:15,poise:6},
  great:{range:3.08,arc:1.45,wind:.36,hit:.24,recover:.46,cost:21,damage:39,poise:30},
  maul:{range:2.48,arc:.83,wind:.40,hit:.22,recover:.48,cost:22,damage:35,poise:48},
  spear:{range:3.55,arc:.32,wind:.21,hit:.18,recover:.34,cost:14,damage:27,poise:19},
  axe:{range:2.40,arc:.93,wind:.23,hit:.18,recover:.34,cost:16,damage:33,poise:22,block:true}
};
export const items = {};
function add(id,kind,ru,en,detailsRu,detailsEn,other={}) {
  items[id]={id,kind,name:[ru,en],desc:[detailsRu,detailsEn],...other};
}
const weaponRows=[
  ['vigil','sword','Меч паломника','Pilgrim’s blade',1,1,'Сбалансированный клинок. Совместим со щитом.','A balanced blade. Can carry a shield.'],
  ['needle','sword','Шпага звонаря','Bellringer’s estoc',.89,1.22,'Длиннее и легче меча. Можно носить щит.','A longer, lighter sword. Accepts a shield.'],
  ['twins','daggers','Парные шипы','Twin thorns',1,1,'Два коротких клинка. Быстрая серия из трёх атак.','Paired short blades. Very fast three-hit chain.'],
  ['fang','daggers','Клыки угря','Eel fangs',1.18,.92,'Короткие крюки. Последний удар серии вызывает кровотечение.','Short hooks. A chain finisher opens a wound.'],
  ['slab','great','Надгробный меч','Barrow blade',1,1,'Двуручное лезвие с широкой дугой и долгим замахом.','A two-handed blade with a wide sweep and long windup.'],
  ['toll','great','Погребальный звон','Passing bell',1.22,.92,'Тяжёлое навершие усиливает урон ценой скорости.','A weighted pommel amplifies damage at the cost of speed.'],
  ['hammer','maul','Молот привратника','Gate hammer',1,1,'Тяжёлый удар отбрасывает и срывает замах.','A heavy blow drives foes back and breaks their stance.'],
  ['cairn','maul','Камень клятвы','Oath stone',1.16,.94,'Короткий каменный боёк удваивает толчок тяжёлого удара.','A short stone head doubles heavy knockback.'],
  ['lance','spear','Копьё дозорного','Watch spear',1,1,'Длинные узкие выпады. Направляйте остриё вручную.','Long, narrow thrusts. Aim the point by hand.'],
  ['reed','spear','Полая ость','Hollow awl',.93,1.18,'Особенно длинное остриё, меньший урон.','An exceptionally long point with lighter impact.'],
  ['cleaver','axe','Топор сборщика','Tithe axe',1,1,'Рубящая серия. Щит занимает свободную руку.','A chopping chain. A shield fits the free hand.'],
  ['moon','axe','Лунный скол','Moon cleft',1.18,.95,'Тяжёлый однолезвийный топор. Последний удар поджигает цель.','A heavy single bit. The chain finisher kindles its target.']
];
for(const [id,family,ru,en,power,reach,dr,de] of weaponRows) add(id,'weapon',ru,en,dr,de,{family,power,reach});
add('buckler','shield','Медный баклер','Copper buckler','Лёгкий щит. Блок требует 14 выносливости.','A light shield. Blocking costs 14 stamina.',{cost:14});
add('pavise','shield','Щит погребения','Ossuary shield','Широкий щит. Блок требует 8 выносливости.','A broad shield. Blocking costs 8 stamina.',{cost:8});
add('cinder','spell','Уголёк кадила','Censer ember','Направленный снаряд, 24 урона. Восстановление 7 с.','Manually aimed ember, 24 damage. Recharges in 7 s.');
add('peal','spell','Удар колокола','Bell peal','Импульс на 5 м с отбрасыванием. Восстановление 10 с.','A five-metre knockback pulse. Recharges in 10 s.');
add('ward','spell','Восковая печать','Wax ward','Защита от трёх ударов на 5 с. Восстановление 14 с.','Wards three blows for 5 s. Recharges in 14 s.');
add('hex','spell','Чёрный узел','Black knot','Направленное проклятие. Усиливает урон по цели на 35% на 6 с.','A directed hex. Target takes 35% more damage for 6 s.');
const relicRows=[
 ['briar','Терновая нить','Briar thread','Каждое попадание оставляет кровотечение.','Each hit leaves a bleeding wound.'],
 ['glass','Гранёный глаз','Faceted eye','Каждый пятый удар наносит двойной урон.','Every fifth hit deals double damage.'],
 ['chain','Звено палача','Headsman’s link','Третий удар серии наносит на 40% больше урона.','The third strike of a chain deals 40% more damage.'],
 ['coal','Вечный уголь','Undying coal','Тяжёлый удар поджигает цель на 3 с.','Heavy hits burn their target for 3 s.'],
 ['anvil','Зуб наковальни','Anvil tooth','Тяжёлые атаки наносят на 28% больше урона.','Heavy attacks deal 28% more damage.'],
 ['weight','Гиря исповедника','Confessor’s weight','Каждый удар сильнее сбивает равновесие.','Every blow deals greater stance damage.'],
 ['sip','Кровавая чаша','Sanguine cup','Убийство возвращает 3 здоровья.','A kill restores 3 health.'],
 ['wick','Двойной фитиль','Double wick','Поясной фонарь светит на 55% дальше.','The belt lantern reaches 55% farther.'],
 ['chalk','Мел слепца','Blind chalk','Тайники отмечаются при приближении.','Nearby hidden niches are marked on the map.'],
 ['ear','Бронзовое ухо','Bronze ear','Предупреждение стража длится на 5 с дольше.','The warning before a hunt lasts 5 s longer.'],
 ['ash','Пепельная вуаль','Ash veil','Обычные враги замечают с меньшей дистанции.','Ordinary foes notice you at shorter range.'],
 ['thorn','Терновый венец','Crown of thorns','Урон +30%, максимум здоровья −20.','Damage +30%, maximum health −20.'],
 ['husk','Пустое сердце','Hollow heart','Магия восстанавливается на 35% быстрее. Лечение слабее на 25%.','Magic recharges 35% faster. Healing is 25% weaker.'],
 ['scale','Каменная чешуя','Stone scale','Входящий урон снижен на 15%.','Incoming damage is reduced by 15%.'],
 ['strap','Ремень щитоносца','Bearer’s strap','Блок расходует на 35% меньше выносливости.','Blocking costs 35% less stamina.'],
 ['spring','Серебряная жила','Silver sinew','Выносливость восстанавливается на 25% быстрее.','Stamina regenerates 25% faster.'],
 ['sandal','Прах путника','Pilgrim’s dust','Бег требует вдвое меньше выносливости.','Sprinting drains half as much stamina.'],
 ['moth','Крыло моли','Moth wing','Перекат требует на 30% меньше выносливости.','Dodging costs 30% less stamina.'],
 ['vial','Костяной флакон','Bone phial','Каждая доза лечения восстанавливает ещё 12 здоровья.','Each healing dose restores 12 extra health.'],
 ['salt','Чёрная соль','Black salt','Огонь наносит на 70% больше периодического урона.','Burns deal 70% more damage over time.'],
 ['lens','Линза звонаря','Chime lens','Магический урон увеличивается на 40%.','Magic deals 40% more damage.'],
 ['river','Речная монета','River coin','Зачистка комнаты приносит два дополнительных осколка.','Clearing a chamber grants two extra shards.'],
 ['bite','Кость гончей','Hound bone','Урон возрастает на 30% при здоровье ниже трети.','Deal 30% more damage below one third health.'],
 ['root','Каменный корень','Stone root','Максимум здоровья +15 в текущем забеге.','Maximum health +15 for this descent.'],
 ['breath','Запечатанный вздох','Sealed breath','Убийство возвращает 16 выносливости.','A kill restores 16 stamina.'],
 ['feather','Перо ворона','Raven feather','Окно неуязвимости переката длиннее на 0,10 с.','Dodge invulnerability lasts 0.10 s longer.']
];
for(const [id,ru,en,dr,de] of relicRows)add(id,'relic',ru,en,dr,de);
const consumables=[
 ['flask','Живая настойка','Living tincture','Восстанавливает 38 здоровья.','Restores 38 health.'],
 ['oil','Горючая смола','Pitch oil','Поджигает врагов в радиусе 5 м.','Sets foes within 5 metres alight.'],
 ['snare','Погребальный воск','Burial wax','Сковывает обычных врагов поблизости на 4 с.','Binds nearby ordinary foes for 4 s.'],
 ['dust','Громовая пыль','Thunder dust','Отбрасывает обычных врагов вокруг.','Repels surrounding ordinary foes.'],
 ['flare','Светляк в янтаре','Amber firefly','Удваивает дальность света на 35 с.','Doubles lantern reach for 35 s.'],
 ['veil','Тихий ладан','Quiet incense','Скрывает след от обычных врагов на 12 с. Удар снимает эффект.','Hides you from ordinary foes for 12 s. Attacking dispels it.']
];
for(const [id,ru,en,dr,de] of consumables)add(id,'use',ru,en,dr,de);
export const unlocks=['needle','fang','toll','cairn','reed','moon','pavise','hex','glass','coal','thorn','husk','salt','bite','feather'];
const uncommon=new Set(['slab','hammer','lance','peal','anvil','weight','sip','vial','root','scale','briar','breath','snare','flare']);
const rare=new Set(['ward','hex','coal','glass','husk','thorn','lens','salt','bite','feather','toll','cairn','moon','pavise']);
export const itemTier=id=>rare.has(id)?3:uncommon.has(id)||unlocks.includes(id)?2:1;
export const price=id=>8+2*unlocks.indexOf(id);
export const pool=(unlocked=[])=>Object.keys(items).filter(id=>!unlocks.includes(id)||unlocked.includes(id));
export const ENEMIES={
  soldier:{hp:61,speed:2.8,range:2.2,wind:.76,damage:12,name:['Проклятый воин','Forsworn']},
  skitter:{hp:43,speed:4.15,range:3.1,wind:.66,damage:11,name:['Искажённый','Bent runner']},
  knight:{hp:115,speed:2.15,range:2.9,wind:1.25,damage:25,name:['Рыцарь ржавчины','Oxide knight']},
  cult:{hp:49,speed:2.4,range:10.5,wind:1.15,damage:12,name:['Служитель хора','Choir votary']},
  spawn:{hp:83,speed:3.1,range:3.2,wind:.91,damage:18,name:['Глотатель света','Light eater']},
  statue:{hp:99,speed:2.1,range:2.55,wind:1.04,damage:22,name:['Плачущий камень','Weeping stone']},
  guardian:{hp:1,speed:4.15,range:3.15,wind:1.0,damage:26,name:['Дозорный пустоты','The Hollow Watch']},
  boss:{hp:480,speed:2.05,range:5.25,wind:1.16,damage:23,name:['Устье Беззвучия','The Mouth of Silence']}
};

