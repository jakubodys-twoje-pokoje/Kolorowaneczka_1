
import React, { useState, useRef, useEffect } from 'react';
import Layout from './components/Layout';
import { ProcessingState, ColorInfo, Region } from './types';
import { stylizeImage } from './services/geminiService';
import { quantizeColors, extractRegions } from './utils/imageProcessing';

const App: React.FC = () => {
  const [image, setImage] = useState<string | null>(null);
  const [stylizedImage, setStylizedImage] = useState<string | null>(null);
  const [status, setStatus] = useState<ProcessingState>('IDLE');
  const [colors, setColors] = useState<ColorInfo[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const outputCanvasRef = useRef<HTMLCanvasElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImage(event.target?.result as string);
        setStatus('IDLE');
        setStylizedImage(null);
        setColors([]);
        setRegions([]);
      };
      reader.readAsDataURL(file);
    }
  };

  const startProcessing = async () => {
    if (!image) return;
    
    try {
      setStatus('STYLIZING');
      // Step 1: Gemini Stylization
      const stylized = await stylizeImage(image);
      setStylizedImage(stylized);

      // Step 2: Canvas Processing
      setStatus('QUANTIZING');
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = stylized;
      
      img.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Resize canvas to manageable size while keeping aspect ratio
        const maxDim = 800;
        let w = img.width;
        let h = img.height;
        if (w > h) {
          if (w > maxDim) {
            h *= maxDim / w;
            w = maxDim;
          }
        } else {
          if (h > maxDim) {
            w *= maxDim / h;
            h = maxDim;
          }
        }
        
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);

        const { imageData, colors: extractedColors } = quantizeColors(ctx, w, h, 15);
        setColors(extractedColors);

        setStatus('EXTRACTING_REGIONS');
        const extractedRegions = extractRegions(imageData, extractedColors);
        setRegions(extractedRegions);

        // Render the final line art to the output canvas
        renderLineArt(imageData, extractedColors, extractedRegions, w, h);
        setStatus('COMPLETED');
      };
    } catch (err) {
      console.error(err);
      setError("Ups! Coś poszło nie tak podczas czarowania. Spróbuj innego zdjęcia.");
      setStatus('ERROR');
    }
  };

  const renderLineArt = (imageData: ImageData, colors: ColorInfo[], regions: Region[], w: number, h: number) => {
    const canvas = outputCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = w;
    canvas.height = h;

    // 1. Draw Edges
    const { data } = imageData;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, w, h);
    
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        const rightIdx = (y * w + (x + 1)) * 4;
        const downIdx = ((y + 1) * w + x) * 4;

        // If neighbor colors are different, draw a line
        if (
          Math.abs(data[idx] - data[rightIdx]) > 10 ||
          Math.abs(data[idx] - data[downIdx]) > 10
        ) {
          ctx.moveTo(x, y);
          ctx.lineTo(x + 1, y);
          ctx.lineTo(x, y + 1);
        }
      }
    }
    ctx.stroke();

    // 2. Draw Numbers
    ctx.font = '10px Quicksand';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#999999';

    regions.forEach(reg => {
      ctx.fillText(reg.colorId.toString(), reg.centroid.x, reg.centroid.y);
    });
  };

  return (
    <Layout>
      <div className="flex flex-col items-center gap-8">
        
        {/* Upload Section */}
        {status === 'IDLE' && (
          <div className="w-full max-w-lg bg-white p-10 rounded-3xl shadow-xl border border-[#fce4ec] flex flex-col items-center gap-6 transform hover:scale-[1.01] transition-transform">
            <div className="w-24 h-24 bg-[#fce4ec] rounded-full flex items-center justify-center text-[#d81b60]">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
               </svg>
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-[#8a5b5b]">Wybierz zdjęcie</h2>
              <p className="text-[#b39191] mt-2">To z którego chcesz stworzyć magiczną kolorowankę</p>
            </div>
            
            <label className="cursor-pointer bg-[#f8bbd0] hover:bg-[#f48fb1] text-white px-8 py-3 rounded-full font-medium shadow-md transition-all active:scale-95">
              Wybierz plik
              <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
            </label>

            {image && (
              <div className="mt-4 flex flex-col items-center gap-4">
                <img src={image} alt="Preview" className="max-h-64 rounded-2xl shadow-inner border-4 border-[#fff5f8]" />
                <button 
                  onClick={startProcessing}
                  className="bg-[#d81b60] text-white px-10 py-3 rounded-full font-bold shadow-lg hover:bg-[#ad1457] transition-colors"
                >
                  Zacznij Czarować ✨
                </button>
              </div>
            )}
          </div>
        )}

        {/* Processing Section */}
        {(status !== 'IDLE' && status !== 'COMPLETED' && status !== 'ERROR') && (
          <div className="flex flex-col items-center gap-6 py-20">
            <div className="relative">
              <div className="w-20 h-20 border-4 border-[#fce4ec] border-t-[#d81b60] rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center text-pink-400">
                ♡
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-xl font-medium text-[#8a5b5b]">
                {status === 'STYLIZING' && 'Upraszczam rysunek...'}
                {status === 'QUANTIZING' && 'Dobieram najładniejsze kolory...'}
                {status === 'EXTRACTING_REGIONS' && 'Numeruję każde pole...'}
              </h3>
              <p className="text-[#b39191] mt-1 animate-pulse italic">To zajmie tylko chwilkę...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {status === 'ERROR' && (
          <div className="bg-white p-8 rounded-3xl shadow-lg border border-red-100 text-center flex flex-col items-center gap-4">
            <span className="text-4xl">😢</span>
            <p className="text-red-400 font-medium">{error}</p>
            <button onClick={() => setStatus('IDLE')} className="text-[#d81b60] underline">Spróbuj ponownie</button>
          </div>
        )}

        {/* Results Section */}
        {status === 'COMPLETED' && (
          <div className="w-full flex flex-col gap-10 print-area">
            
            {/* Header for print */}
            <div className="hidden print:block text-center mb-6">
              <h1 className="text-3xl font-handwritten text-pink-600">Twoja Kolorowanka</h1>
            </div>

            <div className="flex flex-col lg:flex-row gap-8 items-start">
              {/* Main Coloring Template */}
              <div className="flex-1 bg-white p-4 rounded-3xl shadow-2xl border border-[#fce4ec]">
                <canvas ref={outputCanvasRef} className="w-full h-auto rounded-xl cursor-crosshair" />
                <p className="text-center text-xs text-gray-400 mt-4 no-print">Podpowiedź: Użyj opcji 'Drukuj', aby przygotować kartkę do malowania.</p>
              </div>

              {/* Sidebar: Legend & Controls */}
              <div className="w-full lg:w-72 flex flex-col gap-6 no-print">
                <div className="bg-white p-6 rounded-3xl shadow-xl border border-[#fce4ec]">
                  <h3 className="text-lg font-bold text-[#8a5b5b] mb-4 flex items-center gap-2">
                    <span className="w-6 h-6 bg-[#f8bbd0] rounded-full flex items-center justify-center text-white text-xs">i</span>
                    Legenda Kolorów
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {colors.map(c => (
                      <div key={c.id} className="flex items-center gap-2 p-2 rounded-xl hover:bg-[#fff5f8] transition-colors">
                        <div 
                          className="w-8 h-8 rounded-lg shadow-sm border border-gray-100 flex items-center justify-center text-xs font-bold text-white" 
                          style={{ backgroundColor: c.hex, textShadow: '0 1px 2px rgba(0,0,0,0.2)' }}
                        >
                          {c.id}
                        </div>
                        <span className="text-xs text-[#b39191] font-medium">{c.hex.toUpperCase()}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <button 
                    onClick={() => window.print()} 
                    className="w-full bg-[#d81b60] text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-[#ad1457] flex items-center justify-center gap-2"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z" clipRule="evenodd" />
                    </svg>
                    Drukuj Projekt
                  </button>
                  <button 
                    onClick={() => setStatus('IDLE')} 
                    className="w-full bg-white text-[#d81b60] border-2 border-[#f8bbd0] py-4 rounded-2xl font-bold hover:bg-[#fff5f8] transition-colors"
                  >
                    Stwórz Nową
                  </button>
                </div>
              </div>
            </div>

            {/* Print Only Legend (At bottom of page) */}
            <div className="hidden print:block mt-12 border-t pt-8">
              <h3 className="text-xl font-bold mb-6 text-center">Paleta Kolorów</h3>
              <div className="grid grid-cols-5 gap-4">
                {colors.map(c => (
                  <div key={c.id} className="flex flex-col items-center gap-1">
                    <div className="w-12 h-12 rounded-full border border-gray-200" style={{ backgroundColor: c.hex }} />
                    <span className="font-bold text-lg">{c.id}</span>
                    <span className="text-[10px] text-gray-400">{c.hex}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* Hidden internal canvas for processing */}
        <canvas ref={canvasRef} className="hidden" />
      </div>
    </Layout>
  );
};

export default App;
