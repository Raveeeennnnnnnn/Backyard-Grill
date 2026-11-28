export type MenuTag = 'Bestseller' | 'Must try' | 'New';

export interface DishOption {
  label: string;
  price: number;
  priceText: string;
}

export interface MenuItem {
  id: string;
  category: string;
  name: string;
  priceDisplay: string;
  minPrice: number;
  options: DishOption[];
  description: string;
  tag?: MenuTag;
  image?: string;
}

export interface MenuCategory {
  name: string;
  slug: string;
  note?: string;
  items: MenuItem[];
}

export const FRAPPE_FLAVORS = [
  'Biscoff',
  'Oreo',
  'Matcha',
  'Triple Chocolate',
  'Mocha',
  'Ube',
  'Strawberry',
  'Vanilla',
  'Salted Caramel',
] as const;

const FRAPPE_IMAGES: Record<string, string> = {
  Biscoff: '/src/assets/images/frappe_biscoff_glass_1795602628693.jpg',
  Oreo: '/src/assets/images/frappe_oreo_glass_1795602629653.jpg',
  Matcha: '/src/assets/images/frappe_matcha_glass_1795602630504.jpg',
  'Triple Chocolate':
    '/src/assets/images/frappe_triple_chocolate_glass_1795602666769.jpg',
  Mocha: '/src/assets/images/frappe_mocha_glass_1795602631372.jpg',
  Ube: '/src/assets/images/frappe_ube_glass_1795602632285.jpg',
  Strawberry: '/src/assets/images/frappe_strawberry_glass_1795602633219.jpg',
  Vanilla: '/src/assets/images/frappe_vanilla_glass_1795602634568.jpg',
  'Salted Caramel':
    '/src/assets/images/frappe_salted_caramel_glass_1795602634256.jpg',
};

export function getFrappeImage(flavor: string): string {
  return (
    FRAPPE_IMAGES[flavor] ??
    `/images/frappe-${flavor.toLowerCase().replace(/\s+/g, '-')}.jpg`
  );
}

export const JUICE_ITEMS = [
  'House Blend Iced Tea',
  'Cucumber',
  'Blue Lemonade',
  'Pink Lemonade',
  'Lemonade',
] as const;

const JUICE_IMAGES: Record<string, string> = {
  'House Blend Iced Tea': '/src/assets/images/juice_iced_tea_midglass_1795609447776.jpg',
  Cucumber: '/src/assets/images/juice_cucumber_midglass_1795609448886.jpg',
  'Blue Lemonade': '/src/assets/images/juice_blue_lemonade_midglass_1795609449941.jpg',
  'Pink Lemonade': '/src/assets/images/juice_pink_lemonade_midglass2_1795609472941.jpg',
  Lemonade: '/src/assets/images/juice_lemonade_midglass_1795609451859.jpg',
};

export function getJuiceImage(name: string): string | undefined {
  return JUICE_IMAGES[name];
}

export const TEA_ITEMS = [
  'English Breakfast',
  'Earl Grey',
  'Chamomile',
  'Green Tea',
] as const;

const TEA_IMAGES: Record<string, string> = {
  'English Breakfast': '/src/assets/images/tea_english_breakfast_1795515660222.jpg',
  'Earl Grey': '/src/assets/images/tea_earl_grey_1795515661156.jpg',
  Chamomile: '/src/assets/images/tea_chamomile_1795515658082.jpg',
  'Green Tea': '/src/assets/images/tea_green_tea_1795515662194.jpg',
};

export function getTeaImage(name: string): string | undefined {
  return TEA_IMAGES[name];
}

export const SMOOTHIE_ITEMS = [
  'Cucumber',
  'Mango',
  'Watermelon',
  'Four Seasons',
] as const;

const SMOOTHIE_IMAGES: Record<string, string> = {
  Cucumber: '/src/assets/images/smoothie_cucumber_glass_1795608244708.jpg',
  Mango: '/src/assets/images/smoothie_mango_glass_1795608244474.jpg',
  Watermelon: '/src/assets/images/smoothie_watermelon_glass_1795608245383.jpg',
  'Four Seasons':
    '/src/assets/images/smoothie_four_seasons_glass_1795608245364.jpg',
};

export function getSmoothieImage(name: string): string | undefined {
  return SMOOTHIE_IMAGES[name];
}

export const COFFEE_ITEMS = [
  'Americano',
  'Cafe Latte',
  'Cappuccino',
  'Flat White',
  'Caramel Macchiato',
  'Sea Salt',
  'Salted Caramel',
  'Spanish Latte',
  'Cafe Mocha',
  'Coco Latte',
  'Pistachio Latte',
  'Cinnamon Maple Cloud',
  'Ube Macchiato',
] as const;

const COFFEE_IMAGES: Record<string, string> = {
  Americano: '/src/assets/images/coffee_americano_1795516054386.jpg',
  'Cafe Latte': '/src/assets/images/coffee_cafe_latte_1795516056512.jpg',
  Cappuccino: '/src/assets/images/coffee_cappuccino_1795516056267.jpg',
  'Flat White': '/src/assets/images/coffee_flat_white_1795516059202.jpg',
  'Caramel Macchiato': '/src/assets/images/coffee_caramel_macchiato_1795516059517.jpg',
  'Sea Salt': '/src/assets/images/coffee_sea_salt_1795516059773.jpg',
  'Salted Caramel': '/src/assets/images/coffee_salted_caramel_1795516060608.jpg',
  'Spanish Latte': '/src/assets/images/coffee_spanish_latte_1795516061800.jpg',
  'Cafe Mocha': '/src/assets/images/coffee_cafe_mocha_1795516063338.jpg',
  'Coco Latte': '/src/assets/images/coffee_coco_latte_1795516064692.jpg',
  'Pistachio Latte': '/src/assets/images/coffee_pistachio_latte_1795516065539.jpg',
  'Cinnamon Maple Cloud': '/src/assets/images/coffee_cinnamon_maple_1795516067427.jpg',
  'Ube Macchiato': '/src/assets/images/coffee_ube_macchiato_1795516068510.jpg',
};

export function getCoffeeImage(name: string): string | undefined {
  return COFFEE_IMAGES[name];
}

export const DESSERT_ITEMS = [
  'New York Cheesecake',
  'Strawberry Cheesecake',
  'Blueberry Cheesecake',
  'Mango Cheesecake',
  'Coffee Caramel',
  'Pistachio Sans Rival',
  'Triple Chocolate Cake',
  'Ube de Leche',
  'Pistachio Knafeh',
] as const;

const DESSERT_IMAGES: Record<string, string> = {
  'New York Cheesecake': '/src/assets/images/dessert_ny_cheesecake_pure_1795687891446.jpg',
  'Strawberry Cheesecake': '/src/assets/images/dessert_strawberry_pure_1795687557688.jpg',
  'Blueberry Cheesecake': '/src/assets/images/dessert_blueberry_pure_1795687559366.jpg',
  'Mango Cheesecake': '/src/assets/images/dessert_mango_pure_1795687556001.jpg',
  'Coffee Caramel': '/src/assets/images/dessert_coffee_caramel_pure_1795687869283.jpg',
  'Pistachio Sans Rival': '/src/assets/images/dessert_pistachio_sans_rival_1795775293233.jpg',
  'Triple Chocolate Cake': '/src/assets/images/dessert_triple_chocolate_pure_1795687559802.jpg',
  'Ube de Leche': '/src/assets/images/dessert_ube_de_leche_1795775292636.jpg',
  'Pistachio Knafeh': '/src/assets/images/dessert_pistachio_knafeh_1795775294106.jpg',
};

export function getDessertImage(name: string): string | undefined {
  return DESSERT_IMAGES[name];
}

export const COLD_DRINK_ITEMS = [
  'Coke',
  'Coke Zero',
  'Royal',
  'Sprite',
  'Four Seasons',
  'Pineapple',
  'Orange',
  'Bottled Water',
  'Sparkling Water (Perrier)',
  'Tonic Water',
  'Soda Water',
  'Ginger Ale (Canada Dry)',
] as const;

const COLD_DRINK_IMAGES: Record<string, string> = {
  Coke: '/src/assets/images/cold_coke_textmatch_1795687170289.jpg',
  'Coke Zero': '/src/assets/images/cold_coke_zero_textmatch_1795687167465.jpg',
  Royal: '/src/assets/images/cold_royal_singlebar_1795687288828.jpg',
  Sprite: '/src/assets/images/cold_sprite_exactlogo_1795687267563.jpg',
  'Four Seasons': '/src/assets/images/cold_four_seasons_exactlogo_1795687268546.jpg',
  Pineapple: '/src/assets/images/cold_pineapple_exactlogo_1795687270026.jpg',
  Orange: '/src/assets/images/cold_orange_textmatch_1795687174853.jpg',
  'Bottled Water': '/src/assets/images/cold_bottled_water_textmatch_1795687173873.jpg',
  'Sparkling Water (Perrier)': '/src/assets/images/cold_perrier_exactlogo_1795687271187.jpg',
  'Tonic Water': '/src/assets/images/cold_tonic_water_frappebg_1795686872293.jpg',
  'Soda Water': '/src/assets/images/cold_soda_water_exactlogo_1795687270681.jpg',
  'Ginger Ale (Canada Dry)': '/src/assets/images/cold_ginger_ale_frappebg_1795686871878.jpg',
};

export function getColdDrinkImage(name: string): string | undefined {
  return COLD_DRINK_IMAGES[name];
}

export const GOOD_TO_SHARE_ITEMS = [
  'All Meat Platter',
  'Rib & Chicken',
  'Rib, Chicken & Sausage',
  'Steak & Co.',
  'Filipino Platter',
] as const;

const GOOD_TO_SHARE_IMAGES: Record<string, string> = {
  'All Meat Platter': '/src/assets/images/share_all_meat_platter_1795701784220.jpg',
  'Rib & Chicken': '/src/assets/images/share_rib_chicken_1795701784605.jpg',
  'Rib, Chicken & Sausage': '/src/assets/images/share_rib_chicken_sausage_1795775542295.jpg',
  'Steak & Co.': '/src/assets/images/share_steak_and_co_1795688133026.jpg',
  'Filipino Platter': '/src/assets/images/share_filipino_platter_1795775543631.jpg',
};

export function getGoodToShareImage(name: string): string | undefined {
  return GOOD_TO_SHARE_IMAGES[name];
}

export const FROM_THE_GRILL_ITEMS = [
  'Baby Back Ribs',
  'Hickory Chicken',
  'Beef Ribs',
  'Sausage Platter',
] as const;

const FROM_THE_GRILL_IMAGES: Record<string, string> = {
  'Baby Back Ribs': '/src/assets/images/grill_baby_back_ribs_1795775719811.jpg',
  'Hickory Chicken': '/src/assets/images/grill_hickory_chicken_1795775720927.jpg',
  'Beef Ribs': '/src/assets/images/grill_beef_ribs_1795775721301.jpg',
  'Sausage Platter': '/src/assets/images/grill_sausage_platter_1795775720824.jpg',
  'BBQ Sauce': '/src/assets/images/sauce_bbq_1795565748475.jpg',
  'Sweet Soy Sauce': '/src/assets/images/sauce_sweet_soy_1795565748524.jpg',
  'Flaming Hot Sauce': '/src/assets/images/sauce_flaming_hot_1795565751554.jpg',
};

export function getFromTheGrillImage(name: string): string | undefined {
  return FROM_THE_GRILL_IMAGES[name];
}

export const KEBAB_ITEMS = [
  'Chicken Kebab',
  'Shrimp Kebab',
  'Beef Kebab',
  'Kebab Platter',
] as const;

const KEBAB_IMAGES: Record<string, string> = {
  'Chicken Kebab': '/src/assets/images/kebab_chicken_kebab_1795775940412.jpg',
  'Shrimp Kebab': '/src/assets/images/kebab_shrimp_kebab_1795775941927.jpg',
  'Beef Kebab': '/src/assets/images/kebab_beef_kebab_1795775940748.jpg',
  'Kebab Platter': '/src/assets/images/kebab_platter_1795775941963.jpg',
};

export function getKebabImage(name: string): string | undefined {
  return KEBAB_IMAGES[name];
}

export const FILIPINO_BBQ_ITEMS = [
  'Pork BBQ Sticks',
  'Pork Chops',
  'Pork Belly BBQ',
  'Three-Meat Platter',
] as const;

const FILIPINO_BBQ_IMAGES: Record<string, string> = {
  'Pork BBQ Sticks': '/src/assets/images/filbbq_pork_bbq_sticks_1795776123651.jpg',
  'Pork Chops': '/src/assets/images/filbbq_pork_chops_1795776123847.jpg',
  'Pork Belly BBQ': '/src/assets/images/filbbq_pork_belly_bbq_1795776123856.jpg',
  'Three-Meat Platter': '/src/assets/images/filbbq_three_meat_platter_1795776124380.jpg',
};

export function getFilipinoBbqImage(name: string): string | undefined {
  return FILIPINO_BBQ_IMAGES[name];
}

export const APPETIZER_ITEMS = [
  'Trio Treat',
  'Baked Potato Skins',
  'Mozzarella Sticks',
  'Fish Fingers',
  'Chicken Fingers',
  'Nacho Grande',
  'Gambas al Ajillo',
  'Jungle Fries',
  'Parmesan Truffle Fries',
  'Chili Cheese Fries',
  'Baked Mussels',
  'Beef Quesadillas',
  'Chicken Wings',
] as const;

const APPETIZER_IMAGES: Record<string, string> = {
  'Trio Treat': '/src/assets/images/app_trio_treat_1795776382792.jpg',
  'Baked Potato Skins': '/src/assets/images/app_potato_skins_1795776383773.jpg',
  'Mozzarella Sticks': '/src/assets/images/app_mozzarella_sticks_1795776384106.jpg',
  'Fish Fingers': '/src/assets/images/app_fish_fingers_1795776384238.jpg',
  'Chicken Fingers': '/src/assets/images/app_chicken_fingers_1795776385240.jpg',
  'Nacho Grande': '/src/assets/images/app_nacho_grande_1795776384350.jpg',
  'Gambas al Ajillo': '/src/assets/images/app_gambas_ajillo_1795776385992.jpg',
  'Jungle Fries': '/src/assets/images/app_jungle_fries_1795776387426.jpg',
  'Parmesan Truffle Fries': '/src/assets/images/app_truffle_fries_1795776387863.jpg',
  'Chili Cheese Fries': '/src/assets/images/app_chili_fries_1795776389233.jpg',
  'Baked Mussels': '/src/assets/images/app_baked_mussels_1795776388982.jpg',
  'Beef Quesadillas': '/src/assets/images/app_beef_quesadilla_1795776391401.jpg',
  'Chicken Wings': '/src/assets/images/app_chicken_wings_1795776390509.jpg',
};

export function getAppetizerImage(name: string): string | undefined {
  return APPETIZER_IMAGES[name];
}

export const TOMATO_PASTA_ITEMS = ['Beef Bolognese', 'Spicy Italian Sausage'] as const;

const TOMATO_PASTA_IMAGES: Record<string, string> = {
  'Beef Bolognese': '/src/assets/images/pasta_beef_bolognese_1795776400307.jpg',
  'Spicy Italian Sausage': '/src/assets/images/pasta_spicy_sausage_1795776402788.jpg',
};

export function getTomatoPastaImage(name: string): string | undefined {
  return TOMATO_PASTA_IMAGES[name];
}

export const PESTO_PASTA_ITEMS = ['Chicken Pesto'] as const;

const PESTO_PASTA_IMAGES: Record<string, string> = {
  'Chicken Pesto': '/src/assets/images/pesto_chicken_1795776485804.jpg',
};

export function getPestoPastaImage(name: string): string | undefined {
  return PESTO_PASTA_IMAGES[name];
}

export const ENTREE_ITEMS = [
  'Baked Salmon',
  'Baked Shrimp Thermidor',
  'Beef Brisket',
  'Chicken Tikka Masala',
  'Baby Squid in Olive Oil',
  'Grilled Shrimp',
  'Grilled Spanish Mackerel',
] as const;

const ENTREE_IMAGES: Record<string, string> = {
  'Baked Salmon': '/src/assets/images/entree_baked_salmon_1795776548166.jpg',
  'Baked Shrimp Thermidor': '/src/assets/images/entree_shrimp_thermidor_1795776431850.jpg',
  'Beef Brisket': '/src/assets/images/entree_beef_brisket_1795776435227.jpg',
  'Chicken Tikka Masala': '/src/assets/images/entree_tikka_masala_1795776435221.jpg',
  'Baby Squid in Olive Oil': '/src/assets/images/entree_baby_squid_1795776435646.jpg',
  'Grilled Shrimp': '/src/assets/images/entree_grilled_shrimp_1795776437464.jpg',
  'Grilled Spanish Mackerel': '/src/assets/images/entree_spanish_mackerel_1795776437739.jpg',
};

export function getEntreeImage(name: string): string | undefined {
  return ENTREE_IMAGES[name];
}

export const BREAKFAST_ITEMS = [
  'Lucban Longganisa',
  'Home Made Corned Beef',
  'Ribeye Tapa',
  'Bacon and Egg',
  'Three Cheese Omelette',
  'Pancake',
  'Big Backyard Breakfast',
] as const;

const BREAKFAST_IMAGES: Record<string, string> = {
  'Lucban Longganisa': '/src/assets/images/bkfst_longganisa_1795776437092.jpg',
  'Home Made Corned Beef': '/src/assets/images/bkfst_corned_beef_1795776439860.jpg',
  'Ribeye Tapa': '/src/assets/images/bkfst_ribeye_tapa_1795776439511.jpg',
  'Bacon and Egg': '/src/assets/images/bkfst_bacon_egg_1795776439835.jpg',
  'Three Cheese Omelette': '/src/assets/images/bkfst_cheese_omelette_1795776546922.jpg',
  Pancake: '/src/assets/images/bkfst_pancake_1795776441725.jpg',
  'Big Backyard Breakfast': '/src/assets/images/bkfst_big_backyard_1795776442173.jpg',
};

export function getBreakfastImage(name: string): string | undefined {
  return BREAKFAST_IMAGES[name];
}

export const FILIPINO_ENTREE_ITEMS = ['Pork Sisig'] as const;

const FILIPINO_ENTREE_IMAGES: Record<string, string> = {
  'Pork Sisig': '/src/assets/images/filentree_pork_sisig_1795776547563.jpg',
};

export function getFilipinoEntreeImage(name: string): string | undefined {
  return FILIPINO_ENTREE_IMAGES[name];
}

export const SIDE_DISH_ITEMS = [
  'Plain Rice',
  'Java Rice',
  'Garlic Rice',
  'Basmati Rice',
  'Naan Bread',
  'Tortilla Bread',
  'Mini Pandesal',
  'Butter Cinnamon',
  'Mixed Buttered Veggies',
  'Creamy Spinach',
  'Garlic Bread',
  'Corn',
  'Mashed Potato',
  'Coleslaw',
  'Mac and Cheese',
  'French Fries',
  'Side Salad',
] as const;

const SIDE_DISH_IMAGES: Record<string, string> = {
  'Plain Rice': '/src/assets/images/side_plain_rice_v2_1795565435653.jpg',
  'Java Rice': '/src/assets/images/side_java_rice_v2_1795565436779.jpg',
  'Garlic Rice': '/src/assets/images/side_garlic_rice_v2_1795565437791.jpg',
  'Basmati Rice': '/src/assets/images/side_basmati_rice_v2_1795565438858.jpg',
  'Naan Bread': '/src/assets/images/side_naan_bread_v2_1795565438826.jpg',
  'Tortilla Bread': '/src/assets/images/side_tortilla_bread_v2_1795565439569.jpg',
  'Mini Pandesal': '/src/assets/images/side_mini_pandesal_v2_1795565441530.jpg',
  'Butter Cinnamon': '/src/assets/images/side_butter_cinnamon_v2_1795565441667.jpg',
  'Mixed Buttered Veggies': '/src/assets/images/side_buttered_veggies_v2_1795565443571.jpg',
  'Creamy Spinach': '/src/assets/images/side_creamy_spinach_v2_1795565443260.jpg',
  'Garlic Bread': '/src/assets/images/side_garlic_bread_v2_1795565443915.jpg',
  Corn: '/src/assets/images/side_buttered_corn_v2_1795565445248.jpg',
  'Mashed Potato': '/src/assets/images/side_mashed_potato_v2_1795565526294.jpg',
  Coleslaw: '/src/assets/images/side_coleslaw_v2_1795565446987.jpg',
  'Mac and Cheese': '/src/assets/images/side_mac_cheese_v2_1795565525680.jpg',
  'French Fries': '/src/assets/images/side_french_fries_v2_1795565542899.jpg',
  'Side Salad': '/src/assets/images/side_salad_v2_1795565542867.jpg',
};

export function getSideDishImage(name: string): string | undefined {
  return SIDE_DISH_IMAGES[name];
}

export const SAUCE_ITEMS = [
  'BBQ Sauce',
  'Sweet Soy',
  'Hickory Sauce',
  'Flaming Hot',
  'Garlic Aioli',
  'Ranch',
  'Honey Mustard',
  'Sour Cream',
  'Tartar Sauce',
  'Boom Sauce',
  'Cheese Sauce',
  'Truffle Aioli',
  'Sesame Dressing',
] as const;

const SAUCE_IMAGES: Record<string, string> = {
  'BBQ Sauce': '/src/assets/images/sauce_bbq_1795565748475.jpg',
  'Sweet Soy': '/src/assets/images/sauce_sweet_soy_1795565748524.jpg',
  'Hickory Sauce': '/src/assets/images/sauce_hickory_1795565749733.jpg',
  'Flaming Hot': '/src/assets/images/sauce_flaming_hot_1795565751554.jpg',
  'Garlic Aioli': '/src/assets/images/sauce_garlic_aioli_1795565751286.jpg',
  Ranch: '/src/assets/images/sauce_ranch_1795565751903.jpg',
  'Honey Mustard': '/src/assets/images/sauce_honey_mustard_1795565753405.jpg',
  'Sour Cream': '/src/assets/images/sauce_sour_cream_1795565754033.jpg',
  'Tartar Sauce': '/src/assets/images/sauce_tartar_1795565755769.jpg',
  'Boom Sauce': '/src/assets/images/sauce_boom_1795565756291.jpg',
  'Cheese Sauce': '/src/assets/images/sauce_cheese_1795565756418.jpg',
  'Truffle Aioli': '/src/assets/images/sauce_truffle_aioli_1795565757968.jpg',
  'Sesame Dressing': '/src/assets/images/sauce_sesame_1795565765960.jpg',
};

export function getSauceImage(name: string): string | undefined {
  return SAUCE_IMAGES[name];
}

const CATEGORY_NOTES: Record<string, string> = {
  'All Day Breakfast': 'Served with free coffee, tea, or juice',
  'From the Grill': 'Served with corn, coleslaw, buttered garlic beans and java rice',
  Juices: 'Glass · Pitcher',
  Coffee: 'Hot · Iced',
};

type RawDishTuple = [name: string, price: string, description?: string, tag?: MenuTag];
type RawCategoryTuple = [name: string, items: RawDishTuple[]];

const RAW_MENU: RawCategoryTuple[] = [
  [
    'Appetizers',
    [
      [
        'Trio Treat',
        '625',
        'Chicken quesadillas, baked potato skins, chicken wings served with sour cream, spicy ranch, blue cheese dip, Pico de Gallo',
        'Must try',
      ],
      [
        'Baked Potato Skins',
        '485',
        'Twice baked potato skins topped with bacon and cheese served with sour cream',
      ],
      [
        'Mozzarella Sticks',
        '275',
        'Breaded mozzarella sticks served with marinara sauce',
      ],
      ['Fish Fingers', '389', 'Fried breaded dory served with fries and tartar sauce'],
      [
        'Chicken Fingers',
        '289',
        'Fried breaded chicken strips served with fries and secret sauce',
      ],
      [
        'Nacho Grande',
        '425',
        'Nacho chips, ground beef, onion, tomato, jalapeño, cheese sauce and sour cream',
        'New',
      ],
      [
        'Gambas al Ajillo',
        '525',
        'Shrimp sautéed with garlic, peppers and onions. Served with garlic bread',
        'Must try',
      ],
      [
        'Jungle Fries',
        '350',
        'Fries, caramelized onion, cheese, secret sauce, bacon bits',
      ],
      [
        'Parmesan Truffle Fries',
        '350',
        'French fries tossed in truffle oil and parmesan cheese. Served with truffle aioli',
      ],
      [
        'Chili Cheese Fries',
        '450',
        'Skin-on fries, chili con carne, onion, tomato, jalapeño, sour cream, cheese sauce',
      ],
      [
        'Baked Mussels',
        '350',
        'Chilean mussels baked in béchamel sauce and mozzarella cheese topped with basil pesto',
      ],
      ['Chicken Quesadillas', '240 · 475', '3 pcs · 6 pcs', 'Bestseller'],
      ['Beef Quesadillas', '245 · 485', '3 pcs · 6 pcs', 'Bestseller'],
      [
        'Chicken Wings',
        '399 · 799 · 1,195',
        '8 pcs · 16 pcs · 24 pcs. Flavor choices: Buffalo, Sweet and Spicy, Asian Style, and Garlic Parmesan. Dipping sauce: garlic aioli, blue cheese sauce, ranch, spicy ranch',
      ],
    ],
  ],
  [
    'Soup',
    [
      ['Mushroom Soup', '195', 'Creamy soup made from shiitake mushrooms topped with cream'],
      ['Pumpkin Soup', '195', 'Pumpkin, Italian herbs, cream, topped with croutons'],
    ],
  ],
  [
    'Salad',
    [
      [
        'Chicken Cobb Salad',
        '325 / 645',
        'Romaine lettuce, grilled barbecue chicken, bacon, egg, mild cheddar, corn, tomato, onion, cucumber served with honey mustard dressing',
        'Bestseller',
      ],
      [
        'Shrimp Cobb Salad',
        '450 / 890',
        'Romaine lettuce, shrimp, bacon, egg, mild cheddar, corn, tomato, onion, cucumber served with thousand island dressing',
      ],
      [
        'Chicken Caesar Salad',
        '325 / 645',
        'Romaine lettuce, grilled chicken, egg, bacon, parmesan cheese, croutons, served with Caesar dressing',
      ],
      [
        'Chicken and Bluecheese',
        '370 / 735',
        'Romaine lettuce, grilled chicken, bacon, blue cheese, cherry tomato, honey mustard dressing',
        'Must try',
      ],
      [
        'Bacon Ranch Pasta Salad',
        '350 / 695',
        'Lettuce, penne pasta, grilled chicken, bacon, cherry tomato, corn, sharp cheddar, ranch dressing',
      ],
      [
        'Chicken Waldorf Salad',
        '325 / 645',
        'Romaine lettuce, apple, walnut, grapes, chicken, bacon, Waldorf dressing',
        'New',
      ],
      [
        'Roka Salata',
        '325 / 645',
        'Mixed greens, arugula, walnut, apple, shaved parmesan, balsamic vinaigrette',
        'New',
      ],
      [
        'Steak Salad',
        '340 / 670',
        'Steak, mixed greens, arugula, walnut, apple, shaved parmesan, balsamic vinaigrette',
        'New',
      ],
      [
        'Garden Salad',
        '325 / 645',
        'Mixed greens, arugula, cherry tomato, balsamic vinaigrette',
        'New',
      ],
    ],
  ],
  [
    'Tomato-Based Pasta',
    [
      ['Beef Bolognese', '310 / 615', 'Ground beef, tomato base, red wine, Italian herbs'],
      [
        'Beef Lasagna',
        '325 / 700',
        'Baked layered pasta, beef ragu, béchamel sauce topped with mozzarella cheese',
        'Bestseller',
      ],
      [
        'Shrimp Scampi',
        '285 / 570',
        'Spaghetti, red wine, marinara sauce, shrimp, chili flakes, basil, parmesan',
        'New',
      ],
      ['Penne alla Vodka', '250 / 490', 'Penne, marinara, cream, vodka, basil, parmesan cheese'],
      [
        'Spicy Italian Sausage',
        '310 / 610',
        'Penne, Italian sausage, marinara, cream, vodka, basil, parmesan cheese',
      ],
      [
        'Frutti di Mare',
        '415 / 825',
        'Spaghetti, shrimp, mussels, squid, scallop, red wine, marinara sauce, chili flakes',
      ],
      ['Penne Arrabbiata', '250 / 490', 'Penne, chili flakes, parmesan cheese, tomato sauce'],
      [
        'Pasta con Salciccia',
        '320 / 635',
        'Penne, Italian style sausage, tomato sauce, red wine, whipped cream',
        'New',
      ],
      [
        'Filipino Style Spaghetti',
        '210 / 400',
        'Classic Pinoy-style spaghetti, ground pork, hotdogs, sweet style tomato sauce',
      ],
    ],
  ],
  [
    'Cream-Based Pasta',
    [
      [
        'Truffle Pasta',
        '350 / 645',
        'Penne, truffle cream, béchamel sauce, parmesan cheese',
        'Bestseller',
      ],
      [
        'Crab-O-Nara',
        '285 / 565',
        'Spaghetti, crab meat, crab fat, white sauce, paprika, chili flakes',
      ],
      [
        'Carbonara',
        '285 / 565',
        'Spaghetti, béchamel sauce, bacon, torched egg yolk',
        'Must try',
      ],
      [
        'Blue Cheese Pasta',
        '325 / 695',
        'Penne, blue cheese sauce topped with buffalo wings',
        'Bestseller',
      ],
      [
        'Salmon Pasta',
        '285 / 565',
        'Penne, salmon chunks, sun dried tomato, béchamel sauce',
      ],
      ['Scallop Pasta', '275 / 545', 'Spaghetti, scallop, white wine, capers, cream'],
      [
        'Cajun Chicken and Shrimp Pasta',
        '350 / 765',
        'Penne, cajun chicken and shrimp, red and green bell peppers, cream',
        'Bestseller',
      ],
      ['Boscaiola', '250 / 490', 'Penne, Italian sausage, shiitake mushroom, cream', 'New'],
    ],
  ],
  [
    'Pesto Cream Pasta',
    [
      [
        'Chicken Pesto',
        '240 / 470',
        'Spaghetti, grilled chicken, shiitake mushroom, cream, pesto',
        'Must try',
      ],
      [
        'Shrimp Pesto',
        '365 / 720',
        'Spaghetti, shrimp, shiitake mushrooms, cream, pesto',
        'Must try',
      ],
      ['Salmon Pesto', '285 / 580', 'Spaghetti, salmon, tomato, cream, pesto', 'New'],
      [
        'Seafood Pesto',
        '399 / 790',
        'Spaghetti, shrimp, mussels, squid, scallop, cream, pesto',
      ],
      ['Scallop Pesto', '240 / 475', 'Spaghetti, scallop, tomato, cream, pesto', 'New'],
      [
        'Bacon and Mushroom',
        '265 / 520',
        'Spaghetti, bacon, shiitake mushroom, cream, pesto',
        'Bestseller',
      ],
    ],
  ],
  [
    'Olive Oil Pasta',
    [
      [
        'Aglio Olio',
        '220 / 420',
        'Spaghetti pasta, olive oil, roasted garlic, parsley with a hint of spice',
      ],
      [
        'Mushroom and Bacon Aglio Olio',
        '245 / 485',
        'Spaghetti pasta, shiitake mushroom and bacon in olive oil, roasted garlic, parsley with a hint of spice',
      ],
      [
        'Capesante',
        '275 / 545',
        'Spaghetti pasta, scallops, white wine, Italian seasoning, olive oil, roasted garlic',
      ],
      [
        'Cozze',
        '295 / 585',
        'Spaghetti pasta, Chilean mussels, white wine, Italian seasoning, olive oil, roasted garlic',
      ],
      [
        'Scoglio',
        '395 / 780',
        'Spaghetti pasta, shrimp, mussels, squid, scallops in white wine, Italian seasoning, olive oil, roasted garlic',
      ],
      [
        'Gamberi',
        '370 / 735',
        'Spaghetti pasta, shrimp, white wine, Italian seasoning, olive oil, roasted garlic',
      ],
    ],
  ],
  [
    'Burgers',
    [
      [
        'Backyard Burger',
        '365',
        '100% pure beef patties, brioche bun, lettuce, tomato, burger sauce served with French fries',
      ],
      [
        'Blue Cheese Burger',
        '399',
        '100% pure beef patties, brioche bun, lettuce, tomato, shiitake mushroom, caramelized onion, blue cheese sauce served with French fries',
        'Must try',
      ],
      [
        'Truffle Burger',
        '375',
        '100% pure beef patties, brioche bun, lettuce, shiitake mushroom, truffle aioli served with French fries',
        'Bestseller',
      ],
      [
        'Backyard Sliders',
        '375',
        'All beef patty, cheese, caramelized onion, mini pan de buns, burger sauce, fries',
        'New',
      ],
      ['Quarter Pound Patties', '145', 'Add-on'],
      ['Sliced Cheese', '55', 'Add-on'],
      ['Egg', '30', 'Add-on'],
    ],
  ],
  [
    'Kids’ Meal',
    [
      ['Fried Chicken', '185', 'Fried chicken, rice, corn, gravy, dessert & drinks'],
      ['Chicken & Spaghetti', '270', 'Fried chicken, Filipino-style spaghetti with dessert & drink'],
      ['Fish Fingers', '185', 'Breaded fish fingers, rice, corn, gravy, dessert & drinks'],
      [
        'Cheese Quesadillas',
        '185',
        'Soft tortilla stuffed with cheese. Served with dessert and drink',
      ],
      [
        'Filipino Style Spaghetti',
        '160',
        'Spaghetti, Filipino-style spaghetti sauce, garlic bread, dessert, drink',
      ],
      [
        'Backyard Kids Meal',
        '285',
        'Make your kids feel special! Treat them with our Backyard Kids’ Meal! Spaghetti, fried chicken, fries, rice, corn, dessert and drink',
        'Bestseller',
      ],
    ],
  ],
  [
    'Entree',
    [
      [
        'USDA Ribeye Steak',
        '785',
        '200g butter aged ribeye steak served with mashed potato or fries, sautéed vegetables and peppercorn gravy. Add-ons: Pasta Aglio Olio ₱220 · Garlic Rice ₱40 · Creamed Spinach ₱75 · Plain Rice ₱35',
        'Bestseller',
      ],
      [
        'Ribeye Salpicao',
        '370',
        'Imported ribeye chunks in seasoning, olive oil and garlic. Served with garlic rice or garlic bread',
        'Bestseller',
      ],
      [
        'Baked Salmon',
        '595',
        'Norwegian salmon fillet topped with garlic parmesan herb crust served with mustard cream sauce, cilantro rice and sautéed vegetables',
        'Bestseller',
      ],
      [
        'Baked Shrimp Thermidor',
        '489',
        'Baked butterfly shrimp in oven. Browned cheese crust served with mustard cream sauce, cilantro rice and sautéed vegetables',
        'Bestseller',
      ],
      [
        'Grilled Salmon Skewers',
        '460',
        'Tender cubes of fresh salmon, skewered and flame-grilled to a perfect char, then glazed with a rich, savory-sweet miso sauce',
        'Must try',
      ],
      [
        'Beef Rendang',
        '385',
        'Super tender slowly cooked beef chunks in lemongrass, tamarind paste, kaffir lime, coconut milk served with basmati rice',
        'Must try',
      ],
      [
        'Beef Brisket',
        '475',
        '8 hours slowly cooked beef brisket, rice, garlic butter beans, coleslaw, corn, BBQ sauce',
        'Bestseller',
      ],
      [
        'Chicken Tikka Masala',
        '285',
        'Indian curry served with basmati rice and butter naan bread',
        'Must try',
      ],
      [
        'Baby Squid in Olive Oil',
        '380',
        'Baby squid sautéed in garlic and olive oil served with garlic rice',
        'New',
      ],
      [
        'Grilled Shrimp',
        '445',
        'Grilled shrimp served with cilantro rice, sautéed vegetables and butter lemon sauce',
        'New',
      ],
      [
        'Grilled Spanish Mackerel',
        '420',
        'Grilled miso glazed Spanish mackerel steak served with vegetable medley and cilantro rice',
        'New',
      ],
    ],
  ],
  [
    'All Day Breakfast',
    [
      [
        'Lucban Longganisa',
        '285',
        'Original Lucban’s delicacy served with garlic rice, egg and side salad',
      ],
      [
        'Home Made Corned Beef',
        '425',
        'Homemade 7-day cured tender corned beef, cut into chunks. Served with sautéed onion and tomatoes, egg and garlic rice',
      ],
      [
        'Ribeye Tapa',
        '375',
        'USDA ribeye marinated tapa style. Served with fried rice, egg and side salad',
      ],
      [
        'Bacon and Egg',
        '299',
        'Homemade thick cut bacon, sunny side up egg and baked beans. Served with mini pandesal or garlic rice',
      ],
      [
        'Classic Omelette',
        '299',
        'Eggs, ham, cheese, onion, mushroom, bell peppers. Served with mini pandesal and side salad',
      ],
      [
        'Three Cheese Omelette',
        '265',
        'Eggs, cheddar, mozzarella, parmesan cheese. Served with mini pandesal and side salad',
      ],
      [
        'Pancake',
        '275',
        'Buttermilk pancake served with butter and honey. Add-ons: Egg ₱25 · Bacon ₱135',
      ],
      [
        'Big Backyard Breakfast',
        '670',
        'Homemade corned beef, Lucban longganisa, homemade bacon served with eggs, baked beans, garlic rice, cherry tomato and mini pandesal. Good to share!',
      ],
    ],
  ],
  [
    'Filipino Entree',
    [
      [
        'Crispy Kare-Kare',
        '440',
        'Crispy pork belly and vegetables in kare-kare sauce served with bagoong',
        'Bestseller',
      ],
      ['Beef Caldereta', '450', 'Slow cooked beef chunks in tomato sauce'],
      [
        'Dinakdakan',
        '345',
        'Crispy pork belly tossed in creamy, tangy and a hint of spice dinakdakan sauce. A classic Filipino dish',
        'Bestseller',
      ],
      ['Lechon Kawali', '370', 'Deep fried pork belly'],
      [
        'Pork Sisig',
        '225 / 345',
        'Pig’s mask in seasoning served in a hot plate topped with egg',
        'Bestseller',
      ],
      [
        'Lumpiang Shanghai',
        '200',
        'A Filipino spring roll. Consists of ground pork and flavorings wrapped in lumpia wrapper. Served with sweet chili dip',
      ],
    ],
  ],
  [
    'Filipino-Style BBQ',
    [
      ['Pork BBQ Sticks', '170 · 268', '1 pc · 2 pcs. Served with rice, coleslaw, corn, BBQ sauce'],
      ['Pork Chops', '250 · 498', '1 pc · 2 pcs. Served with rice, coleslaw, corn, BBQ sauce'],
      [
        'Pork Belly BBQ',
        '220 · 430',
        '1 pc · 2 pcs. Marinated pork belly served with rice, corn and side salad',
      ],
      [
        'Three-Meat Platter',
        '1,099',
        'Pork BBQ sticks, pork chops, pork belly served with corn, coleslaw, Pico de Gallo and java rice',
        'New',
      ],
    ],
  ],
  [
    'Kebabs',
    [
      [
        'Chicken Kebab',
        '255 · 499',
        '1 pc · 2 pcs. Chicken marinated in yoghurt and spices served with java rice, corn, garlic beans, Pico de Gallo, spicy ranch and garlic aioli',
        'Bestseller',
      ],
      [
        'Shrimp Kebab',
        '425',
        'Shrimp marinated in yoghurt and spices served with java rice, corn, garlic beans, Pico de Gallo, spicy ranch and garlic aioli',
        'New',
      ],
      [
        'Beef Kebab',
        '295 · 575',
        '1 pc · 2 pcs. Beef marinated in yoghurt and spices served with java rice, corn, garlic beans, Pico de Gallo, spicy ranch and garlic aioli',
        'New',
      ],
      [
        'Kebab Platter',
        '999',
        'Chicken, beef, shrimp kebab served with java rice, tortilla corn, Pico de Gallo, spicy ranch, and garlic aioli',
        'New',
      ],
    ],
  ],
  [
    'From the Grill',
    [
      [
        'Baby Back Ribs',
        '375 · 730 · 1,450',
        'Quarter · half slab · whole slab. Flavors: Barbecue, Sweet Soy, Flaming Hot',
      ],
      [
        'Hickory Chicken',
        '360 · 715 · 1,420',
        'Quarter · half · whole. Flavors: Barbecue, Sweet Soy, Flaming Hot',
      ],
      ['Beef Ribs', '1,150', 'Tender Dino beef ribs in sweet soy sauce. Good to share!', 'New'],
      [
        'Sausage Platter',
        '655',
        'Hungarian, Italian garlic and wienerli sausage served with fries, coleslaw and BBQ sauce',
      ],
      ['BBQ Sauce', '39', 'Add-on'],
      ['Sweet Soy Sauce', '39', 'Add-on'],
      ['Flaming Hot Sauce', '35', 'Add-on'],
    ],
  ],
  [
    'Good to Share',
    [
      [
        'All Meat Platter',
        '2,650',
        '½ pork ribs, ½ hickory chicken, sausage platter, beef brisket. Side dishes: java rice, coleslaw, mac and cheese, buttered beans, corn and 2 pitchers of drinks',
      ],
      [
        'Rib & Chicken',
        '1,350',
        '½ pork ribs and ½ hickory chicken. Side dishes: java rice, coleslaw, mac and cheese, buttered beans, corn and 1 pitcher of drinks',
      ],
      [
        'Rib, Chicken & Sausage',
        '2,125',
        '½ pork ribs, ½ hickory chicken, sausage platter. Side dishes: java rice, coleslaw, mac and cheese, buttered beans, corn and 1 pitcher of drinks',
      ],
      [
        'Steak & Co.',
        '2,199',
        'USDA buttered ribeye steak, ½ ribs, shrimp thermidor/grilled shrimp. Side dishes: java rice, coleslaw, mac and cheese, buttered beans, corn and 1 pitcher of drinks',
      ],
      [
        'Filipino Platter',
        '1,139',
        'Crispy kare-kare, pork sisig/dinakdakan, lumpiang shanghai, 1 pitcher of drink',
      ],
    ],
  ],
  [
    'Side Dish Add-ons',
    [
      ['Plain Rice', '35'],
      ['Java Rice', '40'],
      ['Garlic Rice', '40'],
      ['Basmati Rice', '60'],
      ['Naan Bread', '35 /pc'],
      ['Tortilla Bread', '20 /pc'],
      ['Mini Pandesal', '6 /pc'],
      ['Butter Cinnamon', '25 /scoop'],
      ['Mixed Buttered Veggies', '75'],
      ['Creamy Spinach', '75'],
      ['Garlic Bread', '17 /pc'],
      ['Corn', '65'],
      ['Mashed Potato', '80'],
      ['Coleslaw', '65'],
      ['Mac and Cheese', '80'],
      ['French Fries', '125'],
      ['Side Salad', '85'],
    ],
  ],
  [
    'Sauce Add-ons',
    [
      ['BBQ Sauce', '39'],
      ['Sweet Soy', '39'],
      ['Hickory Sauce', '35'],
      ['Flaming Hot', '35'],
      ['Garlic Aioli', '39'],
      ['Ranch', '35'],
      ['Honey Mustard', '49'],
      ['Sour Cream', '35'],
      ['Tartar Sauce', '35'],
      ['Boom Sauce', '39'],
      ['Cheese Sauce', '35'],
      ['Truffle Aioli', '45'],
      ['Blue Cheese Sauce', '40'],
      ['Thousand Island', '45'],
      ['Caesar Dressing', '45'],
      ['Sesame Dressing', '45'],
      ['Waldorf Dressing', '45'],
      ['Spicy Ranch', '35'],
      ['Gravy (Chicken)', '29'],
      ['Gravy (Pepper)', '39'],
    ],
  ],
  [
    'Dessert',
    [
      ['New York Cheesecake', '190'],
      ['Strawberry Cheesecake', '235'],
      ['Blueberry Cheesecake', '235'],
      ['Mango Cheesecake', '235'],
      ['Coffee Caramel', '220'],
      ['Pistachio Sans Rival', '285'],
      ['Triple Chocolate Cake', '220'],
      ['Ube de Leche', '240'],
      ['Pistachio Knafeh', '310'],
    ],
  ],
  [
    'Coffee',
    [
      ['Americano', '120 / 130', 'Classic'],
      ['Cafe Latte', '145 / 155', 'Classic'],
      ['Cappuccino', '145 / 155', 'Classic'],
      ['Flat White', '145 / 155', 'Classic'],
      ['Caramel Macchiato', '160 / 175', 'Flavored'],
      ['Sea Salt', '155 / 170', 'Flavored'],
      ['Salted Caramel', '160 / 175', 'Flavored'],
      ['Spanish Latte', '155 / 170', 'Flavored'],
      ['Cafe Mocha', '155 / 175', 'Flavored'],
      ['Coco Latte', '170 / 185', 'Signature'],
      ['Pistachio Latte', '170 / 185', 'Signature'],
      ['Cinnamon Maple Cloud', '175 / 190', 'Signature'],
      ['Ube Macchiato', '169 / 180', 'Signature'],
    ],
  ],
  [
    'Juices',
    [
      ['House Blend Iced Tea', '85 · 150', 'Glass · pitcher'],
      ['Cucumber', '85 · 150', 'Glass · pitcher'],
      ['Blue Lemonade', '70 · 135', 'Glass · pitcher'],
      ['Pink Lemonade', '70 · 135', 'Glass · pitcher'],
      ['Lemonade', '90 · 155', 'Glass · pitcher'],
    ],
  ],
  [
    'Cold Drinks',
    [
      ['Coke', '75'],
      ['Coke Zero', '75'],
      ['Royal', '75'],
      ['Sprite', '75'],
      ['Four Seasons', '80'],
      ['Pineapple', '80'],
      ['Orange', '70'],
      ['Bottled Water', '40'],
      ['Sparkling Water (Perrier)', '135'],
      ['Tonic Water', '110'],
      ['Soda Water', '110'],
      ['Ginger Ale (Canada Dry)', '85'],
    ],
  ],
  [
    'Smoothies',
    [
      ['Cucumber', '175'],
      ['Mango', '180'],
      ['Watermelon', '180'],
      ['Four Seasons', '190'],
    ],
  ],
  [
    'Frappe',
    [
      ['Biscoff', '190'],
      ['Oreo', '185'],
      ['Matcha', '185'],
      ['Triple Chocolate', '190'],
      ['Mocha', '180'],
      ['Ube', '180'],
      ['Strawberry', '185'],
      ['Vanilla', '180'],
      ['Salted Caramel', '180'],
    ],
  ],
  [
    'Tea',
    [
      ['English Breakfast', '90'],
      ['Earl Grey', '90'],
      ['Chamomile', '90'],
      ['Green Tea', '90'],
    ],
  ],
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function formatPriceDisplay(raw: string): string {
  return raw.replace(/\d[\d,]*/g, (num) => `₱${num}`);
}

function resolveOptionLabels(category: string, description: string, count: number): string[] {
  if (count === 1) return ['Regular'];
  if (category === 'Coffee' && count === 2) return ['Hot', 'Iced'];
  if (category === 'Juices' && count === 2) return ['Glass', 'Pitcher'];
  if (description.includes('Quarter · half')) return ['Quarter', 'Half', 'Whole'];
  if (description.includes('8 pcs · 16 pcs · 24 pcs')) return ['8 pcs', '16 pcs', '24 pcs'];
  if (description.includes('3 pcs · 6 pcs')) return ['3 pcs', '6 pcs'];
  if (description.includes('1 pc · 2 pcs')) return ['1 pc', '2 pcs'];
  if (count === 2) return ['Solo', 'Sharing'];
  return Array.from({length: count}, (_, i) => `Option ${i + 1}`);
}

function parseOptions(category: string, rawPrice: string, description: string): DishOption[] {
  const matches = rawPrice.match(/\d[\d,]*/g) ?? ['0'];
  const labels = resolveOptionLabels(category, description, matches.length);
  const suffix = rawPrice.includes('/pc') ? '/pc' : rawPrice.includes('/scoop') ? '/scoop' : '';
  return matches.map((m, i) => ({
    label: labels[i] ?? `Option ${i + 1}`,
    price: Number(m.replace(/,/g, '')),
    priceText: `₱${m}${suffix}`,
  }));
}

export const MENU_CATEGORIES: MenuCategory[] = RAW_MENU.map(([categoryName, items]) => {
  const categorySlug = slugify(categoryName);
  return {
    name: categoryName,
    slug: categorySlug,
    note: CATEGORY_NOTES[categoryName],
    items: items.map(([name, rawPrice, description = '', tag]) => {
      const options = parseOptions(categoryName, rawPrice, description);
      return {
        id: `${categorySlug}--${slugify(name)}`,
        category: categoryName,
        name,
        priceDisplay: formatPriceDisplay(rawPrice),
        minPrice: Math.min(...options.map((o) => o.price)),
        options,
        description,
        tag,
        image:
          categoryName === 'Side Dish Add-ons'
            ? getSideDishImage(name)
            : categoryName === 'Sauce Add-ons'
              ? getSauceImage(name)
              : categoryName === 'Coffee'
                ? getCoffeeImage(name)
                : categoryName === 'Dessert'
                  ? getDessertImage(name)
                  : categoryName === 'Frappe'
                    ? getFrappeImage(name)
                    : categoryName === 'Juices'
                      ? getJuiceImage(name)
                      : categoryName === 'Cold Drinks'
                        ? getColdDrinkImage(name)
                        : categoryName === 'Smoothies'
                          ? getSmoothieImage(name)
                          : categoryName === 'Tea'
                            ? getTeaImage(name)
                            : categoryName === 'Good to Share'
                              ? getGoodToShareImage(name)
                              : categoryName === 'From the Grill'
                                ? getFromTheGrillImage(name)
                                : categoryName === 'Kebabs'
                                  ? getKebabImage(name)
                                  : categoryName === 'Filipino-Style BBQ'
                                    ? getFilipinoBbqImage(name)
                                    : categoryName === 'Appetizers'
                                      ? getAppetizerImage(name)
                                      : categoryName === 'Tomato-Based Pasta'
                                        ? getTomatoPastaImage(name)
                                        : categoryName === 'Pesto Cream Pasta'
                                          ? getPestoPastaImage(name)
                                          : categoryName === 'Entree'
                                            ? getEntreeImage(name)
                                            : categoryName === 'All Day Breakfast'
                                              ? getBreakfastImage(name)
                                              : categoryName === 'Filipino Entree'
                                                ? getFilipinoEntreeImage(name)
                                                : undefined,
      };
    }),
  };
});

export const ALL_DISHES: MenuItem[] = MENU_CATEGORIES.flatMap((c) => c.items);
