import { City, EncerramentoData } from '../types';
import { INITIAL_CITIES } from '../data/initialCities';

const CITIES_STORAGE_KEY = 'opera_custom_cities_v1';
const HISTORY_STORAGE_KEY = 'opera_history_v1';

// City storage management
export function loadAllCities(): City[] {
  try {
    const customCitiesJson = localStorage.getItem(CITIES_STORAGE_KEY);
    if (!customCitiesJson) return INITIAL_CITIES;
    const customCities: City[] = JSON.parse(customCitiesJson);
    
    // Merge initial and custom without duplicates
    const cityMap = new Map<string, City>();
    INITIAL_CITIES.forEach((c) => cityMap.set(c.id, c));
    customCities.forEach((c) => cityMap.set(c.id, c));
    
    return Array.from(cityMap.values());
  } catch (error) {
    console.error('Error loading custom cities:', error);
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
    const customOnly = updated.filter((c) => c.isCustom);
    localStorage.setItem(CITIES_STORAGE_KEY, JSON.stringify(customOnly));
  } catch (error) {
    console.error('Error saving new city:', error);
  }

  return newCity;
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
