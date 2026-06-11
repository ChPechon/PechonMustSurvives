import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Volume2, 
  VolumeX, 
  AlertTriangle, 
  RotateCcw, 
  X, 
  Sparkles, 
  Check, 
  BookOpen, 
  HelpCircle,
  Skull,
  Plus,
  Play,
  History,
  Home,
  Flame,
  ArrowRight
} from 'lucide-react';
import { PACKS_DATABASE } from './data/packs';
import { SITUATIONS_DATABASE } from './data/situations';
import { ITEMS_DATABASE } from './data/items';
import { 
  playClickSound, 
  playCardDrawSound, 
  playAlertSound, 
  playTrashSound, 
  playFanfareSound,
  setMute,
  getMuteStatus
} from './utils/soundEffects';

export default function App() {
  const [selectedPacks, setSelectedPacks] = useState(['core']);
  const [gameStage, setGameStage] = useState('LOBBY'); // LOBBY, PLAYING, ITEM_REVEALED, HISTORY
  const [isMuted, setIsMuted] = useState(false);
  const [showRules, setShowRules] = useState(false);

  // Decks
  const [situationsDeck, setSituationsDeck] = useState([]);
  const [itemsDeck, setItemsDeck] = useState([]);

  // Active items
  const [currentSituation, setCurrentSituation] = useState(null);
  const [currentItemsList, setCurrentItemsList] = useState([]);
  const [currentItem, setCurrentItem] = useState(null);
  
  // History log for this session
  const [sessionHistory, setSessionHistory] = useState([]);

  // Shuffle Helper
  const shuffleArray = (array) => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  // Toggle Mute
  const toggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    setMute(nextMute);
    if (!nextMute) {
      setTimeout(() => playClickSound(), 50);
    }
  };

  // Start the Game
  const startGame = () => {
    if (selectedPacks.length === 0) {
      playTrashSound();
      alert("กรุณาเลือกอย่างน้อย 1 แพ็คเพื่อช่วย Pechon!");
      return;
    }

    playClickSound();

    // Compile Situations and Items from selected packs
    let compiledSituations = [];
    let compiledItems = [];

    selectedPacks.forEach(packId => {
      if (SITUATIONS_DATABASE[packId]) {
        SITUATIONS_DATABASE[packId].forEach(text => {
          compiledSituations.push({ text, packId });
        });
      }
      if (ITEMS_DATABASE[packId]) {
        ITEMS_DATABASE[packId].forEach(text => {
          compiledItems.push({ text, packId });
        });
      }
    });

    const shuffledSits = shuffleArray(compiledSituations);
    const shuffledItems = shuffleArray(compiledItems);

    setSituationsDeck(shuffledSits.slice(1));
    setItemsDeck(shuffledItems);
    setCurrentSituation(shuffledSits[0]);
    setCurrentItemsList([]);
    setCurrentItem(null);
    setSessionHistory([]);
    setGameStage('PLAYING');

    // Small delay to trigger warning buzzer
    setTimeout(() => {
      playAlertSound();
    }, 150);
  };

  // Draw Emergency Item
  const drawItem = () => {
    let nextItem;
    let newDeck = [...itemsDeck];

    if (newDeck.length === 0) {
      // Repopulate and shuffle if items run out
      let compiledItems = [];
      selectedPacks.forEach(packId => {
        if (ITEMS_DATABASE[packId]) {
          ITEMS_DATABASE[packId].forEach(text => {
            compiledItems.push({ text, packId });
          });
        }
      });
      const reshuffled = shuffleArray(compiledItems);
      nextItem = reshuffled[0];
      setItemsDeck(reshuffled.slice(1));
    } else {
      nextItem = newDeck[0];
      setItemsDeck(newDeck.slice(1));
    }

    setCurrentItem(nextItem);
    setCurrentItemsList(prev => [...prev, nextItem]);
    setGameStage('ITEM_REVEALED');
    playCardDrawSound();
  };

  // Skip / Change Situation
  const skipSituation = () => {
    playTrashSound();
    let nextSit;
    let newDeck = [...situationsDeck];

    if (newDeck.length === 0) {
      // Repopulate and shuffle
      let compiledSituations = [];
      selectedPacks.forEach(packId => {
        if (SITUATIONS_DATABASE[packId]) {
          SITUATIONS_DATABASE[packId].forEach(text => {
            compiledSituations.push({ text, packId });
          });
        }
      });
      const filtered = compiledSituations.filter(s => s.text !== currentSituation?.text);
      const reshuffled = shuffleArray(filtered.length > 0 ? filtered : compiledSituations);
      nextSit = reshuffled[0];
      setSituationsDeck(reshuffled.slice(1));
    } else {
      nextSit = newDeck[0];
      setSituationsDeck(newDeck.slice(1));
    }

    setCurrentSituation(nextSit);
    setCurrentItem(null);
    setCurrentItemsList([]);
    setGameStage('PLAYING');
    
    setTimeout(() => {
      playAlertSound();
    }, 150);
  };

  // Next Round
  const nextRound = () => {
    playClickSound();
    
    // Save current round to session history before resetting
    if (currentSituation) {
      setSessionHistory(prev => [
        ...prev,
        {
          situation: currentSituation,
          items: [...currentItemsList]
        }
      ]);
    }

    let nextSit;
    let newDeck = [...situationsDeck];

    if (newDeck.length === 0) {
      let compiledSituations = [];
      selectedPacks.forEach(packId => {
        if (SITUATIONS_DATABASE[packId]) {
          SITUATIONS_DATABASE[packId].forEach(text => {
            compiledSituations.push({ text, packId });
          });
        }
      });
      const filtered = compiledSituations.filter(s => s.text !== currentSituation?.text);
      const reshuffled = shuffleArray(filtered.length > 0 ? filtered : compiledSituations);
      nextSit = reshuffled[0];
      setSituationsDeck(reshuffled.slice(1));
    } else {
      nextSit = newDeck[0];
      setSituationsDeck(newDeck.slice(1));
    }

    setCurrentSituation(nextSit);
    setCurrentItem(null);
    setCurrentItemsList([]);
    setGameStage('PLAYING');

    setTimeout(() => {
      playAlertSound();
    }, 150);
  };

  // Finish Game & Go to Session History
  const finishGame = () => {
    // Add final round to history if items were drawn
    let updatedHistory = [...sessionHistory];
    if (currentSituation && currentItemsList.length > 0) {
      updatedHistory.push({
        situation: currentSituation,
        items: [...currentItemsList]
      });
      setSessionHistory(updatedHistory);
    }

    setGameStage('HISTORY');
    playFanfareSound();
  };

  // Back to Lobby (Clear History)
  const resetToLobby = () => {
    playClickSound();
    setGameStage('LOBBY');
    setCurrentSituation(null);
    setCurrentItem(null);
    setCurrentItemsList([]);
    setSessionHistory([]);
  };

  // Toggle selected pack
  const togglePack = (packId) => {
    playClickSound();
    if (selectedPacks.includes(packId)) {
      if (selectedPacks.length > 1) {
        setSelectedPacks(prev => prev.filter(id => id !== packId));
      } else {
        alert("ต้องเลือกอย่างน้อย 1 แพ็คในการเล่น!");
      }
    } else {
      setSelectedPacks(prev => [...prev, packId]);
    }
  };

  // Get Styling values for active pack theme
  const getActiveTheme = () => {
    if (!currentSituation) return {
      glow: 'glow-purple',
      border: 'border-purple-500/50',
      text: 'text-purple-400',
      gradient: 'from-purple-900/30 to-indigo-950/40',
      bgSpot: 'bg-purple-600/10'
    };
    const pack = PACKS_DATABASE.find(p => p.id === currentSituation.packId);
    if (!pack) return {};
    
    let glow = 'glow-purple';
    let border = 'border-purple-500/50';
    let text = 'text-purple-400';
    let gradient = 'from-purple-900/20 to-indigo-950/30';
    let bgSpot = 'bg-purple-600/10';

    if (pack.id === 'drinking') {
      glow = 'glow-amber';
      border = 'border-amber-500/50';
      text = 'text-amber-400';
      gradient = 'from-amber-900/20 to-orange-950/30';
      bgSpot = 'bg-amber-600/10';
    } else if (pack.id === 'survival') {
      glow = 'glow-red';
      border = 'border-red-500/50';
      text = 'text-red-400';
      gradient = 'from-red-950/20 to-zinc-900/30';
      bgSpot = 'bg-red-600/10';
    }

    return { glow, border, text, gradient, bgSpot };
  };

  const activeTheme = getActiveTheme();

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-start antialiased relative overflow-hidden font-sans">
      
      {/* Decorative ambient lights */}
      <div className={`absolute -top-40 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full filter blur-[120px] transition-all duration-700 pointer-events-none ${
        gameStage === 'LOBBY' ? 'bg-purple-600/20' : 
        gameStage === 'HISTORY' ? 'bg-emerald-600/20' : activeTheme.bgSpot
      }`} />
      
      {/* Sound and Header Bar */}
      <header className="w-full max-w-md px-4 pt-4 pb-2 flex justify-between items-center z-10">
        <div className="flex items-center gap-2" onClick={resetToLobby}>
          <span className="text-2xl cursor-pointer">🃏</span>
          <span className="font-extrabold text-lg tracking-wider bg-gradient-to-r from-purple-400 via-pink-400 to-amber-300 bg-clip-text text-transparent cursor-pointer">
            PECHON ต้องรอด
          </span>
        </div>
        <div className="flex gap-2">
          <button 
            id="btn-toggle-mute"
            onClick={toggleMute}
            className="p-2.5 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
            title={isMuted ? "เปิดเสียง" : "ปิดเสียง"}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          {gameStage === 'LOBBY' && (
            <button 
              id="btn-toggle-rules"
              onClick={() => { playClickSound(); setShowRules(prev => !prev); }}
              className="p-2.5 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
              title="วิธีเล่น"
            >
              <BookOpen className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Container */}
      <main className="w-full max-w-md flex-1 flex flex-col justify-between px-4 pb-8 z-10 relative">
        <AnimatePresence mode="wait">
          
          {/* 1. LOBBY SCREEN */}
          {gameStage === 'LOBBY' && (
            <motion.div
              key="lobby"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="flex-1 flex flex-col justify-between mt-2"
            >
              <div className="flex-1 flex flex-col justify-center gap-6">
                
                {/* Mascot Illustration */}
                <div className="flex flex-col items-center text-center py-2 relative">
                  <motion.div 
                    animate={{ rotate: [-3, 3, -3], y: [-5, 5, -5] }}
                    transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                    className="text-7xl mb-4 select-none filter drop-shadow-[0_10px_15px_rgba(168,85,247,0.3)] cursor-pointer"
                    onClick={() => {
                      playAlertSound();
                    }}
                  >
                    🙀
                  </motion.div>
                  <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-b from-white to-zinc-300 bg-clip-text text-transparent">
                    Pechon ต้องรอด!
                  </h1>
                  <p className="text-xs text-zinc-400 mt-2 max-w-[280px]">
                    ช่วย Pechon หาทางเอาตัวรอดจากสถานการณ์สุดวิบัติด้วยไอเทมสุดกาว
                  </p>
                </div>

                {/* Rules Dropdown Box */}
                {showRules && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-purple-950/20 border border-purple-500/30 rounded-2xl p-4 text-sm text-purple-200 overflow-hidden"
                  >
                    <h3 className="font-bold flex items-center gap-1.5 mb-2 text-purple-300">
                      <Sparkles className="w-4 h-4 text-purple-400 animate-pulse" /> กติกาการเล่น (Pass & Play)
                    </h3>
                    <ul className="space-y-1.5 text-zinc-300 list-decimal pl-4">
                      <li>สุ่มสถานการณ์วิกฤตที่เกิดกับ Pechon</li>
                      <li>กดสุ่มการ์ดไอเทมเพื่อใช้แก้ไข</li>
                      <li>ให้ผู้เล่น **"แถ"** อธิบายวิธีช่วย Pechon ด้วยไอเทมนั้น</li>
                      <li>คนอื่นๆ ในกลุ่มร่วมโหวตว่า รอด หรือ ดับอนาถ!</li>
                    </ul>
                  </motion.div>
                )}

                {/* Pack Selection */}
                <div className="space-y-3">
                  <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block px-1">
                    เลือก Expansion Packs
                  </span>

                  <div className="space-y-3">
                    {PACKS_DATABASE.map(pack => {
                      const isSelected = selectedPacks.includes(pack.id);
                      return (
                        <motion.div
                          id={`btn-pack-toggle-${pack.id}`}
                          key={pack.id}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => togglePack(pack.id)}
                          className={`relative flex items-center justify-between p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                            isSelected 
                              ? `border-white ${pack.glowClass} bg-gradient-to-r ${pack.gradient}` 
                              : 'border-zinc-800 bg-zinc-900/60 hover:bg-zinc-900 hover:border-zinc-700'
                          }`}
                        >
                          <div className="flex items-center gap-3.5 pr-8">
                            <span className="text-3xl">{pack.emoji}</span>
                            <div className="text-left">
                              <h3 className="font-bold text-base">{pack.title}</h3>
                              <p className={`text-xs mt-0.5 ${isSelected ? 'text-white/80' : 'text-zinc-500'}`}>
                                {pack.description}
                              </p>
                            </div>
                          </div>
                          
                          {/* Custom Checkbox */}
                          <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all shrink-0 ${
                            isSelected 
                              ? 'bg-white text-zinc-950 border-white' 
                              : 'border-zinc-700 bg-zinc-950/50'
                          }`}>
                            {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* Start Button */}
              <div className="pt-6">
                <motion.button
                  id="btn-start-game"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={startGame}
                  className="w-full py-4.5 rounded-2xl bg-gradient-to-r from-purple-500 via-pink-500 to-amber-500 text-white font-extrabold text-lg shadow-xl shadow-purple-500/10 hover:shadow-purple-500/20 active:translate-y-[1px] tracking-wide flex items-center justify-center gap-2"
                >
                  <Play className="w-5 h-5 fill-current" /> เริ่มช่วย Pechon เลย! 🚀
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* 2. GAMEPLAY SCREEN */}
          {gameStage === 'PLAYING' && (
            <motion.div
              key="gameplay"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex-1 flex flex-col justify-between mt-4"
            >
              
              {/* Crisis Header */}
              <div className="flex justify-between items-center px-1 mb-2">
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-500 animate-pulse" /> Pechon กำลังเจอวิกฤต!
                </span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400">
                  {PACKS_DATABASE.find(p => p.id === currentSituation?.packId)?.emoji}{' '}
                  {PACKS_DATABASE.find(p => p.id === currentSituation?.packId)?.title}
                </span>
              </div>

              {/* Situation Card */}
              <div className="flex-1 flex flex-col items-center justify-center py-6">
                <motion.div
                  initial={{ rotate: 1, scale: 0.97 }}
                  animate={{ 
                    rotate: [1, -1, 1],
                    x: [-3, 3, -3, 0] 
                  }}
                  transition={{ 
                    rotate: { repeat: Infinity, duration: 5, ease: "easeInOut" },
                    x: { duration: 0.4 } 
                  }}
                  className={`w-full aspect-[4/3] max-h-[280px] p-6 rounded-3xl border-2 bg-gradient-to-b ${activeTheme.gradient} ${activeTheme.border} ${activeTheme.glow} flex flex-col justify-between items-center text-center relative overflow-hidden`}
                >
                  {/* Glowing core light inside card */}
                  <div className="absolute inset-0 bg-white/5 opacity-40 pointer-events-none" />
                  
                  <div className="text-5xl my-2 select-none">🚨</div>
                  
                  <div className="flex-1 flex items-center justify-center max-w-[280px]">
                    <p className="text-xl font-bold leading-relaxed text-white drop-shadow-md">
                      "{currentSituation?.text}"
                    </p>
                  </div>

                  <div className="w-full text-[10px] text-zinc-400/70 select-none uppercase tracking-widest">
                    Pechon Must Survive
                  </div>
                </motion.div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <motion.button
                  id="btn-draw-item"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={drawItem}
                  className="w-full py-4.5 rounded-2xl bg-white text-zinc-950 font-extrabold text-lg shadow-xl hover:bg-zinc-100 flex items-center justify-center gap-2"
                >
                  🎲 สุ่มไอเทมแก้สถานการณ์
                </motion.button>

                <div className="grid grid-cols-2 gap-3">
                  <motion.button
                    id="btn-skip-situation"
                    whileTap={{ scale: 0.98 }}
                    onClick={skipSituation}
                    className="py-3 rounded-2xl bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white font-medium text-sm transition-colors flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" /> เปลี่ยนสถานการณ์
                  </motion.button>

                  <motion.button
                    id="btn-end-game-playing"
                    whileTap={{ scale: 0.98 }}
                    onClick={finishGame}
                    className="py-3 rounded-2xl bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 text-red-400 hover:text-red-300 font-medium text-sm transition-colors flex items-center justify-center gap-1.5"
                  >
                    <X className="w-4 h-4" /> จบเกม / ดูสรุป
                  </motion.button>
                </div>
              </div>

            </motion.div>
          )}

          {/* 3. ITEM REVEALED SCREEN */}
          {gameStage === 'ITEM_REVEALED' && (
            <motion.div
              key="item-revealed"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="flex-1 flex flex-col justify-between mt-4"
            >
              {/* Situation Reference Header */}
              <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-3.5 text-center flex flex-col gap-1 items-center">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-1">
                  วิกฤตของ Pechon คือ:
                </span>
                <p className="text-sm font-semibold text-zinc-300 line-clamp-2 italic">
                  "{currentSituation?.text}"
                </p>
              </div>

              {/* Main Item card with flip animation */}
              <div className="flex-1 flex flex-col items-center justify-center py-5">
                <div className="perspective-1000 w-full max-w-[280px] aspect-[3/4]">
                  <motion.div
                    initial={{ rotateY: 180, scale: 0.9 }}
                    animate={{ rotateY: 0, scale: 1 }}
                    transition={{ type: "spring", stiffness: 120, damping: 12 }}
                    className="w-full h-full rounded-3xl border-2 border-zinc-700 bg-gradient-to-b from-zinc-800 to-zinc-900 shadow-2xl p-6 flex flex-col justify-between items-center text-center preserve-3d"
                  >
                    {/* Card Top Details */}
                    <div className="w-full flex justify-between items-center text-[10px] text-zinc-400 uppercase tracking-wider select-none">
                      <span>🎒 ไอเทมช่วยชีวิต</span>
                      <span className="font-bold text-yellow-500">ITEM #{currentItemsList.length}</span>
                    </div>

                    {/* Card Emoji & Name */}
                    <div className="flex-1 flex flex-col items-center justify-center gap-4">
                      <motion.span 
                        animate={{ scale: [1, 1.15, 1] }}
                        transition={{ delay: 0.25, duration: 0.5 }}
                        className="text-6xl drop-shadow-md select-none"
                      >
                        {currentItem?.packId === 'drinking' ? '🍺' : currentItem?.packId === 'survival' ? '🛠️' : '📦'}
                      </motion.span>
                      <h2 className="text-2xl font-extrabold tracking-tight text-white px-2">
                        {currentItem?.text}
                      </h2>
                    </div>

                    {/* Card Bottom Brand */}
                    <div className="w-full flex justify-center items-center gap-1 text-[10px] text-zinc-500 uppercase tracking-widest select-none">
                      <Sparkles className="w-3 h-3 text-yellow-500 animate-spin" /> PECHON ต้องรอด
                    </div>
                  </motion.div>
                </div>

                {/* Counter of total items drawn in this round */}
                {currentItemsList.length > 1 && (
                  <div className="mt-4 flex items-center justify-center gap-1.5 flex-wrap">
                    <span className="text-xs text-zinc-500">ของที่คุณได้รับก่อนหน้านี้:</span>
                    {currentItemsList.slice(0, -1).map((item, idx) => (
                      <span 
                        key={idx} 
                        className="text-xs bg-zinc-900 border border-zinc-800 text-zinc-400 py-1 px-2.5 rounded-lg font-medium"
                      >
                        {item.text}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <motion.button
                    id="btn-draw-more-items"
                    whileTap={{ scale: 0.98 }}
                    onClick={drawItem}
                    className="py-4.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border-2 border-zinc-800 text-white font-extrabold text-base transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-5 h-5 text-zinc-400" /> สุ่มไอเทมเพิ่ม
                  </motion.button>

                  <motion.button
                    id="btn-next-round"
                    whileTap={{ scale: 0.98 }}
                    onClick={nextRound}
                    className="py-4.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-extrabold text-base shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-1.5"
                  >
                    สถานการณ์ถัดไป <ArrowRight className="w-4 h-4 stroke-[3]" />
                  </motion.button>
                </div>

                <motion.button
                  id="btn-end-game-revealed"
                  whileTap={{ scale: 0.98 }}
                  onClick={finishGame}
                  className="w-full py-3 rounded-2xl bg-zinc-950 hover:bg-zinc-900 border border-zinc-800/80 text-red-400 hover:text-red-300 font-medium text-sm transition-colors flex items-center justify-center gap-1.5"
                >
                  <X className="w-4 h-4" /> จบเกมและดูสรุปประวัติ
                </motion.button>
              </div>

            </motion.div>
          )}

          {/* 4. SESSION HISTORY SCREEN */}
          {gameStage === 'HISTORY' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex-1 flex flex-col justify-between mt-2"
            >
              <div className="flex-1 flex flex-col">
                
                {/* Title */}
                <div className="text-center py-3">
                  <span className="text-4xl select-none">📊</span>
                  <h2 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent mt-2">
                    ประวัติการรอดของ Pechon
                  </h2>
                  <p className="text-xs text-zinc-500 mt-1">
                    นี่คือรายการวิกฤตที่ Pechon เผชิญและไอเทมกาวๆ ที่ช่วยเอาตัวรอดในตานี้
                  </p>
                </div>

                {/* Timeline content container */}
                <div className="flex-1 overflow-y-auto max-h-[380px] pr-1 mt-4 space-y-4">
                  {sessionHistory.length === 0 ? (
                    <div className="flex flex-col items-center justify-center text-center py-12 px-4 border-2 border-dashed border-zinc-800 rounded-3xl bg-zinc-900/20">
                      <Skull className="w-12 h-12 text-zinc-700 mb-3 animate-bounce" />
                      <h4 className="font-bold text-zinc-400 text-sm">ยังไม่มีบันทึกประวัติการเอาตัวรอด</h4>
                      <p className="text-xs text-zinc-600 mt-1 max-w-[200px]">
                        เริ่มช่วย Pechon จากวิกฤตแรกแล้วสุ่มไอเทมเพื่อบันทึกประวัติได้เลย!
                      </p>
                    </div>
                  ) : (
                    <div className="relative border-l-2 border-zinc-800 ml-4 pl-6 space-y-6 py-2">
                      {sessionHistory.map((round, index) => {
                        const pack = PACKS_DATABASE.find(p => p.id === round.situation.packId);
                        
                        return (
                          <motion.div
                            key={index}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="relative"
                          >
                            {/* Timeline Point */}
                            <span className="absolute -left-[31px] top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 ring-4 ring-zinc-950 text-[8px] font-bold text-zinc-950">
                              ✓
                            </span>

                            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 space-y-3 hover:border-zinc-700 transition-colors">
                              {/* Round header info */}
                              <div className="flex items-center justify-between text-[10px] text-zinc-500">
                                <span className="font-bold text-zinc-400">รอบที่ {index + 1}</span>
                                <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800">
                                  {pack?.emoji} {pack?.title}
                                </span>
                              </div>

                              {/* Situation */}
                              <p className="font-bold text-sm text-zinc-200 leading-relaxed">
                                "{round.situation.text}"
                              </p>

                              {/* Items used */}
                              <div className="pt-2 border-t border-zinc-800/80">
                                <span className="text-[10px] text-zinc-500 block mb-1.5">ไอเทมที่ใช้ช่วยชีวิต:</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {round.items.map((item, itemIdx) => (
                                    <span 
                                      key={itemIdx} 
                                      className="text-xs bg-emerald-950/30 border border-emerald-500/20 text-emerald-400 py-1 px-2.5 rounded-lg flex items-center gap-1"
                                    >
                                      <span>🎒</span> {item.text}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>

              {/* Lobby Reset Button */}
              <div className="pt-6">
                <motion.button
                  id="btn-home-reset"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={resetToLobby}
                  className="w-full py-4.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-extrabold text-lg shadow-xl shadow-emerald-500/10 tracking-wide flex items-center justify-center gap-2"
                >
                  <Home className="w-5 h-5" /> กลับหน้าแรก (เริ่มตาใหม่) 🔄
                </motion.button>
              </div>

            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Footer copyright */}
      <footer className="w-full text-center py-3 text-[10px] text-zinc-700 select-none z-10">
        © 2026 Pechon Must Survive Party Game. No Rights Reserved.
      </footer>
    </div>
  );
}
