
import React, { useState, useEffect, useRef } from 'react';
import { 
  Home, 
  QrCode, 
  Camera, 
  Users, 
  CheckCircle, 
  FileText, 
  Wallet, 
  Plus, 
  X,
  Trash2,
  AlertCircle,
  Clock,
  LogOut,
  LogIn,
  Edit2,
  Building,
  UploadCloud,
  RefreshCw,
  Download,
  Upload,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  Menu,
  Printer,
  Image as ImageIcon,
  ReceiptText,
  Trash,
  Calendar,
  History,
  UserCheck,
  UserMinus,
  PenTool,
  Mic,
  MicOff,
  Copy,
  StickyNote,
  FileAudio,
  Type as TypeIcon,
  Save,
  Database,
  Banknote,
  MinusCircle,
  Settings,
  ListFilter,
  Eye,
  CreditCard,
  Hash,
  TrendingUp,
  LayoutDashboard,
  Briefcase,
  RotateCcw,
  Eraser,
  FileImage
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { QRCodeSVG } from 'qrcode.react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale/id';
import html2canvas from 'html2canvas';
import { GoogleGenAI } from "@google/genai";
import { 
  TabType, 
  Employee, 
  Attendance, 
  Transaction,
  Invoice,
  InvoiceItem,
  CompanyConfig,
  Kasbon
} from './types.ts';
import { 
  formatIDR, 
  formatDateID, 
  calculateOvertime 
} from './utils.ts';

const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const endOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
const parseISO = (dateStr: string) => {
  const parts = dateStr.split('-');
  return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
};

interface VoiceNote {
  id: string;
  text: string;
  timestamp: number;
}

const QuickAction: React.FC<{ icon: React.ReactNode, label: string, onClick: () => void, color: string }> = ({ icon, label, onClick, color }) => (
  <button onClick={onClick} className="flex flex-col items-center gap-2 group active:scale-95 transition-all">
    <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-[1.8rem] ${color} flex items-center justify-center text-white shadow-lg shadow-indigo-100/30 group-hover:scale-105 transition-transform`}>
      {React.cloneElement(icon as React.ReactElement<any>, { size: 24 })}
    </div>
    <span className="text-[10px] font-bold tracking-tight text-slate-500 text-center leading-tight">{label}</span>
  </button>
);

const NavItem: React.FC<{ active: boolean, onClick: () => void, icon: React.ReactNode, label: string, isDesktop?: boolean }> = ({ active, onClick, icon, label, isDesktop }) => {
  if (isDesktop) {
    return (
      <button 
        onClick={onClick} 
        className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all font-black text-xs uppercase tracking-widest ${active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-400 hover:bg-slate-50 hover:text-indigo-600'}`}
      >
        {React.cloneElement(icon as React.ReactElement<any>, { size: 20 })}
        {label}
      </button>
    );
  }
  return (
    <button onClick={onClick} className={`flex flex-col items-center justify-center flex-1 h-full gap-1.5 transition-all ${active ? 'text-indigo-600' : 'text-slate-400'}`}>
      <div className={`transition-all duration-300 ${active ? 'scale-110 -translate-y-0.5' : ''}`}>
        {React.cloneElement(icon as React.ReactElement<any>, { size: 20, strokeWidth: active ? 3 : 2 })}
      </div>
      <span className={`text-[9px] font-black tracking-widest uppercase transition-opacity ${active ? 'opacity-100' : 'opacity-50'}`}>{label}</span>
    </button>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>(TabType.DASHBOARD);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [notes, setNotes] = useState<VoiceNote[]>([]);
  const [kasbons, setKasbons] = useState<Kasbon[]>([]);
  const [companyConfig, setCompanyConfig] = useState<CompanyConfig>({
    name: 'CV Sembilan Bintang Abadi',
    address: 'Jl. Utama No. 9, Kota Baru',
    signature: ''
  });
  const [lastUpdated, setLastUpdated] = useState<number>(() => Number(localStorage.getItem('9ba_last_update')) || 0);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const employeesRef = useRef<Employee[]>([]);
  const attendancesRef = useRef<Attendance[]>([]);
  const payslipRef = useRef<HTMLDivElement>(null);
  const allPayslipsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    employeesRef.current = employees;
    attendancesRef.current = attendances;
  }, [employees, attendances]);

  // Modal States
  const [showEmployeeForm, setShowEmployeeForm] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [showManualAttendance, setShowManualAttendance] = useState(false);
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [showKasbonForm, setShowKasbonForm] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showCompanyEdit, setShowCompanyEdit] = useState(false);
  const [selectedQR, setSelectedQR] = useState<Employee | null>(null);
  const [selectedPayslip, setSelectedPayslip] = useState<any | null>(null);
  const [scannerActive, setScannerActive] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [alert, setAlert] = useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);
  const [isExportingAll, setIsExportingAll] = useState(false);

  const [newInvoiceItems, setNewInvoiceItems] = useState<InvoiceItem[]>([{ deskripsi: '', qty: 1, harga: 0 }]);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const [manualNoteText, setManualNoteText] = useState("");
  const [noteMode, setNoteMode] = useState<'voice' | 'manual'>('voice');
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const importFileRef = useRef<HTMLInputElement>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScanned = useRef<{id: string, time: number} | null>(null);

  useEffect(() => {
    const savedEmp = localStorage.getItem('9ba_emp');
    const savedAbs = localStorage.getItem('9ba_abs');
    const savedTrx = localStorage.getItem('9ba_trx');
    const savedInv = localStorage.getItem('9ba_inv');
    const savedNotes = localStorage.getItem('9ba_notes');
    const savedKasbons = localStorage.getItem('9ba_kasbons');
    const savedCompany = localStorage.getItem('9ba_company');
    if (savedEmp) setEmployees(JSON.parse(savedEmp));
    if (savedAbs) setAttendances(JSON.parse(savedAbs));
    if (savedTrx) setTransactions(JSON.parse(savedTrx));
    if (savedInv) setInvoices(JSON.parse(savedInv));
    if (savedNotes) setNotes(JSON.parse(savedNotes));
    if (savedKasbons) setKasbons(JSON.parse(savedKasbons));
    if (savedCompany) setCompanyConfig(JSON.parse(savedCompany));
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    localStorage.setItem('9ba_emp', JSON.stringify(employees));
    localStorage.setItem('9ba_abs', JSON.stringify(attendances));
    localStorage.setItem('9ba_trx', JSON.stringify(transactions));
    localStorage.setItem('9ba_inv', JSON.stringify(invoices));
    localStorage.setItem('9ba_notes', JSON.stringify(notes));
    localStorage.setItem('9ba_kasbons', JSON.stringify(kasbons));
    localStorage.setItem('9ba_company', JSON.stringify(companyConfig));
    localStorage.setItem('9ba_last_update', lastUpdated.toString());
  }, [employees, attendances, transactions, invoices, notes, kasbons, companyConfig, lastUpdated]);

  const showAlert = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setAlert({ message, type });
    setTimeout(() => setAlert(null), 3000);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        processVoiceToText(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) { showAlert("Gagal akses mik", "error"); }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processVoiceToText = async (blob: Blob) => {
    setIsProcessingVoice(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const result = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: [{ parts: [{ inlineData: { data: base64Audio, mimeType: blob.type || 'audio/webm' } }, { text: "Tolong tuliskan apa yang dikatakan dalam rekaman ini menjadi catatan teks Bahasa Indonesia yang rapi. Jika isinya tentang transaksi atau absensi, catatlah dengan jelas." }] }]
        });
        saveNote(result.text?.trim() || "Tidak ada suara terdeteksi.");
      };
    } catch (e) { 
      showAlert("AI Error", "error"); 
    } finally { 
      setIsProcessingVoice(false); 
    }
  };

  const saveNote = (text: string) => {
    if (!text.trim()) return;
    setNotes(prev => [{ id: `NOTE${Date.now()}`, text, timestamp: Date.now() }, ...prev]);
    showAlert("Catatan AI disimpan", "success");
    setManualNoteText(""); setShowNoteModal(false);
  };

  const handleScanResult = (id: string) => {
    const nowTime = Date.now();
    if (lastScanned.current?.id === id && (nowTime - lastScanned.current.time < 3000)) return;
    lastScanned.current = { id, time: nowTime };
    
    const emp = employeesRef.current.find(e => e.id === id);
    if (!emp) {
      showAlert("ID Tidak Ditemukan", "error");
      return;
    }

    const today = format(new Date(), 'yyyy-MM-dd');
    const now = format(new Date(), 'HH.mm');
    
    setAttendances(prev => {
      const exist = prev.find(a => a.karyawanId === id && a.tanggal === today);
      if (exist && exist.jamPulang) {
        showAlert(`${emp.nama} sudah absen pulang.`, "info");
        return prev;
      }
      if (exist) {
        const lembur = calculateOvertime(exist.jamMasuk!, now, emp.jamNormal);
        showAlert(`Absen Pulang: ${emp.nama}`, "success");
        return prev.map(a => a.id === exist.id ? {...a, jamPulang: now, status: 'Pulang', lembur} : a);
      } else {
        showAlert(`Absen Masuk: ${emp.nama}`, "success");
        return [...prev, { 
          id: `ABS${nowTime}`, 
          karyawanId: id, 
          nama: emp.nama, 
          tanggal: today, 
          jamMasuk: now, 
          jamPulang: null, 
          lembur: 0, 
          status: 'Hadir', 
          keterangan: 'Scan QR', 
          timestamp: nowTime 
        }];
      }
    });
  };

  const handleManualAbsensi = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const empId = f.get('empId') as string;
    const emp = employees.find(e => e.id === empId);
    if (!emp) return showAlert("Pilih staf dahulu", "error");
    const tgl = f.get('tgl') as string;
    const duplicate = attendances.find(a => a.karyawanId === empId && a.tanggal === tgl);
    if (duplicate) return showAlert("Staf sudah absen di tanggal ini", "error");
    const masuk = (f.get('masuk') as string).replace(':', '.');
    const pulangRaw = f.get('pulang') as string;
    const pulang = pulangRaw ? pulangRaw.replace(':', '.') : '';
    const lemburInput = f.get('lembur') as string;
    const manualLembur = lemburInput ? Number(lemburInput) : null;
    const autoLembur = pulang ? calculateOvertime(masuk, pulang, emp.jamNormal) : 0;
    const finalLembur = manualLembur !== null ? manualLembur : autoLembur;
    setAttendances(prev => [...prev, { id: `ABS${Date.now()}`, karyawanId: empId, nama: emp.nama, tanggal: tgl, jamMasuk: masuk, jamPulang: pulang || null, lembur: finalLembur, status: pulang ? 'Pulang' : 'Hadir', keterangan: 'Manual', timestamp: Date.now() }]);
    setShowManualAttendance(false); showAlert("Absensi manual disimpan", "success");
  };

  const handleSaveTransaction = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const data: Transaction = { id: `TRX${Date.now()}`, jenis: f.get('jenis') as 'pemasukan' | 'pengeluaran', tanggal: f.get('tanggal') as string, jumlah: Number(f.get('jumlah')), kategori: f.get('kategori') as string, keterangan: f.get('keterangan') as string, timestamp: Date.now() };
    setTransactions(prev => [data, ...prev]);
    setShowTransactionForm(false); showAlert("Transaksi dicatat", "success");
  };

  const handleSaveKasbon = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const empId = f.get('karyawanId') as string;
    const emp = employees.find(e => e.id === empId);
    if (!emp) return showAlert("Pilih staf", "error");
    const jumlah = Number(f.get('jumlah'));
    const tgl = f.get('tanggal') as string;
    const newKasbon: Kasbon = { id: `KBN${Date.now()}`, karyawanId: empId, nama: emp.nama, tanggal: tgl, jumlah, status: 'Hutang', timestamp: Date.now() };
    setKasbons(prev => [...prev, newKasbon]);
    setTransactions(prev => [{ id: `TRX_KBN_${Date.now()}`, jenis: 'pengeluaran', tanggal: tgl, jumlah, kategori: 'Kasbon', keterangan: `Kasbon: ${emp.nama}`, timestamp: Date.now() }, ...prev]);
    setShowKasbonForm(false); showAlert("Kasbon dicatat", "success");
  };

  const handleSaveInvoice = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const klien = f.get('klien') as string;
    const nomor = f.get('nomor') as string;
    const tanggal = f.get('tanggal') as string;
    const total = newInvoiceItems.reduce((acc, item) => acc + (item.qty * item.harga), 0);
    const newInvoice: Invoice = { id: `INV${Date.now()}`, nomor, tanggal, klien, items: [...newInvoiceItems], total, timestamp: Date.now() };
    setInvoices(prev => [newInvoice, ...prev]);
    setShowInvoiceForm(false); setNewInvoiceItems([{ deskripsi: '', qty: 1, harga: 0 }]); showAlert("Invoice dibuat", "success");
  };

  const handleMarkLunas = (id: string) => {
    const kbn = kasbons.find(k => k.id === id);
    if (!kbn) return;
    setKasbons(prev => prev.map(k => k.id === id ? { ...k, status: 'Lunas' } : k));
    setTransactions(prev => [{ id: `TRX_KBN_LNS_${Date.now()}`, jenis: 'pemasukan', tanggal: format(new Date(), 'yyyy-MM-dd'), jumlah: kbn.jumlah, kategori: 'Pelunasan Kasbon', keterangan: `Lunas: ${kbn.nama}`, timestamp: Date.now() }, ...prev]);
    showAlert("Kasbon lunas", "success");
  };

  const handleSaveEmployee = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const data = { nama: f.get('nama') as string, gajiHarian: Number(f.get('gH')), gajiLembur: Number(f.get('gL')), telepon: f.get('tel') as string, alamat: f.get('alamat') as string };
    if (editingEmployee) {
      setEmployees(prev => prev.map(emp => emp.id === editingEmployee.id ? { ...emp, ...data } : emp));
    } else {
      setEmployees(prev => [...prev, { id: `EMP${Date.now()}`, ...data, jamNormal: 8, tanggalDaftar: new Date().toISOString(), status: 'Aktif' } as Employee]);
    }
    setShowEmployeeForm(false); showAlert("Database staf diperbarui", "success");
  };

  const handleExportData = () => {
    const data = { employees, attendances, transactions, notes, kasbons, invoices, companyConfig, lastUpdated: Date.now() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `Backup_9BA_${format(new Date(), 'yyyyMMdd')}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
    showAlert("Backup tersimpan", "success");
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.employees) setEmployees(data.employees);
        if (data.attendances) setAttendances(data.attendances);
        if (data.transactions) setTransactions(data.transactions);
        if (data.notes) setNotes(data.notes);
        if (data.kasbons) setKasbons(data.kasbons);
        if (data.invoices) setInvoices(data.invoices);
        if (data.companyConfig) setCompanyConfig(data.companyConfig);
        showAlert("Data berhasil diimpor", "success"); setShowSidebar(false);
      } catch (err) { showAlert("File tidak valid", "error"); }
    };
    reader.readAsText(file);
    if (importFileRef.current) importFileRef.current.value = "";
  };

  const handleDownloadAllSlips = async () => {
    if (employees.length === 0) return;
    setIsExportingAll(true);
    showAlert("Menyiapkan ekspor...", "info");
    try {
      const container = allPayslipsContainerRef.current;
      if (!container) return;
      await new Promise(r => setTimeout(r, 800));
      const slipElements = container.querySelectorAll('.individual-slip');
      for (let i = 0; i < slipElements.length; i++) {
        const el = slipElements[i] as HTMLDivElement;
        const empName = el.getAttribute('data-emp-name') || `Slip_${i}`;
        const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
        const link = document.createElement('a');
        link.download = `Slip_${empName}_${format(currentTime, 'MMMM_yyyy')}.jpg`;
        link.href = canvas.toDataURL("image/jpeg", 0.9); link.click();
        await new Promise(r => setTimeout(r, 400));
      }
      showAlert("Semua slip terunduh", "success");
    } catch (err) { showAlert("Gagal ekspor", "error"); } finally { setIsExportingAll(false); }
  };

  const mStart = startOfMonth(currentTime);
  const mEnd = endOfMonth(currentTime);
  const totalGajiBulanIni = employees.reduce((totalGlobal, emp) => {
    const abs = attendances.filter(a => a.karyawanId === emp.id && parseISO(a.tanggal) >= mStart && parseISO(a.tanggal) <= mEnd);
    const kbn = kasbons.filter(k => k.karyawanId === emp.id && k.status === 'Hutang' && parseISO(k.tanggal) >= mStart && parseISO(k.tanggal) <= mEnd);
    const totalKbn = kbn.reduce((s, k) => s + k.jumlah, 0);
    const hadir = abs.length; const lembur = abs.reduce((s, a) => s + (a.lembur || 0), 0);
    return totalGlobal + (hadir * emp.gajiHarian) + (lembur * emp.gajiLembur) - totalKbn;
  }, 0);

  const getDynamicPeriode = (empId: string) => {
    const empAbs = attendances.filter(a => a.karyawanId === empId && parseISO(a.tanggal) >= mStart && parseISO(a.tanggal) <= mEnd);
    if (empAbs.length === 0) return format(currentTime, 'MMMM yyyy', { locale: id });
    const dates = empAbs.map(a => parseISO(a.tanggal).getTime());
    const minD = new Date(Math.min(...dates)); const maxD = new Date(Math.max(...dates));
    return minD.getTime() === maxD.getTime() ? format(minD, 'd MMMM yyyy', { locale: id }) : `${format(minD, 'd MMM')} - ${format(maxD, 'd MMM yyyy', { locale: id })}`;
  };

  useEffect(() => {
    if (activeTab !== TabType.SCANNER && scannerActive) {
      scannerRef.current?.stop().then(() => setScannerActive(false)).catch(() => {});
    }
  }, [activeTab, scannerActive]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col md:flex-row pb-safe overflow-x-hidden">
      
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex flex-col w-72 bg-white border-r h-screen sticky top-0 px-8 py-10 shrink-0 shadow-sm">
        <div className="flex items-center gap-4 mb-12">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-100"><Building size={24}/></div>
          <div><h1 className="text-xl font-black tracking-tighter leading-none text-indigo-900">{companyConfig.name}</h1><p className="text-[10px] font-black uppercase text-slate-400 mt-1 tracking-widest">Business Pro</p></div>
        </div>
        <nav className="flex-1 space-y-2">
          <NavItem active={activeTab === TabType.DASHBOARD} onClick={() => setActiveTab(TabType.DASHBOARD)} icon={<LayoutDashboard />} label="Dashboard" isDesktop />
          <NavItem active={activeTab === TabType.SCANNER} onClick={() => setActiveTab(TabType.SCANNER)} icon={<Camera />} label="Scanner QR" isDesktop />
          <NavItem active={activeTab === TabType.ABSENSI} onClick={() => setActiveTab(TabType.ABSENSI)} icon={<History />} label="Log Absensi" isDesktop />
          <NavItem active={activeTab === TabType.KARYAWAN} onClick={() => setActiveTab(TabType.KARYAWAN)} icon={<Users />} label="Staf" isDesktop />
          <NavItem active={activeTab === TabType.SLIPGAJI} onClick={() => setActiveTab(TabType.SLIPGAJI)} icon={<FileText />} label="Slip Gaji" isDesktop />
          <NavItem active={activeTab === TabType.KAS} onClick={() => setActiveTab(TabType.KAS)} icon={<Wallet />} label="Buku Kas" isDesktop />
          <NavItem active={activeTab === TabType.KASBON} onClick={() => setActiveTab(TabType.KASBON)} icon={<Banknote />} label="Kasbon" isDesktop />
        </nav>
        <div className="pt-8 border-t space-y-3">
          <button onClick={() => setShowCompanyEdit(true)} className="w-full flex items-center gap-4 px-4 py-2.5 text-slate-400 hover:text-indigo-600 font-black text-[11px] uppercase tracking-widest transition-all"><Settings size={18}/> Bisnis</button>
          <button onClick={handleExportData} className="w-full flex items-center gap-4 px-4 py-2.5 text-slate-400 hover:text-indigo-600 font-black text-[11px] uppercase tracking-widest transition-all"><Download size={18}/> Backup</button>
        </div>
      </aside>

      {/* MOBILE HEADER */}
      <header className="md:hidden flex justify-between items-center px-6 py-6 sticky top-0 bg-[#F8FAFC]/80 backdrop-blur-md z-40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-[1.2rem] flex items-center justify-center text-white shadow-lg"><Building size={20}/></div>
          <h1 className="text-lg font-black tracking-tighter text-indigo-900 truncate max-w-[150px]">{companyConfig.name}</h1>
        </div>
        <div className="flex gap-2">
           <button onClick={() => setShowCompanyEdit(true)} className="w-10 h-10 bg-white rounded-xl border flex items-center justify-center text-slate-400"><Settings size={18}/></button>
           <button onClick={() => setShowSidebar(true)} className="w-10 h-10 bg-white rounded-xl border flex items-center justify-center"><Menu size={18}/></button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-5 md:px-10 md:py-12 pb-32 md:pb-12 transition-all">
        
        {activeTab === TabType.DASHBOARD && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-700">
            <div className="flex flex-col lg:flex-row gap-6">
              <div className="flex-1 bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-[2.5rem] p-10 text-white shadow-2xl relative overflow-hidden flex flex-col justify-between min-h-[220px]">
                 <div className="relative z-10">
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/50 mb-2">Saldo Operasional</p>
                    <h2 className="text-4xl font-black tracking-tighter">{formatIDR(transactions.reduce((acc, t) => t.jenis === 'pemasukan' ? acc + t.jumlah : acc - t.jumlah, 0))}</h2>
                 </div>
                 <p className="text-[10px] font-black uppercase tracking-widest text-white/40 z-10">{formatDateID(currentTime)}</p>
                 <Building className="absolute -right-16 -bottom-16 text-white/5" size={280} />
              </div>
              <div className="flex-1 bg-white p-10 rounded-[2.5rem] border border-slate-100 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[220px]">
                 <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-3">
                       <TrendingUp size={18} className="text-indigo-600" />
                       <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Gaji Bulan Ini</p>
                    </div>
                    <h2 className="text-4xl font-black text-slate-800 tracking-tight">{formatIDR(totalGajiBulanIni)}</h2>
                    <p className="text-[10px] font-black text-slate-400 uppercase mt-2 tracking-widest">{format(currentTime, 'MMMM yyyy', { locale: id })}</p>
                 </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm">
               <div className="grid grid-cols-3 sm:grid-cols-6 gap-y-10 gap-x-4">
                  <QuickAction icon={<Camera />} label="Scanner" onClick={() => setActiveTab(TabType.SCANNER)} color="bg-indigo-600" />
                  <QuickAction icon={<Plus />} label="Absensi" onClick={() => setShowManualAttendance(true)} color="bg-emerald-500" />
                  <QuickAction icon={<StickyNote />} label="Smart AI" onClick={() => setShowNoteModal(true)} color="bg-rose-500" />
                  <QuickAction icon={<ArrowUpRight />} label="Catat Kas" onClick={() => setShowTransactionForm(true)} color="bg-amber-500" />
                  <QuickAction icon={<Banknote />} label="Kasbon" onClick={() => setShowKasbonForm(true)} color="bg-violet-600" />
                  <QuickAction icon={<ReceiptText />} label="Invoice" onClick={() => setShowInvoiceForm(true)} color="bg-blue-600" />
               </div>
            </div>
          </div>
        )}

        {/* BUKU KAS VIEW */}
        {activeTab === TabType.KAS && (
          <div className="space-y-6">
             <div className="flex justify-between items-center px-2">
                <h1 className="text-3xl font-black tracking-tighter text-indigo-900">Buku Kas</h1>
                <button onClick={() => setShowTransactionForm(true)} className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg"><Plus size={24}/></button>
             </div>
             <div className="grid gap-3">
                {transactions.length > 0 ? transactions.slice().sort((a,b) => b.timestamp - a.timestamp).map(t => (
                  <div key={t.id} className="bg-white p-5 rounded-[2rem] border shadow-sm flex items-center justify-between">
                     <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-sm ${t.jenis === 'pemasukan' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                           {t.jenis === 'pemasukan' ? <ArrowDownLeft size={20}/> : <ArrowUpRight size={20}/>}
                        </div>
                        <div>
                           <h4 className="font-black text-sm text-slate-800 mb-1 leading-none">{t.keterangan}</h4>
                           <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{format(parseISO(t.tanggal), 'dd MMM')} • {t.kategori}</p>
                        </div>
                     </div>
                     <p className={`font-black text-sm ${t.jenis === 'pemasukan' ? 'text-emerald-600' : 'text-rose-600'}`}>{t.jenis === 'pemasukan' ? '+' : '-'}{formatIDR(t.jumlah).replace('Rp', '')}</p>
                  </div>
                )) : <div className="py-24 text-center bg-white rounded-[3rem] border border-dashed border-2 border-slate-100"><p className="text-[10px] font-black text-slate-200 uppercase tracking-widest">Belum ada transaksi</p></div>}
             </div>
          </div>
        )}

        {/* KASBON VIEW */}
        {activeTab === TabType.KASBON && (
           <div className="space-y-6">
              <div className="flex justify-between items-center px-2">
                 <h1 className="text-3xl font-black tracking-tighter text-indigo-900">Kasbon</h1>
                 <button onClick={() => setShowKasbonForm(true)} className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg active:scale-90"><Plus size={24}/></button>
              </div>
              <div className="grid gap-3">
                 {kasbons.length > 0 ? kasbons.slice().reverse().map(k => (
                    <div key={k.id} className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm flex items-center justify-between">
                       <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${k.status === 'Lunas' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}><Banknote size={20}/></div>
                          <div><h4 className="font-black text-sm text-slate-800 mb-1 leading-none">{k.nama}</h4><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{format(parseISO(k.tanggal), 'dd MMM')}</p></div>
                       </div>
                       <div className="text-right flex items-center gap-4">
                          <div className="flex flex-col items-end"><p className="font-black text-sm text-slate-800 mb-1">{formatIDR(k.jumlah)}</p><span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full ${k.status === 'Lunas' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{k.status}</span></div>
                          {k.status === 'Hutang' && <button onClick={() => handleMarkLunas(k.id)} className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl"><CheckCircle size={18}/></button>}
                       </div>
                    </div>
                 )) : <div className="py-24 text-center text-slate-300 font-black uppercase text-[10px] tracking-widest">Kosong</div>}
              </div>
           </div>
        )}

        {/* LOG ABSENSI VIEW */}
        {activeTab === TabType.ABSENSI && (
          <div className="space-y-6">
             <div className="flex justify-between items-center px-2">
                <h1 className="text-3xl font-black tracking-tighter text-indigo-900">Log Absensi</h1>
                <button onClick={() => setShowManualAttendance(true)} className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg"><Plus size={24}/></button>
             </div>
             <div className="grid gap-3">
                {attendances.length > 0 ? attendances.slice().reverse().map(a => (
                   <div key={a.id} className="bg-white p-5 rounded-[2rem] border shadow-sm flex items-center justify-between">
                      <div className="flex items-center gap-4">
                         <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${a.status === 'Pulang' ? 'bg-amber-50 text-amber-600' : 'bg-indigo-50 text-indigo-600'}`}>
                            {a.status === 'Pulang' ? <LogOut size={20}/> : <LogIn size={20}/>}
                         </div>
                         <div><h4 className="font-black text-sm text-slate-800 leading-none mb-1">{a.nama}</h4><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{format(parseISO(a.tanggal), 'dd MMM')} • {a.jamMasuk || a.jamPulang}</p></div>
                      </div>
                      <button onClick={() => setAttendances(p => p.filter(it => it.id !== a.id))} className="p-3 text-slate-300"><Trash2 size={18}/></button>
                   </div>
                )) : <div className="py-24 text-center text-slate-300 uppercase text-[10px] font-black tracking-widest">Tidak ada log</div>}
             </div>
          </div>
        )}

        {/* SCANNER VIEW */}
        {activeTab === TabType.SCANNER && (
          <div className="max-w-xl mx-auto space-y-8 animate-in zoom-in-95 duration-300">
            <h1 className="text-3xl font-black tracking-tighter text-indigo-900">Scanner QR</h1>
            <div className="bg-white p-6 rounded-[3rem] border shadow-2xl overflow-hidden">
               <div id="reader" className="w-full aspect-square bg-slate-900 rounded-[2.5rem] overflow-hidden border-[12px] border-slate-50 flex items-center justify-center">
                  {!scannerActive && <div className="text-center"><Camera size={40} className="mx-auto text-slate-700 mb-4"/><p className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Kamera Nonaktif</p></div>}
               </div>
               <button onClick={() => {
                 if(scannerActive) { scannerRef.current?.stop().then(() => setScannerActive(false)); } 
                 else {
                   setScannerActive(true);
                   setTimeout(() => {
                     const scanner = new Html5Qrcode("reader"); scannerRef.current = scanner;
                     scanner.start({ facingMode: "environment" }, { fps: 20, qrbox: 280 }, (text) => handleScanResult(text), () => {});
                   }, 400);
                 }
               }} className={`w-full py-6 rounded-[2rem] mt-8 font-black text-sm uppercase tracking-widest transition-all ${scannerActive ? 'bg-rose-500 text-white' : 'bg-indigo-600 text-white'}`}>
                  {scannerActive ? 'Stop Scanner' : 'Mulai Scanner'}
               </button>
            </div>
          </div>
        )}

        {activeTab === TabType.SLIPGAJI && (
           <div className="space-y-8">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-5 px-2">
                 <div><h1 className="text-3xl font-black tracking-tighter text-indigo-900">Slip Gaji</h1><p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mt-1">{format(currentTime, 'MMMM yyyy', { locale: id })}</p></div>
                 <div className="flex gap-2 w-full overflow-x-auto">
                    <button onClick={handleDownloadAllSlips} disabled={isExportingAll} className="flex items-center gap-2 bg-emerald-50 text-emerald-600 px-5 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest shrink-0"><FileImage size={16}/> JPG</button>
                    <button onClick={() => window.print()} className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shrink-0"><Printer size={16}/> Print</button>
                 </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                 {employees.map(emp => {
                    const abs = attendances.filter(a => a.karyawanId === emp.id && parseISO(a.tanggal) >= mStart && parseISO(a.tanggal) <= mEnd);
                    const kbn = kasbons.filter(k => k.karyawanId === emp.id && k.status === 'Hutang' && parseISO(k.tanggal) >= mStart && parseISO(k.tanggal) <= mEnd);
                    const totalKbn = kbn.reduce((s, k) => s + k.jumlah, 0);
                    const hadir = abs.length; const lembur = abs.reduce((s, a) => s + (a.lembur || 0), 0);
                    const total = (hadir * emp.gajiHarian) + (lembur * emp.gajiLembur) - totalKbn;
                    return (
                      <div key={emp.id} className="bg-white p-7 rounded-[2.5rem] border shadow-sm hover:shadow-xl transition-all cursor-pointer group" onClick={() => setSelectedPayslip({ employee: emp, summary: { totalHadir: hadir, totalLembur: lembur, gajiPokok: hadir * emp.gajiHarian, bonusLembur: lembur * emp.gajiLembur, totalKasbon: totalKbn, totalGaji: total, periode: getDynamicPeriode(emp.id) } })}>
                         <div className="flex justify-between items-start mb-6">
                            <div className="flex items-center gap-4">
                               <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-black">{emp.nama.charAt(0)}</div>
                               <div><h4 className="font-black text-slate-800 text-sm mb-1">{emp.nama}</h4><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{hadir} Hari Kerja</p></div>
                            </div>
                            <ChevronRight size={18} className="text-slate-200" />
                         </div>
                         <div className="pt-4 border-t border-slate-50 flex justify-between items-end">
                            <div><p className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-1">Gaji Bersih</p><p className="text-xl font-black text-indigo-600 tracking-tighter">{formatIDR(total)}</p></div>
                         </div>
                      </div>
                    );
                 })}
              </div>
           </div>
        )}

        {activeTab === TabType.KARYAWAN && (
           <div className="space-y-6">
              <div className="flex justify-between items-center px-2">
                <h1 className="text-3xl font-black tracking-tighter text-indigo-900">Staf</h1>
                <button onClick={() => { setEditingEmployee(null); setShowEmployeeForm(true); }} className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg"><Plus size={24}/></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 {employees.map(emp => (
                   <div key={emp.id} className="bg-white p-5 rounded-[2rem] border shadow-sm flex items-center justify-between">
                      <div className="flex items-center gap-4">
                         <button onClick={() => setSelectedQR(emp)} className="w-14 h-14 bg-slate-50 rounded-xl flex items-center justify-center text-indigo-600"><QrCode size={24}/></button>
                         <div><h4 className="font-black text-sm text-slate-800 leading-none mb-1">{emp.nama}</h4><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{emp.id}</p></div>
                      </div>
                      <div className="flex gap-2">
                         <button onClick={() => { setEditingEmployee(emp); setShowEmployeeForm(true); }} className="p-3 text-slate-400"><Edit2 size={18}/></button>
                         <button onClick={() => confirm(`Hapus?`) && setEmployees(p => p.filter(it => it.id !== emp.id))} className="p-3 text-slate-400"><Trash2 size={18}/></button>
                      </div>
                   </div>
                 ))}
              </div>
           </div>
        )}

      </main>

      {/* MOBILE NAV BAR */}
      <nav className="md:hidden fixed bottom-6 left-6 right-6 bg-white/80 backdrop-blur-2xl border border-white/20 h-20 flex items-center justify-around px-4 rounded-[2.2rem] shadow-[0_20px_50px_rgba(0,0,0,0.15)] z-50">
        <NavItem active={activeTab === TabType.DASHBOARD} onClick={() => setActiveTab(TabType.DASHBOARD)} icon={<Home />} label="HOME" />
        <NavItem active={activeTab === TabType.SCANNER} onClick={() => setActiveTab(TabType.SCANNER)} icon={<Camera />} label="SCAN" />
        <NavItem active={activeTab === TabType.SLIPGAJI} onClick={() => setActiveTab(TabType.SLIPGAJI)} icon={<FileText />} label="SLIP" />
        <NavItem active={activeTab === TabType.KAS} onClick={() => setActiveTab(TabType.KAS)} icon={<Wallet />} label="KAS" />
        <NavItem active={activeTab === TabType.SETTINGS} onClick={() => setShowSidebar(true)} icon={<Menu />} label="MENU" />
      </nav>

      {/* MODAL PENGATURAN BISNIS */}
      {showCompanyEdit && (
        <div className="fixed inset-0 z-[1600] bg-indigo-950/60 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6">
          <div className="bg-white w-full max-w-lg rounded-t-[3rem] sm:rounded-[3rem] p-10 shadow-2xl animate-in slide-in-from-bottom-10 duration-500">
             <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-black tracking-tighter text-indigo-900">Edit Bisnis</h2>
                <button onClick={() => setShowCompanyEdit(false)} className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400"><X size={20}/></button>
             </div>
             <form onSubmit={(e) => {
               e.preventDefault();
               const f = new FormData(e.currentTarget);
               setCompanyConfig({ name: f.get('name') as string, address: f.get('address') as string });
               setShowCompanyEdit(false); showAlert("Profil disimpan", "success");
             }} className="space-y-6">
                <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Nama Usaha</p><input name="name" required defaultValue={companyConfig.name} className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
                <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Alamat</p><textarea name="address" required defaultValue={companyConfig.address} className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none h-24 resize-none"></textarea></div>
                <button type="submit" className="w-full bg-indigo-600 text-white py-5 rounded-[1.8rem] font-black text-sm uppercase tracking-widest shadow-xl">Simpan Perubahan</button>
             </form>
          </div>
        </div>
      )}

      {/* MODAL INVOICE BARU */}
      {showInvoiceForm && (
        <div className="fixed inset-0 z-[1500] bg-indigo-950/60 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6">
          <div className="bg-white w-full max-w-lg rounded-t-[3rem] sm:rounded-[3rem] p-10 shadow-2xl animate-in slide-in-from-bottom-10 duration-500 overflow-y-auto max-h-[90vh]">
             <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-black tracking-tighter text-indigo-900">Buat Invoice</h2>
                <button onClick={() => setShowInvoiceForm(false)} className="w-10 h-10 bg-slate-50 rounded-xl text-slate-400 flex items-center justify-center"><X size={20}/></button>
             </div>
             <form onSubmit={handleSaveInvoice} className="space-y-6">
                <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Nama Klien</p><input name="klien" required className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Nomor</p><input name="nomor" defaultValue={`INV-${Date.now().toString().slice(-6)}`} required className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
                  <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Tanggal</p><input name="tanggal" type="date" defaultValue={format(new Date(), 'yyyy-MM-dd')} required className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
                </div>
                <div className="space-y-4">
                  <p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Item Pekerjaan</p>
                  {newInvoiceItems.map((item, idx) => (
                    <div key={idx} className="bg-slate-50 p-4 rounded-2xl space-y-3">
                      <input placeholder="Deskripsi item..." value={item.deskripsi} onChange={e => {
                        const next = [...newInvoiceItems]; next[idx].deskripsi = e.target.value; setNewInvoiceItems(next);
                      }} className="w-full bg-white p-3 rounded-xl text-xs font-bold outline-none border" />
                      <div className="grid grid-cols-2 gap-2">
                         <input placeholder="Qty" type="number" value={item.qty} onChange={e => {
                           const next = [...newInvoiceItems]; next[idx].qty = Number(e.target.value); setNewInvoiceItems(next);
                         }} className="bg-white p-3 rounded-xl text-xs font-bold outline-none border" />
                         <input placeholder="Harga" type="number" value={item.harga} onChange={e => {
                           const next = [...newInvoiceItems]; next[idx].harga = Number(e.target.value); setNewInvoiceItems(next);
                         }} className="bg-white p-3 rounded-xl text-xs font-bold outline-none border" />
                      </div>
                    </div>
                  ))}
                  <button type="button" onClick={() => setNewInvoiceItems([...newInvoiceItems, { deskripsi: '', qty: 1, harga: 0 }])} className="w-full py-3 border-2 border-dashed rounded-xl text-[10px] font-black uppercase text-slate-400">+ Tambah Baris</button>
                </div>
                <button type="submit" className="w-full bg-indigo-600 text-white py-5 rounded-[1.8rem] font-black text-sm uppercase tracking-widest shadow-xl">Simpan Invoice</button>
             </form>
          </div>
        </div>
      )}

      {/* MODAL TRANSAKSI KAS */}
      {showTransactionForm && (
        <div className="fixed inset-0 z-[1500] bg-indigo-950/60 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6">
           <div className="bg-white w-full max-w-lg rounded-t-[3rem] sm:rounded-[3rem] p-10 shadow-2xl animate-in slide-in-from-bottom-10 duration-500">
              <div className="flex justify-between items-center mb-8">
                 <h2 className="text-2xl font-black tracking-tighter text-indigo-900">Input Kas</h2>
                 <button onClick={() => setShowTransactionForm(false)} className="w-10 h-10 bg-slate-50 rounded-xl text-slate-400 flex items-center justify-center"><X size={20}/></button>
              </div>
              <form onSubmit={handleSaveTransaction} className="space-y-6">
                 <div className="flex bg-slate-50 p-2 rounded-2xl">
                    <label className="flex-1 text-center cursor-pointer">
                      <input type="radio" name="jenis" value="pemasukan" required className="hidden peer" defaultChecked />
                      <div className="py-3 rounded-xl font-black text-[10px] uppercase tracking-widest peer-checked:bg-white peer-checked:text-emerald-600 peer-checked:shadow-sm text-slate-400">Masuk</div>
                    </label>
                    <label className="flex-1 text-center cursor-pointer">
                      <input type="radio" name="jenis" value="pengeluaran" required className="hidden peer" />
                      <div className="py-3 rounded-xl font-black text-[10px] uppercase tracking-widest peer-checked:bg-white peer-checked:text-rose-600 peer-checked:shadow-sm text-slate-400">Keluar</div>
                    </label>
                 </div>
                 <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Jumlah (Rp)</p><input name="jumlah" type="number" required className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" placeholder="0" /></div>
                 <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Kategori</p><input name="kategori" required className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" placeholder="Mis: Operasional, Alat" /></div>
                 <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Keterangan</p><input name="keterangan" required className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
                 <input type="hidden" name="tanggal" defaultValue={format(new Date(), 'yyyy-MM-dd')} />
                 <button type="submit" className="w-full bg-indigo-600 text-white py-5 rounded-[1.8rem] font-black text-sm uppercase tracking-widest shadow-xl">Catat</button>
              </form>
           </div>
        </div>
      )}

      {/* MODAL KASBON & ABSENSI MANUAL SUDAH ADA DI App.tsx SEBELUMNYA */}
      {/* (Melanjutkan dengan komponen yang diperlukan agar tidak error) */}
      
      {showManualAttendance && (
          <div className="fixed inset-0 z-[1500] bg-indigo-950/60 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6">
             <div className="bg-white w-full max-w-lg rounded-t-[3rem] sm:rounded-[3rem] p-10 shadow-2xl animate-in slide-in-from-bottom-10 duration-500">
                <div className="flex justify-between items-center mb-8">
                   <h2 className="text-2xl font-black tracking-tighter text-indigo-900">Input Absensi</h2>
                   <button onClick={() => setShowManualAttendance(false)} className="w-10 h-10 bg-slate-50 rounded-xl text-slate-400 flex items-center justify-center"><X size={20}/></button>
                </div>
                <form onSubmit={handleManualAbsensi} className="space-y-6">
                   <div className="space-y-2">
                      <p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Pilih Staf</p>
                      <select name="empId" required className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none">
                         <option value="">-- Pilih Nama --</option>
                         {employees.map(e => <option key={e.id} value={e.id}>{e.nama}</option>)}
                      </select>
                   </div>
                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Tanggal</p><input name="tgl" type="date" defaultValue={format(new Date(), 'yyyy-MM-dd')} required className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
                      <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Jam Masuk</p><input name="masuk" type="time" required defaultValue="08:00" className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
                   </div>
                   <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Jam Pulang (Opsional)</p><input name="pulang" type="time" className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
                   <button type="submit" className="w-full bg-indigo-600 text-white py-5 rounded-[1.8rem] font-black text-sm uppercase tracking-widest shadow-xl">Simpan</button>
                </form>
             </div>
          </div>
      )}

      {showKasbonForm && (
          <div className="fixed inset-0 z-[1500] bg-indigo-950/60 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6">
             <div className="bg-white w-full max-w-lg rounded-t-[3rem] sm:rounded-[3rem] p-10 shadow-2xl animate-in slide-in-from-bottom-10 duration-500">
                <div className="flex justify-between items-center mb-8">
                   <h2 className="text-2xl font-black tracking-tighter text-indigo-900">Pinjaman</h2>
                   <button onClick={() => setShowKasbonForm(false)} className="w-10 h-10 bg-slate-50 rounded-xl text-slate-400 flex items-center justify-center"><X size={20}/></button>
                </div>
                <form onSubmit={handleSaveKasbon} className="space-y-6">
                   <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Pilih Staf</p><select name="karyawanId" required className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none">
                         <option value="">-- Pilih --</option>
                         {employees.map(e => <option key={e.id} value={e.id}>{e.nama}</option>)}
                      </select></div>
                   <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Jumlah (Rp)</p><input name="jumlah" type="number" required className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
                   <input type="hidden" name="tanggal" defaultValue={format(new Date(), 'yyyy-MM-dd')} />
                   <button type="submit" className="w-full bg-indigo-600 text-white py-5 rounded-[1.8rem] font-black text-sm uppercase tracking-widest shadow-xl">Catat Pinjaman</button>
                </form>
             </div>
          </div>
      )}

      {/* MODAL EDIT STAF */}
      {showEmployeeForm && (
        <div className="fixed inset-0 z-[1500] bg-indigo-950/60 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6">
          <div className="bg-white w-full max-w-lg rounded-t-[3rem] sm:rounded-[3rem] p-10 shadow-2xl animate-in slide-in-from-bottom-10 duration-500 overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-black tracking-tighter text-indigo-900">{editingEmployee ? 'Edit Staf' : 'Staf Baru'}</h2>
              <button onClick={() => setShowEmployeeForm(false)} className="w-10 h-10 bg-slate-50 rounded-xl text-slate-400 flex items-center justify-center"><X size={20}/></button>
            </div>
            <form onSubmit={handleSaveEmployee} className="space-y-6">
              <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Nama Lengkap</p><input name="nama" required defaultValue={editingEmployee?.nama} className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Gaji Harian</p><input name="gH" type="number" required defaultValue={editingEmployee?.gajiHarian} className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
                <div className="space-y-2"><p className="text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Lembur/Jam</p><input name="gL" type="number" required defaultValue={editingEmployee?.gajiLembur} className="w-full p-5 bg-slate-50 rounded-2xl font-black text-sm outline-none" /></div>
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white py-5 rounded-[1.8rem] font-black text-sm uppercase tracking-widest shadow-xl">Simpan Staf</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL QR CODE */}
      {selectedQR && (
        <div className="fixed inset-0 z-[1800] bg-indigo-950/80 backdrop-blur-2xl flex items-center justify-center p-8" onClick={() => setSelectedQR(null)}>
           <div className="bg-white w-full max-w-sm rounded-[4rem] p-10 text-center shadow-2xl animate-in zoom-in-95 duration-500" onClick={e => e.stopPropagation()}>
              <h2 className="text-2xl font-black tracking-tighter text-indigo-900 mb-2">{selectedQR.nama}</h2>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-10">Scan Absensi</p>
              <div className="bg-white p-6 rounded-[2.5rem] inline-block border mb-10"><QRCodeSVG value={selectedQR.id} size={200} /></div>
              <button onClick={() => setSelectedQR(null)} className="w-full bg-slate-50 py-4 rounded-[1.5rem] font-black text-[10px] uppercase text-slate-400 tracking-widest">Tutup</button>
           </div>
        </div>
      )}

      {/* NOTIFIKASI */}
      {alert && (
        <div className={`fixed top-8 left-1/2 -translate-x-1/2 z-[3000] px-8 py-4 rounded-full shadow-2xl animate-in slide-in-from-top-20 flex items-center gap-3 bg-slate-900 text-white`}>
          <div className={`w-2 h-2 rounded-full ${alert.type === 'success' ? 'bg-emerald-400' : 'bg-rose-400'}`}></div>
          <span className="text-[10px] font-black uppercase tracking-widest">{alert.message}</span>
        </div>
      )}

      {/* HIDDEN RENDERER UNTUK DOWNLOAD SEMUA JPG */}
      <div className="fixed -left-[2000px] top-0 pointer-events-none" ref={allPayslipsContainerRef}>
        {employees.map(emp => {
          const abs = attendances.filter(a => a.karyawanId === emp.id && parseISO(a.tanggal) >= mStart && parseISO(a.tanggal) <= mEnd);
          const kbn = kasbons.filter(k => k.karyawanId === emp.id && k.status === 'Hutang' && parseISO(k.tanggal) >= mStart && parseISO(k.tanggal) <= mEnd);
          const totalKbn = kbn.reduce((s, k) => s + k.jumlah, 0);
          const hadir = abs.length; const lembur = abs.reduce((s, a) => s + (a.lembur || 0), 0);
          const total = (hadir * emp.gajiHarian) + (lembur * emp.gajiLembur) - totalKbn;
          return (
            <div key={emp.id} className="individual-slip bg-white p-12 w-[500px]" data-emp-name={emp.nama}>
               <div className="text-center mb-10">
                 <h2 className="text-3xl font-black uppercase text-indigo-900 mb-1">{companyConfig.name}</h2>
                 <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{companyConfig.address}</p>
                 <div className="mt-8 px-5 py-2 bg-indigo-50 text-indigo-600 rounded-xl font-black uppercase text-xs inline-block">Slip Gaji</div>
               </div>
               <div className="space-y-5 mb-10">
                  <div className="flex justify-between border-b pb-3"><span className="text-xs font-black uppercase text-slate-300">Staf</span><span className="text-xl font-black text-slate-800">{emp.nama}</span></div>
                  <div className="flex justify-between text-sm font-bold text-slate-600"><span>Gaji ({hadir} hari)</span><span>{formatIDR(hadir * emp.gajiHarian)}</span></div>
                  <div className="flex justify-between text-sm font-bold text-slate-600"><span>Lembur ({lembur} jam)</span><span>{formatIDR(lembur * emp.gajiLembur)}</span></div>
                  {totalKbn > 0 && <div className="flex justify-between text-sm font-bold text-rose-600"><span>Potongan Kasbon</span><span>-{formatIDR(totalKbn)}</span></div>}
               </div>
               <div className="bg-slate-900 p-8 rounded-[2rem] text-white flex justify-between items-center">
                 <span className="text-xs font-black uppercase opacity-40">Total Bersih</span>
                 <span className="text-3xl font-black tracking-tighter">{formatIDR(total)}</span>
               </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
