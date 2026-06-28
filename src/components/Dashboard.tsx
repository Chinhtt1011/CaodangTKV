import { useState, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, ComposedChart, Legend, FunnelChart, Funnel, LabelList
} from 'recharts';
import { LayoutDashboard, Target, Users, TrendingUp, Calendar, ChevronDown, Activity, DollarSign, ArrowUpRight, ArrowDownRight, Search } from 'lucide-react';
import { DataItem } from '../data/mockData';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b'];

export default function Dashboard({ allData = [] }: { allData?: DataItem[] }) {
  const [activeTab, setActiveTab] = useState<'overview' | 'finance' | 'operation' | 'hr'>('overview');
  
  // Global Slicer State
  const [periodType, setPeriodType] = useState<'Tháng' | 'Quý' | 'Năm'>('Tháng');
  const [currentMonth, setCurrentMonth] = useState<number>(new Date().getMonth() + 1);
  const [currentQuarter, setCurrentQuarter] = useState<number>(Math.ceil((new Date().getMonth() + 1) / 3));
  const [currentYear, setCurrentYear] = useState<number>(new Date().getFullYear());
  const [viewMode, setViewMode] = useState<'Kỳ này' | 'Lũy kế'>('Lũy kế');
  const [compareYoY, setCompareYoY] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const targetMonths = useMemo(() => {
    if (periodType === 'Tháng') return [currentMonth];
    if (periodType === 'Quý') return [currentQuarter * 3 - 2, currentQuarter * 3 - 1, currentQuarter * 3];
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  }, [periodType, currentMonth, currentQuarter]);

  // Time Intelligence Logic
  const calculateTI = useMemo(() => {
    // Current period filter
    const getMonthData = (m: number, y: number) => allData.filter(d => d.period === `Tháng ${m}/${y}`);
    
    // Sum helpers
    const sumByPrefix = (data: DataItem[], prefix: string) => 
      data.filter(d => d.code.startsWith(prefix)).reduce((sum, item) => sum + (item.actual || 0), 0);
    const sumTotalCP = (data: DataItem[]) => sumByPrefix(data, 'CP');
    const sumTotalDT = (data: DataItem[]) => sumByPrefix(data, 'DT');
    const getLN = (data: DataItem[]) => sumTotalDT(data) - sumTotalCP(data);

    // Period Data
    let thisPeriodData: DataItem[] = [];
    let lastPeriodData: DataItem[] = [];
    
    targetMonths.forEach(m => {
      thisPeriodData = thisPeriodData.concat(getMonthData(m, currentYear));
      lastPeriodData = lastPeriodData.concat(getMonthData(m, currentYear - 1));
    });

    // YTD Data
    const lastMonthOfPeriod = targetMonths[targetMonths.length - 1];
    let thisYtdData: DataItem[] = [];
    let lastYtdData: DataItem[] = [];
    for (let i = 1; i <= lastMonthOfPeriod; i++) {
      thisYtdData = thisYtdData.concat(getMonthData(i, currentYear));
      lastYtdData = lastYtdData.concat(getMonthData(i, currentYear - 1));
    }

    const currentData = viewMode === 'Kỳ này' ? thisPeriodData : thisYtdData;
    const previousData = viewMode === 'Kỳ này' ? lastPeriodData : lastYtdData; // Compare with same period last year

    const calcGrowth = (curr: number, prev: number) => {
      if (prev === 0) return 100;
      return ((curr - prev) / prev) * 100;
    };

    const metrics = {
      DT: sumTotalDT(currentData),
      DT_prev: sumTotalDT(previousData),
      DT_yoy: calcGrowth(sumTotalDT(currentData), sumTotalDT(previousData)),
      
      CP: sumTotalCP(currentData),
      CP_prev: sumTotalCP(previousData),
      CP_yoy: calcGrowth(sumTotalCP(currentData), sumTotalCP(previousData)),
      
      LN: getLN(currentData),
      LN_prev: getLN(previousData),
      LN_yoy: calcGrowth(getLN(currentData), getLN(previousData)),
      
      TS: sumByPrefix(currentData, 'TS'),
      TS_prev: sumByPrefix(previousData, 'TS'),
      TS_yoy: calcGrowth(sumByPrefix(currentData, 'TS'), sumByPrefix(previousData, 'TS')),
    };

    return { metrics, thisYtdData, lastYtdData, currentData, previousData };
  }, [allData, currentYear, targetMonths, viewMode]);

  const { metrics, thisYtdData, lastYtdData, currentData, previousData } = calculateTI;

  // Chart Data Preparation
  const monthlyTrendData = useMemo(() => {
    return Array.from({length: 12}, (_, i) => {
      const m = i + 1;
      const cyData = allData.filter(d => d.period === `Tháng ${m}/${currentYear}`);
      const lyData = allData.filter(d => d.period === `Tháng ${m}/${currentYear - 1}`);
      return {
        month: `T${m}`,
        cyDT: cyData.filter(d => d.code.startsWith('DT')).reduce((s, i) => s + (i.actual||0), 0),
        lyDT: lyData.filter(d => d.code.startsWith('DT')).reduce((s, i) => s + (i.actual||0), 0),
      };
    });
  }, [allData, currentYear]);

  const revenueBreakdown = useMemo(() => {
    const sumCode = (code: string) => currentData.filter(d => d.code.startsWith(code)).reduce((s, i) => s + (i.actual||0), 0);
    return [
      { name: 'Hệ A', value: sumCode('DT01') },
      { name: 'Hệ B', value: sumCode('DT02') },
      { name: 'Lái xe', value: sumCode('DT04') + sumCode('DT05') },
      { name: 'Liên kết ĐH', value: sumCode('DT06') + sumCode('DT08') }
    ].filter(d => d.value > 0);
  }, [currentData]);

  const costBreakdown = useMemo(() => {
    const sumCode = (code: string) => currentData.filter(d => d.code.startsWith(code)).reduce((s, i) => s + (i.actual||0), 0);
    return [
      { name: 'NVL (CP01)', value: sumCode('CP01') },
      { name: 'Nhân công (CP02)', value: sumCode('CP02') },
      { name: 'Khấu hao (CP04)', value: sumCode('CP04') },
      { name: 'Mua ngoài (CP05)', value: sumCode('CP05') }
    ].filter(d => d.value > 0);
  }, [currentData]);

  const waterfallData = useMemo(() => {
    const lnPrev = metrics.LN_prev;
    const lnCurr = metrics.LN;
    const dtDiff = metrics.DT - metrics.DT_prev;
    const cpDiff = metrics.CP - metrics.CP_prev; // Cost increase reduces profit

    return [
      { name: `${viewMode} ${currentYear-1}`, val: lnPrev, isTotal: true },
      { name: 'Tác động DT', val: dtDiff, isTotal: false },
      { name: 'Tác động CP', val: -cpDiff, isTotal: false }, // Negative impact if cost increases
      { name: `${viewMode} ${currentYear}`, val: lnCurr, isTotal: true }
    ];
  }, [metrics, currentYear]);

  const funnelData = useMemo(() => {
    const sumCode = (code: string) => currentData.filter(d => d.code.startsWith(code)).reduce((s, i) => s + (i.actual||0), 0);
    return [
      { name: 'Tuyển sinh', value: sumCode('TS'), fill: '#3b82f6' },
      { name: 'Đã mở lớp', value: sumCode('ĐT01'), fill: '#6366f1' },
      { name: 'Tốt nghiệp', value: sumCode('ĐT03'), fill: '#10b981' }
    ];
  }, [currentData]);

  const satHachData = useMemo(() => {
    const sumCode = (code: string) => currentData.filter(d => d.code.startsWith(code)).reduce((s, i) => s + (i.actual||0), 0);
    return [
      { name: 'Ô tô', 'Đạt': sumCode('SH010101'), 'Không Đạt': sumCode('SH010102') },
      { name: 'Mô tô', 'Đạt': sumCode('SH020101'), 'Không Đạt': sumCode('SH020102') }
    ];
  }, [currentData]);

  const hrComboData = useMemo(() => {
    // Generate 24 months of HR data for Combo Chart
    const result = [];
    for (let y = 2024; y <= 2025; y++) {
      for (let m = 1; m <= 12; m++) {
        const d = allData.filter(item => item.period === `Tháng ${m}/${y}`);
        const ql = d.filter(i => i.code.startsWith('QL')).reduce((s, i) => s + (i.actual||0), 0);
        // Mock Labor count if not directly in mockData
        const ld = 120 + Math.random() * 20; 
        result.push({
          period: `${m}/${y.toString().slice(2)}`,
          QL: ql,
          LD: Math.round(ld)
        });
      }
    }
    return result;
  }, [allData]);

  const fmt = (num: number) => new Intl.NumberFormat('vi-VN').format(Math.round(num));

  const DeltaBadge = ({ val, invert = false }: { val: number, invert?: boolean }) => {
    const isGood = invert ? val < 0 : val > 0;
    return (
      <span className={`inline-flex items-center gap-1 text-xs font-bold px-1.5 py-0.5 rounded ${isGood ? 'text-emerald-700 bg-emerald-100' : 'text-red-700 bg-red-100'}`}>
        {val > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
        {Math.abs(val).toFixed(1)}% YoY
      </span>
    )
  };

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase();
    
    // Create a map to ensure uniqueness by code
    const uniqueMap = new Map<string, DataItem>();
    
    allData.forEach(item => {
      if (item.code.toLowerCase().includes(query) || (item.name && item.name.toLowerCase().includes(query))) {
        if (!uniqueMap.has(item.code)) {
          uniqueMap.set(item.code, item);
        }
      }
    });
    
    return Array.from(uniqueMap.values()).slice(0, 10); // limit to top 10 matches
  }, [allData, searchQuery]);

  return (
    <div className="h-full flex flex-col bg-slate-50 overflow-hidden">
      {/* Global Slicer */}
      <div className="bg-white border-b px-6 py-4 flex flex-wrap gap-4 items-center justify-between shadow-sm z-10">
        <div className="flex gap-1.5 bg-slate-100 p-1.5 rounded-xl border border-slate-200/60">
          {[
            { id: 'overview', label: 'Tổng quan' },
            { id: 'finance', label: 'Tài chính' },
            { id: 'operation', label: 'Vận hành' },
            { id: 'hr', label: 'Nhân sự' }
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === tab.id 
                ? 'bg-white shadow-sm text-blue-600 ring-1 ring-slate-200' 
                : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="flex items-center bg-slate-100 rounded-lg px-3 py-1.5 border border-slate-200 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all">
              <Search className="w-4 h-4 text-slate-400 mr-2" />
              <input 
                type="text" 
                placeholder="Tìm kiếm mã, tên..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent text-sm font-medium text-slate-700 outline-none w-48 placeholder-slate-400"
              />
            </div>
            {searchQuery && (
              <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-slate-200 overflow-hidden z-50">
                <div className="p-2">
                  {searchResults.length > 0 ? (
                    searchResults.map((result) => (
                      <div key={result.code} className="px-3 py-2 hover:bg-slate-50 rounded-md cursor-pointer transition-colors border-b border-slate-50 last:border-0" onClick={() => setSearchQuery(result.code)}>
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="text-sm font-bold text-slate-800">{result.code}</div>
                            <div className="text-xs text-slate-500 mt-0.5 truncate max-w-[200px]">{result.name}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-semibold text-blue-600">{result.actual ? new Intl.NumberFormat('vi-VN').format(Math.round(result.actual)) : 0} {result.unit}</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">{result.period}</div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="px-3 py-4 text-center text-sm text-slate-500">
                      Không tìm thấy kết quả
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button 
              onClick={() => setViewMode('Kỳ này')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md ${viewMode === 'Kỳ này' ? 'bg-white shadow text-slate-800' : 'text-slate-500'}`}
            >
              Kỳ này
            </button>
            <button 
              onClick={() => setViewMode('Lũy kế')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md ${viewMode === 'Lũy kế' ? 'bg-white shadow text-slate-800' : 'text-slate-500'}`}
            >
              Lũy kế
            </button>
          </div>

          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg border border-slate-200 mr-2">
            <button 
              onClick={() => setCompareYoY(!compareYoY)}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${compareYoY ? 'bg-blue-100 text-blue-700 shadow-sm' : 'text-slate-500 hover:bg-slate-200/50'}`}
            >
              So sánh cùng kỳ
            </button>
          </div>

          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm">
            <Calendar className="w-4 h-4 text-blue-500" />
            
            <select 
              value={periodType} 
              onChange={(e) => setPeriodType(e.target.value as any)}
              className="text-sm font-bold text-slate-700 bg-transparent outline-none cursor-pointer"
            >
              <option value="Tháng">Tháng</option>
              <option value="Quý">Quý</option>
              <option value="Năm">Năm</option>
            </select>

            {periodType === 'Tháng' && (
              <>
                <span className="text-slate-300">|</span>
                <select 
                  value={currentMonth} 
                  onChange={(e) => setCurrentMonth(Number(e.target.value))}
                  className="text-sm font-bold text-blue-600 bg-transparent outline-none cursor-pointer"
                >
                  {Array.from({length: 12}, (_, i) => i + 1).map(m => (
                    <option key={m} value={m}>Tháng {m}</option>
                  ))}
                </select>
              </>
            )}

            {periodType === 'Quý' && (
              <>
                <span className="text-slate-300">|</span>
                <select 
                  value={currentQuarter} 
                  onChange={(e) => setCurrentQuarter(Number(e.target.value))}
                  className="text-sm font-bold text-blue-600 bg-transparent outline-none cursor-pointer"
                >
                  {[1, 2, 3, 4].map(q => (
                    <option key={q} value={q}>Quý {q}</option>
                  ))}
                </select>
              </>
            )}

            <span className="text-slate-300">|</span>
            <select 
              value={currentYear} 
              onChange={e => setCurrentYear(Number(e.target.value))}
              className="text-sm font-bold text-slate-700 bg-transparent outline-none cursor-pointer"
            >
              {[2024, 2025, 2026, 2027, 2028, 2029, 2030].map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-auto p-6">
        
        {/* TAB 1: EXECUTIVE OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* KPI Scorecards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                <div className="relative">
                  <p className="text-sm font-medium text-slate-500 mb-1">Tổng Doanh Thu</p>
                  <h3 className="text-3xl font-black text-slate-800 tracking-tight">{fmt(metrics.DT)} <span className="text-sm font-semibold text-slate-400">Trđ</span></h3>
                  <div className="mt-3 flex items-center justify-between min-h-[24px]">
                    {compareYoY && <DeltaBadge val={metrics.DT_yoy} />}
                  </div>
                </div>
              </div>
              
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-red-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                <div className="relative">
                  <p className="text-sm font-medium text-slate-500 mb-1">Tổng Chi Phí</p>
                  <h3 className="text-3xl font-black text-slate-800 tracking-tight">{fmt(metrics.CP)} <span className="text-sm font-semibold text-slate-400">Trđ</span></h3>
                  <div className="mt-3 flex items-center justify-between min-h-[24px]">
                    {compareYoY && <DeltaBadge val={metrics.CP_yoy} invert={true} />}
                  </div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                <div className="relative">
                  <p className="text-sm font-medium text-slate-500 mb-1">Lợi Nhuận (LN01)</p>
                  <h3 className="text-3xl font-black text-slate-800 tracking-tight">{fmt(metrics.LN)} <span className="text-sm font-semibold text-slate-400">Trđ</span></h3>
                  <div className="mt-3 flex items-center justify-between min-h-[24px]">
                    {compareYoY && <DeltaBadge val={metrics.LN_yoy} />}
                  </div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-purple-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                <div className="relative">
                  <p className="text-sm font-medium text-slate-500 mb-1">Tổng Tuyển Sinh</p>
                  <h3 className="text-3xl font-black text-slate-800 tracking-tight">{fmt(metrics.TS)} <span className="text-sm font-semibold text-slate-400">HV</span></h3>
                  <div className="mt-3 flex items-center justify-between min-h-[24px]">
                    {compareYoY && <DeltaBadge val={metrics.TS_yoy} />}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <div className="mb-6">
                <h3 className="text-lg font-bold text-slate-800">So sánh Xu hướng Doanh thu (Năm nay vs Năm trước)</h3>
                <p className="text-sm text-slate-500 font-medium">Theo dõi biến động dòng tiền qua từng tháng</p>
              </div>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyTrendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12, fontWeight: 500}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12, fontWeight: 500}} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      formatter={(value: number) => [fmt(value) + ' Trđ', undefined]}
                    />
                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                    <Line type="monotone" dataKey="cyDT" name={`Doanh Thu ${currentYear}`} stroke="#3b82f6" strokeWidth={4} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
                    {compareYoY && <Line type="monotone" dataKey="lyDT" name={`Doanh Thu ${currentYear - 1}`} stroke="#94a3b8" strokeWidth={3} strokeDasharray="5 5" dot={false} />}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: FINANCE */}
        {activeTab === 'finance' && (
          <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            
            {/* Waterfall Chart replacement (ComposedChart with invisible bottom bars) */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <h3 className="text-lg font-bold text-slate-800 mb-6">Biểu đồ thác nước: Nguyên nhân chênh lệch LN01</h3>
              <div className="h-80 w-full flex items-end justify-around px-10 pb-10 pt-16 border-b border-slate-200">
                 {/* Visual Custom Waterfall for better styling since Recharts waterfall is complex */}
                 {waterfallData.map((d, i) => {
                    const max = Math.max(...waterfallData.map(v => Math.abs(v.val)));
                    const height = (Math.abs(d.val) / max) * 100;
                    const isPositive = d.val >= 0;
                    const color = d.isTotal ? 'bg-slate-700' : isPositive ? 'bg-emerald-500' : 'bg-red-500';
                    return (
                      <div key={i} className="flex flex-col items-center justify-end h-full relative group">
                        <div className="absolute -top-8 font-mono font-bold text-slate-700">{fmt(d.val)}</div>
                        <div className={`w-24 rounded-t-sm transition-all ${color}`} style={{ height: `${height}%` }}></div>
                        <div className="absolute -bottom-8 font-semibold text-sm text-slate-500 whitespace-nowrap">{d.name}</div>
                      </div>
                    )
                 })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Cơ cấu Doanh Thu ({viewMode})</h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={revenueBreakdown} cx="50%" cy="50%" innerRadius={70} outerRadius={110} paddingAngle={3} dataKey="value" stroke="none">
                        {revenueBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [fmt(value) + ' Trđ', undefined]} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Legend iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Cơ cấu Chi Phí ({viewMode})</h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={costBreakdown} cx="50%" cy="50%" outerRadius={110} dataKey="value" stroke="none" labelLine={false}>
                        {costBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [fmt(value) + ' Trđ', undefined]} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Legend iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: OPERATION */}
        {activeTab === 'operation' && (
          <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Phễu Chuyển Đổi Tuyển sinh - Đào tạo ({viewMode})</h3>
                <div className="h-80 w-full flex flex-col justify-center gap-6 px-10">
                  {funnelData.map((step, idx, arr) => {
                    const max = arr[0].value;
                    const percent = max > 0 ? (step.value / max) * 100 : 0;
                    return (
                      <div key={idx} className="w-full">
                        <div className="flex justify-between text-sm mb-2 font-bold">
                          <span className="text-slate-600">{step.name}</span>
                          <span className="text-slate-900 text-lg">{fmt(step.value)} <span className="text-xs font-medium text-slate-400">HV</span></span>
                        </div>
                        <div className="w-full bg-slate-100 h-10 rounded-xl overflow-hidden flex items-center justify-start relative group">
                          <div className={`absolute left-0 top-0 bottom-0 transition-all duration-1000 ease-out`} style={{ width: `${percent}%`, backgroundColor: step.fill }}></div>
                          <span className="relative z-10 text-white font-black text-sm pl-4 drop-shadow-sm">{percent.toFixed(1)}%</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Kết quả Sát Hạch Lái xe ({viewMode})</h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={satHachData} layout="vertical" margin={{ left: 20, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                      <XAxis type="number" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                      <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#475569', fontWeight: 600}} />
                      <Tooltip formatter={(value: number) => [fmt(value) + ' HV', undefined]} cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Legend iconType="circle" />
                      <Bar dataKey="Đạt" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} maxBarSize={40} />
                      <Bar dataKey="Không Đạt" stackId="a" fill="#ef4444" radius={[0, 8, 8, 0]} maxBarSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-800">Bảng Tổng hợp Tuyển sinh ({viewMode})</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50/80 text-slate-600 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4">Nhóm Tuyển sinh</th>
                      <th className="px-6 py-4 text-right">{viewMode} {currentYear} (Thực tế)</th>
                      {compareYoY && (
                        <>
                          <th className="px-6 py-4 text-right">{viewMode} {currentYear-1} (Cùng kỳ)</th>
                          <th className="px-6 py-4 text-right">% Biến động YoY</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: 'Hệ A', c1: 'TS01' },
                      { label: 'Hệ B', c1: 'TS03' },
                      { label: 'Lái xe', c1: 'TS04' },
                      { label: 'Liên kết ĐT', c1: 'TS05' }
                    ].map((row, i) => {
                      const sumCode = (data: DataItem[], code: string) => data.filter(d => d.code.startsWith(code)).reduce((s, d) => s + (d.actual||0), 0);
                      const cy = sumCode(currentData, row.c1);
                      const ly = sumCode(previousData, row.c1);
                      const yoy = ly > 0 ? ((cy - ly) / ly) * 100 : 0;
                      return (
                        <tr key={i} className="border-b border-slate-50 hover:bg-blue-50/30 transition-colors">
                          <td className="px-6 py-4 font-bold text-slate-700">{row.label}</td>
                          <td className="px-6 py-4 text-right font-mono font-medium text-slate-900">{fmt(cy)}</td>
                          {compareYoY && (
                            <>
                              <td className="px-6 py-4 text-right font-mono text-slate-500">{fmt(ly)}</td>
                              <td className="px-6 py-4 text-right">
                                <span className={`inline-flex items-center gap-1 font-bold ${yoy > 0 ? 'text-emerald-600' : yoy < 0 ? 'text-red-500' : 'text-slate-500'}`}>
                                  {yoy > 0 ? '▲' : yoy < 0 ? '▼' : '-'} {Math.abs(yoy).toFixed(1)}%
                                </span>
                              </td>
                            </>
                          )}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: HR */}
        {activeTab === 'hr' && (
          <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <div className="mb-6">
                <h3 className="text-lg font-bold text-slate-800">Tương quan Tổng Quỹ Lương & Số lượng Lao động (24 Tháng)</h3>
                <p className="text-sm text-slate-500 font-medium">Theo dõi hiệu suất sử dụng quỹ lương</p>
              </div>
              <div className="h-[400px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={hrComboData} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="period" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 11, fontWeight: 500}} />
                    <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 11}} orientation="left" />
                    <YAxis yAxisId="right" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 11}} orientation="right" />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      formatter={(value: number, name: string) => [
                        name === 'Tổng Quỹ Lương' ? fmt(value) + ' Trđ' : value + ' Người', 
                        name
                      ]}
                    />
                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                    <Bar yAxisId="left" dataKey="QL" name="Tổng Quỹ Lương" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    <Line yAxisId="right" type="monotone" dataKey="LD" name="LĐ Bình Quân" stroke="#f59e0b" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
