// Grupos de necesidad: compartidos entre el servidor (análisis) y el navegador (mapa).

export interface Grupo {
  key: string;
  label: string;
  /** Distancia caminable máxima recomendada (m) para considerar el servicio "accesible". */
  maxM: number | null;
  /** ¿Es un servicio esencial para la reconstrucción de un barrio? */
  esencial: boolean;
  cats: string[];
}

export const GRUPOS: Grupo[] = [
  {
    key: "salud",
    label: "Salud",
    maxM: 800,
    esencial: true,
    cats: ["hospital", "health_care", "dental_clinic", "pharmacy_and_drug_store", "diagnostics_imaging_or_lab_service", "vision_or_eye_care_clinic", "specialized_health_care", "outpatient_care_facility", "behavioral_or_mental_health_clinic", "physical_medicine_and_rehabilitation", "medical_service", "emergency_or_urgent_care_facility", "surgery", "specialized_medical_facility", "reproductive_perinatal_and_womens_care", "emergency_department"],
  },
  {
    key: "educacion",
    label: "Educación",
    maxM: 600,
    esencial: true,
    cats: ["place_of_learning", "education", "specialty_school", "college_university", "preschool", "educational_service", "library", "elementary_school", "middle_school", "high_school", "tutoring_service", "campus_building", "research_institute"],
  },
  {
    key: "abastecimiento",
    label: "Abastecimiento (alimentos)",
    maxM: 400,
    esencial: true,
    cats: ["food_and_beverage_store", "superstore", "convenience_store", "farmers_market", "warehouse_club_store", "discount_store", "wholesaler"],
  },
  {
    key: "recreacion",
    label: "Parques y deporte",
    maxM: 400,
    esencial: true,
    cats: ["park", "gym", "sport_or_fitness_facility", "stadium_arena", "sports_and_recreation", "swimming_pool", "sport_field", "sport_or_recreation_club", "skating_rink", "fitness_studio", "golf_course", "playground"],
  },
  {
    key: "comunitario",
    label: "Comunitario e institucional",
    maxM: 1000,
    esencial: true,
    cats: ["social_or_community_service", "government_office", "community_and_government", "family_service", "civic_organization", "police_station", "fire_station", "community_center", "youth_organization", "senior_living_facility", "government_department", "public_utility"],
  },
  {
    key: "financiero",
    label: "Bancos y pagos",
    maxM: 800,
    esencial: false,
    cats: ["financial_service", "bank_or_credit_union"],
  },
  {
    key: "comida",
    label: "Restaurantes, cafés y bares",
    maxM: null,
    esencial: false,
    cats: ["restaurant", "bar", "casual_eatery", "fast_food_restaurant", "coffee_shop", "cafe", "food_service", "smoothie_juice_bar", "food_and_drink", "dance_club", "lounge"],
  },
  {
    key: "comercio",
    label: "Comercio",
    maxM: null,
    esencial: false,
    cats: ["fashion_and_apparel_store", "hardware_home_and_garden_store", "shopping", "electronics_store", "flowers_and_gifts_store", "personal_care_and_beauty_store", "sporting_goods_store", "arts_crafts_and_hobby_store", "vehicle_parts_store", "specialty_store", "shopping_mall", "books_music_and_video_store", "animal_and_pet_store", "office_supply_store", "toys_and_games_store", "second_hand_store", "department_store"],
  },
  {
    key: "servicios",
    label: "Servicios profesionales y personales",
    maxM: null,
    esencial: false,
    cats: ["personal_or_beauty_service", "professional_service", "real_estate_service", "wellness_service", "home_service", "event_or_party_service", "animal_or_pet_service", "technical_service", "corporate_or_business_office", "legal_service", "attorney_or_law_firm", "travel_service", "printing_service", "design_service", "media_service", "rental_service", "laundry_service"],
  },
  {
    key: "religioso",
    label: "Culto",
    maxM: null,
    esencial: false,
    cats: ["christian_place_of_worship", "religious_organization"],
  },
  {
    key: "movilidad",
    label: "Automotriz y transporte",
    maxM: null,
    esencial: false,
    cats: ["automotive_service", "vehicle_dealer", "vehicle_service", "gas_station", "auto_dealer", "public_transit_facility_or_service", "taxi_or_ride_share_service", "train_station"],
  },
];

const catToGroup = new Map<string, string>();
for (const g of GRUPOS) for (const c of g.cats) catToGroup.set(c, g.key);
export const grupoDe = (cat: string) => catToGroup.get(cat) ?? "otros";

/** Color por grupo para el mapa (esenciales en tonos saturados). */
export const COLOR_GRUPO: Record<string, string> = {
  salud: "#dc2626",
  educacion: "#2563eb",
  abastecimiento: "#16a34a",
  recreacion: "#65a30d",
  comunitario: "#7c3aed",
  financiero: "#0891b2",
  comida: "#ea580c",
  comercio: "#d97706",
  servicios: "#64748b",
  religioso: "#a16207",
  movilidad: "#475569",
  otros: "#94a3b8",
};
