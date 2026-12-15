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
  availabilityStatus?: 'available' | 'low_stock' | 'unavailable';
  isFeatured?: boolean;
  staffNote?: string;
  basePriceDisplay?: string;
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
  return FRAPPE_IMAGES[flavor] ?? FRAPPE_IMAGES.Vanilla;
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
  'Café Latte',
  'Cappuccino',
  'Flat White',
  'Caramel Macchiato',
  'Sea Salt Latte',
  'Salted Caramel',
  'Spanish Latte',
  'Café Mocha',
  'Coco Latte',
  'Pistachio Latte',
  'Biscoff Latte',
  'Cinnamon Maple Cloud',
  'Ube Macchiato',
  'Dirty Matcha',
] as const;

const COFFEE_IMAGES: Record<string, string> = {
  Americano: '/src/assets/images/coffee_americano_1795516054386.jpg',
  'Café Latte': '/src/assets/images/coffee_cafe_latte_1795516056512.jpg',
  Cappuccino: '/src/assets/images/coffee_cappuccino_1795516056267.jpg',
  'Flat White': '/src/assets/images/coffee_flat_white_1795516059202.jpg',
  'Caramel Macchiato': '/src/assets/images/coffee_caramel_macchiato_1795516059517.jpg',
  'Sea Salt Latte': '/src/assets/images/coffee_sea_salt_1795516059773.jpg',
  'Salted Caramel': '/src/assets/images/coffee_salted_caramel_1795516060608.jpg',
  'Spanish Latte': '/src/assets/images/coffee_spanish_latte_1795516061800.jpg',
  'Café Mocha': '/src/assets/images/coffee_cafe_mocha_1795516063338.jpg',
  'Coco Latte': '/src/assets/images/coffee_coco_latte_1795516064692.jpg',
  'Pistachio Latte': '/src/assets/images/coffee_pistachio_latte_1795516065539.jpg',
  'Biscoff Latte': '/src/assets/images/coffee_biscoff_latte_1796471787398.jpg',
  'Cinnamon Maple Cloud': '/src/assets/images/coffee_cinnamon_maple_1795516067427.jpg',
  'Ube Macchiato': '/src/assets/images/coffee_ube_macchiato_1795516068510.jpg',
  'Dirty Matcha': '/src/assets/images/coffee_dirty_matcha_1796471786251.jpg',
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
  Coke: '/src/assets/images/cold_coke_frappe_exact_1795942465825.jpg',
  'Coke Zero': '/src/assets/images/cold_coke_zero_frappe_exact_1795942466389.jpg',
  Royal: '/src/assets/images/cold_royal_frappe_exact_1795942465267.jpg',
  Sprite: '/src/assets/images/cold_sprite_frappe_clean_1795942649917.jpg',
  'Four Seasons': '/src/assets/images/cold_four_seasons_frappe_exact_1795942466869.jpg',
  Pineapple: '/src/assets/images/cold_pineapple_frappe_clean_1795942649744.jpg',
  Orange: '/src/assets/images/cold_orange_frappe_exact_1795942290049.jpg',
  'Bottled Water': '/src/assets/images/cold_water_frappe_exact_1795942292823.jpg',
  'Sparkling Water (Perrier)': '/src/assets/images/cold_perrier_frappe_exact_1795942291415.jpg',
  'Tonic Water': '/src/assets/images/cold_tonic_frappe_exact_1795942290843.jpg',
  'Soda Water': '/src/assets/images/cold_soda_frappe_exact_1795942291740.jpg',
  'Ginger Ale (Canada Dry)': '/src/assets/images/cold_ginger_ale_frappe_exact_1795942292702.jpg',
};

export function getColdDrinkImage(name: string): string | undefined {
  return COLD_DRINK_IMAGES[name];
}

export const GOOD_TO_SHARE_ITEMS = [
  'All Meat Platter',
  'Rib, Chicken & Sausage',
  'Rib & Chicken',
  'Steak & Co.',
  'Kebab Platter',
  'Filipino Platter',
  'Three Meat Platter',
  'Rib Sampler',
] as const;

const GOOD_TO_SHARE_IMAGES: Record<string, string> = {
  'All Meat Platter': '/src/assets/images/share_all_meat_platter_1795701784220.jpg',
  'Rib, Chicken & Sausage': '/src/assets/images/share_rib_chicken_sausage_1795775542295.jpg',
  'Rib & Chicken': '/src/assets/images/share_rib_chicken_left_pitcher_1796561257542.jpg',
  'Steak & Co.': '/src/assets/images/share_steak_and_co_left_pitcher_1796561257264.jpg',
  'Kebab Platter': '/src/assets/images/kebab_platter_1795775941963.jpg',
  'Filipino Platter': '/src/assets/images/share_filipino_platter_1795775543631.jpg',
  'Three Meat Platter': '/src/assets/images/filbbq_three_meat_platter_1795776124380.jpg',
  'Rib Sampler': '/src/assets/images/share_rib_sampler_1796994040061.jpg',
};

export function getGoodToShareImage(name: string): string | undefined {
  return GOOD_TO_SHARE_IMAGES[name];
}

export const FROM_THE_GRILL_ITEMS = [
  'Baby Back Ribs',
  'Hickory Chicken',
  'Sausage Platter',
  'Chicken Kebab',
  'Beef Kebab',
  'Shrimp Kebab',
  'Salmon Skewers',
  'Pork BBQ Stick',
  'Pork Chop BBQ',
  'Pork Belly BBQ',
] as const;

const FROM_THE_GRILL_IMAGES: Record<string, string> = {
  'Baby Back Ribs': '/src/assets/images/grill_baby_back_ribs_1795775719811.jpg',
  'Hickory Chicken': '/src/assets/images/grill_hickory_chicken_1795775720927.jpg',
  'Sausage Platter': '/src/assets/images/grill_sausage_platter_1795775720824.jpg',
  'Chicken Kebab': '/src/assets/images/kebab_chicken_kebab_1795775940412.jpg',
  'Beef Kebab': '/src/assets/images/kebab_beef_kebab_1795775940748.jpg',
  'Shrimp Kebab': '/src/assets/images/kebab_shrimp_kebab_1795775941927.jpg',
  'Salmon Skewers': '/src/assets/images/entree_salmon_skewers_1795855322085.jpg',
  'Pork BBQ Stick': '/src/assets/images/filbbq_pork_bbq_sticks_1795776123651.jpg',
  'Pork Chop BBQ': '/src/assets/images/filbbq_pork_chops_1795776123847.jpg',
  'Pork Belly BBQ': '/src/assets/images/filbbq_pork_belly_bbq_1795776123856.jpg',
};

export function getFromTheGrillImage(name: string): string | undefined {
  return FROM_THE_GRILL_IMAGES[name];
}

export const STARTER_ITEMS = [
  'Baked Mussels',
  'Spinach Dip',
  'Chicken Wings',
  'Chicken Quesadilla',
  'Beef Quesadilla',
  'Mozzarella Sticks',
  'Chicken Fingers',
  'Fish Fingers',
  'Nacho Grande',
] as const;

const STARTER_IMAGES: Record<string, string> = {
  'Baked Mussels': '/src/assets/images/app_baked_mussels_1795776388982.jpg',
  'Spinach Dip': '/src/assets/images/starter_spinach_dip_1796471210497.jpg',
  'Chicken Wings': '/src/assets/images/app_chicken_wings_1795776390509.jpg',
  'Chicken Quesadilla': '/src/assets/images/app_chicken_quesadilla_1795855224090.jpg',
  'Beef Quesadilla': '/src/assets/images/app_beef_quesadilla_1795776391401.jpg',
  'Mozzarella Sticks': '/src/assets/images/app_mozzarella_sticks_1795776384106.jpg',
  'Chicken Fingers': '/src/assets/images/app_chicken_fingers_1795776385240.jpg',
  'Fish Fingers': '/src/assets/images/app_fish_fingers_1795776384238.jpg',
  'Nacho Grande': '/src/assets/images/app_nacho_grande_1795776384350.jpg',
};

export function getStarterImage(name: string): string | undefined {
  return STARTER_IMAGES[name];
}

export const SOUP_ITEMS = ['Cream of Mushroom Soup', 'Cream of Pumpkin Soup'] as const;

const SOUP_IMAGES: Record<string, string> = {
  'Cream of Mushroom Soup': '/src/assets/images/soup_mushroom_1795855226470.jpg',
  'Cream of Pumpkin Soup': '/src/assets/images/soup_pumpkin_1795855227046.jpg',
};

export function getSoupImage(name: string): string | undefined {
  return SOUP_IMAGES[name];
}

export const SALAD_ITEMS = [
  'Roka Salata',
  'Chicken Cobb Salad',
  'Shrimp Cobb Salad',
  'Caesar Salad',
  'Chicken and Blue Cheese',
  'Harvest Salad',
] as const;

const SALAD_IMAGES: Record<string, string> = {
  'Roka Salata': '/src/assets/images/salad_roka_salata_1795941520235.jpg',
  'Chicken Cobb Salad': '/src/assets/images/salad_chicken_cobb_1795855549382.jpg',
  'Shrimp Cobb Salad': '/src/assets/images/salad_shrimp_cobb_1795941395887.jpg',
  'Caesar Salad': '/src/assets/images/salad_chicken_caesar_1795941397365.jpg',
  'Chicken and Blue Cheese':
    '/src/assets/images/salad_chicken_bluecheese_1795856248069.jpg',
  'Harvest Salad': '/src/assets/images/salad_garden_salad_1795941521445.jpg',
};

export function getSaladImage(name: string): string | undefined {
  return SALAD_IMAGES[name];
}

export const CREAM_PASTA_ITEMS = [
  'Truffle Pasta',
  'Boscaiola',
  'Carbonara',
  'Blue Cheese Pasta',
  'Salmon & Sundried Tomato',
  'Scallop Pasta',
  'Cajun Chicken & Shrimp',
] as const;

const CREAM_PASTA_IMAGES: Record<string, string> = {
  'Truffle Pasta': '/src/assets/images/cream_truffle_pasta_1795855436157.jpg',
  Boscaiola: '/src/assets/images/cream_boscaiola_1795855671910.jpg',
  Carbonara: '/src/assets/images/cream_carbonara_1795855546222.jpg',
  'Blue Cheese Pasta': '/src/assets/images/cream_blue_cheese_pasta_1795855547476.jpg',
  'Salmon & Sundried Tomato': '/src/assets/images/cream_salmon_pasta_1795855670581.jpg',
  'Scallop Pasta': '/src/assets/images/cream_scallop_pasta_1795855670982.jpg',
  'Cajun Chicken & Shrimp': '/src/assets/images/cream_cajun_chicken_shrimp_1795855548221.jpg',
};

export function getCreamPastaImage(name: string): string | undefined {
  return CREAM_PASTA_IMAGES[name];
}

export const TOMATO_PASTA_ITEMS = [
  'Baked Penne',
  'Italian Sausage',
  'Puttanesca',
  'Beef Lasagna',
  'Shrimp Scampi',
  'Frutti di Mare',
  'Pasta con Salciccia',
  'Filipino-Style Spaghetti',
] as const;

const TOMATO_PASTA_IMAGES: Record<string, string> = {
  'Baked Penne': '/src/assets/images/pasta_baked_penne_1796471647619.jpg',
  'Italian Sausage': '/src/assets/images/pasta_spicy_sausage_1795776402788.jpg',
  Puttanesca: '/src/assets/images/pasta_puttanesca_1796471647056.jpg',
  'Beef Lasagna': '/src/assets/images/pasta_beef_lasagna_1795855548455.jpg',
  'Shrimp Scampi': '/src/assets/images/pasta_shrimp_scampi_1795855802099.jpg',
  'Frutti di Mare': '/src/assets/images/pasta_frutti_di_mare_1795855803024.jpg',
  'Pasta con Salciccia': '/src/assets/images/pasta_con_salciccia_1795856088602.jpg',
  'Filipino-Style Spaghetti': '/src/assets/images/pasta_filipino_spaghetti_1795855803617.jpg',
};

export function getTomatoPastaImage(name: string): string | undefined {
  return TOMATO_PASTA_IMAGES[name];
}

export const PESTO_PASTA_ITEMS = [
  'Pistachio Pesto',
  'Chicken Pesto',
  'Shrimp Pesto',
  'Seafood Pesto',
  'Salmon Pesto',
  'Scallop Pesto',
  'Bacon & Mushroom Pesto',
] as const;

const PESTO_PASTA_IMAGES: Record<string, string> = {
  'Pistachio Pesto': '/src/assets/images/pasta_pistachio_pesto_1796471649081.jpg',
  'Chicken Pesto': '/src/assets/images/pesto_chicken_1795776485804.jpg',
  'Shrimp Pesto': '/src/assets/images/pesto_shrimp_pesto_1795855672686.jpg',
  'Seafood Pesto': '/src/assets/images/pesto_seafood_pesto_1795855801688.jpg',
  'Salmon Pesto': '/src/assets/images/pesto_salmon_pesto_1795855800577.jpg',
  'Scallop Pesto': '/src/assets/images/pesto_scallop_pesto_1795855802281.jpg',
  'Bacon & Mushroom Pesto': '/src/assets/images/pesto_bacon_mushroom_1795855672793.jpg',
};

export function getPestoPastaImage(name: string): string | undefined {
  return PESTO_PASTA_IMAGES[name];
}

export const OLIVE_PASTA_ITEMS = [
  'Aglio Olio',
  'Vongole',
  'Capesante',
  'Cozze',
  'Scoglio',
  'Gamberi',
] as const;

const OLIVE_PASTA_IMAGES: Record<string, string> = {
  'Aglio Olio': '/src/assets/images/olive_aglio_olio_1795855673423.jpg',
  Vongole: '/src/assets/images/pasta_vongole_1796471649378.jpg',
  Capesante: '/src/assets/images/olive_capesante_1795856090195.jpg',
  Cozze: '/src/assets/images/olive_cozze_1795856243533.jpg',
  Scoglio: '/src/assets/images/olive_scoglio_1795856091432.jpg',
  Gamberi: '/src/assets/images/olive_gamberi_1795856244700.jpg',
};

export function getOlivePastaImage(name: string): string | undefined {
  return OLIVE_PASTA_IMAGES[name];
}

export const ENTREE_ITEMS = [
  'USDA Ribeye Steak',
  'Gambas al Ajillo',
  'Baked Salmon',
  'Pork Tomahawk',
  'Chicken Confit',
  'Beef Brisket',
  'Baby Squid in Olive Oil',
  'Ribeye Salpicao',
  'Baked Shrimp Thermidore',
  'Beef Rendang',
  'Chicken Tikka Masala',
  'Grilled Shrimp',
] as const;

const ENTREE_IMAGES: Record<string, string> = {
  'USDA Ribeye Steak': '/src/assets/images/entree_usda_ribeye_1795855227160.jpg',
  'Gambas al Ajillo': '/src/assets/images/app_gambas_ajillo_1795776385992.jpg',
  'Baked Salmon': '/src/assets/images/entree_baked_salmon_1795776548166.jpg',
  'Pork Tomahawk': '/src/assets/images/entree_pork_tomahawk_1796471463285.jpg',
  'Chicken Confit': '/src/assets/images/entree_chicken_confit_1796471464857.jpg',
  'Beef Brisket': '/src/assets/images/entree_beef_brisket_1795776435227.jpg',
  'Baby Squid in Olive Oil': '/src/assets/images/entree_baby_squid_1795776435646.jpg',
  'Ribeye Salpicao': '/src/assets/images/entree_ribeye_salpicao_1795855227952.jpg',
  'Baked Shrimp Thermidore': '/src/assets/images/entree_shrimp_thermidor_1795776431850.jpg',
  'Beef Rendang': '/src/assets/images/entree_beef_rendang_1795855323506.jpg',
  'Chicken Tikka Masala': '/src/assets/images/entree_tikka_masala_1795776435221.jpg',
  'Grilled Shrimp': '/src/assets/images/entree_grilled_shrimp_1795776437464.jpg',
};

export function getEntreeImage(name: string): string | undefined {
  return ENTREE_IMAGES[name];
}

export const BURGER_ITEMS = ['Backyard Burger', 'Backyard Sliders'] as const;

const BURGER_IMAGES: Record<string, string> = {
  'Backyard Burger': '/src/assets/images/burger_backyard_1795855323799.jpg',
  'Backyard Sliders': '/src/assets/images/burger_sliders_1795855325636.jpg',
  'Quarter Pound Patties':
    '/src/assets/images/burger_quarter_pound_patties_1795941638403.jpg',
  'Sliced Cheese': '/src/assets/images/burger_sliced_cheese_1795941638833.jpg',
  Egg: '/src/assets/images/burger_egg_addon_1795941640338.jpg',
};

export function getBurgerImage(name: string): string | undefined {
  return BURGER_IMAGES[name];
}

export const SANDWICH_ITEMS = ['Classic BLT Sandwich', 'Clubhouse Sandwich'] as const;

const SANDWICH_IMAGES: Record<string, string> = {
  'Classic BLT Sandwich': '/src/assets/images/sandwich_classic_blt_1796471212056.jpg',
  'Clubhouse Sandwich': '/src/assets/images/sandwich_clubhouse_1796471211813.jpg',
};

export function getSandwichImage(name: string): string | undefined {
  return SANDWICH_IMAGES[name];
}

export const KIDS_MEAL_ITEMS = [
  'Backyard Junior Feast',
  'Chicken and Spaghetti',
  'Cheese Quesadillas',
  'Fried Chicken',
] as const;

const KIDS_MEAL_IMAGES: Record<string, string> = {
  'Backyard Junior Feast': '/src/assets/images/kids_backyard_meal_1795941399606.jpg',
  'Chicken and Spaghetti': '/src/assets/images/kids_chicken_spaghetti_1795941399553.jpg',
  'Cheese Quesadillas': '/src/assets/images/kids_cheese_quesadillas_1795941523235.jpg',
  'Fried Chicken': '/src/assets/images/kids_fried_chicken_1795941400533.jpg',
};

export function getKidsMealImage(name: string): string | undefined {
  return KIDS_MEAL_IMAGES[name];
}

export const PIZZA_ITEMS = [
  'Salami Classico',
  'Four Cheese Bianca',
  'Tartufo Speciale',
  'BBQ Pulled Pork',
  'Garlic Parmesan Shrimp',
] as const;

const PIZZA_IMAGES: Record<string, string> = {
  'Salami Classico': '/src/assets/images/pizza_salami_classico_1796471212823.jpg',
  'Four Cheese Bianca': '/src/assets/images/pizza_four_cheese_1796471459897.jpg',
  'Tartufo Speciale': '/src/assets/images/pizza_tartufo_speciale_1796471213587.jpg',
  'BBQ Pulled Pork': '/src/assets/images/pizza_pulled_pork_1796471460876.jpg',
  'Garlic Parmesan Shrimp': '/src/assets/images/pizza_garlic_shrimp_1796471213959.jpg',
};

export function getPizzaImage(name: string): string | undefined {
  return PIZZA_IMAGES[name];
}

export const BREAKFAST_ITEMS = [
  'Big Breakfast',
  'Homemade Corned Beef',
  'Eggs Benedict',
  'Ribeye Tapa',
  'Lucban Langgonisa',
  'Bacon and Egg',
  'Smoked Bangus',
  'Classic Omelette',
  'Pancake',
] as const;

const BREAKFAST_IMAGES: Record<string, string> = {
  'Big Breakfast': '/src/assets/images/bkfst_big_backyard_1795776442173.jpg',
  'Homemade Corned Beef': '/src/assets/images/bkfst_corned_beef_1795776439860.jpg',
  'Eggs Benedict': '/src/assets/images/bkfst_eggs_benedict_1796471462649.jpg',
  'Ribeye Tapa': '/src/assets/images/bkfst_ribeye_tapa_1795776439511.jpg',
  'Lucban Langgonisa': '/src/assets/images/bkfst_longganisa_1795776437092.jpg',
  'Bacon and Egg': '/src/assets/images/bkfst_bacon_egg_1795776439835.jpg',
  'Smoked Bangus': '/src/assets/images/bkfst_smoked_bangus_1796471463286.jpg',
  'Classic Omelette': '/src/assets/images/bkfst_classic_omelette_1795855225082.jpg',
  Pancake: '/src/assets/images/bkfst_pancake_1795776441725.jpg',
};

export function getBreakfastImage(name: string): string | undefined {
  return BREAKFAST_IMAGES[name];
}

export const FILIPINO_ENTREE_ITEMS = [
  'Pork Pastel',
  'Kinulob',
  'Crispy Pata in 3 Dips',
  'Crispy Kare-Kare',
  'Beef Caldereta',
  'Dinakdakan',
  'Lechon Kawali',
  'Pork Sisig',
  'Lumpiang Shanghai',
  'Lucban Langgonisa Platter',
] as const;

const FILIPINO_ENTREE_IMAGES: Record<string, string> = {
  'Pork Pastel': '/src/assets/images/filentree_pork_pastel_1796471652076.jpg',
  Kinulob: '/src/assets/images/filentree_kinulob_1796471784676.jpg',
  'Crispy Pata in 3 Dips': '/src/assets/images/filentree_crispy_pata_1796471650382.jpg',
  'Crispy Kare-Kare': '/src/assets/images/filentree_crispy_kare_kare_1795855432356.jpg',
  'Beef Caldereta': '/src/assets/images/filentree_beef_caldereta_1795855432594.jpg',
  Dinakdakan: '/src/assets/images/filentree_dinakdakan_1795855433935.jpg',
  'Lechon Kawali': '/src/assets/images/filentree_lechon_kawali_1795855434648.jpg',
  'Pork Sisig': '/src/assets/images/filentree_pork_sisig_1795776547563.jpg',
  'Lumpiang Shanghai': '/src/assets/images/filentree_lumpiang_shanghai_1795855435538.jpg',
  'Lucban Langgonisa Platter': '/src/assets/images/filentree_langgonisa_platter_1796471784368.jpg',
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
  'Blue Cheese Sauce',
  'Thousand Island',
  'Caesar Dressing',
  'Sesame Dressing',
  'Waldorf Dressing',
  'Spicy Ranch',
  'Gravy (Chicken)',
  'Gravy (Pepper)',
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
  'Blue Cheese Sauce': '/src/assets/images/sauce_blue_cheese_1795941641866.jpg',
  'Thousand Island': '/src/assets/images/sauce_thousand_island_1795941642467.jpg',
  'Caesar Dressing': '/src/assets/images/sauce_caesar_dressing_1795941779380.jpg',
  'Sesame Dressing': '/src/assets/images/sauce_sesame_1795565765960.jpg',
  'Waldorf Dressing': '/src/assets/images/sauce_waldorf_dressing_1795941778631.jpg',
  'Spicy Ranch': '/src/assets/images/sauce_spicy_ranch_1795941779747.jpg',
  'Gravy (Chicken)': '/src/assets/images/sauce_gravy_chicken_1795941780543.jpg',
  'Gravy (Pepper)': '/src/assets/images/sauce_gravy_pepper_1795941780646.jpg',
};

export function getSauceImage(name: string): string | undefined {
  return SAUCE_IMAGES[name];
}

const SIGNATURE_COCKTAIL_IMAGES: Record<string, string> = {
  'Banahaw Martini': '/src/assets/images/cocktail_banahaw_martini_1796472018818.jpg',
  'Lucban Vista': '/src/assets/images/cocktail_lucban_vista_1796472017462.jpg',
  'Backyard Express': '/src/assets/images/cocktail_backyard_express_1796472019221.jpg',
  'Night at Quezon': '/src/assets/images/cocktail_night_at_quezon_1796472018659.jpg',
  Mestiza: '/src/assets/images/cocktail_mestiza_1796472020122.jpg',
  'Dundun Hopper': '/src/assets/images/cocktail_dundun_hopper_1796472019612.jpg',
  Aplaya: '/src/assets/images/cocktail_aplaya_1796472236951.jpg',
  'Kalinawan Malinao': '/src/assets/images/cocktail_kalinawan_malinao_1796472237214.jpg',
  Kingfisher: '/src/assets/images/cocktail_kingfisher_1796472237259.jpg',
  'Queen Bee': '/src/assets/images/cocktail_queen_bee_1796472238086.jpg',
  'Lucban Fizz': '/src/assets/images/cocktail_lucban_fizz_1796472238993.jpg',
  'Maha Blanc': '/src/assets/images/cocktail_maha_blanc_1796472239049.jpg',
  'Pineapple Mischief': '/src/assets/images/cocktail_pineapple_mischief_1796472440340.jpg',
  'Golden Land': '/src/assets/images/cocktail_golden_land_1796472439108.jpg',
  'Smoke with Joana': '/src/assets/images/cocktail_smoke_with_joana_1796472438982.jpg',
  Juju: '/src/assets/images/cocktail_juju_1796472441620.jpg',
  'Stay With Me': '/src/assets/images/cocktail_stay_with_me_1796472440914.jpg',
  'All-Day Breakfast': '/src/assets/images/cocktail_all_day_breakfast_1796472441406.jpg',
};

export function getSignatureCocktailImage(name: string): string | undefined {
  return SIGNATURE_COCKTAIL_IMAGES[name];
}

const CLASSIC_COCKTAIL_IMAGES: Record<string, string> = {
  Negroni: '/src/assets/images/classic_negroni_1796472617051.jpg',
  'Old Fashioned': '/src/assets/images/classic_old_fashioned_1796472617246.jpg',
  Mojito: '/src/assets/images/classic_mojito_1796472618701.jpg',
  Margarita: '/src/assets/images/classic_margarita_1796472619547.jpg',
  'Basil Smash': '/src/assets/images/classic_basil_smash_1796472621453.jpg',
  Cosmopolitan: '/src/assets/images/classic_cosmopolitan_1796472620570.jpg',
  'Gin & Tonic': '/src/assets/images/classic_gin_tonic_1796472828865.jpg',
  Sangria: '/src/assets/images/classic_sangria_1796472827777.jpg',
  Highball: '/src/assets/images/classic_highball_1796472830569.jpg',
  Daiquiri: '/src/assets/images/classic_daiquiri_1796472829121.jpg',
};

export function getClassicCocktailImage(name: string): string | undefined {
  return CLASSIC_COCKTAIL_IMAGES[name];
}

const IMPORTED_BEER_IMAGES: Record<string, string> = {
  Heineken: '/src/assets/images/beer_heineken_1796472953222.jpg',
  'Stella Artois': '/src/assets/images/beer_stella_artois_1796472953643.jpg',
  Corona: '/src/assets/images/beer_corona_1796472955051.jpg',
  'Strong Zero': '/src/assets/images/beer_strong_zero_swapped_1796560887484.jpg',
  'Lemon Dou': '/src/assets/images/beer_lemon_dou_1796472956713.jpg',
  'Canada Dry Ginger Ale': '/src/assets/images/beer_canada_dry_ginger_ale_1796472956413.jpg',
};

export function getImportedBeerImage(name: string): string | undefined {
  return IMPORTED_BEER_IMAGES[name];
}

const LOCAL_BEER_IMAGES: Record<string, string> = {
  'San Mig Pilsen': '/src/assets/images/local_beer_san_mig_pilsen_1796473053753.jpg',
  'San Mig Light': '/src/assets/images/local_beer_san_mig_light_1796473054205.jpg',
  'San Mig Apple': '/src/assets/images/local_beer_san_mig_apple_1796473053554.jpg',
  'Red Horse': '/src/assets/images/local_beer_red_horse_1796473054321.jpg',
  Mule: '/src/assets/images/local_beer_mule_1796473054518.jpg',
  'Butter Beer': '/src/assets/images/local_beer_butter_beer_1796473052815.jpg',
};

export function getLocalBeerImage(name: string): string | undefined {
  return LOCAL_BEER_IMAGES[name];
}

const WHITE_WINE_IMAGES: Record<string, string> = {
  'Carlo Rossi — Cal White': '/src/assets/images/white_wine_carlo_rossi_swapped_1796560887793.jpg',
  'Gato Negro': '/src/assets/images/white_wine_gato_negro_1796473219062.jpg',
  'Castillo Cielo': '/src/assets/images/white_wine_castillo_cielo_1796473219205.jpg',
  'Santa Carolina — Pink Moscato': '/src/assets/images/white_wine_santa_carolina_moscato_1796473218783.jpg',
  'Santa Carolina — Rosé': '/src/assets/images/white_wine_santa_carolina_rose_1796473219373.jpg',
  'Table Mountain': '/src/assets/images/white_wine_table_mountain_1796473220738.jpg',
  'Terra Vega': '/src/assets/images/white_wine_terra_vega_1796473400561.jpg',
  'Rothbury Estate — Chardonnay': '/src/assets/images/white_wine_rothbury_estate_1796473400202.jpg',
};

export function getWhiteWineImage(name: string): string | undefined {
  return WHITE_WINE_IMAGES[name];
}

const RED_WINE_IMAGES: Record<string, string> = {
  'Carlo Rossi': '/src/assets/images/red_wine_carlo_rossi_1796473401077.jpg',
  'Santa Loma — Cabernet': '/src/assets/images/red_wine_santa_loma_cabernet_1796473401490.jpg',
  'Santa Loma — Merlot': '/src/assets/images/red_wine_santa_loma_merlot_1796473402064.jpg',
  'Fleur de Camille': '/src/assets/images/red_wine_fleur_de_camille_1796473403199.jpg',
  Andrade: '/src/assets/images/red_wine_andrade_1796473605007.jpg',
  'Wolf Blass — Shiraz': '/src/assets/images/red_wine_wolf_blass_shiraz_1796473605262.jpg',
  'Wolf Blass — Cabernet': '/src/assets/images/red_wine_wolf_blass_cabernet_1796473606155.jpg',
  Chateau: '/src/assets/images/red_wine_chateau_1796473605898.jpg',
  'Santa Carolina — Cabernet': '/src/assets/images/red_wine_santa_carolina_cabernet_1796473607145.jpg',
  'Santa Carolina — Merlot': '/src/assets/images/red_wine_santa_carolina_merlot_1796473607750.jpg',
  Azul: '/src/assets/images/red_wine_azul_1796473743695.jpg',
  Franzia: '/src/assets/images/red_wine_franzia_1796473744276.jpg',
};

export function getRedWineImage(name: string): string | undefined {
  return RED_WINE_IMAGES[name];
}

const WHISKY_IMAGES: Record<string, string> = {
  Chivas: '/src/assets/images/whisky_chivas_1796473745273.jpg',
  'Banayad Whisky': '/src/assets/images/whisky_banayad_left_bottle_1796560906012.jpg',
  'Harrier Whisky': '/src/assets/images/whisky_harrier_1796473746315.jpg',
  'Charlie Light': '/src/assets/images/whisky_charlie_light_1796544416193.jpg',
  'Jim Beam': '/src/assets/images/whisky_jim_beam_1796544415438.jpg',
  McKenzie: '/src/assets/images/whisky_mckenzie_1796544415906.jpg',
  'Red Label': '/src/assets/images/whisky_red_label_1796544415001.jpg',
  'Black Label': '/src/assets/images/whisky_black_label_1796544415098.jpg',
  'Blonde Label': '/src/assets/images/whisky_blonde_label_1796544416468.jpg',
  'Double Black Label': '/src/assets/images/whisky_double_black_label_1796544557699.jpg',
  Kentucky: '/src/assets/images/whisky_kentucky_1796544557344.jpg',
  'White Castle': '/src/assets/images/whisky_white_castle_1796544558228.jpg',
  'Justerini & Brooks': '/src/assets/images/whisky_justerini_brooks_1796544558887.jpg',
  'Cutty Sark': '/src/assets/images/whisky_cutty_sark_1796544561172.jpg',
  'Glen Clan': '/src/assets/images/whisky_glen_clan_1796544559930.jpg',
  'Evan Williams': '/src/assets/images/whisky_evan_williams_1796544698108.jpg',
  'Jack Daniels': '/src/assets/images/whisky_jack_daniels_1796544699614.jpg',
  Sexton: '/src/assets/images/whisky_sexton_1796544699834.jpg',
  Jameson: '/src/assets/images/whisky_jameson_1796544699819.jpg',
};

export function getWhiskyImage(name: string): string | undefined {
  return WHISKY_IMAGES[name];
}

const BRANDY_IMAGES: Record<string, string> = {
  Alhambra: '/src/assets/images/brandy_alhambra_1796544700605.jpg',
  Fundador: '/src/assets/images/brandy_fundador_1796544700985.jpg',
  Escobar: '/src/assets/images/brandy_escobar_1796544848355.jpg',
  Romulo: '/src/assets/images/brandy_romulo_1796544848247.jpg',
  Torres: '/src/assets/images/brandy_torres_1796544849894.jpg',
  Alfonso: '/src/assets/images/brandy_alfonso_1796544852275.jpg',
};

export function getBrandyImage(name: string): string | undefined {
  return BRANDY_IMAGES[name];
}

const VODKA_IMAGES: Record<string, string> = {
  'New York': '/src/assets/images/vodka_new_york_1796544852262.jpg',
  'Platinum 7x': '/src/assets/images/vodka_platinum_7x_1796544851577.jpg',
  'Sky Vodka': '/src/assets/images/vodka_sky_vodka_1796545020572.jpg',
  Smirnoff: '/src/assets/images/vodka_smirnoff_1796545019057.jpg',
  Antonov: '/src/assets/images/vodka_antonov_1796545020258.jpg',
  Alexie: '/src/assets/images/vodka_alexie_1796545020629.jpg',
  Toska: '/src/assets/images/vodka_toska_1796545021341.jpg',
};

export function getVodkaImage(name: string): string | undefined {
  return VODKA_IMAGES[name];
}

const GIN_IMAGES: Record<string, string> = {
  Tanqueray: '/src/assets/images/gin_tanqueray_1796545021119.jpg',
  Bulldog: '/src/assets/images/gin_bulldog_1796545185928.jpg',
  'Bomba x Sapphire': '/src/assets/images/gin_bomba_sapphire_1796545186056.jpg',
  'London Gin': '/src/assets/images/gin_london_gin_1796545186557.jpg',
  'Zafiro — Premium': '/src/assets/images/gin_zafiro_premium_1796545187188.jpg',
  'Zafiro — Calamansi': '/src/assets/images/gin_zafiro_calamansi_1796545187644.jpg',
  'GSM — Premium': '/src/assets/images/gin_gsm_premium_1796545188036.jpg',
  'Botanical — Gin Zero': '/src/assets/images/gin_botanical_zero_1796545365006.jpg',
};

export function getGinImage(name: string): string | undefined {
  return GIN_IMAGES[name];
}

const RUM_IMAGES: Record<string, string> = {
  'Don Papa — 7 Years': '/src/assets/images/rum_don_papa_7_years_1796545365478.jpg',
  'Don Papa — Maskara': '/src/assets/images/rum_don_papa_maskara_1796545366670.jpg',
  'Cruzan — Aged': '/src/assets/images/rum_cruzan_aged_1796545367119.jpg',
  'Tanduay — 5 Years': '/src/assets/images/rum_tanduay_5_years_1796545367978.jpg',
};

export function getRumImage(name: string): string | undefined {
  return RUM_IMAGES[name];
}

const TEQUILA_IMAGES: Record<string, string> = {
  'Pablo Light': '/src/assets/images/tequila_pablo_light_1796547898916.jpg',
  Cuervo: '/src/assets/images/tequila_cuervo_1796547898766.jpg',
  'Tequila Rose': '/src/assets/images/tequila_rose_1796547901505.jpg',
  Mojitos: '/src/assets/images/tequila_mojitos_1796547900559.jpg',
};

export function getTequilaImage(name: string): string | undefined {
  return TEQUILA_IMAGES[name];
}

const FLAVORED_IMAGES: Record<string, string> = {
  Campari: '/src/assets/images/flavored_campari_1796549491419.jpg',
  'Villa Massa': '/src/assets/images/flavored_villa_massa_1796549492360.jpg',
  'Vermouth — Extra Dry': '/src/assets/images/flavored_vermouth_extra_dry_1796549492504.jpg',
  Rosso: '/src/assets/images/flavored_rosso_1796549492583.jpg',
};

export function getFlavoredImage(name: string): string | undefined {
  return FLAVORED_IMAGES[name];
}

const CATEGORY_NOTES: Record<string, string> = {
  Burgers: 'Add-ons: Quarter pound patty · Sliced cheese · Egg · Bacon',
  Juices: 'Glass · Pitcher',
  'Classic Coffee': 'Hot · Iced',
  'Flavored Coffee': 'Hot · Iced',
  'Signature Coffee': 'Hot · Iced',
  'White Wines': 'Bottle · Glass',
  'Red Wines': 'Bottle · Glass',
  Whisky: 'Bottle · Shot',
  Brandy: 'Bottle · Shot',
  Vodka: 'Bottle · Shot',
  Gin: 'Bottle · Shot',
  Rum: 'Bottle · Shot',
  Tequila: 'Bottle · Shot',
  Flavored: 'Bottle · Shot',
};

type RawDishTuple = [name: string, price: string, description?: string, tag?: MenuTag];
type RawCategoryTuple = [name: string, items: RawDishTuple[]];

const RAW_MENU: RawCategoryTuple[] = [
  [
    'Starters',
    [
      [
        'Baked Mussels',
        '325',
        'Chilean mussels baked in béchamel and mozzarella, topped with basil pesto',
      ],
      [
        'Spinach Dip',
        '310',
        'Rich, creamy spinach dip with warm crisp French baguette',
        'Must try',
      ],
      [
        'Chicken Wings',
        '380 · 640',
        '8 pcs · 16 pcs. Flavors: buffalo, asian, garlic parmesan, salted egg. Dips: garlic aioli, blue cheese, spicy ranch',
        'Bestseller',
      ],
      ['Chicken Quesadilla', '270 · 410', '4 pcs · 8 pcs', 'Bestseller'],
      ['Beef Quesadilla', '285 · 430', '4 pcs · 8 pcs', 'Bestseller'],
      [
        'Mozzarella Sticks',
        '245',
        'Breaded mozzarella sticks served with marinara sauce',
      ],
      ['Chicken Fingers', '300', 'Fried breaded chicken strips with secret sauce'],
      ['Fish Fingers', '380', 'Fried breaded dory served with tartar sauce'],
      [
        'Nacho Grande',
        '370',
        'Nacho chips, ground beef, onion, tomato, jalapeno, cheese sauce and sour cream. Good for sharing',
      ],
    ],
  ],
  [
    'Soup',
    [
      [
        'Cream of Mushroom Soup',
        '180',
        'Creamy soup made from shiitake mushrooms, topped with croutons and cream',
      ],
      [
        'Cream of Pumpkin Soup',
        '180',
        'Pumpkin, Italian herbs, topped with croutons and cream',
      ],
    ],
  ],
  [
    'Salad',
    [
      [
        'Roka Salata',
        '335 / 665',
        'Mixed greens, arugula, apple, shaved parmesan, balsamic vinaigrette.',
      ],
      [
        'Chicken Cobb Salad',
        '350 / 685',
        'Romaine, grilled barbecue chicken, bacon, egg, cheddar, corn, tomato, onion, cucumber, honey mustard',
        'Bestseller',
      ],
      [
        'Shrimp Cobb Salad',
        '420 / 815',
        'Romaine, shrimp, bacon, egg, cheddar, corn, tomato, onion, cucumber, thousand island',
      ],
      [
        'Caesar Salad',
        '340 / 650',
        'Romaine, grilled chicken, egg, bacon, parmesan, croutons, Caesar dressing',
      ],
      [
        'Chicken and Blue Cheese',
        '365 / 720',
        'Romaine, grilled chicken, bacon, blue cheese, cherry tomato, honey mustard',
      ],
      [
        'Harvest Salad',
        '240 / 470',
        'Mixed greens, walnuts, cherry tomato, balsamic vinaigrette',
      ],
    ],
  ],
  [
    'Cream-Based Pasta',
    [
      ['Truffle Pasta', '355 / 710', 'Truffle cream, béchamel, parmesan'],
      ['Boscaiola', '355 / 710', 'Italian sausage, shiitake mushroom, cream', 'Must try'],
      ['Carbonara', '270 / 540', 'Béchamel sauce, bacon, shiitake mushroom', 'Bestseller'],
      ['Blue Cheese Pasta', '265 / 515', 'Pasta with creamy blue cheese sauce', 'Bestseller'],
      ['Salmon & Sundried Tomato', '285 / 565', 'Salmon chunks, sun-dried tomato, béchamel'],
      ['Scallop Pasta', '340 / 675', 'Scallop, white wine, capers, cream'],
      [
        'Cajun Chicken & Shrimp',
        '435 / 865',
        'Cajun chicken and shrimp, red and green bell peppers, cream',
      ],
    ],
  ],
  [
    'Tomato-Based Pasta',
    [
      ['Baked Penne', '310 / 620', 'Marinara, cream, basil, parmesan, mozzarella', 'Must try'],
      ['Italian Sausage', '270 / 535', 'Italian sausage, marinara, cream, basil, parmesan', 'Must try'],
      ['Puttanesca', '235 / 475', 'Tomato sauce with anchovies, garlic, capers, a touch of chili'],
      ['Beef Lasagna', '315 / 630', 'Baked layered pasta, beef ragù, béchamel, mozzarella', 'Bestseller'],
      ['Shrimp Scampi', '355 / 710', 'Red wine, marinara, shrimp, chili flakes, basil, parmesan'],
      [
        'Frutti di Mare',
        '450 / 895',
        'Shrimp, mussels, squid, scallop, red wine, marinara, chili flakes',
        'Bestseller',
      ],
      ['Pasta con Salciccia', '360 / 725', 'Italian sausage, tomato sauce, red wine, sour cream'],
      ['Filipino-Style Spaghetti', '230 / 460', 'Ground pork, hotdogs, sweet-style tomato sauce'],
    ],
  ],
  [
    'Pesto Cream Pasta',
    [
      [
        'Pistachio Pesto',
        '400 / 770',
        'Rich pistachio pesto with garlic, parmesan, bacon and olive oil',
        'Must try',
      ],
      ['Chicken Pesto', '260 / 515', 'Grilled chicken, shiitake mushroom, cream, pesto'],
      ['Shrimp Pesto', '325 / 650', 'Shrimp, shiitake mushroom, basil pesto'],
      ['Seafood Pesto', '375 / 750', 'Shrimp, mussels, squid, scallop, basil pesto', 'Must try'],
      ['Salmon Pesto', '350 / 685', 'Salmon, cherry tomato, basil pesto'],
      ['Scallop Pesto', '280 / 560', 'Scallop, cherry tomato, basil pesto'],
      ['Bacon & Mushroom Pesto', '380 / 755', 'Spaghetti, bacon, shiitake mushroom, cream, pesto'],
    ],
  ],
  [
    'Olive Oil Pasta',
    [
      ['Aglio Olio', '270 / 530', 'Olive oil, roasted garlic, parsley with a hint of spice'],
      [
        'Vongole',
        '360 / 715',
        'Clams, white wine, olive oil, roasted garlic, parsley, a hint of spice',
        'Must try',
      ],
      ['Capesante', '300 / 605', 'Scallops, white wine, Italian seasoning, olive oil, roasted garlic'],
      [
        'Cozze',
        '285 / 555',
        'Chilean mussels, white wine, Italian seasoning, olive oil, roasted garlic',
        'Must try',
      ],
      [
        'Scoglio',
        '405 / 805',
        'Shrimp, mussels, squid, scallops, white wine, seasoning, olive oil, garlic',
        'Bestseller',
      ],
      [
        'Gamberi',
        '340 / 675',
        'Shrimp, white wine, Italian seasoning, olive oil, roasted garlic',
        'Must try',
      ],
    ],
  ],
  [
    'Burgers',
    [
      [
        'Backyard Burger',
        '340',
        '100% pure beef patties, brioche bun, lettuce, tomato, burger sauce, French fries',
        'Bestseller',
      ],
      [
        'Backyard Sliders',
        '310',
        'All-beef patty, cheese, caramelized onion, mini pan de sal, burger sauce',
      ],
      ['Quarter Pound Patties', '145', 'Add-on'],
      ['Sliced Cheese', '55', 'Add-on'],
      ['Egg', '30', 'Add-on'],
    ],
  ],
  [
    'Sandwiches',
    [
      [
        'Classic BLT Sandwich',
        '240',
        'Bacon, lettuce and tomato in soft buttery brioche, served with fries',
        'Must try',
      ],
      [
        'Clubhouse Sandwich',
        '395',
        'Chicken, bacon, lettuce, tomato and cheese in brioche, served with fries',
        'Must try',
      ],
    ],
  ],
  [
    'Kids’ Meal',
    [
      [
        'Backyard Junior Feast',
        '320',
        'Spaghetti, fried chicken, fries, rice, corn, dessert and drink',
        'Bestseller',
      ],
      [
        'Chicken and Spaghetti',
        '250',
        'Fried chicken, Filipino-style spaghetti, dessert and drink',
      ],
      [
        'Cheese Quesadillas',
        '180',
        'Soft tortilla stuffed with cheese, dessert and drink',
      ],
      ['Fried Chicken', '195', 'Fried chicken, corn, gravy, dessert and drink'],
    ],
  ],
  [
    'Pizza',
    [
      ['Salami Classico', '449', 'Salami, tomato sauce, mozzarella, and herbs.'],
      ['Four Cheese Bianca', '475', 'White pizza with four cheeses and aromatic herbs.'],
      [
        'Tartufo Speciale',
        '485',
        'White pizza with mozzarella cheese, earthy truffle, and aromatic herbs.',
      ],
      [
        'BBQ Pulled Pork',
        '485',
        'Slow-cooked pulled pork, smoky BBQ sauce, mozzarella, onions, and herbs.',
      ],
      [
        'Garlic Parmesan Shrimp',
        '475',
        'Garlic butter shrimp with Parmesan, mozzarella, and aromatic herbs.',
      ],
    ],
  ],
  [
    'Entree',
    [
      [
        'USDA Ribeye Steak',
        '825',
        '200g butter-aged ribeye, mashed potato or fries, sautéed vegetables, peppercorn gravy',
        'Bestseller',
      ],
      [
        'Gambas al Ajillo',
        '425',
        'Shrimp sautéed with peppers and onion, garlic rice or garlic bread',
        'Must try',
      ],
      [
        'Baked Salmon',
        '590',
        'Norwegian salmon, garlic parmesan herb crust, mustard cream, cilantro rice, vegetables',
        'Bestseller',
      ],
      [
        'Pork Tomahawk',
        '560',
        'Thick-cut bone-in pork chop in herbs, mashed potato or garlic rice, peppercorn gravy',
        'Must try',
      ],
      [
        'Chicken Confit',
        '435',
        'Slow-cooked chicken with crisp golden skin, garlic rice or mashed potato',
        'Must try',
      ],
      [
        'Beef Brisket',
        '440',
        '8-hour slow-cooked brisket, rice, garlic vegetable medley, coleslaw, corn, BBQ sauce',
        'Bestseller',
      ],
      [
        'Baby Squid in Olive Oil',
        '410',
        'Baby squid sautéed in garlic and olive oil, served with garlic rice',
        'Bestseller',
      ],
      [
        'Ribeye Salpicao',
        '445',
        'Imported ribeye chunks in seasoned olive oil and garlic, garlic rice or bread',
        'Bestseller',
      ],
      [
        'Baked Shrimp Thermidore',
        '450',
        'Oven-baked butterfly shrimp, cheese crust, mustard cream, cilantro rice, vegetables',
        'Bestseller',
      ],
      [
        'Beef Rendang',
        '380',
        'Slow-cooked beef in lemongrass, tamarind, kaffir lime, coconut milk, basmati rice',
        'Must try',
      ],
      [
        'Chicken Tikka Masala',
        '325',
        'Indian curry with basmati rice and butter naan',
        'Must try',
      ],
      [
        'Grilled Shrimp',
        '455',
        'Grilled shrimp, cilantro rice, sautéed vegetables, butter lemon sauce',
        'Must try',
      ],
    ],
  ],
  [
    'All Day Breakfast',
    [
      [
        'Big Breakfast',
        '1,015',
        'Lucban langgonisa, ribeye tapa, smoked bangus with eggs and garlic rice. Good to share',
      ],
      [
        'Homemade Corned Beef',
        '380',
        '7-day cured corned beef in chunks, sautéed onion and tomato, egg and garlic rice',
        'Must try',
      ],
      [
        'Eggs Benedict',
        '399',
        'Toasted French baguette topped with ham, poached eggs and creamy hollandaise',
        'Must try',
      ],
      [
        'Ribeye Tapa',
        '460',
        'USDA ribeye marinated tapa style, served with fried rice and egg',
        'Bestseller',
      ],
      [
        'Lucban Langgonisa',
        '305',
        'Original Lucban delicacy served with garlic rice, egg and side salad',
        'Bestseller',
      ],
      [
        'Bacon and Egg',
        '270',
        'Thick-cut bacon and sunny side up egg with brioche or garlic rice',
        'Must try',
      ],
      [
        'Smoked Bangus',
        '370',
        'Smoky, savory milkfish served with garlic rice and egg',
        'Must try',
      ],
      [
        'Classic Omelette',
        '310',
        'Eggs, ham, cheese, onion, mushroom, bell peppers, brioche and side salad',
      ],
      ['Pancake', '200', 'Buttermilk pancake served with butter and honey', 'Must try'],
    ],
  ],
  [
    'Filipino Entree',
    [
      [
        'Pork Pastel',
        '465',
        'Tender pork in creamy savory sauce with vegetables, golden flaky pastry crust',
        'Must try',
      ],
      [
        'Kinulob',
        '405',
        'Lucban specialty — pork slow-cooked in its own juices, garlic, vinegar, local seasoning.',
        'Must try',
      ],
      [
        'Crispy Pata in 3 Dips',
        '935',
        'Crackling pork knuckle, three dips: pata sauce, Asian vinegar, chili garlic oil',
        'Must try',
      ],
      [
        'Crispy Kare-Kare',
        '460',
        'Crispy pork belly and vegetables in kare-kare sauce, served with bagoong',
        'Must try',
      ],
      ['Beef Caldereta', '435', 'Slow-cooked beef chunks in tomato sauce'],
      [
        'Dinakdakan',
        '325',
        'Crispy pork belly in creamy, tangy dinakdakan sauce with a hint of spice',
        'Bestseller',
      ],
      ['Lechon Kawali', '350', 'Deep-fried pork belly'],
      ['Pork Sisig', '360', 'Pork in seasoning on a hot plate, topped with egg.'],
      [
        'Lumpiang Shanghai',
        '205',
        'Filipino spring rolls of ground pork and seasonings, sweet chili dip',
      ],
      ['Lucban Langgonisa Platter', '520', '1 dozen of Original Lucban delicacy'],
    ],
  ],
  [
    'From the Grill',
    [
      [
        'Baby Back Ribs',
        '399 · 755 · 1,425',
        'Quarter · half · whole. Flavors: barbecue, sweet soy, flaming hot.',
      ],
      [
        'Hickory Chicken',
        '400 · 725 · 1,340',
        'Quarter · half · whole. Flavors: barbecue, sweet soy, flaming hot.',
      ],
      [
        'Sausage Platter',
        '685',
        'Hungarian, Italian garlic and wienerli sausage, fries, coleslaw, BBQ sauce',
      ],
      [
        'Chicken Kebab',
        '300 · 430',
        '1 pc · 2 pcs. Yoghurt-spiced, java rice, corn, garlic beans, pico de gallo, spicy ranch, aioli.',
      ],
      [
        'Beef Kebab',
        '410 · 655',
        '1 pc · 2 pcs. Yoghurt-spiced, java rice, corn, garlic beans, pico de gallo, spicy ranch, aioli.',
      ],
      [
        'Shrimp Kebab',
        '400',
        '1 pc · Yoghurt-spiced, java rice, corn, garlic beans, pico de gallo, spicy ranch, aioli.',
      ],
      [
        'Salmon Skewers',
        '435',
        'Flame-grilled fresh salmon cubes glazed with savory-sweet miso',
      ],
      ['Pork BBQ Stick', '225 · 330', '1 pc · 2 pcs. Served with rice, coleslaw, corn, BBQ sauce.'],
      ['Pork Chop BBQ', '295 · 430', '1 pc · 2 pcs. Served with rice, coleslaw, corn, BBQ sauce.'],
      ['Pork Belly BBQ', '290 · 410', '1 pc · 2 pcs. Served with rice, coleslaw, corn, BBQ sauce.'],
    ],
  ],
  [
    'Good to Share',
    [
      [
        'All Meat Platter',
        '2,915',
        '½ pork ribs, ½ hickory chicken, sausage platter, beef brisket. Sides + 2 pitchers',
      ],
      [
        'Rib, Chicken & Sausage',
        '2,299',
        '½ pork ribs, ½ hickory chicken, sausage platter. Sides + 1 pitcher',
      ],
      [
        'Rib & Chicken',
        '1,660',
        '½ pork ribs, ½ hickory chicken. Sides + 1 pitcher of drinks',
      ],
      [
        'Steak & Co.',
        '2,225',
        'USDA buttered ribeye, ½ ribs, shrimp thermidor or grilled. Sides + 1 pitcher',
      ],
      [
        'Kebab Platter',
        '915',
        'Chicken, beef, shrimp kebab, java rice, tortilla, corn, pico de gallo, ranch, aioli + 1 pitcher',
      ],
      [
        'Filipino Platter',
        '1,345',
        'Crispy kare-kare, lumpiang shanghai, choice of pork sisig or dinakdakan, rice + 1 pitcher',
      ],
      [
        'Three Meat Platter',
        '1,184',
        'Pork BBQ sticks, pork chops, pork belly, corn, coleslaw, pico de gallo, java rice + 1 pitcher',
      ],
      [
        'Rib Sampler',
        '2,080',
        '½ BBQ ribs, ½ Sweet Soy ribs, ½ Flaming Hot ribs, with sides + 2 pitchers',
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
    'Classic Coffee',
    [
      ['Americano', '110 / 120'],
      ['Café Latte', '145 / 155'],
      ['Cappuccino', '145 / 155'],
      ['Flat White', '145 / 155'],
    ],
  ],
  [
    'Flavored Coffee',
    [
      ['Caramel Macchiato', '160 / 175'],
      ['Sea Salt Latte', '150 / 170'],
      ['Salted Caramel', '160 / 175'],
      ['Spanish Latte', '150 / 170'],
      ['Café Mocha', '155 / 175'],
    ],
  ],
  [
    'Signature Coffee',
    [
      ['Coco Latte', '150 / 185'],
      ['Pistachio Latte', '180 / 180'],
      ['Biscoff Latte', '180 / 175'],
      ['Cinnamon Maple Cloud', '180 / 145'],
      ['Ube Macchiato', '175 / 170'],
      ['Dirty Matcha', '180 / 170'],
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
      ['English Breakfast', '85'],
      ['Earl Grey', '85'],
      ['Chamomile', '85'],
      ['Green Tea', '85'],
    ],
  ],
  [
    'Imported Beers',
    [
      ['Heineken', '105'],
      ['Stella Artois', '135'],
      ['Corona', '125'],
      ['Strong Zero', '150'],
      ['Lemon Dou', '135'],
      ['Canada Dry Ginger Ale', '75'],
    ],
  ],
  [
    'Local Beers',
    [
      ['San Mig Pilsen', '70'],
      ['San Mig Light', '70'],
      ['San Mig Apple', '70'],
      ['Red Horse', '70'],
      ['Mule', '70'],
      ['Butter Beer', '265'],
    ],
  ],
  [
    'White Wines',
    [
      ['Carlo Rossi — Cal White', '1,200 / 360'],
      ['Gato Negro', '1,100 / 330'],
      ['Castillo Cielo', '1,280 / 384'],
      ['Santa Carolina — Pink Moscato', '1,425 / 428'],
      ['Santa Carolina — Rosé', '1,425 / 428'],
      ['Table Mountain', '1,390 / 417'],
      ['Terra Vega', '1,285 / 386'],
      ['Rothbury Estate — Chardonnay', '1,900 / 570'],
    ],
  ],
  [
    'Red Wines',
    [
      ['Carlo Rossi', '1,200 / 360'],
      ['Santa Loma — Cabernet', '1,497 / 450'],
      ['Santa Loma — Merlot', '1,497 / 450'],
      ['Fleur de Camille', '1,900 / 570'],
      ['Andrade', '1,250 / 375'],
      ['Wolf Blass — Shiraz', '1,380 / 420'],
      ['Wolf Blass — Cabernet', '1,000 / 300'],
      ['Chateau', '1,797 / 540'],
      ['Santa Carolina — Cabernet', '1,425 / 428'],
      ['Santa Carolina — Merlot', '1,425 / 428'],
      ['Azul', '1,380 / 414'],
      ['Franzia', '1,300 / 390'],
    ],
  ],
  [
    'Whisky',
    [
      ['Chivas', '2,835 / 340'],
      ['Charlie Light', '675 / 85'],
      ['Banayad Whisky', '4,950 / 594'],
      ['Harrier Whisky', '1,950 / 234'],
      ['Jim Beam', '1,650 / 198'],
      ['McKenzie', '1,200 / 145'],
      ['Red Label', '1,040 / 125'],
      ['Black Label', '1,529 / 184'],
      ['Blonde Label', '1,105 / 133'],
      ['Double Black Label', '2,489 / 299'],
      ['Kentucky', '1,485 / 179'],
      ['White Castle', '230 / 30'],
      ['Justerini & Brooks', '1,050 / 126'],
      ['Cutty Sark', '1,121 / 135'],
      ['Glen Clan', '1,020 / 122'],
      ['Evan Williams', '2,489 / 121'],
      ['Jack Daniels', '1,011 / 210'],
      ['Sexton', '1,751 / 30'],
      ['Jameson', '2,500 / 208'],
    ],
  ],
  [
    'Brandy',
    [
      ['Alhambra', '480 / 58'],
      ['Fundador', '710 / 85'],
      ['Escobar', '330 / 40'],
      ['Romulo', '720 / 86'],
      ['Torres', '419 / 50'],
      ['Alfonso', '525 / 63'],
    ],
  ],
  [
    'Vodka',
    [
      ['New York', '1,425 / 171'],
      ['Platinum 7x', '1,010 / 121'],
      ['Sky Vodka', '1,172 / 141'],
      ['Smirnoff', '873 / 105'],
      ['Antonov', '438 / 53'],
      ['Alexie', '2,400 / 288'],
      ['Toska', '396 / 48'],
    ],
  ],
  [
    'Gin',
    [
      ['Tanqueray', '1,250 / 151'],
      ['Bulldog', '2,423 / 291'],
      ['Bomba x Sapphire', '1,326 / 160'],
      ['London Gin', '1,311 / 158'],
      ['Zafiro — Premium', '524 / 63'],
      ['Zafiro — Calamansi', '959 / 115'],
      ['GSM — Premium', '561 / 75'],
      ['Botanical — Gin Zero', '1,649 / 198'],
    ],
  ],
  [
    'Rum',
    [
      ['Don Papa — 7 Years', '4,335 / 520'],
      ['Don Papa — Maskara', '2,685 / 322'],
      ['Cruzan — Aged', '599 / 72'],
      ['Tanduay — 5 Years', '653 / 78'],
    ],
  ],
  [
    'Tequila',
    [
      ['Pablo Light', '855 / 103'],
      ['Cuervo', '1,547 / 186'],
      ['Tequila Rose', '1,563 / 188'],
      ['Mojitos', '794 / 95'],
    ],
  ],
  [
    'Flavored',
    [
      ['Campari', '2,294 / 275'],
      ['Villa Massa', '1,485 / 178'],
      ['Vermouth — Extra Dry', '1,424 / 171'],
      ['Rosso', '1,424 / 171'],
    ],
  ],
  [
    'Signature Cocktails',
    [
      [
        'Banahaw Martini',
        '380',
        'House-infused Lambanog with dark aromatic herbs and a dash of organic Lagundi. Earthy and intense.',
      ],
      [
        'Lucban Vista',
        '420',
        'Lambanog fired up with siling labuyo and luyang Tagalog, brightened by local citrus. A tribute to Mt. Banahaw.',
      ],
      [
        'Backyard Express',
        '400',
        'A caipirinha with house-made berry syrup and crushed lime. Tart and jammy.',
      ],
      [
        'Night at Quezon',
        '410',
        'Spirit infused with Sun Pacific Ice Tea. Tart and warming, made for the Lucban cold.',
      ],
      [
        'Mestiza',
        '400',
        'Lychee steeped in dark local rum. Lush and velvety, a tribute to where Backyard began.',
      ],
      [
        'Dundun Hopper',
        '425',
        'A Filipino twist on the Grasshopper. Minty, creamy, and silky.',
      ],
      [
        'Aplaya',
        '385',
        'Local rum with fresh basil from Bukid Amara. Bright, floral, and botanical.',
      ],
      [
        'Kalinawan Malinao',
        '380',
        'A reimagined mojito with local rum, mint, and lime. Cool and crisp.',
      ],
      [
        'Kingfisher',
        '425',
        'Apple cider vinegar and orange bitters. Dark, dense, and complex.',
      ],
      [
        'Queen Bee',
        '350',
        'A golden, regal blend inspired by the wild strength of the mountains.',
      ],
      [
        'Lucban Fizz',
        '540',
        'Premium cognac (40% ABV) with deep notes of molten chocolate. Rich and refined.',
      ],
      [
        'Maha Blanc',
        '350',
        'Creamy coconut milk inspired by the classic maja blanca. Silky and sweet.',
      ],
      [
        'Pineapple Mischief',
        '350',
        'Inspired by the legend of Piña. Bright, tropical, and layered.',
      ],
      [
        'Golden Land',
        '400',
        'Ube liqueur honoring San Isidro Labrador and the Lucban harvest. Rustic and grounding.',
      ],
      [
        'Smoke with Joana',
        '400',
        'Bold whiskey crowned with silky foam. Inspired by the iron will behind Backyard.',
      ],
      [
        'Juju',
        '400',
        'A margarita twist inspired by the Sierra Madre. Sharp citrus with a wild botanical edge.',
      ],
      [
        'Stay With Me',
        '350',
        'Local whiskey, house-made pandan syrup, and a touch of balsamic. Balanced and unexpected.',
      ],
      [
        'All-Day Breakfast',
        '350',
        'Bourbon softened with toasted cereal. Sweet, smooth, and nostalgic.',
      ],
    ],
  ],
  [
    'Classic Cocktails',
    [
      ['Negroni', '360'],
      ['Old Fashioned', '360'],
      ['Mojito', '350'],
      ['Margarita', '350'],
      ['Basil Smash', '360'],
      ['Cosmopolitan', '330'],
      ['Gin & Tonic', '340'],
      ['Sangria', '360'],
      ['Highball', '350'],
      ['Daiquiri', '350'],
    ],
  ],
];

const COFFEE_CATEGORIES = new Set(['Classic Coffee', 'Flavored Coffee', 'Signature Coffee']);
const WINE_CATEGORIES = new Set(['White Wines', 'Red Wines']);
const SPIRIT_CATEGORIES = new Set([
  'Whisky',
  'Brandy',
  'Vodka',
  'Gin',
  'Rum',
  'Tequila',
  'Flavored',
]);

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function formatPriceDisplay(raw: string): string {
  return raw.replace(/\d[\d,]*/g, (num) => `₱${num}`);
}

function resolveOptionLabels(category: string, description: string, count: number): string[] {
  if (count === 1) return ['Regular'];
  if (COFFEE_CATEGORIES.has(category) && count === 2) return ['Hot', 'Iced'];
  if (category === 'Juices' && count === 2) return ['Glass', 'Pitcher'];
  if (WINE_CATEGORIES.has(category) && count === 2) return ['Bottle', 'Glass'];
  if (SPIRIT_CATEGORIES.has(category) && count === 2) return ['Bottle', 'Shot'];
  if (description.includes('Quarter · half')) return ['Quarter', 'Half', 'Whole'];
  if (description.includes('8 pcs · 16 pcs · 24 pcs')) return ['8 pcs', '16 pcs', '24 pcs'];
  if (description.includes('8 pcs · 16 pcs')) return ['8 pcs', '16 pcs'];
  if (description.includes('4 pcs · 8 pcs')) return ['4 pcs', '8 pcs'];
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
              : COFFEE_CATEGORIES.has(categoryName)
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
                                : categoryName === 'Starters'
                                  ? getStarterImage(name)
                                      : categoryName === 'Soup'
                                        ? getSoupImage(name)
                                        : categoryName === 'Salad'
                                          ? getSaladImage(name)
                                          : categoryName === 'Cream-Based Pasta'
                                            ? getCreamPastaImage(name)
                                            : categoryName === 'Tomato-Based Pasta'
                                              ? getTomatoPastaImage(name)
                                              : categoryName === 'Pesto Cream Pasta'
                                                ? getPestoPastaImage(name)
                                                : categoryName === 'Olive Oil Pasta'
                                                  ? getOlivePastaImage(name)
                                                : categoryName === 'Burgers'
                                                  ? getBurgerImage(name)
                                                  : categoryName === 'Sandwiches'
                                                    ? getSandwichImage(name)
                                                    : categoryName === 'Kids’ Meal'
                                                ? getKidsMealImage(name)
                                                : categoryName === 'Pizza'
                                                  ? getPizzaImage(name)
                                                  : categoryName === 'Entree'
                                                  ? getEntreeImage(name)
                                                  : categoryName === 'All Day Breakfast'
                                                    ? getBreakfastImage(name)
                                                    : categoryName === 'Filipino Entree'
                                                      ? getFilipinoEntreeImage(name)
                                                      : categoryName === 'Signature Cocktails'
                                                        ? getSignatureCocktailImage(name)
                                                        : categoryName === 'Classic Cocktails'
                                                          ? getClassicCocktailImage(name)
                                                          : categoryName === 'Imported Beers'
                                                            ? getImportedBeerImage(name)
                                                            : categoryName === 'Local Beers'
                                                              ? getLocalBeerImage(name)
                                                              : categoryName === 'White Wines'
                                                                ? getWhiteWineImage(name)
                                                                : categoryName === 'Red Wines'
                                                                  ? getRedWineImage(name)
                                                                  : categoryName === 'Whisky'
                                                                    ? getWhiskyImage(name)
                                                                    : categoryName === 'Brandy'
                                                                      ? getBrandyImage(name)
                                                                      : categoryName === 'Vodka'
                                                                        ? getVodkaImage(name)
                                                                        : categoryName === 'Gin'
                                                                          ? getGinImage(name)
                                                                          : categoryName === 'Rum'
                                                                            ? getRumImage(name)
                                                                            : categoryName === 'Tequila'
                                                                              ? getTequilaImage(name)
                                                                              : categoryName === 'Flavored'
                                                                                ? getFlavoredImage(name)
                                                                                : undefined,
      };
    }),
  };
});

export const ALL_DISHES: MenuItem[] = MENU_CATEGORIES.flatMap((c) => c.items);
