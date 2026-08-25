import React, { useState, useMemo } from 'react';
import { City } from '../types';
import { BRAZILIAN_STATES } from '../data/initialCities';
import { Search, Plus, Check, X, MapPin, Trash2, AlertTriangle, ArrowLeft } from 'lucide-react';

interface CitySelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  cities: City[];
  selectedCity?: City | null;
  selectedCityId?: string;
  onSelectCity: (city: City) => void;
  onAddNewCity: (cidade: string, estado: string) => City;
  onDeleteCity?: (cityId: string) => void;
}

export const CitySelectorModal: React.FC<CitySelectorModalProps> = ({
  isOpen,
  onClose,
  cities,
  selectedCity,
  selectedCityId,
  onSelectCity,
  onAddNewCity,
  onDeleteCity,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newCityName, setNewCityName] = useState('');
  const [newStateUf, setNewStateUf] = useState('PR');
  const [errorMsg, setErrorMsg] = useState('');
  const [cityToDelete, setCityToDelete] = useState<City | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const activeSelectedId = selectedCity?.id || selectedCityId;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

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
    showToast(`Cidade ${created.nomeCompleto} adicionada com sucesso!`);
    onClose();
  };

  const handleConfirmDelete = (city: City, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (onDeleteCity) {
      onDeleteCity(city.id);
      showToast(`Cidade "${city.nomeCompleto}" excluída.`);
    }
    setCityToDelete(null);
  };

  return (
    <div
      id="city-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="city-modal-content"
        className="relative w-full max-w-lg bg-[#111116] border-2 border-[#d4af37]/50 rounded-3xl p-5 sm:p-6 shadow-[0_0_60px_rgba(0,0,0,0.9)] overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toast Alert */}
        {toastMsg && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-amber-400 to-yellow-300 text-black px-4 py-1.5 rounded-full font-bold text-xs shadow-xl flex items-center gap-1.5 animate-bounce">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#d4af37] to-[#8a6117] flex items-center justify-center shadow-lg shadow-amber-500/20">
              <MapPin className="w-5 h-5 text-black stroke-[2.5]" />
            </div>
            <div>
              <h3 className="font-montserrat font-bold text-base sm:text-lg text-white">
                {isAddingNew ? 'Cadastrar e Gerenciar Cidades' : 'Selecionar Cidade da Turma'}
              </h3>
              <p className="text-xs text-zinc-400">
                {isAddingNew
                  ? 'Adicione uma nova cidade ou exclua cidades existentes'
                  : 'Escolha a cidade da formação ou adicione/exclua'}
              </p>
            </div>
          </div>
          <button
            id="close-city-modal-btn"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Delete Confirmation Overlay Modal */}
        {cityToDelete && (
          <div className="my-4 p-4 rounded-2xl bg-red-950/80 border-2 border-red-500/60 space-y-3 animate-fadeIn">
            <div className="flex items-center gap-2.5 text-red-300 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
              <span>Deseja realmente excluir esta cidade?</span>
            </div>
            <p className="text-xs text-zinc-300 font-semibold bg-black/40 p-2.5 rounded-xl border border-red-500/30">
              📍 {cityToDelete.nomeCompleto}
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCityToDelete(null)}
                className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                id="confirm-delete-city-btn"
                onClick={() => handleConfirmDelete(cityToDelete)}
                className="px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shadow-lg shadow-red-900/40"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Sim, Excluir</span>
              </button>
            </div>
          </div>
        )}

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
              className="w-full py-3 px-4 rounded-xl border border-dashed border-[#d4af37]/60 hover:border-[#d4af37] bg-[#1a1812] hover:bg-[#252014] text-[#f5d47a] text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Cadastrar nova cidade</span>
            </button>

            {/* City List with Selection and Delete action */}
            <div className="max-h-[300px] overflow-y-auto space-y-1.5 pr-1">
              {filteredCities.length > 0 ? (
                filteredCities.map((city) => {
                  const isSelected = city.id === activeSelectedId;
                  return (
                    <div
                      key={city.id}
                      id={`city-row-${city.id}`}
                      className={`w-full flex items-center justify-between p-2.5 sm:p-3 rounded-xl transition-all group ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#2a2212] to-[#1e190e] border border-[#d4af37] text-white shadow-md'
                          : 'bg-[#16161d] hover:bg-[#1f1f2a] border border-transparent text-zinc-200'
                      }`}
                    >
                      {/* Selection Area */}
                      <button
                        type="button"
                        id={`city-option-${city.id}`}
                        onClick={() => {
                          onSelectCity(city);
                          onClose();
                        }}
                        className="flex-1 flex items-center gap-2.5 text-left cursor-pointer overflow-hidden mr-2"
                      >
                        <MapPin
                          className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#d4af37]' : 'text-zinc-500 group-hover:text-amber-400'}`}
                        />
                        <div className="truncate">
                          <span className="font-montserrat font-bold text-sm tracking-wide block truncate">
                            {city.nomeCompleto}
                          </span>
                          {city.isCustom && (
                            <span className="text-[10px] text-[#d4af37] font-medium block">
                              Personalizada
                            </span>
                          )}
                        </div>
                      </button>

                      {/* Right Action Icons: Checked indicator and Delete Trash button */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isSelected && (
                          <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center mr-1">
                            <Check className="w-4 h-4 text-[#d4af37] stroke-[3]" />
                          </div>
                        )}

                        {/* Delete City Button */}
                        <button
                          type="button"
                          id={`delete-city-${city.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setCityToDelete(city);
                          }}
                          title={`Excluir cidade ${city.nomeCompleto}`}
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-950/60 border border-transparent hover:border-red-500/40 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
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
                    className="block mx-auto mt-2 text-[#d4af37] font-bold hover:underline cursor-pointer"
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
              <div className="flex items-center justify-between">
                <h4 className="font-montserrat font-bold text-sm text-[#f5d47a] uppercase tracking-wider">
                  Cadastrar Nova Cidade
                </h4>
                <button
                  type="button"
                  onClick={() => setIsAddingNew(false)}
                  className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar à lista</span>
                </button>
              </div>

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
                Será salvo como:{' '}
                <strong className="text-[#f5d47a]">
                  {newCityName.trim().toUpperCase() || 'CIDADE'} - {newStateUf}
                </strong>
              </div>
            </div>

            {/* Quick delete section inside add mode */}
            {cities.length > 0 && (
              <div className="p-3 bg-zinc-900/60 rounded-2xl border border-zinc-800/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-zinc-400 uppercase tracking-wider">
                    Excluir cidades existentes ({cities.length}):
                  </span>
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                  {cities.slice(0, 15).map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-zinc-950/80 border border-zinc-800 text-xs text-zinc-300"
                    >
                      <span className="truncate mr-2 font-medium">{c.nomeCompleto}</span>
                      <button
                        type="button"
                        onClick={() => setCityToDelete(c)}
                        title={`Excluir ${c.nomeCompleto}`}
                        className="p-1 rounded text-zinc-500 hover:text-red-400 hover:bg-red-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                id="cancel-add-city-btn"
                onClick={() => setIsAddingNew(false)}
                className="flex-1 py-3 px-4 rounded-xl border border-zinc-700 hover:bg-zinc-800 text-zinc-300 font-semibold text-sm transition-all cursor-pointer"
              >
                Voltar
              </button>
              <button
                type="submit"
                id="submit-add-city-btn"
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b38728] hover:from-[#e5c068] hover:to-[#c49839] text-black font-extrabold text-sm tracking-wide shadow-lg shadow-[#d4af37]/20 transition-all cursor-pointer"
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
