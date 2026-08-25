import React, { useState } from 'react';
import { generateSamplePhoto, createSampleVideoBlob } from '../data/sampleMedia';
import { FlaskConical, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';

interface SampleMediaTesterProps {
  onApplyTest: (testData: {
    rawDate?: string;
    cidadeNome?: string;
    mediaType?: 'image' | 'video';
    mediaUrl?: string;
  }) => void;
}

export const SampleMediaTester: React.FC<SampleMediaTesterProps> = ({ onApplyTest }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTest, setActiveTest] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const runTest = async (testNumber: number) => {
    setActiveTest(testNumber);
    setIsLoading(true);

    try {
      switch (testNumber) {
        case 1: // Foto horizontal
          onApplyTest({
            mediaType: 'image',
            mediaUrl: generateSamplePhoto('horizontal', 'Foto Horizontal 16:9'),
          });
          break;
        case 2: // Foto vertical
          onApplyTest({
            mediaType: 'image',
            mediaUrl: generateSamplePhoto('vertical', 'Foto Vertical 9:16'),
          });
          break;
        case 3: // Foto quadrada
          onApplyTest({
            mediaType: 'image',
            mediaUrl: generateSamplePhoto('square', 'Foto Quadrada 1:1'),
          });
          break;
        case 4: // Vídeo horizontal
          const hVideo = await createSampleVideoBlob('horizontal');
          onApplyTest({
            mediaType: 'video',
            mediaUrl: hVideo,
          });
          break;
        case 5: // Vídeo vertical
          const vVideo = await createSampleVideoBlob('vertical');
          onApplyTest({
            mediaType: 'video',
            mediaUrl: vVideo,
          });
          break;
        case 6: // Cidade curta
          onApplyTest({
            cidadeNome: 'ITAJAÍ - SC',
          });
          break;
        case 7: // Cidade longa
          onApplyTest({
            cidadeNome: 'SÃO JOSÉ DOS PINHAIS - PR',
          });
          break;
        case 8: // Data 01/01
          onApplyTest({
            rawDate: '2026-01-01',
          });
          break;
        case 9: // Data 31/12
          onApplyTest({
            rawDate: '2026-12-31',
          });
          break;
      }
    } catch (e) {
      console.error('Error running test:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const tests = [
    { id: 1, label: 'Teste 1: Foto horizontal', desc: 'Preenchimento 100% sem barras' },
    { id: 2, label: 'Teste 2: Foto vertical', desc: 'Crop centralizado proporcional' },
    { id: 3, label: 'Teste 3: Foto quadrada', desc: 'Enquadramento 1:1 automático' },
    { id: 4, label: 'Teste 4: Vídeo horizontal', desc: 'Vídeo dinâmico 16:9' },
    { id: 5, label: 'Teste 5: Vídeo vertical', desc: 'Vídeo dinâmico 9:16' },
    { id: 6, label: 'Teste 6: Cidade curta (ITAJAÍ - SC)', desc: 'Texto destacado e centralizado' },
    { id: 7, label: 'Teste 7: Cidade longa (SÃO JOSÉ DOS PINHAIS - PR)', desc: 'Auto-ajuste sem ultrapassar retângulo' },
    { id: 8, label: 'Teste 8: Data 01/01', desc: 'Encaixe no badge superior' },
    { id: 9, label: 'Teste 9: Data 31/12', desc: 'Encaixe no badge superior' },
  ];

  return (
    <div className="w-full bg-[#121218] border border-[#d4af37]/30 rounded-2xl p-4 shadow-lg">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-left text-zinc-300 hover:text-white transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#252014] border border-[#d4af37]/50 flex items-center justify-center text-[#f5d47a]">
            <FlaskConical className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-montserrat font-bold text-xs text-[#f5d47a] uppercase tracking-wider">
              Painel de Testes Rápidos (9 Testes Obrigatórios)
            </h4>
            <p className="text-[11px] text-zinc-400">Verifique os 9 cenários de teste com 1 clique</p>
          </div>
        </div>
        <div className="text-zinc-400">
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {isOpen && (
        <div className="mt-4 pt-3 border-t border-zinc-800/80 space-y-2 animate-fadeIn">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {tests.map((t) => {
              const isActive = activeTest === t.id;
              return (
                <button
                  key={t.id}
                  id={`run-test-${t.id}`}
                  disabled={isLoading}
                  onClick={() => runTest(t.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between text-xs ${
                    isActive
                      ? 'bg-[#292212] border-[#d4af37] text-white shadow-md'
                      : 'bg-[#181820] hover:bg-[#20202c] border-zinc-800 text-zinc-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-bold font-montserrat truncate">{t.label}</span>
                    {isActive && <CheckCircle2 className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />}
                  </div>
                  <span className="text-[10px] text-zinc-400 truncate">{t.desc}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
