import { City, EncerramentoData } from '../types';
import { INITIAL_CITIES } from '../data/initialCities';

const CITIES_STORAGE_KEY_V2 = 'opera_all_cities_v2';
const CITIES_STORAGE_KEY_V1 = 'opera_custom_cities_v1';
const HISTORY_STORAGE_KEY = 'opera_history_v1';

// City storage management
export function loadAllCities(): City[] {
  try {
    const savedCitiesJson = localStorage.getItem(CITIES_STORAGE_KEY_V2);
    if (savedCitiesJson) {
      const parsed = JSON.parse(savedCitiesJson);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
    
    // Check old v1 custom cities key to migrate if present
    const oldCustomJson = localStorage.getItem(CITIES_STORAGE_KEY_V1);
    if (oldCustomJson) {
      const customCities: City[] = JSON.parse(oldCustomJson);
      const cityMap = new Map<string, City>();
      INITIAL_CITIES.forEach((c) => cityMap.set(c.id, c));
      customCities.forEach((c) => cityMap.set(c.id, c));
      const merged = Array.from(cityMap.values());
      localStorage.setItem(CITIES_STORAGE_KEY_V2, JSON.stringify(merged));
      return merged;
    }

    localStorage.setItem(CITIES_STORAGE_KEY_V2, JSON.stringify(INITIAL_CITIES));
    return INITIAL_CITIES;
  } catch (error) {
    console.error('Error loading cities:', error);
    return INITIAL_CITIES;
  }
}

export function saveNewCity(cidade: string, estado: string): City {
  const cleanCidade = cidade.trim().toUpperCase();
  const cleanEstado = estado.trim().toUpperCase();
  const nomeCompleto = `${cleanCidade} - ${cleanEstado}`;
  
  const id = `${cleanCidade.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${cleanEstado.toLowerCase()}`;
  
  const newCity: City = {
    id,
    cidade: cleanCidade,
    estado: cleanEstado,
    nomeCompleto,
    dataCadastro: new Date().toISOString(),
    isCustom: true,
  };

  try {
    const existing = loadAllCities();
    const updated = [newCity, ...existing.filter((c) => c.id !== id)];
    localStorage.setItem(CITIES_STORAGE_KEY_V2, JSON.stringify(updated));
  } catch (error) {
    console.error('Error saving new city:', error);
  }

  return newCity;
}

export function deleteCity(cityId: string): City[] {
  try {
    const existing = loadAllCities();
    const updated = existing.filter((c) => c.id !== cityId);
    localStorage.setItem(CITIES_STORAGE_KEY_V2, JSON.stringify(updated));
    return updated;
  } catch (error) {
    console.error('Error deleting city:', error);
    return [];
  }
}

// History storage management
export function loadHistory(): EncerramentoData[] {
  try {
    const historyJson = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!historyJson) return [];
    return JSON.parse(historyJson);
  } catch (error) {
    console.error('Error loading history:', error);
    return [];
  }
}

export function saveToHistory(item: EncerramentoData): void {
  try {
    const history = loadHistory();
    // Exclude oversized blob urls if necessary, keep lightweight preview url
    const cleanItem = {
      ...item,
      mediaFile: undefined, // remove file object before json serialization
    };
    const updated = [cleanItem, ...history.filter((h) => h.id !== item.id)].slice(0, 30);
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('Error saving to history:', error);
  }
}

export function deleteHistoryItem(id: string): EncerramentoData[] {
  try {
    const history = loadHistory();
    const updated = history.filter((h) => h.id !== id);
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (error) {
    console.error('Error deleting from history:', error);
    return [];
  }
}
