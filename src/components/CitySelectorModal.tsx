import React, { useState, useMemo } from 'react';
import { City } from '../types';
import { BRAZILIAN_STATES } from '../data/initialCities';
import { Search, Plus, Check, X, MapPin } from 'lucide-react';

interface CitySelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  cities: City[];
  selectedCityId: string;
  onSelectCity: (city: City) => void;
  onAddNewCity: (cidade: string, estado: string) => City;
}

export const CitySelectorModal: React.FC<CitySelectorModalProps> = ({
  isOpen,
  onClose,
  cities,
  selectedCityId,
  onSelectCity,
  onAddNewCity,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newCityName, setNewCityName] = useState('');
  const [newStateUf, setNewStateUf] = useState('PR');
  const [errorMsg, setErrorMsg] = useState('');

  const filteredCities = useMemo(() => {
    if (!searchTerm.trim()) return cities;
    const term = searchTerm.toLowerCase();
    return cities.filter(
      (c) =>
        c.cidade.toLowerCase().includes(term) ||
        c.estado.toLowerCase().includes(term) ||
        c.nomeCompleto.toLowerCase().includes(term)
    );
  }, [cities, searchTerm]);

  if (!isOpen) return null;

  const handleCreateCity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCityName.trim()) {
      setErrorMsg('Informe o nome da cidade.');
      return;
    }
    if (!newStateUf) {
      setErrorMsg('Selecione o estado.');
      return;
    }

    const created = onAddNewCity(newCityName.trim(), newStateUf);
    onSelectCity(created);
    setIsAddingNew(false);
    setNewCityName('');
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      id="city-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
      onClick={onClose}
    >
      <div
        id="city-modal-content"
        className="relative w-full max-w-lg bg-[#111116] border-2 border-[#d4af37]/40 rounded-3xl p-6 shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#d4af37] to-[#8a6117] flex items-center justify-center shadow-lg">
              <MapPin className="w-5 h-5 text-black" />
            </div>
            <div>
              <h3 className="font-montserrat font-bold text-lg text-white">Selecionar Cidade da Turma</h3>
              <p className="text-xs text-zinc-400">Escolha a cidade ou cadastre uma nova</p>
            </div>
          </div>
          <button
            id="close-city-modal-btn"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isAddingNew ? (
          <div className="mt-4 space-y-4">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                id="search-city-input"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar cidade ou estado (ex: Curitiba, PR)..."
                className="w-full bg-[#181820] border border-zinc-700 focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-zinc-500 outline-none transition-all"
                autoFocus
              />
            </div>

            {/* Add New City Action Button */}
            <button
              id="open-add-city-btn"
              onClick={() => setIsAddingNew(true)}
              className="w-full py-3 px-4 rounded-xl border border-dashed border-[#d4af37]/60 hover:border-[#d4af37] bg-[#1a1812] hover:bg-[#252014] text-[#f5d47a] text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" />
              + Cadastrar nova cidade
            </button>

            {/* City List */}
            <div className="max-h-[300px] overflow-y-auto space-y-1.5 pr-1">
              {filteredCities.length > 0 ? (
                filteredCities.map((city) => {
                  const isSelected = city.id === selectedCityId;
                  return (
                    <button
                      key={city.id}
                      id={`city-option-${city.id}`}
                      onClick={() => {
                        onSelectCity(city);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between p-3.5 rounded-xl text-left transition-all ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#2a2212] to-[#1e190e] border border-[#d4af37] text-white shadow-md'
                          : 'bg-[#16161d] hover:bg-[#1f1f2a] border border-transparent text-zinc-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <MapPin className={`w-4 h-4 ${isSelected ? 'text-[#d4af37]' : 'text-zinc-500'}`} />
                        <div>
                          <span className="font-montserrat font-bold text-sm tracking-wide block">
                            {city.nomeCompleto}
                          </span>
                          {city.isCustom && (
                            <span className="text-[10px] text-[#d4af37] font-medium">Cadastrada por você</span>
                          )}
                        </div>
                      </div>
                      {isSelected && <Check className="w-5 h-5 text-[#d4af37]" />}
                    </button>
                  );
                })
              ) : (
                <div className="text-center py-8 text-zinc-500 text-sm">
                  Nenhuma cidade encontrada para &quot;{searchTerm}&quot;.
                  <button
                    onClick={() => {
                      setNewCityName(searchTerm);
                      setIsAddingNew(true);
                    }}
                    className="block mx-auto mt-2 text-[#d4af37] font-bold hover:underline"
                  >
                    Clique aqui para cadastrar &quot;{searchTerm.toUpperCase()}&quot;
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Add New City Form */
          <form onSubmit={handleCreateCity} className="mt-4 space-y-4">
            <div className="bg-[#181822] p-4 rounded-2xl border border-zinc-800 space-y-4">
              <h4 className="font-montserrat font-bold text-sm text-[#f5d47a] uppercase tracking-wider">
                Cadastrar Nova Cidade
              </h4>

              {errorMsg && (
                <div className="p-3 bg-red-950/60 border border-red-500/50 rounded-xl text-xs text-red-300">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Nome da Cidade
                </label>
                <input
                  id="new-city-name-input"
                  type="text"
                  value={newCityName}
                  onChange={(e) => setNewCityName(e.target.value)}
                  placeholder="Ex: Araucária, Curitiba, Videira..."
                  className="w-full bg-[#111118] border border-zinc-700 focus:border-[#d4af37] rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Estado (UF)
                </label>
                <select
                  id="new-city-state-select"
                  value={newStateUf}
                  onChange={(e) => setNewStateUf(e.target.value)}
                  className="w-full bg-[#111118] border border-zinc-700 focus:border-[#d4af37] rounded-xl px-4 py-3 text-sm text-white outline-none cursor-pointer"
                >
                  {BRAZILIAN_STATES.map((st) => (
                    <option key={st.uf} value={st.uf} className="bg-[#111118] text-white">
                      {st.uf} — {st.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3 bg-[#0d0d12] rounded-xl border border-zinc-800 text-xs text-zinc-400">
                Será salvo como: <strong className="text-[#f5d47a]">{newCityName.trim().toUpperCase() || 'CIDADE'} - {newStateUf}</strong>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                id="cancel-add-city-btn"
                onClick={() => setIsAddingNew(false)}
                className="flex-1 py-3 px-4 rounded-xl border border-zinc-700 hover:bg-zinc-800 text-zinc-300 font-semibold text-sm transition-all"
              >
                Voltar
              </button>
              <button
                type="submit"
                id="submit-add-city-btn"
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b38728] hover:from-[#e5c068] hover:to-[#c49839] text-black font-extrabold text-sm tracking-wide shadow-lg shadow-[#d4af37]/20 transition-all"
              >
                Salvar Cidade
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
