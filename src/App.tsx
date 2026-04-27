import React, { useState, useRef, useEffect } from 'react';
import { 
  Trophy, Clock, Users, Receipt, Plus, Trash2, ChevronRight, ChevronLeft,
  Share2, Image as ImageIcon, Calculator, Minus, ClipboardPaste, X, Upload,
  Sparkles, Loader2, Copy, CheckCircle2, MessageSquare, LogOut
} from 'lucide-react';

// โลโก้แบรนด์
const AppLogo = ({ className = "w-8 h-8" }) => (
  <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" rx="22" fill="#ffffff" stroke="#e5e7eb" strokeWidth="2" className="shadow-sm"/>
    <path d="M50 20 A 30 30 0 1 0 80 50 L 60 50 A 10 10 0 1 1 50 40 L 50 20 Z" fill="#10B981"/>
    <rect x="55" y="40" width="25" height="20" rx="6" fill="#FBBF24"/>
    <circle cx="67.5" cy="50" r="3" fill="white"/>
  </svg>
);

// Helper สำหรับ API
const fetchWithRetry = async (url, options, maxRetries = 5) => {
  let delay = 1000;
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, options);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (e) {
      if (i === maxRetries - 1) throw e;
      await new Promise(resolve => setTimeout(resolve, delay));
      delay *= 2;
    }
  }
};

export default function App() 
{
  // ==========================================
  // 🟢 LINE LIFF Integration
  // ==========================================
  const [lineProfile, setLineProfile] = useState(null);
  const [liffInitialized, setLiffInitialized] = useState(false);

  // 📍📍📍 ให้คุณแพทนำ LIFF ID จากหน้าเว็บ LINE Developers มาใส่ตรงนี้ครับ 📍📍📍
  const YOUR_LIFF_ID = "2009684206-pNRGpPvw"; 

  useEffect(() => {
    // โหลด LIFF SDK แบบไดนามิกเพื่อให้ทำงานในทุกโปรแกรมจำลองได้
    const script = document.createElement("script");
    script.src = "https://static.line-scdn.net/liff/edge/2/sdk.js";
    script.async = true;
    script.onload = async () => {
      try {
        await window.liff.init({ liffId: YOUR_LIFF_ID });
        setLiffInitialized(true);
        if (window.liff.isLoggedIn()) {
          const profile = await window.liff.getProfile();
          setLineProfile(profile);
          showToast(`ยินดีต้อนรับคุณ ${profile.displayName}`);
        }
      } catch (err) {
        console.error('LIFF init failed', err);
        // ไม่ต้องบังคับแจ้งเตือนถ้าเล่นบนเว็บปกติที่ไม่มี LIFF ID
      }
    };
    document.body.appendChild(script);
  }, []);

  const handleLiffLogin = () => {
    if (window.liff && !window.liff.isLoggedIn()) {
      window.liff.login();
    }
  };

  // ==========================================
  // App States
  // ==========================================
  const [step, setStep] = useState(1);
  const [sport, setSport] = useState('เทนนิส');
  const [hours, setHours] = useState([
    { id: 1, label: '18.00-20.00', rate: 200, courts: 2 }
  ]);
  const [equipmentCost, setEquipmentCost] = useState(0);
  const [calculationMode, setCalculationMode] = useState('hourly');
  const [players, setPlayers] = useState([]);
  const [newPlayerName, setNewPlayerName] = useState('');
  
  // Modals & Extras
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [pasteError, setPasteError] = useState('');
  
  const [qrImage, setQrImage] = useState(null);
  const fileInputRef = useRef(null);
  const [generatedMsg, setGeneratedMsg] = useState('');
  const [isGeneratingMsg, setIsGeneratingMsg] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // --- Handlers: Step 1 ---
  const addHour = () => {
    const newId = hours.length > 0 ? Math.max(...hours.map(h => h.id)) + 1 : 1;
    setHours([...hours, { id: newId, label: `ช.ม. ${newId}`, rate: 200, courts: 1 }]);
    setPlayers(players.map(p => ({ ...p, activeHours: [...p.activeHours, newId] })));
  };

  const removeHour = (id) => {
    if (hours.length === 1) return;
    setHours(hours.filter(h => h.id !== id));
    setPlayers(players.map(p => ({ ...p, activeHours: p.activeHours.filter(hId => hId !== id) })));
  };

  const updateHourField = (id, field, value) => {
    setHours(hours.map(h => h.id === id ? { ...h, [field]: value } : h));
  };

  const updateCourts = (id, change) => {
    setHours(hours.map(h => {
      if (h.id === id) return { ...h, courts: Math.max(1, h.courts + change) };
      return h;
    }));
  };

  // --- Handlers: Step 2 ---
  const addPlayer = () => {
    if (!newPlayerName.trim()) return;
    const newId = players.length > 0 ? Math.max(...players.map(p => p.id)) + 1 : 1;
    setPlayers([...players, { id: newId, name: newPlayerName.trim(), activeHours: hours.map(h => h.id), shareEquipment: true }]);
    setNewPlayerName('');
  };

  const handlePasteImport = () => {
    setPasteError('');
    if (!pastedText.trim()) return;
    const lines = pastedText.split('\n');
    const regex = /^\s*\d+[\.\)]\s*(.+)$/;
    const newPlayers = [];
    let currentId = players.length > 0 ? Math.max(...players.map(p => p.id)) + 1 : 1;
    
    lines.forEach(line => {
      const match = line.match(regex);
      if (match) newPlayers.push({ id: currentId++, name: match[1].trim(), activeHours: hours.map(h => h.id), shareEquipment: true });
    });
    
    if (newPlayers.length > 0) {
      setPlayers([...players, ...newPlayers]);
      setShowPasteModal(false);
      setPastedText('');
      showToast(`นำเข้าสำเร็จ ${newPlayers.length} รายชื่อ`);
    } else {
      setPasteError("ไม่พบรายชื่อในรูปแบบ '1. ชื่อ' ลองใช้ปุ่ม AI แทนครับ");
    }
  };

  // 🚀 GEMINI API: Smart Extractor
  const handleAIExtract = async () => {
    if (!pastedText.trim()) {
      setPasteError("กรุณาวางข้อความก่อนครับ");
      return;
    }
    setPasteError('');
    setIsExtracting(true);
    
    try {
      const apiKey = ""; // API Key จาก Environment ของ Canvas
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
      const prompt = `ดึงเฉพาะรายชื่อคนออกจากข้อความแชทภาษาไทย ส่งกลับเป็น JSON Array ของ String เท่านั้น ห้ามมีข้อความอื่นปน ข้อความแชท: "${pastedText}"`;

      const payload = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.1 }
      };

      const data = await fetchWithRetry(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      const extractedNames = JSON.parse(text || "[]");

      if (extractedNames && extractedNames.length > 0) {
        let currentId = players.length > 0 ? Math.max(...players.map(p => p.id)) + 1 : 1;
        const newPlayers = extractedNames.map(name => ({ 
          id: currentId++, name: name.trim(), activeHours: hours.map(h => h.id), shareEquipment: true 
        }));
        
        setPlayers([...players, ...newPlayers]);
        setShowPasteModal(false);
        setPastedText('');
        showToast(`✨ ดึงรายชื่อสำเร็จ ${newPlayers.length} คน!`);
      } else {
        setPasteError("AI ไม่พบรายชื่อคนในข้อความนี้ครับ");
      }
    } catch (error) {
      console.error(error);
      setPasteError("เกิดข้อผิดพลาดในการเชื่อมต่อ AI ครับ");
    } finally {
      setIsExtracting(false);
    }
  };

  const removePlayer = (id) => setPlayers(players.filter(p => p.id !== id));
  
  const togglePlayerHour = (playerId, hourId) => {
    setPlayers(players.map(p => {
      if (p.id === playerId) {
        const hasHour = p.activeHours.includes(hourId);
        return { ...p, activeHours: hasHour ? p.activeHours.filter(id => id !== hourId) : [...p.activeHours, hourId] };
      }
      return p;
    }));
  };
  
  const togglePlayerEquipment = (playerId) => {
    setPlayers(players.map(p => p.id === playerId ? { ...p, shareEquipment: !p.shareEquipment } : p));
  };

  // --- Handlers: Step 3 ---
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setQrImage(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const calculateTotals = () => {
    const equipmentSharersCount = players.filter(p => p.shareEquipment).length;
    const equipmentPerPerson = equipmentSharersCount > 0 ? equipmentCost / equipmentSharersCount : 0;
    const totalCourtFee = hours.reduce((sum, h) => sum + (h.rate * h.courts), 0);
    const equalCourtFeePerPerson = players.length > 0 ? totalCourtFee / players.length : 0;
    const hourCounts = hours.reduce((acc, hour) => {
      acc[hour.id] = players.filter(p => p.activeHours.includes(hour.id)).length;
      return acc;
    }, {});
    
    const totals = players.map(player => {
      let courtFee = 0;
      if (calculationMode === 'equal') {
        courtFee = equalCourtFeePerPerson;
      } else {
        player.activeHours.forEach(hourId => {
          const hour = hours.find(h => h.id === hourId);
          if (hour && hourCounts[hourId] > 0) courtFee += (hour.rate * hour.courts) / hourCounts[hourId];
        });
      }
      const equipFee = player.shareEquipment ? equipmentPerPerson : 0;
      return { ...player, courtFee, equipFee, total: courtFee + equipFee };
    });
    
    const grandTotal = totals.reduce((sum, p) => sum + p.total, 0);
    return { totals, grandTotal, totalCourtFee };
  };

  const { totals, grandTotal } = calculateTotals();

  // 🚀 GEMINI API: Generate Message
  const handleAIGenerateMessage = async () => {
    setIsGeneratingMsg(true);
    try {
      const apiKey = ""; 
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
      const summaryData = totals.map(p => `- ${p.name}: ${Math.ceil(p.total)} บ.`).join('\n');
      const prompt = `ช่วยเขียนข้อความสำหรับส่งเข้ากลุ่ม LINE ทวงเงินค่าตี ${sport} ยอดรวมทั้งหมด: ${Math.ceil(grandTotal)} บาท\nรายชื่อที่ต้องโอน:\n${summaryData}\nข้อกำหนด: สนุกสนาน เป็นกันเอง ชวนโอนผ่าน QR Code ใช้ Emoji น่ารัก ไม่ต้องทางการ`;

      const payload = { contents: [{ parts: [{ text: prompt }] }] };
      const data = await fetchWithRetry(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        setGeneratedMsg(text);
        showToast("✨ สร้างข้อความทวงเงินสำเร็จ!");
      }
    } catch (error) {
      console.error(error);
      showToast("เกิดข้อผิดพลาดในการสร้างข้อความจาก AI", "error");
    } finally {
      setIsGeneratingMsg(false);
    }
  };

  const copyToClipboard = () => {
    if (!generatedMsg) return;
    try {
      const textArea = document.createElement("textarea");
      textArea.value = generatedMsg;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      showToast("คัดลอกข้อความแล้ว!");
    } catch (err) {
      showToast("ไม่สามารถคัดลอกได้อัตโนมัติ", "error");
    }
  };

  const closeLiffApp = () => {
    if (window.liff && window.liff.isInClient()) {
      window.liff.closeWindow();
    } else {
      showToast("ฟีเจอร์นี้ใช้ได้เฉพาะเมื่อเปิดผ่านแอพ LINE ครับ");
    }
  };

  const sports = ['แบดมินตัน', 'เทนนิส', 'ปิงปอง', 'พิคเคิลบอล', 'ฟุตบอล'];

  return (
    <div className="min-h-screen bg-gray-50 flex justify-center font-sans text-slate-800">
      <div className="w-full max-w-md bg-white shadow-xl flex flex-col relative overflow-hidden h-screen sm:h-[850px] sm:my-8 sm:rounded-[2.5rem] sm:border-8 border-gray-800">
        
        {/* Toast */}
        {toast && (
          <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-4">
            <div className={`px-4 py-3 rounded-full shadow-lg flex items-center gap-2 font-medium text-sm ${toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-gray-800 text-emerald-400'}`}>
              {toast.type === 'error' ? <X size={16} /> : <CheckCircle2 size={16} />}
              {toast.message}
            </div>
          </div>
        )}

        {/* HEADER */}
        <div className="bg-emerald-600 text-white p-4 pb-6 rounded-b-3xl shadow-md z-10 shrink-0">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold flex items-center gap-2">
              <AppLogo className="w-8 h-8 shadow-sm rounded-lg" />
              GuanShare
            </h1>
            
            {/* ส่วนแสดง Profile LINE ของผู้ใช้ */}
            {lineProfile ? (
              <div className="flex items-center gap-2 bg-emerald-700/50 px-2 py-1.5 rounded-full border border-emerald-500/50">
                <img src={lineProfile.pictureUrl} alt="Profile" className="w-6 h-6 rounded-full border border-emerald-300" />
                <span className="text-xs font-medium truncate max-w-[80px]">{lineProfile.displayName}</span>
              </div>
            ) : liffInitialized ? (
              <button onClick={handleLiffLogin} className="text-xs bg-emerald-700 px-3 py-1.5 rounded-full font-medium hover:bg-emerald-800">
                เข้าสู่ระบบ LINE
              </button>
            ) : <div className="w-8"></div>}
          </div>

          <div className="flex justify-between items-center px-4 relative">
            <div className="absolute top-1/2 left-8 right-8 h-0.5 bg-emerald-400 -z-10"></div>
            {[1, 2, 3].map(i => (
              <div key={i} className="flex flex-col items-center bg-emerald-600 px-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-colors duration-300 ${step >= i ? 'bg-white text-emerald-600 shadow-md scale-110' : 'bg-emerald-500 text-emerald-200'}`}>
                  {i}
                </div>
                <span className={`text-xs mt-1 transition-colors duration-300 ${step >= i ? 'text-white font-medium' : 'text-emerald-200'}`}>
                  {i === 1 ? 'ค่าสนาม' : i === 2 ? 'เช็คชื่อ' : 'สรุปยอด'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* CONTENT */}
        <div className="flex-1 overflow-y-auto p-4 pb-28 relative">
          
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
              <section>
                <label className="text-sm font-semibold text-gray-500 mb-2 block">เลือกกีฬา</label>
                <div className="flex flex-wrap gap-1.5">
                  {sports.map(s => (
                    <button key={s} onClick={() => setSport(s)} className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${sport === s ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-500 shadow-sm' : 'bg-gray-100 text-gray-600 border-2 border-transparent hover:bg-gray-200'}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </section>

              <section className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm">
                <div className="flex justify-between items-center mb-3">
                  <label className="font-semibold text-gray-800 flex items-center gap-2"><Clock size={18} className="text-emerald-500"/> ค่าสนาม (ต่อชั่วโมง)</label>
                </div>
                <div className="space-y-4">
                  {hours.map((hour) => (
                    <div key={hour.id} className="bg-gray-50 border border-gray-200 rounded-xl p-3 relative shadow-sm">
                      {hours.length > 1 && <button onClick={() => removeHour(hour.id)} className="absolute -top-2 -right-2 bg-red-100 text-red-500 rounded-full p-1.5 shadow-sm hover:bg-red-200"><Trash2 size={14} /></button>}
                      <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-200 gap-2">
                        <input type="text" value={hour.label} onChange={(e) => updateHourField(hour.id, 'label', e.target.value)} className="font-bold text-gray-700 bg-transparent border-b border-dashed border-gray-300 focus:border-emerald-500 focus:outline-none w-28 text-sm" placeholder="ชื่อชั่วโมง..." />
                        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg p-1 shadow-sm shrink-0">
                          <button onClick={() => updateCourts(hour.id, -1)} className="p-1 text-gray-500 hover:text-emerald-600 rounded bg-gray-50"><Minus size={14}/></button>
                          <span className="text-sm font-bold text-gray-700 min-w-[50px] text-center">{hour.courts} คอร์ท</span>
                          <button onClick={() => updateCourts(hour.id, 1)} className="p-1 text-gray-500 hover:text-emerald-600 rounded bg-gray-50"><Plus size={14}/></button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-500">ราคาต่อ 1 คอร์ท</span>
                        <div className="flex items-center gap-2 focus-within:ring-2 focus-within:ring-emerald-400 rounded px-1">
                          <input type="number" value={hour.rate} onChange={(e) => updateHourField(hour.id, 'rate', Number(e.target.value))} className="w-20 text-right bg-white border border-gray-300 rounded-lg p-1.5 text-emerald-700 font-bold focus:outline-none focus:border-emerald-500 shadow-sm" />
                          <span className="text-sm text-gray-600 font-medium">บาท</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  <button onClick={addHour} className="w-full py-2.5 border-2 border-dashed border-emerald-300 text-emerald-600 rounded-xl text-sm font-bold hover:bg-emerald-50 transition flex items-center justify-center gap-2"><Plus size={18} /> เพิ่มช่วงเวลา</button>
                </div>
              </section>

              <section className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm">
                <label className="font-semibold text-gray-800 flex items-center gap-2 mb-3"><Trophy size={18} className="text-emerald-500"/> ค่าอุปกรณ์รวม (ถ้ามี)</label>
                <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200 focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-500 shadow-inner">
                  <span className="text-gray-500 text-sm font-medium">ลูกแบด/เทนนิส</span>
                  <input type="number" value={equipmentCost} onChange={(e) => setEquipmentCost(Number(e.target.value))} className="flex-1 text-right bg-transparent text-xl font-bold text-emerald-700 focus:outline-none placeholder-gray-300" placeholder="0" />
                  <span className="text-gray-500 text-sm font-medium">บาท</span>
                </div>
              </section>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="flex flex-col h-full animate-in slide-in-from-right-4 fade-in duration-300">
              <div className="bg-white sticky top-0 z-20 py-3 border-b border-gray-100 shadow-sm rounded-xl px-3 mb-4 shrink-0">
                <div className="bg-gray-100 p-1 rounded-xl mb-3 flex gap-1 shadow-inner">
                  <button onClick={() => setCalculationMode('equal')} className={`flex-1 py-2 text-sm font-semibold rounded-lg flex justify-center gap-2 transition-all ${calculationMode === 'equal' ? 'bg-white text-emerald-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}><Users size={16} /> หารเท่ากัน</button>
                  <button onClick={() => setCalculationMode('hourly')} className={`flex-1 py-2 text-sm font-semibold rounded-lg flex justify-center gap-2 transition-all ${calculationMode === 'hourly' ? 'bg-white text-emerald-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}><Clock size={16} /> หารตามเวลา</button>
                </div>

                <div className="flex gap-2">
                  <input type="text" placeholder="เพิ่มชื่อ (พิมพ์แล้วกด +)" value={newPlayerName} onChange={(e) => setNewPlayerName(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && addPlayer()} className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                  <button onClick={addPlayer} className="bg-emerald-500 text-white px-4 rounded-xl font-medium shadow-sm hover:bg-emerald-600 transition-colors"><Plus size={20} /></button>
                </div>
                
                <div className="mt-3 border-t border-gray-100 pt-3">
                  <button onClick={() => setShowPasteModal(true)} className="w-full bg-emerald-50 text-emerald-700 border border-emerald-200 py-2.5 rounded-xl text-sm font-bold flex justify-center items-center gap-2 shadow-sm hover:bg-emerald-100 transition-colors">
                    <ClipboardPaste size={18} /> นำเข้าก๊วนจากแชท <span className="bg-emerald-200 text-emerald-800 text-[10px] px-1.5 py-0.5 rounded-md flex items-center gap-1"><Sparkles size={10}/>AI</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex flex-col mb-4">
                {players.length === 0 ? (
                  <div className="text-center py-12 text-gray-400 flex flex-col items-center justify-center h-full">
                    <div className="bg-gray-50 p-4 rounded-full mb-3"><Users size={40} className="text-gray-300" /></div>
                    <p className="font-medium text-gray-500">ยังไม่มีรายชื่อสมาชิก</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-max text-sm text-left">
                      <thead className="text-xs text-gray-500 bg-gray-50 uppercase border-b border-gray-200">
                        <tr>
                          <th className="px-4 py-3 sticky left-0 bg-gray-50 z-10 shadow-[1px_0_0_0_#e5e7eb]">ชื่อสมาชิก</th>
                          {calculationMode === 'hourly' && hours.map(hour => (
                            <th key={hour.id} className="px-2 py-3 text-center border-l border-gray-200 truncate max-w-[80px]">{hour.label}</th>
                          ))}
                          <th className="px-2 py-3 text-center border-l border-gray-200 text-emerald-600 bg-emerald-50/50">อุปกรณ์</th>
                          <th className="px-2 py-3 text-center border-l border-gray-200">ลบ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {players.map((player) => (
                          <tr key={player.id} className="bg-white border-b border-gray-100 hover:bg-emerald-50/50 transition-colors">
                            <td className="px-4 py-3 font-bold text-gray-800 sticky left-0 bg-white z-10 shadow-[1px_0_0_0_#e5e7eb] whitespace-nowrap">{player.name}</td>
                            {calculationMode === 'hourly' && hours.map(hour => (
                              <td key={hour.id} className="px-2 py-3 text-center border-l border-gray-100">
                                <label className="inline-flex items-center cursor-pointer p-1">
                                  <input type="checkbox" checked={player.activeHours.includes(hour.id)} onChange={() => togglePlayerHour(player.id, hour.id)} className="w-5 h-5 text-emerald-500 bg-gray-100 border-gray-300 rounded focus:ring-emerald-500" />
                                </label>
                              </td>
                            ))}
                            <td className="px-2 py-3 text-center border-l border-gray-100 bg-emerald-50/30">
                              <label className="inline-flex items-center cursor-pointer p-1">
                                <input type="checkbox" checked={player.shareEquipment} onChange={() => togglePlayerEquipment(player.id)} className="w-5 h-5 text-emerald-500 bg-gray-100 border-gray-300 rounded focus:ring-emerald-500" />
                              </label>
                            </td>
                            <td className="px-2 py-3 text-center border-l border-gray-100">
                              <button onClick={() => removePlayer(player.id)} className="text-gray-300 hover:text-red-500 p-1.5 rounded-lg"><Trash2 size={18} /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-4 animate-in zoom-in-95 fade-in duration-300">
              <div className="bg-white border-t-8 border-emerald-500 rounded-2xl shadow-xl p-5 relative overflow-hidden">
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-[0.03] pointer-events-none"><AppLogo className="w-64 h-64 grayscale" /></div>
                
                <div className="text-center mb-6 relative">
                  <AppLogo className="w-12 h-12 mx-auto mb-3 shadow-sm rounded-xl" />
                  <h2 className="text-xl font-bold text-gray-800">สรุปยอดบิล {sport}</h2>
                  <p className="text-sm text-gray-500">{new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>

                <div className="space-y-3 mb-6 relative">
                  {totals.map(player => (
                    <div key={player.id} className="flex items-end justify-between border-b border-gray-100 pb-2 border-dashed">
                      <div>
                        <span className="font-bold text-gray-800 block text-base">{player.name}</span>
                        <span className="text-[11px] text-gray-400 font-medium">สนาม {player.courtFee.toFixed(0)}บ. {player.equipFee > 0 && `+ ลูก ${player.equipFee.toFixed(0)}บ.`}</span>
                      </div>
                      <span className="text-lg font-black text-emerald-600 bg-white px-1">{Math.ceil(player.total)} บ.</span>
                    </div>
                  ))}
                </div>

                <div className="bg-emerald-600 rounded-xl p-4 flex justify-between items-center mb-6 relative shadow-md text-white">
                  <span className="font-bold text-emerald-50">ยอดรวมทั้งหมด</span>
                  <span className="text-2xl font-black">{Math.ceil(grandTotal)} บาท</span>
                </div>

                <div className="relative z-10 mb-6">
                  <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
                  {qrImage ? (
                    <div className="w-48 h-48 mx-auto border-4 border-gray-100 rounded-2xl overflow-hidden shadow-sm relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                      <img src={qrImage} alt="PromptPay QR" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 text-white transition-opacity"><Upload size={24} className="mb-2" /><span className="text-sm font-bold">เปลี่ยนรูป</span></div>
                    </div>
                  ) : (
                    <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-emerald-200 bg-emerald-50/50 rounded-2xl p-6 text-center cursor-pointer hover:bg-emerald-50 transition-colors">
                      <div className="w-16 h-16 bg-white rounded-2xl mx-auto mb-3 flex items-center justify-center text-emerald-400 shadow-sm"><ImageIcon size={28} /></div>
                      <p className="font-bold text-emerald-700 text-sm">อัปโหลด QR Code</p>
                    </div>
                  )}
                </div>

                {/* AI MESSAGE */}
                <div className="pt-6 border-t border-gray-100 relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <label className="font-bold text-gray-700 flex items-center gap-2"><MessageSquare size={16} className="text-emerald-500"/> ข้อความทวงเงิน</label>
                    <button onClick={handleAIGenerateMessage} disabled={isGeneratingMsg} className="text-xs bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-3 py-1.5 rounded-full font-bold flex items-center gap-1.5 shadow-sm hover:shadow transition-all disabled:opacity-70">
                      {isGeneratingMsg ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                      {isGeneratingMsg ? 'กำลังแต่งประโยค...' : '✨ สร้างด้วย AI'}
                    </button>
                  </div>
                  {generatedMsg ? (
                    <div className="relative group">
                      <textarea readOnly value={generatedMsg} className="w-full h-32 bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm text-gray-700 focus:outline-none focus:border-emerald-500 resize-none" />
                      <button onClick={copyToClipboard} className="absolute bottom-3 right-3 bg-white border border-gray-200 shadow-sm text-gray-600 p-2 rounded-lg hover:text-emerald-600 transition-colors flex items-center gap-1.5"><Copy size={16} /> <span className="text-xs font-bold">คัดลอก</span></button>
                    </div>
                  ) : (
                    <div className="bg-gray-50 border border-gray-100 border-dashed rounded-xl p-4 text-center"><p className="text-xs text-gray-400">กดปุ่ม ✨ ให้ AI สร้างข้อความทวงเงินน่ารักๆ ให้</p></div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal: นำเข้าคนเล่น */}
        {showPasteModal && (
          <div className="absolute inset-0 z-[60] bg-black/50 flex flex-col justify-end backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-t-3xl p-5 shadow-2xl animate-in slide-in-from-bottom-8">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg flex items-center gap-2"><ClipboardPaste size={20} className="text-emerald-500" /> นำเข้าก๊วนจากแชท</h3>
                <button onClick={() => {setShowPasteModal(false); setPasteError('');}} className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-full transition-colors"><X size={20} /></button>
              </div>
              <textarea value={pastedText} onChange={(e) => {setPastedText(e.target.value); setPasteError('');}} placeholder="วางข้อความที่ก๊อปปี้มาตรงนี้... (เช่น 1. นายA, 2. นายB)" className="w-full h-32 bg-gray-50 border border-gray-300 rounded-xl p-3 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 mb-2 resize-none shadow-inner" />
              {pasteError && <p className="text-red-500 text-xs font-semibold mb-3 flex items-center gap-1"><X size={12}/> {pasteError}</p>}
              <div className="flex gap-2">
                <button onClick={handlePasteImport} className="flex-1 bg-white border border-gray-300 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-50 flex justify-center items-center text-sm">เพิ่มปกติ (มีตัวเลข)</button>
                <button onClick={handleAIExtract} disabled={isExtracting} className="flex-[1.5] bg-gradient-to-r from-emerald-500 to-teal-500 text-white py-3 rounded-xl font-bold shadow-md hover:shadow-lg flex justify-center items-center gap-2 disabled:opacity-70 text-sm transition-all">
                  {isExtracting ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                  {isExtracting ? 'กำลังวิเคราะห์...' : '✨ ให้ AI แกะให้'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* FOOTER */}
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-white/90 backdrop-blur-md border-t border-gray-100 z-50">
          {step === 1 && (
            <button onClick={() => setStep(2)} className="w-full bg-emerald-600 text-white py-3.5 rounded-xl font-bold text-lg shadow-lg shadow-emerald-600/30 hover:bg-emerald-700 flex items-center justify-center gap-2 transition-colors">
              ต่อไป <ChevronRight size={20} />
            </button>
          )}
          {step === 2 && (
            <button onClick={() => players.length === 0 ? showToast("กรุณาเพิ่มสมาชิก", "error") : setStep(3)} className="w-full bg-emerald-600 text-white py-3.5 rounded-xl font-bold text-lg shadow-lg shadow-emerald-600/30 hover:bg-emerald-700 flex items-center justify-center gap-2 transition-colors">
              <Receipt size={20} /> สรุปยอดเงิน
            </button>
          )}
          {step === 3 && (
            <div className="flex gap-2">
              <button onClick={() => setStep(2)} className="w-14 bg-gray-100 text-gray-600 py-3.5 rounded-xl font-bold flex items-center justify-center hover:bg-gray-200 transition-colors">
                <ChevronLeft size={20} />
              </button>
              <button onClick={closeLiffApp} className="flex-1 bg-emerald-600 text-white py-3.5 rounded-xl font-bold text-lg shadow-lg shadow-emerald-600/30 hover:bg-emerald-700 flex items-center justify-center gap-2 transition-colors">
                <LogOut size={20} /> ปิดแอปกลับแชท
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}